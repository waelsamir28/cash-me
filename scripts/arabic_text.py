"""
رسم النص العربي بدقة داخل الصور المولّدة (Pillow + HarfBuzz + FreeType).

Pillow لا يشكّل العربية ولا يطبّق RTL، لذلك نستخدم:
  • HarfBuzz  → تشكيل صحيح (init/medi/fina + ligatures) لكل مقطع حسب اتجاهه.
  • FreeType  → رسم كل glyph برقمه (بكسل مضبوط) بدل الاعتماد على charmap.

    from arabic_text import draw_arabic, measure_arabic
    draw_arabic(draw, (x, y), "مرحباً CASH ME", "font.ttf", 30, (15, 23, 42), "ma")
"""
from __future__ import annotations

import functools
import re

import freetype
import numpy as np
import uharfbuzz as hb
from PIL import Image

ARABIC = re.compile(r"[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]")
DIGITS = re.compile(r"[0-9\u0660-\u0669\u06F0-\u06F9]")
LATIN = re.compile(r"[A-Za-z@#%&+_.:/\\²³]")


# --------------------------------------------------------------------------- #
# تقطيع النص إلى مقاطع مع اتجاه كل مقطع
# --------------------------------------------------------------------------- #
NUMERIC_PUNCT = ".,:/-"


def _classify(char: str) -> str:
    if ARABIC.match(char):
        return "rtl"
    if DIGITS.match(char) or LATIN.match(char):
        return "ltr"
    if char == " ":
        return "space"
    if char in NUMERIC_PUNCT:
        return "punct"
    return "neutral"


def _tokens(text: str) -> list[tuple[str, str]]:
    tokens: list[tuple[str, str]] = []
    for char in text:
        kind = _classify(char)
        if tokens and tokens[-1][0] == kind:
            tokens[-1] = (kind, tokens[-1][1] + char)
        else:
            tokens.append((kind, char))
    return tokens


MIRROR = {"(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{", "<": ">", ">": "<"}


def segments(text: str) -> list[tuple[str, str]]:
    """
    يرتّب النص بصرياً (يسار → يمين) بقواعد bidi المبسطة:

      1. كل كلمة عربية مقطع R، وكل كلمة لاتينية/أرقام مقطع L، والمسافات
         وعلامات الترقيم مقاطع N.
      2. نعكس ترتيب المقاطع (اتجاه الفقرة عربي).
      3. المقاطع اللاتينية المتجاورة منطقياً تُعاد لترتيبها الطبيعي (CASH ME).
      4. الأقواس تُقلب لتبقى صحيحة بعد العكس.
    """
    tokens: list[tuple[str, str]] = []
    for char in text:
        kind = _classify(char)
        if kind == "punct" and tokens:
            kind, char = tokens[-1][0], tokens[-1][1] + char
            tokens[-1] = (kind, char)
            continue
        if tokens and tokens[-1][0] == kind:
            tokens[-1] = (kind, tokens[-1][1] + char)
        else:
            tokens.append((kind, char))

    # 1) المسافات تصبح مقاطع مستقلة "space"
    flat: list[tuple[str, str]] = []
    for kind, piece in tokens:
        if kind == "space":
            flat.extend([("space", " ")] * len(piece))
        else:
            flat.append((kind, piece))

    # 2) عكس الترتيب البصري
    visual = [("space", " ") if k == "space" else (k, text_) for k, text_ in reversed(flat)]

    # 3) إعادة الكلمات اللاتينية المتجاورة (بينها مسافات فقط) لترتيبها الطبيعي
    result: list[tuple[str, str]] = []
    index = 0
    while index < len(visual):
        kind, piece = visual[index]
        if kind != "ltr":
            result.append((kind, piece))
            index += 1
            continue
        group = [visual[index]]
        cursor = index + 1
        while cursor < len(visual):
            if visual[cursor][0] == "space" and cursor + 1 < len(visual) and visual[cursor + 1][0] == "ltr":
                group.extend(visual[cursor:cursor + 2])
                cursor += 2
                continue
            break
        result.extend(reversed(group))
        index = cursor

    # 4) علامات الترقيم المحايدة تبقى كما هي (العكس وحده يكفي لموضعها)
    return result


# --------------------------------------------------------------------------- #
# أدوات HarfBuzz / FreeType
# --------------------------------------------------------------------------- #
@functools.lru_cache(maxsize=8)
def _data(path: str) -> bytes:
    with open(path, "rb") as handle:
        return handle.read()


@functools.lru_cache(maxsize=8)
def _hb_font(path: str) -> tuple[hb.Font, int]:
    face = hb.Face(_data(path))
    font = hb.Font(face)
    font.scale = (face.upem, face.upem)
    return font, face.upem


@functools.lru_cache(maxsize=64)
def _ft_face(path: str, size: int) -> freetype.Face:
    face = freetype.Face(path)
    face.set_pixel_sizes(0, size)
    return face


def _shape(text: str, path: str, size: int, direction: str):
    """يرجع (glyphs, positions, scale) مع مقياس من وحدات الخط إلى البكسل."""
    font, upem = _hb_font(path)
    buf = hb.Buffer()
    buf.add_str(text)
    buf.direction = direction
    buf.script = "Arab" if direction == "rtl" else "Latn"
    buf.language = "ar" if direction == "rtl" else "en"
    hb.shape(font, buf)
    return buf.glyph_infos, buf.glyph_positions, size / upem


def _run_width(text: str, path: str, size: int, direction: str) -> float:
    _infos, positions, scale = _shape(text, path, size, direction)
    return sum(p.x_advance for p in positions) * scale


def _gap_units() -> float:
    return 0.30  # عرض المسافة كنسبة من حجم الخط


def _item_width(kind: str, piece: str, font_path: str, size: int) -> float:
    if kind == "space":
        return size * _gap_units()
    direction = "rtl" if kind == "rtl" else "ltr"
    return _run_width(piece, font_path, size, direction)


def measure_arabic(text: str, font_path: str, size: int) -> tuple[int, int]:
    """(العرض, الارتفاع) بالبكسل لنص عربي/مختلط."""
    total = sum(_item_width(kind, piece, font_path, size) for kind, piece in segments(text))
    return int(round(total)), int(round(size * 1.45))


def _paste_glyph(image: Image.Image, face: freetype.Face, glyph_id: int, pen_x: float, baseline: float, color):
    face.load_glyph(glyph_id, freetype.FT_LOAD_RENDER | freetype.FT_LOAD_TARGET_LIGHT)
    bitmap = face.glyph.bitmap
    width, rows = bitmap.width, bitmap.rows
    if not width or not rows:
        return
    raw = np.array(bitmap.buffer, dtype=np.uint8)
    if bitmap.pixel_mode == freetype.FT_PIXEL_MODE_GRAY:
        alpha = Image.fromarray(raw.reshape(rows, bitmap.pitch)[:, :width], "L")
    else:  # mono / 1-bit
        alpha = Image.fromarray(raw.reshape(rows, bitmap.pitch)[:, :width]).convert("L")
    x = int(round(pen_x)) + face.glyph.bitmap_left
    y = int(round(baseline)) - face.glyph.bitmap_top
    image.paste(color, (x, y, x + width, y + rows), alpha)


def draw_arabic(draw, xy, text: str, font_path: str, size: int, fill, anchor: str = "la") -> float:
    """
    يرسم نصاً عربياً متصلاً مع كلمات لاتينية وأرقام في مواضعها الصحيحة.

    anchor: "la" يسار-أعلى، "ma" وسط-أعلى، "ra" يمين-أعلى.
    """
    image = draw._image if hasattr(draw, "_image") else draw.im
    items = segments(text)
    widths = [_item_width(kind, piece, font_path, size) for kind, piece in items]
    total = sum(widths)

    x, y = xy
    if "m" in anchor[0]:
        x -= total / 2
    elif "r" in anchor[0]:
        x -= total
    baseline = y + size * 0.9

    face = _ft_face(font_path, size)
    cursor = float(x)
    for (kind, piece), width in zip(items, widths):
        if kind == "space":
            cursor += width
            continue
        direction = "rtl" if kind == "rtl" else "ltr"
        infos, positions, scale = _shape(piece, font_path, size, direction)
        pen = cursor
        for info, pos in zip(infos, positions):
            _paste_glyph(image, face, info.codepoint, pen + pos.x_offset * scale, baseline - pos.y_offset * scale, fill)
            pen += pos.x_advance * scale
        cursor += width
    return total

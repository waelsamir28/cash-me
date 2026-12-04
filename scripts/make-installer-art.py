#!/usr/bin/env python3
"""
يرسم صور المثبّت (NSIS):

  desktop/build/installerSidebar.bmp   164x314   24-bit  (لوحة الترحيب/النهاية)
  desktop/build/installerHeader.bmp    150x57    24-bit  (ترويسة الصفحات)

النسخة تُقرأ من desktop/package.json فلا تختلف عن رقم البرنامج.

    python3 scripts/make-installer-art.py
"""
import json
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from arabic_text import draw_arabic  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
BUILD = ROOT / "desktop" / "build"
VERSION = json.loads((ROOT / "desktop" / "package.json").read_text())["version"]
SIGN = "تنفيذ م/ وائل الجمال"

BOLD = str(BUILD / "fonts" / "cairo-bold.ttf")
REG = str(BUILD / "fonts" / "cairo-regular.ttf")

ORANGE = (234, 88, 12)
_FONT_CACHE: dict[tuple[str, int], ImageFont.FreeTypeFont] = {}


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    """Pillow يخزّن الخط حسب المسار+الحجم فقط، وCairo Regular/Bold بنفس الاسم؛
    لذلك نحمّل كل ملف في كائن مستقل حتى لا يُستبدل الخط بالخطأ."""
    key = (path, size)
    if key not in _FONT_CACHE:
        _FONT_CACHE[key] = ImageFont.truetype(path, size)
    return _FONT_CACHE[key]


def vertical(width, height, top, bottom):
    img = Image.new("RGB", (width, height), top)
    draw = ImageDraw.Draw(img)
    for y in range(height):
        t = y / max(1, height - 1)
        draw.line([(0, y), (width, y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img.convert("RGBA")


def glow(img, center, radius, color, alpha=90):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer)
    cx, cy = center
    for step in range(26, 0, -1):
        r = int(radius * step / 26)
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (int(alpha * (1 - step / 26) ** 1.7),))
    return Image.alpha_composite(img, layer)


def plate(logo, size, radius, logo_size):
    card = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(card).rounded_rectangle([0, 0, size - 1, size - 1], radius=radius, fill=(255, 255, 255, 255))
    art = logo.copy()
    art.thumbnail((logo_size, logo_size), Image.LANCZOS)
    card.alpha_composite(art, ((size - art.width) // 2, (size - art.height) // 2))
    return card


def shadow(size, radius, blur=12, alpha=150, offset=5):
    layer = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(layer).rounded_rectangle([offset, offset, size - 1, size - 1], radius=radius, fill=(0, 0, 0, alpha))
    return layer.filter(ImageFilter.GaussianBlur(blur))


def main():
    logo = Image.open(ROOT / "public" / "logo-orange.png").convert("RGBA")

    # ---------- الشريط الجانبي 164x314 (Windows 11 Dark) ----------
    W, H = 164, 314
    side = vertical(W, H, (22, 24, 30), (30, 34, 44))
    side = glow(side, (82, 92), 140, (0, 120, 212), 85)
    side = glow(side, (82, 92), 85, ORANGE, 45)
    side = glow(side, (60, 310), 120, (96, 205, 255), 35)
    size = 104
    x, y = (W - size) // 2, 46
    side.alpha_composite(shadow(size, 24, 12, 170, 5), (x - 5, y - 5))
    card = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(card).rounded_rectangle([0, 0, size - 1, size - 1], radius=24, fill=(43, 43, 43, 245), outline=(58, 58, 58, 255))
    art_logo = logo.copy()
    art_logo.thumbnail((80, 80), Image.LANCZOS)
    card.alpha_composite(art_logo, ((size - art_logo.width) // 2, (size - art_logo.height) // 2))
    side.alpha_composite(card, (x, y))
    draw = ImageDraw.Draw(side)
    draw_arabic(draw, (W // 2, 172), "CASH ME", BOLD, 21, (243, 243, 243), "ma")
    draw_arabic(draw, (W // 2, 204), "نظام المبيعات ونقاط البيع", REG, 9, (180, 215, 245), "ma")
    draw.line([(30, 232), (W - 30, 232)], fill=(58, 58, 58), width=1)
    draw_arabic(draw, (W // 2, 246), f"إصدار {VERSION}", REG, 9, (200, 204, 212), "ma")
    draw_arabic(draw, (W // 2, 274), SIGN, REG, 9, (96, 205, 255), "ma")
    side.convert("RGB").save(BUILD / "installerSidebar.bmp", "BMP")

    # ---------- ترويسة الصفحات 150x57 (Windows 11 Dark) ----------
    HW, HH = 150, 57
    head = vertical(HW, HH, (25, 25, 25), (32, 32, 32))
    head = glow(head, (128, 6), 90, (0, 120, 212), 65)
    draw = ImageDraw.Draw(head)
    art = logo.copy()
    art.thumbnail((34, 34), Image.LANCZOS)
    head.alpha_composite(art, (9, (HH - art.height) // 2))
    draw_arabic(draw, (48, 10), "CASH ME", BOLD, 14, (243, 243, 243), "la")
    draw_arabic(draw, (48, 32), f"إصدار {VERSION}", REG, 8, (96, 205, 255), "la")
    draw.line([(0, HH - 1), (HW, HH - 1)], fill=(58, 58, 58), width=1)
    head.convert("RGB").save(BUILD / "installerHeader.bmp", "BMP")

    print(f"[installer-art] {VERSION} -> installerSidebar.bmp (164x314), installerHeader.bmp (150x57)")


if __name__ == "__main__":
    main()

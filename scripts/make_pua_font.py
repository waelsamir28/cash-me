"""
يبني نسخة من خط Cairo تربط كل حرف (glyph) بالكود U+E000+glyphId.

Pillow يرسم بالحرف لا برقم الحرف، لذلك بعد تشكيل العربية بـ HarfBuzz
نحتاج خطاً يسمح لنا بطلب الحرف المتصل مباشرة. هذا الملف يبني هذا الخط مرة واحدة.
"""
from __future__ import annotations

import pathlib

from fontTools.ttLib import TTFont, newTable
from fontTools.ttLib.tables._c_m_a_p import CmapSubtable

ROOT = pathlib.Path(__file__).resolve().parent.parent
FONTS = ROOT / "desktop" / "build" / "fonts"
BASE = 0xE000


def build(source: pathlib.Path, target: pathlib.Path) -> None:
    font = TTFont(source)
    order = font.getGlyphOrder()

    cmap = newTable("cmap")
    cmap.tableVersion = 0
    subtable = CmapSubtable.newSubtable(4)
    subtable.platformID = 3
    subtable.platEncID = 1
    subtable.language = 0
    subtable.format = 4
    mapping = {}
    for glyph_id, name in enumerate(order):
        mapping[BASE + glyph_id] = name
    subtable.cmap = mapping
    cmap.tables = [subtable]
    font["cmap"] = cmap
    font.save(target)
    print(f"{target.name}: {len(mapping)} glyphs mapped from {BASE:#06x}")


if __name__ == "__main__":
    for weight in ("regular", "bold"):
        build(FONTS / f"cairo-{weight}.ttf", FONTS / f"cairo-pua-{weight}.ttf")

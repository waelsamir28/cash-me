"""يولّد صور معاينة لكل ستايل ألوان في CASH ME.

كل صورة تحاكي الشاشة الرئيسية: شريط علوي + بانر + 8 كروت + شريط حالة.
يعمل على Pillow فقط، بلا اعتماد على المتصفح.

    python3 scripts/make-style-previews.py
"""
from __future__ import annotations

import pathlib
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from arabic_text import draw_arabic, measure_arabic  # noqa: E402

OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "styles"
W, H = 1240, 800
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

STYLES = [
    {
        "id": "midnight-orange",
        "name": "ليلي برتقالي (الافتراضي الجديد)",
        "desc": "خلفية كحلية غامقة + برتقالي CASH ME — مريح للعين ومميز",
        "page": "#0f172a", "panel": "#131c30", "card": "#1b2740", "line": "#27334d",
        "primary": "#f97316", "primary2": "#ea580c", "text": "#f1f5f9", "muted": "#93a5bd",
        "header": "#0b1220", "banner": ("#ea580c", "#7c2d12"), "dark": True,
    },
    {
        "id": "clean-white",
        "name": "أبيض نظيف",
        "desc": "أبيض بالكامل بلمسة برتقالية — أخف وأوضح ستايل للاستخدام الطويل",
        "page": "#f6f8fb", "panel": "#ffffff", "card": "#ffffff", "line": "#e3e9f2",
        "primary": "#ea580c", "primary2": "#c2410c", "text": "#0f172a", "muted": "#64748b",
        "header": "#ffffff", "banner": ("#ea580c", "#f59e0b"), "dark": False,
    },
    {
        "id": "royal-blue",
        "name": "أزرق ملكي",
        "desc": "أزرق مؤسسي هادئ + كروت بيضاء — يصح لأصحاب المحلات الكبيرة",
        "page": "#eef4fb", "panel": "#ffffff", "card": "#ffffff", "line": "#d9e4f2",
        "primary": "#1d4ed8", "primary2": "#1e3a8a", "text": "#0f172a", "muted": "#5b6b82",
        "header": "#1d4ed8", "banner": ("#1d4ed8", "#0e7490"), "dark": False,
    },
    {
        "id": "emerald-soft",
        "name": "أخضر زمردي",
        "desc": "أخضر هادي للفواتير والأرباح — يريّح العين في الشغل الطويل",
        "page": "#eefaf4", "panel": "#ffffff", "card": "#ffffff", "line": "#d3ecdf",
        "primary": "#059669", "primary2": "#065f46", "text": "#0f172a", "muted": "#557066",
        "header": "#065f46", "banner": ("#059669", "#0d9488"), "dark": False,
    },
    {
        "id": "graphite-glass",
        "name": "جرافيت زجاجي",
        "desc": "رمادي داكن + كروت زجاجية شفافة — عصري جداً وثابت على الشاشات الكبيرة",
        "page": "#15181d", "panel": "#1c2029", "card": "#242933", "line": "#333a46",
        "primary": "#38bdf8", "primary2": "#0284c7", "text": "#e8eef6", "muted": "#9aa9bc",
        "header": "#101317", "banner": ("#0284c7", "#1e3a8a"), "dark": True,
    },
    {
        "id": "warm-sand",
        "name": "رملي دافئ",
        "desc": "بيج/رملي مع ذهبي — مريح وأنيق، وبيتصور حلو في الطباعة",
        "page": "#faf6ee", "panel": "#fffdf8", "card": "#fffdf8", "line": "#ecdfc9",
        "primary": "#c2410c", "primary2": "#92400e", "text": "#1c1917", "muted": "#7c6f5f",
        "header": "#7c2d12", "banner": ("#c2410c", "#a16207"), "dark": False,
    },
]


def linear(size, top, bottom):
    img = Image.new("RGB", size, top)
    d = ImageDraw.Draw(img)
    w, h = size
    for y in range(h):
        t = y / max(1, h - 1)
        c = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3))
        d.line([(0, y), (w, y)], fill=c)
    return img


def hex2rgb(value):
    value = value.lstrip("#")
    return tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def style_preview(style) -> Image.Image:
    img = Image.new("RGB", (W, H), style["page"])
    d = ImageDraw.Draw(img)

    # ---------- الشريط العلوي ----------
    rounded(d, (0, 0, W, 62), 0, style["header"])
    logo_fill = style["primary"]
    d.ellipse((W - 44, 17, W - 16, 45), fill=logo_fill)
    draw_arabic(d, (W - 56, 22), "CASH ME", BOLD, 18, "#ffffff", "ra")
    menu_y = 19
    for i, label in enumerate(["القائمة", "الرئيسية", "كاش مى", "بحث"]):
        x = W - 300 - i * 120
        rounded(d, (x, menu_y, x + 108, menu_y + 24), 8, "#ffffff" if style["dark"] else "#f1f5f9",
                outline=style["line"])
        draw_arabic(d, (x + 54, menu_y + 5), label, REG, 11,
                    style["text"] if style["dark"] else "#334155", "ma")

    # ---------- البانر ----------
    banner = linear((W - 48, 120), hex2rgb(style["banner"][0]), hex2rgb(style["banner"][1]))
    img.paste(banner, (24, 80))
    bd = ImageDraw.Draw(img)
    rounded(bd, (24, 80, W - 24, 200), 16, None, outline=style["line"])
    draw_arabic(bd, (W - 60, 100), "CASH ME", BOLD, 30, "#ffffff", "ra")
    draw_arabic(bd, (W - 60, 140), "نظام المبيعات ونقاط البيع الأسهل في مصر", REG, 14, "#f8fafc", "ra")
    d.ellipse((60, 96, 150, 186), fill="#ffffff22")

    # ---------- شبكة الكروت 4×2 ----------
    titles = ["شاشة البيع", "المشتريات", "مرتجع بيع", "مرتجع شراء",
              "الأصناف", "العملاء والموردون", "الفواتير", "التقارير"]
    x0, y0 = 24, 220
    gap = 14
    cw = (W - 48 - gap * 3) // 4
    ch = 132
    for index, title in enumerate(titles):
        col, row = index % 4, index // 4
        x = x0 + col * (cw + gap)
        y = y0 + row * (ch + gap)
        rounded(d, (x, y, x + cw, y + ch), 14, style["card"], outline=style["line"])
        rounded(d, (x + cw // 2 - 21, y + 18, x + cw // 2 + 21, y + 60), 12,
                style["primary"] + "33" if style["dark"] else "#fff3e8")
        d.ellipse((x + cw // 2 - 9, y + 30, x + cw // 2 + 9, y + 48), fill=style["primary"])
        draw_arabic(d, (x + cw // 2, y + 74), title, BOLD, 13, style["text"], "ma")
        draw_arabic(d, (x + cw // 2, y + 100), "اضغط للدخول", REG, 10, style["muted"], "ma")

    # ---------- فلاتر + شريط الحالة ----------
    fy = 520
    for i, label in enumerate(["الكل", "المبيعات", "المخزون", "الحسابات", "الإعدادات"]):
        x = W - 100 - i * 104
        active = i == 0
        rounded(d, (x - 96, fy, x, fy + 28), 14,
                style["primary"] if active else style["card"],
                outline=None if active else style["line"])
        draw_arabic(d, (x - 48, fy + 7), label, REG, 11,
                    "#ffffff" if active else style["muted"], "ma")

    # لوحة سفلية داكنة (ملخص)
    rounded(d, (24, 570, W - 24, 700), 16, style["panel"], outline=style["line"])
    summary = [("إجمالي اليوم", "18,450 ج.م"), ("المدفوع", "12,300 ج.م"), ("المتبقي", "6,150 ج.م")]
    for i, (label, value) in enumerate(summary):
        cx = W - 140 - i * 320
        draw_arabic(d, (cx, 596), label, REG, 12, style["muted"], "ma")
        draw_arabic(d, (cx, 628), value, BOLD, 26, style["primary"], "ma")
        if i:
            d.line([(cx + 150, 592), (cx + 150, 676)], fill=style["line"], width=1)

    # شريط الحالة
    d.rectangle((0, H - 34, W, H), fill=style["header"])
    draw_arabic(d, (24, H - 27), "النظام متصل", REG, 11, "#6ee7b7")
    draw_arabic(d, (W - 24, H - 27), "تنفيذ م/ وائل الجمال | 01222355769", REG, 11,
                "#cbd5e1", "ra")

    # اسم الستايل
    plate_w = 560
    top = H - 98
    rounded(d, (24, top, 24 + plate_w, top + 44), 10, "#00000099")
    draw_arabic(d, (24 + plate_w - 16, top + 8), style["name"], BOLD, 15, "#ffffff", "ra")
    draw_arabic(d, (40, top + 12), style["id"], REG, 10, "#cbd5e1", "la")
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    made = []
    for style in STYLES:
        image = style_preview(style)
        path = OUT / f"{style['id']}.png"
        image.save(path)
        made.append(path.name)
    print(f"[styles] {len(made)} previews → {OUT}")
    for name in made:
        print("  •", name)


if __name__ == "__main__":
    main()

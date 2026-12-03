"""يولّد ثلاث تصوّرات مختلفة جذرياً لهيئة برنامج CASH ME.

الفرق بينها في *الهيئة* لا الألوان:
  A — الشريط الجانبي: تنقّل عمودي على اليمين + لوحة محتوى عريضة
  B — لوحة الإطلاق: بحث في المنتصف + مربّعات كبيرة + شريط سفلي
  C — مساحة مقسومة: لوحة أرقام جانبية + شبكة وحدات + آخر الفواتير

    python3 scripts/make-layout-concepts.py
"""
from __future__ import annotations

import pathlib
import sys

from PIL import Image, ImageDraw

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from arabic_text import draw_arabic  # noqa: E402

OUT = pathlib.Path(__file__).resolve().parent.parent / "docs" / "layouts"
W, H = 1280, 820
BOLD = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
REG = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

ORANGE = "#f97316"
ORANGE_D = "#ea580c"
NAVY = "#0f172a"
NAVY_2 = "#1b2740"
LINE = "#27334d"
TXT = "#f1f5f9"
MUTED = "#93a5bd"
SIGN = "تنفيذ م/ وائل الجمال | 01222355769"


def rr(d, box, radius, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def text(d, xy, value, size=13, color="#fff", anchor="ra", bold=False):
    draw_arabic(d, xy, value, BOLD if bold else REG, size, color, anchor)


def gradient(size, top, bottom):
    img = Image.new("RGB", size, top)
    d = ImageDraw.Draw(img)
    w, h = size
    t0 = tuple(int(top[i:i + 2], 16) for i in (1, 3, 5))
    t1 = tuple(int(bottom[i:i + 2], 16) for i in (1, 3, 5))
    for y in range(h):
        k = y / max(1, h - 1)
        d.line([(0, y), (w, y)], fill=tuple(int(t0[i] + (t1[i] - t0[i]) * k) for i in range(3)))
    return img


def module_icon(d, cx, cy, color, size=22):
    """أيقونة رمزية بسيطة (مربّع + دائرة) بدل خطوط حقيقية."""
    d.ellipse((cx - size, cy - size, cx + size, cy + size), fill=color + "2e")
    d.ellipse((cx - size // 2, cy - size // 2, cx + size // 2, cy + size // 2), fill=color)


# ===========================================================================
#  التصوّر A — شريط جانبي
# ===========================================================================
def concept_rail() -> Image.Image:
    img = gradient((W, H), "#0b1220", "#101a2e")
    d = ImageDraw.Draw(img)
    rail_w = 104
    rx0 = W - rail_w

    # الشريط الجانبي
    rr(d, (rx0, 0, W, H), 0, "#080e18")
    d.line([(rx0, 0), (rx0, H)], fill=LINE, width=1)
    d.ellipse((rx0 + 33, 26, rx0 + 71, 64), fill=ORANGE)
    text(d, (rx0 + 52, 74), "CASH", 9, MUTED, "ma", True)

    items = ["الرئيسية", "البيع", "المخزون", "الحسابات", "التقارير", "الإعدادات"]
    for i, label in enumerate(items):
        y = 130 + i * 92
        active = i == 0
        if active:
            rr(d, (rx0 + 12, y - 6, W - 12, y + 66), 16, "#17233a")
            d.rectangle((rx0 + 12, y - 6, rx0 + 16, y + 66), fill=ORANGE)
        module_icon(d, rx0 + 52, y + 18, ORANGE if active else "#5b6b85", 15)
        text(d, (rx0 + 52, y + 46), label, 10, TXT if active else MUTED, "ma", active)

    # الشريط العلوي للمحتوى
    rr(d, (0, 0, rx0, 74), 0, "#0d1526")
    d.line([(0, 74), (rx0, 74)], fill=LINE, width=1)
    text(d, (rx0 - 28, 24), "لوحة التحكم", 20, TXT, "ra", True)
    text(d, (rx0 - 28, 50), "الأحد ١ ديسمبر ٢٠٢٦ — ٠١:١٥ ص", 11, MUTED)
    # بحث
    rr(d, (rx0 - 470, 20, rx0 - 190, 54), 17, "#16223a", LINE)
    text(d, (rx0 - 210, 28), "ابحث عن صنف أو فاتورة…", 11, MUTED)
    # أزرار
    rr(d, (rx0 - 620, 20, rx0 - 490, 54), 10, NAVY_2, LINE)
    text(d, (rx0 - 555, 28), "فاتورة جديدة", 11, TXT, "ma", True)

    # البطاقة الرئيسية (شاشة البيع)
    hero_w = rx0 - 380
    hero = gradient((hero_w, 210), ORANGE, "#9a3412")
    img.paste(hero, (28, 100))
    dh = ImageDraw.Draw(img)
    rr(dh, (28, 100, 28 + hero_w, 310), 20, None, "#ffb37a")
    text(dh, (28 + hero_w - 34, 126), "شاشة البيع", 30, "#ffffff", "ra", True)
    text(dh, (28 + hero_w - 34, 170), "ابدأ البيع فوراً — مسح باركود أو بحث بالاسم", 13, "#ffe8d5")
    rr(dh, (28 + hero_w - 300, 216, 28 + hero_w - 34, 268), 14, "#ffffff")
    text(dh, (28 + hero_w - 167, 230), "افتح شاشة البيع", 13, ORANGE_D, "ma", True)
    dh.ellipse((70, 196, 210, 296), fill="#ffffff1f")

    # إحصاءات
    stats = [("مبيعات اليوم", "18,450", ORANGE), ("فواتير", "42", "#38bdf8"),
             ("أصناف", "1,204", "#34d399"), ("قيمة المخزون", "96,300", "#a78bfa")]
    sx = 28
    card_w = (hero_w - 3 * 14) // 4
    for i, (label, value, color) in enumerate(stats):
        x = sx + i * (card_w + 14)
        rr(d, (x, 330, x + card_w, 434), 14, NAVY_2, LINE)
        rr(d, (x + 14, 344, x + 20, 420), 3, color)
        text(d, (x + card_w - 16, 350), label, 11, MUTED)
        text(d, (x + card_w - 16, 376), value, 26, color, "ra", True)
        text(d, (x + card_w - 16, 412), "ج.م", 10, MUTED)

    # وحدات سريعة
    text(d, (28 + hero_w, 460), "وحدات سريعة", 14, MUTED, "ra", True)
    mods = ["المشتريات", "مرتجع بيع", "مرتجع شراء", "الأصناف", "العملاء", "الموردون", "الفواتير", "التقارير"]
    gx0, gy0 = 28, 486
    mw = (hero_w - 3 * 12) // 4
    for i, name in enumerate(mods):
        col, row = i % 4, i // 4
        x = gx0 + col * (mw + 12)
        y = gy0 + row * 92
        rr(d, (x, y, x + mw, y + 80), 13, "#141f36", "#223049")
        module_icon(d, x + mw - 30, y + 26, ORANGE, 13)
        text(d, (x + mw - 16, y + 52), name, 12, TXT, "ra", True)

    # بانر جانبي
    px = 28 + hero_w + 20
    pw = rx0 - px - 28
    rr(d, (px, 100, px + pw, 434), 18, "#141f36", LINE)
    text(d, (px + pw - 20, 118), "ملخص الصندوق", 14, TXT, "ra", True)
    rows = [("نقدي", "9,200"), ("بطاقة", "5,300"), ("فودافون كاش", "3,950")]
    for i, (label, value) in enumerate(rows):
        y = 154 + i * 48
        text(d, (px + pw - 20, y), label, 11, MUTED)
        text(d, (px + pw - 20, y + 18), value + " ج.م", 15, TXT, "ra", True)
        d.line([(px + 20, y + 40), (px + pw - 20, y + 40)], fill="#1f2b42")
    rr(d, (px + 20, 320, px + pw - 20, 366), 12, ORANGE)
    text(d, (px + pw // 2, 334), "إغلاق اليوم", 12, "#ffffff", "ma", True)
    text(d, (px + pw // 2, 392), SIGN, 9, "#5f7191", "ma")

    d.rectangle((0, H - 30, W, H), fill="#080e18")
    text(d, (20, H - 23), "النظام متصل · نسخة مرخصة", 10, "#6ee7b7")
    text(d, (rx0 - 24, H - 23), "CASH ME 3.0", 10, MUTED, "ra")
    return img


# ===========================================================================
#  التصوّر B — لوحة الإطلاق
# ===========================================================================
def concept_launcher() -> Image.Image:
    img = gradient((W, H), "#111827", "#0b1220")
    d = ImageDraw.Draw(img)

    # شعار أعلى المنتصف
    d.ellipse((W // 2 - 26, 34, W // 2 + 26, 86), fill=ORANGE)
    text(d, (W // 2, 96), "CASH ME", 16, TXT, "ma", True)

    # بحث كبير
    rr(d, (W // 2 - 330, 138, W // 2 + 330, 196), 29, "#182337", "#2b3a55")
    text(d, (W // 2 + 290, 154), "ابحث عن صنف، عميل، فاتورة…", 13, MUTED)
    d.ellipse((W // 2 - 306, 154, W // 2 - 276, 184), outline=ORANGE, width=2)

    # تبويبات
    tabs = ["الكل", "مبيعات", "مخزون", "حسابات", "تقارير", "إعدادات"]
    total = 0
    for tab in tabs:
        w = 78 if tab != "الكل" else 68
        total += w + 10
    x = W // 2 - total // 2
    for tab in tabs:
        w = 78 if tab != "الكل" else 68
        active = tab == "الكل"
        rr(d, (x, 220, x + w, 252), 16, ORANGE if active else "#16223a",
           None if active else "#28374f")
        text(d, (x + w // 2, 229), tab, 11, "#fff" if active else MUTED, "ma", active)
        x += w + 10

    # شبكة مربّعات كبيرة 4×2
    mods = [("شاشة البيع", ORANGE), ("المشتريات", "#38bdf8"), ("مرتجع بيع", "#f472b6"),
            ("مرتجع شراء", "#a78bfa"), ("الأصناف", "#34d399"), ("العملاء", "#fbbf24"),
            ("الفواتير", "#60a5fa"), ("التقارير", "#fb7185")]
    gx, gy = 90, 286
    tw = (W - 2 * gx - 3 * 16) // 4
    th = 148
    for i, (name, color) in enumerate(mods):
        col, row = i % 4, i // 4
        x = gx + col * (tw + 16)
        y = gy + row * (th + 16)
        rr(d, (x, y, x + tw, y + th), 22, "#182337", "#26354e")
        d.ellipse((x + tw // 2 - 27, y + 26, x + tw // 2 + 27, y + 80), fill=color + "30")
        d.ellipse((x + tw // 2 - 12, y + 41, x + tw // 2 + 12, y + 65), fill=color)
        text(d, (x + tw // 2, y + 96), name, 14, TXT, "ma", True)
        text(d, (x + tw // 2, y + 120), "اضغط للفتح", 10, "#7d8ea8", "ma")

    # شريط سفلي (Dock)
    dy = 646
    rr(d, (200, dy, W - 200, dy + 92), 30, "#16223a", "#2b3a55")
    dock = [("بيع جديد", ORANGE), ("مرتجع", "#38bdf8"), ("طباعة", "#a78bfa"),
            ("نسخ احتياطي", "#34d399"), ("إعدادات", "#fbbf24")]
    step = (W - 400 - 100) // (len(dock) - 1)
    for i, (label, color) in enumerate(dock):
        cx = 200 + 50 + i * step
        d.ellipse((cx - 20, dy + 14, cx + 20, dy + 54), fill=color + "33")
        d.ellipse((cx - 9, dy + 25, cx + 9, dy + 43), fill=color)
        text(d, (cx, dy + 64), label, 10, TXT, "ma", True)

    text(d, (W // 2, dy + 110), "إجمالي اليوم 18,450 ج.م · 42 فاتورة", 12, MUTED, "ma")
    text(d, (W // 2, H - 30), SIGN, 10, "#54637d", "ma")
    return img


# ===========================================================================
#  التصوّر C — مساحة مقسومة
# ===========================================================================
def concept_split() -> Image.Image:
    img = Image.new("RGB", (W, H), "#eef2f8")
    d = ImageDraw.Draw(img)

    # شريط علوي رفيع
    rr(d, (0, 0, W, 56), 0, "#ffffff")
    d.line([(0, 56), (W, 56)], fill="#dde5f0", width=1)
    d.ellipse((W - 44, 16, W - 18, 42), fill=ORANGE)
    text(d, (W - 54, 22), "CASH ME", 15, "#0f172a", "ra", True)
    for i, label in enumerate(["الرئيسية", "البيع", "التقارير", "الإعدادات"]):
        text(d, (W - 220 - i * 110, 22), label, 11, "#475569")

    # اللوحة الجانبية اليسرى
    px0, pw = 20, 340
    rr(d, (px0, 76, px0 + pw, H - 20), 18, "#0f172a")
    text(d, (px0 + pw - 20, 96), "متجر الجمل", 17, "#ffffff", "ra", True)
    text(d, (px0 + pw - 20, 124), "الأحد ١ ديسمبر — ٠١:١٥ ص", 10, "#8ea1ba")

    big = [("إجمالي اليوم", "18,450", ORANGE), ("المحصّل", "12,300", "#34d399"),
           ("المتبقي", "6,150", "#fbbf24")]
    for i, (label, value, color) in enumerate(big):
        y = 158 + i * 92
        rr(d, (px0 + 16, y, px0 + pw - 16, y + 78), 13, "#1b2740")
        text(d, (px0 + pw - 30, y + 12), label, 11, "#93a5bd")
        text(d, (px0 + pw - 30, y + 34), value, 24, color, "ra", True)
        text(d, (px0 + 30, y + 44), "ج.م", 10, "#93a5bd", "la")

    text(d, (px0 + pw - 20, 452), "طلبات سريعة", 12, "#93a5bd", "ra", True)
    quick = ["فاتورة جديدة", "مرتجع", "طباعة آخر فاتورة", "نسخة احتياطية"]
    for i, label in enumerate(quick):
        y = 476 + i * 52
        rr(d, (px0 + 16, y, px0 + pw - 16, y + 44), 11, "#1b2740", "#2a3852")
        text(d, (px0 + pw - 30, y + 12), label, 11, "#e8eef6")
        d.ellipse((px0 + 30, y + 15, px0 + 44, y + 29), fill=ORANGE)

    text(d, (px0 + pw // 2, H - 54), SIGN, 9, "#5f7191", "ma")

    # المنطقة اليمنى: شبكة وحدات
    gx = px0 + pw + 20
    gw = W - gx - 20
    text(d, (W - 24, 74), "ماذا تريد أن تنجز الآن؟", 19, "#0f172a", "ra", True)
    mods = ["شاشة البيع", "المشتريات", "مرتجع بيع", "مرتجع شراء",
            "الأصناف", "العملاء والموردون", "الفواتير", "التقارير",
            "المستخدمون", "إعدادات", "قاعدة البيانات", "الباركود"]
    mw = (gw - 2 * 14) // 3
    mh = 108
    for i, name in enumerate(mods):
        col, row = i % 3, i // 3
        x = W - 24 - mw - col * (mw + 14)
        y = 108 + row * (mh + 14)
        rr(d, (x, y, x + mw, y + mh), 14, "#ffffff", "#e0e8f2")
        d.rectangle((x + mw - 5, y + 16, x + mw, y + mh - 16), fill=ORANGE)
        text(d, (x + mw - 22, y + 22), name, 13, "#0f172a", "ra", True)
        text(d, (x + mw - 22, y + 46), "اضغط للدخول", 10, "#7b8aa0")
        d.ellipse((x + 20, y + mh - 44, x + 46, y + mh - 18), fill="#fff3e8")
        d.ellipse((x + 28, y + mh - 36, x + 38, y + mh - 26), fill=ORANGE)

    # آخر الفواتير — شريط سفلي
    ly = 108 + 4 * (mh + 14) + 4
    rr(d, (gx, ly, W - 24, ly + 96), 14, "#ffffff", "#e0e8f2")
    text(d, (W - 40, ly + 12), "آخر الفواتير", 12, "#0f172a", "ra", True)
    for i, (num, val) in enumerate([("#1042", "1,250"), ("#1041", "640"), ("#1040", "2,100"), ("#1039", "380")]):
        cx = W - 130 - i * 180
        text(d, (cx, ly + 38), num, 11, "#7b8aa0")
        text(d, (cx, ly + 58), val + " ج.م", 13, "#0f172a", "ra", True)

    d.rectangle((0, H - 22, W, H), fill="#ffffff")
    text(d, (20, H - 17), "النظام متصل · نسخة مرخصة", 9, "#16a34a")
    text(d, (W - 20, H - 17), "CASH ME 3.0", 9, "#94a3b8", "ra")
    return img


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for name, fn in [("concept-a-rail", concept_rail),
                     ("concept-b-launcher", concept_launcher),
                     ("concept-c-split", concept_split)]:
        fn().save(OUT / f"{name}.png")
        print("  ✓", f"{name}.png")
    print(f"[layouts] → {OUT}")


if __name__ == "__main__":
    main()

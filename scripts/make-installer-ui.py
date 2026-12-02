#!/usr/bin/env python3
"""
يولّد صور واجهة المثبّت الجديدة (860×600):

  art/panel-<page>.bmp   لوحة الصورة اليسرى 330×600 لكل صفحة
  art/page-<page>.bmp    خلفية كاملة 860×600 (شريط عنوان + محتوى ثابت)
  art/btn-*.bmp          أزرار (برتقالي / ثانوي / إغلاق)
  art/bar-track.bmp      خلفية شريط التقدم
  art/bar-fill.bmp       تعبئة الشريط (تُمدَّد)
"""
import json
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from arabic_text import draw_arabic  # noqa: E402

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "desktop" / "build" / "art"
OUT.mkdir(parents=True, exist_ok=True)
VERSION = json.loads((ROOT / "desktop" / "package.json").read_text())["version"]
BOLD = str(ROOT / "desktop" / "build" / "fonts" / "cairo-bold.ttf")
REG = str(ROOT / "desktop" / "build" / "fonts" / "cairo-regular.ttf")
LOGO = Image.open(ROOT / "public" / "logo-orange.png").convert("RGBA")

W, H = 860, 600
ART_W = 330
ORANGE = (234, 88, 12)
ORANGE_DARK = (194, 65, 12)
NAVY = (15, 23, 42)
MUTED = (100, 116, 139)
LIGHT = (247, 249, 252)
WHITE = (255, 255, 255)

PAGES = {
    "welcome": ("مرحباً بك في CASH ME", "نظام المبيعات ونقاط البيع الأسرع في مصر —\nيعمل بالكامل بدون إنترنت.", "الخطوة ١ من ٣"),
    "directory": ("اختر مكان التثبيت", "يفضّل الإبقاء على المسار الافتراضي في القرص C.\nسيتاح لك تغيير المجلد من الصندوق أدناه.", "الخطوة ٢ من ٣"),
    "install": ("جاري تثبيت البرنامج", "لحظات قليلة ويصبح البرنامج جاهزاً للعمل\nعلى جهازك مع قاعدة بياناته المحلية.", "الخطوة ٣ من ٣"),
    "finish": ("تم التثبيت بنجاح", "اضغط «إنهاء» لبدء الجولة التعريفية\nثم فتح البرنامج على شاشة إنشاء حساب المالك.", "تم التثبيت"),
}


def vertical(width, height, top, bottom):
    img = Image.new("RGB", (width, height), top)
    d = ImageDraw.Draw(img)
    for y in range(height):
        t = y / max(1, height - 1)
        d.line([(0, y), (width, y)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return img.convert("RGBA")


def glow(img, center, radius, color, alpha):
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    cx, cy = center
    for step in range(30, 0, -1):
        r = int(radius * step / 30)
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (int(alpha * (1 - step / 30) ** 1.8),))
    return Image.alpha_composite(img, layer.filter(ImageFilter.GaussianBlur(18)))


def art_panel(title, subtitle, badge):
    panel = vertical(ART_W, H, (10, 17, 30), (22, 36, 58))
    panel = glow(panel, (110, 120), 240, ORANGE, 130)
    panel = glow(panel, (40, H - 40), 220, (56, 189, 248), 60)

    # بطاقة الشعار
    size = 120
    plate = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(plate).rounded_rectangle([0, 0, size - 1, size - 1], radius=30, fill=(255, 255, 255, 255))
    logo = LOGO.copy()
    logo.thumbnail((96, 96), Image.LANCZOS)
    plate.alpha_composite(logo, ((size - logo.width) // 2, (size - logo.height) // 2))
    shadow = Image.new("RGBA", (size + 70, size + 70), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([35, 40, 35 + size, 40 + size], radius=32, fill=(0, 0, 0, 170))
    panel.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)), ((ART_W - size) // 2 - 35, 96 - 40))
    panel.alpha_composite(plate, ((ART_W - size) // 2, 96))

    d = ImageDraw.Draw(panel)
    draw_arabic(d, (ART_W // 2, 250), "CASH ME", BOLD, 28, WHITE, "ma")
    draw_arabic(d, (ART_W // 2, 292), title, REG, 13, (255, 214, 184), "ma")
    d.line([(60, 330), (ART_W - 60, 330)], fill=ORANGE, width=2)

    y = 352
    for line in subtitle.split("\n"):
        draw_arabic(d, (ART_W // 2, y), line, REG, 11, (168, 186, 208), "ma")
        y += 22

    d.rounded_rectangle([ART_W // 2 - 64, y + 26, ART_W // 2 + 64, y + 62], radius=18, fill=ORANGE)
    draw_arabic(d, (ART_W // 2, y + 36), badge, BOLD, 11, WHITE, "ma")

    draw_arabic(d, (ART_W // 2, H - 52), f"إصدار {VERSION}", REG, 9, (120, 138, 160), "ma")
    draw_arabic(d, (ART_W // 2, H - 32), "تنفيذ م/ وائل الجمال | 01222355769", REG, 9, (251, 146, 60), "ma")
    return panel


def page_background(panel, title, subtitle, show_tips=False):
    page = Image.new("RGB", (W, H), LIGHT)
    page.paste(panel.convert("RGB"), (0, 0))
    d = ImageDraw.Draw(page)

    # شريط العنوان المخصص (56px) فوق المحتوى — يمتد على العرض كله
    bar = Image.new("RGBA", (W, 56), (0, 0, 0, 0))
    bd = ImageDraw.Draw(bar)
    bd.rectangle([0, 0, W, 56], fill=(255, 255, 255, 255))
    bar.paste(panel.convert("RGBA").crop((0, 0, ART_W, 56)), (0, 0))
    page.paste(bar.convert("RGB"), (0, 0))
    d.line([(0, 55), (W, 55)], fill=(226, 232, 240), width=1)

    # أيقونة + عنوان التطبيق في الشريط (على يمين المنطقة الفاتحة)
    icon = LOGO.copy()
    icon.thumbnail((26, 26), Image.LANCZOS)
    page.paste(icon, (W - 46, 15), icon)
    draw_arabic(d, (W - 58, 17), f"CASH ME — Setup {VERSION}", REG, 12, (71, 85, 105), "ra")

    # دائرة الإغلاق (يسار الشريط)
    d.ellipse([16, 18, 36, 38], fill=(254, 226, 226))
    d.line([(21, 23), (31, 33)], fill=(185, 28, 28), width=2)
    d.line([(31, 23), (21, 33)], fill=(185, 28, 28), width=2)

    # المحتوى الثابت
    x = ART_W + 44
    draw_arabic(d, (W - 44, 92), title, BOLD, 26, NAVY, "ra")
    y = 140
    for line in subtitle.split("\n"):
        draw_arabic(d, (W - 44, y), line, REG, 14, MUTED, "ra")
        y += 26
    return page, y


def header_strip():
    """شريط العنوان المخصص 860×56 (يُستخدم كصورة واحدة في المثبّت)."""
    bar = Image.new("RGB", (W, 56), (255, 255, 255))
    d = ImageDraw.Draw(bar)
    d.rectangle([0, 0, 6, 56], fill=(234, 88, 12))
    d.line([(0, 55), (W, 55)], fill=(226, 232, 240), width=1)
    icon = LOGO.copy()
    icon.thumbnail((26, 26), Image.LANCZOS)
    bar.paste(icon, (W - 46, 15), icon)
    draw_arabic(d, (W - 58, 17), f"CASH ME — Setup {VERSION}", REG, 12, (71, 85, 105), "ra")
    d.ellipse([16, 18, 36, 38], fill=(254, 226, 226))
    d.line([(21, 23), (31, 33)], fill=(185, 28, 28), width=2)
    d.line([(31, 23), (21, 33)], fill=(185, 28, 28), width=2)
    return bar


def button(text, width=140, height=42, primary=True, hover=False):
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    fill = ORANGE_DARK if hover and primary else ORANGE if primary else (255, 255, 255)
    d.rounded_rectangle([0, 0, width - 1, height - 1], radius=10, fill=fill,
                        outline=None if primary else (203, 213, 225), width=0 if primary else 1)
    draw_arabic(d, (width // 2, height // 2 - 10), text, BOLD, 14,
                WHITE if primary else (51, 65, 85), "ma")
    return img.convert("RGB")


def main():
    for page, (title, subtitle, badge) in PAGES.items():
        panel = art_panel(title, subtitle, badge)
        panel.convert("RGB").save(OUT / f"panel-{page}.bmp", "BMP")
        background, _ = page_background(panel, title, subtitle)
        background.save(OUT / f"page-{page}.bmp", "BMP")

    header_strip().save(OUT / "hdr.bmp", "BMP")
    button("تثبيت الآن").save(OUT / "btn-primary.bmp", "BMP")
    button("التالي", primary=True).save(OUT / "btn-next.bmp", "BMP")
    button("إنهاء", primary=True).save(OUT / "btn-finish.bmp", "BMP")
    button("إلغاء", primary=False).save(OUT / "btn-secondary.bmp", "BMP")
    button("رجوع", primary=False, width=110).save(OUT / "btn-back.bmp", "BMP")

    track = Image.new("RGB", (32, 10), (226, 232, 240))
    track.save(OUT / "bar-track.bmp", "BMP")
    fill = Image.new("RGB", (8, 10), ORANGE)
    fill.save(OUT / "bar-fill.bmp", "BMP")
    print("[installer-ui] generated", len(list(OUT.glob('*.bmp'))), "bitmaps")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""
يولّد صور واجهة المثبّت المخصصة (installer-custom.nsi) — نافذة 1000×700:

  art/panel-<page>.bmp   لوحة اليسار 380×636 لكل حالة (ترحيب/مجلد/تثبيت/نهاية)
  art/hdr.bmp            الشريط العلوي 1000×64
  art/content.bmp        خلفية منطقة المحتوى 620×636
  art/bar-track.bmp      مسار شريط التقدم 528×10
  art/bar-fill.bmp       تعبئة الشريط 528×10 (تُقصّ حسب النسبة)
  art/btn-*.bmp          أزرار ملونة (احتياطية)

النسخة تُقرأ من desktop/package.json فلا تختلف عن رقم البرنامج.

    python3 scripts/make-installer-ui.py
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

# ---- أبعاد الواجهة (مطابقة لتعريفات installer-custom.nsi) ----
W, H = 1000, 700
HDR_H = 64
ART_W = 380
PANEL_H = H - HDR_H          # 636
CONTENT_W = W - ART_W        # 620
BAR_W, BAR_H = 528, 10

# ---- لوحة الألوان الجديدة: كحلي ملكي + ذهبي (ألوان اللوجو والبانر) ----
NAVY_TOP = (8, 20, 42)
NAVY_BOT = (18, 58, 107)
GOLD = (251, 191, 36)
GOLD_DEEP = (217, 160, 12)
SKY = (59, 130, 246)
SOFT = (191, 219, 254)
BODY = (178, 196, 220)
FOOT = (125, 145, 170)
INK = (15, 23, 42)
WHITE = (255, 255, 255)
LIGHT_TOP = (248, 250, 252)
LIGHT_BOT = (235, 240, 247)
MUTED = (100, 116, 139)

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


def horizontal(width, height, left, right):
    img = Image.new("RGB", (width, height), left)
    d = ImageDraw.Draw(img)
    for x in range(width):
        t = x / max(1, width - 1)
        d.line([(x, 0), (x, height)], fill=tuple(int(left[i] + (right[i] - left[i]) * t) for i in range(3)))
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
    panel = vertical(ART_W, PANEL_H, NAVY_TOP, NAVY_BOT)
    panel = glow(panel, (ART_W // 2, 140), 260, SKY, 80)
    panel = glow(panel, (ART_W - 30, PANEL_H - 70), 240, GOLD, 60)

    # بطاقة الشعار
    size = 132
    plate = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(plate).rounded_rectangle([0, 0, size - 1, size - 1], radius=32, fill=(255, 255, 255, 255))
    logo = LOGO.copy()
    logo.thumbnail((104, 104), Image.LANCZOS)
    plate.alpha_composite(logo, ((size - logo.width) // 2, (size - logo.height) // 2))
    shadow = Image.new("RGBA", (size + 70, size + 70), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([35, 40, 35 + size, 40 + size], radius=34, fill=(0, 0, 0, 170))
    panel.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)), ((ART_W - size) // 2 - 35, 100 - 40))
    panel.alpha_composite(plate, ((ART_W - size) // 2, 100))

    d = ImageDraw.Draw(panel)
    draw_arabic(d, (ART_W // 2, 268), "CASH ME", BOLD, 30, WHITE, "ma")
    draw_arabic(d, (ART_W // 2, 314), title, REG, 15, SOFT, "ma")
    d.line([(70, 356), (ART_W - 70, 356)], fill=GOLD, width=2)

    y = 380
    for line in subtitle.split("\n"):
        draw_arabic(d, (ART_W // 2, y), line, REG, 12, BODY, "ma")
        y += 26

    d.rounded_rectangle([ART_W // 2 - 72, y + 24, ART_W // 2 + 72, y + 62], radius=19, fill=GOLD)
    draw_arabic(d, (ART_W // 2, y + 34), badge, BOLD, 12, INK, "ma")

    draw_arabic(d, (ART_W // 2, PANEL_H - 58), f"إصدار {VERSION}", REG, 10, FOOT, "ma")
    draw_arabic(d, (ART_W // 2, PANEL_H - 36), "تنفيذ م/ وائل الجمال | 01222355769", REG, 10, GOLD, "ma")
    return panel


def header_strip():
    """الشريط العلوي 1000×64 — تدرّج كحلي مع خط ذهبي."""
    bar = horizontal(W, HDR_H, NAVY_TOP, NAVY_BOT)
    d = ImageDraw.Draw(bar)
    d.rectangle([0, HDR_H - 3, W, HDR_H], fill=GOLD)
    icon = LOGO.copy()
    icon.thumbnail((36, 36), Image.LANCZOS)
    bar.alpha_composite(icon, (W - 56, (HDR_H - icon.height) // 2))
    draw_arabic(d, (W - 68, 20), f"CASH ME — Setup {VERSION}", BOLD, 16, WHITE, "ra")
    draw_arabic(d, (20, 24), "تنفيذ م/ وائل الجمال", REG, 11, SOFT, "la")
    d.ellipse([W - 30, 8, W - 26, 12], fill=GOLD)
    return bar


def content_background():
    """خلفية منطقة المحتوى الفاتحة 620×636 مع توهج خفيف."""
    bg = vertical(CONTENT_W, PANEL_H, LIGHT_TOP, LIGHT_BOT)
    bg = glow(bg, (CONTENT_W - 70, PANEL_H - 80), 220, SKY, 22)
    bg = glow(bg, (70, 70), 170, GOLD, 18)
    return bg


def button(text, width=150, height=48, primary=True):
    img = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if primary:
        d.rounded_rectangle([0, 0, width - 1, height - 1], radius=12, fill=GOLD)
        draw_arabic(d, (width // 2, height // 2 - 11), text, BOLD, 16, INK, "ma")
    else:
        d.rounded_rectangle([0, 0, width - 1, height - 1], radius=12, fill=(255, 255, 255), outline=(203, 213, 225))
        draw_arabic(d, (width // 2, height // 2 - 11), text, BOLD, 15, (51, 65, 85), "ma")
    return img.convert("RGB")


def main():
    for page, (title, subtitle, badge) in PAGES.items():
        art_panel(title, subtitle, badge).convert("RGB").save(OUT / f"panel-{page}.bmp", "BMP")
    header_strip().convert("RGB").save(OUT / "hdr.bmp", "BMP")
    content_background().convert("RGB").save(OUT / "content.bmp", "BMP")

    track = Image.new("RGB", (BAR_W, BAR_H), (226, 232, 240))
    track.save(OUT / "bar-track.bmp", "BMP")
    fill = horizontal(BAR_W, BAR_H, GOLD, GOLD_DEEP)
    fill.convert("RGB").save(OUT / "bar-fill.bmp", "BMP")

    button("تثبيت الآن").save(OUT / "btn-primary.bmp", "BMP")
    button("متابعة").save(OUT / "btn-next.bmp", "BMP")
    button("إنهاء").save(OUT / "btn-finish.bmp", "BMP")
    button("إلغاء", width=100, primary=False).save(OUT / "btn-secondary.bmp", "BMP")
    button("رجوع", width=90, primary=False).save(OUT / "btn-back.bmp", "BMP")
    print(f"[installer-ui] {VERSION} -> panels {ART_W}x{PANEL_H}, hdr {W}x{HDR_H}, content {CONTENT_W}x{PANEL_H}")


if __name__ == "__main__":
    main()
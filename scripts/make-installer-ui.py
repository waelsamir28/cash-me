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

# ---- لوحة الألوان: Windows 11 Dark (Fluent Design System) ----
WIN11_BG = (32, 32, 32)          # #202020 — Mica dark content surface
WIN11_HDR = (25, 25, 25)         # #191919 — Dark title/header bar
WIN11_PANEL_TOP = (22, 24, 30)   # #16181E — Deep Fluent dark panel
WIN11_PANEL_BOT = (30, 34, 44)   # #1E222C
WIN11_CARD = (43, 43, 43)        # #2B2B2B — Elevated card / input
WIN11_BORDER = (58, 58, 58)      # #3A3A3A — 1px Fluent stroke
WIN11_ACCENT = (0, 120, 212)     # #0078D4 — Windows 11 Accent Blue
WIN11_ACCENT_LT = (96, 205, 255) # #60CDFF — Windows 11 Dark Accent Highlight
ORANGE = (249, 115, 22)          # #F97316 — CASH ME brand accent
WHITE = (243, 243, 243)          # #F3F3F3 — Win11 Primary Text
SOFT = (180, 215, 245)
BODY = (200, 204, 212)           # #C8CCD4 — Win11 Secondary Text
FOOT = (140, 145, 155)           # #8C919B — Win11 Muted Text
TRACK_BG = (52, 52, 52)          # #343434 — Win11 Progress track
BTN_SEC_BG = (45, 45, 45)        # #2D2D2D — Win11 Secondary button
BTN_SEC_BORDER = (66, 66, 66)    # #424242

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
    panel = vertical(ART_W, PANEL_H, WIN11_PANEL_TOP, WIN11_PANEL_BOT)
    panel = glow(panel, (ART_W // 2, 165), 250, WIN11_ACCENT, 65)
    panel = glow(panel, (ART_W // 2, 165), 140, ORANGE, 38)
    panel = glow(panel, (ART_W - 40, PANEL_H - 80), 210, WIN11_ACCENT_LT, 25)

    # بطاقة الشعار الداكنة (Fluent Elevated Card)
    size = 128
    plate = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(plate).rounded_rectangle(
        [0, 0, size - 1, size - 1],
        radius=26,
        fill=WIN11_CARD + (245,),
        outline=WIN11_BORDER + (255,),
        width=1,
    )
    logo = LOGO.copy()
    logo.thumbnail((96, 96), Image.LANCZOS)
    plate.alpha_composite(logo, ((size - logo.width) // 2, (size - logo.height) // 2))
    shadow = Image.new("RGBA", (size + 70, size + 70), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([35, 42, 35 + size, 42 + size], radius=28, fill=(0, 0, 0, 180))
    panel.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(18)), ((ART_W - size) // 2 - 35, 98 - 42))
    panel.alpha_composite(plate, ((ART_W - size) // 2, 98))

    d = ImageDraw.Draw(panel)
    draw_arabic(d, (ART_W // 2, 260), "CASH ME", BOLD, 30, WHITE, "ma")
    draw_arabic(d, (ART_W // 2, 306), title, REG, 15, SOFT, "ma")
    d.line([(72, 348), (ART_W - 72, 348)], fill=WIN11_BORDER, width=1)

    y = 372
    for line in subtitle.split("\n"):
        draw_arabic(d, (ART_W // 2, y), line, REG, 12, BODY, "ma")
        y += 26

    d.rounded_rectangle(
        [ART_W // 2 - 74, y + 22, ART_W // 2 + 74, y + 58],
        radius=18,
        fill=WIN11_ACCENT,
        outline=WIN11_ACCENT_LT,
        width=1,
    )
    draw_arabic(d, (ART_W // 2, y + 31), badge, BOLD, 12, WHITE, "ma")

    draw_arabic(d, (ART_W // 2, PANEL_H - 58), f"إصدار {VERSION}", REG, 10, FOOT, "ma")
    draw_arabic(d, (ART_W // 2, PANEL_H - 36), "تنفيذ م/ وائل الجمال | 01222355769", REG, 10, WIN11_ACCENT_LT, "ma")
    # حد فاصل رفيع بأسلوب Windows 11
    d.line([(ART_W - 1, 0), (ART_W - 1, PANEL_H)], fill=WIN11_BORDER, width=1)
    return panel


def header_strip():
    """الشريط العلوي 1000×64 — نمط Windows 11 Dark مع حد سفلي رفيع."""
    bar = Image.new("RGBA", (W, HDR_H), WIN11_HDR + (255,))
    d = ImageDraw.Draw(bar)
    d.line([(0, HDR_H - 1), (W, HDR_H - 1)], fill=WIN11_BORDER, width=1)
    icon = LOGO.copy()
    icon.thumbnail((34, 34), Image.LANCZOS)
    bar.alpha_composite(icon, (W - 54, (HDR_H - icon.height) // 2))
    draw_arabic(d, (W - 66, 20), f"CASH ME — Setup {VERSION}", BOLD, 15, WHITE, "ra")
    draw_arabic(d, (22, 23), "تنفيذ م/ وائل الجمال", REG, 11, FOOT, "la")
    return bar


def content_background():
    """خلفية منطقة المحتوى الداكنة 620×636 (#202020 Windows 11 Mica Dark)."""
    bg = Image.new("RGBA", (CONTENT_W, PANEL_H), WIN11_BG + (255,))
    d = ImageDraw.Draw(bg)
    # خط فاصل رفيع أعلى شريط الأزرار السفلي
    d.line([(36, PANEL_H - 88), (CONTENT_W - 36, PANEL_H - 88)], fill=(45, 45, 45), width=1)
    return bg


def button(text, width=150, height=48, primary=True):
    img = Image.new("RGBA", (width, height), WIN11_BG + (255,))
    d = ImageDraw.Draw(img)
    if primary:
        d.rounded_rectangle(
            [0, 0, width - 1, height - 1],
            radius=8,
            fill=WIN11_ACCENT,
            outline=(36, 146, 230),
            width=1,
        )
        draw_arabic(d, (width // 2, height // 2 - 11), text, BOLD, 15, (255, 255, 255), "ma")
    else:
        d.rounded_rectangle(
            [0, 0, width - 1, height - 1],
            radius=8,
            fill=BTN_SEC_BG,
            outline=BTN_SEC_BORDER,
            width=1,
        )
        draw_arabic(d, (width // 2, height // 2 - 10), text, REG, 14, WHITE, "ma")
    return img.convert("RGB")


def main():
    for page, (title, subtitle, badge) in PAGES.items():
        art_panel(title, subtitle, badge).convert("RGB").save(OUT / f"panel-{page}.bmp", "BMP")
    header_strip().convert("RGB").save(OUT / "hdr.bmp", "BMP")
    content_background().convert("RGB").save(OUT / "content.bmp", "BMP")

    track = Image.new("RGB", (BAR_W, BAR_H), WIN11_BG)
    td = ImageDraw.Draw(track)
    td.rounded_rectangle([0, 0, BAR_W - 1, BAR_H - 1], radius=5, fill=TRACK_BG)
    track.save(OUT / "bar-track.bmp", "BMP")
    fill = horizontal(BAR_W, BAR_H, WIN11_ACCENT, WIN11_ACCENT_LT)
    fill.convert("RGB").save(OUT / "bar-fill.bmp", "BMP")

    button("تثبيت الآن").save(OUT / "btn-primary.bmp", "BMP")
    button("متابعة").save(OUT / "btn-next.bmp", "BMP")
    button("إنهاء").save(OUT / "btn-finish.bmp", "BMP")
    button("إلغاء", width=100, primary=False).save(OUT / "btn-secondary.bmp", "BMP")
    button("رجوع", width=90, primary=False).save(OUT / "btn-back.bmp", "BMP")
    button("تغيير…", width=94, height=44, primary=False).save(OUT / "btn-browse.bmp", "BMP")
    print(f"[installer-ui] {VERSION} (Windows 11 Dark) -> panels {ART_W}x{PANEL_H}, hdr {W}x{HDR_H}, content {CONTENT_W}x{PANEL_H}")


if __name__ == "__main__":
    main()
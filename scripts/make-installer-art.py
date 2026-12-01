#!/usr/bin/env python3
"""
يرسم صور المثبّت (NSIS) بالنسخة الحالية:

  desktop/build/installerSidebar.bmp   164x314  24-bit  (صفحة الترحيب/النهاية)
  desktop/build/installerHeader.bmp    150x57   24-bit  (شريط الصفحات)

النسخة تُقرأ تلقائياً من desktop/package.json حتى لا تختلف عن رقم البرنامج.

    python3 scripts/make-installer-art.py
"""
import json
import pathlib

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
BUILD = ROOT / "desktop" / "build"
VERSION = json.loads((ROOT / "desktop" / "package.json").read_text())["version"]
SIGN = "تنفيذ م/ وائل الجمال"

ORANGE = (234, 88, 12)
FONT_DIR = ROOT / "desktop" / "build" / "fonts"
FALLBACKS = {
    False: ["DejaVuSans.ttf", "tahoma.ttf", "arial.ttf", "segoeui.ttf"],
    True: ["DejaVuSans-Bold.ttf", "tahomabd.ttf", "arialbd.ttf", "segoeuib.ttf"],
}


def font(size, bold=False):
    """يبحث عن خط عربي متاح على لينكس أو ويندوز — لا يفشل أبداً."""
    candidates = [FONT_DIR / name for name in FALLBACKS[bold]]
    candidates += [
        pathlib.Path("/usr/share/fonts/truetype/dejavu") / name for name in FALLBACKS[bold]
    ]
    candidates += [
        pathlib.Path("C:/Windows/Fonts") / name for name in FALLBACKS[bold]
    ]
    for candidate in candidates:
        try:
            if candidate.exists():
                return ImageFont.truetype(str(candidate), size)
        except OSError:
            continue
    return ImageFont.load_default()


def arabic(text):
    """NSIS/Windows يرسم العربية بنفسه؛ هنا نحتاج تشكيلها لأن PIL لا يدعمه."""
    import arabic_reshaper
    from bidi.algorithm import get_display

    return get_display(arabic_reshaper.reshape(text))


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

    # ---------- الشريط الجانبي 164x314 ----------
    W, H = 164, 314
    side = vertical(W, H, (9, 15, 27), (20, 33, 54))
    side = glow(side, (82, 92), 150, ORANGE, 120)
    side = glow(side, (60, 310), 130, (56, 189, 248), 45)
    size = 112
    x, y = (W - size) // 2, 52
    side.alpha_composite(shadow(size, 26, 12, 150, 5), (x - 5, y - 5))
    side.alpha_composite(plate(logo, size, 26, 84), (x, y))
    draw = ImageDraw.Draw(side)
    draw.text((W // 2, 196), "CASH ME", font=font(20, True), fill=(255, 255, 255), anchor="ma")
    draw.text((W // 2, 224), arabic("نظام المبيعات ونقاط البيع"), font=font(10), fill=(148, 163, 184), anchor="ma")
    draw.line([(30, 248), (W - 30, 248)], fill=ORANGE, width=2)
    draw.text((W // 2, 258), arabic("إصدار"), font=font(9), fill=(203, 213, 225), anchor="ma")
    draw.text((W // 2, 272), VERSION, font=font(10, True), fill=(203, 213, 225), anchor="ma")
    draw.text((W // 2, 290), arabic(SIGN), font=font(9), fill=(251, 146, 60), anchor="ma")
    side.convert("RGB").save(BUILD / "installerSidebar.bmp", "BMP")

    # ---------- ترويسة الصفحات 150x57 ----------
    HW, HH = 150, 57
    head = vertical(HW, HH, (15, 23, 42), (32, 45, 66))
    head = glow(head, (128, 6), 95, ORANGE, 100)
    draw = ImageDraw.Draw(head)
    art = logo.copy()
    art.thumbnail((36, 36), Image.LANCZOS)
    head.alpha_composite(art, (10, (HH - art.height) // 2))
    draw.text((52, 12), "CASH ME", font=font(15, True), fill=(255, 255, 255))
    draw.text((52, 33), arabic(f"نقاط البيع · إصدار {VERSION}"), font=font(8), fill=(251, 146, 60))
    draw.line([(0, HH - 3), (HW, HH - 3)], fill=ORANGE, width=3)
    head.convert("RGB").save(BUILD / "installerHeader.bmp", "BMP")

    print(f"[installer-art] {VERSION} → installerSidebar.bmp (164x314), installerHeader.bmp (150x57)")


if __name__ == "__main__":
    main()

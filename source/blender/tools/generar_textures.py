"""Genera les textures d'interfície i senyalització del vagó «Tothom a bord».

Dades ferroviàries simulades per al prototip (no són dades reals de servei).
Ús: python3 generar_textures.py <carpeta_sortida>
"""
import math
import os
import sys

from PIL import Image, ImageDraw, ImageFont

OUT = sys.argv[1] if len(sys.argv) > 1 else "assets/textures"
os.makedirs(OUT, exist_ok=True)

FD = "/usr/share/fonts/opentype/inter/"


def F(size, w="Bold"):
    return ImageFont.truetype(FD + f"Inter-{w}.otf", size)


ORANGE = (232, 100, 27)
DARK = (28, 31, 36)
NAVY = (20, 34, 58)
WHITE = (255, 255, 255)
LIGHT = (236, 240, 244)
GREY = (120, 128, 138)
GREEN = (30, 170, 90)
RED = (215, 40, 40)
BLUE = (0, 92, 185)
YELLOW = (250, 200, 20)
R2 = (110, 175, 60)


def rr(d, box, r, fill=None, outline=None, width=1):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)


def wheelchair(d, cx, cy, s, col):
    """Pictograma internacional d'accessibilitat simplificat (mida s)."""
    w = max(2, int(s * 0.09))
    d.ellipse([cx - s * 0.08, cy - s * 0.48, cx + s * 0.1, cy - s * 0.30], fill=col)
    d.line([(cx, cy - s * 0.26), (cx - s * 0.04, cy + s * 0.05)], fill=col, width=w)
    d.line([(cx - s * 0.04, cy + s * 0.05), (cx + s * 0.22, cy + s * 0.05)], fill=col, width=w)
    d.line([(cx + s * 0.22, cy + s * 0.05), (cx + s * 0.32, cy + s * 0.30)], fill=col, width=w)
    d.line([(cx - s * 0.02, cy - s * 0.14), (cx + s * 0.18, cy - s * 0.14)], fill=col, width=w)
    r = s * 0.27
    d.arc([cx - s * 0.12 - r, cy + s * 0.12 - r, cx - s * 0.12 + r, cy + s * 0.12 + r],
          start=-60, end=250, fill=col, width=w)


def elevator(d, x, y, s, col, bg):
    rr(d, [x, y, x + s, y + s], s * 0.12, fill=bg, outline=col, width=max(2, s // 18))
    cx = x + s / 2
    d.rectangle([x + s * 0.22, y + s * 0.42, x + s * 0.78, y + s * 0.88], outline=col, width=max(2, s // 20))
    for dx, up in ((-0.14, True), (0.14, False)):
        ax = cx + dx * s
        if up:
            d.polygon([(ax, y + s * 0.10), (ax - s * 0.09, y + s * 0.28), (ax + s * 0.09, y + s * 0.28)], fill=col)
        else:
            d.polygon([(ax, y + s * 0.32), (ax - s * 0.09, y + s * 0.14), (ax + s * 0.09, y + s * 0.14)], fill=col)
    for k in (0.36, 0.5, 0.64):
        px = x + s * k
        d.ellipse([px - s * 0.04, y + s * 0.5, px + s * 0.04, y + s * 0.58], fill=col)
        d.rectangle([px - s * 0.035, y + s * 0.6, px + s * 0.035, y + s * 0.8], fill=col)


def arrow(d, x, y, s, col, left=False):
    w = max(3, int(s * 0.16))
    if left:
        d.line([(x + s, y), (x + s * 0.15, y)], fill=col, width=w)
        d.polygon([(x, y), (x + s * 0.45, y - s * 0.38), (x + s * 0.45, y + s * 0.38)], fill=col)
    else:
        d.line([(x, y), (x + s * 0.85, y)], fill=col, width=w)
        d.polygon([(x + s, y), (x + s * 0.55, y - s * 0.38), (x + s * 0.55, y + s * 0.38)], fill=col)


def badge(d, x, y, h, txt, bg, fg=WHITE):
    f = F(int(h * 0.62))
    tw = d.textlength(txt, font=f)
    rr(d, [x, y, x + tw + h * 0.5, y + h], h * 0.18, fill=bg)
    d.text((x + h * 0.25, y + h * 0.5), txt, font=f, fill=fg, anchor="lm")
    return x + tw + h * 0.5


def check(d, cx, cy, s, col):
    d.line([(cx - s * 0.4, cy), (cx - s * 0.1, cy + s * 0.3), (cx + s * 0.45, cy - s * 0.35)], fill=col,
           width=max(3, int(s * 0.18)))


def cross(d, cx, cy, s, col, w=None):
    w = w or max(3, int(s * 0.2))
    d.line([(cx - s / 2, cy - s / 2), (cx + s / 2, cy + s / 2)], fill=col, width=w)
    d.line([(cx - s / 2, cy + s / 2), (cx + s / 2, cy - s / 2)], fill=col, width=w)


def signer(d, cx, cy, s, col):
    """Silueta d'intèrpret de llengua de signes."""
    d.ellipse([cx - s * 0.13, cy - s * 0.48, cx + s * 0.13, cy - s * 0.22], fill=col)
    d.pieslice([cx - s * 0.36, cy - s * 0.16, cx + s * 0.36, cy + s * 0.56], 180, 360, fill=col)
    d.rectangle([cx - s * 0.36, cy + s * 0.2, cx + s * 0.36, cy + s * 0.5], fill=col)
    w = max(3, int(s * 0.08))
    d.line([(cx - s * 0.3, cy + s * 0.05), (cx - s * 0.46, cy - s * 0.3)], fill=col, width=w)
    d.line([(cx + s * 0.3, cy + s * 0.05), (cx + s * 0.2, cy - s * 0.12)], fill=col, width=w)
    d.ellipse([cx - s * 0.54, cy - s * 0.42, cx - s * 0.38, cy - s * 0.26], fill=col)
    d.ellipse([cx + s * 0.12, cy - s * 0.2, cx + s * 0.28, cy - s * 0.04], fill=col)


def speaker(d, x, y, s, col):
    d.rectangle([x, y + s * 0.32, x + s * 0.25, y + s * 0.68], fill=col)
    d.polygon([(x + s * 0.25, y + s * 0.32), (x + s * 0.55, y + s * 0.08), (x + s * 0.55, y + s * 0.92),
               (x + s * 0.25, y + s * 0.68)], fill=col)
    for k in (0.7, 0.95):
        d.arc([x + s * 0.55 - s * k * 0.4, y + s * 0.5 - s * k * 0.45, x + s * 0.55 + s * k * 0.4,
               y + s * 0.5 + s * k * 0.45], -50, 50, fill=col, width=max(2, s // 14))


def save(img, name):
    img.save(os.path.join(OUT, name))


# ---------------------------------------------------------------- 1. Pantalla panoràmica sobre les portes
def panoramic(name, same_side):
    """Pantalla sobre la porta: només la parada, el costat de sortida i l'accessibilitat."""
    W, H = 2400, 400
    im = Image.new("RGB", (W, H), (14, 20, 32))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 420, H], fill=NAVY)
    badge(d, 40, 50, 96, "R2N", R2)
    d.text((40, 200), "Direcció", font=F(34, "Medium"), fill=(170, 185, 205))
    d.text((40, 245), "Maçanet-", font=F(48), fill=WHITE)
    d.text((40, 302), "Massanes", font=F(48), fill=WHITE)
    d.text((470, 70), "Propera parada", font=F(44, "Medium"), fill=(170, 185, 205), anchor="lm")
    d.text((470, 190), "Barcelona Sants", font=F(118), fill=WHITE, anchor="lm")
    elevator(d, 470, 280, 86, WHITE, (14, 20, 32))
    d.text((576, 323), "Ascensor operatiu", font=F(40, "SemiBold"), fill=(90, 230, 140), anchor="lm")
    x = 1000
    for t, c in (("L3", (60, 160, 60)), ("L5", (0, 110, 190)), ("AV", (120, 40, 120))):
        x = badge(d, x, 285, 76, t, c) + 16
    bx0 = 1560
    if same_side:
        d.rectangle([bx0, 0, W, H], fill=GREEN)
        d.text((bx0 + 60, 120), "Surt per", font=F(64), fill=WHITE, anchor="lm")
        d.text((bx0 + 60, 210), "aquest costat", font=F(64), fill=WHITE, anchor="lm")
        cx = bx0 + 700
        d.polygon([(cx - 80, 230), (cx + 80, 230), (cx, 340)], fill=WHITE)
    else:
        d.rectangle([bx0, 0, W, H], fill=(60, 68, 82))
        d.text((bx0 + 60, 120), "Sortida per", font=F(60), fill=WHITE, anchor="lm")
        d.text((bx0 + 60, 205), "l'altre costat", font=F(60), fill=WHITE, anchor="lm")
    save(im, name)


panoramic("pantalla_porta_andana.png", True)
panoramic("pantalla_porta_altre_costat.png", False)


# ---------------------------------------------------------------- 2. Pantalla tàctil vertical
def touch():
    W, H = 720, 1330
    im = Image.new("RGB", (W, H), (245, 247, 250))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 150], fill=NAVY)
    d.text((40, 52), "Tothom a bord", font=F(54), fill=WHITE, anchor="lm")
    d.text((40, 108), "Hola! Què necessites?", font=F(32, "Medium"), fill=(190, 205, 225), anchor="lm")
    d.ellipse([W - 120, 35, W - 40, 115], fill=ORANGE)
    d.text((W - 80, 75), "?", font=F(52), fill=WHITE, anchor="mm")
    items = [("El meu trajecte", "Parades i temps fins al destí", (40, 110, 200)),
             ("Accessibilitat de les estacions", "Andanes, rampes i ascensors", BLUE),
             ("Estat dels ascensors", "Barcelona Sants: operatiu", GREEN),
             ("Ocupació del tren", "Cotxe 3: espai lliure", (110, 120, 135)),
             ("Incidències i alternatives", "Servei sense incidències", (230, 150, 0))]
    y = 180
    for t, s, c in items:
        rr(d, [30, y, W - 30, y + 140], 22, fill=WHITE, outline=(215, 222, 230), width=3)
        rr(d, [50, y + 25, 140, y + 115], 18, fill=c)
        d.text((95, y + 70), t[0], font=F(46), fill=WHITE, anchor="mm")
        d.text((165, y + 50), t, font=F(34), fill=DARK, anchor="lm")
        d.text((165, y + 98), s, font=F(26, "Medium"), fill=GREY, anchor="lm")
        y += 158
    rr(d, [30, y + 5, W - 30, y + 175], 28, fill=ORANGE)
    d.text((W / 2, y + 68), "Demanar assistència", font=F(50), fill=WHITE, anchor="mm")
    d.text((W / 2, y + 125), "Personal a bord en 2 min", font=F(30, "Medium"), fill=(255, 228, 210), anchor="mm")
    y += 205
    x = 34
    for lang in ("CA", "ES", "EN", "FR", "LSC"):
        wdt = 112 if lang != "LSC" else 140
        rr(d, [x, y, x + wdt, y + 76], 16, fill=NAVY if lang == "CA" else WHITE, outline=NAVY, width=3)
        d.text((x + wdt / 2, y + 38), lang, font=F(32), fill=WHITE if lang == "CA" else NAVY, anchor="mm")
        x += wdt + 14
    d.text((W / 2, H - 30), "Lectura fàcil · Àudio · Contrast alt", font=F(26, "Medium"), fill=GREY, anchor="mm")
    save(im, "pantalla_tactil.png")


touch()


# ---------------------------------------------------------------- 3. Pantalla doble penjada
def hanging(name, doors_right):
    """Pantalla penjada: propera parada, costat de portes, ascensor i assistència. Poca cosa i ben gran."""
    W, H = 2048, 640
    BG = (14, 20, 32)
    MUTED = (170, 185, 205)
    im = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(im)
    badge(d, 40, 34, 70, "R2N", R2)
    d.text((196, 69), "Propera parada", font=F(42, "Medium"), fill=MUTED, anchor="lm")
    rr(d, [1150, 30, 1380, 108], 39, fill=ORANGE)
    d.text((1265, 69), "1 min", font=F(46), fill=WHITE, anchor="mm")
    d.text((40, 200), "Barcelona Sants", font=F(132), fill=WHITE, anchor="lm")
    rr(d, [40, 300, 1380, 450], 26, fill=(28, 120, 70))
    d.text((90, 375), "Portes a la " + ("dreta" if doors_right else "esquerra"), font=F(70), fill=WHITE,
           anchor="lm")
    arrow(d, 1170, 375, 150, WHITE, left=not doors_right)
    rr(d, [40, 480, 690, 600], 22, fill=(36, 46, 64))
    elevator(d, 62, 496, 88, WHITE, (36, 46, 64))
    d.text((172, 540), "Ascensor a l'andana", font=F(36, "SemiBold"), fill=WHITE, anchor="lm")
    check(d, 640, 540, 44, (90, 230, 140))
    rr(d, [710, 480, 1380, 600], 22, fill=BLUE)
    rr(d, [736, 506, 820, 574], 26, outline=WHITE, width=7)
    d.ellipse([766, 528, 790, 552], fill=WHITE)
    d.text((846, 540), "Assistència a punt a la porta", font=F(36, "SemiBold"), fill=WHITE, anchor="lm")
    # Intèrpret LSC
    px0 = 1420
    rr(d, [px0, 30, W - 30, 600], 24, fill=(36, 52, 78))
    rr(d, [px0 + 26, 56, W - 56, 520], 18, fill=(58, 84, 120))
    signer(d, (px0 + 26 + W - 56) / 2, 300, 320, (225, 232, 242))
    d.text(((px0 + W - 30) / 2, 560), "Llengua de signes (LSC)", font=F(32, "SemiBold"), fill=WHITE, anchor="mm")
    save(im, name)


hanging("pantalla_penjada_a.png", True)
hanging("pantalla_penjada_b.png", False)


# ---------------------------------------------------------------- 4. Senyals
def square_sign(name, bg, draw_fn, text_lines, size=(800, 800)):
    im = Image.new("RGB", size, bg)
    d = ImageDraw.Draw(im)
    draw_fn(d)
    y = size[1] * 0.70
    for t, fs, col in text_lines:
        d.text((size[0] / 2, y), t, font=F(fs), fill=col, anchor="mm")
        y += fs * 1.25
    save(im, name)


square_sign("senyal_cadira_rodes.png", BLUE, lambda d: wheelchair(d, 400, 290, 420, WHITE),
            [("Espai reservat", 62, WHITE), ("Cadira de rodes", 50, (200, 220, 245))])


def wc(d):
    wheelchair(d, 250, 290, 300, WHITE)
    d.text((560, 290), "WC", font=F(200), fill=WHITE, anchor="mm")


square_sign("senyal_lavabo.png", BLUE, wc, [("Lavabo accessible", 62, WHITE), ("Obrir: polsador verd", 44,
                                                                                     (200, 220, 245))])


def phone(d):
    rr(d, [230, 90, 570, 430], 50, fill=GREEN)
    d.text((400, 260), "SOS", font=F(140), fill=WHITE, anchor="mm")


square_sign("senyal_assistencia.png", (245, 247, 250), phone,
            [("Assistència", 70, DARK), ("Polseu per parlar amb el personal", 38, GREY)])


def door_open_icon(d):
    d.ellipse([170, 40, 630, 500], fill=GREEN)
    d.rectangle([392, 130, 408, 410], fill=WHITE)
    arrow(d, 210, 270, 150, WHITE, left=True)
    arrow(d, 440, 270, 150, WHITE)


square_sign("estat_porta_verd.png", (20, 26, 34), door_open_icon,
            [("Porta disponible", 66, (120, 240, 160)), ("Polseu el botó per obrir", 42, WHITE)])


def door_closed_icon(d):
    d.ellipse([170, 40, 630, 500], fill=RED)
    cross(d, 400, 270, 220, WHITE, 40)


square_sign("estat_porta_vermell.png", (20, 26, 34), door_closed_icon,
            [("Porta tancada", 66, (255, 140, 140)), ("Sortida per l'altre costat", 42, WHITE)])


# Terra: espai cadira de rodes
im = Image.new("RGB", (1024, 1024), BLUE)
d = ImageDraw.Draw(im)
d.rectangle([24, 24, 1000, 1000], outline=WHITE, width=18)
wheelchair(d, 512, 560, 700, WHITE)
save(im, "terra_cadira_rodes.png")

# Consigna intel·ligent (panell de control)
im = Image.new("RGB", (600, 800), (245, 247, 250))
d = ImageDraw.Draw(im)
d.rectangle([0, 0, 600, 140], fill=NAVY)
d.text((300, 70), "Consigna", font=F(64), fill=WHITE, anchor="mm")
d.text((300, 210), "Toqueu per obrir", font=F(44), fill=DARK, anchor="mm")
grid = [(1, 1), (2, 0), (3, 1), (4, 1), (5, 0), (6, 1), (7, 1), (8, 1), (9, 0)]
for i, (n, free) in enumerate(grid):
    gx, gy = 60 + (i % 3) * 170, 280 + (i // 3) * 150
    rr(d, [gx, gy, gx + 140, gy + 120], 16, fill=GREEN if free else (190, 196, 204))
    d.text((gx + 70, gy + 60), str(n), font=F(56), fill=WHITE, anchor="mm")
d.text((300, 760), "6 lliures · Targeta T-mobilitat", font=F(32, "Medium"), fill=GREY, anchor="mm")
save(im, "consigna_panell.png")

# Seient preferent
square_sign("senyal_seient_preferent.png", ORANGE,
            lambda d: (d.ellipse([340, 80, 460, 200], fill=WHITE),
                       d.line([(400, 210), (380, 400)], fill=WHITE, width=40),
                       d.line([(380, 400), (300, 520)], fill=WHITE, width=40),
                       d.line([(380, 400), (470, 520)], fill=WHITE, width=40),
                       d.line([(470, 260), (540, 520)], fill=WHITE, width=18)),
            [("Seient preferent", 64, WHITE), ("Gent gran, embarassades i mobilitat reduïda", 30, WHITE)])

# Logotip del projecte per a l'exterior
im = Image.new("RGBA", (2000, 300), (0, 0, 0, 0))
d = ImageDraw.Draw(im)
d.text((0, 150), "Tothom a bord", font=F(220), fill=(255, 255, 255, 255), anchor="lm")
save(im, "logo_tothom_a_bord.png")
print("OK", sorted(os.listdir(OUT)))

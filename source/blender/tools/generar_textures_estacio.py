"""Textures de l'estació i de les portes d'andana (PSD) per a l'experiència VR «Tothom a bord».

Totes les dades (horaris, ocupació, vies) són SIMULADES per al prototip.
Identitat visual inspirada en Rodalies (colors i tipografia neutra); no reprodueix cap logotip oficial.
Ús: python3 generar_textures_estacio.py <carpeta_sortida>
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "assets/textures"
sys.argv = [sys.argv[0], OUT]
import generar_textures as G  # noqa: E402  (reutilitza pictogrames i colors; regenera les textures base)

F, rr, wheelchair, elevator, arrow, badge = G.F, G.rr, G.wheelchair, G.elevator, G.arrow, G.badge
ORANGE, DARK, NAVY, WHITE, LIGHT, GREY = G.ORANGE, G.DARK, G.NAVY, G.WHITE, G.LIGHT, G.GREY
GREEN, RED, BLUE, YELLOW, R2 = G.GREEN, G.RED, G.BLUE, G.YELLOW, G.R2
AMBER = (245, 160, 20)


def save(img, name):
    img.save(os.path.join(OUT, name))
    print("textura:", name)


def r_badge(d, x, y, s):
    """Distintiu circular genèric «R» inspirat en Rodalies (no és el logotip oficial)."""
    d.ellipse([x, y, x + s, y + s], fill=ORANGE)
    f = F(int(s * 0.62), "Black")
    tw = d.textlength("R", font=f)
    d.text((x + s / 2 - tw / 2, y + s * 0.12), "R", font=f, fill=WHITE)


def occ_bar(d, x, y, w, h, level):
    """Barra d'ocupació de 3 segments. level: 0 baixa, 1 mitjana, 2 alta."""
    cols = [GREEN, AMBER, RED]
    for i in range(3):
        fill = cols[level] if i <= level else (70, 76, 86)
        rr(d, [x + i * (w / 3) + 3, y, x + (i + 1) * (w / 3) - 3, y + h], h // 4, fill=fill)


OCC_TXT = ["Ocupació baixa", "Ocupació mitjana", "Ocupació alta"]


# ------------------------------------------------------------------ patró del vidre PSD (rombes)
def psd_pattern():
    W, H = 512, 1024
    im = Image.new("RGBA", (W, H), (255, 255, 255, 0))
    d = ImageDraw.Draw(im)
    step = 32
    for row in range(H // step + 2):
        y = row * step
        t = max(0.0, min(1.0, (y - H * 0.28) / (H * 0.62)))   # més dens cap avall
        s = 2 + 12 * t ** 1.3
        if t <= 0:
            continue
        off = (row % 2) * step / 2
        for col in range(W // step + 2):
            x = col * step + off
            a = int(110 + 120 * t)
            d.polygon([(x, y - s), (x + s, y), (x, y + s), (x - s, y)], fill=(255, 255, 255, a))
    # franja de visibilitat horitzontal (contrast) a l'alçada dels ulls
    d.rectangle([0, int(H * 0.40), W, int(H * 0.40) + 18], fill=(232, 100, 27, 235))
    save(im, "psd_patro_vidre.png")


# ------------------------------------------------------------------ capçalera de cada porta PSD
def psd_header(name, door_no, level, accessible=False):
    W, H = 1600, 240
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    r_badge(d, 24, 30, 180)
    d.text((228, 26), f"Porta {door_no}", font=F(64), fill=WHITE)
    d.text((228, 112), "Cotxe 3 · Tothom a bord", font=F(40, "Medium"), fill=(190, 198, 208))
    # ocupació de la zona del cotxe davant d'aquesta porta
    d.text((760, 30), "Ocupació d'aquesta zona", font=F(30, "Medium"), fill=(190, 198, 208))
    occ_bar(d, 760, 84, 360, 54, level)
    d.text((760, 158), OCC_TXT[level], font=F(40), fill=[GREEN, AMBER, RED][level])
    if accessible:
        rr(d, [1170, 22, 1576, 218], 22, fill=BLUE)
        wheelchair(d, 1262, 128, 150, WHITE)
        d.text((1350, 52), "Accés", font=F(44), fill=WHITE)
        d.text((1350, 104), "autònom", font=F(44), fill=WHITE)
        d.text((1350, 160), "plataforma", font=F(30, "Medium"), fill=WHITE)
    else:
        rr(d, [1170, 22, 1576, 218], 22, fill=(46, 52, 60))
        d.text((1200, 46), "R2N", font=F(52), fill=R2)
        d.text((1200, 112), "Aeroport T1", font=F(44), fill=WHITE)
        d.text((1200, 166), "Surt en 2 min", font=F(32, "Medium"), fill=(190, 198, 208))
    save(im, name)


# ------------------------------------------------------------------ adhesiu de seguretat sobre la porta PSD
def psd_sticker():
    W, H = 900, 300
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    d.text((30, 26), "Per la teva seguretat", font=F(44), fill=WHITE)
    d.text((30, 90), "No et recolzis a les portes.", font=F(34, "Medium"), fill=(200, 206, 214))
    d.text((30, 136), "Vigila l'espai entre", font=F(34, "Medium"), fill=(200, 206, 214))
    d.text((30, 180), "l'andana i el tren.", font=F(34, "Medium"), fill=(200, 206, 214))
    # icona porta + persona
    d.rectangle([720, 60, 860, 250], outline=WHITE, width=8)
    d.line([(790, 60), (790, 250)], fill=WHITE, width=6)
    d.ellipse([660, 90, 700, 130], fill=YELLOW)
    d.rectangle([668, 138, 692, 230], fill=YELLOW)
    save(im, "psd_avis_seguretat.png")


# ------------------------------------------------------------------ pantalla de propers trens
def arrivals():
    W, H = 1600, 900
    im = Image.new("RGB", (W, H), NAVY)
    d = ImageDraw.Draw(im)
    r_badge(d, 40, 30, 110)
    d.text((176, 40), "Propers trens · Via 3", font=F(66), fill=WHITE)
    d.text((1290, 52), "18:24", font=F(58), fill=YELLOW)
    d.rectangle([0, 168, W, 230], fill=(14, 24, 42))
    for x, t in ((40, "Línia"), (250, "Destinació"), (900, "Sortida"), (1140, "Accessible"), (1370, "Ocupació")):
        d.text((x, 180), t, font=F(34, "Medium"), fill=(170, 182, 200))
    rows = [("R2N", R2, "Aeroport T1", "2 min", True, 0), ("R2N", R2, "Maçanet-Massanes", "11 min", True, 1),
            ("R2S", (0, 120, 60), "St. Vicenç de Calders", "16 min", True, 2),
            ("R11", (0, 110, 190), "Girona", "23 min", False, 1)]
    y = 250
    for i, (ln, col, dest, t, acc, occ) in enumerate(rows):
        if i == 0:
            d.rectangle([0, y - 8, W, y + 122], fill=(30, 50, 84))
        badge(d, 40, y + 10, 90, ln, col)
        d.text((250, y + 18), dest, font=F(56), fill=WHITE)
        d.text((900, y + 18), t, font=F(56), fill=YELLOW if i == 0 else WHITE)
        if acc:
            rr(d, [1150, y + 8, 1250, y + 108], 16, fill=BLUE)
            wheelchair(d, 1196, y + 62, 84, WHITE)
        occ_bar(d, 1370, y + 36, 190, 40, occ)
        y += 140
    d.rectangle([0, H - 86, W, H], fill=(14, 24, 42))
    d.text((40, H - 66), "El tren de la via 3 té el cotxe accessible davant la porta 2.  ·  Dades simulades",
           font=F(34, "Medium"), fill=(200, 210, 222))
    save(im, "estacio_propers_trens.png")


# ------------------------------------------------------------------ indicador d'ocupació per zones del cotxe
def occupancy_panel():
    W, H = 2000, 560
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    d.text((40, 26), "On hi ha lloc? Ocupació del tren en temps real", font=F(56), fill=WHITE)
    d.text((40, 98), "Sistema anònim: compta places lliures sense càmeres de reconeixement · Dades simulades",
           font=F(30, "Medium"), fill=(170, 180, 192))
    # tren de 4 cotxes; el nostre és el 3
    levels = [2, 1, 0, 1]
    x = 40
    for i, lv in enumerate(levels):
        w = 450
        col = [GREEN, AMBER, RED][lv]
        ours = i == 2
        rr(d, [x, 170, x + w - 20, 380], 30, fill=(48, 54, 62), outline=ORANGE if ours else (90, 96, 104),
           width=10 if ours else 4)
        d.text((x + 24, 186), f"Cotxe {i + 1}", font=F(44), fill=WHITE)
        occ_bar(d, x + 24, 252, 300, 44, lv)
        d.text((x + 24, 312), OCC_TXT[lv], font=F(34, "Medium"), fill=col)
        if ours:
            d.text((x + 24, 400), "Tothom a bord", font=F(40), fill=ORANGE)
        x += w
    # zones del nostre cotxe
    zx = 40
    zones = [("Consignes", 0), ("Espai flexible", 1), ("Seients", 0), ("Espai accessible", 0)]
    for nm, lv in zones:
        col = [GREEN, AMBER, RED][lv]
        rr(d, [zx + 420, 470, zx + 420 + 360, 540], 16, fill=(48, 54, 62))
        d.ellipse([zx + 436, 488, zx + 470, 522], fill=col)
        d.text((zx + 484, 484), nm, font=F(34, "Medium"), fill=WHITE)
        zx += 380
    d.text((40, 484), "Zones cotxe 3:", font=F(34), fill=(170, 180, 192))
    save(im, "estacio_ocupacio_zones.png")


# ------------------------------------------------------------------ rètol de l'estació
def station_sign():
    W, H = 2400, 420
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 36], fill=ORANGE)
    r_badge(d, 50, 90, 260)
    d.text((360, 96), "Barcelona Sants", font=F(150), fill=DARK)
    x = 370
    for ln, col in (("R2", R2), ("R2N", R2), ("R2S", (0, 120, 60)), ("R11", (0, 110, 190)), ("R13", (226, 0, 110))):
        badge(d, x, 300, 80, ln, col)
        x += 190
    rr(d, [2060, 90, 2340, 370], 30, fill=BLUE)
    wheelchair(d, 2200, 236, 230, WHITE)
    save(im, "estacio_retol_nom.png")


def exit_sign():
    W, H = 1600, 360
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    rr(d, [30, 40, 310, 320], 30, fill=GREEN)
    arrow(d, 70, 180, 200, WHITE, left=True)
    d.text((350, 52), "Sortida · Vestíbul", font=F(80), fill=WHITE)
    d.text((350, 160), "Metro L3 L5 · Autobusos · Taxi", font=F(48, "Medium"), fill=(200, 206, 214))
    elevator(d, 1160, 60, 200, WHITE, DARK)
    d.text((1380, 110), "Ascensor", font=F(44), fill=WHITE)
    d.text((1380, 170), "operatiu", font=F(40, "Medium"), fill=GREEN)
    d.text((350, 248), "Itinerari accessible sense graons", font=F(42, "Medium"), fill=YELLOW)
    save(im, "estacio_sortida.png")


def via_sign():
    W, H = 800, 800
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    d.text((60, 40), "Via", font=F(110), fill=WHITE)
    d.text((60, 150), "3", font=F(420), fill=ORANGE)
    d.text((440, 220), "Andana", font=F(64), fill=WHITE)
    d.text((440, 300), "amb portes", font=F(54, "Medium"), fill=(200, 206, 214))
    d.text((440, 366), "de protecció", font=F(54, "Medium"), fill=(200, 206, 214))
    rr(d, [440, 500, 740, 740], 30, fill=BLUE)
    wheelchair(d, 590, 620, 210, WHITE)
    save(im, "estacio_via3.png")


def poster():
    W, H = 1000, 1500
    im = Image.new("RGB", (W, H), ORANGE)
    d = ImageDraw.Draw(im)
    d.text((70, 90), "Tothom", font=F(170, "Black"), fill=WHITE)
    d.text((70, 270), "a bord", font=F(170, "Black"), fill=WHITE)
    d.text((70, 500), "Un tren que s'adapta", font=F(62), fill=DARK)
    d.text((70, 580), "a les persones.", font=F(62), fill=DARK)
    items = ["Entra sense demanar ajuda", "Sap on hi ha lloc", "T'informa com tu ho necessites"]
    y = 760
    for it in items:
        d.ellipse([70, y + 12, 110, y + 52], fill=WHITE)
        d.text((140, y), it, font=F(50, "Medium"), fill=WHITE)
        y += 110
    rr(d, [70, 1180, 930, 1400], 30, fill=WHITE)
    wheelchair(d, 210, 1300, 170, BLUE)
    d.text((330, 1230), "Prototip · 24h", font=F(54), fill=DARK)
    d.text((330, 1300), "d'Innovació 2026", font=F(54), fill=DARK)
    save(im, "estacio_cartell.png")


def info_point():
    """Icona dels punts informatius (cercle «i»)."""
    S = 256
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([8, 8, S - 8, S - 8], fill=(232, 100, 27, 255), outline=(255, 255, 255, 255), width=14)
    f = F(170, "Black")
    tw = d.textlength("i", font=f)
    d.text((S / 2 - tw / 2, 22), "i", font=f, fill=WHITE)
    save(im, "punt_info.png")


psd_pattern()
psd_header("psd_capcalera_porta1.png", 1, 1)
psd_header("psd_capcalera_porta2.png", 2, 0, accessible=True)
psd_header("psd_capcalera_porta3.png", 3, 0)
psd_sticker()
arrivals()
occupancy_panel()
station_sign()
exit_sign()
via_sign()
poster()
info_point()

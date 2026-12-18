"""Textures de la polsera «Tothom a bord», les taquilles intel·ligents, la màquina de recàrrega
i el control d'accés. Dades i noms SIMULATS per al prototip. Ús: python3 generar_textures_polsera.py <sortida>
"""
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter  # noqa: E402

OUT = sys.argv[1] if len(sys.argv) > 1 else "assets/textures"
os.makedirs(OUT, exist_ok=True)
_argv = sys.argv
sys.argv = [sys.argv[0], "/tmp/_tex_base"]
import generar_textures as G  # noqa: E402
sys.argv = _argv

F, rr, wheelchair, arrow, check, cross = G.F, G.rr, G.wheelchair, G.arrow, G.check, G.cross
ORANGE, DARK, NAVY, WHITE, GREY, GREEN, RED, BLUE, YELLOW = (G.ORANGE, G.DARK, G.NAVY, G.WHITE, G.GREY, G.GREEN,
                                                              G.RED, G.BLUE, G.YELLOW)
PURPLE = (130, 70, 180)
BAND_COLORS = [("Blau", BLUE, "Mobilitat reduïda"), ("Groc", YELLOW, "Baixa visió o ceguesa"),
               ("Verd", GREEN, "Discapacitat auditiva"), ("Lila", PURPLE, "Discapacitat cognitiva o TEA"),
               ("Taronja", ORANGE, "Necessito més temps")]


def save(im, name):
    im.save(os.path.join(OUT, name))
    print("textura:", name)


def nfc(d, cx, cy, s, col, w=None):
    """Icona sense contacte (ones)."""
    w = w or max(3, int(s * 0.07))
    for i, r in enumerate((0.18, 0.32, 0.46)):
        rr_ = s * r
        d.arc([cx - rr_, cy - rr_, cx + rr_, cy + rr_], -50, 50, fill=col, width=w)
    d.ellipse([cx - s * 0.06, cy - s * 0.06, cx + s * 0.06, cy + s * 0.06], fill=col)


def band_icon(d, cx, cy, s, col, bg):
    """Pictograma de polsera (vista frontal)."""
    d.ellipse([cx - s * 0.5, cy - s * 0.32, cx + s * 0.5, cy + s * 0.32], outline=col, width=max(4, int(s * 0.1)))
    rr(d, [cx - s * 0.22, cy - s * 0.42, cx + s * 0.22, cy - s * 0.12], s * 0.06, fill=col)
    d.ellipse([cx - s * 0.06, cy - s * 0.33, cx + s * 0.06, cy - s * 0.21], fill=bg)


# ------------------------------------------------------------------ acer raspallat de les portes
def brushed_steel():
    W = H = 1024
    random.seed(7)
    im = Image.new("L", (W, H), 186)
    d = ImageDraw.Draw(im)
    for _ in range(5200):
        y = random.randrange(H)
        x0 = random.randrange(-200, W)
        ln = random.randrange(80, 600)
        v = random.randrange(160, 214)
        d.line([(x0, y), (x0 + ln, y)], fill=v, width=1)
    im = im.filter(ImageFilter.GaussianBlur(0.6))
    rgb = Image.merge("RGB", (im.point(lambda v: int(v * 0.97)), im, im.point(lambda v: min(255, int(v * 1.03)))))
    d = ImageDraw.Draw(rgb)
    # ranures de ventilació a la part superior i franja de contacte inferior
    for i in range(9):
        x = 150 + i * 82
        rr(d, [x, 70, x + 46, 88], 9, fill=(70, 74, 80))
    rr(d, [120, 940, 904, 960], 10, fill=(150, 154, 160))
    save(rgb, "taquilla_porta_acer.png")


def locker_frame():
    W = H = 512
    random.seed(3)
    im = Image.new("RGB", (W, H), (46, 50, 56))
    d = ImageDraw.Draw(im)
    for _ in range(3000):
        x, y = random.randrange(W), random.randrange(H)
        v = random.randrange(40, 60)
        d.point((x, y), fill=(v, v + 3, v + 8))
    save(im.filter(ImageFilter.GaussianBlur(0.4)), "taquilla_estructura.png")


def locker_header():
    W, H = 2400, 220
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    d.rectangle([0, H - 16, W, H], fill=ORANGE)
    band_icon(d, 120, 100, 150, WHITE, DARK)
    d.text((230, 38), "Taquilles intel·ligents", font=F(92), fill=WHITE)
    d.text((1260, 62), "Apropa la polsera o la targeta al lector", font=F(54, "Medium"), fill=(200, 206, 214))
    nfc(d, 2290, 105, 150, (90, 170, 255))
    save(im, "taquilla_capcalera.png")


def locker_screen(name, mode):
    W, H = 600, 900
    im = Image.new("RGB", (W, H), NAVY)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 110], fill=(14, 24, 42))
    d.text((30, 30), "Taquilles", font=F(52), fill=WHITE)
    if mode == "idle":
        d.text((30, 140), "14 lliures de 20", font=F(46), fill=(60, 210, 120))
        for i in range(20):
            r, c = divmod(i, 5)
            x, y = 30 + c * 110, 230 + r * 110
            free = i not in (1, 4, 8, 11, 13, 17)
            rr(d, [x, y, x + 96, y + 96], 14, fill=(30, 140, 80) if free else (150, 40, 40))
            t = str(i + 1)
            d.text((x + 48 - d.textlength(t, font=F(40)) / 2, y + 26), t, font=F(40), fill=WHITE)
        nfc(d, 300, 760, 160, (90, 170, 255))
        d.text((300 - d.textlength("Apropa la polsera", font=F(36)) / 2, 840), "Apropa la polsera", font=F(36),
               fill=WHITE)
    elif mode == "open":
        rr(d, [30, 150, 570, 560], 30, fill=(30, 140, 80))
        check(d, 300, 290, 150, WHITE)
        for i, t in enumerate(("Taquilla 13", "oberta")):
            d.text((300 - d.textlength(t, font=F(62)) / 2, 380 + i * 76), t, font=F(62), fill=WHITE)
        d.text((40, 610), "A l'alçada de la mà · prioritat", font=F(32, "Medium"), fill=(200, 210, 222))
        d.text((40, 656), "per a cadira de rodes", font=F(32, "Medium"), fill=(200, 210, 222))
        d.text((40, 740), "Es tanca sola quan", font=F(36), fill=WHITE)
        d.text((40, 786), "tanques la porta.", font=F(36), fill=WHITE)
    else:  # ajuda
        rr(d, [30, 150, 570, 560], 30, fill=(232, 100, 27))
        d.text((300 - d.textlength("!", font=F(170, "Black")) / 2, 170), "!", font=F(170, "Black"), fill=WHITE)
        for i, t in enumerate(("Ajuda", "sol·licitada")):
            d.text((300 - d.textlength(t, font=F(60)) / 2, 390 + i * 74), t, font=F(60), fill=WHITE)
        d.text((40, 610), "Personal en camí: 2 min", font=F(38), fill=WHITE)
        d.text((40, 666), "Ubicació: cotxe 3, porta 1", font=F(32, "Medium"), fill=(200, 210, 222))
        d.text((40, 712), "Perfil: mobilitat reduïda", font=F(32, "Medium"), fill=(200, 210, 222))
        d.text((40, 800), "Pots parlar per l'intèrfon", font=F(32, "Medium"), fill=(200, 210, 222))
    save(im, name)


def kiosk_screen(name, ok):
    W, H = 900, 640
    im = Image.new("RGB", (W, H), WHITE)
    d = ImageDraw.Draw(im)
    d.rectangle([0, 0, W, 110], fill=ORANGE)
    d.text((34, 26), "Recàrrega de viatges", font=F(56), fill=WHITE)
    if not ok:
        d.text((40, 132), "Apropa la polsera al lector", font=F(52), fill=DARK)
        d.text((40, 200), "La pantalla s'adapta al color de la teva polsera", font=F(32, "Medium"), fill=(90, 96, 104))
        rr(d, [34, 256, 600, 612], 22, fill=(243, 244, 246))
        d.text((56, 268), "Codi de colors", font=F(30), fill=DARK)
        for i, (lab, col, desc) in enumerate(BAND_COLORS):
            y = 314 + i * 58
            rr(d, [56, y, 140, y + 42], 12, fill=col)
            d.text((158, y + 4), f"{lab} · {desc}", font=F(27, "Medium"), fill=DARK)
        nfc(d, 760, 420, 190, BLUE)
        d.text((632, 560), "CA · ES · EN · FR", font=F(28, "Medium"), fill=(90, 96, 104))
    else:
        rr(d, [40, 140, 860, 600], 30, fill=(230, 248, 237))
        check(d, 150, 270, 140, GREEN)
        d.text((250, 180), "Recàrrega feta", font=F(66), fill=(20, 120, 60))
        d.text((250, 270), "10 viatges · zona 1", font=F(50, "Medium"), fill=DARK)
        d.text((80, 390), "Perfil d'accessibilitat actiu:", font=F(38, "Medium"), fill=(90, 96, 104))
        rr(d, [80, 450, 820, 550], 24, fill=BLUE)
        wheelchair(d, 140, 500, 80, WHITE)
        d.text((200, 474), "Portes i plataforma automàtiques", font=F(34), fill=WHITE)
    save(im, name)


def gate_screen(name, ok):
    W, H = 400, 300
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    if ok:
        d.rectangle([0, 0, W, H], fill=(30, 150, 80))
        check(d, 200, 110, 140, WHITE)
        d.text((200 - d.textlength("Bon viatge!", font=F(52)) / 2, 200), "Bon viatge!", font=F(52), fill=WHITE)
    else:
        nfc(d, 200, 120, 170, (90, 170, 255))
        d.text((200 - d.textlength("Apropa la polsera", font=F(36)) / 2, 230), "Apropa la polsera", font=F(36),
               fill=WHITE)
    save(im, name)


def gate_sign():
    W, H = 1600, 360
    im = Image.new("RGB", (W, H), DARK)
    d = ImageDraw.Draw(im)
    d.text((40, 40), "Accés a les andanes", font=F(84), fill=WHITE)
    d.text((40, 160), "Valida amb la polsera, la targeta o el mòbil", font=F(48, "Medium"), fill=(200, 206, 214))
    rr(d, [1300, 40, 1560, 300], 30, fill=BLUE)
    wheelchair(d, 1430, 175, 220, WHITE)
    arrow(d, 1100, 180, 160, YELLOW)
    d.text((40, 250), "Pas ample sense contacte", font=F(48), fill=YELLOW)
    save(im, "control_acces_senyal.png")


def band_display():
    """Pantalla petita del mòdul de la polsera."""
    S = 256
    im = Image.new("RGB", (S, S), (10, 12, 16))
    d = ImageDraw.Draw(im)
    wheelchair(d, 128, 120, 150, (90, 170, 255))
    rr(d, [50, 200, 206, 232], 12, fill=(30, 150, 80))
    save(im, "polsera_pantalla.png")
    im = Image.new("RGB", (S, S), (10, 12, 16))
    d = ImageDraw.Draw(im)
    d.ellipse([58, 26, 198, 166], outline=ORANGE, width=14)
    d.text((128, 98), "!", font=F(90), fill=ORANGE, anchor="mm")
    d.text((128, 196), "AJUDA", font=F(40), fill=WHITE, anchor="mm")
    d.text((128, 232), "enviada", font=F(26, "Regular"), fill=(200, 200, 200), anchor="mm")
    save(im, "polsera_pantalla_ajuda.png")


def band_fabric():
    """Teixit de la corretja (tipus polsera de tela ajustable, amb trama)."""
    W, H = 512, 128
    im = Image.new("L", (W, H), 200)
    d = ImageDraw.Draw(im)
    for x in range(0, W, 6):
        d.line([(x, 0), (x, H)], fill=170, width=2)
    for y in range(0, H, 8):
        d.line([(0, y), (W, y)], fill=225, width=1)
    d.rectangle([0, 0, W, 8], fill=245)
    d.rectangle([0, H - 8, W, H], fill=245)
    save(im.convert("RGB"), "polsera_teixit.png")


brushed_steel()
locker_frame()
locker_header()
locker_screen("taquilla_pantalla.png", "idle")
locker_screen("taquilla_pantalla_oberta.png", "open")
locker_screen("taquilla_pantalla_ajuda.png", "help")
kiosk_screen("recarrega_pantalla.png", False)
kiosk_screen("recarrega_pantalla_ok.png", True)
gate_screen("torniquet_pantalla.png", False)
gate_screen("torniquet_pantalla_ok.png", True)
gate_sign()
band_display()
band_fabric()

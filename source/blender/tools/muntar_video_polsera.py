"""Munta el vídeo de l'animació de la polsera: fotogrames de Blender + rètols en català + targeta final.
Ús: python3 muntar_video_polsera.py <carpeta_fotogrames> <sortida.mp4>
Si falten fotogrames (render a mitges), repeteix l'anterior disponible.
"""
import os
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
_argv = sys.argv
sys.argv = [sys.argv[0], "/tmp/_tex_base"]
import generar_textures as G  # noqa: E402
sys.argv = _argv
from PIL import Image, ImageDraw  # noqa: E402

COLOURS = "--5-colors" in sys.argv
W, H, FPS, LAST = 960, 540, 24, 740
F, rr = G.F, G.rr
ORANGE, WHITE = G.ORANGE, G.WHITE

CAPTIONS = [
    (1, 55, "La polsera Tothom a bord", "Teixit resistent i ajustable · NFC integrat · sense mòbil"),
    (56, 110, "Un color per a cada necessitat", "Guarda el teu perfil d'accessibilitat: només el que tu triïs")
    if COLOURS else (56, 110, "Guarda el teu perfil d'accessibilitat", "Només la informació que tu triïs"),
    (111, 230, "Recarrega el bitllet", "Apropa la polsera al lector de la màquina"),
    (231, 350, "Valida el viatge", "El pas ample del control d'accés s'obre amb la polsera"),
    (351, 500, "Puja al tren sense demanar ajuda", "Portes d'andana i del tren coordinades · plataforma desplegada"),
    (501, 620, "Obre la teva taquilla", "La mateixa polsera obre la taquilla del cotxe"),
    (621, 740, "Demana ajuda des de la polsera", "L'avís arriba al personal amb la teva ubicació"),
]
LEGEND = [((245, 200, 30), "Groc · baixa visió o ceguesa"), ((40, 170, 90), "Verd · discapacitat auditiva"),
          ((30, 110, 220), "Blau · mobilitat reduïda"), ((130, 70, 180), "Lila · discapacitat cognitiva o TEA"),
          ((230, 110, 20), "Taronja · necessito més temps")]
FADE = 8


def caption_layer(title, sub):
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    ft, fs = F(30), F(18, "Medium")
    tw = max(d.textlength(title, font=ft), d.textlength(sub, font=fs))
    x0, y0 = 28, H - 112
    rr(d, [x0, y0, x0 + tw + 44, y0 + 84], 12, fill=(20, 22, 26, 215))
    d.rectangle([x0, y0 + 12, x0 + 6, y0 + 72], fill=ORANGE + (255,))
    d.text((x0 + 22, y0 + 12), title, font=ft, fill=WHITE + (255,))
    d.text((x0 + 22, y0 + 52), sub, font=fs, fill=(215, 218, 224, 255))
    return im


def legend_layer():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    fs = F(17, "Medium")
    lw = max(d.textlength(label, font=fs) for _, label in LEGEND) + 64
    lh = 40 + 28 * len(LEGEND)
    x0, y0 = W - 24 - lw, H - 44 - lh
    rr(d, [x0, y0, W - 24, y0 + lh], 12, fill=(20, 22, 26, 205))
    d.text((x0 + 16, y0 + 10), "Codi de colors proposat", font=F(15), fill=(255, 190, 150, 255))
    for i, (col, label) in enumerate(LEGEND):
        y = y0 + 38 + i * 28
        d.ellipse([x0 + 16, y + 2, x0 + 32, y + 18], fill=col + (255,))
        d.text((x0 + 42, y), label, font=fs, fill=WHITE + (255,))
    return im


def watermark_layer():
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f13 = F(13, "Medium")
    tw = d.textlength("Prototip · dades simulades", font=f13)
    rr(d, [W - 34 - tw, H - 33, W - 18, H - 11], 8, fill=(20, 22, 26, 150))
    d.text((W - 26, H - 22), "Prototip · dades simulades", font=f13, fill=(255, 255, 255, 230), anchor="rm")
    return im


def end_card():
    im = Image.new("RGB", (W, H), ORANGE)
    d = ImageDraw.Draw(im)
    d.text((W / 2, H / 2 - 40), "Tothom a bord", font=F(64), fill=WHITE, anchor="mm")
    d.text((W / 2, H / 2 + 22), "Un tren que s'adapta a les persones", font=F(28, "Medium"), fill=WHITE, anchor="mm")
    d.text((W / 2, H - 50), "Repte 16 RENFE · 24h d'Innovació 2026 · Prototip amb dades simulades",
           font=F(16, "Medium"), fill=(255, 235, 220), anchor="mm")
    d.text((W / 2, H - 26), "Personatges 3D: Quaternius (CC0, poly.pizza)", font=F(13, "Medium"),
           fill=(255, 225, 205), anchor="mm")
    return im


def alpha_mult(layer, a):
    if a >= 1:
        return layer
    r, g, b, al = layer.split()
    al = al.point(lambda v: int(v * a))
    return Image.merge("RGBA", (r, g, b, al))


if __name__ == "__main__":
    SRC, OUT = sys.argv[1], sys.argv[2]
    caps = [(a, b, caption_layer(t, s)) for a, b, t, s in CAPTIONS]
    legend, wm, card = legend_layer(), watermark_layer(), end_card()
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
                           "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18",
                           "-preset", "medium", "-movflags", "+faststart", OUT], stdin=subprocess.PIPE)
    prev = None
    for f in range(1, LAST + 1):
        p = os.path.join(SRC, f"f_{f:04d}.png")
        if os.path.exists(p):
            prev = Image.open(p).convert("RGB").resize((W, H))
        fr = prev.convert("RGBA")
        for a, b, lay in caps:
            if a <= f <= b:
                k = min(1.0, (f - a + 1) / FADE, (b - f + 1) / FADE)
                fr.alpha_composite(alpha_mult(lay, k))
        if COLOURS and 56 <= f <= 110:
            fr.alpha_composite(alpha_mult(legend, min(1.0, (f - 55) / FADE, (111 - f) / FADE)))
        fr.alpha_composite(wm)
        ff.stdin.write(fr.convert("RGB").tobytes())
    for i in range(FPS * 3):
        k = min(1.0, (i + 1) / 10)
        ff.stdin.write(Image.blend(prev, card, k).tobytes())
    ff.stdin.close()
    ff.wait()
    print("Vídeo:", OUT)

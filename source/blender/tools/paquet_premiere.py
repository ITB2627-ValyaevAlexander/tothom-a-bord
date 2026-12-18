"""Paquet editable per a Adobe Premiere Pro (i altres editors que llegeixen XML de Final Cut Pro 7).

Genera, a partir dels fotogrames de Blender:
  clips/       un MP4 net (sense rètols) per pla + la targeta final
  rotols/      un PNG transparent per rètol (960x540) i la marca «Prototip · dades simulades»
  rotols_catala.srt                   els mateixos rètols com a subtítols (text editable a Premiere)
  Tothom_a_bord_Polsera.xml           seqüència muntada: V1 clips, V2 rètols, V3 marca

Ús: python3 paquet_premiere.py <carpeta_fotogrames> <carpeta_sortida> <ruta_sortida_al_Mac>
La tercera ruta és on quedarà la carpeta al Mac (per als enllaços de l'XML); si Premiere no troba
els fitxers, demana «Enllaçar de nou» i n'hi ha prou d'indicar la carpeta.
"""
import os
import subprocess
import sys
from xml.sax.saxutils import escape

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import muntar_video_polsera as MV  # noqa: E402
from PIL import Image  # noqa: E402

SRC, OUT, MAC = sys.argv[1], sys.argv[2], sys.argv[3].rstrip("/")
W, H, FPS = MV.W, MV.H, MV.FPS
SHOTS = [(1, 110, "01_polsera"), (111, 230, "02_recarrega"), (231, 350, "03_control_acces"),
         (351, 500, "04_pujada_tren"), (501, 620, "05_taquilla"), (621, 680, "06_ajuda_polsera"),
         (681, 740, "07_ajuda_pantalla")]
CARD_FRAMES = FPS * 3
for d in ("clips", "rotols"):
    os.makedirs(os.path.join(OUT, d), exist_ok=True)


def encode(frames, path):
    ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-c:v", "libx264", "-pix_fmt", "yuv420p",
                           "-crf", "16", "-preset", "medium", "-movflags", "+faststart", path], stdin=subprocess.PIPE)
    for im in frames:
        ff.stdin.write(im.tobytes())
    ff.stdin.close()
    ff.wait()


def shot_frames(a, b):
    prev = Image.new("RGB", (W, H))
    for f in range(a, b + 1):
        p = os.path.join(SRC, f"f_{f:04d}.png")
        if os.path.exists(p):
            prev = Image.open(p).convert("RGB").resize((W, H))
        yield prev


clips = []
for a, b, name in SHOTS:
    path = os.path.join(OUT, "clips", f"{name}.mp4")
    encode(shot_frames(a, b), path)
    clips.append((name, f"clips/{name}.mp4", b - a + 1))
    print("clip:", path)
card = MV.end_card()
card.save(os.path.join(OUT, "rotols", "targeta_final.png"))
encode((card for _ in range(CARD_FRAMES)), os.path.join(OUT, "clips", "08_targeta_final.mp4"))
clips.append(("08_targeta_final", "clips/08_targeta_final.mp4", CARD_FRAMES))

captions = []
for i, (a, b, t, s) in enumerate(MV.CAPTIONS):
    rel = f"rotols/rotol_{i + 1:02d}.png"
    MV.caption_layer(t, s).save(os.path.join(OUT, rel))
    captions.append((rel, a - 1, b, t, s))
MV.watermark_layer().save(os.path.join(OUT, "rotols", "marca_prototip.png"))
if MV.COLOURS:
    MV.legend_layer().save(os.path.join(OUT, "rotols", "llegenda_colors.png"))


def tc(frame):
    sec = frame / FPS
    h, m = int(sec // 3600), int(sec % 3600 // 60)
    s = sec % 60
    return f"{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}"


with open(os.path.join(OUT, "rotols_catala.srt"), "w", encoding="utf-8") as f:
    for i, (_, a, b, t, s) in enumerate(captions, 1):
        f.write(f"{i}\n{tc(a)} --> {tc(b)}\n{t}\n{s}\n\n")

# ---------------------------------------------------------------- XML (Final Cut Pro 7 / xmeml v4)
RATE = f"<rate><timebase>{FPS}</timebase><ntsc>FALSE</ntsc></rate>"
_ids = {"n": 0}


def fid():
    _ids["n"] += 1
    return _ids["n"]


def file_el(name, rel, duration, still=False):
    url = "file://" + (MAC + "/" + rel).replace(" ", "%20")
    return (f'<file id="file-{fid()}"><name>{escape(name)}</name><pathurl>{escape(url)}</pathurl>{RATE}'
            f'<duration>{duration}</duration><media><video><samplecharacteristics>{RATE}<width>{W}</width>'
            f'<height>{H}</height></samplecharacteristics></video></media></file>')


def clipitem(name, rel, start, end, src_dur, still=False):
    n = fid()
    dur = end - start
    return (f'<clipitem id="clipitem-{n}"><name>{escape(name)}</name><enabled>TRUE</enabled>'
            f'<duration>{src_dur}</duration>{RATE}<start>{start}</start><end>{end}</end>'
            f'<in>0</in><out>{dur}</out>{file_el(name, rel, src_dur, still)}'
            + ('<stillframe>TRUE</stillframe>' if still else '') + '</clipitem>')


HANDLE = 6          # fotogrames de marge a cada extrem dels clips per a les transicions
TR = 2 * HANDLE


def transition(start, end, align):
    return (f'<transitionitem>{RATE}<start>{start}</start><end>{end}</end><alignment>{align}</alignment>'
            '<effect><name>Cross Dissolve</name><effectid>Cross Dissolve</effectid>'
            '<effectcategory>Dissolve</effectcategory><effecttype>transition</effecttype>'
            '<mediatype>video</mediatype></effect></transitionitem>')


def clip_trim(name, rel, start, src_in, length, src_dur):
    n = fid()
    return (f'<clipitem id="clipitem-{n}"><name>{escape(name)}</name><enabled>TRUE</enabled>'
            f'<duration>{src_dur}</duration>{RATE}<start>{start}</start><end>{start + length}</end>'
            f'<in>{src_in}</in><out>{src_in + length}</out>{file_el(name, rel, src_dur)}</clipitem>')


v1, t, spans = [], 0, []
for k, (name, rel, n) in enumerate(clips):
    first, last = k == 0, k == len(clips) - 1
    src_in = 0 if first else HANDLE
    length = n - (0 if first else HANDLE) - (0 if last else HANDLE)
    if not first:
        v1.append(transition(t - HANDLE, t + HANDLE, "center"))
    v1.append(clip_trim(name, rel, t, src_in, length, n))
    spans.append((t, t + length))
    t += length
total = t
v2 = []
for (rel, _, _, _, _), (s0, s1) in zip(captions, spans):
    a, b = s0 + 8, s1 - 8
    v2.append(transition(a, a + 8, "start-black"))
    v2.append(clipitem(os.path.basename(rel), rel, a, b, b - a, still=True))
    v2.append(transition(b - 8, b, "end-black"))
v3 = [clipitem("marca_prototip.png", "rotols/marca_prototip.png", 0, spans[-1][0], spans[-1][0], still=True)]
tracks = "".join(f"<track>{''.join(items)}<enabled>TRUE</enabled></track>" for items in (v1, v2, v3))
with open(os.path.join(OUT, "rotols_catala.srt"), "w", encoding="utf-8") as f:     # temps de la seqüència
    for i, ((_, _, _, t_, s_), (s0, s1)) in enumerate(zip(captions, spans), 1):
        f.write(f"{i}\n{tc(s0 + 8)} --> {tc(s1 - 8)}\n{t_}\n{s_}\n\n")
xml = ('<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE xmeml>\n<xmeml version="4"><sequence id="sequence-1">'
       f'<name>Tothom a bord - Polsera</name><duration>{total}</duration>{RATE}'
       '<media><video><format><samplecharacteristics>'
       f'{RATE}<width>{W}</width><height>{H}</height><pixelaspectratio>square</pixelaspectratio>'
       f'</samplecharacteristics></format>{tracks}</video><audio></audio></media></sequence></xmeml>\n')
with open(os.path.join(OUT, "Tothom_a_bord_Polsera.xml"), "w", encoding="utf-8") as f:
    f.write(xml)
print("XML:", os.path.join(OUT, "Tothom_a_bord_Polsera.xml"), "durada", total, "fotogrames")

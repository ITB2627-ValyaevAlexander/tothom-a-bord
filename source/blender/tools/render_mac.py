# Renderitza fotogrames parells de l'animació al Mac, del final cap enrere, un per crida de temporitzador
# perquè Blender continuï responent. S'atura tot sol quan arriba a FINS o si troba el fitxer ATURA.
import os
import bpy

BASE = os.path.expanduser("~/Desktop/Tothom_a_bord")
OUT = os.path.join(BASE, "renders", "animacio_polsera", "fotogrames_mac")
FINS = 2
os.makedirs(OUT, exist_ok=True)
_frames = [f for f in range(740, FINS - 1, -2)]


def _next():
    if os.path.exists(os.path.join(OUT, "ATURA")) or not _frames:
        print("render_mac: fet")
        return None
    f = _frames.pop(0)
    path = os.path.join(OUT, f"f_{f:04d}.png")
    if not os.path.exists(path):
        S = bpy.context.scene
        S.frame_set(f)
        S.render.filepath = path
        bpy.ops.render.render(write_still=True)
    return 0.05


def _start(*_):
    S = bpy.context.scene
    S.cycles.device = "CPU"
    S.render.threads_mode = "AUTO"
    bpy.app.timers.register(_next, first_interval=1.0)


@bpy.app.handlers.persistent
def _on_load(*_):
    bpy.app.handlers.load_post.remove(_on_load)
    _start()


bpy.app.handlers.load_post.append(_on_load)
bpy.ops.wm.open_mainfile(filepath=os.path.join(BASE, "Tothom_a_bord_Animacio_Polsera.blend"))

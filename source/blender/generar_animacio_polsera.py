# -*- coding: utf-8 -*-
"""
TOTHOM A BORD — Animació de la polsera (prototip)
Repte 16 RENFE · 24h d'Innovació 2026 · ITB

Una persona usuària de cadira de rodes fa servir la polsera «Tothom a bord» per:
  1. (producte) corretja de tela ajustable + mòdul de plàstic resistent, color segons la necessitat
  2. recarregar el bitllet en una màquina
  3. validar el viatge i passar pel control d'accés ample
  4. pujar al tren: portes d'andana + portes del tren coordinades, plataforma desplegada
  5. obrir una taquilla intel·ligent del cotxe
  6. demanar ajuda des de la polsera

Parteix de generar_estacio_vr.py (que regenera el cotxe i l'estació) sense modificar-lo.
Totes les dades i pantalles són SIMULADES. El codi de colors és una proposta de l'equip, no un estàndard.

Ús:
  Blender (consola Python):
      F = "/ruta/Tothom_a_bord/generar_animacio_polsera.py"
      exec(open(F).read(), {"__file__": F, "__name__": "__main__"})
  Sense interfície:
      blender -b -P generar_animacio_polsera.py -- [--render] [--preview] [--frames 1-740] [--still 160,270]
                                                   [--no-save]
"""
import math
import re
import os
import sys

import bpy
import bmesh  # noqa: F401
from mathutils import Matrix, Vector

ANIM_ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
HERE = os.path.dirname(os.path.abspath(globals().get("__file__", bpy.data.filepath or os.getcwd())))

# ------------------------------------------------------------------ 1. cotxe + estació (sense desar-los)
_saved_argv = sys.argv
sys.argv = [sys.argv[0], "--", "--no-save"]
V = {"__file__": os.path.join(HERE, "generar_estacio_vr.py"), "__name__": "__main__"}
exec(compile(open(os.path.join(HERE, "generar_estacio_vr.py"), encoding="utf-8").read(),
             "generar_estacio_vr.py", "exec"), V)
sys.argv = _saved_argv

G = V["G"]
SCENE = G["SCENE"]
M, C, COLL = G["M"], G["C"], G["COLL"]
Builder, box_minmax, cyl, plane, text = G["Builder"], G["box_minmax"], G["cyl"], G["plane"], G["text"]
mat, emission_mat, image_mat, srgb, ring = G["mat"], G["emission_mat"], G["image_mat"], G["srgb"], G["ring"]
wheelchair, TEX = G["wheelchair"], G["TEX"]
DOORS, ACCESS_DOOR, HY = G["DOORS"], G["ACCESS_DOOR"], G["HY"]
MS, BACK_Y, PSD_Y = V["MS"], V["BACK_Y"], V["PSD_Y"]

FPS = 24
SHIFT = 340                       # l'animació original del tren/PSD (fotogrames 1-240) passa a 341-580
SHOTS = [                         # (inici, final, càmera)
    (1, 110, "Anim_01_Polsera"),
    (111, 230, "Anim_02_Recarrega"),
    (231, 350, "Anim_03_Control_Acces"),
    (351, 500, "Anim_04_Pujada"),
    (501, 620, "Anim_05_Taquilla"),
    (621, 680, "Anim_06_Ajuda_Polsera"),
    (681, 740, "Anim_07_Ajuda_Pantalla"),
]
FRAME_END = SHOTS[-1][1]

coll_root = bpy.data.collections.new("18_Animacio_Polsera")
SCENE.collection.children.link(coll_root)
COLL["18_Animacio_Polsera"] = coll_root
CA = coll_root

BLUE, YELLOW, GREEN, PURPLE, ORANGE = (30, 110, 220), (245, 200, 30), (40, 170, 90), (130, 70, 180), (230, 110, 20)
BAND_COLORS = [("Groc", YELLOW), ("Verd", GREEN), ("Blau", BLUE), ("Lila", PURPLE), ("Taronja", ORANGE)]


# ------------------------------------------------------------------ utilitats d'animació
def action_fcurves(action):
    out = []
    for layer in getattr(action, "layers", []):
        for strip in layer.strips:
            for cb in getattr(strip, "channelbags", []):
                out += list(cb.fcurves)
    if not out:
        try:
            out = list(action.fcurves)
        except Exception:
            pass
    return out


def shift_existing_animation(delta):
    n = 0
    for act in bpy.data.actions:
        for fc in action_fcurves(act):
            for kp in fc.keyframe_points:
                kp.co.x += delta
                kp.handle_left.x += delta
                kp.handle_right.x += delta
                n += 1
            fc.update()
    print("Animació existent desplaçada", delta, "fotogrames:", n, "claus")


def key(ob, path, frame, value=None, index=-1):
    if value is not None:
        if index >= 0:
            getattr(ob, path)[index] = value
        else:
            setattr(ob, path, value)
    ob.keyframe_insert(path, index=index, frame=frame)


def key_visible(ob, frames_states):
    """frames_states: [(fotograma, visible)] amb interpolació constant."""
    for fr, vis in frames_states:
        ob.hide_render = not vis
        ob.hide_viewport = not vis
        ob.keyframe_insert("hide_render", frame=fr)
        ob.keyframe_insert("hide_viewport", frame=fr)


def set_interp(ob_or_id, kind="BEZIER"):
    ad = ob_or_id.animation_data
    if ad and ad.action:
        for fc in action_fcurves(ad.action):
            for kp in fc.keyframe_points:
                kp.interpolation = kind


def emission_input(m, name):
    return m.node_tree.nodes["Principled BSDF"].inputs[name]


def key_emission(m, frames_values):
    inp = emission_input(m, "Emission Strength")
    for fr, v in frames_values:
        inp.default_value = v
        inp.keyframe_insert("default_value", frame=fr)


def key_emission_color(m, frames_cols, constant=True):
    inp = emission_input(m, "Emission Color")
    for fr, col in frames_cols:
        inp.default_value = srgb(col)
        inp.keyframe_insert("default_value", frame=fr)
    if constant:
        set_interp(m.node_tree, "CONSTANT")


# ------------------------------------------------------------------ 2. la polsera
MOD_PLASTIC = mat("Polsera_Modul_Plastic_Resistent", (34, 36, 40), 0.35)
SCREEN_BAND = image_mat("polsera_pantalla.png", 1.6)
SCREEN_BAND_HELP = image_mat("polsera_pantalla_ajuda.png", 2.2)
RX, RY, SW, ST = 0.031, 0.036, 0.024, 0.004

# Model de la polsera de l'equip (corretja tèxtil + solapa ajustable), exportat en GLB
BAND_GLB = os.path.join(HERE, "assets", "models", "Tothom_a_bord_textil_V2_corregit.glb")  # «Tothom» corregit al logotip
BAND_SCALE = 1.1
# eixos del GLB: X lateral, Y = eix del canell, Z = solapa (dorsal) -> eixos locals de la polsera aquí
BAND_AXES = Matrix(((0, 0, 1), (1, 0, 0), (0, 1, 0))).to_4x4() @ Matrix.Scale(BAND_SCALE, 4)
BAND_TOP = 0.03 * BAND_SCALE                      # cara exterior de la solapa
SRC_HUE = 0.0625                                  # to taronja del teixit original
HUES = {"Groc": 0.13, "Verd": 0.37, "Blau": 0.6, "Lila": 0.77, "Taronja": SRC_HUE}
_GLB_PARTS = []
# Per defecte, la polsera és exactament el GLB de l'equip (taronja, NFC integrat, sense mòdul visible).
WITH_MODULE = "--amb-modul" in ANIM_ARGS            # afegeix el mòdul de plàstic amb LED i pantalla
COLOURS = "--5-colors" in ANIM_ARGS
USE_PEOPLE = "--maniquins" not in ANIM_ARGS     # persones reals (Quaternius CC0) en lloc de figures blanques                 # mostra 5 variants de color en el pla de producte
HERO_LABEL = "Blau" if COLOURS else "Taronja"


def load_band_glb():
    if _GLB_PARTS:
        return _GLB_PARTS
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=BAND_GLB)
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.type == "MESH":
            _GLB_PARTS.append((o.name, o.data, [sl.material for sl in o.material_slots]))
    for o in new:
        bpy.data.objects.remove(o, do_unlink=True)
    return _GLB_PARTS


_VARIANTS = {}


def band_variant(m, label):
    """Mateix teixit i logotip, canviant només el to (el blanc del logotip es manté)."""
    if label == "Taronja" or m is None:
        return m
    k = (m.name, label)
    if k in _VARIANTS:
        return _VARIANTS[k]
    shift = HUES[label] - SRC_HUE
    shift = ((shift + 0.5) % 1.0) - 0.5
    v = m.copy()
    v.name = f"{m.name}_{label}"
    nt = v.node_tree
    bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
    inp = bsdf.inputs["Base Color"]
    if inp.is_linked:
        lk = inp.links[0]
        hsv = nt.nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Hue"].default_value = 0.5 + shift
        hsv.inputs["Saturation"].default_value = 1.3
        hsv.inputs["Value"].default_value = 0.92
        nt.links.new(lk.from_socket, hsv.inputs["Color"])
        nt.links.new(hsv.outputs["Color"], inp)
    else:
        import colorsys
        r, g, b, a = inp.default_value
        h, sat, val = colorsys.rgb_to_hsv(r, g, b)
        inp.default_value = (*colorsys.hsv_to_rgb((h + shift) % 1.0, sat, val), a)
    _VARIANTS[k] = v
    return v


def make_band(name, label, rgb, coll, led_mat=None, help_screen=False):
    root = bpy.data.objects.new(name, None)
    root.empty_display_size = 0.04
    coll.objects.link(root)
    holder = bpy.data.objects.new(name + "_Model_Textil", None)
    coll.objects.link(holder)
    holder.parent = root
    holder.matrix_basis = BAND_AXES
    for pname, me, mats in load_band_glb():
        ob = bpy.data.objects.new(f"{name}_{pname}", me)
        coll.objects.link(ob)
        ob.parent = holder
        for i, m in enumerate(mats):
            ob.material_slots[i].link = "OBJECT"
            ob.material_slots[i].material = band_variant(m, label)
    if not WITH_MODULE:
        out = {"strap": root}
        if help_screen:
            # ones de senyal (simbòliques) al voltant del canell quan es demana ajuda
            bpy.ops.mesh.primitive_torus_add(major_radius=0.05, minor_radius=0.0025, major_segments=48,
                                             minor_segments=8)
            halo = bpy.context.active_object
            halo.name = name + "_Ona_Ajuda"
            for c in list(halo.users_collection):
                c.objects.unlink(halo)
            coll.objects.link(halo)
            halo.data.materials.append(led_mat or emission_mat("Polsera_Ona", ORANGE, 8.0))
            halo.parent = root
            out["halo"] = halo
        return out
    # mòdul de plàstic resistent (lector NFC, LED i pantalla petita) fixat sobre la solapa
    mx = BAND_TOP + 0.006
    b = Builder()
    b.box((0.012, 0.036, 0.03), (mx, 0, 0), MOD_PLASTIC)
    b.box((0.004, 0.039, 0.033), (mx - 0.005, 0, 0), mat(f"Polsera_Vora_{label}", rgb, 0.3))
    b.box((0.0025, 0.022, 0.0035), (mx + 0.006, 0, 0.0165), led_mat or emission_mat(f"Polsera_LED_{label}", rgb, 6.0))
    mod = b.build(name + "_Modul", coll, (0, 0, 0), bevel=0.0015, seg=2)
    mod.parent = root
    scr = plane(name + "_Pantalla", 0.026, 0.021, (mx + 0.0062, 0, -0.002), "+X", SCREEN_BAND, coll)
    scr.parent = root
    out = {"strap": root, "screen": scr}
    if help_screen:
        scr2 = plane(name + "_Pantalla_Ajuda", 0.026, 0.021, (mx + 0.0064, 0, -0.002), "+X", SCREEN_BAND_HELP, coll)
        scr2.parent = root
        out["screen_help"] = scr2
    return out


# ------------------------------------------------------------------ 3. plató de producte (pla 1)
def build_product_shot():
    coll = CA
    ox = 60.0
    white = mat("Plato_Fons_Blanc", (236, 237, 240), 0.6)
    box_minmax("Plato_Terra", ox - 4, ox + 4, -3, 4, -0.02, 0.0, white, coll)
    box_minmax("Plato_Fons", ox - 4, ox + 4, 1.2, 1.25, 0.0, 3.0, white, coll)
    box_minmax("Plato_Peanya", ox - 0.42, ox + 0.42, -0.18, 0.18, 0.0, 0.03,
               mat("Plato_Peanya_Gris", (210, 212, 216), 0.35), coll, bevel=0.006)
    for nm, loc, energy, size in (("Plato_Llum_Clau", (ox - 0.9, -1.0, 1.1), 90, 1.2),
                                  ("Plato_Llum_Farciment", (ox + 1.1, -0.8, 0.7), 40, 1.5),
                                  ("Plato_Llum_Contra", (ox, 0.9, 1.0), 50, 1.0)):
        ld = bpy.data.lights.new(nm, "AREA")
        ld.energy = energy * (0.6 if COLOURS else 1.0)
        ld.size = size
        lo = bpy.data.objects.new(nm, ld)
        lo.location = loc
        lo.rotation_euler = (Vector((ox, 0, 0.05)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        coll.objects.link(lo)
    base = Matrix(((0, 1, 0), (0, 0, 1), (1, 0, 0))).to_4x4()          # X local -> +Z món, Z local -> +Y món
    tilt = Matrix.Rotation(0.55, 4, "X")
    bands = []
    items = list(enumerate(BAND_COLORS)) if COLOURS else [(2, ("Taronja", ORANGE))]
    for i, (label, rgb) in items:
        piv = bpy.data.objects.new(f"Plato_Gir_{label}", None)
        x = ox + (i - 2) * (0.1 if COLOURS else 0.115)
        yy = (0.035 - 0.03 * abs(i - 2)) if COLOURS and not WITH_MODULE else (0.03 if i != 2 else -0.03)
        piv.location = (x, yy, 0.03 + (BAND_TOP + 0.012 if WITH_MODULE else 0.013))
        coll.objects.link(piv)
        bd = make_band(f"Polsera_Producte_{label}", label, rgb, coll)
        bd["strap"].parent = piv
        if WITH_MODULE:
            bd["strap"].matrix_basis = tilt @ base
        else:   # polsera estirada sobre la peanya, amb el logotip (cara exterior) mirant la càmera
            bd["strap"].matrix_basis = (Matrix.Rotation(0.12, 4, "X") @ Matrix.Rotation(math.pi / 2, 4, "Z")
                                          @ Matrix.Rotation(math.pi, 4, "X"))
        a0, a1 = (-0.55 + i * 0.12, 0.45 + i * 0.12) if WITH_MODULE else (-0.35, 0.35)
        for fr, ang in ((1, a0), (110, a1)):
            key(piv, "rotation_euler", fr, ang, 2)
        bands.append(piv)
    if COLOURS:
        cam = G["camera"]("Anim_01_Polsera", (ox - 0.03, -0.82, 0.26), (ox, 0.0, 0.03), lens=50)
        dx = 0.035
    else:
        cam = G["camera"]("Anim_01_Polsera", (ox - 0.02, -0.29, 0.11), (ox, -0.03, 0.045), lens=50)
        dx = 0.02
    for fr, x in ((1, ox - dx), (110, ox + dx)):
        key(cam, "location", fr, x, 0)
    return cam


# ------------------------------------------------------------------ 4. persona usuària i braç animat
P_SHOULDER = Vector((0.04, 0.205, 1.12))
UPPER, FORE, BAND_AT = 0.30, 0.28, 0.24


def rider_one_arm(name, coll, m):
    """Figura asseguda (mateix estil que person(...)) sense el braç esquerre, que s'anima a part."""
    b = Builder()
    for sy in (-0.09, 0.09):
        b.cyl(0.075, 0.42, (0.2, sy, 0.53), m, rot=(0, math.pi / 2, 0), seg=14)
        b.cyl(0.062, 0.5, (0.42, sy, 0.27), m, seg=14)
        b.box((0.24, 0.09, 0.06), (0.48, sy, 0.03), m)
    b.sphere(0.17, (0, 0, 0.84), m, scale=(0.75, 1.15, 1.8))
    b.sphere(0.06, (0, 0, 1.16), m)
    b.sphere(0.105, (0.01, 0, 1.30), m, scale=(1, 0.9, 1.15))
    b.cyl(0.045, 0.62, (0.03, -0.2, 0.82), m, rot=(0, -0.12, 0), seg=12)
    b.sphere(0.05, (0.0, 0.2, 1.09), m)                                   # espatlla esquerra
    return b.build(name, coll, (0.02, 0, 0.02))


def build_hero():
    coll = CA
    root = bpy.data.objects.new("Heroi_Polsera_Recorregut", None)
    coll.objects.link(root)
    chair = wheelchair("Heroi_Cadira_Rodes", (0, 0, 0), 0.0, coll)
    for ch in list(chair.children):
        bpy.data.objects.remove(ch, do_unlink=True)
    chair.parent = root
    m = M["figure_b"]
    body = rider_one_arm("Heroi_Usuaria", coll, m)
    body.parent = chair
    sh = bpy.data.objects.new("Heroi_Espatlla_Esq", None)
    coll.objects.link(sh)
    sh.parent = chair
    sh.location = P_SHOULDER
    b = Builder()
    b.cyl(0.044, UPPER, (0, 0, -UPPER / 2), m, seg=12)
    up = b.build("Heroi_Brac_Esq", coll)
    up.parent = sh
    el = bpy.data.objects.new("Heroi_Colze_Esq", None)
    coll.objects.link(el)
    el.parent = sh
    el.location = (0, 0, -UPPER)
    b = Builder()
    b.sphere(0.041, (0, 0, 0), m)
    b.cyl(0.025, FORE, (0, 0, -FORE / 2), m, seg=12, r2=0.04)
    b.sphere(0.046, (0, 0, -FORE - 0.04), m, scale=(0.55, 1.0, 1.3))
    fa = b.build("Heroi_Avantbrac_Esq", coll)
    fa.parent = el
    led = emission_mat("Polsera_Heroi_LED", BLUE if WITH_MODULE else ORANGE, 6.0)
    band = make_band("Polsera_Heroi", HERO_LABEL, BLUE if COLOURS else ORANGE, coll, led_mat=led, help_screen=True)
    band["strap"].parent = el
    band["strap"].location = (0, 0, -BAND_AT)
    return {"root": root, "chair": chair, "sh": sh, "el": el, "band": band, "led": led}


def band_point_local(a, e, psi):
    """Posició (coordenades de la cadira) del mòdul de la polsera per a una postura del braç."""
    mloc = Vector((BAND_TOP + (0.012 if WITH_MODULE else 0.004), 0, -BAND_AT))
    mtx = (Matrix.Translation(P_SHOULDER) @ Matrix.Rotation(psi, 4, "Z") @ Matrix.Rotation(a, 4, "Y")
           @ Matrix.Translation((0, 0, -UPPER)) @ Matrix.Rotation(e, 4, "Y"))
    return mtx @ mloc


def solve_reach(target_z, e_rel=-0.42, psi=1.12):
    """Busca l'angle d'espatlla perquè la polsera quedi a l'alçada del lector."""
    lo, hi = -1.6, -0.3
    for _ in range(40):
        mid = (lo + hi) / 2
        z = band_point_local(mid, e_rel, psi).z
        if z > target_z:
            lo = mid          # massa amunt -> braç més avall (menys negatiu)
        else:
            hi = mid
    a = (lo + hi) / 2
    return a, e_rel, psi, band_point_local(a, e_rel, psi)


def chair_pos_for(target, heading, reach_local):
    c, s = math.cos(heading), math.sin(heading)
    rx, ry = reach_local.x, reach_local.y
    return (target[0] - (c * rx - s * ry), target[1] - (s * rx + c * ry))


REST = (-0.12, -1.25, 0.25)
RAISED = (-0.5, -1.9, 0.5)


def key_root(H, fr, x, y, heading):
    r = H["root"]
    r.location = (x, y, 0)
    r.rotation_euler = (0, 0, heading)
    r.keyframe_insert("location", frame=fr)
    r.keyframe_insert("rotation_euler", frame=fr)


def key_arm(H, fr, pose):
    a, e, psi = pose
    H["sh"].rotation_euler = (0, a, psi)
    H["sh"].keyframe_insert("rotation_euler", frame=fr)
    H["el"].rotation_euler = (0, e, 0)
    H["el"].keyframe_insert("rotation_euler", frame=fr)


def tap(H, f0, reach_pose, hold=16):
    """Apropa la polsera al lector: f0 inici, arriba a f0+10, manté, torna."""
    key_arm(H, f0, REST)
    key_arm(H, f0 + 10, reach_pose)
    key_arm(H, f0 + 10 + hold, reach_pose)
    key_arm(H, f0 + 20 + hold, REST)
    return f0 + 10


def reader_glow(m, f_on, base=2.5, peak=22.0):
    key_emission(m, ((f_on - 2, base), (f_on, peak), (f_on + 12, peak), (f_on + 18, base)))


def swap(objs_states):
    for ob, states in objs_states:
        key_visible(ob, states)


# ------------------------------------------------------------------ 4b. persones reals (Quaternius, CC0)
PEOPLE_DIR = os.path.join(HERE, "assets", "models", "persones")
SEAT_HIPS = Vector((0.02, 0.0, 0.56))       # maluc respecte de l'origen d'una figura asseguda
SIT_RANGE = (110, 190)                      # fotogrames de l'acció "Sitting" amb la persona ja asseguda


def _imported(fn):
    before, before_a = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=os.path.join(PEOPLE_DIR, f"persona_quaternius_{fn}.glb"))
    new = [o for o in bpy.data.objects if o not in before]
    for o in list(new):
        if o.name.startswith("Icosphere"):
            new.remove(o)
            bpy.data.objects.remove(o, do_unlink=True)
    acts = {re.sub(r"\.\d+$", "", a.name).split("|")[-1]: a for a in bpy.data.actions if a not in before_a}
    return new, acts


def _tint(objs, tints, tag):
    for o in objs:
        if o.type != "MESH":
            continue
        for slot in o.material_slots:
            m0 = slot.material
            if m0 is None:
                continue
            col = next((c for k, c in tints.items() if k.lower() in m0.name.lower()), None)
            if col is None:
                continue
            m1 = m0.copy()
            m1.name = f"{m0.name}_{tag}"
            bsdf = next((n for n in m1.node_tree.nodes if n.type == "BSDF_PRINCIPLED"), None)
            if bsdf and not bsdf.inputs["Base Color"].is_linked:
                bsdf.inputs["Base Color"].default_value = (*[(v / 255) ** 2.2 for v in col], 1)
            slot.material = m1


def _loop(arm, act, rng, offset=0):
    ad = arm.animation_data or arm.animation_data_create()
    ad.action = None
    tr = ad.nla_tracks.new()
    st = tr.strips.new(act.name, 1, act)
    st.action_frame_start, st.action_frame_end = rng
    st.repeat = math.ceil(760 / max(1, rng[1] - rng[0])) + 1
    st.frame_start = 1 - offset
    st.extrapolation = "HOLD"
    return st


def load_person(fn, name, h, pose, coll, tints=None, offset=0):
    """Importa una persona, l'escala a l'alçada h i li posa la postura (asseguda o dreta en repòs)."""
    new, acts = _imported(fn)
    arm = next(o for o in new if o.type == "ARMATURE")
    holder = bpy.data.objects.new(f"Persona_{name}", None)
    coll.objects.link(holder)
    for o in new:
        for c in list(o.users_collection):
            c.objects.unlink(o)
        coll.objects.link(o)
        if o.parent is None:
            o.parent = holder
    if tints:
        _tint(new, tints, name)
    sit = pose == "sit"
    idle = next(acts[k] for k in ("Idle_Neutral", "Idle", "Man_Idle", "Female_Idle") if k in acts)
    # alçada dreta per calcular l'escala
    ad = arm.animation_data or arm.animation_data_create()
    ad.action = idle
    SCENE.frame_set(1)
    dg = bpy.context.evaluated_depsgraph_get()
    zmax = 0.0
    for o in new:
        if o.type == "MESH":
            me = o.evaluated_get(dg).to_mesh()
            zmax = max(zmax, max((o.matrix_world @ v.co).z for v in me.vertices))
            o.evaluated_get(dg).to_mesh_clear()
    k = h / max(zmax, 1e-6)
    holder.scale = (k, k, k)
    if sit:
        _loop(arm, next(a for k, a in acts.items() if k.endswith("_Sitting")), SIT_RANGE)
    else:
        _loop(arm, idle, (idle.frame_range[0], idle.frame_range[1]), offset)
    return {"holder": holder, "arm": arm, "objs": new, "sit": sit}


def place_person(P, M_fig):
    """Col·loca la persona on hi havia la figura (matriu M_fig, endavant = +X local)."""
    holder = P["holder"]
    rot = Matrix.Rotation(math.pi / 2, 4, "Z")      # el model mira cap a -Y
    holder.matrix_world = M_fig @ rot @ Matrix.Diagonal((*holder.scale, 1.0))
    if P["sit"]:
        SCENE.frame_set(150)
        bpy.context.view_layer.update()
        arm = P["arm"]
        hips = arm.matrix_world @ arm.pose.bones["Hips"].head
        holder.matrix_world.translation += (M_fig @ SEAT_HIPS) - hips
    bpy.context.view_layer.update()


def bone_world(P, bone, frame=150):
    SCENE.frame_set(frame)
    bpy.context.view_layer.update()
    return P["arm"].matrix_world @ P["arm"].pose.bones[bone].head


SKIN = {"clara": (236, 196, 170), "mitjana": (198, 140, 100), "fosca": (120, 78, 52), "morena": (160, 110, 78)}

PASSENGERS = [  # figura original, model, alçada, postura, colors
    ("Cadira_Rodes_Espai_Reservat_Usuari", "Home", 1.76, "sit", {"Skin": SKIN["fosca"], "Shirt": (40, 90, 160)}),
    ("Passatger_Abatible", "Dona", 1.64, "sit", {"Skin": SKIN["morena"]}),
    ("Passatger_Assegut_1", "DonaVestit", 1.62, "sit", {"Skin": SKIN["clara"]}),
    ("Passatger_Assegut_2", "Home", 1.80, "sit", {"Skin": SKIN["clara"], "Shirt": (60, 130, 80), "Hair": (60, 40, 30)}),
    ("Passatgera_Gran_Preferent", "Dona", 1.56, "sit", {"Skin": SKIN["clara"], "Hair": (205, 205, 210),
                                                         "Shirt": (120, 70, 140)}),
    ("Familia_Adult", "Platja", 1.76, "stand", None),
    ("Passatger_Andana", "HomeNegocis", 1.82, "stand", None),
    ("Passatger_Dempeus_Barra", "Punk", 1.70, "stand", None),
]


def replace_passengers():
    coll = CA
    for i, (fig, fn, h, pose, tints) in enumerate(PASSENGERS):
        ob = bpy.data.objects.get(fig)
        if ob is None or not os.path.exists(os.path.join(PEOPLE_DIR, f"persona_quaternius_{fn}.glb")):
            continue
        M_fig = ob.matrix_world.copy()
        P = load_person(fn, fig, h, pose, coll, tints, offset=i * 7)
        place_person(P, M_fig)
        ob.hide_render = ob.hide_viewport = True
    # una persona més a l'estació, esperant al costat de la columna
    if os.path.exists(os.path.join(PEOPLE_DIR, "persona_quaternius_Dessuadora.glb")):
        P = load_person("Dessuadora", "Estacio_Espera", 1.72, "stand", coll, offset=11)
        place_person(P, Matrix.Translation((-2.9, -6.6, 0.0)) @ Matrix.Rotation(-math.pi / 2 - 0.5, 4, "Z"))


HERO_MODEL = "DonaCasual"
HERO_BAND_SCALE = 1.55


def hero_person(H):
    """Substitueix la figura blanca de la usuària per un model real i fa que el braç segueixi la polsera."""
    P = load_person(HERO_MODEL, "Heroi", 1.62, "sit", CA, {"Skin": SKIN["mitjana"]})
    place_person(P, Matrix.Translation((0.02, 0, 0.02)))          # coordenades locals de la cadira
    P["holder"].parent = H["chair"]
    P["holder"].matrix_parent_inverse = Matrix.Identity(4)
    for nm in ("Heroi_Usuaria", "Heroi_Brac_Esq", "Heroi_Avantbrac_Esq"):
        o = bpy.data.objects.get(nm)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)
    st = H["band"]["strap"]
    st.scale = tuple(v * HERO_BAND_SCALE for v in st.scale)      # el canell del model és més gruixut
    tgt = bpy.data.objects.new("Heroi_Canell_Objectiu", None)
    CA.objects.link(tgt)
    tgt.parent = H["el"]
    tgt.location = (0, 0, -BAND_AT)
    pb = P["arm"].pose.bones["Palm.L"]
    ik = pb.constraints.new("IK")
    ik.target = tgt
    ik.chain_count = 3
    ik.use_tail = True
    return P


def match_arm_to_model():
    """Ajusta l'espatlla i les llargades del braç animat a les del model de la usuària."""
    global P_SHOULDER, UPPER, FORE, BAND_AT
    P = load_person(HERO_MODEL, "Mesura", 1.62, "sit", CA)
    place_person(P, Matrix.Translation((0.02, 0, 0.02)))
    sh, el, wr = (bone_world(P, b) for b in ("UpperArm.L", "LowerArm.L", "Palm.L"))
    P_SHOULDER = Vector(sh)
    UPPER = (el - sh).length
    BAND_AT = (wr - el).length
    FORE = BAND_AT + 0.04
    print("Braç del model:", tuple(round(v, 3) for v in sh), round(UPPER, 3), round(BAND_AT, 3))
    for o in list(P["holder"].children_recursive) + [P["holder"]]:
        bpy.data.objects.remove(o, do_unlink=True)


# ------------------------------------------------------------------ 5. màquina de recàrrega (pla 2)
KX = -10.9


def build_kiosk():
    coll = CA
    yb, yf = BACK_Y, BACK_Y + 0.42
    body = mat("Quiosc_Cos_Gris", (62, 66, 72), 0.4, 0.3)
    box_minmax("Quiosc_Recarrega_Cos", KX - 0.4, KX + 0.4, yb, yf, 0.0, 1.62, body, coll, bevel=0.02)
    box_minmax("Quiosc_Recarrega_Franja", KX - 0.4, KX + 0.4, yb, yf + 0.002, 1.5, 1.62, M["orange"], coll)
    text("Quiosc_Recarrega_Rotol", "Recàrrega", 0.07, (KX, yf + 0.004, 1.555), "+Y", M["led_white"], coll)
    scr = plane("Quiosc_Pantalla", 0.6, 0.426, (KX, yf + 0.003, 1.18), "+Y", image_mat("recarrega_pantalla.png", 1.5),
                coll)
    scr_ok = plane("Quiosc_Pantalla_OK", 0.6, 0.426, (KX, yf + 0.004, 1.18), "+Y",
                   image_mat("recarrega_pantalla_ok.png", 1.5), coll)
    glow = emission_mat("Quiosc_Lector_Llum", (60, 150, 255), 2.5)
    box_minmax("Quiosc_Lector_Base", KX - 0.09, KX + 0.09, yf, yf + 0.035, 0.83, 0.99, M["dark"], coll, bevel=0.01)
    ring("Quiosc_Lector_Anell", 0.13, 0.13, 0.03, 0.012, 0.004, (KX, yf + 0.037, 0.91), "+Y", glow, coll)
    return {"screen": scr, "screen_ok": scr_ok, "glow": glow, "target": (KX, yf + 0.085, 0.91)}


# ------------------------------------------------------------------ 6. control d'accés (pla 3)
GX0, GX1 = -9.0, -7.8                        # longitud dels armaris en el sentit de pas (+X)


def build_gates():
    coll = CA
    steel = MS["psd_frame"]
    top = mat("Control_Acces_Tapa", (28, 30, 34), 0.3)
    glass = MS["psd_glass"]
    led = emission_mat("Control_Acces_LED_Animat", (255, 40, 30), 7.0)
    led_std = emission_mat("Control_Acces_LED_Verd", (40, 255, 110), 5.0)
    cabinets = [("A", BACK_Y, -8.2), ("B", -7.2, -6.98), ("C", -6.38, -6.16), ("D", -5.56, -5.34),
                ("E", -4.74, -4.52)]
    for nm, y0, y1 in cabinets:
        box_minmax(f"Control_Acces_Armari_{nm}", GX0, GX1, y0, y1, 0.0, 0.98, steel, coll, bevel=0.01)
        box_minmax(f"Control_Acces_Tapa_{nm}", GX0, GX1, y0, y1, 0.98, 1.0, top, coll)
        for side_y in ((y1 - 0.002,) if nm == "A" else (y0 + 0.002, y1 - 0.002)):
            box_minmax(f"Control_Acces_LED_{nm}_{side_y:.2f}", GX0 + 0.05, GX1 - 0.05, side_y - 0.008, side_y + 0.008,
                       0.9, 0.93, led if nm in ("A", "B") else led_std, coll)
    # carril estàndard: portelles fixes (tancades)
    for (_, ya0, ya1), (_, yb0, yb1) in zip(cabinets[1:], cabinets[2:]):
        for yy0, yy1 in ((ya1, ya1 + 0.28), (yb0 - 0.28, yb0)):
            box_minmax(f"Control_Acces_Portella_{yy0:.2f}", -8.41, -8.39, yy0, yy1, 0.3, 1.15, glass, coll)
    # carril ample: dues portelles de vidre que s'obren cap endavant
    flaps = {}
    for nm, hinge_y, sgn in (("A", -8.2, 1), ("B", -7.2, -1)):
        b = Builder()
        b.box((0.02, 0.5, 0.85), (0, sgn * 0.25, 0.725), glass)
        b.box((0.024, 0.5, 0.05), (0, sgn * 0.25, 0.95), MS["psd_header"])
        flaps[nm] = b.build(f"Control_Acces_Portella_Ampla_{nm}", coll, (-8.4, hinge_y, 0))
    # vidre fix fins a les portes d'andana
    box_minmax("Control_Acces_Vidre_Fix", -8.42, -8.38, -4.52, PSD_Y - 0.06, 0.0, 1.15, glass, coll)
    # pantalla + lector al carril ample (armari B, costat esquerre de la persona)
    scr = plane("Control_Acces_Pantalla", 0.2, 0.15, (GX0 - 0.002, -7.09, 0.8), "-X",
                image_mat("torniquet_pantalla.png", 1.4), coll)
    scr_ok = plane("Control_Acces_Pantalla_OK", 0.2, 0.15, (GX0 - 0.003, -7.09, 0.8), "-X",
                   image_mat("torniquet_pantalla_ok.png", 1.4), coll)
    glow = emission_mat("Control_Acces_Lector_Llum", (60, 150, 255), 2.5)
    cyl("Control_Acces_Lector", 0.055, 0.01, (-8.86, -7.09, 1.005), glow, coll)
    # rètol penjat
    sign = plane("Control_Acces_Senyal", 1.6, 0.36, (GX0 - 0.1, -6.9, 2.45), "-X",
                 image_mat("control_acces_senyal.png", 1.2), coll)
    for yy in (-7.6, -6.2):
        cyl(f"Control_Acces_Senyal_Tirant_{yy}", 0.01, V["CEIL"] - 2.63, (GX0 - 0.1, yy, (V["CEIL"] + 2.63) / 2),
            M["steel_dark"], coll)
    box_minmax("Control_Acces_Senyal_Marc", GX0 - 0.13, GX0 - 0.105, -7.72, -6.08, 2.25, 2.65, M["dark"], coll)
    _ = sign
    return {"flaps": flaps, "screen": scr, "screen_ok": scr_ok, "glow": glow, "led": led,
            "target": (-8.86, -7.09, 1.06)}


# ------------------------------------------------------------------ 7. muntatge de l'animació
def lookat(name, loc, target, lens):
    return G["camera"](name, loc, target, lens=lens)


def main():
    # neteja: la cadira animada original i la maleta que travessaria el recorregut
    for nm in ("Acces_Autonom_Recorregut", "Maleta_Consigna"):
        ob = bpy.data.objects.get(nm)
        if ob:
            for ch in list(ob.children_recursive):
                bpy.data.objects.remove(ch, do_unlink=True)
            bpy.data.objects.remove(ob, do_unlink=True)
    shift_existing_animation(SHIFT)

    cams = {SHOTS[0][2]: build_product_shot()}
    if USE_PEOPLE:
        match_arm_to_model()
    H = build_hero()
    if USE_PEOPLE:
        hero_person(H)
        replace_passengers()
    K = build_kiosk()
    GT = build_gates()

    # pla 2 — recàrrega: avança cap a -X amb la màquina a l'esquerra
    hd = math.pi
    a, e, psi, reach = solve_reach(K["target"][2])
    pose_k = (a, e, psi)
    kx, ky = chair_pos_for(K["target"], hd, reach)
    key_root(H, 111, kx + 1.2, ky, hd)
    key_root(H, 160, kx, ky, hd)
    key_root(H, 230, kx, ky, hd)
    key_arm(H, 111, REST)
    t = tap(H, 163, pose_k, hold=18)
    reader_glow(K["glow"], t + 2)
    swap(((K["screen"], ((1, True), (t + 6, False))), (K["screen_ok"], ((1, False), (t + 6, True)))))
    cams["Anim_02_Recarrega"] = lookat("Anim_02_Recarrega", (kx - 2.3, ky + 1.15, 1.45), (kx - 0.1, ky - 0.45, 0.95),
                                       26)

    # pla 3 — control d'accés: avança cap a +X amb el lector a l'esquerra
    hd = 0.0
    a, e, psi, reach = solve_reach(GT["target"][2])
    pose_g = (a, e, psi)
    gx, gy = chair_pos_for(GT["target"], hd, reach)
    key_root(H, 231, gx - 1.0, gy, hd)
    key_root(H, 262, gx, gy, hd)
    t = tap(H, 264, pose_g, hold=14)
    key_root(H, t + 22, gx, gy, hd)
    key_root(H, 345, -6.9, gy, hd)
    key_root(H, 350, -6.8, gy, hd)
    reader_glow(GT["glow"], t + 2)
    swap(((GT["screen"], ((1, True), (t + 6, False))), (GT["screen_ok"], ((1, False), (t + 6, True)))))
    key_emission_color(GT["led"], ((1, (255, 40, 30)), (t + 6, (40, 255, 110))))
    for nm, sgn in (("A", -1), ("B", 1)):
        fl = GT["flaps"][nm]
        key(fl, "rotation_euler", t + 10, 0.0, 2)
        key(fl, "rotation_euler", t + 26, sgn * math.pi / 2 * 0.95, 2)
    cams["Anim_03_Control_Acces"] = lookat("Anim_03_Control_Acces", (-10.2, -5.5, 1.55),
                                           (gx + 0.5, gy - 0.1, 0.85), 24)

    # pla 4 — pujada al tren (porta 2): animació original desplaçada +340
    c = DOORS[ACCESS_DOOR[0]]
    hd = math.pi / 2
    key_root(H, 351, c, -3.8, hd)
    key_root(H, 410, c, -3.8, hd)
    key_root(H, 470, c, -0.55, hd)
    key_root(H, 500, c, -0.55, hd)
    cams["Anim_04_Pujada"] = lookat("Anim_04_Pujada", (c - 3.0, -5.6, 1.45), (c - 0.1, -1.7, 0.75), 26)

    # pla 5 — taquilla del cotxe: avança cap a -X amb les taquilles a l'esquerra
    hd = math.pi
    reader = bpy.data.objects["Consigna_Lector_NFC"]
    rpos = reader.matrix_world.translation
    target = (rpos.x, rpos.y + 0.07, rpos.z)
    a, e, psi, reach = solve_reach(target[2])
    pose_l = (a, e, psi)
    lx, ly = chair_pos_for(target, hd, reach)
    key_root(H, 501, lx + 2.0, ly, hd)
    key_root(H, 548, lx, ly, hd)
    key_root(H, 740, lx, ly, hd)
    t = tap(H, 551, pose_l, hold=16)
    reader_glow(bpy.data.materials["Lector_NFC_Anell_Blau"], t + 2, base=4.0, peak=24.0)
    door = bpy.data.objects["Consigna_Porta_13"]
    key(door, "rotation_euler", t + 28, 0.0, 2)          # s'obre quan el braç ja ha tornat
    key(door, "rotation_euler", t + 48, 1.45, 2)
    scr = bpy.data.objects["Consigna_Pantalla"]
    scr_open = scr.copy()
    scr_open.data = scr.data.copy()
    scr_open.data.materials[0] = image_mat("taquilla_pantalla_oberta.png", 1.6)
    scr_open.name = "Consigna_Pantalla_Oberta"
    scr_open.location.y += 0.001
    scr.users_collection[0].objects.link(scr_open)
    scr_help = scr.copy()
    scr_help.data = scr.data.copy()
    scr_help.data.materials[0] = image_mat("taquilla_pantalla_ajuda.png", 1.6)
    scr_help.name = "Consigna_Pantalla_Ajuda"
    scr_help.location.y += 0.002
    scr.users_collection[0].objects.link(scr_help)
    swap(((scr, ((1, True), (t + 6, False))), (scr_open, ((1, False), (t + 6, True), (681, False))),
          (scr_help, ((1, False), (681, True)))))
    cams["Anim_05_Taquilla"] = lookat("Anim_05_Taquilla", (lx - 1.6, 0.3, 1.55), (lx - 0.1, -0.7, 0.95), 22)

    # pla 6 — demanar ajuda des de la polsera
    key_arm(H, 620, REST)
    key_arm(H, 621, RAISED)
    key_arm(H, 740, RAISED)
    led = H["led"]
    band = H["band"]
    if WITH_MODULE:
        cols = [(1, BLUE), (636, ORANGE)]
        strengths = [(1, 6.0), (635, 6.0)]
        for i, fr in enumerate(range(636, 741, 6)):
            strengths.append((fr, 26.0 if i % 2 == 0 else 3.0))
        key_emission_color(led, cols)
        key_emission(led, strengths)
        set_interp(led.node_tree, "CONSTANT")
        swap(((band["screen"], ((1, True), (640, False))), (band["screen_help"], ((1, False), (640, True)))))
    else:
        halo = band["halo"]
        key_visible(halo, ((1, False), (636, True)))
        strengths = [(1, 0.0)]
        for fr in range(636, 741, 18):          # ones que s'expandeixen i s'apaguen
            key(halo, "scale", fr, (1.0, 1.0, 1.0))
            key(halo, "scale", fr + 17, (2.6, 2.6, 1.0))
            strengths += [(fr, 14.0), (fr + 17, 0.5)]
        key_emission(led, strengths)
        for fc in action_fcurves(halo.animation_data.action):
            for kp in fc.keyframe_points:
                kp.interpolation = "LINEAR"
    # càmera per sobre l'espatlla: posició calculada a partir de la cadira
    cpos = Vector((lx, ly, 0))
    rot = Matrix.Rotation(math.pi, 3, "Z")
    band_raised = band_point_local(*RAISED)
    cam6 = cpos + rot @ Vector((-0.22, 0.52, 1.5))
    tgt6 = cpos + rot @ band_raised
    cams["Anim_06_Ajuda_Polsera"] = lookat("Anim_06_Ajuda_Polsera", tuple(cam6), tuple(tgt6), 34)
    sp = scr.matrix_world.translation
    cams["Anim_07_Ajuda_Pantalla"] = lookat("Anim_07_Ajuda_Pantalla", (sp.x - 0.55, sp.y + 0.75, sp.z + 0.12),
                                            (sp.x, sp.y, sp.z - 0.02), 32)

    # suavitzat: interpolació Bezier per a moviments; constant als talls entre plans
    for ob in (H["root"], H["sh"], H["el"]):
        ad = ob.animation_data
        for fc in action_fcurves(ad.action):
            if fc.data_path not in ("location", "rotation_euler"):
                continue
            for kp in fc.keyframe_points:
                kp.interpolation = "BEZIER"
                kp.easing = "AUTO"
    for s0, s1, _ in SHOTS[1:]:
        for ob in (H["root"], H["sh"], H["el"]):
            for fc in action_fcurves(ob.animation_data.action):
                if fc.data_path not in ("location", "rotation_euler"):
                    continue
                for kp in fc.keyframe_points:
                    if abs(kp.co.x - (s0 - 1)) < 0.01 or abs(kp.co.x - (s1)) < 0.01:
                        kp.interpolation = "CONSTANT"
    # entre plans, la cadira no es fa visible en el pla 1
    key_visible(H["root"], ((1, False), (111, True)))
    for ch in H["root"].children_recursive:
        key_visible(ch, ((1, False), (111, True)))

    # càmeres per marcadors
    SCENE.timeline_markers.clear()
    for s0, s1, cam in SHOTS:
        mk = SCENE.timeline_markers.new(cam, frame=s0)
        mk.camera = cams[cam]
    SCENE.camera = cams[SHOTS[0][2]]
    SCENE.frame_start, SCENE.frame_end = 1, FRAME_END
    SCENE.render.fps = FPS
    print("Animació polsera: fotogrames 1 -", FRAME_END, "· objectes:", len(bpy.data.objects))
    print("Postures: quiosc", [round(v, 3) for v in pose_k], "control", [round(v, 3) for v in pose_g],
          "taquilla", [round(v, 3) for v in pose_l])


def setup_anim_render(preview):
    G["setup_render"](True)
    cy = SCENE.cycles
    cy.samples = 10 if preview else 8
    cy.adaptive_threshold = 0.06
    cy.max_bounces = 4
    cy.transmission_bounces = 4
    cy.glossy_bounces = 2
    cy.diffuse_bounces = 2
    SCENE.render.use_persistent_data = True
    SCENE.render.resolution_x, SCENE.render.resolution_y = 1920, 1080
    SCENE.render.resolution_percentage = 33 if preview else 50     # 960x540; puja-ho al 100 % al Mac si cal
    SCENE.render.image_settings.file_format = "PNG"
    SCENE.render.image_settings.color_mode = "RGB"


main()
OUT = os.path.join(HERE, "renders", "animacio_polsera", "fotogrames")
if "--no-save" not in ANIM_ARGS:
    path = os.path.join(HERE, "Tothom_a_bord_Animacio_Polsera.blend")
    setup_anim_render(False)
    SCENE.frame_set(1)
    bpy.ops.wm.save_as_mainfile(filepath=path, relative_remap=True)
    try:
        bpy.ops.file.pack_all()
        bpy.ops.wm.save_mainfile()
    except Exception as ex:
        print("Avís: no s'han pogut empaquetar les textures:", ex)
    print("Desat:", path)
if "--still" in ANIM_ARGS:
    frames = [int(f) for f in ANIM_ARGS[ANIM_ARGS.index("--still") + 1].split(",")]
    setup_anim_render("--preview" in ANIM_ARGS)
    os.makedirs(OUT + "_prova", exist_ok=True)
    for f in frames:
        SCENE.frame_set(f)
        for mk in sorted(SCENE.timeline_markers, key=lambda m: m.frame):
            if mk.frame <= f:
                SCENE.camera = mk.camera
        SCENE.render.filepath = os.path.join(OUT + "_prova", f"prova_{f:04d}.png")
        bpy.ops.render.render(write_still=True)
        print("Render:", SCENE.render.filepath)
if "--render" in ANIM_ARGS:
    a, b = 1, FRAME_END
    if "--frames" in ANIM_ARGS:
        a, b = (int(v) for v in ANIM_ARGS[ANIM_ARGS.index("--frames") + 1].split("-"))
    setup_anim_render("--preview" in ANIM_ARGS)
    os.makedirs(OUT, exist_ok=True)
    SCENE.frame_start, SCENE.frame_end = a, b
    if "--step" in ANIM_ARGS:
        SCENE.frame_step = int(ANIM_ARGS[ANIM_ARGS.index("--step") + 1])
    SCENE.render.filepath = os.path.join(OUT, "f_")
    bpy.ops.render.render(animation=True)

# -*- coding: utf-8 -*-
"""
TOTHOM A BORD — Generador del vagó accessible de Rodalies (prototip conceptual)
Repte 16 RENFE · 24h d'Innovació 2026 · ITB

Blender 4.5 LTS · Python (bpy). Unitats: metres.

Eixos del model (vista zenital = boceto de la pissarra):
  X = llargada del vagó (-10 m esquerra del boceto, +10 m dreta)
  Y = amplada (+1,5 m costat superior del boceto, -1,5 m costat inferior)
  Z = alçada (terra interior a 0 m, a nivell de l'andana)

Dimensions orientatives del prototip, no són especificacions oficials de RENFE.
Les dades de les pantalles són exemples simulats.

Ús des de Blender (consola Python):
    exec(open("/ruta/Tothom_a_bord/generar_vagon.py").read(), {"__file__": "/ruta/Tothom_a_bord/generar_vagon.py"})
Ús sense interfície:
    blender -b -P generar_vagon.py -- [--render] [--preview] [--no-save]
"""

import math
import os
import sys

import bpy  # noqa: I001 (bpy abans de bmesh)
import bmesh
from mathutils import Euler, Matrix, Vector

# --------------------------------------------------------------------------------------------- opcions
ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
BASE = os.path.dirname(os.path.abspath(globals().get("__file__", bpy.data.filepath or os.getcwd())))
TEX = os.path.join(BASE, "assets", "textures")
RENDERS = os.path.join(BASE, "renders")
DO_RENDER = "--render" in ARGS
PREVIEW = "--preview" in ARGS
DO_SAVE = "--no-save" not in ARGS
ONLY = [a.split("=", 1)[1] for a in ARGS if a.startswith("--only=")]

STILL_FRAME = 100

# ------------------------------------------------------------------------------------- dimensions
HALF_L = 10.0          # meitat de la llargada interior (20 m)
HY = 1.5               # meitat de l'amplada interior (3 m)
H = 2.5                # alçada interior
WT = 0.08              # gruix de paret
YO = HY + WT           # cara exterior de la caixa
DOORS = [-6.6, -0.7, 5.45]   # centres de les portes (marques vermelles del boceto, iguals als dos costats)
DW, DH = 1.3, 2.0      # amplada i alçada lliure de les portes
WZ0, WZ1 = 0.95, 1.95  # franja de finestres
ACCESS_DOOR = (1, -1)  # porta 2 del costat inferior: oberta, amb plataforma desplegada cap a l'andana
TOUCH_DX = 0.82        # pantalla tàctil a la dreta de cada porta
BTN_DX = -0.75         # polsador d'obertura a l'esquerra de cada porta
FACE = {"-Y": 0.0, "+Y": math.pi, "+X": math.pi / 2, "-X": -math.pi / 2}


# ============================================================================== neteja i escena
def reset_scene():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o, do_unlink=True)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)
    for bank in (bpy.data.meshes, bpy.data.curves, bpy.data.materials, bpy.data.lights, bpy.data.cameras,
                 bpy.data.images, bpy.data.node_groups, bpy.data.actions):
        for item in list(bank):
            if item.users == 0 or bank in (bpy.data.materials, bpy.data.images):
                try:
                    bank.remove(item)
                except Exception:
                    pass


reset_scene()
SCENE = bpy.context.scene
SCENE.unit_settings.system = "METRIC"
SCENE.unit_settings.scale_length = 1.0
SCENE.unit_settings.length_unit = "METERS"

COLL_NAMES = [
    "01_Carriage_Structure", "02_Doors", "03_Automatic_Boarding", "04_Standard_Seating", "05_Accessible_Area",
    "06_Folding_Seats", "07_Information_Screens", "08_Touchscreens", "09_Handrails", "10_Luggage_Lockers",
    "11_Accessible_Restroom", "12_Accessibility_Signage", "13_Passengers_and_Props", "14_Station_Platform",
    "15_Lighting", "16_Cameras",
]
SUB = {
    "01_Carriage_Structure": ["01a_Floor", "01b_Walls_Lower", "01c_Walls_Upper_North", "01d_Walls_Upper_South",
                              "01e_End_Walls_Upper", "01f_Roof_Ceiling", "01g_Exterior_Body"],
    "09_Handrails": ["09a_Vertical_Poles", "09b_Ceiling_Rails", "09c_Wall_Handrails"],
    "11_Accessible_Restroom": ["11a_Restroom_Lower", "11b_Restroom_Upper"],
}
COLL = {}
for name in COLL_NAMES:
    c = bpy.data.collections.new(name)
    SCENE.collection.children.link(c)
    COLL[name] = c
    for sub in SUB.get(name, []):
        s = bpy.data.collections.new(sub)
        c.children.link(s)
        COLL[sub] = s


def C(key):
    """Accés per prefix: C('05') -> 05_Accessible_Area, C('01b') -> 01b_Walls_Lower."""
    for k, v in COLL.items():
        if k.startswith(key + "_"):
            return v
    raise KeyError(key)


# ================================================================================= materials
def srgb(c):
    return tuple((x / 255.0 if x > 1 else x) ** 2.2 for x in c[:3]) + (1.0,)


def principled(name, color, rough=0.5, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = srgb(color)
    b.inputs["Roughness"].default_value = rough
    b.inputs["Metallic"].default_value = metal
    m.diffuse_color = srgb(color)
    return m, b


def mat(name, color, rough=0.5, metal=0.0, **kw):
    m, b = principled(name, color, rough, metal)
    for k, v in kw.items():
        b.inputs[k].default_value = v
    return m


def emission_mat(name, color, strength=8.0):
    m, b = principled(name, (0, 0, 0), 0.3)
    b.inputs["Emission Color"].default_value = srgb(color)
    b.inputs["Emission Strength"].default_value = strength
    m.diffuse_color = srgb(color)
    return m


IMG_MATS = {}


def image_mat(fname, strength=0.0, rough=0.25, alpha=False):
    key = (fname, strength)
    if key in IMG_MATS:
        return IMG_MATS[key]
    m, b = principled(("PANT_" if strength else "SENY_") + os.path.splitext(fname)[0], (1, 1, 1), rough)
    nt = m.node_tree
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.location = (-450, 200)
    tex.image = bpy.data.images.load(os.path.join(TEX, fname), check_existing=True)
    tex.interpolation = "Cubic"
    if strength:
        b.inputs["Base Color"].default_value = (0.02, 0.02, 0.02, 1)
        nt.links.new(tex.outputs["Color"], b.inputs["Emission Color"])
        b.inputs["Emission Strength"].default_value = strength
        # pantalla: només emissió, sense reflexos, perquè es llegeixi bé
        em = nt.nodes.new("ShaderNodeEmission")
        nt.links.new(tex.outputs["Color"], em.inputs["Color"])
        em.inputs["Strength"].default_value = strength
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    else:
        nt.links.new(tex.outputs["Color"], b.inputs["Base Color"])
    if alpha:
        nt.links.new(tex.outputs["Alpha"], b.inputs["Alpha"])
        try:
            m.blend_method = "HASHED"
        except Exception:
            pass
    IMG_MATS[key] = m
    return m


def fabric_mat(name, base, line, scale=22.0):
    """Tapisseria ferroviària amb línies fines (patró propi inspirat en Rodalies)."""
    m, b = principled(name, base, 0.85)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    wave = nt.nodes.new("ShaderNodeTexWave")
    wave.inputs["Scale"].default_value = scale
    wave.inputs["Distortion"].default_value = 0.6
    wave.inputs["Detail"].default_value = 0.0
    wave.wave_profile = "TRI"
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.955
    ramp.color_ramp.elements[1].position = 0.975
    mix = nt.nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs[6].default_value = srgb(base)
    mix.inputs[7].default_value = srgb(line)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 900.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.12
    nt.links.new(tc.outputs["Object"], wave.inputs["Vector"])
    nt.links.new(wave.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], mix.inputs[0])
    nt.links.new(mix.outputs[2], b.inputs["Base Color"])
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    b.inputs["Sheen Weight"].default_value = 0.5
    return m


def antislip_mat(name, color, scale=380.0, strength=0.25, rough=0.7):
    m, b = principled(name, color, rough)
    nt = m.node_tree
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = scale
    noise.inputs["Detail"].default_value = 4.0
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = strength
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].color = tuple(v * 0.8 for v in srgb(color)[:3]) + (1,)
    ramp.color_ramp.elements[1].color = tuple(min(1, v * 1.25) for v in srgb(color)[:3]) + (1,)
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(noise.outputs["Fac"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], b.inputs["Base Color"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


def tactile_mat(name, color):
    """Paviment podotàctil: botons en relleu (bump amb Voronoi)."""
    m, b = principled(name, color, 0.6)
    nt = m.node_tree
    tc = nt.nodes.new("ShaderNodeTexCoord")
    vor = nt.nodes.new("ShaderNodeTexVoronoi")
    vor.voronoi_dimensions = "2D"
    vor.inputs["Scale"].default_value = 18.0
    vor.inputs["Randomness"].default_value = 0.0
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.elements[0].position = 0.25
    ramp.color_ramp.elements[0].color = (1, 1, 1, 1)
    ramp.color_ramp.elements[1].position = 0.32
    ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.8
    nt.links.new(tc.outputs["Object"], vor.inputs["Vector"])
    nt.links.new(vor.outputs["Distance"], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], b.inputs["Normal"])
    return m


M = {
    "panel": mat("Panell_Interior_Blanc", (236, 237, 234), 0.35),
    "panel_low": mat("Panell_Inferior_Gris", (176, 181, 186), 0.45),
    "ceiling": mat("Sostre_Blanc", (244, 244, 242), 0.5),
    "ext": mat("Carrosseria_Blanca", (240, 241, 243), 0.25),
    "orange": mat("Taronja_Rodalies", (232, 100, 27), 0.35),
    "orange_door": mat("Porta_Taronja", (224, 88, 22), 0.3),
    "dark": mat("Gris_Fosc", (38, 41, 46), 0.5),
    "rubber": mat("Goma_Negra", (18, 18, 20), 0.8),
    "steel": mat("Acer_Raspallat", (205, 208, 212), 0.27, 1.0, Anisotropic=0.6),
    "steel_dark": mat("Acer_Fosc", (90, 94, 100), 0.35, 1.0),
    "glass": mat("Vidre", (235, 242, 245), 0.02, 0.0, **{"Transmission Weight": 1.0, "IOR": 1.45}),
    "glass_dark": mat("Vidre_Fumat", (60, 70, 78), 0.05, 0.0, **{"Transmission Weight": 0.85, "IOR": 1.45}),
    "screen_bezel": mat("Marc_Pantalla", (24, 26, 30), 0.35),
    "floor": antislip_mat("Terra_Antilliscant", (64, 67, 72)),
    "floor_access": antislip_mat("Terra_Zona_Accessible", (0, 92, 185), rough=0.6),
    "yellow": tactile_mat("Franja_Podotactil_Groga", (250, 200, 20)),
    "yellow_flat": mat("Groc_Contrast", (250, 200, 20), 0.4),
    "blue": mat("Blau_Accessibilitat", (0, 92, 185), 0.45),
    "fabric": fabric_mat("Tapisseria_Seient", (44, 48, 56), (232, 100, 27)),
    "fabric_pref": fabric_mat("Tapisseria_Preferent", (214, 84, 20), (40, 40, 44)),
    "fabric_fold": fabric_mat("Tapisseria_Abatible", (70, 76, 86), (232, 100, 27), 18.0),
    "plastic": mat("Plastic_Gris", (120, 126, 134), 0.45),
    "plastic_white": mat("Plastic_Blanc", (225, 228, 230), 0.4),
    "locker": mat("Consigna_Metall_Lacat", (210, 214, 218), 0.35, 0.3),
    "locker_frame": mat("Consigna_Estructura", (52, 56, 62), 0.4, 0.4),
    "ceramic": mat("Ceramica", (248, 248, 248), 0.12),
    "mirror": mat("Mirall", (230, 230, 230), 0.02, 1.0),
    "wc_wall": mat("Lavabo_Panell", (226, 232, 238), 0.3),
    "concrete": antislip_mat("Andana_Formigo", (150, 150, 146), 120.0, 0.3, 0.85),
    "coping": mat("Andana_Vora", (230, 230, 225), 0.6),
    "tactile_grey": tactile_mat("Andana_Podotactil", (196, 196, 190)),
    "ballast": antislip_mat("Balast", (70, 66, 60), 60.0, 0.8, 0.95),
    "rail": mat("Carril", (120, 118, 115), 0.35, 1.0),
    "figure": mat("Figura_Passatger", (214, 208, 200), 0.6),
    "figure_b": mat("Figura_Passatger_B", (186, 192, 200), 0.6),
    "figure_c": mat("Figura_Passatger_C", (205, 190, 172), 0.6),
    "suitcase": mat("Maleta", (36, 74, 110), 0.35),
    "led_white": emission_mat("LED_Sostre", (255, 246, 232), 4.0),
    "led_green": emission_mat("LED_Porta_Verd", (40, 255, 110), 9.0),
    "led_red": emission_mat("LED_Porta_Vermell", (255, 30, 20), 9.0),
    "led_access": emission_mat("LED_Porta_Acces_Animat", (40, 255, 110), 9.0),
    "led_amber": emission_mat("LED_Avis_Ambar", (255, 170, 20), 6.0),
    "btn_red": emission_mat("Polsador_Vermell", (255, 40, 30), 3.0),
    "btn_green": emission_mat("Polsador_Verd", (40, 230, 100), 3.0),
}


# ================================================================================= geometria
class Builder:
    """Acumula peces (caixes, cilindres, esferes) en una sola malla multi-material."""

    def __init__(self):
        self.bm = bmesh.new()
        self.bm.loops.layers.uv.verify()
        self.mats = []

    def _mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def _assign(self, verts, m, smooth=False):
        idx = self._mi(m)
        for f in {f for v in verts for f in v.link_faces}:
            f.material_index = idx
            f.smooth = smooth

    def box(self, size, center, m, rot=(0, 0, 0)):
        r = bmesh.ops.create_cube(self.bm, size=1.0, calc_uvs=True,
                                  matrix=Matrix.LocRotScale(Vector(center), Euler(rot), Vector(size)))
        self._assign(r["verts"], m)
        return self

    def cyl(self, r, depth, center, m, rot=(0, 0, 0), seg=20, r2=None):
        res = bmesh.ops.create_cone(self.bm, cap_ends=True, cap_tris=False, segments=seg, radius1=r,
                                    radius2=r if r2 is None else r2, depth=depth, calc_uvs=True,
                                    matrix=Matrix.LocRotScale(Vector(center), Euler(rot), None))
        self._assign(res["verts"], m, True)
        return self

    def sphere(self, r, center, m, scale=(1, 1, 1), seg=16):
        res = bmesh.ops.create_uvsphere(self.bm, u_segments=seg, v_segments=max(6, seg // 2), radius=r,
                                        calc_uvs=True,
                                        matrix=Matrix.LocRotScale(Vector(center), None, Vector(scale)))
        self._assign(res["verts"], m, True)
        return self

    def build(self, name, coll, loc=(0, 0, 0), rot=(0, 0, 0), bevel=0.0, seg=2):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        for m in self.mats:
            me.materials.append(m)
        ob = bpy.data.objects.new(name, me)
        ob.location = loc
        ob.rotation_euler = rot
        coll.objects.link(ob)
        if bevel:
            add_bevel(ob, bevel, seg)
        return ob


def add_bevel(ob, width=0.006, seg=2, angle=40):
    md = ob.modifiers.new("Bevel", "BEVEL")
    md.width = width
    md.segments = seg
    md.limit_method = "ANGLE"
    md.angle_limit = math.radians(angle)
    md.use_clamp_overlap = True
    return md


def box(name, size, center, m, coll, bevel=0.0, seg=2, rot=(0, 0, 0)):
    return Builder().box(size, (0, 0, 0), m).build(name, coll, center, rot, bevel, seg)


def box_minmax(name, x0, x1, y0, y1, z0, z1, m, coll, bevel=0.0, seg=2):
    return box(name, (x1 - x0, y1 - y0, z1 - z0), ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), m, coll,
               bevel, seg)


def cyl(name, r, depth, center, m, coll, rot=(0, 0, 0), seg=24):
    return Builder().cyl(r, depth, (0, 0, 0), m, seg=seg).build(name, coll, center, rot)


def dup(src, name, loc, rot=None, coll=None):
    ob = src.copy()
    ob.name = name
    ob.location = loc
    if rot is not None:
        ob.rotation_euler = rot
    (coll or src.users_collection[0]).objects.link(ob)
    return ob


def plane(name, w, h, loc, facing, m, coll):
    """Pla vertical amb UV 0..1 orientat cap a 'facing' (-Y, +Y, +X, -X) o horitzontal ('+Z')."""
    me = bpy.data.meshes.new(name)
    if facing == "+Z":
        verts = [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)]
        rot = (0, 0, 0)
    else:
        verts = [(-w / 2, 0, -h / 2), (w / 2, 0, -h / 2), (w / 2, 0, h / 2), (-w / 2, 0, h / 2)]
        rot = (0, 0, FACE[facing])
    me.from_pydata(verts, [], [(0, 1, 2, 3)])
    uv = me.uv_layers.new()
    for i, co in enumerate([(0, 0), (1, 0), (1, 1), (0, 1)]):
        uv.data[i].uv = co
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = rot
    coll.objects.link(ob)
    return ob


def rounded_path(pts, radius=0.08, steps=5):
    """Arrodoneix les cantonades d'una polilínia (barres de subjecció corbades)."""
    pts = [Vector(p) for p in pts]
    if len(pts) < 3:
        return pts
    out = [pts[0]]
    for i in range(1, len(pts) - 1):
        a, b, c = pts[i - 1], pts[i], pts[i + 1]
        d1, d2 = (b - a), (c - b)
        r = min(radius, d1.length / 2, d2.length / 2)
        p0, p2 = b - d1.normalized() * r, b + d2.normalized() * r
        for k in range(steps + 1):
            t = k / steps
            out.append((1 - t) ** 2 * p0 + 2 * (1 - t) * t * b + t ** 2 * p2)
    out.append(pts[-1])
    return out


def tube(name, pts, r, m, coll, radius=0.08):
    cu = bpy.data.curves.new(name, "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new("POLY")
    path = rounded_path(pts, radius)
    sp.points.add(len(path) - 1)
    for p, v in zip(sp.points, path):
        p.co = (v.x, v.y, v.z, 1.0)
    cu.materials.append(m)
    ob = bpy.data.objects.new(name, cu)
    coll.objects.link(ob)
    return ob


def text(name, body, size, loc, facing, m, coll, align="CENTER", extrude=0.001):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = body
    cu.size = size
    cu.align_x = align
    cu.align_y = "CENTER"
    cu.extrude = extrude
    cu.materials.append(m)
    ob = bpy.data.objects.new(name, cu)
    ob.location = loc
    ob.rotation_euler = (0, 0, 0) if facing == "+Z" else (math.pi / 2, 0, FACE[facing])
    coll.objects.link(ob)
    return ob


def rrect(w, h, r, n=6):
    pts = []
    r = min(r, w / 2 - 1e-4, h / 2 - 1e-4)
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180),
                       (w / 2 - r, -h / 2 + r, 270)):
        for k in range(n + 1):
            a = math.radians(a0 + 90 * k / n)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def ring(name, w, h, r, border, depth, loc, facing, m, coll):
    """Marc arrodonit (finestres i portes): anell en el pla XZ extrudit cap a l'interior."""
    outer = rrect(w, h, 0.02, 1) if r <= 0 else rrect(w, h, r)
    inner = rrect(w - 2 * border, h - 2 * border, max(0.004, r - border)) if r > 0 else rrect(
        w - 2 * border, h - 2 * border, 0.01, 1)
    me = bpy.data.meshes.new(name)
    n = len(outer)
    verts = [(x, 0, z) for x, z in outer] + [(x, 0, z) for x, z in inner]
    faces = [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    me.from_pydata(verts, [], faces)
    me.materials.append(m)
    ob = bpy.data.objects.new(name, me)
    ob.location = loc
    ob.rotation_euler = (0, 0, FACE[facing])
    coll.objects.link(ob)
    so = ob.modifiers.new("Gruix", "SOLIDIFY")
    so.thickness = depth
    so.offset = 0
    add_bevel(ob, 0.004, 1, 50)
    return ob


# ---------------------------------------------------------------------------------- braille
BRAILLE = {"a": "1", "b": "12", "c": "14", "d": "145", "e": "15", "f": "124", "g": "1245", "h": "125",
           "i": "24", "j": "245", "k": "13", "l": "123", "m": "134", "n": "1345", "o": "135", "p": "1234",
           "q": "12345", "r": "1235", "s": "234", "t": "2345", "u": "136", "v": "1236", "w": "2456",
           "x": "1346", "y": "13456", "z": "1356", " ": ""}


def braille_plate(name, word, loc, facing, coll):
    """Placa amb punts braille reals (alfabet bàsic) en relleu."""
    cells = len(word)
    w, h = cells * 0.0065 + 0.012, 0.03
    b = Builder().box((w, 0.004, h), (0, 0, 0), M["plastic_white"])
    x0 = -w / 2 + 0.006 + 0.00125
    for i, ch in enumerate(word.lower()):
        for d in BRAILLE.get(ch, ""):
            k = int(d) - 1
            col, row = k // 3, k % 3
            b.sphere(0.0008, (x0 + i * 0.0065 + col * 0.0025, -0.0022, 0.0025 - row * 0.0025),
                     M["plastic_white"], seg=8)
    return b.build(name, coll, loc, (0, 0, FACE[facing]))


# ============================================================================ 01 estructura
def intervals_without(a, b, holes):
    out, cur = [], a
    for h0, h1 in sorted(holes):
        if h0 > cur:
            out.append((cur, h0))
        cur = max(cur, h1)
    if cur < b:
        out.append((cur, b))
    return out


WINDOWS = {
    +1: [(-9.85, -7.4), (-5.45, -1.5), (0.25, 4.6), (6.6, 9.85)],
    -1: [(-5.45, -1.5), (0.3, 4.6)],
}


def build_floor_ceiling():
    box_minmax("Terra_Estructura", -HALF_L - WT, HALF_L + WT, -YO, YO, -0.2, 0.0, M["floor"], C("01a"))
    box_minmax("Sostre_Interior", -HALF_L, HALF_L, -HY, HY, H, H + 0.04, M["ceiling"], C("01f"))
    for s in (1, -1):
        # Calaix lateral del sostre (aire condicionat i cablejat) amb perfil inclinat
        box(f"Sostre_Lateral_{'N' if s > 0 else 'S'}", (2 * HALF_L, 0.36, 0.06),
            (0, s * (HY - 0.17), H - 0.09), M["ceiling"], C("01f"), rot=(-s * math.radians(28), 0, 0))
        box(f"LED_Sostre_{'N' if s > 0 else 'S'}", (2 * HALF_L - 0.4, 0.14, 0.012), (0, s * 0.62, H - 0.006),
            M["led_white"], C("01f"))
    box_minmax("Sostre_Exterior", -HALF_L - WT, HALF_L + WT, -YO, YO, H + 0.04, H + 0.22, M["ext"], C("01f"),
               bevel=0.09, seg=4)
    box_minmax("Equip_Climatitzacio", -3.0, 3.0, -0.9, 0.9, H + 0.22, H + 0.48, M["plastic_white"], C("01f"),
               bevel=0.05, seg=3)


def build_side_wall(s):
    tag = "N" if s > 0 else "S"
    yc = s * (HY + WT / 2)
    upper = C("01c") if s > 0 else C("01d")
    holes = [(c - DW / 2, c + DW / 2) for c in DOORS]
    solids = intervals_without(-HALF_L - WT, HALF_L + WT, holes)
    for i, (a, b) in enumerate(solids):
        box_minmax(f"Paret_{tag}_Inferior_{i}", a, b, yc - WT / 2, yc + WT / 2, 0.0, WZ0, M["panel"], C("01b"))
        box_minmax(f"Paret_{tag}_Superior_{i}", a, b, yc - WT / 2, yc + WT / 2, WZ1, H + 0.04, M["panel"], upper)
        # franja de finestres: pilars + vidres
        wins = [(max(p, a), min(q, b)) for p, q in WINDOWS[s] if p < b and q > a]
        cursor = a
        k = 0
        for p, q in wins:
            n = max(1, math.ceil((q - p) / 1.95))
            pier = 0.16
            pw = (q - p - (n - 1) * pier) / n
            xs = p
            if xs > cursor:
                box_minmax(f"Paret_{tag}_Pilar_{i}_{k}", cursor, xs, yc - WT / 2, yc + WT / 2, WZ0, WZ1,
                           M["panel"], upper)
                k += 1
            for j in range(n):
                x0, x1 = xs + j * (pw + pier), xs + j * (pw + pier) + pw
                if j > 0:
                    box_minmax(f"Paret_{tag}_Pilar_{i}_{k}", x0 - pier, x0, yc - WT / 2, yc + WT / 2, WZ0, WZ1,
                               M["panel"], upper)
                    k += 1
                cx = (x0 + x1) / 2
                box(f"Finestra_{tag}_{i}_{j}", (pw, 0.012, WZ1 - WZ0), (cx, yc, (WZ0 + WZ1) / 2), M["glass"],
                    upper)
                for face, yy in (("-Y" if s > 0 else "+Y", s * HY), ("+Y" if s > 0 else "-Y", s * YO)):
                    ring(f"Marc_Finestra_{tag}_{i}_{j}_{face}", pw, WZ1 - WZ0, 0.12, 0.06, 0.03,
                         (cx, yy, (WZ0 + WZ1) / 2), face, M["dark"] if yy == s * YO else M["plastic_white"],
                         upper)
            cursor = q
        if cursor < b:
            box_minmax(f"Paret_{tag}_Pilar_{i}_{k}", cursor, b, yc - WT / 2, yc + WT / 2, WZ0, WZ1, M["panel"],
                       upper)
    for d, c in enumerate(DOORS):
        box_minmax(f"Paret_{tag}_Llinda_Porta{d + 1}", c - DW / 2, c + DW / 2, yc - WT / 2, yc + WT / 2, DH,
                   H + 0.04, M["panel"], upper)
    # Exterior: faldó, franja taronja i retolació
    box_minmax(f"Falda_{tag}", -HALF_L - WT, HALF_L + WT, s * YO - 0.02 if s > 0 else -YO, s * YO if s > 0
               else -YO + 0.02, -0.62, 0.0, M["dark"], C("01g"))
    for i, (a, b) in enumerate(solids):
        y0, y1 = (YO, YO + 0.006) if s > 0 else (-YO - 0.006, -YO)
        box_minmax(f"Franja_Taronja_{tag}_{i}", a, b, y0, y1, 0.12, 0.34, M["orange"], C("01g"))
        box_minmax(f"Franja_Fosca_{tag}_{i}", a, b, y0, y1, 0.38, 0.42, M["dark"], C("01g"))
    text(f"Retol_Tothom_a_bord_{tag}", "Tothom a bord", 0.2, (2.2 if s < 0 else -2.2, s * (YO + 0.008), 0.62),
         "-Y" if s < 0 else "+Y", M["dark"], C("01g"))


def build_end_walls():
    for e in (1, -1):
        tag = "Dreta" if e > 0 else "Esquerra"
        xc = e * (HALF_L + WT / 2)
        for y0, y1 in ((-YO, -0.5), (0.5, YO)):
            box_minmax(f"Testera_{tag}_Inferior_{y0:.1f}", xc - WT / 2, xc + WT / 2, y0, y1, 0, WZ0, M["panel"],
                       C("01b"))
            box_minmax(f"Testera_{tag}_Superior_{y0:.1f}", xc - WT / 2, xc + WT / 2, y0, y1, WZ0, H + 0.04,
                       M["panel"], C("01e"))
        box_minmax(f"Testera_{tag}_Llinda", xc - WT / 2, xc + WT / 2, -0.5, 0.5, DH, H + 0.04, M["panel"],
                   C("01e"))
        # Porta d'intercirculació (vidre) cap al cotxe contigu
        b = Builder()
        b.box((0.04, 1.0, 0.95), (0, 0, 0.475), M["steel_dark"])
        b.box((0.04, 1.0, 0.1), (0, 0, 1.95), M["steel_dark"])
        b.box((0.04, 0.08, 1.0), (0, -0.46, 1.4), M["steel_dark"])
        b.box((0.04, 0.08, 1.0), (0, 0.46, 1.4), M["steel_dark"])
        b.box((0.012, 0.84, 1.0), (0, 0, 1.4), M["glass_dark"])
        b.build(f"Porta_Intercirculacio_{tag}", C("01e"), (xc, 0, 0), bevel=0.005)
        box_minmax(f"Fuelle_{tag}", xc + e * 0.04 - 0.06, xc + e * 0.04 + 0.06, -1.2, 1.2, -0.1, 2.45, M["rubber"],
                   C("01e"))


def build_underframe():
    for e in (-7.0, 7.0):
        b = Builder()
        b.box((2.6, 2.3, 0.3), (0, 0, 0), M["dark"])
        for ax in (-0.9, 0.9):
            for sy in (-0.72, 0.72):
                b.cyl(0.42, 0.08, (ax, sy, -0.05), M["steel_dark"], rot=(math.pi / 2, 0, 0), seg=28)
            b.cyl(0.08, 1.6, (ax, 0, -0.05), M["steel_dark"], rot=(math.pi / 2, 0, 0), seg=12)
        b.build(f"Bogi_{'Davant' if e > 0 else 'Darrera'}", C("01g"), (e, 0, -0.62), bevel=0.02)
    box_minmax("Equips_Sota_Bastidor", -4.5, 4.5, -1.1, 1.1, -0.6, -0.2, M["dark"], C("01g"), bevel=0.03)
    box_minmax("Via_Balast", -16, 16, -1.75, 3.5, -1.25, -1.1, M["ballast"], C("14"))
    for sy in (-0.72, 0.72):
        box_minmax(f"Carril_{sy:+.2f}", -16, 16, sy - 0.035, sy + 0.035, -1.1, -0.95, M["rail"], C("14"))
    for i in range(-26, 27):
        box_minmax(f"Travessa_{i}", i * 0.6 - 0.12, i * 0.6 + 0.12, -1.3, 1.3, -1.12, -1.07, M["concrete"], C("14"))


# ===================================================================================== 02 portes
def door_leaf_mesh():
    """Fulla de porta corredissa amb finestra, juntes i franja de contrast."""
    w, t = DW / 2, 0.04
    b = Builder()
    b.box((w, t, 1.02), (0, 0, 0.51), M["orange_door"])
    b.box((w, t, 0.16), (0, 0, DH - 0.08), M["orange_door"])
    b.box((0.09, t, 0.82), (-w / 2 + 0.045, 0, 1.43), M["orange_door"])
    b.box((0.09, t, 0.82), (w / 2 - 0.045, 0, 1.43), M["orange_door"])
    b.box((w - 0.18, 0.012, 0.82), (0, 0, 1.43), M["glass"])
    b.box((0.02, t + 0.01, DH), (w / 2 - 0.01, 0, DH / 2), M["rubber"])
    b.box((w - 0.04, t + 0.004, 0.05), (0, 0, 1.0), M["yellow_flat"])
    me_ob = b.build("Fulla_Porta_Malla", C("02"), bevel=0.006)
    return me_ob


def build_doors():
    leaf = door_leaf_mesh()
    leaf.hide_viewport = leaf.hide_render = True
    access = {}
    for s in (1, -1):
        tag = "N" if s > 0 else "S"
        green = s < 0                      # costat de l'andana: portes disponibles (verd)
        for d, c in enumerate(DOORS):
            is_access = (d, s) == ACCESS_DOOR
            led = M["led_access"] if is_access else (M["led_green"] if green else M["led_red"])
            y_leaf = s * (YO - 0.005)
            open_dx = 0.0
            for side in (-1, 1):
                rot = (0, 0, 0) if side < 0 else (0, 0, math.pi)
                ob = dup(leaf, f"Porta{d + 1}_{tag}_Fulla_{'E' if side < 0 else 'D'}",
                         (c + side * (DW / 4 + open_dx), y_leaf, 0), rot, C("02"))
                ob.hide_viewport = ob.hide_render = False
                if is_access:
                    access[side] = ob
            # Marc LED integrat al bastiment (brancals + llinda + llindar)
            yc = s * (HY + WT / 2)
            box_minmax(f"Porta{d + 1}_{tag}_LED_Brancal_E", c - DW / 2, c - DW / 2 + 0.014, yc - WT / 2 + 0.01,
                       yc + WT / 2 - 0.01, 0.03, DH, led, C("02"))
            box_minmax(f"Porta{d + 1}_{tag}_LED_Brancal_D", c + DW / 2 - 0.014, c + DW / 2, yc - WT / 2 + 0.01,
                       yc + WT / 2 - 0.01, 0.03, DH, led, C("02"))
            box_minmax(f"Porta{d + 1}_{tag}_LED_Llinda", c - DW / 2, c + DW / 2, yc - WT / 2 + 0.01,
                       yc + WT / 2 - 0.01, DH - 0.014, DH, led, C("02"))
            box_minmax(f"Porta{d + 1}_{tag}_LED_Llindar", c - DW / 2 + 0.05, c + DW / 2 - 0.05, s * (HY - 0.06),
                       s * (HY - 0.02), 0.0, 0.006, led, C("02"))
            # Embocadura interior de contrast (groc) per a persones amb baixa visió
            yi = s * (HY - 0.008)
            for nm, x0, x1, z0, z1 in (("E", c - DW / 2 - 0.07, c - DW / 2, 0, DH + 0.07),
                                       ("D", c + DW / 2, c + DW / 2 + 0.07, 0, DH + 0.07),
                                       ("Sup", c - DW / 2 - 0.07, c + DW / 2 + 0.07, DH, DH + 0.07)):
                box_minmax(f"Porta{d + 1}_{tag}_Embocadura_{nm}", x0, x1, min(yi, s * HY), max(yi, s * HY), z0, z1,
                           M["yellow_flat"], C("02"), bevel=0.003)
            # Franja podotàctil al terra davant la porta
            y0, y1 = sorted((s * (HY - 0.06), s * (HY - 0.42)))
            box_minmax(f"Porta{d + 1}_{tag}_Franja_Podotactil", c - DW / 2, c + DW / 2, y0, y1, 0.0, 0.004,
                       M["yellow"], C("12"))
            # Polsadors d'obertura (interior i exterior) amb anell lluminós i pictograma de símbols
            for inside in (True, False):
                xb = c + (BTN_DX if inside else 1.45)
                yb = s * (HY - 0.012) if inside else s * (YO + 0.012)
                b = Builder()
                b.box((0.13, 0.024, 0.2), (0, 0, 0), M["dark"])
                b.cyl(0.04, 0.02, (0, -0.014, 0.02), led, rot=(math.pi / 2, 0, 0), seg=24)
                b.cyl(0.032, 0.026, (0, -0.016, 0.02), M["plastic_white"], rot=(math.pi / 2, 0, 0), seg=24)
                face = ("-Y" if s > 0 else "+Y") if inside else ("+Y" if s > 0 else "-Y")
                b.build(f"Porta{d + 1}_{tag}_Polsador_{'Int' if inside else 'Ext'}", C("02"), (xb, yb, 1.0),
                        (0, 0, FACE[face]), bevel=0.004)
                tex = "estat_porta_verd.png" if green else "estat_porta_vermell.png"
                yp = s * (HY - 0.026) if inside else s * (YO + 0.026)
                plane(f"Porta{d + 1}_{tag}_Senyal_Estat_{'Int' if inside else 'Ext'}", 0.13, 0.13,
                      (xb, yp, 1.0 + 0.17), face, image_mat(tex, 1.5), C("02"))
                braille_plate(f"Porta{d + 1}_{tag}_Braille_{'Int' if inside else 'Ext'}", "porta",
                              (xb, yp, 1.0 - 0.13), face, C("12"))
    return access


# ========================================================================= 03 plataforma automàtica
def build_boarding(access_leaves):
    d, s = ACCESS_DOOR
    c = DOORS[d]
    b = Builder()
    b.box((DW - 0.04, 0.34, 0.035), (0, 0, -0.0175), M["steel"])
    b.box((DW - 0.04, 0.04, 0.036), (0, -0.155, -0.0175), M["yellow_flat"])
    for x in (-0.6, 0.6):
        b.box((0.06, 0.34, 0.036), (x, 0, -0.0175), M["yellow_flat"])
    b.box((DW - 0.2, 0.012, 0.006), (0, -0.12, 0.002), M["led_access"])
    plat = b.build("Plataforma_Extensible_Automatica", C("03"), (c, -YO + 0.17 - 0.34, 0.0), bevel=0.004)
    box_minmax("Calaix_Plataforma", c - DW / 2, c + DW / 2, -YO, -YO + 0.4, -0.12, -0.04, M["steel_dark"], C("03"))
    # Animació: tren aturat -> desplega plataforma -> obre portes -> accés -> tanca -> recull
    f = SCENE
    retr_y, dep_y = -YO + 0.17, -YO - 0.12
    for fr, y, z in ((1, retr_y, -0.05), (20, retr_y, -0.05), (24, retr_y, 0.0175), (45, dep_y, 0.0175),
                     (190, dep_y, 0.0175), (211, retr_y, 0.0175), (215, retr_y, -0.05)):
        plat.location.y, plat.location.z = y, z
        plat.keyframe_insert("location", index=1, frame=fr)
        plat.keyframe_insert("location", index=2, frame=fr)
    for side, ob in access_leaves.items():
        closed_x = c + side * DW / 4
        open_x = c + side * (DW / 4 + DW / 2)
        y_in, y_out = s * (YO - 0.005), s * (YO + 0.035)
        for fr, x, y in ((1, closed_x, y_in), (45, closed_x, y_in), (50, closed_x, y_out), (68, open_x, y_out),
                         (165, open_x, y_out), (183, closed_x, y_out), (188, closed_x, y_in)):
            ob.location.x, ob.location.y = x, y
            ob.keyframe_insert("location", index=0, frame=fr)
            ob.keyframe_insert("location", index=1, frame=fr)
    node = M["led_access"].node_tree.nodes["Principled BSDF"].inputs["Emission Color"]
    for fr, col in ((1, (255, 30, 20)), (45, (40, 255, 110)), (168, (255, 30, 20))):
        node.default_value = srgb(col)
        node.keyframe_insert("default_value", frame=fr)
    if M["led_access"].node_tree.animation_data and M["led_access"].node_tree.animation_data.action:
        set_constant(M["led_access"].node_tree.animation_data.action)
    f.frame_start, f.frame_end = 1, 240
    f.render.fps = 24
    return plat


def set_constant(action):
    try:
        curves = action.fcurves
    except AttributeError:
        curves = [fc for layer in action.layers for strip in layer.strips for bag in strip.channelbags
                  for fc in bag.fcurves]
    for fc in curves:
        for kp in fc.keyframe_points:
            kp.interpolation = "CONSTANT"


# ======================================================================== 04 seients convencionals
PIVOT_Z, LINK_L, SWING = 0.55, 0.42, math.radians(34)


def seat_parts():
    """Seient doble REVERSIBLE (respatller basculant): base simètrica + bieles + respatller.

    El respatller passa per sobre del coixí i el seient pot mirar en els dos sentits de la marxa.
    """
    base = Builder()
    for sy in (-0.235, 0.235):
        base.box((0.46, 0.43, 0.09), (0.0, sy, 0.47), M["fabric"])
        base.box((0.48, 0.45, 0.04), (0.0, sy, 0.405), M["plastic"])
    for sy in (-0.47, 0.47):
        base.box((0.34, 0.03, 0.2), (0.0, sy, 0.5), M["plastic"])
        base.cyl(0.035, 0.03, (0.0, sy * 1.04, PIVOT_Z), M["steel_dark"], rot=(math.pi / 2, 0, 0), seg=20)
    base.box((0.36, 0.9, 0.05), (0, 0, 0.36), M["steel_dark"])
    base.cyl(0.04, 0.34, (0, 0, 0.17), M["steel_dark"], seg=16)
    base.box((0.3, 0.22, 0.015), (0, 0, 0.008), M["steel_dark"])
    base_ob = base.build("Seient_Reversible_Base_Malla", C("04"), bevel=0.012, seg=3)
    link = Builder()
    for sy in (-0.5, 0.5):
        link.box((0.035, 0.02, LINK_L + 0.04), (0, sy, LINK_L / 2), M["steel"])
    link_ob = link.build("Seient_Reversible_Bieles_Malla", C("04"), bevel=0.005)
    back = Builder()
    back.box((0.085, 0.9, 0.6), (0, 0, 0), M["fabric"])
    back.box((0.095, 0.92, 0.05), (0, 0, 0.315), M["plastic"])
    back.box((0.095, 0.92, 0.04), (0, 0, -0.31), M["plastic"])
    back.box((0.097, 0.72, 0.08), (0, 0, 0.24), M["orange"])
    back.cyl(0.017, 0.8, (0, 0, 0.42), M["yellow_flat"], rot=(math.pi / 2, 0, 0), seg=16)
    for sy in (-0.38, 0.38):
        back.box((0.03, 0.03, 0.09), (0, sy, 0.38), M["steel"])
    back_ob = back.build("Seient_Reversible_Respatller_Malla", C("04"), bevel=0.01, seg=3)
    for ob in (base_ob, link_ob, back_ob):
        ob.hide_viewport = ob.hide_render = True
    return base_ob, link_ob, back_ob


def set_seat_direction(arm, back, facing_plus, frame=None):
    th = -SWING if facing_plus else SWING
    arm.rotation_euler = (0, th, 0)
    back.rotation_euler = (0, -th + (-0.17 if facing_plus else 0.17), 0)
    if frame is not None:
        arm.keyframe_insert("rotation_euler", index=1, frame=frame)
        back.keyframe_insert("rotation_euler", index=1, frame=frame)


def build_standard_seating():
    base, link, back = seat_parts()
    y = HY - 0.03 - 0.5
    seats = []

    def place(x, facing_plus):
        n = len(seats) + 1
        ob = dup(base, f"Seient_Reversible_{n:02d}", (x, y, 0), coll=C("04"))
        arm = bpy.data.objects.new(f"Seient_Reversible_{n:02d}_Pivot", None)
        arm.empty_display_type = "ARROWS"
        arm.empty_display_size = 0.15
        C("04").objects.link(arm)
        arm.parent = ob
        arm.location = (0, 0, PIVOT_Z)
        lk = dup(link, f"Seient_Reversible_{n:02d}_Bieles", (0, 0, 0), coll=C("04"))
        lk.parent = arm
        bk = dup(back, f"Seient_Reversible_{n:02d}_Respatller", (0, 0, LINK_L), coll=C("04"))
        bk.parent = arm
        for o in (ob, lk, bk):
            o.hide_viewport = o.hide_render = False
        set_seat_direction(arm, bk, facing_plus)
        seats.append((arm, bk))
        return arm, bk

    # Grup 1: 4 files mirant +X. Grup 2: 6 files; les 3 primeres giren cap a -X (respatllers enfrontats al mig)
    x0, x1, rows = -9.95, -7.3, 4
    for i in range(rows):
        place(x0 + (x1 - x0) / rows * (i + 0.5) + 0.06, True)
    x0, x1, rows = -5.6, -1.4, 6
    for i in range(rows):
        place(x0 + (x1 - x0) / rows * (i + 0.5) + 0.06, i >= 3)
    # Grup 3: dos grups de seients enfrontats (també reversibles)
    for bay_c in (1.33, 3.38):
        place(bay_c - 0.72, True)
        place(bay_c + 0.72, False)
    # Animació: un seient gira de sentit (fotogrames 110-140)
    arm, bk = seats[7]
    for fr, plus in ((1, True), (110, True), (140, False), (240, False)):
        set_seat_direction(arm, bk, plus, fr)
    return seats


# =================================================================== 06 seients abatibles (i preferents)
def folding_parts(fabric):
    pan = Builder()
    pan.box((0.42, 0.40, 0.07), (0, 0.22, 0.035), fabric)
    pan.box((0.44, 0.42, 0.03), (0, 0.22, -0.012), M["plastic"])
    pan_ob = pan.build("Abatible_Seient_Malla_" + fabric.name, C("06"), bevel=0.012, seg=3)
    back = Builder()
    back.box((0.42, 0.05, 0.42), (0, 0, 0.0), fabric)
    back.box((0.46, 0.02, 0.46), (0, 0.03, 0.0), M["plastic"])
    back.box((0.04, 0.06, 0.1), (-0.2, -0.0, -0.36), M["steel_dark"])
    back.box((0.04, 0.06, 0.1), (0.2, -0.0, -0.36), M["steel_dark"])
    back_ob = back.build("Abatible_Respatller_Malla_" + fabric.name, C("06"), bevel=0.01, seg=3)
    for ob in (pan_ob, back_ob):
        ob.hide_viewport = ob.hide_render = True
    return pan_ob, back_ob


def folding_row(prefix, x0, x1, n, wall_s, states, coll, fabric):
    pan, back = folding_parts(fabric)
    pitch = (x1 - x0) / n
    yw = wall_s * HY
    rot_z = 0.0 if wall_s < 0 else math.pi
    rail_y0, rail_y1 = sorted((yw, yw - wall_s * 0.05))
    box_minmax(f"{prefix}_Rail_Paret", x0, x1, rail_y0, rail_y1, 0.40, 0.46, M["steel"], coll, bevel=0.006)
    pans = []
    for i in range(n):
        x = x0 + pitch * (i + 0.5)
        ob = dup(back, f"{prefix}_{i + 1}_Respatller", (x, yw - wall_s * 0.035, 0.86), (0, 0, rot_z), coll)
        ob.hide_viewport = ob.hide_render = False
        p = dup(pan, f"{prefix}_{i + 1}_Seient", (x, yw - wall_s * 0.06, 0.47), (0, 0, rot_z), coll)
        p.hide_viewport = p.hide_render = False
        if not states[i]:
            p.rotation_euler = (math.radians(88), 0, rot_z)
        pans.append(p)
    return pans


def build_folding_seats():
    b1 = folding_row("Abatible_Grup1", -5.5, -1.5, 5, -1, [True, True, False, True, False], C("06"),
                     M["fabric_fold"])
    folding_row("Abatible_Grup2", 0.4, 4.6, 5, -1, [False, False, False, True, True], C("06"), M["fabric_fold"])
    # Plegat animat d'un seient (mostra la flexibilitat de l'espai)
    p = b1[1]
    for fr, a in ((1, 0.0), (100, 0.0), (130, 88.0), (230, 88.0)):
        p.rotation_euler.x = math.radians(a)
        p.keyframe_insert("rotation_euler", index=0, frame=fr)
    text("Terra_Espai_Flexible", "ESPAI FLEXIBLE · cotxets, bicicletes i equipatge", 0.085,
         (2.5, -0.88, 0.004), "+Z", M["plastic_white"], C("12"))


# ========================================================================== 05 zona accessible
def build_accessible_area():
    coll = C("05")
    folding_row("Preferent", 6.5, 7.45, 2, 1, [True, False], coll, M["fabric_pref"])
    box_minmax("Zona_Accessible_Panell_Blau", 7.55, HALF_L, HY - 0.01, HY, 0.06, WZ0, M["blue"], coll)
    box_minmax("Zona_Accessible_Panell_Blau_Testera", HALF_L - 0.01, HALF_L, 0.52, HY, 0.06, WZ0, M["blue"], coll)
    plane("Terra_Espai_Cadira_Rodes", 1.45, 0.95, (8.7, HY - 0.55, 0.003), "+Z",
          image_mat("terra_cadira_rodes.png", 0.0, 0.6), coll).rotation_euler = (0, 0, 0)
    box_minmax("Terra_Zona_Accessible", 7.55, HALF_L, 0.35, HY, 0.0, 0.002, M["floor_access"], coll)
    # Respatller acolchat per a usuaris de cadira de rodes (contra la testera)
    box_minmax("Respatller_Cadira_Rodes", HALF_L - 0.08, HALF_L, 0.62, 1.28, 0.62, 1.32, M["fabric_pref"], coll,
               bevel=0.03, seg=3)
    # Barra horitzontal en L (inspirada en Merseyrail, sense copiar-la)
    tube("Barra_Horitzontal_Zona_Accessible", [(7.7, HY - 0.06, 0.45), (7.7, HY - 0.06, 0.88),
                                               (9.75, HY - 0.06, 0.88)], 0.018, M["steel"], C("09c"))
    tube("Barra_Horitzontal_Zona_Accessible_Alta", [(7.8, HY - 0.06, 1.0), (9.3, HY - 0.06, 1.0)], 0.016,
         M["steel"], C("09c"))
    for x in (7.7, 9.3, 9.75, 7.8):
        z = 0.88 if x in (9.75,) else 1.0 if x in (7.8, 9.3) else 0.6
        cyl(f"Suport_Barra_{x}", 0.012, 0.06, (x, HY - 0.03, z), M["steel"], coll, rot=(math.pi / 2, 0, 0), seg=12)
    # Panell d'assistència: intercomunicador SOS + polsador + braille
    b = Builder()
    b.box((0.34, 0.03, 0.3), (0, 0, 0), M["dark"])
    b.cyl(0.035, 0.03, (0.1, -0.015, -0.07), M["btn_red"], rot=(math.pi / 2, 0, 0), seg=24)
    b.cyl(0.03, 0.03, (-0.1, -0.015, -0.07), M["btn_green"], rot=(math.pi / 2, 0, 0), seg=24)
    for i in range(5):
        b.cyl(0.004, 0.032, (-0.13 + i * 0.012, -0.015, 0.06), M["steel_dark"], rot=(math.pi / 2, 0, 0), seg=8)
    b.build("Panell_Assistencia_Zona_Accessible", coll, (8.55, HY - 0.016, 0.98), (0, 0, FACE["-Y"]), bevel=0.006)
    plane("Panell_Assistencia_Pictograma", 0.13, 0.13, (8.48, HY - 0.033, 1.03), "-Y",
          image_mat("senyal_assistencia.png", 0.0), coll)
    braille_plate("Braille_Assistencia", "ajuda", (8.55, HY - 0.033, 0.86), "-Y", C("12"))
    plane("Senyal_Espai_Reservat", 0.36, 0.36, (HALF_L - 0.012, 1.0, 1.55), "-X",
          image_mat("senyal_cadira_rodes.png", 0.0), C("12"))
    braille_plate("Braille_Espai_Reservat", "cadira", (HALF_L - 0.014, 1.0, 1.31), "-X", C("12"))
    plane("Senyal_Seient_Preferent", 0.24, 0.24, (6.98, HY - 0.012, 1.42), "-Y",
          image_mat("senyal_seient_preferent.png", 0.0), C("12"))
    # Polsador SOS també a l'alçada d'un nen / persona asseguda (prop dels seients preferents)
    cyl("Polsador_Assistencia_Baix", 0.03, 0.03, (7.5, HY - 0.015, 0.62), M["btn_red"], coll,
        rot=(math.pi / 2, 0, 0))


# ========================================================================== 07 pantalles
def build_screens():
    coll = C("07")
    for s in (1, -1):
        tag = "N" if s > 0 else "S"
        face = "-Y" if s > 0 else "+Y"
        tex = "pantalla_porta_andana.png" if s < 0 else "pantalla_porta_altre_costat.png"
        for d, c in enumerate(DOORS):
            box_minmax(f"Pantalla_Panoramica_{tag}{d + 1}_Marc", c - 0.72, c + 0.72, min(s * HY, s * (HY - 0.05)),
                       max(s * HY, s * (HY - 0.05)), 2.09, 2.38, M["screen_bezel"], coll, bevel=0.01)
            plane(f"Pantalla_Panoramica_{tag}{d + 1}", 1.38, 0.23, (c, s * (HY - 0.051), 2.235), face,
                  image_mat(tex, 2.2), coll)
    # Pantalla doble penjada del sostre (símbol <|•|> del boceto)
    x, z = -0.7, 2.18
    b = Builder()
    b.box((0.09, 1.04, 0.36), (0, 0, 0), M["screen_bezel"])
    for sy in (-0.34, 0.34):
        b.cyl(0.015, H - z - 0.18, (0, sy, 0.18 + (H - z - 0.18) / 2), M["steel"], seg=12)
        b.cyl(0.04, 0.012, (0, sy, H - z - 0.006), M["steel"], seg=16)
    b.build("Pantalla_Doble_Penjada_Estructura", coll, (x, 0, z), bevel=0.01)
    plane("Pantalla_Doble_Penjada_Cara_A", 0.98, 0.306, (x - 0.046, 0, z), "-X", image_mat("pantalla_penjada_a.png",
                                                                                            2.2), coll)
    plane("Pantalla_Doble_Penjada_Cara_B", 0.98, 0.306, (x + 0.046, 0, z), "+X", image_mat("pantalla_penjada_b.png",
                                                                                            2.2), coll)


def build_touchscreens():
    coll = C("08")
    for s in (1, -1):
        tag = "N" if s > 0 else "S"
        face = "-Y" if s > 0 else "+Y"
        for d, c in enumerate(DOORS):
            x = c + TOUCH_DX
            b = Builder()
            b.box((0.34, 0.045, 0.6), (0, 0, 0), M["screen_bezel"])
            b.box((0.2, 0.06, 0.03), (0, -0.012, -0.33), M["steel"])
            b.cyl(0.012, 0.05, (0.13, -0.025, -0.27), M["dark"], rot=(math.pi / 2, 0, 0), seg=12)
            b.build(f"Pantalla_Tactil_{tag}{d + 1}_Marc", coll, (x, s * (HY - 0.0225), 1.22), (0, 0, FACE[face]),
                    bevel=0.012)
            plane(f"Pantalla_Tactil_{tag}{d + 1}", 0.3, 0.554, (x, s * (HY - 0.046), 1.24), face,
                  image_mat("pantalla_tactil.png", 1.8), coll)
            braille_plate(f"Braille_Tactil_{tag}{d + 1}", "info", (x - 0.08, s * (HY - 0.046), 0.88), face, C("12"))


# ======================================================================== 09 barres
POLES = [(-6.6, -0.15), (0.2, 0.47), (4.45, 0.47), (5.45, 0.05), (-7.3, 0.47), (-1.4, 0.47)]


def build_handrails():
    pole = Builder()
    pole.cyl(0.0175, H, (0, 0, H / 2), M["steel"], seg=20)
    pole.cyl(0.045, 0.02, (0, 0, 0.01), M["steel"], seg=24)
    pole.cyl(0.045, 0.02, (0, 0, H - 0.01), M["steel"], seg=24)
    pole.box((0.06, 0.06, 0.12), (0, 0, 1.15), M["yellow_flat"])
    p0 = pole.build("Barra_Vertical_Malla", C("09a"))
    p0.hide_viewport = p0.hide_render = True
    for i, (x, y) in enumerate(POLES):
        ob = dup(p0, f"Barra_Vertical_{i + 1:02d}", (x, y, 0), coll=C("09a"))
        ob.hide_viewport = ob.hide_render = False
    # Barres longitudinals al sostre amb nanses penjants (sobre les vores del passadís)
    for y in (0.42, -0.98):
        tube(f"Barra_Sostre_{'N' if y > 0 else 'S'}", [(-9.6, y, 1.92), (9.4 if y > 0 else 6.3, y, 1.92)], 0.016,
             M["steel"], C("09b"))
        x = -9.0
        while x < (9.0 if y > 0 else 6.0):
            cyl(f"Suport_Sostre_{y:+.2f}_{x:+.1f}", 0.01, H - 1.92, (x, y, (H + 1.92) / 2), M["steel"], C("09b"),
                seg=10)
            x += 2.0
    nansa = Builder()
    nansa.box((0.03, 0.025, 0.16), (0, 0, -0.08), M["orange"])
    nansa.cyl(0.05, 0.025, (0, 0, -0.2), M["orange"], rot=(math.pi / 2, 0, 0), seg=20)
    n0 = nansa.build("Nansa_Malla", C("09b"), bevel=0.004)
    n0.hide_viewport = n0.hide_render = True
    k = 0
    for c in DOORS:
        for dx in (-0.45, 0.0, 0.45):
            for y in (0.42, -0.98):
                if c + dx > 6.2 and y < 0:
                    continue
                k += 1
                ob = dup(n0, f"Nansa_{k:02d}", (c + dx, y, 1.905), coll=C("09b"))
                ob.hide_viewport = ob.hide_render = False


# ========================================================================= 10 consignes
LOCKER_OCCUPIED = {2, 5, 9, 12, 14, 18}     # coherent amb la pantalla taquilla_pantalla.png (simulat)
LOCKER_ROWS = [0.40, 0.40, 0.40, 0.66]     # alçades de dalt a baix; la fila inferior és per a maletes


def smart_lockers(prefix, x0, x1, y_back, coll, ctrl_after=3, depth=0.6, z_top=1.94):
    """Bloc de taquilles intel·ligents: 5 columnes x 4 files, columna de control amb pantalla i lector NFC.

    Les portes tenen l'origen a la frontissa (esquerra) per poder-les obrir girant en Z.
    Retorna {número: objecte porta} i el lector.
    """
    yf = y_back + depth                          # cara frontal
    ctrl_w = 0.32
    col_w = (x1 - x0 - ctrl_w - 0.04) / 5
    door_mat = M.setdefault("locker_door", image_mat("taquilla_porta_acer.png", 0.0, 0.32))
    frame_mat = M.setdefault("locker_body", image_mat("taquilla_estructura.png", 0.0, 0.5))
    box_minmax(f"{prefix}_Cos", x0, x1, y_back, yf - 0.02, 0.0, z_top + 0.2, frame_mat, coll, bevel=0.015, seg=2)
    box_minmax(f"{prefix}_Socol", x0 + 0.02, x1 - 0.02, yf - 0.05, yf - 0.01, 0.0, 0.07, M["dark"], coll)
    # Capçalera retroil·luminada
    plane(f"{prefix}_Capcalera", x1 - x0 - 0.04, (x1 - x0 - 0.04) * 220 / 2400 * 1.6, (
        (x0 + x1) / 2, yf - 0.019, z_top + 0.1), "+Y", image_mat("taquilla_capcalera.png", 1.4), coll)
    xs = []
    x = x0 + 0.02
    for c in range(5):
        if c == ctrl_after:
            xs.append(("ctrl", x, x + ctrl_w))
            x += ctrl_w + 0.0
        xs.append(("col", x, x + col_w))
        x += col_w
    doors = {}
    led_g = M["led_green"]
    led_r = M["led_red"]
    plate_dark = M["screen_bezel"]
    col_idx = 0
    for kind, cx0, cx1 in xs:
        if kind == "ctrl":
            # Columna de control a l'alçada d'una persona asseguda
            box_minmax(f"{prefix}_Columna_Control", cx0 + 0.01, cx1 - 0.01, yf - 0.06, yf - 0.015, 0.07, z_top,
                       M["dark"], coll, bevel=0.008)
            plane(f"{prefix}_Pantalla", 0.24, 0.36, ((cx0 + cx1) / 2, yf - 0.013, 1.3), "+Y",
                  image_mat("taquilla_pantalla.png", 1.6), coll)
            b = Builder()
            b.cyl(0.07, 0.02, (0, 0, 0), M["plastic_white"], rot=(math.pi / 2, 0, 0), seg=32)
            b.cyl(0.058, 0.024, (0, 0, 0), M.setdefault("nfc_ring", emission_mat("Lector_NFC_Anell_Blau",
                                                                                   (60, 150, 255), 6.0)),
                  rot=(math.pi / 2, 0, 0), seg=32)
            b.cyl(0.05, 0.026, (0, 0, 0), M["plastic_white"], rot=(math.pi / 2, 0, 0), seg=32)
            reader = b.build(f"{prefix}_Lector_NFC", coll, ((cx0 + cx1) / 2, yf - 0.005, 0.98), bevel=0.003)
            braille_plate(f"{prefix}_Braille", "consigna", ((cx0 + cx1) / 2, yf - 0.013, 0.84), "+Y", C("12"))
            continue
        w = cx1 - cx0
        z = z_top
        for r, h in enumerate(LOCKER_ROWS):
            num = r * 5 + (4 - col_idx) + 1   # numerades d'esquerra a dreta vistes des del davant (+Y)
            z0 = z - h
            free = num not in LOCKER_OCCUPIED
            b = Builder()
            dw, dh = w - 0.016, h - 0.016
            b.box((dw, 0.024, dh), (dw / 2, 0.012, 0), door_mat)
            b.box((dw - 0.1, 0.006, 0.012), (dw / 2, 0.026, dh / 2 - 0.03), led_g if free else led_r)
            b.box((0.1, 0.006, 0.05), (dw - 0.09, 0.026, dh / 2 - 0.08), plate_dark)
            b.box((0.012, 0.014, min(0.16, dh * 0.4)), (dw - 0.03, 0.028, 0), M["steel_dark"])   # ranura d'agafada
            door = b.build(f"{prefix}_Porta_{num:02d}", coll, (cx0 + 0.008, yf - 0.012, (z0 + z) / 2), bevel=0.004)
            door_loc = Vector((cx0 + 0.008, yf - 0.012, (z0 + z) / 2))
            tpos = Vector((cx0 + 0.008 + dw - 0.09, yf + 0.016, (z0 + z) / 2 + dh / 2 - 0.095))
            tx = text(f"{prefix}_Numero_{num:02d}", str(num), 0.04, tpos, "+Y", M["led_white"], coll)
            tx.parent = door
            tx.location = tpos - door_loc
            if r == 2:   # fila a l'abast d'una persona en cadira de rodes
                ppos = Vector((cx0 + 0.008 + 0.06, yf + 0.016, (z0 + z) / 2 + dh / 2 - 0.08))
                pic = plane(f"{prefix}_PMR_{num:02d}", 0.06, 0.06, ppos, "+Y",
                            image_mat("senyal_cadira_rodes.png", 0.3), coll)
                pic.parent = door
                pic.location = ppos - door_loc
            doors[num] = door
            z = z0
        col_idx += 1
    return doors, reader


def build_lockers():
    doors, reader = smart_lockers("Consigna", -9.95, -7.45, -HY, C("10"))
    return doors, reader


# ========================================================================= 11 lavabo accessible
def build_restroom():
    lo, up = C("11a"), C("11b")
    x0, x1, y0, y1 = 6.6, HALF_L, -HY, -0.4
    t = 0.06
    zc = 1.15
    door_y0, door_y1 = -1.42, -0.58
    rc = 0.08
    # Parets: inferior (fins a 1,15 m) i superior (amagable a les vistes en tall)
    for nm, a, b_, c_, d_ in (("Front", x0, x1, y1 - t, y1),):
        for part, z0, z1_, col in (("Inf", 0, zc, lo), ("Sup", zc, H, up)):
            box_minmax(f"Lavabo_Paret_{nm}_{part}", a + rc, b_, c_, d_, z0, z1_, M["wc_wall"], col)
    for part, z0, z1_, col in (("Inf", 0, zc, lo), ("Sup", zc, H, up)):
        box_minmax(f"Lavabo_Paret_Lateral_A_{part}", x0, x0 + t, y0, door_y0, z0, z1_, M["wc_wall"], col)
        box_minmax(f"Lavabo_Paret_Lateral_B_{part}", x0, x0 + t, door_y1, y1 - rc, z0, z1_, M["wc_wall"], col)
    box_minmax("Lavabo_Llinda", x0, x0 + t, door_y0, door_y1, 2.0, H, M["wc_wall"], up)
    # Cantonada arrodonida (cilindre de quart) cap al passadís
    for part, z0, z1_, col in (("Inf", 0, zc, lo), ("Sup", zc, H, up)):
        cyl(f"Lavabo_Cantonada_{part}", rc, z1_ - z0, (x0 + rc, y1 - rc, (z0 + z1_) / 2), M["wc_wall"], col,
            seg=32)
    # Porta corredissa (tancada; a les vistes en tall s'amaga per veure l'interior)
    b = Builder()
    b.box((0.04, door_y1 - door_y0, 2.0), (0, 0, 1.0), M["blue"])
    b.box((0.05, 0.03, 0.5), (0, (door_y1 - door_y0) / 2 - 0.08, 1.0), M["steel"])
    b.build("Lavabo_Porta_Corredissa", up, (x0 + 0.02, (door_y0 + door_y1) / 2, 0), bevel=0.006)
    # Senyalització exterior i polsadors
    plane("Senyal_Lavabo_Accessible", 0.3, 0.3, (x0 + 0.55, y1 + 0.002, 1.55), "+Y", image_mat("senyal_lavabo.png",
                                                                                               0.0), up)
    braille_plate("Braille_Lavabo", "wc", (x0 + 0.55, y1 + 0.004, 1.32), "+Y", up)
    b = Builder()
    b.box((0.13, 0.025, 0.2), (0, 0, 0), M["dark"])
    b.cyl(0.04, 0.02, (0, -0.014, 0.0), M["btn_green"], rot=(math.pi / 2, 0, 0), seg=24)
    b.build("Lavabo_Polsador_Obrir", C("12"), (x0 + 0.95, y1 + 0.013, 1.0), (0, 0, FACE["+Y"]), bevel=0.004)
    box_minmax("Lavabo_Llum_Ocupat", x0 + 0.85, x0 + 1.05, y1, y1 + 0.006, 2.05, 2.1, M["btn_green"], up)
    # Interior
    b = Builder()
    b.box((0.38, 0.2, 0.42), (0, 0.06, 0.21), M["ceramic"])
    b.cyl(0.2, 0.1, (0, -0.12, 0.42), M["ceramic"], seg=32)
    b.cyl(0.21, 0.025, (0, -0.12, 0.485), M["plastic_white"], seg=32)
    b.box((0.4, 0.14, 0.5), (0, 0.2, 0.75), M["plastic_white"])
    b.build("Lavabo_Inodor", lo, (9.2, -HY + 0.3, 0), (0, 0, math.pi), bevel=0.01)
    tube("Lavabo_Barra_Abatible", [(8.85, -HY + 0.05, 0.75), (8.85, -HY + 0.75, 0.75)], 0.018, M["steel"], lo)
    tube("Lavabo_Barra_Paret", [(9.55, -HY + 0.05, 0.75), (9.55, -HY + 0.7, 0.75)], 0.018, M["steel"], lo)
    b = Builder()
    b.box((0.55, 0.42, 0.12), (0, 0, 0), M["ceramic"])
    b.cyl(0.015, 0.16, (0, -0.12, 0.12), M["steel"], rot=(0.4, 0, 0), seg=12)
    b.build("Lavabo_Pica", lo, (7.6, -HY + 0.22, 0.8), bevel=0.02, seg=3)
    box_minmax("Lavabo_Mirall_Inclinat", 7.35, 7.85, -HY, -HY + 0.02, 1.05, 1.75, M["mirror"], lo)
    box_minmax("Lavabo_Canvianadons", 8.0, 8.65, -HY, -HY + 0.08, 0.85, 1.35, M["plastic_white"], lo, bevel=0.01)
    tube("Lavabo_Cordo_Emergencia", [(9.85, -0.9, 0.05), (9.85, -0.9, 1.3)], 0.004, M["btn_red"], lo, 0.01)
    box_minmax("Lavabo_Terra_Contrast", x0 + t, x1, y0, y1 - t, 0.0, 0.003, M["floor_access"], lo)


# ======================================================================= 13 passatgers i objectes
def person(name, loc, rot_z=0.0, pose="stand", m=None, coll=None, h=1.72, arm_up=False):
    m = m or M["figure"]
    k = h / 1.72
    b = Builder()
    if pose == "stand":
        for sy in (-0.09, 0.09):
            b.cyl(0.062 * k, 0.86 * k, (0, sy * k, 0.43 * k), m, seg=14, r2=0.075 * k)
            b.box((0.24 * k, 0.09 * k, 0.06 * k), (0.06 * k, sy * k, 0.03 * k), m)
        b.sphere(0.17 * k, (0, 0, 1.18 * k), m, scale=(0.75, 1.15, 1.8))
    else:  # assegut (seient a 0,47 m)
        for sy in (-0.09, 0.09):
            b.cyl(0.075 * k, 0.42, (0.2, sy * k, 0.53), m, rot=(0, math.pi / 2, 0), seg=14)
            b.cyl(0.062 * k, 0.5, (0.42, sy * k, 0.27), m, seg=14)
            b.box((0.24 * k, 0.09 * k, 0.06 * k), (0.48, sy * k, 0.03), m)
        b.sphere(0.17 * k, (0, 0, 0.84 * k), m, scale=(0.75, 1.15, 1.8))
    zc = 1.18 * k if pose == "stand" else 0.84 * k
    b.sphere(0.06 * k, (0, 0, zc + 0.32 * k), m)
    b.sphere(0.105 * k, (0.01, 0, zc + 0.46 * k), m, scale=(1, 0.9, 1.15))
    for sy in (-0.2, 0.2):
        if arm_up and sy > 0:
            b.cyl(0.045 * k, 0.6 * k, (0, sy * k, zc + 0.48 * k), m, seg=12)
        else:
            b.cyl(0.045 * k, 0.62 * k, (0.03, sy * k, zc - 0.02 * k), m, rot=(0, -0.12, 0), seg=12)
    return b.build(name, coll or C("13"), loc, (0, 0, rot_z))


def wheelchair(name, loc, rot_z, coll, rider_mat=None):
    b = Builder()
    for sy in (-0.3, 0.3):
        b.cyl(0.3, 0.03, (-0.08, sy, 0.3), M["rubber"], rot=(math.pi / 2, 0, 0), seg=32)
        b.cyl(0.26, 0.034, (-0.08, sy, 0.3), M["plastic"], rot=(math.pi / 2, 0, 0), seg=32)
        b.cyl(0.06, 0.04, (-0.08, sy * 1.06, 0.3), M["steel_dark"], rot=(math.pi / 2, 0, 0), seg=16)
        b.cyl(0.07, 0.03, (0.3, sy * 0.85, 0.07), M["rubber"], rot=(math.pi / 2, 0, 0), seg=16)
        b.box((0.5, 0.025, 0.025), (0.08, sy * 0.85, 0.47), M["steel_dark"])
        b.box((0.025, 0.025, 0.5), (-0.18, sy * 0.85, 0.72), M["steel_dark"])
        b.box((0.025, 0.025, 0.4), (0.3, sy * 0.85, 0.27), M["steel_dark"])
    b.box((0.44, 0.46, 0.05), (0.06, 0, 0.48), M["dark"])
    b.box((0.04, 0.46, 0.4), (-0.18, 0, 0.75), M["dark"])
    b.box((0.18, 0.4, 0.02), (0.36, 0, 0.1), M["steel_dark"])
    chair = b.build(name, coll, loc, (0, 0, rot_z), bevel=0.004)
    rider = person(name + "_Usuari", (0.02, 0, 0.02), 0, "sit", rider_mat or M["figure_b"], coll)
    rider.parent = chair
    return chair


def suitcase(name, loc, rot_z, coll, h=0.62):
    b = Builder()
    b.box((0.24, 0.42, h), (0, 0, h / 2 + 0.04), M["suitcase"])
    b.box((0.02, 0.2, 0.3), (-0.13, 0, h + 0.17), M["steel_dark"])
    for sy in (-0.16, 0.16):
        b.cyl(0.03, 0.03, (-0.08, sy, 0.03), M["rubber"], rot=(math.pi / 2, 0, 0), seg=12)
    return b.build(name, coll, loc, (0, 0, rot_z), bevel=0.02, seg=3)


def stroller(name, loc, rot_z, coll):
    b = Builder()
    b.box((0.7, 0.42, 0.28), (0, 0, 0.55), M["orange"])
    b.sphere(0.3, (-0.18, 0, 0.78), M["dark"], scale=(1.0, 0.75, 0.7))
    for sx in (-0.3, 0.3):
        for sy in (-0.24, 0.24):
            b.cyl(0.1, 0.03, (sx, sy, 0.1), M["rubber"], rot=(math.pi / 2, 0, 0), seg=16)
    b.box((0.03, 0.4, 0.03), (-0.55, 0, 1.0), M["dark"])
    b.box((0.6, 0.02, 0.02), (-0.27, 0.2, 0.7), M["steel_dark"], rot=(0, 0.7, 0))
    b.box((0.6, 0.02, 0.02), (-0.27, -0.2, 0.7), M["steel_dark"], rot=(0, 0.7, 0))
    return b.build(name, coll, loc, (0, 0, rot_z), bevel=0.01)


def build_people():
    coll = C("13")
    d, s = ACCESS_DOOR
    c = DOORS[d]
    # Usuària de cadira de rodes que puja sense ajuda (animada)
    rig = bpy.data.objects.new("Acces_Autonom_Recorregut", None)
    coll.objects.link(rig)
    ch = wheelchair("Cadira_Rodes_Acces", (0, 0, 0), math.pi / 2, coll)
    ch.parent = rig
    for fr, y in ((1, -3.8), (65, -3.8), (150, -0.35), (240, -0.35)):
        rig.location = (c, y, 0)
        rig.keyframe_insert("location", frame=fr)
    # Usuari de cadira de rodes a l'espai reservat
    wheelchair("Cadira_Rodes_Espai_Reservat", (9.35, 0.98, 0), math.pi, coll, M["figure_c"])
    person("Passatger_Dempeus_Barra", (4.62, 0.2, 0), math.pi * 1.1, "stand", M["figure"], coll, arm_up=True)
    person("Passatger_Assegut_1", (-4.34, 1.205, 0), math.pi, "sit", M["figure_c"], coll)
    person("Passatger_Assegut_2", (2.2, 0.755, 0), math.pi, "sit", M["figure"], coll)
    person("Passatgera_Gran_Preferent", (6.74, 1.32, 0), -math.pi / 2, "sit", M["figure_b"], coll, h=1.62)
    person("Passatger_Abatible", (-5.1, -1.32, 0), math.pi / 2, "sit", M["figure_b"], coll)
    person("Familia_Adult", (1.0, -0.55, 0), -math.pi / 2 + 0.4, "stand", M["figure_c"], coll)
    stroller("Cotxet_Infantil", (1.5, -1.12, 0), 0.0, coll)
    suitcase("Maleta_Consigna", (-7.62, -0.7, 0), 0.3, coll)
    suitcase("Maleta_Andana", (c + 2.9, -3.2, 0), 1.2, coll, 0.5)
    person("Passatger_Andana", (c + 3.25, -3.45, 0), math.pi / 2 + 0.5, "stand", M["figure"], coll)


# ======================================================================== 14 andana
def build_platform():
    coll = C("14")
    d, s = ACCESS_DOOR
    c = DOORS[d]
    x0, x1 = c - 5.5, c + 5.5
    edge = -YO - 0.12
    box_minmax("Andana_Llosa", x0, x1, -5.2, edge, -1.1, -0.02, M["concrete"], coll)
    box_minmax("Andana_Vora_Blanca", x0, x1, edge - 0.35, edge, -0.02, 0.0, M["coping"], coll)
    box_minmax("Andana_Paviment", x0, x1, -5.2, edge - 0.35, -0.02, 0.0, M["concrete"], coll)
    box_minmax("Andana_Linia_Groga", x0, x1, edge - 0.5, edge - 0.4, 0.0, 0.002, M["yellow_flat"], coll)
    box_minmax("Andana_Franja_Podotactil", x0, x1, edge - 0.95, edge - 0.55, 0.0, 0.003, M["tactile_grey"], coll)
    box_minmax("Andana_Marca_Porta", c - DW / 2, c + DW / 2, edge - 1.6, edge - 0.55, 0.0, 0.0035,
               M["floor_access"], coll)
    plane("Andana_Marca_Porta_Pictograma", 0.8, 0.8, (c, edge - 1.1, 0.004), "+Z",
          image_mat("terra_cadira_rodes.png", 0.0, 0.6), coll)
    b = Builder()
    b.cyl(0.05, 2.2, (0, 0, 1.1), M["steel_dark"], seg=16)
    b.box((0.1, 1.5, 0.4), (0, 0, 2.2), M["dark"])
    b.build("Andana_Retol_Estacio", coll, (c + 5.2, -4.6, 0), (0, 0, 0), bevel=0.01)
    text("Andana_Retol_Text", "Barcelona Sants", 0.17, (c + 5.2 - 0.055, -4.6, 2.2), "-X", M["plastic_white"], coll)


# ======================================================================= 15 llums i món
def build_lighting():
    coll = C("15")
    for i, x in enumerate((-7.5, -2.5, 2.5, 7.5)):
        ld = bpy.data.lights.new(f"Llum_Interior_{i + 1}", "AREA")
        ld.shape = "RECTANGLE"
        ld.size, ld.size_y = 4.6, 0.8
        ld.energy = 260
        ld.color = (1.0, 0.96, 0.9)
        ob = bpy.data.objects.new(f"Llum_Interior_{i + 1}", ld)
        ob.location = (x, 0, H - 0.05)
        ob.visible_camera = False
        coll.objects.link(ob)
    sun = bpy.data.lights.new("Sol", "SUN")
    sun.energy = 3.2
    sun.angle = math.radians(3)
    so = bpy.data.objects.new("Sol", sun)
    so.rotation_euler = (math.radians(42), 0, math.radians(-38))
    coll.objects.link(so)
    for i, x in enumerate((-2.5, 3.5)):
        ld = bpy.data.lights.new(f"Llum_Andana_{i + 1}", "AREA")
        ld.size = 2.0
        ld.energy = 300
        ob = bpy.data.objects.new(f"Llum_Andana_{i + 1}", ld)
        ob.location = (DOORS[ACCESS_DOOR[0]] + x - 0.5, -4.2, 3.4)
        ob.visible_camera = False
        coll.objects.link(ob)
    world = bpy.data.worlds.get("Mon_Tothom_a_bord") or bpy.data.worlds.new("Mon_Tothom_a_bord")
    SCENE.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = srgb((190, 205, 222))
    bg.inputs["Strength"].default_value = 0.7


# ======================================================================== 16 càmeres
CAMERAS = {}
HIDE_CUTAWAY = ["01d", "01e", "01f", "11b", "09b"]
HIDE_TOP = ["01c", "01d", "01e", "01f", "11b", "09b"]
ALL_HIDEABLE = sorted(set(HIDE_CUTAWAY + HIDE_TOP))


def camera(name, loc, target, lens=24, ortho=None, hide=()):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cd.clip_end = 200
    if ortho:
        cd.type = "ORTHO"
        cd.ortho_scale = ortho
    ob = bpy.data.objects.new(name, cd)
    ob.location = loc
    direction = Vector(target) - Vector(loc)
    ob.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    C("16").objects.link(ob)
    ob["amagar_col·leccions"] = ",".join(hide)
    CAMERAS[name] = (ob, list(hide))
    return ob


def build_cameras():
    camera("Cam_01_Isometrica", (-17.0, -21.0, 17.5), (0.6, 0.2, 0.3), ortho=20.5, hide=HIDE_CUTAWAY)
    camera("Cam_02_Zenital", (0.0, -1.3, 30.0), (0.0, -1.3, 0.0), ortho=21.6, hide=HIDE_TOP)
    camera("Cam_03_Interior", (-9.6, 0.12, 1.62), (0.0, -0.1, 1.2), lens=17)
    d, s = ACCESS_DOOR
    c = DOORS[d]
    camera("Cam_04_Acces_Autonom", (c - 3.0, -5.6, 1.45), (c - 0.1, -1.7, 0.75), lens=26)
    camera("Cam_05_Zona_Accessible", (5.55, -0.3, 1.62), (9.2, 1.1, 0.72), lens=20)
    camera("Cam_06_Informacio", (-3.4, -1.15, 1.5), (-0.7, 1.25, 1.85), lens=20)
    camera("Cam_07_Abatibles_Consignes", (-2.6, 1.0, 1.7), (-7.4, -1.25, 0.8), lens=19)
    SCENE.camera = CAMERAS["Cam_01_Isometrica"][0]


# ======================================================================= render
def setup_render(preview=False):
    r = SCENE.render
    r.engine = "CYCLES"
    SCENE.cycles.device = "CPU"
    SCENE.cycles.samples = 24 if preview else 96
    SCENE.cycles.use_adaptive_sampling = True
    SCENE.cycles.adaptive_threshold = 0.03 if preview else 0.015
    SCENE.cycles.use_denoising = True
    try:
        SCENE.cycles.denoiser = "OPENIMAGEDENOISE"
    except Exception:
        pass
    SCENE.cycles.max_bounces = 6
    SCENE.cycles.transmission_bounces = 6
    SCENE.cycles.caustics_reflective = False
    SCENE.cycles.caustics_refractive = False
    SCENE.cycles.blur_glossy = 1.0
    r.resolution_x, r.resolution_y = 1920, 1080
    r.resolution_percentage = 50 if preview else 100
    r.image_settings.file_format = "PNG"
    r.film_transparent = False
    try:
        SCENE.view_settings.view_transform = "AgX"
        SCENE.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass


def render_cameras(names=None, preview=False):
    os.makedirs(RENDERS, exist_ok=True)
    setup_render(preview)
    SCENE.frame_set(STILL_FRAME)
    out_names = {"Cam_01_Isometrica": "01_isometric", "Cam_02_Zenital": "02_top_view",
                 "Cam_03_Interior": "03_interior", "Cam_04_Acces_Autonom": "04_access",
                 "Cam_05_Zona_Accessible": "05_accessibility", "Cam_06_Informacio": "06_screens",
                 "Cam_07_Abatibles_Consignes": "07_folding_seats"}
    for name, (cam, hide) in CAMERAS.items():
        if names and not any(n in name for n in names):
            continue
        for k in ALL_HIDEABLE:
            C(k).hide_render = k in hide
        cut = south_wall_mounted() if "01d" in hide else []
        for ob in cut:
            ob.hide_render = True
        SCENE.camera = cam
        SCENE.render.filepath = os.path.join(RENDERS, out_names[name] + ("_preview" if preview else "") + ".png")
        bpy.ops.render.render(write_still=True)
        for ob in cut:
            ob.hide_render = False
        print("Render:", SCENE.render.filepath)
    for k in ALL_HIDEABLE:
        C(k).hide_render = False


def south_wall_mounted():
    """Elements fixats a la paret sud per sobre del tall (s'amaguen amb la paret a la vista en tall)."""
    out = []
    for key in ("02", "05", "06", "07", "08", "12"):
        for ob in C(key).all_objects:
            if ob.hide_render or ob.type not in {"MESH", "FONT", "CURVE"}:
                continue
            pts = [ob.matrix_world @ Vector(v) for v in ob.bound_box]
            ymax = max(p.y for p in pts)
            zmax = max(p.z for p in pts)
            if ymax < -HY + 0.15 and zmax > WZ0 + 0.06:
                out.append(ob)
    return out


# ============================================================================== principal
def main():
    build_floor_ceiling()
    for s in (1, -1):
        build_side_wall(s)
    build_end_walls()
    build_underframe()
    leaves = build_doors()
    build_boarding(leaves)
    build_standard_seating()
    build_folding_seats()
    build_accessible_area()
    build_screens()
    build_touchscreens()
    build_handrails()
    build_lockers()
    build_restroom()
    build_people()
    build_platform()
    build_lighting()
    build_cameras()
    setup_render(PREVIEW)
    SCENE.frame_set(STILL_FRAME)
    # Vista de treball: tall arquitectònic amagant sostre i parts altes al visor
    for k in ALL_HIDEABLE:
        C(k).hide_viewport = False
    n = len(bpy.data.objects)
    print(f"Tothom a bord: {n} objectes generats")
    if DO_SAVE:
        path = os.path.join(BASE, "Tothom_a_bord.blend")
        bpy.ops.wm.save_as_mainfile(filepath=path, relative_remap=True)
        try:
            bpy.ops.file.pack_all()
            bpy.ops.wm.save_mainfile()
        except Exception as e:
            print("Avís: no s'han pogut empaquetar les textures:", e)
        print("Desat:", path)
    if DO_RENDER:
        render_cameras(ONLY or None, PREVIEW)


main()

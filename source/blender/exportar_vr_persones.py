# -*- coding: utf-8 -*-
"""
TOTHOM A BORD — Exporta la versió VR actual (pantalles noves + persones reals) a GLB.

Regenera el cotxe i l'estació amb generar_estacio_vr.py, substitueix les figures blanques
per les persones Quaternius (CC0) de l'animació de la polsera, les deixa fixes en la postura
(sense esquelet) i exporta el GLB per a l'experiència web/VR.

Ús:
  blender -b -P exportar_vr_persones.py -- [sortida.glb]
  (per defecte: vr/public/models/tothom_a_bord.glb)
"""
import math
import os
import re
import sys

import bpy
from mathutils import Matrix, Vector

ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
HERE = os.path.dirname(os.path.abspath(globals().get("__file__", bpy.data.filepath or os.getcwd())))
OUT = ARGS[0] if ARGS and not ARGS[0].startswith("--") else os.path.join(HERE, "vr", "public", "models", "tothom_a_bord.glb")

# 1. cotxe + estació, sense desar ni exportar
_saved = sys.argv
sys.argv = [sys.argv[0], "--", "--no-save"]
V = {"__file__": os.path.join(HERE, "generar_estacio_vr.py"), "__name__": "__main__"}
exec(compile(open(V["__file__"], encoding="utf-8").read(), "generar_estacio_vr.py", "exec"), V)
sys.argv = _saved
SCENE = V["G"]["SCENE"]

# 2. funcions de persones de l'animació (secció 4b), sense executar l'animació
src = open(os.path.join(HERE, "generar_animacio_polsera.py"), encoding="utf-8").read()
a = src.index("# ------------------------------------------------------------------ 4b.")
b = src.index("HERO_MODEL =")
CA = bpy.data.collections.new("18_Persones_VR")
SCENE.collection.children.link(CA)
P = {"bpy": bpy, "math": math, "os": os, "re": re, "Matrix": Matrix, "Vector": Vector,
     "SCENE": SCENE, "CA": CA, "HERE": HERE}
exec(compile(src[a:b], "generar_animacio_polsera.py#4b", "exec"), P)

# 3. persones a l'interior i a l'andana
rig = bpy.data.objects.get("Acces_Autonom_Recorregut")
if rig:
    rig.animation_data_clear()
    rig.location = (-4.7, -3.0, 0.0)
    bpy.context.view_layer.update()
P["replace_passengers"]()

# usuària de cadira de rodes de l'accés autònom (va amb la cadira)
for ob in [o for o in bpy.data.objects if o.type == "MESH" and o.name.endswith("_Usuari")
           and not o.name.startswith("Persona_") and not o.hide_render]:
    M_fig = ob.matrix_world.copy()
    per = P["load_person"]("DonaCasual", ob.name, 1.62, "sit", CA, {"Skin": P["SKIN"]["mitjana"]}, offset=3)
    P["place_person"](per, M_fig)
    if ob.parent:
        h = per["holder"]
        mw = h.matrix_world.copy()
        h.parent = ob.parent
        h.matrix_world = mw
    ob.hide_render = ob.hide_viewport = True

# 3b. assegura que les persones assegudes queden sobre el seient (no a dins)
THIGH_R = 0.075
SEAT_WORDS = ("Seient", "Cadira", "Abatible", "Preferent", "Banc")
SEAT_SKIP = ("Bieles", "Respatller", "Pivot", "Usuari")


def _surface_below(dg, p, own):
    origin = Vector((p.x, p.y, p.z + 0.35))
    for _ in range(10):
        hit, loc, _n, _i, ob, _m = SCENE.ray_cast(dg, origin, Vector((0, 0, -1)), distance=0.7)
        if not hit:
            return None
        nm = ob.original.name if ob.original else ob.name
        if nm in own or not any(w in nm for w in SEAT_WORDS) or any(w in nm for w in SEAT_SKIP):
            origin = loc - Vector((0, 0, 0.002))
            continue
        return loc.z
    return None


def seat_fix():
    SCENE.frame_set(1)
    bpy.context.view_layer.update()
    sitting = {f"Persona_{fig}" for fig, _fn, _h, pose, _t in P["PASSENGERS"] if pose == "sit"}
    for h in [o for o in CA.objects if o.type == "EMPTY" and o.name.startswith("Persona_")]:
        if h.name not in sitting and not h.name.endswith("_Usuari"):
            continue
        dg = bpy.context.evaluated_depsgraph_get()
        kids = list(h.children_recursive)
        arm = next((o for o in kids if o.type == "ARMATURE"), None)
        meshes = [o for o in kids if o.type == "MESH"]
        if arm is None:
            continue
        hips = arm.matrix_world @ arm.pose.bones["Hips"].head
        own = {o.name for o in meshes}
        pts = [hips.copy()]
        for side in ("L", "R"):
            pb = arm.pose.bones.get(f"UpperLeg.{side}")
            if pb:
                a0, a1 = arm.matrix_world @ pb.head, arm.matrix_world @ pb.tail
                pts += [a0.lerp(a1, t / 6) for t in range(7)]
        need = 0.0
        for w in pts:
            under = w.z - THIGH_R
            sz = _surface_below(dg, Vector((w.x, w.y, under)), own)
            if sz is not None and sz > under:
                need = max(need, sz - under + 0.01)
        need = min(need, 0.2)
        if need > 0.005:
            mw = h.matrix_world.copy()
            mw.translation.z += need
            h.matrix_world = mw
            bpy.context.view_layer.update()
        print("Seient:", h.name, "pujada", round(need, 3))


seat_fix()

# 4. congela la postura: malla estàtica, sense esquelet
SCENE.frame_set(1)
bpy.context.view_layer.update()
dg = bpy.context.evaluated_depsgraph_get()
arms = []
for ob in list(CA.all_objects):
    if ob.type == "MESH" and any(m.type == "ARMATURE" for m in ob.modifiers):
        me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg), depsgraph=dg)
        mw = ob.matrix_world.copy()
        ob.modifiers.clear()
        ob.data = me
        ob.parent = ob.parent.parent if ob.parent and ob.parent.type == "ARMATURE" else ob.parent
        ob.matrix_world = mw
        # el mesh avaluat ja és a l'espai local de l'objecte
    if ob.type == "ARMATURE":
        arms.append(ob)
for ob in list(CA.all_objects):
    if ob.type == "MESH" and ob.parent and ob.parent.type == "ARMATURE":
        mw = ob.matrix_world.copy()
        ob.parent = ob.parent.parent
        ob.matrix_world = mw
for arm in arms:
    bpy.data.objects.remove(arm, do_unlink=True)

# 5. exportació
os.makedirs(os.path.dirname(OUT), exist_ok=True)
V["export_glb"](OUT)

# -*- coding: utf-8 -*-
"""
TOTHOM A BORD — Estació de Rodalies + portes d'andana (PSD) per a l'experiència VR
Repte 16 RENFE · 24h d'Innovació 2026 · ITB

Parteix del model existent (generar_vagon.py) sense modificar-lo: el regenera, hi afegeix l'estació
i desa Tothom_a_bord_VR.blend. Opcionalment exporta el GLB optimitzat per a la web (WebXR).

Les portes d'andana (Platform Screen Doors) són un sistema existent en molts metros; aquí només se'n
proposa la integració conceptual a Rodalies. No és una instal·lació homologada.
Totes les dades de les pantalles són simulades.

Ús:
  Blender (consola Python):
      exec(open("/ruta/Tothom_a_bord/generar_estacio_vr.py").read(), {"__file__": "/ruta/.../generar_estacio_vr.py"})
  Sense interfície:
      blender -b -P generar_estacio_vr.py -- [--glb] [--render] [--preview] [--no-save]
"""
import math
import os
import sys

import bpy  # noqa: I001
import bmesh  # noqa: F401
from mathutils import Vector

VR_ARGS = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
HERE = os.path.dirname(os.path.abspath(globals().get("__file__", bpy.data.filepath or os.getcwd())))

# ---------------------------------------------------------------- 1. model base (sense desar-lo)
_saved_argv = sys.argv
sys.argv = [sys.argv[0], "--", "--no-save"]
G = {"__file__": os.path.join(HERE, "generar_vagon.py"), "__name__": "__main__"}
exec(compile(open(os.path.join(HERE, "generar_vagon.py"), encoding="utf-8").read(), "generar_vagon.py", "exec"), G)
sys.argv = _saved_argv

SCENE = G["SCENE"]
M, C, COLL = G["M"], G["C"], G["COLL"]
box_minmax, box, cyl, dup, plane, text = G["box_minmax"], G["box"], G["cyl"], G["dup"], G["plane"], G["text"]
mat, emission_mat, image_mat, antislip_mat, tactile_mat = (G["mat"], G["emission_mat"], G["image_mat"],
                                                           G["antislip_mat"], G["tactile_mat"])
Builder, braille_plate, srgb, set_constant = G["Builder"], G["braille_plate"], G["srgb"], G["set_constant"]
DOORS, DW, DH, HY, YO, H, HALF_L = G["DOORS"], G["DW"], G["DH"], G["HY"], G["YO"], G["H"], G["HALF_L"]
ACCESS_DOOR, FACE, wheelchair, person = G["ACCESS_DOOR"], G["FACE"], G["wheelchair"], G["person"]

DO_GLB = "--glb" in VR_ARGS
DO_RENDER = "--render" in VR_ARGS
PREVIEW = "--preview" in VR_ARGS
DO_SAVE = "--no-save" not in VR_ARGS

# ---------------------------------------------------------------- 2. geometria de l'estació
SX0, SX1 = -15.0, 15.0          # longitud de l'andana modelada (tram corresponent al nostre cotxe)
EDGE = -YO - 0.12               # vora de l'andana (coincideix amb la plataforma desplegada)
PSD_Y = EDGE - 0.30             # línia de portes d'andana (rere la vora, deixant el gap tècnic)
PSD_T = 0.06
PSD_H = 2.35                    # alçada del vidre
PSD_TOP = 2.95                  # capçal superior amb pantalles
PSD_OPEN = 1.70                 # amplada de pas de cada porta PSD (> amplada porta del tren)
BACK_Y = -8.4                   # paret de fons de l'andana
NORTH_Y = 4.6                   # mur de l'altre costat de la via
CEIL = 5.2

# Col·leccions noves
VR_COLLS = {
    "17_Station": ["17a_Station_Platform", "17b_Platform_Screen_Doors", "17c_Station_Structure",
                   "17d_Station_Signage", "17e_Station_Furniture", "17f_Station_Lighting"],
}
for name, subs in VR_COLLS.items():
    c = bpy.data.collections.new(name)
    SCENE.collection.children.link(c)
    COLL[name] = c
    for sname in subs:
        sc = bpy.data.collections.new(sname)
        c.children.link(sc)
        COLL[sname] = sc

MS = {
    "platform": antislip_mat("Estacio_Paviment_Antilliscant", (176, 174, 168), 140.0, 0.3, 0.8),
    "platform_dark": antislip_mat("Estacio_Paviment_Fosc", (120, 120, 118), 140.0, 0.3, 0.8),
    "tactile_guide": tactile_mat("Estacio_Franja_Guia_Podotactil", (250, 200, 20)),
    "wall": mat("Estacio_Paret_Panells", (232, 230, 224), 0.5),
    "wall_dark": mat("Estacio_Paret_Fosca", (52, 56, 62), 0.6),
    "ceiling": mat("Estacio_Sostre", (70, 74, 80), 0.7),
    "column": mat("Estacio_Columna", (238, 238, 236), 0.4),
    "psd_frame": mat("PSD_Estructura_Alumini", (150, 154, 160), 0.3, 1.0),
    "psd_glass": mat("PSD_Vidre_Seguretat", (232, 240, 244), 0.02, 0.0,
                     **{"Transmission Weight": 1.0, "IOR": 1.5}),
    "psd_header": mat("PSD_Capcal", (40, 43, 48), 0.35, 0.4),
    "psd_led": emission_mat("PSD_LED_Verd", (40, 255, 110), 8.0),
    "psd_led_access": emission_mat("PSD_LED_Porta2_Animat", (40, 255, 110), 8.0),
    "bench_wood": mat("Banc_Fusta", (176, 120, 72), 0.55),
    "bench_steel": mat("Banc_Acer", (90, 94, 100), 0.35, 1.0),
    "light_strip": emission_mat("Estacio_Llum_Lineal", (255, 248, 236), 6.0),
    "orange": M["orange"],
    "tunnel": mat("Tunel_Fosc", (16, 17, 19), 0.9),
    "elevator": mat("Ascensor_Acer", (176, 180, 186), 0.3, 1.0),
}


def S(key):
    return COLL[key]


def build_station_platform():
    coll = S("17a_Station_Platform")
    # Lloses i paviment antilliscant
    box_minmax("Estacio_Andana_Llosa", SX0, SX1, BACK_Y, EDGE, -1.1, -0.02, M["concrete"], coll)
    box_minmax("Estacio_Andana_Paviment", SX0, SX1, BACK_Y, PSD_Y - PSD_T / 2, -0.02, 0.0, MS["platform"], coll)
    box_minmax("Estacio_Andana_Vora_Tecnica", SX0, SX1, PSD_Y - PSD_T / 2, EDGE, -0.02, 0.0, MS["platform_dark"],
               coll)
    # Franja podotàctil d'encaminament longitudinal + ramal fins a la porta accessible
    gy = -5.0
    box_minmax("Estacio_Guia_Podotactil_Longitudinal", SX0 + 1.0, SX1 - 1.0, gy - 0.2, gy + 0.2, 0.0, 0.004,
               MS["tactile_guide"], coll)
    c = DOORS[ACCESS_DOOR[0]]
    box_minmax("Estacio_Guia_Podotactil_Ramal_Porta2", c - 0.2, c + 0.2, gy + 0.2, PSD_Y - 2.3, 0.0, 0.004,
               MS["tactile_guide"], coll)
    # Davant de cada porta PSD: franja d'avís + marques d'entrada/sortida
    for d, x in enumerate(DOORS):
        box_minmax(f"Estacio_Avis_Podotactil_Porta{d + 1}", x - PSD_OPEN / 2, x + PSD_OPEN / 2, PSD_Y - 0.7,
                   PSD_Y - PSD_T / 2 - 0.05, 0.0, 0.0045, M["yellow"], coll)
        if (d, -1) == ACCESS_DOOR:
            box_minmax("Estacio_Zona_Embarcament_Accessible", x - 0.75, x + 0.75, PSD_Y - 2.3, PSD_Y - 0.75, 0.0,
                       0.0035, M["floor_access"], coll)
            plane("Estacio_Pictograma_Terra_Accessible", 0.9, 0.9, (x, PSD_Y - 1.5, 0.004), "+Z",
                  image_mat("terra_cadira_rodes.png", 0.0, 0.6), coll)
        else:
            # Fletxes pintades: entrar pel centre, sortir pels costats (esquema comú en andanes amb PSD)
            for sx in (-0.55, 0.55):
                box_minmax(f"Estacio_Marca_Sortida_P{d + 1}_{'E' if sx < 0 else 'D'}", x + sx - 0.12, x + sx + 0.12,
                           PSD_Y - 1.9, PSD_Y - 0.8, 0.0, 0.003, M["btn_green"], coll)
            box_minmax(f"Estacio_Marca_Espera_P{d + 1}", x - 0.08, x + 0.08, PSD_Y - 1.9, PSD_Y - 0.8, 0.0,
                       0.003, M["yellow_flat"], coll)
    # Fossat de via (sota el tren) i mur de l'altre costat
    box_minmax("Estacio_Fossat_Terra", SX0, SX1, EDGE, NORTH_Y, -1.35, -1.25, MS["platform_dark"], coll)
    box_minmax("Estacio_Mur_Andana_Vora", SX0, SX1, EDGE - 0.02, EDGE, -1.25, -0.02, M["concrete"], coll)


def psd_leaf_mesh():
    """Fulla corredissa de vidre de la porta d'andana (marc d'alumini + vidre + franja)."""
    w = PSD_OPEN / 2 + 0.04
    b = Builder()
    b.box((w, 0.035, 0.07), (0, 0, 0.035 + 0.02), MS["psd_frame"])
    b.box((w, 0.035, 0.06), (0, 0, PSD_H - 0.03), MS["psd_frame"])
    b.box((0.05, 0.035, PSD_H - 0.02), (-w / 2 + 0.025, 0, PSD_H / 2 + 0.01), MS["psd_frame"])
    b.box((0.05, 0.035, PSD_H - 0.02), (w / 2 - 0.025, 0, PSD_H / 2 + 0.01), MS["psd_frame"])
    b.box((w - 0.1, 0.012, PSD_H - 0.14), (0, 0, PSD_H / 2 + 0.02), MS["psd_glass"])
    b.box((w - 0.1, 0.016, 0.05), (0, 0, 1.0), M["orange"])
    ob = b.build("PSD_Fulla_Malla", S("17b_Platform_Screen_Doors"), bevel=0.004)
    ob.hide_viewport = ob.hide_render = True
    return ob, w


def build_psd():
    coll = S("17b_Platform_Screen_Doors")
    leaf, lw = psd_leaf_mesh()
    pattern = image_mat("psd_patro_vidre.png", 0.0, 0.3, alpha=True)
    sticker = image_mat("psd_avis_seguretat.png", 0.6)
    yv = PSD_Y
    holes = [(x - PSD_OPEN / 2, x + PSD_OPEN / 2) for x in DOORS]
    solids = G["intervals_without"](SX0, SX1, holes)
    # Panells fixos de vidre amb muntants cada ~1.9 m
    k = 0
    for a, b in solids:
        n = max(1, math.ceil((b - a) / 1.9))
        pw = (b - a) / n
        for j in range(n):
            x0, x1 = a + j * pw, a + (j + 1) * pw
            cx = (x0 + x1) / 2
            box(f"PSD_Panell_Fix_{k:02d}_Vidre", (pw - 0.08, 0.014, PSD_H - 0.14), (cx, yv, PSD_H / 2 + 0.03),
                MS["psd_glass"], coll)
            plane(f"PSD_Panell_Fix_{k:02d}_Patro", pw - 0.08, PSD_H - 0.14, (cx, yv - 0.009, PSD_H / 2 + 0.03),
                  "-Y", pattern, coll)
            box_minmax(f"PSD_Panell_Fix_{k:02d}_Socol", x0, x1, yv - PSD_T / 2, yv + PSD_T / 2, 0.0, 0.1,
                       MS["psd_frame"], coll)
            box_minmax(f"PSD_Muntant_{k:02d}", x0, x0 + 0.08, yv - PSD_T / 2, yv + PSD_T / 2, 0.0, PSD_H + 0.05,
                       MS["psd_frame"], coll, bevel=0.006)
            k += 1
        box_minmax(f"PSD_Muntant_Final_{k:02d}", b - 0.08, b, yv - PSD_T / 2, yv + PSD_T / 2, 0.0, PSD_H + 0.05,
                   MS["psd_frame"], coll, bevel=0.006)
    # Capçal superior continu (amb pantalles sobre cada porta)
    box_minmax("PSD_Capcal_Superior", SX0, SX1, yv - 0.16, yv + 0.12, PSD_H + 0.05, PSD_TOP, MS["psd_header"], coll,
               bevel=0.01)
    box_minmax("PSD_Capcal_Franja_Taronja", SX0, SX1, yv - 0.162, yv - 0.16, PSD_H + 0.07, PSD_H + 0.13,
               M["orange"], coll)
    box_minmax("PSD_Capcal_Penjants", SX0, SX1, yv - 0.05, yv + 0.05, PSD_TOP, CEIL, MS["wall_dark"], coll)
    leaves = {}
    for d, x in enumerate(DOORS):
        n = d + 1
        is_access = (d, -1) == ACCESS_DOOR
        led = MS["psd_led_access"] if is_access else MS["psd_led"]
        # Fulles corredisses (tancades en el fotograma 1)
        for side in (-1, 1):
            ob = dup(leaf, f"PSD_Porta{n}_Fulla_{'E' if side < 0 else 'D'}",
                     (x + side * (lw / 2 - 0.02), yv + 0.03, 0.0), coll=coll)
            ob.hide_viewport = ob.hide_render = False
            if is_access:
                leaves[side] = ob
        # Muntants laterals amb LED integrat (com a la imatge de referència)
        for side in (-1, 1):
            xp = x + side * (PSD_OPEN / 2 + 0.05)
            box_minmax(f"PSD_Porta{n}_Brancal_{'E' if side < 0 else 'D'}", xp - 0.05, xp + 0.05, yv - 0.06,
                       yv + 0.06, 0.0, PSD_H + 0.05, MS["psd_frame"], coll, bevel=0.008)
            box_minmax(f"PSD_Porta{n}_LED_Baix_{'E' if side < 0 else 'D'}", xp - 0.03, xp + 0.03, yv - 0.066,
                       yv - 0.06, 0.12, 0.62, led, coll)
            box_minmax(f"PSD_Porta{n}_LED_Alt_{'E' if side < 0 else 'D'}", xp - 0.03, xp + 0.03, yv - 0.066,
                       yv - 0.06, 1.75, 2.25, led, coll)
        box_minmax(f"PSD_Porta{n}_LED_Llinda", x - PSD_OPEN / 2, x + PSD_OPEN / 2, yv - 0.166, yv - 0.162,
                   PSD_H + 0.17, PSD_H + 0.2, led, coll)
        # Pantalla informativa superior (ocupació de la zona del cotxe + destinació)
        plane(f"PSD_Porta{n}_Pantalla", 1.56, 0.234, (x, yv - 0.167, PSD_H + 0.43), "-Y",
              image_mat(f"psd_capcalera_porta{n}.png", 2.0), coll)
        # Avís de seguretat i polsador d'assistència al brancal
        plane(f"PSD_Porta{n}_Avis_Seguretat", 0.42, 0.14, (x - PSD_OPEN / 2 - 0.42, yv - 0.012, 2.05), "-Y",
              sticker, coll)
        bb = Builder()
        bb.box((0.12, 0.03, 0.2), (0, 0, 0), M["dark"])
        bb.cyl(0.035, 0.02, (0, -0.02, 0.03), M["btn_green"], rot=(math.pi / 2, 0, 0), seg=20)
        bb.build(f"PSD_Porta{n}_Polsador_Assistencia", coll, (x + PSD_OPEN / 2 + 0.05, yv - 0.075, 1.0),
                 (0, 0, 0), bevel=0.004)
        braille_plate(f"PSD_Porta{n}_Braille", "porta", (x + PSD_OPEN / 2 + 0.05, yv - 0.092, 0.86), "-Y",
                      S("17d_Station_Signage"))
        if is_access:
            plane("PSD_Porta2_Senyal_Accessible", 0.3, 0.3, (x - PSD_OPEN / 2 - 0.42, yv - 0.012, 1.6), "-Y",
                  image_mat("senyal_cadira_rodes.png", 0.0), coll)
    return leaves


def animate_psd(leaves):
    """PSD sincronitzades amb el tren (generar_vagon: plataforma 20-45, portes del tren 45-68, tancament 165-188)."""
    d, s = ACCESS_DOOR
    x = DOORS[d]
    lw = PSD_OPEN / 2 + 0.04
    for side, ob in leaves.items():
        closed = x + side * (lw / 2 - 0.02)
        opened = x + side * (lw / 2 - 0.02 + PSD_OPEN / 2 + 0.02)
        y_closed, y_slide = PSD_Y + 0.03, PSD_Y + 0.075        # surt del pla per lliscar darrere el panell fix
        for fr, xx, yy in ((1, closed, y_closed), (38, closed, y_closed), (41, closed, y_slide),
                           (60, opened, y_slide), (170, opened, y_slide), (189, closed, y_slide),
                           (192, closed, y_closed)):
            ob.location.x, ob.location.y = xx, yy
            ob.keyframe_insert("location", index=0, frame=fr)
            ob.keyframe_insert("location", index=1, frame=fr)
    node = MS["psd_led_access"].node_tree.nodes["Principled BSDF"].inputs["Emission Color"]
    for fr, col in ((1, (255, 170, 20)), (38, (40, 255, 110)), (170, (255, 30, 20)), (195, (255, 170, 20))):
        node.default_value = srgb(col)
        node.keyframe_insert("default_value", frame=fr)
    ad = MS["psd_led_access"].node_tree.animation_data
    if ad and ad.action:
        set_constant(ad.action)


def build_station_structure():
    coll = S("17c_Station_Structure")
    # Paret de fons amb sòcol fosc i franja taronja
    box_minmax("Estacio_Paret_Fons", SX0, SX1, BACK_Y - 0.2, BACK_Y, 0.0, CEIL, MS["wall"], coll)
    box_minmax("Estacio_Paret_Fons_Socol", SX0, SX1, BACK_Y, BACK_Y + 0.02, 0.0, 0.35, MS["wall_dark"], coll)
    box_minmax("Estacio_Paret_Fons_Franja", SX0, SX1, BACK_Y, BACK_Y + 0.025, 2.9, 3.05, MS["orange"], coll)
    # Testeres de l'andana (amb boca de túnel sobre la via)
    for e in (-1, 1):
        xe = SX1 if e > 0 else SX0
        tag = "Dreta" if e > 0 else "Esquerra"
        box_minmax(f"Estacio_Testera_Andana_{tag}", xe - 0.1 if e > 0 else xe, xe + 0.1 if e < 0 else xe,
                   BACK_Y, PSD_Y + 0.06, 0.0, CEIL, MS["wall"], coll)
        box_minmax(f"Estacio_Boca_Tunel_{tag}", xe - 0.1 if e > 0 else xe, xe + 0.1 if e < 0 else xe,
                   PSD_Y + 0.06, NORTH_Y, -1.35, CEIL, MS["tunnel"], coll)
    # Mur de l'altre costat de la via
    box_minmax("Estacio_Mur_Nord", SX0, SX1, NORTH_Y, NORTH_Y + 0.2, -1.35, CEIL, MS["wall"], coll)
    box_minmax("Estacio_Mur_Nord_Franja", SX0, SX1, NORTH_Y - 0.02, NORTH_Y, 2.9, 3.05, MS["orange"], coll)
    # Sostre i llums lineals
    box_minmax("Estacio_Sostre", SX0, SX1, BACK_Y - 0.2, NORTH_Y + 0.2, CEIL, CEIL + 0.2, MS["ceiling"], coll)
    for i, y in enumerate((-3.2, -5.4, -7.4, 0.0, 3.0)):
        box_minmax(f"Estacio_Llum_Lineal_{i + 1}", SX0 + 0.6, SX1 - 0.6, y - 0.08, y + 0.08, CEIL - 0.05, CEIL,
                   MS["light_strip"], S("17f_Station_Lighting"))
    # Columnes (fora dels recorreguts davant les portes)
    for i, x in enumerate((-11.0, -3.6, 2.4, 9.2)):
        cyl(f"Estacio_Columna_{i + 1}", 0.26, CEIL, (x, -6.0, CEIL / 2), MS["column"], coll, seg=32)
        cyl(f"Estacio_Columna_{i + 1}_Base", 0.3, 0.12, (x, -6.0, 0.06), MS["wall_dark"], coll, seg=32)
    # Ascensor al fons de l'andana
    xa = -12.6
    box_minmax("Ascensor_Cabina_Marc", xa - 0.9, xa + 0.9, BACK_Y, BACK_Y + 0.25, 0.0, 2.6, MS["wall_dark"], coll,
               bevel=0.01)
    for side in (-1, 1):
        box_minmax(f"Ascensor_Porta_{'E' if side < 0 else 'D'}", xa + (0 if side > 0 else -0.6),
                   xa + (0.6 if side > 0 else 0), BACK_Y + 0.25, BACK_Y + 0.28, 0.05, 2.2, MS["elevator"], coll)
    plane("Ascensor_Pictograma", 0.4, 0.4, (xa, BACK_Y + 0.26, 2.42), "+Y",
          image_mat("senyal_cadira_rodes.png", 0.0), S("17d_Station_Signage"))
    cyl("Ascensor_Polsador", 0.035, 0.03, (xa + 0.75, BACK_Y + 0.27, 1.0), M["btn_green"], coll,
        rot=(math.pi / 2, 0, 0))
    braille_plate("Ascensor_Braille", "ascensor", (xa + 0.75, BACK_Y + 0.27, 0.86), "+Y",
                  S("17d_Station_Signage"))


def build_station_signage():
    coll = S("17d_Station_Signage")
    # Rètols amb el nom de l'estació a la paret de fons i al mur nord
    for i, x in enumerate((-6.5, 6.5)):
        box_minmax(f"Retol_Estacio_Fons_{i + 1}_Marc", x - 2.05, x + 2.05, BACK_Y, BACK_Y + 0.06, 3.25, 4.05,
                   MS["wall_dark"], coll)
        plane(f"Retol_Estacio_Fons_{i + 1}", 3.96, 0.693, (x, BACK_Y + 0.061, 3.65), "+Y",
              image_mat("estacio_retol_nom.png", 0.8), coll)
    for i, x in enumerate((-8.0, 8.0)):
        plane(f"Retol_Estacio_Nord_{i + 1}", 3.96, 0.693, (x, NORTH_Y - 0.03, 3.6), "-Y",
              image_mat("estacio_retol_nom.png", 0.8), coll).rotation_euler = (math.pi / 2, 0, math.pi)
    # Cartells de campanya «Tothom a bord»
    for i, x in enumerate((-9.0, -1.0, 4.0, 11.5)):
        box_minmax(f"Cartell_{i + 1}_Marc", x - 0.6, x + 0.6, BACK_Y, BACK_Y + 0.05, 0.75, 2.55, MS["psd_frame"],
                   coll)
        plane(f"Cartell_{i + 1}", 1.1, 1.65, (x, BACK_Y + 0.051, 1.65), "+Y", image_mat("estacio_cartell.png", 0.5),
              coll)
    # Pantalles penjades de propers trens (doble cara: horaris / ocupació)
    for i, x in enumerate((-7.2, 7.8)):
        b = Builder()
        b.box((2.0, 0.12, 1.16), (0, 0, 0), M["screen_bezel"])
        for sx in (-0.7, 0.7):
            b.cyl(0.02, CEIL - 3.2 - 0.58, (sx, 0, 0.58 + (CEIL - 3.2 - 0.58) / 2), M["steel"], seg=12)
        b.build(f"Pantalla_Propers_Trens_{i + 1}_Estructura", coll, (x, -4.6, 3.2), bevel=0.012)
        plane(f"Pantalla_Propers_Trens_{i + 1}", 1.9, 1.07, (x, -4.6 - 0.061, 3.2), "-Y",
              image_mat("estacio_propers_trens.png", 1.8), coll)
        plane(f"Pantalla_Ocupacio_Posterior_{i + 1}", 1.9, 0.53, (x, -4.6 + 0.061, 3.2), "+Y",
              image_mat("estacio_ocupacio_zones.png", 1.8), coll)
    # Gran indicador d'ocupació per zones, sobre les PSD (davant la porta 2)
    c = DOORS[ACCESS_DOOR[0]]
    b = Builder()
    b.box((3.7, 0.1, 1.06), (0, 0, 0), M["screen_bezel"])
    b.build("Indicador_Ocupacio_Zones_Marc", coll, (c + 2.6, PSD_Y - 0.25, 3.75), bevel=0.012)
    for sx in (-1.4, 1.4):
        cyl(f"Indicador_Ocupacio_Penjant_{sx:+.1f}", 0.018, CEIL - 4.28, (c + 2.6 + sx, PSD_Y - 0.25,
                                                                           4.28 + (CEIL - 4.28) / 2), M["steel"], coll)
    plane("Indicador_Ocupacio_Zones", 3.6, 1.008, (c + 2.6, PSD_Y - 0.301, 3.75), "-Y",
          image_mat("estacio_ocupacio_zones.png", 2.0), coll)
    # Sortida i número de via
    b = Builder()
    b.box((3.3, 0.1, 0.78), (0, 0, 0), M["screen_bezel"])
    b.build("Senyal_Sortida_Marc", coll, (-11.6, -6.9, 3.6), bevel=0.01)
    for sy in (-1, 1):
        plane(f"Senyal_Sortida_{'A' if sy < 0 else 'B'}", 3.2, 0.72, (-11.6, -6.9 + sy * 0.051, 3.6),
              "-Y" if sy < 0 else "+Y", image_mat("estacio_sortida.png", 1.2), coll)
    for i, x in enumerate((-11.0, 9.2)):
        for sy in (-1, 1):
            plane(f"Senyal_Via3_Columna{i + 1}_{'A' if sy < 0 else 'B'}", 0.6, 0.6, (x, -6.0 + sy * 0.27, 2.0),
                  "-Y" if sy < 0 else "+Y", image_mat("estacio_via3.png", 0.5), coll)


def bench(name, loc, coll):
    b = Builder()
    for i in range(5):
        b.box((1.9, 0.08, 0.03), (0, -0.18 + i * 0.09, 0.46), MS["bench_wood"])
    for i in range(3):
        b.box((1.9, 0.03, 0.08), (0, 0.2, 0.62 + i * 0.12), MS["bench_wood"])
    for sx in (-0.85, 0.0, 0.85):
        b.box((0.05, 0.42, 0.05), (sx, 0, 0.43), MS["bench_steel"])
        b.box((0.05, 0.05, 0.45), (sx, 0.12, 0.22), MS["bench_steel"])
        b.box((0.05, 0.05, 0.34), (sx, 0.21, 0.72), MS["bench_steel"])
    # Reposabraços (ajuden a seure i aixecar-se: persones grans)
    for sx in (-0.97, 0.97):
        b.box((0.05, 0.4, 0.04), (sx, 0, 0.68), MS["bench_steel"])
        b.box((0.05, 0.04, 0.24), (sx, -0.18, 0.57), MS["bench_steel"])
    # el respatller (+Y local) ha de quedar contra la paret del fons (-Y): girem 180°
    return b.build(name, coll, loc, (0, 0, math.pi), bevel=0.006)


def build_station_furniture():
    coll = S("17e_Station_Furniture")
    for i, x in enumerate((-4.7, -1.2, 5.2, 11.8)):
        bench(f"Banc_Andana_{i + 1}", (x, BACK_Y + 0.5, 0), coll)
    # Taquilles intel·ligents de l'estació (mateix sistema que a bord)
    G["smart_lockers"]("Estacio_Consigna", 7.0, 10.6, BACK_Y, coll)
    # Paperera i punt d'informació/assistència de l'andana (tòtem)
    for i, x in enumerate((-6.0, 10.6)):
        cyl(f"Paperera_{i + 1}", 0.2, 0.8, (x, BACK_Y + 0.35, 0.4), MS["bench_steel"], coll, seg=24)
    b = Builder()
    b.box((0.5, 0.3, 1.6), (0, 0, 0.8), M["screen_bezel"])
    b.box((0.52, 0.32, 0.08), (0, 0, 1.64), M["orange"])
    b.cyl(0.04, 0.03, (0.12, -0.16, 1.0), M["btn_red"], rot=(math.pi / 2, 0, 0), seg=24)
    b.build("Totem_Assistencia_Andana", coll, (0.6, -6.6, 0), bevel=0.01)
    plane("Totem_Assistencia_Pantalla", 0.4, 0.74, (0.6, -6.6 - 0.152, 1.18), "-Y",
          image_mat("pantalla_tactil.png", 1.6), coll)


def build_station_lights():
    coll = S("17f_Station_Lighting")
    for i, x in enumerate(range(-12, 13, 6)):
        for j, y in enumerate((-3.4, -6.6)):
            ld = bpy.data.lights.new(f"Llum_Estacio_{i}_{j}", "AREA")
            ld.shape = "RECTANGLE"
            ld.size, ld.size_y = 5.0, 0.6
            ld.energy = 520
            ld.color = (1.0, 0.97, 0.92)
            ob = bpy.data.objects.new(f"Llum_Estacio_{i}_{j}", ld)
            ob.location = (x, y, CEIL - 0.1)
            ob.visible_camera = False
            coll.objects.link(ob)
    # sota el sostre, sobre la via (il·lumina l'exterior del tren)
    for i, x in enumerate((-7.0, 0.0, 7.0)):
        ld = bpy.data.lights.new(f"Llum_Via_{i}", "AREA")
        ld.size = 3.0
        ld.energy = 300
        ob = bpy.data.objects.new(f"Llum_Via_{i}", ld)
        ob.location = (x, 3.4, CEIL - 0.1)
        coll.objects.link(ob)


def tune_for_station():
    """Elimina l'andana provisional del model base i adapta llums i món a una estació coberta."""
    for ob in list(C("14").objects):
        if ob.name.startswith("Andana_"):
            bpy.data.objects.remove(ob, do_unlink=True)
    for nm in ("Sol",):
        ob = bpy.data.objects.get(nm)
        if ob:
            ob.data.energy = 0.0
    world = SCENE.world
    bg = world.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = srgb((40, 44, 50))
    bg.inputs["Strength"].default_value = 0.4
    # Passatger de l'andana: el situem rere les PSD
    p = bpy.data.objects.get("Passatger_Andana")
    if p:
        p.location = (DOORS[ACCESS_DOOR[0]] + 3.3, -3.6, 0)
    # VR: totes les parts (sostre, parets) visibles
    for k in G["ALL_HIDEABLE"]:
        C(k).hide_viewport = False
        C(k).hide_render = False


def vr_markers():
    """Empties de referència per a la web: punt d'inici i punts d'interès."""
    coll = S("17_Station")
    c = DOORS[ACCESS_DOOR[0]]
    pts = {
        "VR_Inici": (c - 1.6, -5.6, 0.0),
    }
    for nm, loc in pts.items():
        e = bpy.data.objects.new(nm, None)
        e.empty_display_type = "SINGLE_ARROW"
        e.location = loc
        coll.objects.link(e)


# ---------------------------------------------------------------- 3. càmera nova
def build_platform_camera():
    c = DOORS[ACCESS_DOOR[0]]
    cam = G["camera"]("Cam_08_Tren_des_de_Andana", (c - 4.3, -4.9, 1.62), (c + 1.0, -1.5, 1.3), lens=18)
    return cam


def render_platform(preview=False):
    G["setup_render"](preview)
    SCENE.frame_set(100)   # portes obertes i plataforma desplegada
    SCENE.camera = bpy.data.objects["Cam_08_Tren_des_de_Andana"]
    SCENE.render.filepath = os.path.join(G["RENDERS"], "08_tren_des_de_andana" + ("_preview" if preview else "")
                                         + ".png")
    bpy.ops.render.render(write_still=True)
    print("Render:", SCENE.render.filepath)


# ---------------------------------------------------------------- 4. exportació GLB optimitzada
def export_glb(path):
    """Prepara una còpia lleugera per a temps real i exporta GLB. NO desa aquests canvis al .blend."""
    SCENE.frame_set(1)  # estat inicial: portes tancades, plataforma recollida
    # Metadades per a les interaccions web (glTF extras)
    for ob in bpy.data.objects:
        if ob.name.endswith("_Seient") and (ob.name.startswith("Abatible_") or ob.name.startswith("Preferent_")):
            ob["vr_abatible"] = round(math.degrees(ob.rotation_euler.x), 1)
        if ob.name.startswith("Seient_Reversible_") and ob.name.endswith("_Pivot"):
            ob["vr_mira_x_positiu"] = 1 if ob.rotation_euler.y < 0 else 0
            ob["vr_swing"] = round(G["SWING"], 4)
    # La usuària de cadira de rodes animada queda aturada a l'andana, fora del pas de la porta accessible
    rig = bpy.data.objects.get("Acces_Autonom_Recorregut")
    if rig:
        rig.animation_data_clear()
        rig.location = (-4.7, -3.0, 0.0)
    # a) Materials procedurals -> color pla (glTF no admet nodes procedurals)
    for m in bpy.data.materials:
        if not m.use_nodes:
            continue
        nt = m.node_tree
        bsdf = nt.nodes.get("Principled BSDF")
        if not bsdf:
            continue
        for inp in ("Base Color", "Roughness", "Normal", "Metallic"):
            sock = bsdf.inputs.get(inp)
            if sock and sock.is_linked and sock.links[0].from_node.type != "TEX_IMAGE":
                for l in list(sock.links):
                    nt.links.remove(l)
                if inp == "Base Color":
                    sock.default_value = m.diffuse_color
        # el coat i l'anisotropia no aporten res en temps real
        for inp in ("Coat Weight", "Anisotropic"):
            if bsdf.inputs.get(inp):
                bsdf.inputs[inp].default_value = 0.0
        if nt.animation_data:
            nt.animation_data_clear()
    # b) Treu bisells (polígons) a peces petites; els manté on es noten (parets grans no en tenen)
    for ob in bpy.data.objects:
        for mod in list(ob.modifiers):
            if mod.type == "BEVEL":
                ob.modifiers.remove(mod)
    # c) Textos -> malla
    bpy.ops.object.select_all(action="DESELECT")
    fonts = [o for o in bpy.data.objects if o.type in {"FONT", "CURVE"} and not o.hide_render]
    for o in fonts:
        o.select_set(True)
    if fonts:
        bpy.context.view_layer.objects.active = fonts[0]
        bpy.ops.object.convert(target="MESH")
    # d) Selecció exportable: tot el visible, sense llums ni càmeres ni plantilles ocultes
    bpy.ops.object.select_all(action="DESELECT")
    skip = {C("15"), C("16"), S("17f_Station_Lighting")}
    n = 0
    for ob in bpy.data.objects:
        if ob.hide_render or ob.type not in {"MESH", "EMPTY"}:
            continue
        if any(c in skip for c in ob.users_collection):
            continue
        ob.select_set(True)
        n += 1
    # també les llums lineals emissives (malles) de 17f
    for ob in S("17f_Station_Lighting").objects:
        if ob.type == "MESH":
            ob.select_set(True)
    print("GLB: objectes seleccionats", n)
    kw = dict(filepath=path, export_format="GLB", use_selection=True, export_apply=True,
              export_animations=False, export_lights=False, export_cameras=False, export_yup=True,
              export_texcoords=True, export_normals=True, export_materials="EXPORT",
              export_image_format="AUTO", export_extras=True)
    if "--draco" in VR_ARGS:
        kw.update(export_draco_mesh_compression_enable=True, export_draco_mesh_compression_level=6)
    bpy.ops.export_scene.gltf(**kw)
    print("GLB exportat:", path, os.path.getsize(path) // 1024, "KB")


# ---------------------------------------------------------------- principal
def main():
    tune_for_station()
    build_station_platform()
    leaves = build_psd()
    animate_psd(leaves)
    build_station_structure()
    build_station_signage()
    build_station_furniture()
    build_station_lights()
    vr_markers()
    build_platform_camera()
    G["setup_render"](PREVIEW)
    SCENE.frame_set(G["STILL_FRAME"])
    print("Tothom a bord VR:", len(bpy.data.objects), "objectes")
    if DO_SAVE:
        path = os.path.join(HERE, "Tothom_a_bord_VR.blend")
        bpy.ops.wm.save_as_mainfile(filepath=path, relative_remap=True)
        try:
            bpy.ops.file.pack_all()
            bpy.ops.wm.save_mainfile()
        except Exception as e:
            print("Avís: no s'han pogut empaquetar les textures:", e)
        print("Desat:", path)
    if DO_RENDER:
        render_platform(PREVIEW)
    if DO_GLB:
        os.makedirs(os.path.join(HERE, "vr", "public", "models"), exist_ok=True)
        export_glb(os.path.join(HERE, "vr", "public", "models", "tothom_a_bord.glb"))


main()

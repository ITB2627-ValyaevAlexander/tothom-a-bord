# Tothom a bord

**A train designed for everyone · Un tren pensat per a tothom**

[English](#english) · [Català](#català)

Project for **Challenge 16 (Renfe)** at the **24h d'Innovació 2026** (17–18 December 2026), developed by a student team from the **Institut Tecnològic de Barcelona (ITB)**, School Hub modality.

> ⚠️ Concept prototype. All service data, occupancy figures and system behaviour shown here are **simulated**. This is not an official Renfe or Rodalies service, and the designs are not homologated rail specifications.

| Try it | Link |
|---|---|
| 📱 Passenger web app (demo) | [itb2627-valyaevalexander.github.io/tothom-a-bord](https://itb2627-valyaevalexander.github.io/tothom-a-bord/) |
| 🥽 3D / VR walkthrough of the carriage and station | [/vr/](https://itb2627-valyaevalexander.github.io/tothom-a-bord/vr/) |
| 🖥️ In-carriage screen prototype | [/prototype/#pantalla](https://itb2627-valyaevalexander.github.io/tothom-a-bord/prototype/#pantalla) |
| 🎬 Wristband animation (video) | [media/video/polsera_tothom_a_bord.mp4](media/video/polsera_tothom_a_bord.mp4) |

![Carriage, isometric view](media/renders/01_isometric.png)

---

## English

### The challenge

Renfe asked: *"How can we design a train for everyone?"* The goal is a better on-board experience, so that anyone can travel, find their way, get information and enjoy the journey with as much autonomy, comfort and confidence as possible.

In the briefing, Renfe's open innovation team focused us on **Rodalies de Catalunya** (trains and stations) and gave us one central idea: **nobody should need to ask for permission or help to do the basics on a train**, like getting on and off.

### What we found

From news, complaints to public bodies, disability associations and the Renfe interview, one pattern kept repeating: the rules and the equipment usually exist, but **something fails in the moment** (a lift, a ramp, a screen, an announcement) and **the passenger is left with no information and no alternative**. Today, assistance on Rodalies also has to be booked in advance.

### Our solution

**Tothom a bord** is a system, not just an app. It has four parts that work together:

1. **The wristband (voluntary).** A textile wristband the passenger chooses to wear. Its colour says what kind of support they would like, never a diagnosis. It vibrates before your stop, opens accessible gates, unlocks a locker and lets you ask for help with one press. No phone needed.
   Proposed colour code: blue = mobility, yellow = vision, green = hearing, purple = cognitive / autism, orange = needs more time.
2. **The smart carriage.** Doors with green/red LED status, an automatic boarding plate, flexible zones next to the doors (folding seats, wheelchair and pram space), smart lockers, an accessible toilet and clear screens. Cameras with AI count occupancy and detect blocked doors or spaces. **No facial recognition** and no behaviour profiling, in line with the EU AI rules Renfe pointed us to.
3. **Staff in the loop.** The AI handles the whole communication chain (passenger → train → station). A person only steps in at the last link, where they are really needed.
4. **The app (optional).** For people who want it: accessible journey planning across the Rodalies network, journey mode, assistance requests and accessibility settings. The system works without it.

### Wristband journey in 7 frames

[▶️ Watch the animation (MP4)](media/video/polsera_tothom_a_bord.mp4)

| | |
|---|---|
| ![The wristband](media/stills/01_la_polsera_tothom_a_bord.png) | ![One colour per need](media/stills/02_un_color_per_a_cada_necessitat.png) |
| ![Top up the ticket](media/stills/03_recarrega_el_bitllet.png) | ![Validate the trip](media/stills/04_valida_el_viatge.png) |
| ![Board without asking for help](media/stills/05_puja_al_tren_sense_demanar_ajuda.png) | ![Open your locker](media/stills/06_obre_la_teva_taquilla.png) |
| ![Ask for help from the wristband](media/stills/07_demana_ajuda_des_de_la_polsera.png) | |

### What is in this repository

| Folder | Contents |
|---|---|
| `index.html`, `img/` | The published passenger web app (single-file offline build). |
| `vr/` | Compiled 3D/VR experience (Three.js + WebXR). Walk through the station and carriage in the browser or with a headset. |
| `prototype/` | In-carriage screen + companion app prototype with presenter controls (`#pantalla`, `#app`). |
| `media/renders/` | Blender renders of the carriage, screens and the story scene. |
| `media/stills/` | Seven 1920×1080 frames of the wristband journey, with captions. |
| `media/video/` | Animated wristband journey: recharge kiosk, accessible gate, boarding, locker, help request. |
| `media/sketch/` | The team's original whiteboard sketch of the carriage layout. |
| `source/app/` | Modular source of the web app (vanilla JS, ES modules, no dependencies). Catalan, Spanish and English. |
| `source/vr/` | Source of the VR experience (Vite + three.js). `npm install && npm run dev`. |
| `source/blender/` | Procedural Blender 4.5 scripts that generate the carriage, station and animation from code, plus the `.blend` files, textures and 3D models. |
| `source/survey/` | Google Apps Script that creates our passenger survey form and analyses the answers. |

### Run it locally

- **Web app:** open `index.html` in any browser. It works offline.
- **VR:** `cd source/vr && npm install && npm run dev`, then open the HTTPS address on the same Wi-Fi from a Meta Quest browser. WebXR needs HTTPS. It was tested in desktop browsers only, not on a real headset.
- **3D model:** open `source/blender/Tothom_a_bord.blend` in Blender 4.5, or regenerate it from the Python console: `exec(open(F).read(), {"__file__": F})` where `F` is the path to `generar_vagon.py`.
- **VR model:** `blender -b -P source/blender/exportar_vr_persones.py -- source/vr/public/models/tothom_a_bord.glb` rebuilds the carriage and station with the latest screens and the real people, and exports the GLB used by `vr/`.

### Honesty notes

- Travel times between stations in the app are **estimated from distance**. Station names and coordinates are real.
- Occupancy, lift status, screens and assistance replies are **simulated**.
- The wristband colour code and the carriage layout are **team proposals**, not validated standards.
- The AI features of the original app ran inside Claude artifacts. The public build uses a local rule-based fallback.
- Built with help from AI tools (Claude) for code, 3D scripting and research. Design decisions are the team's.

### Credits

- 3D people: Quaternius via [Poly Pizza](https://poly.pizza) (CC0).
- Photos in the web app: Wikimedia Commons authors (CC BY-SA 4.0). See `img/credits.json`.
- Font used in textures: Inter (SIL Open Font License 1.1).
- Everything else in the carriage model is generated by our own code. See `source/blender/assets/licenses.txt`.

---

## Català

### El repte

Renfe ens va plantejar: *«Com podem dissenyar un tren pensat per a tothom?»* L'objectiu és millorar l'experiència a bord perquè qualsevol persona pugui desplaçar-se, orientar-se, accedir a la informació i gaudir del trajecte amb la màxima autonomia, comoditat i confiança.

A la sessió amb l'equip d'innovació oberta de Renfe ens van centrar en **Rodalies de Catalunya** (trens i estacions) i ens van donar una idea central: **ningú hauria de demanar permís ni ajuda per fer les coses bàsiques en un tren**, com pujar-hi i baixar-ne.

### Què vam descobrir

Notícies, queixes a organismes públics, associacions de persones amb discapacitat i l'entrevista amb Renfe ens van mostrar el mateix patró: normalment les normes i els equips existeixen, però **alguna cosa falla en el moment** (un ascensor, una rampa, una pantalla, un avís) i **el passatger es queda sense informació i sense alternativa**. A més, avui l'assistència a Rodalies s'ha de reservar amb antelació.

### La nostra solució

**Tothom a bord** és un sistema, no només una app. Té quatre peces que treballen juntes:

1. **La polsera (voluntària).** Una polsera tèxtil que el passatger tria portar. El color indica quin tipus de suport voldria, mai un diagnòstic. Vibra abans de la teva parada, obre les portes accessibles, desbloqueja una consigna i et permet demanar ajuda amb un sol toc. Sense mòbil.
   Codi de colors proposat: blau = mobilitat, groc = visió, verd = audició, lila = cognitiva / TEA, taronja = necessito més temps.
2. **El vagó intel·ligent.** Portes amb llum LED verda/vermella, plataforma d'accés automàtica, zones flexibles al costat de les portes (seients abatibles, espai per a cadira de rodes i cotxet), consignes intel·ligents, lavabo accessible i pantalles clares. Càmeres amb IA compten l'ocupació i detecten portes o espais bloquejats. **Sense reconeixement facial** ni anàlisi de comportament, d'acord amb la normativa europea d'IA que ens va indicar Renfe.
3. **El personal, al final de la cadena.** La IA gestiona tota la comunicació (passatger → tren → estació). Una persona només intervé a l'última baula, on realment cal.
4. **L'app (opcional).** Per a qui la vulgui: planificació de viatges accessibles per tota la xarxa de Rodalies, mode viatge, peticions d'assistència i preferències d'accessibilitat. El sistema funciona sense ella.

### El viatge amb la polsera en 7 imatges

[▶️ Mira l'animació (MP4)](media/video/polsera_tothom_a_bord.mp4) · Les imatges són a `media/stills/` (1920×1080).

### Què hi ha en aquest repositori

| Carpeta | Contingut |
|---|---|
| `index.html`, `img/` | L'app web per a passatgers publicada (versió d'un sol fitxer, funciona sense connexió). |
| `vr/` | Experiència 3D/RV compilada (Three.js + WebXR). Recorre l'estació i el vagó des del navegador o amb ulleres. |
| `prototype/` | Prototip de la pantalla del vagó + app, amb controls per al presentador (`#pantalla`, `#app`). |
| `media/renders/` | Renders de Blender del vagó, les pantalles i l'escena de la història. |
| `media/stills/` | Set imatges 1920×1080 del viatge amb la polsera, amb rètols. |
| `media/video/` | Animació del viatge amb la polsera: punt de recàrrega, accés adaptat, pujada al tren, consigna i petició d'ajuda. |
| `media/sketch/` | L'esbós original de l'equip a la pissarra amb la distribució del vagó. |
| `source/app/` | Codi font modular de l'app web (JS sense dependències, mòduls ES). Català, castellà i anglès. |
| `source/vr/` | Codi font de l'experiència RV (Vite + three.js). `npm install && npm run dev`. |
| `source/blender/` | Scripts procedurals de Blender 4.5 que generen el vagó, l'estació i l'animació amb codi, més els fitxers `.blend`, textures i models 3D. |
| `source/survey/` | Google Apps Script que crea el formulari de l'enquesta a passatgers i n'analitza les respostes. |

### Com executar-ho

- **App web:** obre `index.html` amb qualsevol navegador. Funciona sense connexió.
- **RV:** `cd source/vr && npm install && npm run dev` i obre l'adreça HTTPS des del navegador de les Meta Quest a la mateixa xarxa Wi-Fi. WebXR necessita HTTPS. Només s'ha provat en navegadors d'escriptori, no amb ulleres reals.
- **Model 3D:** obre `source/blender/Tothom_a_bord.blend` amb Blender 4.5, o torna'l a generar des de la consola de Python: `exec(open(F).read(), {"__file__": F})`, on `F` és la ruta de `generar_vagon.py`.
- **Model VR:** `blender -b -P source/blender/exportar_vr_persones.py -- source/vr/public/models/tothom_a_bord.glb` torna a generar el vagó i l'estació amb les pantalles noves i les persones reals, i exporta el GLB que fa servir `vr/`.

### Transparència

- Els temps de viatge de l'app són **estimats a partir de la distància**. Els noms i les coordenades de les estacions són reals.
- L'ocupació, l'estat dels ascensors, les pantalles i les respostes d'assistència són **simulats**.
- El codi de colors de la polsera i la distribució del vagó són **propostes de l'equip**, no estàndards validats.
- Les funcions d'IA de l'app original funcionaven dins d'artifacts de Claude. La versió pública fa servir un sistema de regles local.
- Hem fet servir eines d'IA (Claude) per al codi, els scripts 3D i la recerca. Les decisions de disseny són de l'equip.

### Crèdits

- Personatges 3D: Quaternius a [Poly Pizza](https://poly.pizza) (CC0).
- Fotografies de l'app: autors de Wikimedia Commons (CC BY-SA 4.0). Vegeu `img/credits.json`.
- Tipografia de les textures: Inter (SIL Open Font License 1.1).
- La resta del model del vagó està generada amb codi propi. Vegeu `source/blender/assets/licenses.txt`.

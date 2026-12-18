// Tothom a bord · Experiència immersiva (WebXR + Three.js)
// Prototip conceptual. Totes les dades i comportaments són simulats.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { computeBoundsTree, disposeBoundsTree, acceleratedRaycast } from 'three-mesh-bvh';
import { POIS, INFO_POINTS, MESSAGES } from './content.js';

THREE.BufferGeometry.prototype.computeBoundsTree = computeBoundsTree;
THREE.BufferGeometry.prototype.disposeBoundsTree = disposeBoundsTree;
THREE.Mesh.prototype.raycast = acceleratedRaycast;

// ------------------------------------------------------------------ constants del model (Blender)
const DOOR2_X = -0.7;          // porta d'accés autònom
const DW = 1.3;                // amplada porta del tren
const PSD_OPEN = 1.7;          // amplada de pas de les portes d'andana
const PSD_Y = -2.0;            // línia de portes d'andana (Blender y)
const RADIUS = 0.25;           // radi del cos de l'usuari per a col·lisions
const RAY_HEIGHTS = [0.25, 0.55, 1.1];
const EYE_STAND = 1.65, EYE_SEAT = 1.2;
const b2t = (x, y, z = 0) => new THREE.Vector3(x, z, -y);   // Blender -> Three

// ------------------------------------------------------------------ escena bàsica
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.xr.enabled = true;
renderer.xr.setReferenceSpaceType('local-floor');
app.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x24272c);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;
scene.add(new THREE.HemisphereLight(0xfff6ea, 0x50545c, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 0.8);
sun.position.set(-4, 10, 6);
scene.add(sun);

// L'usuari: un "rig" que es mou pel món; la càmera i els comandaments en són fills.
const rig = new THREE.Group();
scene.add(rig);
const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.05, 200);
rig.add(camera);
let eyeHeight = EYE_STAND;
let seated = false;
let xrOffset = 0;               // en VR: elevació extra del rig (mode assegut / ajust d'alçada)
let yaw = 0, pitch = 0;          // mirada en mode ordinador

// ------------------------------------------------------------------ estat
const state = {
  infoVisible: true,
  occVisible: false,
  doorTarget: 0, doorT: 0,       // 0 tancat, 1 obert (porta 2 + PSD 2 + plataforma)
  doorManual: null,              // null = automàtic per proximitat
  restroomTarget: 0, restroomT: 0,
};

// ------------------------------------------------------------------ interfície HTML
const $ = (id) => document.getElementById(id);
const ui = {
  panel: $('panel'), kicker: $('panel-kicker'), title: $('panel-title'), body: $('panel-body'),
  toast: $('toast'), hint: $('hud-hint'), help: $('help'),
};
function showPanel({ kicker = '', title, body }) {
  ui.kicker.textContent = kicker;
  ui.title.textContent = title;
  ui.body.innerHTML = body.map((p) => `<p>${p}</p>`).join('');
  ui.panel.hidden = false;
  if (renderer.xr.isPresenting) vrPanel.show(kicker, title, body);
}
function hidePanel() { ui.panel.hidden = true; vrPanel.hide(); }
$('panel-close').onclick = hidePanel;
let toastTimer = 0;
function toast(msg, ms = 2600) {
  ui.toast.textContent = msg;
  ui.toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { ui.toast.hidden = true; }, ms);
  if (renderer.xr.isPresenting) vrToast.show(msg, ms);
}

// ------------------------------------------------------------------ càrrega del model
const loadBar = $('load-bar'), loadText = $('load-text');
const loader = new GLTFLoader();
// glTF JSON amb el buffer en base64 -> es reconstrueix un GLB en memòria (sense peticions data:)
async function loadEmbeddedJson(url, onProgress) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const total = +res.headers.get('content-length') || 0;
  const reader = res.body.getReader();
  const parts = []; let loaded = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); loaded += value.length; onProgress({ loaded, total: total || loaded * 1.05 }); }
  const json = JSON.parse(new TextDecoder().decode(await new Blob(parts).arrayBuffer()));
  const uri = json.buffers[0].uri;
  const bin = Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  delete json.buffers[0].uri;
  const enc = new TextEncoder().encode(JSON.stringify(json));
  const jsonLen = Math.ceil(enc.length / 4) * 4, binLen = Math.ceil(bin.length / 4) * 4;
  const glb = new Uint8Array(12 + 8 + jsonLen + 8 + binLen);
  const dv = new DataView(glb.buffer);
  dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, glb.length, true);
  dv.setUint32(12, jsonLen, true); dv.setUint32(16, 0x4E4F534A, true);
  glb.fill(0x20, 20, 20 + jsonLen); glb.set(enc, 20);
  const o = 20 + jsonLen;
  dv.setUint32(o, binLen, true); dv.setUint32(o + 4, 0x004E4942, true);
  glb.set(bin, o + 8);
  return loader.parseAsync(glb.buffer, './models/');
}
const onProgress = (e) => { if (e.total) loadBar.style.width = `${Math.round((e.loaded / e.total) * 100)}%`; };
// Model GLB; si l'allotjament no serveix .glb, es fa servir la còpia glTF JSON autocontinguda.
const gltf = await loader.loadAsync('./models/tothom_a_bord.glb', onProgress)
  .catch(() => loadEmbeddedJson('./models/tothom_a_bord.json', onProgress))
  .catch((err) => {
    loadText.textContent = "No s'ha pogut carregar el model: " + err.message;
    throw err;
  });
loadText.textContent = 'Preparant l\'escena…';
const world = gltf.scene;
scene.add(world);
world.updateMatrixWorld(true);

// Materials: vidre lleuger per a temps real, emissius moderats, patrons amb transparència
const glassMat = new THREE.MeshStandardMaterial({ color: 0xdfeaf0, roughness: 0.05, metalness: 0.0, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
const glassDark = new THREE.MeshStandardMaterial({ color: 0x3c464e, roughness: 0.08, transparent: true, opacity: 0.45, depthWrite: false });
const ledMats = {};
world.traverse((o) => {
  if (!o.isMesh) return;
  const fix = (m) => {
    if (!m) return m;
    if (/Vidre_Fumat/.test(m.name)) return glassDark;
    if (/Vidre/.test(m.name)) return glassMat;
    if (/psd_patro_vidre/.test(m.name)) { m.transparent = true; m.alphaTest = 0.04; m.depthWrite = false; }
    if (m.emissiveMap) m.emissiveIntensity = Math.min(m.emissiveIntensity, 1.1);
    else if (m.emissive && m.emissive.getHex() !== 0) m.emissiveIntensity = Math.min(m.emissiveIntensity, 3.0);
    if (/Animat/.test(m.name)) ledMats[m.name] = m;
    return m;
  };
  o.material = Array.isArray(o.material) ? o.material.map(fix) : fix(o.material);
});

// ------------------------------------------------------------------ objectes dinàmics i interactius
const byName = (n) => world.getObjectByName(n);
const nodes = {
  trainLeaves: [byName('Porta2_S_Fulla_E'), byName('Porta2_S_Fulla_D')],
  psdLeaves: [byName('PSD_Porta2_Fulla_E'), byName('PSD_Porta2_Fulla_D')],
  plate: byName('Plataforma_Extensible_Automatica'),
  restroomDoor: byName('Lavabo_Porta_Corredissa'),
};
for (const k of ['trainLeaves', 'psdLeaves']) nodes[k] = nodes[k].filter(Boolean);
const base = new Map();   // posició / rotació original
const remember = (o) => o && base.set(o, { p: o.position.clone(), q: o.quaternion.clone() });
[...nodes.trainLeaves, ...nodes.psdLeaves, nodes.plate, nodes.restroomDoor].forEach(remember);

const dynamicRoots = new Set([...nodes.trainLeaves, ...nodes.psdLeaves, nodes.plate, nodes.restroomDoor].filter(Boolean));
const interactive = [];   // { obj, kind, data }

// Seients abatibles (metadada vr_abatible en graus) i seients reversibles (pivots)
const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
const tmpQ = new THREE.Quaternion();
world.traverse((o) => {
  if (o.userData && o.userData.vr_abatible !== undefined) {
    const a0 = THREE.MathUtils.degToRad(o.userData.vr_abatible);
    const qBase = o.quaternion.clone().multiply(tmpQ.setFromAxisAngle(X, -a0));
    const seat = { obj: o, qBase, angle: a0, target: a0 };
    dynamicRoots.add(o);
    interactive.push({ obj: o, kind: 'fold', data: seat });
  }
  if (o.userData && o.userData.vr_mira_x_positiu !== undefined) {
    const swing = o.userData.vr_swing || 0.5934;
    const u = o.userData.vr_mira_x_positiu ? 1 : -1;
    const back = o.children.find((c) => /Respatller/.test(c.name));
    const seat = { pivot: o, back, swing, u, target: u };
    const root = o.parent || o;
    dynamicRoots.add(root);
    interactive.push({ obj: back || o, kind: 'flip', data: seat });
  }
});
const folds = interactive.filter((i) => i.kind === 'fold').map((i) => i.data);
const flips = interactive.filter((i) => i.kind === 'flip').map((i) => i.data);
function applyFlip(s) {
  s.pivot.quaternion.setFromAxisAngle(Z, s.u * s.swing);
  if (s.back) s.back.quaternion.setFromAxisAngle(Z, -s.u * s.swing + s.u * 0.17);
}

// Interactius estàtics (es deixen fora de la fusió per poder-los identificar)
const addInteractive = (pattern, kind, data = {}) => {
  world.traverse((o) => {
    if (o.parent && pattern.test(o.parent.name) && o.parent !== world) return;   // només el node arrel
    if (pattern.test(o.name)) { interactive.push({ obj: o, kind, data: { ...data, name: o.name } }); dynamicRoots.add(o); }
  });
};
addInteractive(/^Pantalla_Tactil_[NS]\d$/, 'touch');
addInteractive(/^Totem_Assistencia_Pantalla$/, 'touch');
addInteractive(/^Panell_Assistencia_Zona_Accessible$|^Polsador_Assistencia_Baix$/, 'assist');
addInteractive(/^PSD_Porta\d_Polsador_Assistencia$|^Totem_Assistencia_Andana$/, 'assistPlatform');
addInteractive(/^Porta2_S_Polsador_(Int|Ext)$/, 'doorButton');
addInteractive(/^Consigna_Porta_\d+$/, 'locker');
if (nodes.restroomDoor) interactive.push({ obj: nodes.restroomDoor, kind: 'restroom', data: {} });
addInteractive(/^Lavabo_Polsador_Obrir$/, 'restroom');
for (const it of interactive) if (it.kind === 'locker') {
  let free = false;
  it.obj.traverse((c) => { if (c.material && /Polsador_Verd/.test(c.material.name)) free = true; });
  it.data.free = free;
  it.data.num = parseInt(it.obj.name.split('_').pop(), 10);
}

// ------------------------------------------------------------------ optimització: fusió de geometria estàtica
// Tot el que no és dinàmic es fusiona per material -> pocs draw calls. També en surt la malla de col·lisió.
const isUnder = (o, set) => { for (let p = o; p; p = p.parent) if (set.has(p)) return true; return false; };
const groups = new Map();
const colGeoms = [];
const toRemove = [];
let triCount = 0;
world.updateMatrixWorld(true);
world.traverse((o) => {
  if (!o.isMesh || isUnder(o, dynamicRoots)) return;
  const g = o.geometry.clone().applyMatrix4(o.matrixWorld);
  for (const key of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(key)) g.deleteAttribute(key);
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.attributes.normal) g.computeVertexNormals();
  const ng = g.index ? g : g.setIndex([...Array(g.attributes.position.count).keys()]);
  const mat = o.material;
  if (!groups.has(mat)) groups.set(mat, []);
  groups.get(mat).push(ng);
  const cg = new THREE.BufferGeometry();
  cg.setAttribute('position', ng.attributes.position);
  cg.setIndex(ng.index);
  colGeoms.push(cg);
  triCount += ng.index.count / 3;
  toRemove.push(o);
});
for (const o of toRemove) o.removeFromParent();
const staticGroup = new THREE.Group();
staticGroup.name = 'Estatic_Fusionat';
for (const [mat, geoms] of groups) {
  const merged = mergeGeometries(geoms, false);
  if (!merged) continue;
  const mesh = new THREE.Mesh(merged, mat);
  mesh.matrixAutoUpdate = false;
  if (mat.transparent) mesh.renderOrder = 2;
  staticGroup.add(mesh);
}
scene.add(staticGroup);
const colGeom = mergeGeometries(colGeoms, false);
colGeom.computeBoundsTree();
const collider = new THREE.Mesh(colGeom, new THREE.MeshBasicMaterial({ visible: false }));
collider.name = 'Collider';
scene.add(collider);
const dynamicMeshes = [];
for (const r of dynamicRoots) r.traverse((c) => { if (c.isMesh) { c.geometry.computeBoundsTree(); dynamicMeshes.push(c); } });
console.info(`[Tothom a bord] triangles estàtics: ${Math.round(triCount)}, materials fusionats: ${groups.size}, objectes dinàmics: ${dynamicMeshes.length}`);

// ------------------------------------------------------------------ zones d'ocupació (simulades)
const occGroup = new THREE.Group();
occGroup.visible = false;
scene.add(occGroup);
const OCC = [
  { name: 'Taquilles · baixa', x0: -9.95, x1: -7.6, y0: -1.0, y1: -0.35, c: 0x1eaa5a },
  { name: 'Seients · mitjana', x0: -9.95, x1: -1.3, y0: 0.45, y1: 1.45, c: 0xf5a014 },
  { name: 'Espai flexible · baixa', x0: -5.5, x1: 4.6, y0: -1.45, y1: -0.75, c: 0x1eaa5a },
  { name: 'Seients enfrontats · alta', x0: 0.4, x1: 4.3, y0: 0.45, y1: 1.45, c: 0xd72828 },
  { name: 'Espai accessible · lliure', x0: 7.55, x1: 9.95, y0: 0.35, y1: 1.45, c: 0x1e7ad7 },
];
function labelSprite(text, color = '#ffffff', bg = 'rgba(20,22,26,0.85)', w = 512) {
  const c = document.createElement('canvas');
  c.width = w; c.height = 112;
  const g = c.getContext('2d');
  g.fillStyle = bg; g.beginPath(); g.roundRect(0, 0, w, 112, 24); g.fill();
  g.fillStyle = color; g.font = 'bold 50px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, w / 2, 58);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  s.scale.set(0.9 * (w / 512), 0.2, 1);
  s.renderOrder = 10;
  return s;
}
for (const z of OCC) {
  const w = z.x1 - z.x0, d = z.y1 - z.y0;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.02, d), new THREE.MeshBasicMaterial({ color: z.c, transparent: true, opacity: 0.45, depthWrite: false }));
  m.position.copy(b2t((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, 0.02));
  occGroup.add(m);
  const s = labelSprite(z.name, '#fff', `#${z.c.toString(16).padStart(6, '0')}`, 640);
  s.position.copy(b2t((z.x0 + z.x1) / 2, (z.y0 + z.y1) / 2, 1.0));
  occGroup.add(s);
}

// ------------------------------------------------------------------ punts informatius
const infoGroup = new THREE.Group();
scene.add(infoGroup);
const infoTex = new THREE.TextureLoader().load('./textures/punt_info.png');
infoTex.colorSpace = THREE.SRGBColorSpace;
const infoHit = new THREE.SphereGeometry(0.18, 12, 8);
const infoSprites = [];
for (const ip of INFO_POINTS) {
  const g = new THREE.Group();
  g.position.copy(b2t(...ip.pos));
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: infoTex, transparent: true, depthWrite: false }));
  s.scale.set(0.24, 0.24, 1);
  s.renderOrder = 5;
  g.add(s);
  const hit = new THREE.Mesh(infoHit, new THREE.MeshBasicMaterial({ visible: false }));
  g.add(hit);
  const label = labelSprite(ip.title, '#ffffff', 'rgba(20,22,26,0.82)', 1100);
  label.scale.set(0.9, 0.092, 1);
  label.position.y = 0.22;
  label.visible = false;
  g.add(label);
  infoGroup.add(g);
  infoSprites.push({ g, s, label, ip });
  interactive.push({ obj: hit, kind: 'info', data: ip });
}

// ------------------------------------------------------------------ col·lisions i moviment
const raycaster = new THREE.Raycaster();
raycaster.firstHitOnly = true;
const colliders = [collider, ...dynamicMeshes];
const _o = new THREE.Vector3(), _d = new THREE.Vector3();
function blocked(from, dir, dist) {
  for (const h of RAY_HEIGHTS) {
    for (const ang of [0, 0.6, -0.6]) {
      _d.copy(dir).applyAxisAngle(THREE.Object3D.DEFAULT_UP, ang).normalize();
      _o.set(from.x, h, from.z);
      raycaster.set(_o, _d);
      raycaster.far = dist + RADIUS * (ang ? 0.85 : 1);
      if (raycaster.intersectObjects(colliders, false).length) return true;
    }
  }
  return false;
}
function moveRig(delta) {
  const len = delta.length();
  if (len < 1e-5) return;
  const p = rig.position.clone();
  if (renderer.xr.isPresenting) { const head = headWorld(); p.x = head.x; p.z = head.z; }
  const tryMove = (v) => {
    const l = v.length();
    if (l < 1e-5) return false;
    if (blocked(p, v.clone().normalize(), l)) return false;
    rig.position.x += v.x; rig.position.z += v.z;
    return true;
  };
  if (tryMove(delta)) return;
  if (tryMove(new THREE.Vector3(delta.x, 0, 0))) return;
  tryMove(new THREE.Vector3(0, 0, delta.z));
}
function headWorld() { const v = new THREE.Vector3(); (renderer.xr.isPresenting ? renderer.xr.getCamera() : camera).getWorldPosition(v); return v; }

function teleportTo(pt, lookAt) {
  if (renderer.xr.isPresenting) {
    const head = headWorld();
    rig.position.x += pt.x - head.x;
    rig.position.z += pt.z - head.z;
    if (lookAt) {
      const xrCam = renderer.xr.getCamera();
      const fwd = new THREE.Vector3(); xrCam.getWorldDirection(fwd);
      const cur = Math.atan2(-fwd.x, -fwd.z);
      const want = Math.atan2(-(lookAt.x - pt.x), -(lookAt.z - pt.z));
      rotateRigAroundHead(want - cur);
    }
  } else {
    rig.position.set(pt.x, 0, pt.z);
    if (lookAt) {
      const dx = lookAt.x - pt.x, dz = lookAt.z - pt.z, dy = lookAt.y - eyeHeight;
      yaw = Math.atan2(-dx, -dz);
      pitch = Math.atan2(dy, Math.hypot(dx, dz)) * 0.6;
    }
  }
}
function rotateRigAroundHead(angle) {
  const head = headWorld();
  rig.position.sub(head).applyAxisAngle(THREE.Object3D.DEFAULT_UP, angle).add(head);
  rig.rotation.y += angle;
}
function goPOI(id) {
  const poi = POIS.find((p) => p.id === id) || POIS[0];
  teleportTo(b2t(poi.pos[0], poi.pos[1]), b2t(...poi.look));
  hidePanel();
}

// ------------------------------------------------------------------ interaccions
function interact(it) {
  switch (it.kind) {
    case 'info':
      showPanel({ kicker: 'Punt informatiu', title: it.data.title, body: it.data.body });
      break;
    case 'fold': {
      const s = it.data;
      s.target = s.target > 0.5 ? 0 : THREE.MathUtils.degToRad(88);
      toast(s.target > 0 ? 'Seient plegat: més espai lliure' : 'Seient desplegat');
      break;
    }
    case 'flip': {
      const s = it.data;
      s.target = -s.target;
      toast('Respatller girat: el seient canvia de sentit');
      break;
    }
    case 'touch': showPanel(MESSAGES.touch); break;
    case 'assist': showPanel(MESSAGES.assist); flashAssist(); break;
    case 'assistPlatform': showPanel(MESSAGES.assistPlatform); break;
    case 'doorButton': toggleDoors(); break;
    case 'locker': showPanel(MESSAGES.locker(it.data.num, it.data.free)); break;
    case 'restroom':
      state.restroomTarget = state.restroomTarget ? 0 : 1;
      toast(state.restroomTarget ? 'Porta del lavabo oberta' : 'Porta del lavabo tancada');
      break;
  }
}
let assistFlash = 0;
const assistMats = [];
world.traverse((o) => { if (o.material && /Polsador_Vermell/.test(o.material.name)) assistMats.push(o.material); });
function flashAssist() { assistFlash = 4; }

function toggleDoors() {
  const open = state.doorTarget < 0.5;
  state.doorManual = open ? 1 : 0;
  state.doorTarget = open ? 1 : 0;
  toast(open ? 'Plataforma i portes obertes' : 'Portes tancant…');
}
function setInfoVisible(v) {
  state.infoVisible = v;
  infoGroup.visible = v;
  $('btn-info').textContent = `Punts info: ${v ? 'sí' : 'no'}`;
  $('btn-info').setAttribute('aria-pressed', String(v));
}
function setOcc(v) {
  state.occVisible = v;
  occGroup.visible = v;
  $('btn-occ').setAttribute('aria-pressed', String(v));
  if (v) toast("Ocupació simulada per zones del cotxe");
}
function setSeated(v) {
  seated = v;
  eyeHeight = v ? EYE_SEAT : EYE_STAND;
  xrOffset = v ? 0.45 : 0;
  $('btn-mode').textContent = `Mode: ${v ? 'assegut' : 'dret'}`;
  updateHeightLabel();
}
function updateHeightLabel() {
  $('h-val').textContent = renderer.xr.isPresenting
    ? `${xrOffset >= 0 ? '+' : ''}${xrOffset.toFixed(2).replace('.', ',')} m`
    : `${eyeHeight.toFixed(2).replace('.', ',')} m`;
}
function adjustHeight(d) {
  if (renderer.xr.isPresenting) xrOffset = THREE.MathUtils.clamp(xrOffset + d, -0.6, 0.9);
  else eyeHeight = THREE.MathUtils.clamp(eyeHeight + d, 0.9, 2.0);
  updateHeightLabel();
}

// ------------------------------------------------------------------ animacions per fotograma
const LED_COLORS = { closed: new THREE.Color(1, 0.62, 0.05), open: new THREE.Color(0.1, 1, 0.38), closing: new THREE.Color(1, 0.1, 0.06) };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ease = (t) => t * t * (3 - 2 * t);
function updateDoors(dt) {
  // Obertura automàtica per proximitat (accés autònom): sense botons ni ajuda.
  const head = headWorld();
  const dx = head.x - DOOR2_X, dzPSD = head.z - (-PSD_Y);
  const near = Math.abs(dx) < 1.8 && dzPSD > -2.6 && dzPSD < 3.0;
  if (state.doorManual === null) state.doorTarget = near ? 1 : 0;
  else if (state.doorManual === 0 && near && state.doorT < 0.01) state.doorManual = null;
  const speed = 0.7;
  const prev = state.doorT;
  state.doorT += Math.sign(state.doorTarget - state.doorT) * Math.min(Math.abs(state.doorTarget - state.doorT), speed * dt);
  const t = state.doorT;
  const plateP = ease(clamp01(t / 0.4)), doorP = ease(clamp01((t - 0.35) / 0.65));
  // plataforma: puja i llisca cap a l'andana (Blender: z +0.0675, y -0.29)
  if (nodes.plate) {
    const b = base.get(nodes.plate);
    const lift = clamp01(plateP / 0.15), slide = clamp01((plateP - 0.15) / 0.85);
    nodes.plate.position.set(b.p.x, b.p.y + 0.0675 * lift, b.p.z + 0.29 * slide);
  }
  nodes.trainLeaves.forEach((o, i) => {
    const b = base.get(o), side = i === 0 ? -1 : 1;
    const out = clamp01(doorP / 0.15), sl = clamp01((doorP - 0.15) / 0.85);
    o.position.set(b.p.x + side * (DW / 2) * sl, b.p.y, b.p.z + 0.04 * out);
  });
  nodes.psdLeaves.forEach((o, i) => {
    const b = base.get(o), side = i === 0 ? -1 : 1;
    const out = clamp01(doorP / 0.12), sl = clamp01((doorP - 0.12) / 0.88);
    o.position.set(b.p.x + side * (PSD_OPEN / 2 + 0.02) * sl, b.p.y, b.p.z - 0.045 * out);
  });
  const closing = state.doorTarget < t && t > 0.01;
  const col = t > 0.99 ? LED_COLORS.open : closing ? LED_COLORS.closing : t < 0.01 ? LED_COLORS.closed : LED_COLORS.open;
  for (const m of Object.values(ledMats)) m.emissive.copy(col);
  if (prev < 0.99 && t >= 0.99 && state.doorManual === null) toast('Porta 2 oberta automàticament · plataforma desplegada');
}
function updateSeats(dt) {
  for (const s of folds) {
    if (Math.abs(s.target - s.angle) > 1e-3) {
      s.angle += Math.sign(s.target - s.angle) * Math.min(Math.abs(s.target - s.angle), 2.5 * dt);
      s.obj.quaternion.copy(s.qBase).multiply(tmpQ.setFromAxisAngle(X, s.angle));
    }
  }
  for (const s of flips) {
    if (Math.abs(s.target - s.u) > 1e-3) {
      s.u += Math.sign(s.target - s.u) * Math.min(Math.abs(s.target - s.u), 1.6 * dt);
      applyFlip(s);
    }
  }
  if (nodes.restroomDoor) {
    state.restroomT += Math.sign(state.restroomTarget - state.restroomT) * Math.min(Math.abs(state.restroomTarget - state.restroomT), 0.9 * dt);
    const b = base.get(nodes.restroomDoor);
    nodes.restroomDoor.position.set(b.p.x, b.p.y, b.p.z - 0.8 * ease(state.restroomT));
  }
  if (assistFlash > 0) {
    assistFlash -= dt;
    const on = Math.floor(assistFlash * 4) % 2 === 0;
    for (const m of assistMats) m.emissiveIntensity = on ? 3 : 0.6;
    if (assistFlash <= 0) for (const m of assistMats) m.emissiveIntensity = 2;
  }
}

// ------------------------------------------------------------------ control amb ordinador
const keys = new Set();
const isTyping = () => document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
window.addEventListener('keydown', (e) => {
  if (isTyping()) return;
  keys.add(e.code);
  if (e.repeat) return;
  switch (e.code) {
    case 'KeyI': setInfoVisible(!state.infoVisible); break;
    case 'KeyO': setOcc(!state.occVisible); break;
    case 'KeyP': toggleDoors(); break;
    case 'KeyR': goPOI('inici'); break;
    case 'KeyF': toggleFullscreen(); break;
    case 'KeyC': setSeated(!seated); break;
    case 'KeyH': ui.help.hidden = !ui.help.hidden; break;
    case 'Escape': hidePanel(); ui.help.hidden = true; break;
  }
  if (e.code.startsWith('Arrow')) e.preventDefault();
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());

const canvas = renderer.domElement;
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('dragging');
});
canvas.addEventListener('pointermove', (e) => {
  if (drag && drag.id === e.pointerId) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    drag.moved += Math.abs(dx) + Math.abs(dy);
    drag.x = e.clientX; drag.y = e.clientY;
    const k = e.pointerType === 'touch' ? 0.005 : 0.0035;
    yaw -= dx * k;
    pitch = THREE.MathUtils.clamp(pitch - dy * k, -1.35, 1.35);
  } else hoverPick(e);
});
canvas.addEventListener('pointerup', (e) => {
  canvas.classList.remove('dragging');
  if (drag && drag.moved < 6) clickPick(e);
  drag = null;
});
const mouse = new THREE.Vector2();
function pickAt(e) {
  mouse.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(mouse, camera);
  raycaster.far = 8;
  return pickRay();
}
function pickRay() {
  const targets = interactive.filter((i) => i.kind !== 'info' || state.infoVisible).map((i) => i.obj);
  raycaster.firstHitOnly = false;
  const hits = raycaster.intersectObjects([...targets, collider], true);
  raycaster.firstHitOnly = true;
  if (!hits.length) return null;
  const first = hits[0];
  if (first.object === collider) return null;
  return interactive.find((i) => i.obj === first.object || isUnder(first.object, new Set([i.obj]))) || null;
}
let hovered = null;
function hoverPick(e) {
  const it = pickAt(e);
  canvas.classList.toggle('hover', !!it);
  if (hovered !== it) {
    if (hovered && hovered.kind === 'info') infoSprites.find((s) => s.ip === hovered.data).label.visible = false;
    hovered = it;
    if (it && it.kind === 'info') infoSprites.find((s) => s.ip === it.data).label.visible = true;
    showHint(it);
  }
}
const HINTS = { info: 'Clic: obrir punt informatiu', fold: 'Clic: plegar / desplegar seient', flip: 'Clic: girar el respatller', touch: 'Clic: fer servir la pantalla tàctil', assist: "Clic: demanar assistència", assistPlatform: "Clic: demanar assistència", doorButton: 'Clic: obrir / tancar portes', locker: 'Clic: consultar taquilla', restroom: 'Clic: obrir / tancar el lavabo' };
function showHint(it) {
  ui.hint.textContent = it ? HINTS[it.kind] : '';
  ui.hint.classList.toggle('show', !!it);
}
function clickPick(e) { const it = pickAt(e); if (it) interact(it); }

function desktopMove(dt) {
  const run = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const speed = run ? 2.6 : 1.4;
  let f = 0, s = 0, turn = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
  if (keys.has('KeyA')) s -= 1;
  if (keys.has('KeyD')) s += 1;
  if (keys.has('ArrowLeft') || keys.has('KeyQ')) turn += 1;
  if (keys.has('ArrowRight') || keys.has('KeyE')) turn -= 1;
  yaw += turn * 1.6 * dt;
  if (f || s) {
    const fwd = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const v = fwd.multiplyScalar(f).add(right.multiplyScalar(s)).normalize().multiplyScalar(speed * dt);
    moveRig(v);
  }
  rig.rotation.set(0, 0, 0);
  camera.position.set(0, eyeHeight, 0);
  camera.rotation.set(pitch, yaw, 0, 'YXZ');
}

// ------------------------------------------------------------------ VR: comandaments, teletransport, panells
const controllers = [];
const rayGeom = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, -1)]);
const arcPoints = 32;
const arcGeom = new THREE.BufferGeometry();
arcGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arcPoints * 3), 3));
const arcLine = new THREE.Line(arcGeom, new THREE.LineBasicMaterial({ color: 0x3ad07a }));
arcLine.visible = false;
arcLine.frustumCulled = false;
scene.add(arcLine);
const marker = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.25, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x3ad07a, transparent: true, opacity: 0.85 }));
marker.visible = false;
scene.add(marker);

for (let i = 0; i < 2; i++) {
  const c = renderer.xr.getController(i);
  const ray = new THREE.Line(rayGeom, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 }));
  ray.scale.z = 4;
  c.add(ray);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.03, 0.11), new THREE.MeshStandardMaterial({ color: 0x30343b, roughness: 0.5 }));
  body.position.z = 0.04;
  c.add(body);
  const ctl = { c, ray, hand: null, gamepad: null, aiming: false, target: null, pending: null, prevButtons: [], turnReady: true };
  c.addEventListener('connected', (e) => { ctl.hand = e.data.handedness; ctl.gamepad = e.data.gamepad; });
  c.addEventListener('disconnected', () => { ctl.gamepad = null; });
  c.addEventListener('selectstart', () => {
    if (vrPanel.visible || vrHelp.visible) { vrPanel.hide(); vrHelp.hide(); ctl.pending = 'dismiss'; return; }
    const it = controllerPick(ctl);
    if (it) { ctl.pending = it; return; }
    ctl.aiming = true;
  });
  c.addEventListener('selectend', () => {
    if (ctl.pending && ctl.pending !== 'dismiss') interact(ctl.pending);
    ctl.pending = null;
    if (ctl.aiming && ctl.target) teleportTo(ctl.target);
    ctl.aiming = false; ctl.target = null;
    arcLine.visible = false; marker.visible = false;
  });
  rig.add(c);
  controllers.push(ctl);
}
const _m = new THREE.Matrix4();
function controllerRay(ctl) {
  _m.identity().extractRotation(ctl.c.matrixWorld);
  raycaster.ray.origin.setFromMatrixPosition(ctl.c.matrixWorld);
  raycaster.ray.direction.set(0, 0, -1).applyMatrix4(_m).normalize();
}
function controllerPick(ctl) { controllerRay(ctl); raycaster.far = 6; return pickRay(); }
const _p = new THREE.Vector3(), _v = new THREE.Vector3(), _prev = new THREE.Vector3();
function updateArc(ctl) {
  controllerRay(ctl);
  _p.copy(raycaster.ray.origin);
  _v.copy(raycaster.ray.direction).multiplyScalar(7.5);
  const pos = arcGeom.attributes.position;
  let target = null, n = 0;
  const g = -9.8, dt = 0.05;
  for (let i = 0; i < arcPoints; i++) {
    pos.setXYZ(i, _p.x, _p.y, _p.z);
    n = i;
    _prev.copy(_p);
    _p.addScaledVector(_v, dt);
    _v.y += g * dt;
    const seg = _p.clone().sub(_prev);
    raycaster.set(_prev, seg.clone().normalize());
    raycaster.far = seg.length();
    const hit = raycaster.intersectObjects(colliders, false)[0];
    if (hit) {
      pos.setXYZ(i + 1 < arcPoints ? i + 1 : i, hit.point.x, hit.point.y, hit.point.z);
      n = Math.min(i + 1, arcPoints - 1);
      const nrm = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : new THREE.Vector3(0, 1, 0);
      if (nrm.y > 0.8 && hit.point.y > -0.06 && hit.point.y < 0.1) target = hit.point.clone();
      break;
    }
  }
  for (let i = n + 1; i < arcPoints; i++) pos.setXYZ(i, pos.getX(n), pos.getY(n), pos.getZ(n));
  pos.needsUpdate = true;
  arcLine.material.color.set(target ? 0x3ad07a : 0xd72828);
  arcLine.visible = true;
  marker.visible = !!target;
  if (target) marker.position.copy(target).setY(target.y + 0.01);
  ctl.target = target;
}
function xrInput(dt) {
  const xrCam = renderer.xr.getCamera();
  for (const ctl of controllers) {
    const gp = ctl.gamepad;
    if (ctl.aiming) updateArc(ctl);
    if (!gp) continue;
    const ax = gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0];
    const btn = (i) => !!(gp.buttons[i] && gp.buttons[i].pressed);
    const edge = (i) => { const now = btn(i), was = ctl.prevButtons[i]; ctl.prevButtons[i] = now; return now && !was; };
    if (ctl.hand === 'left') {
      if (Math.hypot(ax[0], ax[1]) > 0.15) {
        const fwd = new THREE.Vector3(); xrCam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
        const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
        const v = fwd.multiplyScalar(-ax[1]).add(right.multiplyScalar(ax[0])).multiplyScalar(1.5 * dt);
        moveRig(v);
      }
      if (edge(4)) goNextPOI();
      if (edge(5)) setSeated(!seated);
    } else {
      if (Math.abs(ax[0]) > 0.7 && ctl.turnReady) { rotateRigAroundHead(ax[0] > 0 ? -Math.PI / 6 : Math.PI / 6); ctl.turnReady = false; }
      if (Math.abs(ax[0]) < 0.3) ctl.turnReady = true;
      if (edge(4)) setInfoVisible(!state.infoVisible);
      if (edge(5)) { goPOI('inici'); toast("Tornada al punt inicial"); }
    }
    // hover: ressalta el raig si apunta a un objecte interactiu
    const it = !ctl.aiming && controllerPick(ctl);
    ctl.ray.material.color.set(it ? 0xffd21f : 0xffffff);
  }
  rig.position.y = xrOffset;
}
let poiIndex = 0;
function goNextPOI() { poiIndex = (poiIndex + 1) % POIS.length; goPOI(POIS[poiIndex].id); toast(POIS[poiIndex].name); }

// Panells flotants en VR (CanvasTexture)
function makeCanvasPanel(w, h, scale) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(scale, scale * h / w), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false }));
  mesh.renderOrder = 20; mesh.visible = false;
  scene.add(mesh);
  return { c, g: c.getContext('2d'), tex, mesh };
}
function wrap(g, text, x, y, maxW, lh) {
  const words = text.replace(/<[^>]+>/g, '').split(' ');
  let line = '';
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t;
  }
  if (line) { g.fillText(line, x, y); y += lh; }
  return y;
}
function placeInFront(mesh, dist, dy = -0.1) {
  const cam = renderer.xr.getCamera();
  const p = new THREE.Vector3(); cam.getWorldPosition(p);
  const f = new THREE.Vector3(); cam.getWorldDirection(f); f.y = 0; f.normalize();
  mesh.position.copy(p).addScaledVector(f, dist); mesh.position.y = p.y + dy;
  mesh.lookAt(p.x, mesh.position.y, p.z);
}
const vrPanel = (() => {
  const P = makeCanvasPanel(1024, 680, 1.0);
  return {
    get visible() { return P.mesh.visible; },
    show(kicker, title, body) {
      const g = P.g;
      g.clearRect(0, 0, 1024, 680);
      g.fillStyle = 'rgba(24,27,32,0.95)'; g.beginPath(); g.roundRect(0, 0, 1024, 680, 32); g.fill();
      g.fillStyle = '#e8641b'; g.fillRect(0, 0, 14, 680);
      g.fillStyle = '#e8641b'; g.font = 'bold 30px Inter, system-ui, sans-serif'; g.fillText((kicker || '').toUpperCase(), 50, 64);
      g.fillStyle = '#fff'; g.font = 'bold 50px Inter, system-ui, sans-serif';
      let y = wrap(g, title, 50, 130, 920, 58) + 10;
      g.fillStyle = '#dde2e8'; g.font = '31px Inter, system-ui, sans-serif';
      for (const p of body) y = wrap(g, p, 50, y, 920, 42) + 14;
      g.fillStyle = '#9aa3ae'; g.font = '26px Inter, system-ui, sans-serif'; g.fillText('Prem el gallet per tancar', 50, 650);
      P.tex.needsUpdate = true;
      placeInFront(P.mesh, 1.3);
      P.mesh.visible = true;
    },
    hide() { P.mesh.visible = false; },
  };
})();
const vrHelp = (() => {
  const P = makeCanvasPanel(1024, 760, 1.05);
  return {
    get visible() { return P.mesh.visible; },
    show() {
      const g = P.g;
      g.clearRect(0, 0, 1024, 760);
      g.fillStyle = 'rgba(24,27,32,0.95)'; g.beginPath(); g.roundRect(0, 0, 1024, 760, 32); g.fill();
      g.fillStyle = '#e8641b'; g.beginPath(); g.arc(70, 72, 22, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 54px Inter, system-ui, sans-serif'; g.fillText('Benvinguts a bord', 110, 92);
      g.fillStyle = '#b6bec9'; g.font = '30px Inter, system-ui, sans-serif'; g.fillText("Un tren que s'adapta a les persones.", 50, 150);
      const lines = [
        ['Palanca esquerra', 'caminar'], ['Palanca dreta', 'girar 30°'], ['Gallet (mantenir)', 'teletransport'],
        ['Gallet sobre objecte', 'interactuar'], ['A', 'punts informatius'], ['B', "tornar a l'inici"],
        ['X', 'següent punt d\'interès'], ['Y', 'dret / assegut'],
      ];
      let y = 228;
      for (const [k, v] of lines) {
        g.fillStyle = '#e8641b'; g.font = 'bold 34px Inter, system-ui, sans-serif'; g.fillText(k, 50, y);
        g.fillStyle = '#fff'; g.font = '34px Inter, system-ui, sans-serif'; g.fillText(v, 470, y);
        y += 56;
      }
      g.fillStyle = '#9aa3ae'; g.font = '26px Inter, system-ui, sans-serif';
      g.fillText("Apropa't a la porta 2 i s'obrirà sola. Prem el gallet per començar.", 50, 724);
      P.tex.needsUpdate = true;
      placeInFront(P.mesh, 1.5, 0);
      P.mesh.visible = true;
    },
    hide() { P.mesh.visible = false; },
  };
})();
const vrToast = (() => {
  const P = makeCanvasPanel(900, 110, 0.7);
  let t = 0;
  return {
    show(msg, ms) {
      const g = P.g; g.clearRect(0, 0, 900, 110);
      g.fillStyle = 'rgba(24,27,32,0.92)'; g.beginPath(); g.roundRect(0, 0, 900, 110, 26); g.fill();
      g.fillStyle = '#fff'; g.font = 'bold 38px Inter, system-ui, sans-serif'; g.textAlign = 'center'; g.fillText(msg, 450, 68); g.textAlign = 'left';
      P.tex.needsUpdate = true; t = ms / 1000; P.mesh.visible = true;
    },
    update(dt) {
      if (!P.mesh.visible) return;
      placeInFront(P.mesh, 1.2, -0.42);
      t -= dt; if (t <= 0) P.mesh.visible = false;
    },
  };
})();

// ------------------------------------------------------------------ botons de la barra
const btnVR = $('btn-vr');
let xrSession = null;
async function setupVRButton() {
  if (!('xr' in navigator)) { btnVR.textContent = 'Realitat virtual no disponible en aquest navegador'; return; }
  let ok = false;
  try { ok = await navigator.xr.isSessionSupported('immersive-vr'); } catch { ok = false; }
  if (!ok) { btnVR.textContent = window.self !== window.top ? 'VR: obre la versió local HTTPS' : 'Cap visor VR detectat'; btnVR.title = 'Obre aquesta pàgina des del navegador d\'unes ulleres compatibles amb WebXR'; return; }
  btnVR.disabled = false;
  btnVR.textContent = 'Entrar en realitat virtual';
  btnVR.onclick = async () => {
    if (xrSession) { xrSession.end(); return; }
    try {
      const session = await navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'bounded-floor'] });
      xrSession = session;
      session.addEventListener('end', onXREnd);
      await renderer.xr.setSession(session);
      btnVR.textContent = 'Sortir de la realitat virtual';
      onXRStart();
    } catch (err) { toast("No s'ha pogut iniciar la sessió VR: " + err.message, 5000); }
  };
}
function onXRStart() {
  const p = rig.position.clone();
  rig.position.set(p.x, xrOffset, p.z);
  rig.rotation.set(0, yaw, 0);
  camera.position.set(0, 0, 0); camera.rotation.set(0, 0, 0);
  updateHeightLabel();
  setTimeout(() => vrHelp.show(), 600);
}
function onXREnd() {
  xrSession = null;
  btnVR.textContent = 'Entrar en realitat virtual';
  const head = new THREE.Vector3(); camera.getWorldPosition(head);
  yaw = rig.rotation.y;
  rig.position.set(head.x, 0, head.z);
  rig.rotation.set(0, 0, 0);
  vrPanel.hide(); vrHelp.hide();
  updateHeightLabel();
}
setupVRButton();
function toggleFullscreen() {
  if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => toast('Pantalla completa no disponible'));
  else document.exitFullscreen?.();
}
$('btn-full').onclick = toggleFullscreen;
$('btn-info').onclick = () => setInfoVisible(!state.infoVisible);
$('btn-occ').onclick = () => setOcc(!state.occVisible);
$('btn-doors').onclick = toggleDoors;
$('btn-mode').onclick = () => setSeated(!seated);
$('btn-h-up').onclick = () => adjustHeight(0.05);
$('btn-h-down').onclick = () => adjustHeight(-0.05);
$('btn-home').onclick = () => goPOI('inici');
$('btn-help').onclick = () => { ui.help.hidden = !ui.help.hidden; };
$('help-close').onclick = () => { ui.help.hidden = true; };
const sel = $('sel-poi');
for (const p of POIS) { const o = document.createElement('option'); o.value = p.id; o.textContent = p.name; sel.appendChild(o); }
sel.onchange = () => { goPOI(sel.value); poiIndex = POIS.findIndex((p) => p.id === sel.value); sel.blur(); };

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ------------------------------------------------------------------ bucle principal
goPOI('inici');
setInfoVisible(true);
const clock = new THREE.Timer();
let pulse = 0;
renderer.setAnimationLoop(() => {
  clock.update();
  const dt = Math.min(clock.getDelta(), 0.1);
  if (renderer.xr.isPresenting) xrInput(dt); else desktopMove(dt);
  updateDoors(dt);
  updateSeats(dt);
  vrToast.update(dt);
  pulse += dt;
  const sc = 0.24 * (1 + 0.08 * Math.sin(pulse * 3));
  for (const s of infoSprites) s.s.scale.set(sc, sc, 1);
  renderer.render(scene, camera);
});
document.getElementById('loading').classList.add('done');
ui.help.hidden = false;
window.__tothom = { scene, rig, camera, renderer, state, interact, interactive, goPOI, moveRig, toggleDoors };

// Capa de dades SIMULADES per a la demo.
// En una versió real, aquestes funcions es substitueixen per crides a l'API d'horaris,
// d'estat del servei i d'accessibilitat d'estacions (vegeu services.js).

import { LINES, GEO } from './network.js';
export { LINES, GEO };

// lifts: [en servei, total]  ·  assist: punt d'assistència amb personal  (tot SIMULAT)
const HAND = {
  molins: [[1, 1], false], feliu: [[2, 2], false], hospitalet: [[1, 2], true], sants: [[5, 6], true], pcat: [[3, 3], true],
  arc: [[2, 2], true], clot: [[2, 2], true], badalona: [[0, 0], false], mataro: [[2, 2], true], aeroport: [[2, 2], true],
  prat: [[2, 2], true], bellvitge: [[1, 2], false], pgracia: [[1, 2], true], sandreu: [[0, 2], false], montcada: [[2, 2], false],
  granollers: [[2, 2], true], sagrera: [[2, 2], true], cerdanyola: [[1, 1], false], sabadell: [[2, 2], true], terrassa: [[2, 2], true], manresa: [[1, 1], true]
};
export const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const nLines = id => Object.values(LINES).filter(l => l.stops.includes(id)).length;
export const STATIONS = Object.fromEntries(Object.entries(GEO).map(([id, [n, lat, lon]]) => {
  const h = hash(id);
  const [lifts, assist] = HAND[id] || (() => { const t = 1 + h % 2; return [[t, t], nLines(id) > 1 || h % 3 === 0]; })();
  return [id, { n, lat, lon, lifts, assist }];
}));

// Estat simulat de les línies (per a la pantalla d'inici)
export const LINE_STATUS = Object.fromEntries(Object.keys(LINES).map(k => [k, k === 'R2N' ? { k: 'delay', m: 10 } : k === 'R3' ? { k: 'delay', m: 5 } : { k: 'ok' }]));

export const stepFree = id => { const [w, t] = STATIONS[id].lifts; return w > 0 && w / t >= 0.8; };
export const linesOf = id => Object.keys(LINES).filter(l => LINES[l].stops.includes(id));
export const stationList = () => Object.entries(STATIONS).map(([id, s]) => ({ id, n: s.n }))
  .sort((a, b) => a.n.localeCompare(b.n, 'ca'));
export const fmt = m => { m = ((m % 1440) + 1440) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const sum = a => a.reduce((x, y) => x + y, 0);

// Tram d'una línia entre dues estacions: parades i minuts acumulats
function leg(line, a, b) {
  const L = LINES[line], i = L.stops.indexOf(a), j = L.stops.indexOf(b);
  const fwd = i < j, stops = [], times = [];
  let acc = 0;
  for (let k = i; fwd ? k <= j : k >= j; k += fwd ? 1 : -1) {
    if (k !== i) acc += L.mins[fwd ? k - 1 : k];
    stops.push(L.stops[k]); times.push(acc);
  }
  return { fwd, stops, times, min: acc, cum: fwd ? sum(L.mins.slice(0, i)) : sum(L.mins.slice(i)) };
}

function nextDep(line, lg, T) {
  const L = LINES[line];
  const off = (L.off + (lg.fwd ? 0 : 7) + lg.cum) % L.freq;
  let t = Math.ceil((T - off) / L.freq) * L.freq + off;
  if (t < 300) t = 300 + ((off - 300) % L.freq + L.freq) % L.freq;
  return t > 1435 ? null : t;
}

const priceFor = n => n <= 4 ? 2.9 : n <= 8 ? 3.4 : n <= 12 ? 4.2 : n <= 20 ? 5.1 : n <= 32 ? 6.6 : 8.4;

function makeLeg(line, a, b, dep, seed) {
  const lg = leg(line, a, b), h = hash(seed + line + dep);
  return { line, from: a, to: b, dep, arr: dep + lg.min, stops: lg.stops, times: lg.times.map(x => dep + x),
    platform: 1 + (h % 4), lowFloor: h % 3 !== 0, door: h % 2 ? 'r' : 'l' };
}

// Temps acumulat de cada línia, per calcular ràpidament trams
const CUM = Object.fromEntries(Object.entries(LINES).map(([k, L]) => { let a = 0; return [k, [0, ...L.mins.map(m => (a += m))]]; }));
const IDX = Object.fromEntries(Object.entries(LINES).map(([k, L]) => [k, Object.fromEntries(L.stops.map((s, i) => [s, i]))]));
const tt = (l, a, b) => Math.abs(CUM[l][IDX[l][b]] - CUM[l][IDX[l][a]]);
const TRANSFER = 6;

// Cerca d'itineraris sobre tota la xarxa: directes, 1 o 2 transbords. Retorna diverses opcions per combinació de línies.
export function findRoutes({ o, d, date, time }) {
  if (!STATIONS[o] || !STATIONS[d] || o === d) return [];
  const LD = linesOf(d), pats = [];
  // Seqüències de línies (fins a 3 transbords); per a cada una, millors punts de transbord (programació dinàmica)
  const walk = (seq) => {
    const l = seq.at(-1);
    if (LD.includes(l)) {
      let st = [{ s: o, c: 0, path: [] }];
      for (let i = 0; i < seq.length - 1; i++) {
        const nx = [];
        for (const x of LINES[seq[i]].stops) if (x !== o && x !== d && IDX[seq[i + 1]][x] != null) {
          let bp = null;
          for (const p of st) if (p.s !== x) { const c = p.c + tt(seq[i], p.s, x) + TRANSFER; if (!bp || c < bp.c) bp = { s: x, c, path: [...p.path, [seq[i], p.s, x]] }; }
          if (bp) nx.push(bp);
        }
        st = nx; if (!st.length) break;
      }
      let bp = null;
      for (const p of st) if (p.s !== d) { const c = p.c + tt(l, p.s, d); if (!bp || c < bp.c) bp = { c, legs: [...p.path, [l, p.s, d]] }; }
      if (bp) pats.push({ legs: bp.legs, t: bp.c });
    }
    if (seq.length < 4) for (const n of Object.keys(LINES)) if (!seq.includes(n) && LINES[l].stops.some(x => IDX[n][x] != null)) walk([...seq, n]);
  };
  for (const l of linesOf(o)) walk([l]);
  if (!pats.length) return [];
  pats.sort((a, b) => a.t - b.t);
  // Un transbord de més només val la pena si estalvia temps de debò
  const keep = pats.filter(p => p.t <= pats[0].t * 1.35 + 15 &&
    !pats.some(q => q.legs.length < p.legs.length && q.t <= p.t + 8 * (p.legs.length - q.legs.length))).slice(0, 5);
  const out = [];
  for (const p of keep) {
    const [l1, a1, b1] = p.legs[0];
    let T = time - 15;
    for (let n = 0; n < 4; n++) {
      const dep = nextDep(l1, leg(l1, a1, b1), T);
      if (dep == null) break;
      T = dep + 1;
      const legs = [makeLeg(l1, a1, b1, dep, date + o + d)];
      let ok = true;
      for (const [l, a, b] of p.legs.slice(1)) {
        const dx = nextDep(l, leg(l, a, b), legs.at(-1).arr + 4);
        if (dx == null) { ok = false; break; }
        legs.push(makeLeg(l, a, b, dx, date + o + d));
      }
      if (!ok) break;
      const arr = legs.at(-1).arr, id = `${date}_${o}_${d}_${dep}_${legs.map(l => l.line + l.to).join('-')}`;
      const h = hash(id), nStops = sum(legs.map(l => l.stops.length - 1));
      const status = h % 13 === 0 ? { k: 'cancel' } : h % 5 === 0 ? { k: 'delay', m: 3 + h % 8 } : { k: 'ok' };
      const stations = [o, d, ...legs.slice(1).map(l => l.from)];
      out.push({ id, date, o, d, dep, arr, dur: arr - dep, legs, transfers: legs.length - 1, combo: legs.map(l => l.line).join('+'),
        price: priceFor(nStops), status,
        acc: { stepFree: stations.every(stepFree), lowFloor: legs.every(l => l.lowFloor), assist: STATIONS[o].assist && STATIONS[d].assist } });
    }
  }
  const seen = new Set(), fast = Math.min(...out.map(r => r.dur));
  return out.filter(r => r.dur <= fast * 1.5 + 15 && r.dep >= time - 15 && !seen.has(r.dep + r.combo) && seen.add(r.dep + r.combo))
    .sort((a, b) => a.dep - b.dep || a.arr - b.arr).slice(0, 16);
}

// Estació més propera a unes coordenades (per a llocs que no són estacions)
export function nearestStation(lat, lon) {
  let bi = null, bd = Infinity;
  for (const [id, s] of Object.entries(STATIONS)) { const d = (s.lat - lat) ** 2 + ((s.lon - lon) * 0.75) ** 2; if (d < bd) { bd = d; bi = id; } }
  return bi;
}

// Serveis a bord simulats segons el tipus de tren
export const servicesOf = lg => lg.lowFloor
  ? ['wheel', 'pram', 'bike', 'screens', 'audio', 'ac']
  : ['bike', 'audio', 'ac'];

// Llista plana de parades d'un itinerari, marcant els transbords
export function flatStops(r) {
  const s = [];
  r.legs.forEach((lg, li) => lg.stops.forEach((id, k) => {
    if (li > 0 && k === 0) { s.at(-1).transfer = li; s.at(-1).dep2 = lg.dep; return; }
    s.push({ id, time: lg.times[k], leg: li });
  }));
  return s;
}

// Recorregut complet del tren d'un tram (des de la capçalera de la línia fins al final del tram), amb horaris simulats.
// Serveix per al «Segueix el tren»: saber on és ara i quan arriba a l'estació de l'usuari.
export function trainRun(lg, delay = 0) {
  const L = LINES[lg.line], i = L.stops.indexOf(lg.from), j = L.stops.indexOf(lg.to), fwd = i < j;
  const out = [];
  let tm = lg.dep;
  for (let k = i; fwd ? k >= 0 : k < L.stops.length; k += fwd ? -1 : 1) {
    if (k !== i) tm -= L.mins[fwd ? k : k - 1];
    out.unshift({ id: L.stops[k], time: tm + delay });
  }
  tm = lg.dep;
  for (let k = i + (fwd ? 1 : -1); fwd ? k <= j : k >= j; k += fwd ? 1 : -1) {
    tm += L.mins[fwd ? k - 1 : k];
    out.push({ id: L.stops[k], time: tm + delay });
  }
  return out;
}
// Posició del tren a l'hora «now» (minuts): índex de l'última estació passada i fracció cap a la següent
export function trainPos(run, now) {
  if (now < run[0].time) return { state: 'before', k: 0, f: 0 };
  for (let k = 0; k < run.length - 1; k++) {
    if (now < run[k + 1].time) {
      const atStation = now - run[k].time < 0.6; // aturat a l'andana uns segons
      return { state: atStation ? 'at' : 'moving', k, f: atStation ? 0 : (now - run[k].time) / (run[k + 1].time - run[k].time) };
    }
  }
  return { state: 'end', k: run.length - 1, f: 0 };
}

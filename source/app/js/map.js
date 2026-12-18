// Mapa de la xarxa a partir de coordenades reals de les estacions (projecció simple, només per orientar-se).
import { LINES, STATIONS } from './data.js';

const K = Math.cos(41.7 * Math.PI / 180);
const raw = (lat, lon) => [(lon - 1) * K * 1000, (42.6 - lat) * 1000];
const RAW = Object.fromEntries(Object.entries(STATIONS).map(([id, s]) => [id, raw(s.lat, s.lon)]));
// Línia de costa aproximada (sud-oest → nord-est), tancada mar endins
const COAST = [[40.95, 0.9], [41.06, 1.05], [41.08, 1.15], [41.1, 1.25], [41.13, 1.37], [41.14, 1.41], [41.18, 1.52], [41.185, 1.6], [41.2, 1.68],
  [41.215, 1.73], [41.235, 1.81], [41.25, 1.9], [41.262, 1.955], [41.275, 2.02], [41.29, 2.07], [41.31, 2.11], [41.34, 2.15], [41.37, 2.18],
  [41.385, 2.198], [41.405, 2.215], [41.42, 2.235], [41.44, 2.252], [41.46, 2.276], [41.474, 2.315], [41.485, 2.36], [41.5, 2.395],
  [41.53, 2.45], [41.553, 2.505], [41.575, 2.553], [41.598, 2.628], [41.618, 2.698], [41.638, 2.745], [41.665, 2.79], [41.69, 2.85],
  [41.71, 2.93], [41.78, 3.03], [41.85, 3.13], [41.95, 3.21], [42.05, 3.2], [42.12, 3.14], [42.2, 3.12], [42.26, 3.18], [42.32, 3.32],
  [42.35, 3.2], [42.37, 3.155], [42.405, 3.16], [42.43, 3.165], [42.6, 3.2], [42.6, 3.8], [40.9, 3.8]].map(([a, b]) => raw(a, b));

const esc = v => String(v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const seg = (line, a, b) => { const s = LINES[line].stops, i = s.indexOf(a), j = s.indexOf(b); return i <= j ? s.slice(i, j + 1) : s.slice(j, i + 1).reverse(); };

// Enquadra els punts donats en un llenç de W d'amplada (escala limitada per no ampliar massa trajectes curts)
function frame(ids, W = 400, maxH = 300) {
  const xs = ids.map(i => RAW[i][0]), ys = ids.map(i => RAW[i][1]);
  const pad = 44, bx0 = Math.min(...xs), by0 = Math.min(...ys), bw = Math.max(...xs) - bx0 || 1, bh = Math.max(...ys) - by0 || 1;
  const s = Math.min((W - 2 * pad) / bw, (maxH - 2 * pad) / bh, 9);
  const H = Math.max(180, Math.min(maxH, bh * s + 2 * pad));
  const ox = (W - bw * s) / 2 - bx0 * s, oy = (H - bh * s) / 2 - by0 * s;
  const T = ([x, y]) => [+(x * s + ox).toFixed(1), +(y * s + oy).toFixed(1)];
  return { W, H, T, P: id => T(RAW[id]) };
}
const pts = (f, ids) => ids.map(id => f.P(id).join(',')).join(' ');
const sea = f => `<path class="sea" d="M${COAST.map(p => f.T(p).join(' ')).join(' L')} Z"/>`;
const allLines = f => Object.values(LINES).map(l => `<polyline class="base" points="${pts(f, l.stops)}" style="--c:${l.color}"/>`).join('');
// Etiquetes que no se solapin (les importants sempre es mostren)
function labels(f, list) {
  const used = [], out = [];
  for (const [id, cls, must] of list) {
    const [x, y] = f.P(id), right = x < f.W * 0.6, n = STATIONS[id].n, w = n.length * 6.6 + 6;
    const bx = right ? x + 8 : x - 8 - w, box = [bx, y - 8, bx + w, y + 6];
    if (!must && (used.some(b => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1]) || x < 0 || x > f.W || y < 0 || y > f.H)) continue;
    used.push(box);
    out.push(`<text class="ml ${cls}" x="${x + (right ? 9 : -9)}" y="${y + 4}" text-anchor="${right ? 'start' : 'end'}">${esc(n)}</text>`);
  }
  return out.join('');
}

// r: itinerari; cur: estació actual (opcional); label: text accessible; big: mapa gran (detall)
export function routeMap(r, cur, label, big = false) {
  const legs = r.legs.map(l => ({ line: l.line, ids: seg(l.line, l.from, l.to) }));
  const all = legs.flatMap(l => l.ids);
  const key = [r.o, ...r.legs.slice(1).map(l => l.from), r.d];
  const f = frame(all, 400, big ? 330 : 240);
  const step = Math.max(2, Math.ceil(all.length / 7));
  const mids = all.filter((id, k) => !key.includes(id) && k % step === step - 1);
  const P = id => f.P(id);
  return `<figure class="rmap ${big ? 'big' : ''}"><svg viewBox="0 0 ${f.W} ${f.H.toFixed(0)}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet">
  ${sea(f)}${allLines(f)}
  ${legs.map(l => `<polyline class="case" points="${pts(f, l.ids)}"/><polyline class="act" points="${pts(f, l.ids)}" style="--c:${LINES[l.line].color}"/>`).join('')}
  ${all.map(id => `<circle class="st" cx="${P(id)[0]}" cy="${P(id)[1]}" r="2.6"/>`).join('')}
  ${key.map(id => `<circle class="kst" cx="${P(id)[0]}" cy="${P(id)[1]}" r="5"/>`).join('')}
  ${cur && RAW[cur] ? `<circle class="pulse" cx="${P(cur)[0]}" cy="${P(cur)[1]}" r="9"/><circle class="here" cx="${P(cur)[0]}" cy="${P(cur)[1]}" r="5.5"/>` : ''}
  ${labels(f, [[r.o, 'org', 1], [r.d, 'dst', 1], ...(cur && !key.includes(cur) ? [[cur, 'cur', 1]] : []), ...key.slice(1, -1).map(id => [id, 'xf']), ...(big ? mids.map(id => [id, 'mid']) : [])])}
  </svg><figcaption class="small">${esc(label)}</figcaption></figure>`;
}

// Mapa de seguiment: tot el recorregut del tren, el tren i l'estació de l'usuari
export function trackMap(run, color, pos, mine, label) {
  const ids = run.map(r => r.id);
  const f = frame(ids, 400, 320);
  const a = f.P(ids[pos.k]), b = f.P(ids[Math.min(pos.k + 1, ids.length - 1)]);
  const tx = +(a[0] + (b[0] - a[0]) * pos.f).toFixed(1), ty = +(a[1] + (b[1] - a[1]) * pos.f).toFixed(1);
  const done = ids.slice(0, pos.k + 1);
  return `<figure class="rmap big"><svg viewBox="0 0 ${f.W} ${f.H.toFixed(0)}" role="img" aria-label="${esc(label)}">
  ${sea(f)}
  <polyline class="case" points="${pts(f, ids)}"/><polyline class="act" points="${pts(f, ids)}" style="--c:${color}"/>
  ${done.length > 1 || pos.f ? `<polyline class="donel" points="${pts(f, done)} ${tx},${ty}"/>` : ''}
  ${ids.map(id => `<circle class="${id === mine ? 'kst' : 'st'}" cx="${f.P(id)[0]}" cy="${f.P(id)[1]}" r="${id === mine ? 5.5 : 2.6}"/>`).join('')}
  ${labels(f, [[mine, 'dst', 1], [ids[0], 'org'], [ids.at(-1), '']])}
  ${pos.state === 'before' || pos.state === 'end' ? '' : `<circle class="pulse" cx="${tx}" cy="${ty}" r="10"/>`}
  <g class="trainm" transform="translate(${tx - 8} ${ty - 8})"><rect width="16" height="16" rx="5"/><path d="M5 11h6M5.5 5h5v4h-5z"/></g>
  </svg><figcaption class="small">${esc(label)}</figcaption></figure>`;
}

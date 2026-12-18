// Capa de serveis (lògica de negoci). Avui treballa amb dades simulades i localStorage;
// cada funció és asíncrona perquè es pugui substituir per una crida a una API real
// (horaris, venda, assistència, notificacions) sense canviar la interfície.
import * as AI from './ai.js';
import { st, save, udata, me } from './store.js';
import { findRoutes, STATIONS, LINES, flatStops } from './data.js';
import { uidGen, todayStr, nowMin, app } from './util.js';
import { t } from './i18n.js';

const wait = (ms = 350) => new Promise(r => setTimeout(r, ms));
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

export async function hashPw(email, pw) {
  const s = 'tothom|' + String(email).toLowerCase() + '|' + pw;
  try {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  } catch (e) { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return 'x' + h; }
}

export function notify(k, v = {}) {
  udata().notifs.unshift({ id: uidGen('n'), k, v, time: Date.now(), read: false });
  save();
}

// ---------- Autenticació simulada (només en aquest navegador) ----------
export const Auth = {
  async register({ name, email, pw }) {
    await wait();
    email = email.trim().toLowerCase();
    if (st.users.some(u => u.email === email)) throw new Error('err.exists');
    const u = { id: uidGen('u'), name: name.trim(), email, phone: '', ph: await hashPw(email, pw), created: Date.now() };
    st.users.push(u); st.session = { uid: u.id };
    notify('notif.welcome'); save(); return u;
  },
  async login({ email, pw }) {
    await wait();
    email = email.trim().toLowerCase();
    const u = st.users.find(x => x.email === email);
    if (!u || u.ph !== await hashPw(email, pw)) throw new Error('err.login');
    st.session = { uid: u.id }; save(); return u;
  },
  logout() { st.session = { uid: null }; st.journey = null; save(); },
  async recoverStart(email) {
    await wait();
    email = email.trim().toLowerCase();
    const code = String(100000 + Math.floor(Math.random() * 900000));
    // Per privacitat no es revela si el correu existeix; només es guarda el codi si hi ha compte.
    st.recovery = st.users.some(u => u.email === email) ? { email, code, exp: Date.now() + 600000 } : { email, code: null };
    save(); return code;
  },
  async recoverFinish({ code, pw }) {
    await wait();
    const r = st.recovery;
    if (!r || !r.code || r.code !== code.trim() || Date.now() > r.exp) throw new Error('err.code');
    const u = st.users.find(x => x.email === r.email);
    u.ph = await hashPw(u.email, pw); st.recovery = null; st.session = { uid: u.id }; save();
  },
  async update({ name, email, phone }) {
    await wait(200);
    const u = me(); email = email.trim().toLowerCase();
    if (st.users.some(x => x.email === email && x.id !== u.id)) throw new Error('err.exists');
    if (u.email !== email) u.ph = null; // en una app real es demanaria reconfirmar la contrasenya
    Object.assign(u, { name: name.trim(), email, phone: phone.trim() }); save();
  }
};

// ---------- Trajectes ----------
export async function search(q) {
  await wait(400);
  if (offline()) throw new Error('err.net');
  return findRoutes(q);
}
export function isFav(o, d) { return udata().favs.some(f => f.o === o && f.d === d); }
export function toggleFav(o, d) {
  const f = udata().favs, i = f.findIndex(x => x.o === o && x.d === d);
  i >= 0 ? f.splice(i, 1) : f.unshift({ o, d }); save(); return i < 0;
}
export function saveTrip(r) {
  const s = udata().saved;
  if (s.some(x => x.id === r.id)) return false;
  s.unshift(r); save(); return true;
}
export function removeSaved(id) { const s = udata().saved; s.splice(s.findIndex(x => x.id === id), 1); save(); }

// ---------- Compra simulada ----------
export async function buy(r, { fare, pax }) {
  await wait(900);
  if (!me()) throw new Error('err.auth');
  if (offline()) throw new Error('err.net');
  const id = uidGen('tk'), total = Math.round(r.price * pax * (fare === 'return' ? 1.8 : 1) * 100) / 100;
  const tk = { id, code: 'TB-' + id.slice(-6).toUpperCase(), route: r, fare, pax, total, status: 'valid', bought: Date.now() };
  const d = udata();
  d.tickets.unshift(tk);
  d.purchases.unshift({ id: 'p' + id, ticket: id, total, date: Date.now(), desc: r.o + '>' + r.d });
  notify('notif.bought', { o: STATIONS[r.o].n, d: STATIONS[r.d].n });
  save(); return tk;
}
export const ticketState = tk => tk.status === 'used' || tk.route.date < todayStr() ? 'used' : 'valid';

// ---------- Assistència ----------
export const REQ_TYPES = ['board', 'mobility', 'orient', 'transfer', 'info', 'onboard', 'customer', 'incident'];
export async function requestAssist(f) {
  await wait(500);
  if (offline()) throw new Error('err.net');
  const r = { id: uidGen('rq'), ...f, created: Date.now(), seen: 0 };
  udata().requests.unshift(r);
  notify('notif.req', { type: t('rt.' + f.type), s: STATIONS[f.station]?.n || '' });
  save(); return r;
}
// Estat simulat: rebuda → confirmada (8 s) → personal assignat (25 s) → completada
export function reqStep(r) {
  if (r.cancelled) return -1;
  if (r.done) return 3;
  const e = (Date.now() - r.created) / 1000;
  return e > 25 ? 2 : e > 8 ? 1 : 0;
}
export function cancelReq(id) { const r = udata().requests.find(x => x.id === id); if (r) { r.cancelled = true; save(); } }
export function completeReq(id) { const r = udata().requests.find(x => x.id === id); if (r) { r.done = true; save(); } }
export function checkRequests() {
  let changed = false;
  for (const r of udata().requests) {
    const s = reqStep(r);
    if (s > 0 && s > (r.seen || 0) && s < 3) {
      r.seen = s; changed = true;
      notify('notif.step' + s, { type: t('rt.' + r.type) });
      app.toast(t('notif.step' + s, { type: t('rt.' + r.type) }));
    }
  }
  if (changed) save();
  return changed;
}

// ---------- Xat simulat ----------
export async function chatSend(text) {
  st.chat.push({ me: true, text, time: Date.now() });
  save(); app.render();
  const ai = await AI.chatReply(st.chat, { lang: st.prefs.lang, easy: st.prefs.easy, lifts: Object.values(STATIONS).filter(x => x.lifts[0] < x.lifts[1]).map(x => x.n).join(', ') || 'cap' });
  if (ai) { st.chat.push({ me: false, text: ai, ai: true, time: Date.now() }); save(); return; }
  await wait(900);
  const s = text.toLowerCase();
  const k = /rampa|cadira|silla|movil|mòbil|pujar|subir/.test(s) ? 'bot.ramp'
    : /ascensor|elevador|lift/.test(s) ? 'bot.lift'
      : /perd|orient|on és|dónde|donde|sortida|salida/.test(s) ? 'bot.lost'
        : /bitllet|billete|preu|precio|compra/.test(s) ? 'bot.ticket'
          : /hola|bon dia|buenos/.test(s) ? 'bot.hi' : 'bot.default';
  st.chat.push({ me: false, k, time: Date.now() });
  save();
}

// ---------- Mode viatge ----------
export function startJourney(r) {
  st.journey = { r, i: 0, delay: 0, plat: null, log: [], started: Date.now() };
  save();
}
export function journeyStops() { return st.journey ? flatStops(st.journey.r) : []; }
export function advanceJourney() {
  const j = st.journey, s = journeyStops();
  if (!j || j.i >= s.length - 1) return null;
  j.i++;
  const cur = s[j.i], last = s.length - 1, n = STATIONS[cur.id].n;
  let a;
  if (j.i === last) a = { k: 'j.arrived', v: { s: n }, lvl: 'hi' };
  else if (cur.transfer) {
    const lg = j.r.legs[cur.transfer];
    a = { k: 'j.transferNow', v: { s: n, l: lineName(lg.line), p: j.plat || lg.platform, m: Math.max(1, lg.dep - cur.time) }, lvl: 'hi' };
  } else if (j.i === last - 1) a = { k: 'j.alightNext', v: { s: STATIONS[s[last].id].n, side: t(j.r.legs.at(-1).door === 'r' ? 'door.r' : 'door.l') }, lvl: 'hi' };
  else if (s[j.i + 1].transfer) a = { k: 'j.transferNext', v: { s: STATIONS[s[j.i + 1].id].n }, lvl: 'mid' };
  else a = { k: 'j.at', v: { s: n }, lvl: 'lo' };
  j.log.unshift({ ...a, time: Date.now() }); save();
  return a;
}
export function journeyDelay() {
  const j = st.journey; if (!j) return null;
  j.delay += 5; const a = { k: 'j.delay', v: { m: j.delay }, lvl: 'hi' };
  j.log.unshift({ ...a, time: Date.now() }); save(); return a;
}
export function journeyPlatform() {
  const j = st.journey; if (!j) return null;
  const lg = j.r.legs[j.r.legs.length > 1 ? 1 : 0];
  j.plat = (j.plat || lg.platform) % 4 + 1;
  const s = j.r.legs.length > 1 ? lg.from : lg.to;
  const a = { k: 'j.platform', v: { s: STATIONS[s].n, p: j.plat }, lvl: 'hi' };
  j.log.unshift({ ...a, time: Date.now() }); save(); return a;
}
export const lineName = l => LINES[l]?.name || l;

export async function quickHelp() {
  const s = journeyStops(), j = st.journey;
  const at = j ? s[Math.min(j.i + 1, s.length - 1)].id : 'sants';
  const m = nowMin();
  return requestAssist({ type: 'onboard', station: at, date: todayStr(), time: String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'), notes: t('req.fromJourney'), contact: 'chat' });
}

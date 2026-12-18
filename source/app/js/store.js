// Estat de l'aplicació i persistència local (localStorage).
// Models: User, Prefs, Ticket, Purchase, AssistRequest, Notification, SavedTrip, Fav, Journey.
import { findRoutes } from './data.js';
import { todayStr, addDays } from './util.js';

const KEY = 'tothom-demo-v1', PKEY = 'tothom-prefs-v2';

export const DEF_PREFS = {
  lang: 'ca', text: 115, contrast: false, theme: 'auto', easy: false, simple: false, big: true,
  tts: false, picto: true, motion: false, aVisual: true, aSound: false, aVib: false, autoAssist: false, needs: []
};

export let st = null;

const emptyData = () => ({ tickets: [], purchases: [], requests: [], favs: [], saved: [], notifs: [], trips: [] });

function seed() {
  const today = todayStr(), y = addDays(today, -3), tm = addDays(today, 1);
  const past = findRoutes({ o: 'sants', d: 'granollers', date: y, time: 540 }).find(r => r.status.k !== 'cancel');
  const past2 = findRoutes({ o: 'aeroport', d: 'pcat', date: addDays(today, -10), time: 1080 }).find(r => r.status.k !== 'cancel');
  const next = findRoutes({ o: 'sants', d: 'granollers', date: tm, time: 510 }).find(r => r.status.k !== 'cancel');
  const tk = (r, id, status) => ({ id, code: 'TB-' + id.slice(-6).toUpperCase(), route: r, fare: 'single', pax: 1,
    total: r.price, status, bought: Date.now() - 86400000 * 4 });
  const t1 = tk(past, 'tk_seed_a7k2q9', 'used'), t2 = tk(past2, 'tk_seed_b3m8x1', 'used'), t3 = tk(next, 'tk_seed_c5p4r7', 'valid');
  const demo = { ...emptyData() };
  demo.tickets = [t3, t1, t2];
  demo.purchases = [t3, t1, t2].map(t => ({ id: 'p' + t.id, ticket: t.id, total: t.total, date: t.bought, desc: t.route.o + '>' + t.route.d }));
  demo.requests = [{ id: 'rq_seed1', type: 'board', station: 'sants', date: y, time: '09:00', notes: '', contact: 'chat',
    created: Date.now() - 86400000 * 3, done: true, seen: 3 }];
  demo.favs = [{ o: 'sants', d: 'granollers' }, { o: 'aeroport', d: 'pcat' }];
  demo.notifs = [
    { id: 'n1', k: 'notif.welcome', v: {}, time: Date.now() - 86400000 * 5, read: true },
    { id: 'n2', k: 'notif.lift', v: { s: 'Sant Andreu' }, time: Date.now() - 3600000, read: false }
  ];
  return {
    v: 2, welcomed: false,
    prefs: { ...DEF_PREFS },
    users: [],
    session: { uid: null },
    data: { guest: { ...emptyData(), requests: demo.requests, favs: demo.favs } },
    search: { o: 'sants', d: 'granollers', date: today, time: null, f: {} },
    results: [], sel: null, journey: null, chat: [], recovery: null, reqDraft: null
  };
}

export function load() {
  try { st = JSON.parse(localStorage.getItem(KEY)); } catch (e) { st = null; }
  if (!st || st.v !== 2) st = seed();
  let p = null;
  try { p = JSON.parse(localStorage.getItem(PKEY)); } catch (e) { }
  st.prefs = { ...DEF_PREFS, ...(st.prefs || {}), ...(p || {}) };
  if (!st.search.date || st.search.date < todayStr()) st.search.date = todayStr();
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(st)); localStorage.setItem(PKEY, JSON.stringify(st.prefs)); } catch (e) { }
}

export function resetAll() { const prefs = st.prefs; st = seed(); st.prefs = prefs; st.welcomed = true; save(); }

export const uid = () => st.session.uid;
export const me = () => st.users.find(u => u.id === st.session.uid) || null;
export function udata() { const k = uid() || 'guest'; return st.data[k] || (st.data[k] = emptyData()); }

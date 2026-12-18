// Interfície: vistes (cadenes HTML), accions i formularis.
import { t, getLang, LANGS, LANG_NAMES, LOCALE } from './i18n.js';
import { st, save, me, udata, uid, DEF_PREFS, resetAll } from './store.js';
import { STATIONS, LINES, LINE_STATUS, stationList, fmt, stepFree, servicesOf, flatStops, hash, trainRun, trainPos } from './data.js';
import * as API from './services.js';
import { icon } from './icons.js';
import { routeMap, trackMap } from './map.js';
import * as AI from './ai.js';
const PH = n => `<img class="ph" src="img/${n}.jpg" alt="" loading="lazy" decoding="async">`;
export const CREDITS = [['portada', 'Barcelona Rodalies Renfe 450-451 003C 03', 'Ad Meskens', 'Barcelona_Rodalies_Renfe_450-451_003C_03.jpg'], ['franca', 'Estació de França 2023 9', 'Smiley.toerist', 'Estació_de_França_2023_9.jpg'], ['estacio', 'Estación de Francia, juliol 2020', 'Robot8A', 'Estación_de_Francia,_Julio_2020_14_17_14_998000.jpeg'], ['andana', 'Estació de Passeig de Gràcia 2018', '9pm', 'Estació_de_tren_de_Passeig_de_Gràcia_02_2018.jpg'], ['interior', 'Interior S450', 'SerrgioFdezz', 'Interior_S450_A.jpg'], ['desti', 'Estació de Centelles', 'Enric', '001_Estació_de_Centelles.jpg']];
import { esc, todayStr, addDays, nowMin, parseTime, go, app } from './util.js';

export const ui = { aiOn: false, plan: null, planBusy: false, autoReq: null, easyTxt: null, listening: false, loading: false, err: null, busy: false, errs: {}, recStep: 1, recCode: null, reqHighlight: null, call: null, typing: false, lastAlert: null };

// ---------- helpers ----------
const S = id => STATIONS[id]?.n || '';
const money = n => new Intl.NumberFormat(LOCALE[getLang()], { style: 'currency', currency: 'EUR' }).format(n);
const fdate = (ds, long) => { const [y, m, d] = ds.split('-').map(Number); return new Intl.DateTimeFormat(LOCALE[getLang()], long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(y, m - 1, d)); };
const dayLabel = ds => ds === todayStr() ? t('today') : ds === addDays(todayStr(), 1) ? t('tomorrow') : fdate(ds);
const ftime = ms => new Intl.DateTimeFormat(LOCALE[getLang()], { hour: '2-digit', minute: '2-digit', day: 'numeric', month: 'short' }).format(new Date(ms));
const lb = l => `<span class="lb" style="--c:${LINES[l].color};--ci:${LINES[l].ink}">${LINES[l].name}</span>`;
const h1 = (txt, back) => `${back ? `<a class="backl" href="#${back}">${icon('back')}<span>${t('back')}</span></a>` : ''}<h1 tabindex="-1" id="ptitle">${txt}</h1>`;
const errMsg = k => ui.errs[k] ? `<p class="err" id="e-${k}">${icon('alert')}${t(ui.errs[k])}</p>` : '';
const inv = k => ui.errs[k] ? `aria-invalid="true" aria-describedby="e-${k}"` : '';
const stSel = (id, val, label, extra = '') => `<label class="fld" for="${id}"><span>${label}</span>
  <select id="${id}" name="${id}" ${inv(id)} ${extra}><option value="">${t('choose')}</option>${stationList().map(s => `<option value="${s.id}" ${s.id === val ? 'selected' : ''}>${esc(s.n)}</option>`).join('')}</select></label>${errMsg(id)}`;
const status = s => s.k === 'ok' ? `<span class="pill ok">${icon('check')}${t('st.ok')}</span>`
  : s.k === 'delay' ? `<span class="pill warn">${icon('clock')}${t('st.delay', { m: s.m })}</span>`
    : `<span class="pill bad">${icon('close')}${t('st.cancel')}</span>`;
const accChips = r => [
  r.acc.stepFree ? ['ok', 'lift', 'acc.stepfree'] : ['warn', 'alert', 'acc.nostep'],
  r.acc.lowFloor ? ['ok', 'wheel', 'acc.lowfloor'] : ['warn', 'alert', 'acc.step'],
  r.acc.assist ? ['ok', 'assist', 'acc.assist'] : ['mut', 'info', 'acc.noassist']
].map(([c, i, k]) => `<span class="chip ${c}">${icon(i)}${t(k)}</span>`).join('');
const stationAcc = id => {
  const s = STATIONS[id], [w, tt] = s.lifts;
  return `<ul class="acc">
   <li>${icon('lift')}${tt === 0 ? `<b class="t-warn">${t('acc.nolift')}</b>` : w === tt ? t('acc.lifts', { w, t: tt }) : `<b class="t-warn">${t('acc.lifts', { w, t: tt })}</b>`}</li>
   <li>${icon(stepFree(id) ? 'check' : 'alert')}${stepFree(id) ? t('acc.stepfree') : `<b class="t-warn">${t('acc.nostep')}</b>`}</li>
   <li>${icon('assist')}${s.assist ? t('acc.point') : t('acc.nopoint')}</li></ul>`;
};
const qr = seed => {
  let o = '', h = hash(seed);
  const rnd = () => (h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296;
  const fin = (x, y) => `<rect x="${x}" y="${y}" width="7" height="7"/><rect x="${x + 1}" y="${y + 1}" width="5" height="5" fill="#fff"/><rect x="${x + 2}" y="${y + 2}" width="3" height="3"/>`;
  for (let y = 0; y < 25; y++) for (let x = 0; x < 25; x++) { if ((x < 8 && y < 8) || (x > 16 && y < 8) || (x < 8 && y > 16)) continue; if (rnd() > .5) o += `<rect x="${x}" y="${y}" width="1" height="1"/>`; }
  return `<svg class="qr" viewBox="-2 -2 29 29" role="img" aria-label="${t('tk.code')}"><rect x="-2" y="-2" width="29" height="29" fill="#fff"/>${o}${fin(0, 0)}${fin(18, 0)}${fin(0, 18)}</svg>`;
};
const empty = (ic, title, body, act = '') => `<div class="empty">${icon(ic)}<p><b>${title}</b><br>${body}</p>${act}</div>`;
const unread = () => udata().notifs.filter(n => !n.read).length;
export const badgeCount = unread;
const upcoming = () => udata().tickets.filter(tk => API.ticketState(tk) === 'valid').sort((a, b) => (a.route.date + fmt(a.route.dep)).localeCompare(b.route.date + fmt(b.route.dep)));
const reqStepLabel = r => { const s = API.reqStep(r); return s < 0 ? `<span class="pill mut">${icon('close')}${t('req.cancelled')}</span>` : `<span class="pill ${s === 3 ? 'ok' : 'info'}">${icon(s === 3 ? 'check' : 'clock')}${t('req.s' + s)}</span>`; };

function optBadges(r, list) {
  const ok = list.filter(x => x.status.k !== 'cancel'), b = [];
  if (!ok.length || r.status.k === 'cancel') return '';
  if (r === ok.reduce((a, x) => x.arr + (x.status.m || 0) < a.arr + (a.status.m || 0) ? x : a)) b.push(['fast', 'clock']);
  const sc = x => (x.acc.stepFree ? 2 : 0) + (x.acc.lowFloor ? 1 : 0) + (x.acc.assist ? 1 : 0) - x.transfers;
  const best = Math.max(...ok.map(sc)); if (sc(r) === best && ok.find(x => sc(x) === best) === r) b.push(['acc', 'a11y']);
  return b.length ? `<span class="obad">${b.map(([k, i]) => `<span class="ob ob-${k}">${icon(i, false)}${t('r.b.' + k)}</span>`).join('')}</span>` : '';
}
function optCard(r, list) {
  const leaves = r.date === todayStr() ? r.dep + (r.status.m || 0) - nowMin() : null;
  return `<li class="opt card ${r.status.k === 'cancel' ? 'cx' : ''}">
   <button class="tc plain" data-act="open" data-id="${esc(r.id)}">${optBadges(r, list)}
    <span class="ot"><b>${fmt(r.dep + (r.status.m || 0))} – ${fmt(r.arr + (r.status.m || 0))}</b><span class="od">${t('min', { m: r.dur })}</span></span>
    <span class="tc-l">${r.legs.map(l => lb(l.line)).join('<span class="arr" aria-hidden="true">›</span>')}${r.transfers ? `<span class="small">${t('r.transfers', { n: r.transfers })}</span>` : `<span class="small">${t('r.direct')}</span>`}</span>
    <span class="tc-s">${status(r.status)}${accSum(r)}<span class="small">${money(r.price)}</span></span>
    ${leaves != null && leaves >= 0 && leaves < 90 && r.status.k !== 'cancel' ? `<span class="leaves">${t('r.leavesIn', { m: leaves, s: S(r.o) })}</span>` : ''}</button>
   ${r.status.k === 'cancel' ? '' : `<button class="btn sec trk" data-act="track" data-id="${esc(r.id)}">${icon('navigation')}${t('tr.btn')}</button>`}</li>`;
}
function tripCard(r, od = true) {
  return `<span class="bp"><span class="bp-e"><b>${fmt(r.dep)}</b>${od ? `<small>${esc(S(r.o))}</small>` : ''}</span>
   <span class="bp-m" aria-hidden="true"><span class="bp-d">${t('min', { m: r.dur })}</span><span class="bp-l">${r.legs.map(() => '<i></i>').join('')}</span><span class="bp-x">${r.transfers ? t('r.transfers', { n: r.transfers }) : t('r.direct')}</span></span>
   <span class="bp-e r"><b>${fmt(r.arr + (r.status.m || 0))}</b>${od ? `<small>${esc(S(r.d))}</small>` : ''}</span></span>
   <span class="sr">${t('min', { m: r.dur })}, ${r.transfers ? t('r.transfers', { n: r.transfers }) : t('r.direct')}</span>
   <span class="tc-l">${r.legs.map(l => lb(l.line)).join(icon('transfer'))}</span>`;
}
const accSum = r => `<span class="ibs">${[[r.acc.stepFree, 'lift', r.acc.stepFree ? 'acc.stepfree' : 'acc.nostep'], [r.acc.lowFloor, 'wheel', r.acc.lowFloor ? 'acc.lowfloor' : 'acc.step'], [r.acc.assist, 'assist', r.acc.assist ? 'acc.assist' : 'acc.noassist']].map(([ok, i, k]) => `<span class="ib-s ${ok ? 'ok' : 'no'}" role="img" aria-label="${t(k)}" title="${t(k)}">${icon(i, false)}${ok ? '' : '<i aria-hidden="true">!</i>'}</span>`).join('')}</span>`;

// ---------- VISTES ----------
export const V = {};

V.benvinguda = () => `<div class="welcome">
  <div class="hero" aria-hidden="true">${heroArt}${PH('portada')}<span class="hero-tag">${icon('a11y', false)}${t('w.tag')}</span></div>
  <h1 tabindex="-1" id="ptitle">${t('w.title')}</h1>
  <p class="lead">${t('w.lead')}</p>
  <div class="stack">
    <button class="btn" data-act="guest">${t('w.start')}</button>
  </div>
  <div class="langs" role="group" aria-label="${t('a.lang')}">${LANGS.map(l => `<button class="chipb" data-act="lang" data-v="${l}" aria-pressed="${st.prefs.lang === l}" lang="${l}">${LANG_NAMES[l]}</button>`).join('')}</div>
  <p class="small">${t('w.a11yHint')}</p>
</div>`;

V.inici = () => {
  const u = null;
  const lifts = Object.keys(STATIONS).filter(id => STATIONS[id].lifts[0] < STATIONS[id].lifts[1]);
  const lines = Object.keys(LINES).filter(l => LINE_STATUS[l].k !== 'ok');
  return `<section class="heroband"><div class="hb-in"><p class="hb-date">${fdate(todayStr(), true)}</p>
    <h1 tabindex="-1" id="ptitle">${u ? t('h.hi', { n: esc(u.name.split(' ')[0]) }) : t('h.hiGuest')}</h1><p class="hb-sub">${t('h.where')}</p></div>${bandArt}</section>
  ${aiBox()}
  <form class="card search" data-form="quick" novalidate><h2 class="small-h">${t('ai.orPick')}</h2>
    <div class="od">${stSel('o', st.search.o, t('s.from'))}<button type="button" class="swap" data-act="swap" aria-label="${t('s.swap')}">${icon('swap')}</button>${stSel('d', st.search.d, t('s.to'))}</div>
    <button class="btn">${icon('search')}${t('s.go')}</button>
  </form>
  ${st.journey ? `<section class="card next"><h2>${t('j.ongoing')}</h2><a class="btn" href="#mode-viatge">${icon('play')}${t('j.resume')}</a></section>` : ''}
  ${udata().favs.length ? `<section class="favq"><h2>${t('h.favs')}</h2><div class="favq-l">${udata().favs.map(f => `<button class="favb" data-act="favgo" data-o="${f.o}" data-d="${f.d}">${icon('star', false)}<span>${esc(S(f.o))} <span aria-hidden="true">→</span><span class="sr">${t('s.to')}</span> ${esc(S(f.d))}</span>${icon('arrow', false)}</button>`).join('')}</div></section>` : ''}
  <a class="phcard hlink" href="#assistencia">${PH('andana')}<span class="phc-t"><span class="ic-c">${icon('assist', false)}</span><span><b>${t('h.help')}</b><span>${t('h.helpSub')}</span></span>${icon('arrow', false)}</span></a>
  <details class="more sec"><summary>${icon('train')}${t('h.status')}<span class="pill ${lines.length || lifts.length ? 'warn' : 'ok'}">${t('h.nAlerts', { n: lines.length + lifts.length })}</span></summary>
    <ul class="alerts">${lines.map(l => `<li>${lb(l)}<span>${t('st.delay', { m: LINE_STATUS[l].m })}. ${t('h.works')}</span></li>`).join('')}
    ${lifts.map(id => `<li>${icon('lift')}<span><b>${esc(S(id))}</b>: ${STATIONS[id].lifts[0] === 0 ? t('al.noLift') : t('al.someLift', { w: STATIONS[id].lifts[0], t: STATIONS[id].lifts[1] })}</span></li>`).join('')}</ul></details>`;
};

V.viatges = () => {
  const s = st.search, f = s.f || {}, d = udata();
  return `${h1(t('nav.trips'))}
  <form class="card search" data-form="search" novalidate>
    <div class="od">${stSel('o', s.o, t('s.from'))}<button type="button" class="swap" data-act="swap" aria-label="${t('s.swap')}">${icon('swap')}</button>${stSel('d', s.d, t('s.to'))}</div>
    <div class="row2">
      <label class="fld" for="date"><span>${t('s.date')}</span><input type="date" id="date" name="date" min="${todayStr()}" value="${s.date}" ${inv('date')}></label>
      <label class="fld" for="time"><span>${t('s.time')}</span><input type="time" id="time" name="time" value="${s.time != null ? fmt(s.time) : fmt(nowMin())}"></label>
    </div>${errMsg('date')}
    <details class="opt" ${Object.values(f).some(Boolean) ? 'open' : ''}><summary>${t('s.prefs')}</summary>
      ${[['stepfree', 'f.stepfree'], ['lowfloor', 'f.lowfloor'], ['assist', 'f.assist'], ['direct', 'f.direct']].map(([k, l]) => `<label class="ck"><input type="checkbox" id="f_${k}" name="f_${k}" ${f[k] ? 'checked' : ''}><span>${t(l)}</span></label>`).join('')}
    </details>
    <button class="btn">${icon('search')}${t('s.go')}</button>
  </form>
  ${d.favs.length ? `<section class="sec"><h2>${t('fav.title')}</h2><div class="favs">${d.favs.map(x => `<button class="chipb" data-act="usefav" data-o="${x.o}" data-d="${x.d}">${icon('star')}${esc(S(x.o))} → ${esc(S(x.d))}</button>`).join('')}</div></section>` : ''}`;
};

V.resultats = () => {
  const s = st.search, f = s.f || {};
  if (ui.loading) return `${h1(t('r.title'), 'viatges')}<p role="status" class="loading">${t('loading')}</p>${'<div class="card skel"></div>'.repeat(3)}`;
  if (ui.err) return `${h1(t('r.title'), 'viatges')}<div class="banner bad" role="alert">${icon('alert')}<p>${t(ui.err)}</p></div><button class="btn" data-act="retry">${t('retry')}</button>`;
  let list = st.results.filter(r => (!f.stepfree || r.acc.stepFree) && (!f.lowfloor || r.acc.lowFloor) && (!f.assist || r.acc.assist) && (!f.direct || r.transfers === 0));
  // Opcions per tipus de línia (combinació de línies), la més ràpida primer
  const combos = [...list.reduce((m, r) => { const c = m.get(r.combo); if (!c || r.dur < c.dur) m.set(r.combo, r); return m; }, new Map()).values()].sort((a, b) => a.dur - b.dur);
  if (s.combo && !combos.some(c => c.combo === s.combo)) s.combo = null;
  if (s.combo) list = list.filter(r => r.combo === s.combo);
  if (s.sort === 'dur') list = [...list].sort((a, b) => a.dur - b.dur);
  const fl = [['stepfree', 'f.stepfree'], ['lowfloor', 'f.lowfloor'], ['assist', 'f.assist'], ['direct', 'f.direct']];
  return `${h1(`${esc(S(s.o))} → ${esc(S(s.d))}`, 'viatges')}
  <p class="small">${dayLabel(s.date)} · ${t('r.from', { h: fmt(s.time ?? nowMin()) })}</p>
  <div class="filters sec" role="group" aria-label="${t('r.filters')}">${fl.map(([k, l]) => `<button class="chipb" data-act="filter" data-k="${k}" aria-pressed="${!!f[k]}">${t(l)}</button>`).join('')}
   <label class="sort">${t('r.sort')} <select id="sort" data-act="sort"><option value="dep">${t('r.sortDep')}</option><option value="dur" ${s.sort === 'dur' ? 'selected' : ''}>${t('r.sortDur')}</option></select></label></div>
  <p class="small" role="status">${t('r.count', { n: list.length })}</p>
  <details class="legend"><summary>${icon('info', false)}${t('r.legend')}</summary><ul>${[['lift', 'acc.stepfree'], ['wheel', 'acc.lowfloor'], ['assist', 'acc.assist']].map(([i, k]) => `<li><span class="ib-s ok" aria-hidden="true">${icon(i, false)}</span>${t(k)}</li>`).join('')}<li><span class="ib-s no" aria-hidden="true">${icon('lift', false)}<i>!</i></span>${t('r.legendNo')}</li></ul></details>
  ${ui.aiSay ? `<p class="banner info aisaid">${icon('sparkle')}<span>${esc(ui.aiSay)}</span></p>` : ''}
  ${combos.length > 1 ? `<section class="combos sec" aria-labelledby="cmb-h"><h2 id="cmb-h" class="small-h">${t('r.howGo')}</h2><div class="cmb-l" role="group" aria-label="${t('r.howGo')}">
   <button class="cmb" data-act="combo" data-c="" aria-pressed="${!s.combo}"><b>${t('r.allOpts')}</b><span class="small">${t('r.nOpts', { n: combos.length })}</span></button>
   ${combos.map(c => `<button class="cmb" data-act="combo" data-c="${esc(c.combo)}" aria-pressed="${s.combo === c.combo}"><span class="cmb-ls">${c.legs.map(l => lb(l.line)).join('<span class="arr" aria-hidden="true">›</span>')}</span><span class="small">${t('min', { m: c.dur })} · ${c.transfers ? t('r.transfers', { n: c.transfers }) : t('r.direct')}</span></button>`).join('')}
  </div></section>` : ''}
  ${list.length ? `<ul class="list opts">${list.slice(0, ui.showAll ? 99 : 5).map(r => optCard(r, list)).join('')}</ul>
  ${list.length > 5 && !ui.showAll ? `<button class="btn ghost" data-act="showall">${t('r.more', { n: list.length - 5 })}</button>` : ''}`
      : empty('search', t('r.none'), t('r.noneSub'), Object.values(f).some(Boolean) ? `<button class="btn sec" data-act="clearf">${t('r.clear')}</button>` : '')}
  <p class="small">${t('r.note')}</p>`;
};

V.detall = () => {
  const r = st.sel;
  if (!r) return `${h1(t('d.title'), 'viatges')}${empty('route', t('d.none'), '', `<a class="btn" href="#viatges">${t('s.go')}</a>`)}`;
  const stops = flatStops(r), fav = API.isFav(r.o, r.d), issues = [];
  if (r.status.k === 'delay') issues.push(t('st.delay', { m: r.status.m }));
  if (r.status.k === 'cancel') issues.push(t('d.cancelled'));
  [r.o, r.d, ...r.legs.slice(1).map(l => l.from)].forEach(id => { if (!stepFree(id)) issues.push(`${S(id)}: ${STATIONS[id].lifts[1] ? t('acc.lifts', { w: STATIONS[id].lifts[0], t: STATIONS[id].lifts[1] }) : t('acc.nolift')}`); });
  return `${h1(`${esc(S(r.o))} → ${esc(S(r.d))}`, 'resultats')}
  <p class="small">${dayLabel(r.date)} · ${fmt(r.dep)} → ${fmt(r.arr)} · ${r.transfers ? t('r.transfers', { n: r.transfers }) : t('r.direct')}</p>
  <div class="card"><span class="tc-s">${status(r.status)}<b>${money(r.price)}</b><span class="small">${t('d.priceNote')}</span></span>
   ${ui.planAssist && r.status.k !== 'cancel' ? `<button class="btn" data-act="quickassist">${icon('assist')}${t('ai.assistNow', { s: S(r.o) })}</button>` : ''}
   <button class="btn ${ui.planAssist ? 'sec' : ''}" data-act="track" data-id="${esc(r.id)}" ${r.status.k === 'cancel' ? 'disabled' : ''}>${icon('navigation')}${t('tr.btn')}</button>
   <button class="btn sec" data-act="trynow" ${r.status.k === 'cancel' ? 'disabled' : ''}>${icon('play')}${t('j.start')}</button>
   <div class="row2"><button class="btn sec" data-act="assistFor">${icon('assist')}${t('d.assist')}</button>
    <button class="btn sec" data-act="fav" aria-pressed="${fav}">${icon('star')}${fav ? t('d.unfav') : t('d.fav')}</button></div></div>
  ${ui.autoReq && ui.autoReq.route === r ? `<div class="banner ok" role="status">${icon('sparkle')}<span>${t('ai.autoReq', { s: S(ui.autoReq.station), h: ui.autoReq.time })} <a href="#assistencia">${t('req.see')}</a></span></div>` : ''}
  ${issues.length ? `<div class="banner warn" role="note">${icon('alert')}<div><b>${t('d.issues')}</b><ul>${issues.map(i => `<li>${esc(i)}</li>`).join('')}</ul>${ui.aiOn ? `<button class="linkb" data-act="easy" data-txt="${esc(issues.join('. '))}">${icon('sparkle', false)}${t('ai.easy')}</button>` : ''}${ui.easyTxt ? `<p class="easyout" aria-live="polite">${esc(ui.easyTxt)}</p>` : ''}</div></div>` : ''}
  <section class="card mapc"><h2>${icon('pin')}${t('d.map')}</h2>${routeMap(r, null, t('map.label', { o: S(r.o), d: S(r.d), v: r.transfers ? t('map.via', { s: r.legs.slice(1).map(l => S(l.from)).join(', ') }) : '' }), true)}</section>
  <h2>${icon('route')}${t('d.route')}</h2>
  <ol class="tl">${stops.map((s, k) => {
    const first = k === 0, last = k === stops.length - 1, lg = r.legs[s.leg];
    return `<li class="${first || last || s.transfer ? 'key' : ''}"><span class="tm">${fmt(s.time)}</span><span class="dt" style="--c:${LINES[lg.line].color}"></span>
     <span class="nm"><b>${esc(S(s.id))}</b>${first ? `<span class="small">${lb(lg.line)} ${t('tk.platform', { p: lg.platform })} · ${t(lg.lowFloor ? 'acc.lowfloor' : 'acc.step')}</span>` : ''}
     ${s.transfer ? `<span class="xfer">${icon('transfer')}${t('d.transfer', { l: API.lineName(r.legs[s.transfer].line), p: r.legs[s.transfer].platform, h: fmt(s.dep2), m: s.dep2 - s.time })}</span>` : ''}
     ${last ? `<span class="small">${t('d.doors', { side: t(lg.door === 'r' ? 'door.r' : 'door.l') })}</span>` : ''}</span></li>`;
  }).join('')}</ol>
  <details class="more"><summary>${icon('a11y')}${t('d.acc')}</summary>
   <div class="phw">${PH('estacio')}</div>
   ${[r.o, ...r.legs.slice(1).map(l => l.from), r.d].map(id => `<h3>${esc(S(id))}</h3>${stationAcc(id)}`).join('')}</details>
  <details class="more"><summary>${icon('train')}${t('d.services')}</summary>
   <div class="phw">${PH('interior')}</div><ul class="svg-grid">${[...new Set(r.legs.flatMap(servicesOf))].map(s => `<li>${icon({ wheel: 'wheel', pram: 'bag', bike: 'bike', screens: 'eye', audio: 'speaker', ac: 'snow' }[s], false)}<span>${t('sv.' + s)}</span></li>`).join('')}</ul></details>
  <details class="more"><summary>${icon('pin')}${t('d.orient')}</summary>
   <ol class="steps"><li>${t('o.1', { s: S(r.o), p: r.legs[0].platform })}</li><li>${t(stepFree(r.o) ? 'o.2lift' : 'o.2nolift')}</li>
   <li>${t('o.3')}</li>${r.transfers ? `<li>${t('o.4', { s: S(r.legs[1].from), p: r.legs[1].platform })}</li>` : ''}<li>${t('o.5', { s: S(r.d), side: t(r.legs.at(-1).door === 'r' ? 'door.r' : 'door.l') })}</li></ol></details>`;
};

V.segueix = () => {
  const r = st.track?.r;
  if (!r) return `${h1(t('tr.title'), 'viatges')}${empty('train', t('tr.none'), '', `<a class="btn" href="#viatges">${t('s.go')}</a>`)}`;
  const lg = r.legs[0], delay = r.status.m || 0, run = trainRun(lg, delay), now = trackNow(), pos = trainPos(run, now);
  const mineK = run.findIndex(x => x.id === lg.from), mine = run[mineK], dest = run.at(-1);
  const toMine = Math.round(mine.time - now), toDest = Math.round(dest.time - now);
  const where = pos.state === 'before' ? t('tr.notYet', { s: S(run[0].id), h: fmt(run[0].time) })
    : pos.state === 'end' ? t('tr.ended', { s: S(dest.id) })
      : pos.state === 'at' ? t('tr.at', { s: S(run[pos.k].id) }) : t('tr.between', { a: S(run[pos.k].id), b: S(run[pos.k + 1].id) });
  const big = toMine > 0 ? `<p class="lab">${t('tr.arrivesMine', { s: S(mine.id) })}</p><p class="huge">${toMine < 1 ? t('tr.now') : t('min', { m: toMine })}</p>`
    : toDest > 0 ? `<p class="lab">${t('tr.arrivesDest', { s: S(dest.id) })}</p><p class="huge">${t('min', { m: toDest })}</p>`
      : `<p class="huge">${t('tr.arrived')}</p>`;
  return `${h1(t('tr.title'), 'detall')}
  ${st.track.sim ? `<p class="banner info">${icon('info')}<span>${t('tr.sim', { d: dayLabel(r.date) })}</span></p>` : ''}
  <section class="card jhero trk-h" aria-live="polite"><p class="small">${lb(lg.line)} ${t('tr.towards', { s: S(LINES[lg.line].stops[LINES[lg.line].stops.indexOf(lg.from) < LINES[lg.line].stops.indexOf(lg.to) ? LINES[lg.line].stops.length - 1 : 0]) })}</p>
   ${big}<p class="bigp">${icon('train')}${where}</p>
   <div class="kv">${delay ? `<span class="pill warn">${icon('clock')}${t('st.delay', { m: delay })}</span>` : `<span class="pill ok">${icon('check')}${t('st.ok')}</span>`}<span class="small">${t('tr.updated', { h: fmt(Math.floor(now)) })}</span></div></section>
  <section class="card mapc">${trackMap(run, LINES[lg.line].color, pos, lg.from, where)}</section>
  <ol class="tl trk-l">${run.map((x, k) => `<li class="${k < pos.k || (k === pos.k && pos.state !== 'before' && pos.f > 0) ? 'past' : ''} ${x.id === lg.from ? 'key now' : ''} ${k === run.length - 1 ? 'key' : ''}">
    <span class="tm">${fmt(x.time)}</span><span class="dt" style="--c:${LINES[lg.line].color}"></span>
    <span class="nm">${x.id === lg.from ? `<b>${esc(S(x.id))}</b> <span class="tag">${t('tr.yourStop')}</span>` : esc(S(x.id))}${k === pos.k && pos.state !== 'end' ? `<span class="trk-here">${icon('train', false)}${pos.state === 'before' ? t('tr.waiting') : pos.state === 'at' ? t('tr.atShort') : t('tr.leftShort')}</span>` : ''}</span></li>`).join('')}</ol>
  <div class="row2"><button class="btn sec" data-act="tracksim">${icon('clock')}${t('tr.plus')}</button><button class="btn" data-act="trynow2">${icon('play')}${t('j.start')}</button></div>`;
};
function trackNow() { const tr = st.track; return tr.base + (Date.now() - tr.t0) / 60000 + (tr.off || 0); }

V['mode-viatge'] = () => {
  const j = st.journey;
  if (!j) {
    const up = [];
    return `${h1(t('j.title'))}${empty('train', t('j.none'), t('j.noneSub'))}
    <div class="stack">${up.slice(0, 2).map(tk => `<button class="btn sec" data-act="journey" data-tk="${tk.id}">${icon('play')}${esc(S(tk.route.o))} → ${esc(S(tk.route.d))} · ${dayLabel(tk.route.date)}</button>`).join('')}
    <button class="btn" data-act="example">${icon('play')}${t('j.example')}</button></div>`;
  }
  const s = API.journeyStops(), cur = s[j.i], last = s.length - 1, nx = s[j.i + 1], dest = s[last];
  const done = j.i === last, eta = dest.time - cur.time + j.delay;
  let ins;
  if (done) ins = t('j.insArrived', { side: t(j.r.legs.at(-1).door === 'r' ? 'door.r' : 'door.l'), exit: t(stepFree(dest.id) ? 'j.exitLift' : 'j.exitNoLift') });
  else if (cur.transfer && j.i > 0) ins = t('j.transferNow', { s: S(cur.id), l: API.lineName(j.r.legs[cur.transfer].line), p: j.plat || j.r.legs[cur.transfer].platform, m: Math.max(1, cur.dep2 - cur.time) });
  else if (j.i === last - 1) ins = t('j.alightNext', { s: S(dest.id), side: t(j.r.legs.at(-1).door === 'r' ? 'door.r' : 'door.l') });
  else if (nx.transfer) ins = t('j.transferNext', { s: S(nx.id) });
  else ins = t('j.stay', { n: last - j.i });
  const la = j.log[0];
  return `${h1(t('j.title'))}
  ${la && la.lvl !== 'lo' && Date.now() - la.time < 60000 ? `<div class="banner ${la.lvl === 'hi' ? 'hi' : 'info'} ${st.prefs.aVisual ? 'flash' : ''}" role="alert">${icon(la.k === 'j.delay' ? 'clock' : la.k === 'j.arrived' ? 'check' : 'alert')}<p><b>${t(la.k, la.v)}</b></p></div>` : ''}
  <section class="card jm jhero">
    <p class="small">${lb(j.r.legs[cur.leg].line)} ${esc(S(j.r.o))} → ${esc(S(j.r.d))}</p>
    <div class="jprog" role="img" aria-label="${t('j.stay', { n: last - j.i })}">${s.map((x, k) => `<i class="${k < j.i ? 'p' : k === j.i ? 'c' : ''} ${x.transfer ? 'x' : ''} ${k === last ? 'd' : ''}"></i>`).join('')}</div>
    <p class="lab">${done ? t('j.arrivedAt') : j.i === 0 ? t('j.departFrom') : t('j.now')}</p>
    <p class="huge">${esc(S(cur.id))}</p>
    ${done ? '' : `<p class="lab">${t('j.next')}</p><p class="big">${esc(S(nx.id))}</p>`}
    <div class="kv"><span>${icon('clock')}<b>${done ? '0' : eta}</b> ${t('j.minToDest')}</span>${j.delay ? `<span class="pill warn">${icon('clock')}${t('st.delay', { m: j.delay })}</span>` : `<span class="pill ok">${icon('check')}${t('st.ok')}</span>`}</div>
    <div class="ins" aria-live="polite"><p class="small">${t('j.whatNow')}</p><p class="bigp">${ins}</p></div>
  </section>
  <button class="btn help" data-act="quickhelp">${icon('assist')}${t('j.help')}</button>
  <section class="card mapc">${routeMap(j.r, cur.id, t('map.now', { s: S(cur.id), d: S(dest.id) }), true)}</section>
  ${ui.lastReq ? `<p class="banner ok" role="status">${icon('check')}<span>${t('j.helpSent')} <a href="#assistencia">${t('req.see')}</a></span></p>` : ''}
  <details class="more sec"><summary>${icon('route')}${t('j.all')}</summary>
   <ol class="tl">${s.map((x, k) => `<li class="${k === j.i ? 'key now' : k < j.i ? 'past' : ''}"><span class="tm">${fmt(x.time + (k > j.i ? j.delay : 0))}</span><span class="dt" style="--c:${LINES[j.r.legs[x.leg].line].color}"></span><span class="nm">${k === j.i ? `<b>${esc(S(x.id))}</b> <span class="tag">${t('j.youHere')}</span>` : esc(S(x.id))}</span></li>`).join('')}</ol></details>
  <section class="sim" aria-label="${t('sim.title')}"><p class="small"><b>${t('sim.title')}</b> · ${t('sim.sub')}</p>
   <div class="simg"><button class="btn sec" data-act="jadv" ${done ? 'disabled' : ''}>${icon('arrow')}${t('sim.adv')}</button><button class="btn sec" data-act="jdelay">${icon('clock')}${t('sim.delay')}</button>
   <button class="btn sec" data-act="jplat">${icon('transfer')}${t('sim.plat')}</button><button class="btn ghost" data-act="jend">${icon('close')}${t('sim.end')}</button></div></section>`;
};

V.assistencia = () => {
  const reqs = udata().requests;
  return `${h1(t('nav.assist'))}
  <figure class="phcard">${PH('andana')}<figcaption><b>${t('as.photoT')}</b><span>${t('as.photoS')}</span></figcaption></figure>
  <a class="helpcard" href="#sollicitud" data-act="newreq" data-type=""><span class="ic-c">${icon('assist', false)}</span><span><b>${t('as.new')}</b><span>${t('h.helpSub')}</span></span>${icon('arrow')}</a>
  <div class="row2"><a class="btn sec" href="#xat">${icon('chat')}${t('as.chat')}</a><a class="btn sec" href="#trucada">${icon('phone')}${t('as.call')}</a></div>
  <p class="small emerg">${icon('info')}${t('as.emergency')}</p>
  <h2>${t('as.mine')}</h2>${reqs.length ? `<ul class="list">${reqs.map(r => `<li><button class="card rq ${ui.reqHighlight === r.id ? 'hl' : ''}" data-act="openreq" data-id="${r.id}"><span class="rq-h"><b>${t('rt.' + r.type)}</b>${reqStepLabel(r)}</span><span class="small">${esc(S(r.station))} · ${dayLabel(r.date)} ${esc(r.time)}</span>${reqSteps(r)}</button></li>`).join('')}</ul>` : empty('assist', t('as.none'), t('as.noneSub'))}`;
};
function reqSteps(r) {
  const s = API.reqStep(r); if (s < 0) return '';
  return `<span class="steps-b" aria-hidden="true">${[0, 1, 2, 3].map(k => `<i class="${k <= s ? 'on' : ''}"></i>`).join('')}</span>`;
}

V.sollicitud = () => {
  const dft = st.reqDraft || {}, needs = st.prefs.needs, type = dft.type || '';
  return `${h1(t('as.new'), 'assistencia')}
  <form class="card" data-form="req" novalidate>
   <fieldset class="tiles"><legend>${t('rq.type')}</legend>${API.REQ_TYPES.map(k => `<label class="tilec"><input type="radio" name="type" value="${k}" ${k === type ? 'checked' : ''}>${icon(RT_ICON[k], false)}<span>${t('rt.' + k)}</span></label>`).join('')}</fieldset>${errMsg('type')}
   ${stSel('station', dft.station || st.search.o, t('rq.station'))}
   <div class="row2"><label class="fld" for="rdate"><span>${t('s.date')}</span><input type="date" id="rdate" name="date" min="${todayStr()}" value="${dft.date || todayStr()}" ${inv('rdate')}></label>
   <label class="fld" for="rtime"><span>${t('s.time')}</span><input type="time" id="rtime" name="time" value="${dft.time || fmt(nowMin() + 30)}"></label></div>${errMsg('rdate')}
   <fieldset><legend>${t('rq.needs')} <span class="small">(${t('optional')})</span></legend>${NEEDS.map(k => `<label class="ck"><input type="checkbox" id="n_${k}" name="n_${k}" ${needs.includes(k) ? 'checked' : ''}><span>${t('nd.' + k)}</span></label>`).join('')}</fieldset>
   <label class="fld" for="notes"><span>${t('rq.notes')} <span class="small">(${t('optional')})</span></span><textarea id="notes" name="notes" rows="3" maxlength="300">${esc(dft.notes || '')}</textarea></label>
   
   <button class="btn" ${ui.busy ? 'disabled aria-busy="true"' : ''}>${icon('check')}${ui.busy ? t('sending') : t('rq.send')}</button></form>`;
};

V.xat = () => `${h1(t('as.chat'), 'assistencia')}
  <p class="banner info" role="note">${icon('info')}<span>${t(ui.aiOn ? 'chat.ai' : 'chat.sim')}</span></p>
  <div class="chat" role="log" aria-live="polite" aria-label="${t('as.chat')}">
   <p class="msg bot">${t('chat.hello')}</p>
   ${st.chat.map(m => `<p class="msg ${m.me ? 'me' : 'bot'}">${m.k ? t(m.k) : esc(m.text)}${m.ai ? `<span class="aitag">${icon('sparkle', false)}IA</span>` : ''}</p>`).join('')}
   ${ui.typing ? `<p class="msg bot typing">${t('chat.typing')}</p>` : ''}</div>
  <div class="favs">${['chat.q1', 'chat.q2', 'chat.q3'].map(k => `<button class="chipb" data-act="chatq" data-k="${k}">${t(k)}</button>`).join('')}</div>
  <form class="chatf" data-form="chat"><label class="sr" for="msg">${t('chat.label')}</label><input id="msg" name="msg" autocomplete="off" maxlength="300" placeholder="${t('chat.ph')}"><button class="btn" aria-label="${t('chat.send')}">${icon('arrow')}</button></form>
  ${st.chat.length ? `<button class="btn ghost" data-act="chatclear">${t('chat.clear')}</button>` : ''}`;

V.trucada = () => {
  const c = ui.call;
  return `${h1(t('as.call'), 'assistencia')}
  <p class="banner info" role="note">${icon('info')}<span>${t('call.sim')}</span></p>
  ${c ? `<section class="card call"><p class="huge" id="ctimer">0:00</p><p>${t('call.with')}</p>
     <h2>${t('call.tr')}</h2><div class="chat" role="log" aria-live="polite">${c.lines.map(k => `<p class="msg bot">${t(k)}</p>`).join('')}</div>
     <button class="btn danger" data-act="hangup">${icon('phone')}${t('call.end')}</button></section>`
    : `<button class="btn" data-act="call">${icon('phone')}${t('call.start')}</button><p class="small">${t('call.sub')}</p>`}`;
};




const fld = (id, label, type, val = '', ac = '', hint = '') => `<label class="fld" for="${id}"><span>${label}</span><input id="${id}" name="${id}" type="${type}" value="${esc(val)}" autocomplete="${ac}" ${inv(id)}>${hint ? `<span class="small">${hint}</span>` : ''}</label>${errMsg(id)}`;


export const NEEDS = ['wheel', 'ramp', 'dog', 'escort', 'written', 'time'];
const RT_ICON = { board: 'train', mobility: 'wheel', orient: 'pin', transfer: 'transfer', info: 'info', onboard: 'assist', customer: 'user', incident: 'alert' };

V.accessibilitat = () => {
  const p = st.prefs, vr = !!(window.SpeechRecognition || window.webkitSpeechRecognition), vib = 'vibrate' in navigator, tts = 'speechSynthesis' in window;
  const sw = (k, ic, lab, sub = '', dis = false) => `<button type="button" role="switch" class="sw" data-act="pref" data-k="${k}" aria-checked="${!!p[k]}" ${dis ? 'disabled' : ''}><span class="sw-l">${icon(ic)}<span><b>${t(lab)}</b>${sub ? `<span class="small">${t(sub)}</span>` : ''}</span></span><span class="sw-t" aria-hidden="true"></span></button>`;
  return `${h1(t('a.title'))}
  <p>${t('a.lead')}</p>
  <section class="card"><h2>${icon('text')}${t('a.read')}</h2>
   <div class="tsize"><span id="tsl"><b>${t('a.text')}</b> <span class="small">${p.text}%</span></span>
    <div class="row3"><button class="btn sec" data-act="text" data-v="-25" aria-label="${t('a.smaller')}" ${p.text <= 100 ? 'disabled' : ''}>A−</button>
    <input type="range" id="textr" min="100" max="200" step="25" value="${p.text}" aria-labelledby="tsl" data-act="textr">
    <button class="btn sec" data-act="text" data-v="25" aria-label="${t('a.bigger')}" ${p.text >= 200 ? 'disabled' : ''}>A+</button></div></div>
   ${sw('contrast', 'eye', 'a.contrast')}
   <fieldset class="themes"><legend><b>${t('a.theme')}</b></legend>${['auto', 'light', 'dark'].map(k => `<label class="thc th-${k}"><input type="radio" name="theme" value="${k}" data-act="theme" ${p.theme === k ? 'checked' : ''}><span class="sw-prev" aria-hidden="true">${icon(k === 'auto' ? 'auto' : k === 'light' ? 'sun' : 'moon', false)}</span><span>${t('a.th.' + k)}</span></label>`).join('')}</fieldset>
   ${sw('easy', 'text', 'a.easy')}${sw('simple', 'home', 'a.simple')}${sw('big', 'plus', 'a.big')}${sw('picto', 'pin', 'a.picto')}${sw('motion', 'minus', 'a.motion')}</section>
  <section class="card"><h2>${icon('bell')}${t('a.alerts')}</h2>
   ${sw('aVisual', 'eye', 'a.visual')}${sw('aSound', 'speaker', 'a.sound')}${sw('aVib', 'vib', 'a.vib', vib ? '' : 'a.vibNo', !vib)}${sw('tts', 'speaker', 'a.tts', tts ? '' : 'a.ttsNo', !tts)}
   <button class="btn ghost" data-act="testalert">${icon('play')}${t('a.test')}</button></section>
  <section class="card"><h2>${icon('mic')}${t('a.voice')}</h2><p class="small">${vr ? t('a.voiceSub') : t('a.voiceNo')}</p>${vr ? `<button class="btn sec" data-act="voice">${icon('mic')}${t('a.voiceTry')}</button>` : ''}</section>
  <section class="card"><h2>${icon('chat')}${t('a.lang')}</h2><div class="seg">${LANGS.map(l => `<button class="chipb" data-act="lang" data-v="${l}" aria-pressed="${p.lang === l}" lang="${l}">${LANG_NAMES[l]}</button>`).join('')}</div></section>
  <section class="card"><h2>${icon('assist')}${t('a.needs')}</h2><p class="small">${t('a.needsSub')}</p>${NEEDS.map(k => `<label class="ck"><input type="checkbox" data-act="need" value="${k}" ${p.needs.includes(k) ? 'checked' : ''}><span>${t('nd.' + k)}</span></label>`).join('')}${sw('autoAssist', 'sparkle', 'a.autoAssist', 'a.autoAssistSub')}</section>
  <details class="more"><summary>${icon('info')}${t('a.kb')}</summary><p class="small">${t('a.kbSub')}</p></details>
  <button class="btn ghost" data-act="resetprefs">${t('a.reset')}</button>
  <p class="banner ok">${icon('check')}<span>${t('p.noData')}</span></p>
  <a class="rowlink" href="#demo"><span class="ic-t">${icon('play', false)}</span><span><b>${t('p.demo')}</b></span>${icon('arrow')}</a>
  <details class="more"><summary>${icon('eye')}${t('p.credits')}</summary><ul class="credits">${CREDITS.map(([f, ti, a, file]) => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURI(file)}" target="_blank" rel="noopener">${esc(ti)}</a> · ${esc(a)} · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.ca" target="_blank" rel="noopener">CC BY-SA 4.0</a></li>`).join('')}</ul><p class="small">${t('p.creditsNote')}</p></details>`;
};




V.demo = () => `${h1(t('demo.title'))}<p>${t('demo.lead')}</p>
  <ul class="list">${['older', 'visual', 'hearing', 'mobility', 'cognitive'].map(k => `<li class="card scn"><h2>${t('sc.' + k)}</h2><p class="small">${t('sc.' + k + 'Sub')}</p><button class="btn sec" data-act="scenario" data-v="${k}">${icon('play')}${t('demo.go')}</button></li>`).join('')}</ul>
  <button class="btn ghost" data-act="resetdemo">${t('p.reset')}</button>`;

const bandArt = `<svg class="hb-art" viewBox="0 0 400 170" aria-hidden="true" preserveAspectRatio="xMaxYMax meet">
<g fill="#fff" fill-opacity=".09"><rect x="150" y="70" width="30" height="100" rx="3"/><rect x="186" y="50" width="22" height="120" rx="3"/><path d="M214 170V62l7-16 7 16v108z"/><path d="M232 170V44l8-22 8 22v126z"/><path d="M252 170V58l7-16 7 16v112z"/><rect x="272" y="80" width="40" height="90" rx="3"/><rect x="318" y="64" width="26" height="106" rx="3"/><rect x="350" y="90" width="50" height="80" rx="3"/></g>
<g fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"><path d="M120 158H400"/><path d="M120 166H400"/></g>
<g transform="translate(190 112)"><rect width="230" height="42" rx="18" fill="#fff" fill-opacity=".2"/><rect y="28" width="230" height="5" fill="#fff" fill-opacity=".25"/>
<g fill="#fff" fill-opacity=".45"><rect x="16" y="9" width="24" height="14" rx="4"/><rect x="48" y="9" width="24" height="14" rx="4"/><rect x="80" y="9" width="24" height="14" rx="4"/><rect x="112" y="9" width="24" height="14" rx="4"/><rect x="144" y="9" width="24" height="14" rx="4"/></g>
<circle cx="8" cy="22" r="4" fill="#ffd85e"/></g>
<circle cx="350" cy="34" r="16" fill="#ffd85e" fill-opacity=".9"/></svg>`;
// Il·lustració de benvinguda (tren de rodalies estilitzat)
const heroArt = `<svg viewBox="0 0 360 230" width="100%" role="img" aria-label="">
<defs><linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde8d8"/><stop offset="1" stop-color="#fffaf6"/></linearGradient>
<linearGradient id="wtr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#f6ece4"/></linearGradient>
<clipPath id="wclip"><rect width="360" height="230" rx="28"/></clipPath></defs>
<g clip-path="url(#wclip)">
<rect width="360" height="230" fill="url(#wsky)"/>
<circle cx="300" cy="40" r="22" fill="#ffd85e"/>
<g fill="#f0caa8"><rect x="12" y="44" width="34" height="70" rx="4"/><rect x="52" y="28" width="26" height="86" rx="4"/><rect x="236" y="54" width="40" height="60" rx="4"/><rect x="282" y="70" width="60" height="44" rx="4"/></g>
<g fill="#e9b48a"><path d="M96 114V40l7-14 7 14v74z"/><path d="M114 114V30l7-16 7 16v84z"/><path d="M132 114V44l6-12 6 12v70z"/></g>
<rect x="-10" y="64" width="380" height="104" rx="30" fill="url(#wtr)" stroke="#b84300" stroke-width="4"/>
<rect x="-10" y="138" width="380" height="10" fill="#b84300"/>
<g fill="#8f3300" fill-opacity=".85"><rect x="14" y="82" width="46" height="34" rx="8"/><rect x="70" y="82" width="46" height="34" rx="8"/><rect x="232" y="82" width="46" height="34" rx="8"/><rect x="288" y="82" width="46" height="34" rx="8"/></g>
<rect x="134" y="76" width="82" height="92" rx="8" fill="#3d1600"/>
<rect x="138" y="80" width="36" height="84" rx="5" fill="#7a3a10"/><rect x="176" y="80" width="36" height="84" rx="5" fill="#7a3a10"/>
<g transform="translate(160 102)" fill="#fff" fill-opacity=".9"><circle cx="15" cy="4" r="4"/><path d="M12 10h6v9h8l5 10-3 1.5-4-8H12z"/><path d="M10 14v4a8 8 0 1 0 11 9l3 1a11 11 0 1 1-14-14z"/></g>
<rect x="0" y="168" width="360" height="62" fill="#eedfd3"/>
<rect x="0" y="168" width="360" height="7" fill="#ffd85e"/>
<g fill="#c9a400"><circle cx="6" cy="171.5" r="1.4"/><circle cx="16" cy="171.5" r="1.4"/><circle cx="26" cy="171.5" r="1.4"/><circle cx="36" cy="171.5" r="1.4"/><circle cx="46" cy="171.5" r="1.4"/><circle cx="56" cy="171.5" r="1.4"/><circle cx="66" cy="171.5" r="1.4"/><circle cx="76" cy="171.5" r="1.4"/><circle cx="86" cy="171.5" r="1.4"/><circle cx="96" cy="171.5" r="1.4"/><circle cx="106" cy="171.5" r="1.4"/><circle cx="116" cy="171.5" r="1.4"/><circle cx="126" cy="171.5" r="1.4"/><circle cx="136" cy="171.5" r="1.4"/><circle cx="146" cy="171.5" r="1.4"/><circle cx="156" cy="171.5" r="1.4"/><circle cx="166" cy="171.5" r="1.4"/><circle cx="176" cy="171.5" r="1.4"/><circle cx="186" cy="171.5" r="1.4"/><circle cx="196" cy="171.5" r="1.4"/><circle cx="206" cy="171.5" r="1.4"/><circle cx="216" cy="171.5" r="1.4"/><circle cx="226" cy="171.5" r="1.4"/><circle cx="236" cy="171.5" r="1.4"/><circle cx="246" cy="171.5" r="1.4"/><circle cx="256" cy="171.5" r="1.4"/><circle cx="266" cy="171.5" r="1.4"/><circle cx="276" cy="171.5" r="1.4"/><circle cx="286" cy="171.5" r="1.4"/><circle cx="296" cy="171.5" r="1.4"/><circle cx="306" cy="171.5" r="1.4"/><circle cx="316" cy="171.5" r="1.4"/><circle cx="326" cy="171.5" r="1.4"/><circle cx="336" cy="171.5" r="1.4"/><circle cx="346" cy="171.5" r="1.4"/><circle cx="356" cy="171.5" r="1.4"/></g>
<path d="M136 168h78l14 24h-106z" fill="#a9a1b0"/>
<path d="M136 168h78l14 24h-106z" fill="none" stroke="#7d7486" stroke-width="2"/>
<rect x="118" y="196" width="114" height="10" rx="5" fill="#1f6fd1"/>
<rect x="28" y="196" width="80" height="10" rx="5" fill="#1f9d55"/>
<rect x="242" y="196" width="90" height="10" rx="5" fill="#ef8a1c"/>
<g transform="translate(176 160)" fill="#b84300"><circle cx="2" cy="-34" r="7"/><path d="M-4 -25h10v14h12l6 14-5 2-5-10H-4z"/><path d="M-8 -18v6a12 12 0 1 0 17 14l5 2a17 17 0 1 1-22-22z"/></g>
<g transform="translate(72 196)" fill="#8f3300"><circle cx="0" cy="-34" r="7"/><path d="M-7 -24h14l3 22h-6l-2 24h-4l-1-16-1 16h-4l-2-24h-6z"/></g><path d="M80 172l8 24" stroke="#8f3300" stroke-width="3" stroke-linecap="round"/>
<g transform="translate(278 196)" fill="#ef8a1c"><circle cx="0" cy="-34" r="7"/><path d="M-7 -24h14l3 22h-6l-2 24h-4l-1-16-1 16h-4l-2-24h-6z"/></g><g transform="translate(300 172)"><path d="M0 0h22l-2 12H2z" fill="#8f3300"/><path d="M22 0l6-8" stroke="#8f3300" stroke-width="3" stroke-linecap="round"/><circle cx="5" cy="18" r="4" fill="#8f3300"/><circle cx="18" cy="18" r="4" fill="#8f3300"/></g>
</g></svg>`;

// ---------- Diàleg ----------
const dlg = () => document.getElementById('dlg');
let opener = null;
export function openDlg(html) {
  opener = document.activeElement;
  const d = dlg(); d.innerHTML = `<div class="dlg-in">${html}</div>`;
  if (!d.open) d.showModal();
  const hh = d.querySelector('h2'); if (hh) { hh.id = 'dlgt'; hh.setAttribute('tabindex', '-1'); hh.focus(); }
}
export function closeDlg() { const d = dlg(); if (d.open) d.close(); }
export function onDlgClose() { if (opener && document.contains(opener)) opener.focus(); opener = null; }

function buyDlg(r, step = 'form', extra = {}) {
  if (!me()) return openDlg(`<h2>${t('b.title')}</h2><p>${t('b.needAuth')}</p><div class="stack"><button class="btn" data-act="demologinbuy">${icon('user')}${t('auth.useDemo')}</button><a class="btn sec" href="#entrar" data-act="dlgclose">${t('w.login')}</a><a class="btn sec" href="#registre" data-act="dlgclose">${t('w.register')}</a><button class="btn ghost" data-act="dlgclose">${t('cancel')}</button></div>`);
  const fare = extra.fare || 'single', pax = extra.pax || 1, total = Math.round(r.price * pax * (fare === 'return' ? 1.8 : 1) * 100) / 100;
  if (step === 'done') return openDlg(`<h2>${icon('check')}${t('b.done')}</h2><p>${t('b.doneSub')}</p>${qr(extra.tk.code)}<p class="big center">${extra.tk.code}</p><div class="stack"><button class="btn" data-act="journey" data-tk="${extra.tk.id}">${icon('play')}${t('j.start')}</button><a class="btn sec" href="#serveis" data-act="dlgclose">${t('sv.tickets')}</a></div>`);
  openDlg(`<h2>${t('b.title')}</h2><p class="small">${esc(S(r.o))} → ${esc(S(r.d))} · ${dayLabel(r.date)} ${fmt(r.dep)}</p>
   ${extra.err ? `<p class="err" role="alert">${icon('alert')}${t(extra.err)}</p>` : ''}
   <fieldset class="seg"><legend><b>${t('b.fare')}</b></legend>${['single', 'return'].map(k => `<label class="radio"><input type="radio" name="fare" value="${k}" data-act="bfare" ${k === fare ? 'checked' : ''}><span>${t('b.' + k)}</span></label>`).join('')}</fieldset>
   <div class="stepper"><span id="paxl"><b>${t('b.pax')}</b></span><button class="btn sec" data-act="bpax" data-v="-1" aria-label="${t('b.less')}" ${pax <= 1 ? 'disabled' : ''}>${icon('minus')}</button><output aria-labelledby="paxl" aria-live="polite">${pax}</output><button class="btn sec" data-act="bpax" data-v="1" aria-label="${t('b.more')}" ${pax >= 4 ? 'disabled' : ''}>${icon('plus')}</button></div>
   <p class="total">${t('sv.total')}: <b>${money(total)}</b></p>
   <p class="banner info">${icon('card')}<span>${t('b.sim')}</span></p>
   <div class="stack"><button class="btn" data-act="bconfirm" ${ui.busy ? 'disabled aria-busy="true"' : ''}>${ui.busy ? t('b.processing') : t('b.confirm', { t: money(total) })}</button><button class="btn ghost" data-act="dlgclose">${t('cancel')}</button></div>`);
  ui.buy = { r, fare, pax };
}

function ticketDlg(tk) {
  const v = API.ticketState(tk) === 'valid';
  openDlg(`<h2>${t('tk.title')}</h2><div class="ticketv"><div class="tv-top"><p class="small">${fdate(tk.route.date, true)}</p>${tripCard(tk.route)}</div><div class="tv-cut" aria-hidden="true"></div><div class="tv-bot">${qr(tk.code)}<p class="big center">${tk.code}</p></div></div>
   <ul class="acc"><li>${icon('clock')}${fmt(tk.route.dep)} → ${fmt(tk.route.arr)}</li><li>${icon('train')}${tk.route.legs.map(l => lb(l.line)).join(' ')} ${t('tk.platform', { p: tk.route.legs[0].platform })}</li><li>${icon('user')}${t('tk.pax', { n: tk.pax })} · ${t('b.' + tk.fare)} · ${money(tk.total)}</li><li>${v ? `<span class="pill ok">${icon('check')}${t('tk.valid')}</span>` : `<span class="pill mut">${t('tk.used')}</span>`}</li></ul>
   <p class="small">${t('tk.sim')}</p>
   <div class="stack">${v ? `<button class="btn" data-act="journey" data-tk="${tk.id}">${icon('play')}${t('j.start')}</button>` : ''}<button class="btn sec" data-act="tkdetail" data-tk="${tk.id}">${icon('route')}${t('tk.detail')}</button><button class="btn ghost" data-act="dlgclose">${t('close')}</button></div>`);
}

function reqDlg(r) {
  const s = API.reqStep(r);
  openDlg(`<h2>${t('rt.' + r.type)}</h2><p class="small">${esc(S(r.station))} · ${dayLabel(r.date)} ${esc(r.time)} · ${t('ct.' + r.contact)}</p>
   ${s < 0 ? `<p class="pill mut">${t('req.cancelled')}</p>` : `<ol class="tl st">${[0, 1, 2, 3].map(k => `<li class="${k <= s ? 'key' : 'past'}"><span class="dt"></span><span class="nm">${k <= s ? icon('check') : ''}<b>${t('req.s' + k)}</b>${k === 2 && s >= 2 ? `<span class="small">${t('req.staff', { s: esc(S(r.station)) })}</span>` : ''}</span></li>`).join('')}</ol>`}
   ${r.notes ? `<p><b>${t('rq.notes')}:</b> ${esc(r.notes)}</p>` : ''}
   <p class="small">${t('req.simNote')}</p>
   <div class="stack">${s >= 0 && s < 3 ? `<a class="btn sec" href="#xat" data-act="dlgclose">${icon('chat')}${t('as.chat')}</a><button class="btn sec" data-act="reqdone" data-id="${r.id}">${icon('check')}${t('req.markDone')}</button><button class="btn danger" data-act="reqcancel" data-id="${r.id}">${t('req.cancel')}</button>` : ''}<button class="btn ghost" data-act="dlgclose">${t('close')}</button></div>`);
}

// ---------- Preferències i escenaris ----------
export function setPref(k, v) { st.prefs[k] = v; save(); app.apply(); }
const SCN = {
  older: { p: { text: 150, big: true }, go: 'viatges', s: { o: 'sants', d: 'granollers' } },
  visual: { p: { text: 175, contrast: true, tts: true, big: true }, go: 'inici' },
  hearing: { p: { aVisual: true, aVib: true, aSound: false, tts: false }, go: 'mode-viatge', journey: true },
  mobility: { p: { needs: ['wheel', 'ramp'], autoAssist: true }, go: 'sollicitud', f: { stepfree: true, lowfloor: true }, draft: { type: 'board', station: 'sants' } },
  cognitive: { p: { simple: true, easy: true, picto: true, motion: true, big: true }, go: 'inici' }
};
async function scenario(k) {
  const c = SCN[k];
  st.prefs = { ...DEF_PREFS, lang: st.prefs.lang, ...c.p }; st.welcomed = true;
  if (c.s) Object.assign(st.search, c.s);
  st.search.f = c.f || {};
  st.reqDraft = c.draft || null;
  if (c.login) { await ensureDemoPw(); st.session = { uid: 'u_demo' }; }
  if (c.journey) { const r = (await API.search({ o: 'aeroport', d: 'pcat', date: todayStr(), time: nowMin() })).find(x => x.status.k !== 'cancel'); if (r) API.startJourney(r); }
  save(); app.apply(); app.toast(t('sc.on', { n: t('sc.' + k) })); go(c.go);
}
export async function ensureDemoPw() { const u = st.users.find(x => x.id === 'u_demo'); if (u && !u.ph) { u.ph = await API.hashPw(u.email, 'Prova-2026'); save(); } }

// ---------- Accions (data-act) ----------
function aiBox() {
  const p = ui.plan, mic = !!(window.SpeechRecognition || window.webkitSpeechRecognition) || ui.dict;
  if (p) {
    const rt = p.ok ? `${esc(S(p.o))} → ${esc(S(p.d))}` : t('ai.noDest');
    const when = `${dayLabel(p.date)}${p.time != null ? ' · ' + fmt(p.time) : ''}`;
    const fl = Object.entries(p.filters || {}).filter(([, v]) => v).map(([k]) => `<li>${icon({ stepfree: 'lift', lowfloor: 'wheel', assist: 'assist', direct: 'route' }[k], false)}${t('f.' + k)}</li>`).join('');
    return `<section class="card aibox plan float" id="plan" tabindex="-1" aria-labelledby="plt"><h2 id="plt">${icon('sparkle')}${t('ai.understood')}</h2>
     ${p.say ? `<p class="aisay">${esc(p.say)}</p>` : ''}
     <ul class="planl"><li>${icon('route', false)}<b>${rt}</b></li><li>${icon('clock', false)}${when}</li>${fl}${p.assist?.needed ? `<li class="hl">${icon('assist', false)}${t('ai.willAssist', { s: S(p.o) })}</li>` : ''}</ul>
     ${p.ok ? `<button class="btn" data-act="plango">${icon('check')}${t('ai.go')}</button>` : ''}
     <button class="btn sec" data-act="planedit">${icon('text')}${t('ai.edit')}</button>
     <p class="small aisrc">${p.source === 'ai' ? t('ai.byAi') : t('ai.byLocal')}</p></section>`;
  }
  return `<form class="card aibox float" data-form="ai" novalidate><label for="aiq"><h2>${icon('sparkle')}${t('ai.title')}</h2><span class="small">${t('ai.sub')}</span></label>
   <div class="aiin"><textarea id="aiq" name="q" rows="2" maxlength="400" placeholder="${t('ai.ph')}" ${inv('aiq')}></textarea>
   ${mic ? `<button type="button" class="ib mic ${ui.listening ? 'on' : ''}" data-act="mic" aria-pressed="${ui.listening}" aria-label="${t(ui.listening ? 'ai.stop' : 'ai.speak')}">${icon('mic', false)}</button>` : ''}</div>${errMsg('aiq')}
   <button class="btn" ${ui.planBusy ? 'disabled aria-busy="true"' : ''}>${icon('sparkle')}${ui.planBusy ? t('ai.thinking') : t('ai.prepare')}</button></form>`;
}
async function runPlan(p) {
  Object.assign(st.search, { o: p.o, d: p.d, date: p.date, time: p.time, f: { ...p.filters } }); save();
  ui.plan = null; ui.showAll = false; ui.autoReq = null;
  ui.planAssist = p.assist?.needed ? { type: p.assist.type || 'board' } : null;
  ui.aiSay = p.say || t('ai.found', { d: S(p.d) });
  await runSearch();
}
async function runSearchManual() { ui.aiSay = null; ui.planAssist = null; ui.showAll = false; return runSearch(); }
async function runSearch() {
  ui.loading = true; ui.err = null; st.search.combo = null; go('resultats');
  try { st.results = await API.search({ ...st.search, time: st.search.time ?? nowMin() }); } catch (e) { ui.err = e.message; st.results = []; }
  ui.loading = false; save(); app.render();
}
function readSearch(form) {
  const fd = new FormData(form); ui.errs = {};
  const o = fd.get('o'), d = fd.get('d');
  if (!o) ui.errs.o = 'err.from';
  if (!d) ui.errs.d = 'err.to';
  if (o && d && o === d) ui.errs.d = 'err.same';
  if (fd.has('date') && (!fd.get('date') || fd.get('date') < todayStr())) ui.errs.date = 'err.date';
  if (Object.keys(ui.errs).length) { app.render(false, true); app.focusErr(); return false; }
  st.search.o = o; st.search.d = d;
  if (fd.has('date')) {
    st.search.date = fd.get('date'); st.search.time = parseTime(fd.get('time'));
    st.search.f = { stepfree: fd.has('f_stepfree'), lowfloor: fd.has('f_lowfloor'), assist: fd.has('f_assist'), direct: fd.has('f_direct') };
  } else { st.search.date = todayStr(); st.search.time = null; }
  return true;
}

export const A = {
  guest() { st.welcomed = true; st.session = { uid: null }; save(); go('inici'); },
  welcomed() { st.welcomed = true; save(); },
  lang(el) { setPref('lang', el.dataset.v); app.render(); },
  swap() { const o = document.getElementById('o'), d = document.getElementById('d'); [o.value, d.value] = [d.value, o.value]; st.search.o = o.value; st.search.d = d.value; save(); o.focus(); },
  usefav(el) { st.search.o = el.dataset.o; st.search.d = el.dataset.d; st.search.date = todayStr(); st.search.time = null; save(); runSearch(); },
  unfav(el) { API.toggleFav(el.dataset.o, el.dataset.d); app.toast(t('fav.removed')); app.render(); },
  filter(el) { const f = st.search.f || (st.search.f = {}); f[el.dataset.k] = !f[el.dataset.k]; save(); app.render(); document.querySelector(`[data-act=filter][data-k=${el.dataset.k}]`)?.focus(); },
  clearf() { st.search.f = {}; st.search.combo = null; save(); app.render(); },
  combo(el) { st.search.combo = el.dataset.c || null; ui.showAll = false; save(); app.render(); document.querySelector(`[data-act=combo][data-c="${el.dataset.c}"]`)?.focus(); },
  retry() { runSearch(); },
  track(el) {
    const r = st.results.find(x => x.id === el.dataset.id) || st.sel; if (!r) return;
    const today = r.date === todayStr(), now = nowMin();
    const sim = !today || r.legs[0].dep + (r.status.m || 0) - now > 90 || r.legs[0].dep - now < -60;
    st.track = { r, sim, base: sim ? r.legs[0].dep + (r.status.m || 0) - 12 : now, t0: Date.now(), off: 0 }; st.sel = r; save(); go('segueix');
  },
  tracksim() { st.track.off = (st.track.off || 0) + 2; save(); app.render(); },
  trynow2() { st.sel = st.track.r; A.trynow(); },
  showall() { ui.showAll = true; app.render(); },
  async quickassist() {
    const r = st.sel, time = fmt(Math.max(0, r.dep - 15));
    const rq = await API.requestAssist({ type: ui.planAssist?.type || 'board', station: r.o, date: r.date, time, notes: t('ai.autoNote'), needs: st.prefs.needs, auto: true });
    ui.autoReq = { route: r, station: r.o, time, id: rq.id }; ui.planAssist = null; app.render();
  },
  open(el) { st.sel = st.results.find(r => r.id === el.dataset.id); save(); go('detall'); },
  opensaved(el) { st.sel = udata().saved.find(r => r.id === el.dataset.id); save(); go('detall'); },
  unsave(el) { API.removeSaved(el.dataset.id); app.toast(t('removed')); app.render(); },
  buy() { ui.busy = false; buyDlg(st.sel); },
  bfare(el) { buyDlg(ui.buy.r, 'form', { fare: el.value, pax: ui.buy.pax }); },
  bpax(el) { buyDlg(ui.buy.r, 'form', { fare: ui.buy.fare, pax: Math.min(4, Math.max(1, ui.buy.pax + +el.dataset.v)) }); },
  async bconfirm() {
    const b = ui.buy; ui.busy = true; buyDlg(b.r, 'form', b);
    try { const tk = await API.buy(b.r, b); ui.busy = false; buyDlg(b.r, 'done', { tk }); app.announce(t('b.done')); }
    catch (e) { ui.busy = false; buyDlg(b.r, 'form', { ...b, err: e.message }); }
  },
  async demologinbuy() { await ensureDemoPw(); st.session = { uid: 'u_demo' }; save(); app.toast(t('auth.welcome', { n: 'Laia' })); buyDlg(st.sel); app.render(); },
  tktab(el) { ui.tkTab = el.dataset.v; app.render(); document.querySelector(`[data-act=tktab][data-v=${el.dataset.v}]`)?.focus(); },
  savetrip() { app.toast(API.saveTrip(st.sel) ? t('d.saved') : t('d.already')); },
  fav() { const on = API.toggleFav(st.sel.o, st.sel.d); app.toast(on ? t('fav.added') : t('fav.removed')); app.render(); document.querySelector('[data-act=fav]')?.focus(); },
  assistFor() { const r = st.sel; st.reqDraft = { type: 'board', station: r.o, date: r.date, time: fmt(r.dep - 15) }; save(); go('sollicitud'); },
  async trynow() {
    const r = st.sel; API.startJourney(r);
    if (st.prefs.autoAssist && st.prefs.needs.length) {
      const pts = [[r.legs.at(-1).to, fmt(r.arr)], ...r.legs.slice(1).map(l => [l.from, fmt(l.dep)])];
      for (const [station, time] of pts) await API.requestAssist({ type: station === r.d ? 'board' : 'transfer', station, date: r.date, time, notes: t('ai.autoNote'), needs: st.prefs.needs, auto: true });
      app.toast(t('ai.autoJourney', { n: pts.length }));
    }
    go('mode-viatge');
  },
  async easy(el) { ui.easyTxt = t('ai.thinking'); app.render(); ui.easyTxt = (await AI.explainEasy(el.dataset.txt, { lang: st.prefs.lang })) || null; app.render(); },
  planedit() { ui.plan = null; app.render(); document.getElementById('aiq')?.focus(); },
  async plango() { await runPlan(ui.plan); },
  async mic() {
    const d = await AI.getDictation(), R = window.SpeechRecognition || window.webkitSpeechRecognition, box = document.getElementById('aiq');
    if (ui.listening) { ui.listening = false; d?.stop?.().catch(() => {}); app.render(false, true); return; }
    if (d) {
      d.onFinal(({ text }) => { const b = document.getElementById('aiq'); if (b) b.value = (b.value + ' ' + text).trim(); });
      d.onState(({ state }) => { ui.listening = state === 'listening'; app.render(false, true); });
      d.start().catch(() => { ui.listening = false; app.toast(t('a.voiceErr')); app.render(false, true); });
      ui.listening = true; app.render(false, true); return;
    }
    if (!R) return app.toast(t('a.voiceNo'));
    const rec = new R(); rec.lang = LOCALE[st.prefs.lang]; rec.interimResults = false;
    rec.onresult = e => { const b = document.getElementById('aiq'); if (b) b.value = e.results[0][0].transcript; ui.listening = false; app.render(false, true); };
    rec.onerror = rec.onend = () => { ui.listening = false; app.render(false, true); };
    ui.listening = true; app.render(false, true); rec.start();
  },
  opentk(el) { ticketDlg(udata().tickets.find(x => x.id === el.dataset.tk)); },
  tkdetail(el) { st.sel = udata().tickets.find(x => x.id === el.dataset.tk).route; save(); closeDlg(); go('detall'); },
  journey(el) { const tk = udata().tickets.find(x => x.id === el.dataset.tk); API.startJourney(tk.route); closeDlg(); go('mode-viatge'); },
  async example() { const r = (await API.search({ o: 'aeroport', d: 'pcat', date: todayStr(), time: nowMin() })).find(x => x.status.k !== 'cancel'); if (r) { API.startJourney(r); app.render(); } },
  jadv() { const a = API.advanceJourney(); app.render(); if (a) app.alert(a); },
  jdelay() { const a = API.journeyDelay(); app.render(); app.alert(a); },
  jplat() { const a = API.journeyPlatform(); app.render(); app.alert(a); },
  jend() { st.journey = null; ui.lastReq = null; save(); go('inici'); },
  async quickhelp() { const r = await API.quickHelp(); ui.lastReq = r.id; ui.reqHighlight = r.id; app.render(); app.alert({ k: 'j.helpSent', v: {}, lvl: 'mid' }); },
  newreq(el) { st.reqDraft = el.dataset.type ? { type: el.dataset.type } : null; save(); ui.errs = {}; go('sollicitud'); },
  openreq(el) { reqDlg(udata().requests.find(x => x.id === el.dataset.id)); },
  reqcancel(el) { API.cancelReq(el.dataset.id); closeDlg(); app.toast(t('req.cancelled')); app.render(); },
  reqdone(el) { API.completeReq(el.dataset.id); closeDlg(); app.toast(t('req.s3')); app.render(); },
  async chatq(el) { ui.typing = true; const p = API.chatSend(t(el.dataset.k)); app.render(); await p; ui.typing = false; app.render(); },
  chatclear() { st.chat = []; save(); app.render(); },
  call() { ui.call = { start: Date.now(), lines: [] }; app.render(); const seq = ['call.l1', 'call.l2', 'call.l3']; seq.forEach((k, i) => setTimeout(() => { if (ui.call) { ui.call.lines.push(k); app.render(); } }, 1500 + i * 2500)); },
  hangup() { ui.call = null; app.render(); app.toast(t('call.ended')); },
  logout() { API.Auth.logout(); app.toast(t('p.loggedOut')); go('inici'); },
  readall() { udata().notifs.forEach(n => n.read = true); save(); app.render(); },
  resetdemo() { resetAll(); ui.call = null; app.toast(t('p.resetDone')); app.apply(); go('inici'); },
  pref(el) { setPref(el.dataset.k, !st.prefs[el.dataset.k]); app.announce(t(st.prefs[el.dataset.k] ? 'a.on' : 'a.off')); app.render(); document.querySelector(`[data-act=pref][data-k=${el.dataset.k}]`)?.focus(); },
  text(el) { setPref('text', Math.min(200, Math.max(100, st.prefs.text + +el.dataset.v))); app.render(); document.querySelector(`[data-act=text][data-v="${el.dataset.v}"]:not([disabled])`)?.focus() || document.getElementById('textr')?.focus(); },
  resetprefs() { st.prefs = { ...DEF_PREFS, lang: st.prefs.lang }; save(); app.apply(); app.render(); app.toast(t('a.resetDone')); },
  testalert() { app.alert({ k: 'a.testMsg', v: {}, lvl: 'hi' }); },
  voice() { app.voice(); },
  scenario(el) { scenario(el.dataset.v); },
  favgo(el) { Object.assign(st.search, { o: el.dataset.o, d: el.dataset.d, date: todayStr(), time: null }); save(); runSearchManual(); },
  demofill() { ui.prefill = { email: 'demo@tothom.cat', pw: 'Prova-2026' }; ui.errs = {}; app.render(); document.getElementById('pw')?.focus(); },
  dlgclose() { closeDlg(); }
};
// Accions per a controls "change"
export const C = {
  sort(el) { st.search.sort = el.value; save(); app.render(); document.getElementById('sort')?.focus(); },
  textr(el) { setPref('text', +el.value); app.render(); document.getElementById('textr')?.focus(); },
  theme(el) { setPref('theme', el.value); app.render(); document.querySelector(`[data-act=theme][value=${el.value}]`)?.focus(); },
  need(el) { const n = new Set(st.prefs.needs); el.checked ? n.add(el.value) : n.delete(el.value); setPref('needs', [...n]); },
  bfare(el) { A.bfare(el); }
};

// ---------- Formularis ----------
const emailOk = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
export const F = {
  quick(form) { if (readSearch(form)) runSearchManual(); },
  search(form) { if (readSearch(form)) runSearchManual(); },
  async login(form) {
    const fd = new FormData(form), email = fd.get('email').trim(), pw = fd.get('pw'); ui.errs = {};
    if (!emailOk(email)) ui.errs.email = 'err.email';
    if (!pw) ui.errs.pw = 'err.pw';
    if (Object.keys(ui.errs).length) { app.render(false, true); return app.focusErr(); }
    ui.busy = true; app.render(false, true); await ensureDemoPw();
    try { const u = await API.Auth.login({ email, pw }); ui.busy = false; ui.prefill = null; st.welcomed = true; save(); app.toast(t('auth.welcome', { n: esc(u.name.split(' ')[0]) })); go('inici'); }
    catch (e) { ui.busy = false; ui.errs = { form: e.message }; app.render(false, true); app.focusErr(); }
  },
  async register(form) {
    const fd = new FormData(form), name = fd.get('name').trim(), email = fd.get('email').trim(), pw = fd.get('pw'); ui.errs = {};
    if (name.length < 2) ui.errs.name = 'err.name';
    if (!emailOk(email)) ui.errs.email = 'err.email';
    if (pw.length < 8 || !/\d/.test(pw)) ui.errs.pw = 'err.pwRule';
    if (!fd.has('ok')) ui.errs.ok = 'err.consent';
    if (Object.keys(ui.errs).length) { app.render(false, true); return app.focusErr(); }
    ui.busy = true; app.render(false, true);
    try { await API.Auth.register({ name, email, pw }); ui.busy = false; st.welcomed = true; save(); app.toast(t('auth.created')); go('inici'); }
    catch (e) { ui.busy = false; ui.errs = { form: e.message }; app.render(false, true); app.focusErr(); }
  },
  async rec1(form) {
    const email = new FormData(form).get('email').trim(); ui.errs = {};
    if (!emailOk(email)) { ui.errs.email = 'err.email'; app.render(false, true); return app.focusErr(); }
    ui.busy = true; app.render(false, true); const c = await API.Auth.recoverStart(email); ui.busy = false;
    ui.recCode = st.recovery.code ? c : t('rec.noAccount'); ui.recStep = 2; app.render(false, true); document.getElementById('code')?.focus();
  },
  async rec2(form) {
    const fd = new FormData(form), pw = fd.get('pw'); ui.errs = {};
    if (pw.length < 8 || !/\d/.test(pw)) { ui.errs.pw = 'err.pwRule'; app.render(false, true); return app.focusErr(); }
    ui.busy = true; app.render(false, true);
    try { await API.Auth.recoverFinish({ code: fd.get('code'), pw }); ui.busy = false; ui.recStep = 1; app.toast(t('rec.done')); go('inici'); }
    catch (e) { ui.busy = false; ui.errs = { code: e.message }; app.render(false, true); app.focusErr(); }
  },
  async profile(form) {
    const fd = new FormData(form), name = fd.get('name').trim(), email = fd.get('email').trim(), phone = fd.get('phone').trim(); ui.errs = {};
    if (name.length < 2) ui.errs.name = 'err.name';
    if (!emailOk(email)) ui.errs.email = 'err.email';
    if (phone && !/^[+\d][\d\s]{6,}$/.test(phone)) ui.errs.phone = 'err.phone';
    if (Object.keys(ui.errs).length) { app.render(false, true); return app.focusErr(); }
    try { await API.Auth.update({ name, email, phone }); app.toast(t('saved')); go('perfil'); }
    catch (e) { ui.errs = { email: e.message }; app.render(false, true); app.focusErr(); }
  },
  async req(form) {
    const fd = new FormData(form); ui.errs = {};
    if (!fd.get('type')) ui.errs.type = 'err.type';
    if (!fd.get('station')) ui.errs.station = 'err.station';
    if (!fd.get('date') || fd.get('date') < todayStr()) ui.errs.rdate = 'err.date';
    if (Object.keys(ui.errs).length) { st.reqDraft = { type: fd.get('type'), station: fd.get('station'), date: fd.get('date'), time: fd.get('time'), notes: fd.get('notes') }; app.render(false, true); return app.focusErr(); }
    ui.busy = true; app.render(false, true);
    try {
      const r = await API.requestAssist({ type: fd.get('type'), station: fd.get('station'), date: fd.get('date'), time: fd.get('time'), notes: fd.get('notes').trim(), contact: fd.get('contact'), needs: NEEDS.filter(k => fd.has('n_' + k)) });
      ui.busy = false; st.reqDraft = null; ui.reqHighlight = r.id; save(); app.toast(t('rq.sent')); go('assistencia');
    } catch (e) { ui.busy = false; ui.errs = { type: e.message }; app.render(false, true); app.focusErr(); }
  },
  async ai(form) {
    const q = (new FormData(form).get('q') || '').trim();
    if (q.length < 3) { ui.errs = { aiq: 'ai.err' }; app.render(false, true); return app.focusErr(); }
    ui.errs = {}; ui.planBusy = true; ui.plan = null; app.render(false, true);
    const p = await AI.planTrip(q, { origin: st.search.o, lang: st.prefs.lang });
    ui.planBusy = false;
    if (!p.ok) { ui.plan = { ...p, q }; app.render(); return document.getElementById('plan')?.focus(); }
    await runPlan({ ...p, q });
  },
  async chat(form) {
    const v = new FormData(form).get('msg').trim(); if (!v) return;
    form.reset();
    ui.typing = true; const p = API.chatSend(v); await p; ui.typing = false; app.render(false, true); document.getElementById('msg')?.focus();
  }
};

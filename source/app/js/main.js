// Arrencada, enrutament, preferències i canals d'avís
import { setLang, t, LANGS, LANG_NAMES } from './i18n.js';
import { setPref } from './views.js';
import { st, load, save } from './store.js';
import { V, A, C, F, ui, onDlgClose, badgeCount, ensureDemoPw } from './views.js';
import * as API from './services.js';
import { icon } from './icons.js';
import * as AI from './ai.js';
import { app, go, esc } from './util.js';

const $ = id => document.getElementById(id);
const NAV = [['inici', 'home', 'nav.home'], ['viatges', 'route', 'nav.trips'], ['mode-viatge', 'train', 'nav.journey'], ['assistencia', 'assist', 'nav.assist'], ['accessibilitat', 'a11y', 'hdr.a11y']];
const SECTION = { resultats: 'viatges', detall: 'viatges', segueix: 'viatges', sollicitud: 'assistencia', xat: 'assistencia', trucada: 'assistencia', demo: 'accessibilitat' };
const FULL = ['benvinguda'];
let view = null, lastN = -1;

// ---------- Preferències → interfície ----------
app.apply = () => {
  const p = st.prefs, r = document.documentElement;
  setLang(p.lang, p.easy);
  r.lang = p.lang;
  r.style.fontSize = p.text + '%';
  r.classList.toggle('xl', p.text >= 140);
  r.style.colorScheme = p.theme === 'auto' ? '' : p.theme;
  r.classList.toggle('hc', p.contrast); r.classList.toggle('easy', p.easy); r.classList.toggle('simple', p.simple);
  r.classList.toggle('big', p.big); r.classList.toggle('nopicto', !p.picto); r.classList.toggle('rm', p.motion);
  document.title = t('app.name') + ' · ' + t('app.tag');
};

// ---------- Capçalera i navegació ----------
function chrome() {
  document.querySelector('.skip').textContent = t('skip');
  const n = badgeCount();
  $('hdr').innerHTML = `<a class="brand" href="#inici" aria-label="${t('app.name')}, ${t('nav.home')}">${logo}<span><b>${t('app.name')}</b><span class="small">${t('app.tag')}</span></span></a>
   <div class="hb">
    <button class="ib" data-act2="read" aria-label="${t('hdr.read')}" title="${t('hdr.read')}">${icon('speaker', false)}</button>
    <button class="ib" data-act2="theme" aria-label="${t('hdr.theme')}" title="${t('hdr.theme')}">${icon(isDark() ? 'sun' : 'moon', false)}</button>
    <label class="ib lang" title="${t('hdr.lang')}"><span class="sr">${t('hdr.lang')}</span>${icon('globe', false)}<select id="hlang" data-act2="lang">${LANGS.map(l => `<option value="${l}" ${st.prefs.lang === l ? 'selected' : ''} lang="${l}">${l.toUpperCase()} · ${LANG_NAMES[l]}</option>`).join('')}</select><b aria-hidden="true">${st.prefs.lang.toUpperCase()}</b></label>
   </div>`;
  const sec = SECTION[view] ?? view;
  $('nav').innerHTML = `<ul>${NAV.map(([h, i, k]) => `<li><a href="#${h}" ${sec === h ? 'aria-current="page"' : ''}>${icon(i, false)}<span>${t(k)}</span></a></li>`).join('')}</ul>`;
  $('nav').hidden = FULL.includes(view);
  $('foot').innerHTML = t('foot');
}
const isDark = () => st.prefs.theme === 'dark' || (st.prefs.theme === 'auto' && (document.documentElement.dataset.theme === 'dark' || (!document.documentElement.dataset.theme && matchMedia('(prefers-color-scheme: dark)').matches)));
const logo = `<svg class="logo" viewBox="0 0 40 40" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8f3300"/><stop offset=".55" stop-color="#b84300"/><stop offset="1" stop-color="#d4560a"/></linearGradient></defs><rect width="40" height="40" rx="12" fill="url(#lg)"/><circle cx="20" cy="11" r="3.2" fill="#fff"/><path d="M10 17l10 2.5 10-2.5M20 19.5v6M15.5 33l4.5-7.5 4.5 7.5" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

// ---------- Enrutament (hash simple) ----------
function route() {
  let h = location.hash.slice(1);
  if (!h) h = st.welcomed ? 'inici' : 'benvinguda';
  if (!V[h]) h = 'inici';
  const changed = h !== view;
  if (changed) { ui.errs = {}; if (h !== 'recuperar') ui.recStep = 1; }
  const first = view == null;
  view = h;
  app.render(changed && !first);
}
app.render = (focusTitle = false, keep = false) => {
  const y = scrollY, m = $('main'), vals = {};
  if (keep) m.querySelectorAll('input[id],select[id],textarea[id]').forEach(e => vals[e.id] = /checkbox|radio/.test(e.type) ? e.checked : e.value);
  const radios = keep ? [...m.querySelectorAll('input[type=radio]:checked')].map(e => e.name + '=' + e.value) : [];
  const ae = document.activeElement?.id;
  chrome();
  m.innerHTML = V[view]();
  { const pt = (m.querySelector('h1')?.textContent || '').trim(); document.title = (pt && view !== 'benvinguda' ? pt + ' · ' : '') + t('app.name'); }
  if (keep) {
    for (const [id, v] of Object.entries(vals)) { const e = $(id); if (e) /checkbox|radio/.test(e.type) ? e.checked = v : e.value = v; }
    radios.forEach(s => { const [n, v] = s.split('='); const e = m.querySelector(`input[name="${n}"][value="${v}"]`); if (e) e.checked = true; });
    if (ae && $(ae) && !document.querySelector('[aria-invalid=true]')) $(ae).focus();
  }
  if (focusTitle) {
    m.classList.add('enter'); clearTimeout(app._en); app._en = setTimeout(() => m.classList.remove('enter'), 700);
    scrollTo(0, 0); $('ptitle')?.focus({ preventScroll: true });
    if (st.prefs.tts) speak($('ptitle')?.textContent || '');
  } else scrollTo(0, y);
  if (view === 'trucada' && ui.call) tickCall();
};
app.focusErr = () => { const e = document.querySelector('[aria-invalid=true], .err[role=alert]'); e?.focus?.(); if (e && !e.matches('input,select,textarea')) { e.setAttribute('tabindex', '-1'); e.focus(); } };

// ---------- Avisos: visual, sonor, vibració, veu ----------
app.announce = msg => { const l = $('live'); l.textContent = ''; setTimeout(() => l.textContent = msg, 50); };
app.toast = msg => {
  const el = $('toast'); el.innerHTML = `${icon('check')}<span>${msg}</span>`; el.hidden = false;
  app.announce(el.textContent); clearTimeout(app._tt); app._tt = setTimeout(() => el.hidden = true, 4000);
};
app.alert = a => {
  if (!a) return;
  const p = st.prefs, msg = t(a.k, a.v);
  const l = $('alive'); l.textContent = ''; setTimeout(() => l.textContent = msg, 50);
  if (p.aVisual) { document.body.classList.remove('flashing'); void document.body.offsetWidth; document.body.classList.add('flashing'); }
  if (p.aSound && a.lvl !== 'lo') beep(a.lvl === 'hi' ? 2 : 1);
  if (p.aVib && a.lvl !== 'lo') try { navigator.vibrate?.(a.lvl === 'hi' ? [300, 120, 300] : 200); } catch (e) { }
  if (p.tts) speak(msg);
  if (view !== 'mode-viatge') app.toast(msg);
};
let actx = null;
function beep(n) {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    for (let i = 0; i < n; i++) {
      const o = actx.createOscillator(), g = actx.createGain(), t0 = actx.currentTime + i * 0.35;
      o.frequency.value = i ? 660 : 880; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.3, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.28);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.3);
    }
  } catch (e) { }
}
function speak(txt) {
  try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt.replace(/\s+/g, ' ').slice(0, 1200)); u.lang = { ca: 'ca-ES', es: 'es-ES', en: 'en-GB' }[st.prefs.lang]; u.rate = st.prefs.easy ? 0.9 : 1; speechSynthesis.speak(u); }
  catch (e) { app.toast(t('a.ttsNo')); }
}
app.voice = () => {
  const R = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!R) return app.toast(t('a.voiceNo'));
  try {
    const r = new R(); r.lang = { ca: 'ca-ES', es: 'es-ES', en: 'en-GB' }[st.prefs.lang]; r.interimResults = false;
    app.toast(t('a.listening'));
    r.onresult = e => {
      const s = e.results[0][0].transcript.toLowerCase();
      const map = [[/inici|inicio|home/, 'inici'], [/viatge|viaje|bitllet|billete|trip|ticket/, 'viatges'], [/ajuda|ayuda|assist|asist|help/, 'assistencia'], [/accessib|accesib/, 'accessibilitat']];
      const m = map.find(([re]) => re.test(s));
      if (m) go(m[1]); else app.toast(t('a.voiceUnknown', { s: esc(s) }));
    };
    r.onerror = () => app.toast(t('a.voiceErr'));
    r.start();
  } catch (e) { app.toast(t('a.voiceErr')); }
};

// ---------- Esdeveniments ----------
document.addEventListener('click', e => {
  const r = e.target.closest('[data-act2=read]');
  if (r) { speak(($('main').innerText || '')); return; }
  if (e.target.closest('[data-act2=theme]')) { setPref('theme', isDark() ? 'light' : 'dark'); app.render(); document.querySelector('[data-act2=theme]')?.focus(); return; }
  const el = e.target.closest('[data-act]');
  if (!el || el.matches('input,select')) return;
  const fn = A[el.dataset.act];
  if (!fn) return;
  if (el.tagName === 'A' && el.dataset.act === 'newreq') e.preventDefault();
  fn(el, e);
});
document.addEventListener('change', e => { if (e.target.id === 'hlang') { setPref('lang', e.target.value); app.render(); $('hlang')?.focus(); return; } const el = e.target.closest('[data-act]'); if (el && C[el.dataset.act]) C[el.dataset.act](el); });
document.addEventListener('submit', e => { const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault(); F[f.dataset.form]?.(f); });
document.addEventListener('keydown', e => {
  if (e.altKey && (e.key === 'a' || e.key === 'A')) { e.preventDefault(); go('accessibilitat'); }
  if (e.altKey && (e.key === 'h' || e.key === 'H')) { e.preventDefault(); go('assistencia'); }
});
$('dlg').addEventListener('close', onDlgClose);
addEventListener('hashchange', route);
addEventListener('online', () => app.toast(t('net.on')));
addEventListener('offline', () => app.toast(t('net.off')));

function tickCall() {
  const el = $('ctimer'); if (!el || !ui.call) return;
  const s = Math.floor((Date.now() - ui.call.start) / 1000); el.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
}
setInterval(() => {
  if (API.checkRequests() && ['assistencia', 'inici'].includes(view) && !document.querySelector('input:focus,textarea:focus,select:focus,dialog[open]')) app.render();
  else if (view === 'segueix' && !document.querySelector('dialog[open]')) app.render();
  else if (badgeCount() !== lastN) chrome();
  lastN = badgeCount();
}, 3000);
setInterval(tickCall, 1000);

// ---------- Arrencada ----------
load(); app.apply(); route(); ensureDemoPw();
// Foto opcional de portada: si existeix img/portada.jpg es fa servir de fons
{ const im = new Image(); im.onload = () => { document.documentElement.style.setProperty('--hero-img', 'url("' + new URL('img/franca.jpg', location.href).href + '")'); document.documentElement.classList.add('has-photo'); }; im.src = 'img/franca.jpg'; }
// Si una foto no existeix, es treu i es veu la il·lustració
// IA: s'activa quan la pàgina s'obre dins de Claude
(async () => {
  AI.getDictation().then(d => { if (d) { ui.dict = true; app.render(false, true); } });
  const s = await AI.getSample(); if (s) { ui.aiOn = true; app.render(false, true); }
})();
document.addEventListener('error', e => { if (e.target.classList?.contains('ph')) e.target.remove(); }, true);

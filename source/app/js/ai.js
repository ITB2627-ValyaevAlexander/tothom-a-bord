// Capa d'IA de l'app.
// - Si la pàgina s'obre dins de Claude amb la capacitat «sample», fa servir Claude.
// - Si no (per exemple, la versió sense connexió), fa servir un intèrpret local de regles.
// La resta de l'app només crida planTrip(), chatReply() i explainEasy().
import { STATIONS } from './data.js';
import { todayStr, addDays } from './util.js';

let samplePromise = null;
export function getSample() {
  if (!samplePromise) {
    samplePromise = (async () => {
      try { return window.claude?.use ? await window.claude.use('sample') : null; } catch (e) { return null; }
    })();
  }
  return samplePromise;
}
let dictPromise = null;
export function getDictation() {
  if (!dictPromise) dictPromise = (async () => { try { return window.claude?.use ? await window.claude.use('dictation') : null; } catch (e) { return null; } })();
  return dictPromise;
}
let aiOff = false; // si l'usuari no dona permís, no tornem a preguntar
const LANGN = { ca: 'català', es: 'castellano', en: 'English' };

// ---------- Intèrpret local (sense connexió) ----------
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’'·.-]/g, ' ').replace(/\s+/g, ' ');
// Noms d'estacions: tots els noms oficials + formes curtes i en castellà
const EXTRA = { sants: ['sants', 'estacion de sants'], pcat: ['placa catalunya', 'plaza cataluna', 'catalunya', 'cataluna'], pgracia: ['passeig de gracia', 'paseo de gracia'],
  aeroport: ['aeroport', 'aeropuerto', 'airport', 'prat airport', 'aeroport t2', 'terminal 2'], prat: ['el prat'], arc: ['arco de triunfo'], clot: ['clot'],
  hospitalet: ['hospitalet'], sagrera: ['sagrera'], sandreu: ['sant andreu', 'san andres'], molins: ['molins'], feliu: ['sant feliu', 'san feliu'],
  montcada: ['montcada'], granollers: ['granollers'], cerdanyola: ['cerdanyola'], sabadell: ['sabadell'], terrassa: ['terrassa', 'tarrasa'],
  vilanovailageltr: ['vilanova', 'villanueva'], castellbellmonis: ['monistrol', 'castellbell'], martorellcentral: ['martorell'], vilafrancadelpen: ['vilafranca'],
  santsadurnidanoi: ['sant sadurni', 'san sadurni'], santvicencdecald: ['sant vicenc', 'san vicente de calders'], girona: ['gerona'], figueres: ['figueras'],
  lleida: [], vic: ['vich'], puigcerda: ['puigcerda'], portaventura: ['portaventura', 'port aventura'], cornellacentre: ['cornella'], santcugatcollfav: ['sant cugat', 'san cugat'],
  rubicanvallhonra: ['rubi'], molletsantfost: ['mollet'], barberadelvalles: ['barbera'], franca: ['estacio de franca', 'estacion de francia', 'francia'],
  lagarriga: ['la garriga', 'garriga'], elmasnou: ['masnou'], elvendrell: ['vendrell'], vilaseca: ['vila seca', 'vilaseca'], latordequerol: ['tor de querol'],
  ribesdefreser: ['ribes'], lamolina: ['la molina', 'molina'], santceloni: ['sant celoni', 'san celoni'], macanetmassanes: ['macanet', 'massanes'],
  altafullatamarit: ['altafulla'], premiademar: ['premia'], arenysdemar: ['arenys'], canetdemar: ['canet'], pinedademar: ['pineda'], malgratdemar: ['malgrat'] };
const ALIAS = {};
for (const [id, s] of Object.entries(STATIONS)) ALIAS[id] = [norm(s.n).trim(), ...(EXTRA[id] || [])];
// Llocs coneguts que no són estacions → estació de Rodalies més propera
const PLACES = [
  [['sagrada familia'], 'clot', 'Sagrada Família'], [['camp nou', 'spotify camp nou'], 'sants', 'Camp Nou'], [['placa espanya', 'plaza espana', 'fira montjuic', 'montjuic'], 'sants', 'Montjuïc'],
  [['rambla', 'liceu', 'barri gotic', 'barrio gotico', 'catedral de barcelona'], 'pcat', 'la Rambla'], [['barceloneta', 'port vell', 'ciutadella', 'zoo de barcelona', 'hospital del mar'], 'franca', 'la Barceloneta'],
  [['park guell', 'parc guell', 'gracia'], 'pgracia', 'Gràcia'], [['hospital de sant pau', 'sant pau'], 'clot', 'l’Hospital de Sant Pau'], [['hospital de bellvitge', 'fira gran via'], 'bellvitge', 'Bellvitge'],
  [['universitat autonoma', 'uab', 'autonoma'], 'cerdanyolauniver', 'la UAB'], [['montserrat'], 'castellbellmonis', 'Montserrat'], [['nuria', 'vall de nuria'], 'ribesdefreser', 'la Vall de Núria'],
  [['andorra'], 'puigcerda', 'Andorra'], [['masella'], 'lamolina', 'Masella'], [['lloret'], 'blanes', 'Lloret de Mar'], [['tossa'], 'blanes', 'Tossa de Mar'], [['costa brava'], 'blanes', 'la Costa Brava'],
  [['salou', 'cambrils', 'ferrari land'], 'portaventura', 'Salou'], [['cadaques', 'roses', 'empuriabrava', 'l escala', 'besalu'], 'figueres', 'l’Empordà'],
  [['sant feliu de guixols', 'platja d aro', 'palamos', 'olot', 'banyoles'], 'girona', 'les comarques gironines'], [['circuit', 'circuit de catalunya'], 'montmelo', 'el Circuit'],
  [['la roca village', 'la roca'], 'cardedeu', 'La Roca Village'], [['montseny'], 'santceloni', 'el Montseny'], [['santa coloma'], 'santadriadebesos', 'Santa Coloma'],
  [['can ruti', 'germans trias'], 'badalona', 'Can Ruti'], [['igualada'], 'martorellcentral', 'Igualada'], [['terminal 1', 'aeroport t1', 't1'], 'aeroport', 'la T1 (bus llançadora des de la T2)']
].flatMap(([als, id, n]) => als.map(a => ({ a, id, n })));

function findStations(s) {
  const hits = [];
  const has = (a) => { const m = new RegExp('(^|\\s)' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=\\s|$)').exec(s); return m ? m.index + m[1].length : -1; };
  for (const [id, al] of Object.entries(ALIAS)) for (const a of al) { const i = has(a); if (i >= 0) { hits.push({ id, i, len: a.length }); break; } }
  for (const p of PLACES) { const i = has(p.a); if (i >= 0) hits.push({ id: p.id, i, len: p.a.length, place: p.n }); }
  // «el prat» i «prat airport» no s'han de solapar amb aeroport
  hits.sort((a, b) => a.i - b.i || b.len - a.len);
  const out = []; let end = -1;
  for (const h of hits) if (h.i >= end) { out.push(h); end = h.i + h.len; }
  return out;
}
export function localPlan(text, ctx) {
  const s = ' ' + norm(text) + ' ';
  const st = findStations(s);
  let o = null, d = null;
  const toRe = /\b(a|cap a|fins a|hacia|hasta|to|para|per anar a|para ir a)\s+$/;
  const fromRe = /\b(de|des de|desde|from)\s+$/;
  for (const h of st) {
    const before = s.slice(Math.max(0, h.i - 14), h.i);
    if (fromRe.test(before) && !o) o = h.id; else if (toRe.test(before) && !d) d = h.id;
  }
  const rest = st.map(h => h.id).filter(id => id !== o && id !== d);
  if (!d && rest.length) d = rest.pop();
  if (!o && rest.length) o = rest.shift();
  if (!o) o = ctx.origin || 'sants';
  let date = todayStr();
  if (/\b(dema passat|pasado manana|day after tomorrow)\b/.test(s)) date = addDays(todayStr(), 2);
  else { const nMan = (s.match(/\bmanana\b/g) || []).length, morn = /\b(por|de|a) la manana\b/.test(s) ? 1 : 0;
    if (/\b(dema|tomorrow)\b/.test(s) || nMan > morn) date = addDays(todayStr(), 1); }
  let time = null;
  const m = s.match(/\b(?:a les|a las|a la|at|sobre les|sobre las|cap a les)?\s*(\d{1,2})(?:[:h.](\d{2}))?\s*(h|am|pm)?\b/);
  if (m && /(a les|a las|a la|at|sobre|cap a|\d[:h])/.test(m[0])) { let hh = +m[1]; if (m[3] === 'pm' && hh < 12) hh += 12; if (hh < 24) time = hh * 60 + (+m[2] || 0); }
  else if (/\b(mati|(por|de|a) la manana|morning)\b/.test(s)) time = 9 * 60;
  else if (/\b(tarda|por la tarde|afternoon)\b/.test(s)) time = 17 * 60;
  else if (/\b(nit|noche|evening)\b/.test(s)) time = 20 * 60;
  const wheel = /\b(cadira|silla|wheelchair|ruedas|rodes|scooter)\b/.test(s);
  const walk = /\b(bastó|baston|caminador|andador|crosses|muletas|walker|cane|em costa caminar|me cuesta andar)\b/.test(s);
  const help = wheel || walk || /\b(ajuda|ayuda|help|acompany|acompan|assistencia|asistencia|cego|ciego|cec|blind|no hi veig|no veo|sord|sordo|deaf|perdo|pierdo|perdut|perdido)\b/.test(s);
  const blind = /\b(cec|cega|ciego|ciega|blind|no hi veig|no veo|baixa visio|baja vision)\b/.test(s);
  const filters = { stepfree: wheel || walk, lowfloor: wheel, assist: help, direct: /\b(directe|directo|direct|sense transbord|sin transbordo)\b/.test(s) };
  const type = blind ? 'orient' : wheel || walk ? 'board' : help ? 'orient' : null;
  const pl = st.find(h => h.place && h.id === d);
  const say = pl ? ({ ca: `L’estació de Rodalies més propera a ${pl.place} és ${STATIONS[d].n}.`, es: `La estación de Rodalies más cercana a ${pl.place} es ${STATIONS[d].n}.`,
    en: `The nearest Rodalies station to ${pl.place} is ${STATIONS[d].n}.` })[ctx.lang] || '' : '';
  return { o, d, date, time, filters, assist: { needed: help, type }, ok: !!d && o !== d, source: 'local', say };
}

// ---------- Planificador amb IA ----------
export async function planTrip(text, ctx) {
  const sample = aiOff ? null : await getSample();
  if (!sample) return localPlan(text, ctx);
  const list = Object.entries(STATIONS).map(([id, s]) => `${id}=${s.n}`).join('; ');
  const prompt = `Ets l'intèrpret d'una app d'acompanyament ferroviari (Rodalies, dades simulades). Converteix la petició d'una persona (sovint gran) en un pla.
Avui és ${todayStr()} (format AAAA-MM-DD). Estació per defecte d'origen si no se'n diu cap: ${ctx.origin || 'sants'}.
Estacions disponibles (id=nom): ${list}.
Tipus d'assistència: board (pujar o baixar del tren), orient (orientació a l'estació), transfer (transbord), onboard (ajuda durant el viatge).
Respon NOMÉS amb JSON: {"o": id|null, "d": id|null, "date": "AAAA-MM-DD", "time": minuts des de mitjanit|null, "filters": {"stepfree": bool, "lowfloor": bool, "assist": bool, "direct": bool}, "assist": {"needed": bool, "type": "board"|"orient"|"transfer"|"onboard"|null}, "say": "una frase curta i amable en ${LANGN[ctx.lang] || 'català'} que expliqui què faràs"}.
Si la persona va amb cadira de rodes, caminador o li costa caminar: stepfree=true, lowfloor=true si és cadira, assist.needed=true i type="board". Si no hi veu o es perd: type="orient". Si la persona diu un lloc que no és una estació (barri, monument, platja, poble, hospital, etc.), tria l'estació de la llista més propera i explica-ho a "say" (p. ex. «L'estació més propera a la Sagrada Família és El Clot-Aragó»). Per calcular rutes l'app ja fa servir tota la xarxa de Rodalies. No t'inventis estacions fora de la llista.
Petició: """${text.slice(0, 400)}"""`;
  try {
    const r = await sample.json(prompt, { modelTier: 'quick' });
    const ok = r && STATIONS[r.d] && (!r.o || STATIONS[r.o]);
    if (!ok) return { ...localPlan(text, ctx), say: r?.say };
    const o = STATIONS[r.o] ? r.o : (ctx.origin || 'sants');
    const date = /^\d{4}-\d{2}-\d{2}$/.test(r.date || '') && r.date >= todayStr() ? r.date : todayStr();
    const time = Number.isFinite(r.time) && r.time >= 0 && r.time < 1440 ? Math.round(r.time) : null;
    const f = r.filters || {};
    const types = ['board', 'orient', 'transfer', 'onboard'];
    return { o, d: r.d, date, time, filters: { stepfree: !!f.stepfree, lowfloor: !!f.lowfloor, assist: !!f.assist, direct: !!f.direct },
      assist: { needed: !!r.assist?.needed, type: types.includes(r.assist?.type) ? r.assist.type : null },
      say: typeof r.say === 'string' ? r.say.slice(0, 220) : '', ok: o !== r.d, source: 'ai' };
  } catch (e) {
    if (e?.code === 'not_granted') aiOff = true;
    return localPlan(text, ctx);
  }
}

// ---------- Xat d'assistència ----------
export async function chatReply(history, ctx) {
  const sample = aiOff ? null : await getSample();
  if (!sample) return null; // l'app fa servir les respostes locals
  const sys = `Ets l'assistent d'atenció d'una app d'acompanyament ferroviari per a Rodalies pensada per a gent gran i persones amb discapacitat. És una DEMO amb dades simulades: no ets personal real de RENFE i no pots fer gestions reals.
Respon en ${LANGN[ctx.lang] || 'català'}, amb frases curtes i clares${ctx.easy ? ' (lectura fàcil: màxim 3 frases molt simples)' : ' (màxim 4 frases)'}. Sigues càlid i concret.
L'app té: Viatges (cercar trajectes, filtres sense graons, tren de pis baix, assistència), Mode viatge (acompanyament parada a parada), Assistència (demanar ajuda per pujar o baixar, orientació, transbord, durant el viatge) i Accessibilitat (text gran, contrast, veu, avisos visuals, sonors i vibració). No hi ha bitllets ni comptes.
Estat simulat d'ascensors avariats: ${ctx.lifts}. Si és una emergència, digues que truqui al 112. No demanis mai dades personals.`;
  const msgs = history.slice(-10).map(m => ({ role: m.me ? 'user' : 'assistant', content: m.text || m.k || '' })).filter(m => m.content);
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  if (!msgs.length) return null;
  msgs[0] = { role: 'user', content: sys + '\n\nMissatge de la persona: ' + msgs[0].content };
  try { const r = await sample(msgs, { modelTier: 'quick', cache: false }); return (r.text || '').trim().slice(0, 900) || null; }
  catch (e) { if (e?.code === 'not_granted') aiOff = true; return null; }
}

// ---------- Explica-m'ho fàcil ----------
export async function explainEasy(text, ctx) {
  const sample = aiOff ? null : await getSample();
  if (!sample) return null;
  try {
    const r = await sample(`Reescriu aquest avís de tren en lectura fàcil, en ${LANGN[ctx.lang] || 'català'}, per a una persona gran: màxim 3 frases curtes, i digues què ha de fer. No afegeixis informació nova.\n\nAvís: ${text.slice(0, 600)}`, { modelTier: 'quick' });
    return (r.text || '').trim().slice(0, 500) || null;
  } catch (e) { if (e?.code === 'not_granted') aiOff = true; return null; }
}
export const aiAvailable = async () => !aiOff && !!(await getSample());

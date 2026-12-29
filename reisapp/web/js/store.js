// Eerst lokaal, dan de server. Kinderen kunnen dus gewoon door zonder internet.
import { plus, vandaag, verschil } from './util.js';
import { SOORTEN } from './art.js';

const lees = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const schrijf = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const app = { state: lees('reis.state', null), weer: lees('reis.weer', {}), plekken: {}, sjabloon: null, kaart: [], online: false };
let wachtrij = lees('reis.wachtrij', []);
const luisteraars = new Set();
export const bijWijziging = f => (luisteraars.add(f), () => luisteraars.delete(f));
const meld = wat => luisteraars.forEach(f => f(wat));

export const ouder = { get token() { return sessionStorage.getItem('reis.ouder') || ''; }, set token(t) { t ? sessionStorage.setItem('reis.ouder', t) : sessionStorage.removeItem('reis.ouder'); } };

export class ApiFout extends Error { constructor(m, status) { super(m); this.status = status; } }
export async function api(method, pad, body) {
  let r;
  try {
    r = await fetch('api/' + pad, { method, headers: { 'Content-Type': 'application/json', 'X-Parent-Token': ouder.token }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(method === 'GET' ? 9000 : 60000) });
  } catch { throw new ApiFout('Geen verbinding met thuis.', 0); }
  let d; try { d = await r.json(); } catch { throw new ApiFout('Geen verbinding met thuis.', r.status === 401 ? 0 : r.status); } // bv. verlopen Home Assistant-sessie
  if (!r.ok) { if (r.status === 401) ouder.token = ''; throw new ApiFout(d.error || 'Dat lukte niet.', r.status); }
  return d;
}

function verwerk(ops) {
  for (const o of ops) { const mijn = (app.state.progress[o.who] ||= {}); if ((mijn[o.key]?.at ?? -1) <= o.at) mijn[o.key] = { v: o.value, at: o.at }; }
}
export function neemOver(s) { app.state = s; verwerk(wachtrij); schrijf('reis.state', s); app.online = true; }

export async function laad() {
  const [p, t, k] = await Promise.all(['places', 'template', 'map'].map(n => fetch(`data/${n}.json`).then(r => r.json())));
  app.plekken = Object.fromEntries(p.map(x => [x.id, x])); app.sjabloon = t; app.kaart = k;
  await ververs();
}
export async function ververs() {
  try {
    const s = await api('GET', 'state'), was = JSON.stringify([app.state?.family, app.state?.trips, app.state?.progress]);
    neemOver(s); stuur();
    if (was !== JSON.stringify([s.family, s.trips, s.progress])) meld('state');
  } catch { app.online = false; }
}

let bezig = false;
export async function stuur() {
  if (bezig || !wachtrij.length) return;
  bezig = true;
  // Kleine porties, want tekeningen zijn groot.
  const deel = []; let n = 0; for (const o of wachtrij) { n += JSON.stringify(o).length; if (deel.length && n > 3e6 || deel.length >= 100) break; deel.push(o); }
  try {
    const r = await api('POST', 'progress', { ops: deel });
    wachtrij = wachtrij.filter(o => !deel.includes(o)); schrijf('reis.wachtrij', wachtrij);
    app.state.progress = r.progress; verwerk(wachtrij); schrijf('reis.state', app.state); app.online = true;
    bezig = false; if (wachtrij.length) stuur();
  } catch { app.online = false; bezig = false; }
}
export const wachtend = () => wachtrij.length;

export const weet = (pid, key, d = null) => app.state?.progress?.[pid]?.[key]?.v ?? d;
/** Geeft false als het apparaat vol zit: dan is het niet veilig bewaard. */
export function onthoud(pid, key, value) {
  const op = { who: pid, key, value, at: Date.now() };
  wachtrij = wachtrij.filter(o => !(o.who === pid && o.key === key)); wachtrij.push(op);
  const ok = schrijf('reis.wachtrij', wachtrij); verwerk([op]); stuur(); return ok;
}
export const beeld = v => v?.media ? 'media/' + v.media : typeof v === 'string' && v.startsWith('data:image/') ? v : '';

// --- Afgeleide gegevens ---
export const persoon = id => app.state?.family.find(m => m.id === id);
export const niveau = m => m.level !== 'auto' ? m.level : m.role === 'ouder' ? 'avonturier' : !m.reads ? 'kijker' : m.age >= 9 ? 'avonturier' : 'ontdekker';
export const reis = id => app.state?.trips.find(t => t.id === id);
export const datumVan = (t, dag) => plus(t.start, t.days.indexOf(dag));
export const eind = t => plus(t.start, t.days.length - 1);
export function actief() { // de reis van nu, anders de eerstvolgende, anders de laatste
  const v = vandaag(), r = [...(app.state?.trips || [])].sort((a, b) => a.start.localeCompare(b.start));
  return r.find(t => eind(t) >= v) || r.at(-1);
}
export const dagVandaag = t => t.days[verschil(t.start, vandaag())];
export const opSlot = (t, dag, act) => act.surprise && datumVan(t, dag) > vandaag();
export function info(act) {
  const s = SOORTEN[act.type] || SOORTEN.vrij, p = app.plekken[act.placeId], c = act.content || {};
  const i = { ...s, ...p, ...c, soort: act.type, icon: p?.icon || s.icon, naam: s.naam, plek: p, mission: { ...s.mission, ...p?.mission, ...c.mission }, facts: { ...p?.facts, ...c.facts } };
  if (act.say) i.k = act.say;
  return i;
}
export async function haalWeer(t) {
  if (!t || app.state?.weather === false) return;
  const v = vandaag(), dagen = t.days.filter(d => { const n = verschil(v, datumVan(t, d)); return n >= 0 && n < 15; });
  const plek = d => `${d.lat.toFixed(2)},${d.lon.toFixed(2)}`; let nieuw = false;
  for (const k of new Set(dagen.map(plek))) {
    if (app.weer[k]?.op > Date.now() - 36e5) continue;
    const [lat, lon] = k.split(',');
    try { app.weer[k] = { op: Date.now(), days: (await api('GET', `weather?lat=${lat}&lon=${lon}`)).days }; nieuw = true; } catch { break; }
  }
  if (nieuw) { schrijf('reis.weer', app.weer); meld('weer'); }
}
export const weerOp = (t, dag) => app.weer[`${dag.lat.toFixed(2)},${dag.lon.toFixed(2)}`]?.days[datumVan(t, dag)];
export const weerWoord = c => c <= 1 ? 'zonnig' : c <= 3 ? 'wolken' : c <= 48 ? 'mist' : c >= 71 && c <= 77 || c === 85 || c === 86 ? 'sneeuw' : c >= 95 ? 'onweer' : 'regen';
export const RANGEN = [[0, 'Scheepsjongen'], [80, 'Roeier'], [200, 'Uitkijk'], [380, 'Stuurman'], [650, 'Kapitein'], [1000, 'Jarl']];
export function punten(pid) {
  const w = { done: 10, quiz: 15, mission: 10, log: 20, draw: 15, geheim: 25, mood: 5 };
  return Object.entries(app.state?.progress?.[pid] || {}).reduce((s, [k, { v }]) => { const t = k.split(':')[0]; return s + (t === 'bingo' ? (v?.length || 0) * 2 : t === 'quiz' ? (v?.ok ? 15 : 0) : v ? w[t] || 0 : 0); }, 0);
}

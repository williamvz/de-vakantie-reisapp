// Local first, then the server, so children can carry on without internet.
import { addDays, today, daysBetween } from './util.js';
import { TYPES } from './art.js';
import { L, entry, lang, loadLanguages, stories, exampleTrip } from './i18n.js';

const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

export const app = { state: read('le.state', null), weather: read('le.weather', {}), chart: [], online: false, base: [], get places() { return (byLanguage[lang()] ||= Object.fromEntries(this.base.map(p => [p.id, { ...p, ...stories()[p.id] }]))); }, get template() { return exampleTrip(); } };
const byLanguage = {}; // places with their stories, per language
let queue = read('le.queue', []);
const listeners = new Set();
export const onChange = f => (listeners.add(f), () => listeners.delete(f));
const notify = what => listeners.forEach(f => f(what));

export const parent = { get token() { return sessionStorage.getItem('le.parent') || ''; }, set token(t) { t ? sessionStorage.setItem('le.parent', t) : sessionStorage.removeItem('le.parent'); } };

export class ApiError extends Error { constructor(m, status) { super(m); this.status = status; } }
export async function api(method, path, body) {
  let r;
  try {
    r = await fetch('api/' + path, { method, headers: { 'Content-Type': 'application/json', 'X-Parent-Token': parent.token }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(method === 'GET' ? 9000 : 60000) });
  } catch { throw new ApiError(L('errors.offline'), 0); }
  let d; try { d = await r.json(); } catch { throw new ApiError(L('errors.offline'), r.status === 401 ? 0 : r.status); } // e.g. an expired Home Assistant session
  if (!r.ok) { if (r.status === 401) parent.token = ''; throw new ApiError(entry('errors.' + d.code) ? L('errors.' + d.code, { field: entry('fields.' + d.field) || d.field }) : d.error || L('errors.failed'), r.status); }
  return d;
}

function merge(ops) {
  for (const o of ops) { const mine = (app.state.progress[o.who] ||= {}); if ((mine[o.key]?.at ?? -1) <= o.at) mine[o.key] = { v: o.value, at: o.at }; }
}
export function adopt(s) { app.state = s; merge(queue); write('le.state', s); app.online = true; }

export async function load() {
  const [p, k] = await Promise.all([...['places', 'map'].map(n => fetch(`data/${n}.json`).then(r => r.json())), loadLanguages()]);
  app.base = p; app.chart = k;
  await refresh();
}
export async function refresh() {
  try {
    const s = await api('GET', 'state'), was = JSON.stringify([app.state?.family, app.state?.trips, app.state?.progress]);
    adopt(s); flush();
    if (was !== JSON.stringify([s.family, s.trips, s.progress])) notify('state');
  } catch { app.online = false; }
}

let busy = false;
export async function flush() {
  if (busy || !queue.length) return;
  busy = true;
  // Small batches, because drawings are large.
  const part = []; let n = 0; for (const o of queue) { n += JSON.stringify(o).length; if (part.length && n > 3e6 || part.length >= 100) break; part.push(o); }
  try {
    const r = await api('POST', 'progress', { ops: part });
    queue = queue.filter(o => !part.includes(o)); write('le.queue', queue);
    app.state.progress = r.progress; merge(queue); write('le.state', app.state); app.online = true;
    busy = false; if (queue.length) flush();
  } catch { app.online = false; busy = false; }
}
export const pending = () => queue.length;

export const recall = (pid, key, d = null) => app.state?.progress?.[pid]?.[key]?.v ?? d;
/** Returns false when the device is full: then it is not safely stored. */
export function remember(pid, key, value) {
  const op = { who: pid, key, value, at: Date.now() };
  queue = queue.filter(o => !(o.who === pid && o.key === key)); queue.push(op);
  const ok = write('le.queue', queue); merge([op]); flush(); return ok;
}
export const imageOf = v => v?.media ? 'media/' + v.media : typeof v === 'string' && v.startsWith('data:image/') ? v : '';

// --- Derived data ---
export const person = id => app.state?.family.find(m => m.id === id);
export const levelOf = m => m.level !== 'auto' ? m.level : m.role === 'parent' ? 'adventurer' : !m.reads ? 'spotter' : m.age >= 9 ? 'adventurer' : 'explorer';
export const trip = id => app.state?.trips.find(t => t.id === id);
export const dateOf = (t, day) => addDays(t.start, t.days.indexOf(day));
export const endOf = t => addDays(t.start, t.days.length - 1);
export function activeTrip() { // the current trip, else the next one, else the last one
  const v = today(), r = [...(app.state?.trips || [])].sort((a, b) => a.start.localeCompare(b.start));
  return r.find(t => endOf(t) >= v) || r.at(-1);
}
export const todayOf = t => t.days[daysBetween(t.start, today())];
export const locked = (t, day, act) => act.surprise && dateOf(t, day) > today();
export function info(act) {
  const type = TYPES[act.type] ? act.type : 'free', s = { ...TYPES[type], ...entry('types.' + type) }, p = app.places[act.placeId], c = act.content || {};
  const i = { ...s, ...p, ...c, icon: p?.icon || s.icon, place: p, missions: { ...s.missions, ...p?.missions, ...c.missions }, facts: { ...p?.facts, ...c.facts } };
  if (act.say) i.spotter = act.say;
  return i;
}
export async function fetchWeather(t) {
  if (!t || app.state?.weather === false) return;
  const v = today(), days = t.days.filter(d => { const n = daysBetween(v, dateOf(t, d)); return n >= 0 && n < 15; });
  const place = d => `${d.lat.toFixed(2)},${d.lon.toFixed(2)}`; let fresh = false;
  for (const k of new Set(days.map(place))) {
    if (app.weather[k]?.at > Date.now() - 36e5) continue;
    const [lat, lon] = k.split(',');
    try { app.weather[k] = { at: Date.now(), days: (await api('GET', `weather?lat=${lat}&lon=${lon}`)).days }; fresh = true; } catch { break; }
  }
  if (fresh) { write('le.weather', app.weather); notify('weather'); }
}
export const weatherOn = (t, day) => app.weather[`${day.lat.toFixed(2)},${day.lon.toFixed(2)}`]?.days[dateOf(t, day)];
export const weatherWord = c => c <= 1 ? 'sunny' : c <= 3 ? 'cloudy' : c <= 48 ? 'fog' : c >= 71 && c <= 77 || c === 85 || c === 86 ? 'snow' : c >= 95 ? 'thunder' : 'rain';
export const RANKS = [0, 80, 200, 380, 650, 1000]; // points; the names are in the language files
export function points(pid) {
  const w = { done: 10, quiz: 15, mission: 10, log: 20, draw: 15, secret: 25, mood: 5 };
  return Object.entries(app.state?.progress?.[pid] || {}).reduce((s, [k, { v }]) => { const t = k.split(':')[0]; return s + (t === 'bingo' ? (v?.length || 0) * 2 : t === 'quiz' ? (v?.ok ? 15 : 0) : v ? w[t] || 0 : 0); }, 0);
}

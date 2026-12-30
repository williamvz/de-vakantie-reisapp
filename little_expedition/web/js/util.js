import { L, locale } from './i18n.js';

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = v => v === false || v == null ? '' : Array.isArray(v) ? v.map(val).join('') : v instanceof Raw ? v.s : esc(v);
/** Template that escapes everything, except what comes from html`` or raw() itself. */
export const html = (s, ...v) => raw(s.reduce((o, p, i) => o + val(v[i - 1]) + p));

// --- Dates: always yyyy-mm-dd in local time ---
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fromIso = s => new Date(s + 'T12:00:00');
export const addDays = (s, n) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const daysBetween = (a, b) => Math.round((fromIso(b) - fromIso(a)) / 864e5);
export const ahead = { get: () => sessionStorage.getItem('le.today'), set: v => v ? sessionStorage.setItem('le.today', v) : sessionStorage.removeItem('le.today') };
export const today = () => ahead.get() || iso(new Date());
export const formatDate = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => fromIso(s).toLocaleDateString(locale(), o);
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(16).padStart(2, '0')).join('');

/** Solar altitude in degrees for a place and moment (approximation, plenty for colouring a sky). */
export function sunAltitude(lat, lon, moment) {
  const n = moment / 864e5 + 2440587.5 - 2451545, rad = Math.PI / 180;
  const g = (357.528 + .9856003 * n) * rad, L = 280.46 + .9856474 * n;
  const la = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * rad, ob = 23.439 * rad;
  const ra = Math.atan2(Math.cos(ob) * Math.sin(la), Math.cos(la)), de = Math.asin(Math.sin(ob) * Math.sin(la));
  const hour = (18.697374558 + 24.06570982441908 * n) * 15 * rad + lon * rad - ra;
  return Math.asin(Math.sin(lat * rad) * Math.sin(de) + Math.cos(lat * rad) * Math.cos(de) * Math.cos(hour)) / rad;
}
/** Sunrise and sunset as hh:mm (local time of this device), or `always` when the sun stays up or down. */
export function sunTimes(lat, lon, day) {
  const zero = new Date(day + 'T00:00:00').getTime(); let up, down, previous = sunAltitude(lat, lon, zero);
  const start = previous > -.83;
  for (let m = 4; m <= 1440; m += 4) { const h = sunAltitude(lat, lon, zero + m * 6e4); if (previous <= -.83 && h > -.83) up = m; if (previous > -.83 && h <= -.83) down = m; previous = h; }
  if (up == null && down == null) return { always: start ? 'up' : 'below' };
  const f = m => m == null ? L('after_midnight') : `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return { up: f(up), down: f(down) };
}
export const PART_HOUR = { morning: 9, afternoon: 14, evening: 20 };
export const kilometres = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(x))); };
export function shuffler(seed) { let s = [...String(seed)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r(); return a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }; }

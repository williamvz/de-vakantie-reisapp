class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = s => new Raw(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = v => v === false || v == null ? '' : Array.isArray(v) ? v.map(val).join('') : v instanceof Raw ? v.s : esc(v);
/** Sjabloon dat alles ontsmet, behalve wat zelf uit html`` of raw() komt. */
export const html = (s, ...v) => raw(s.reduce((o, p, i) => o + val(v[i - 1]) + p));

// --- Datums: altijd als jjjj-mm-dd in lokale tijd ---
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const uitIso = s => new Date(s + 'T12:00:00');
export const plus = (s, n) => { const d = uitIso(s); d.setDate(d.getDate() + n); return iso(d); };
export const verschil = (a, b) => Math.round((uitIso(b) - uitIso(a)) / 864e5);
export const vooruit = { get: () => sessionStorage.getItem('reis.vandaag'), set: v => v ? sessionStorage.setItem('reis.vandaag', v) : sessionStorage.removeItem('reis.vandaag') };
export const vandaag = () => vooruit.get() || iso(new Date());
export const datum = (s, o = { weekday: 'long', day: 'numeric', month: 'long' }) => uitIso(s).toLocaleDateString('nl-NL', o);
export const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(16).padStart(2, '0')).join('');

/** Zonshoogte in graden op een plek en moment (benadering, ruim goed genoeg om een hemel te kleuren). */
export function zonhoogte(lat, lon, moment) {
  const n = moment / 864e5 + 2440587.5 - 2451545, rad = Math.PI / 180;
  const g = (357.528 + .9856003 * n) * rad, L = 280.46 + .9856474 * n;
  const la = (L + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * rad, ob = 23.439 * rad;
  const ra = Math.atan2(Math.cos(ob) * Math.sin(la), Math.cos(la)), de = Math.asin(Math.sin(ob) * Math.sin(la));
  const uur = (18.697374558 + 24.06570982441908 * n) * 15 * rad + lon * rad - ra;
  return Math.asin(Math.sin(lat * rad) * Math.sin(de) + Math.cos(lat * rad) * Math.cos(de) * Math.cos(uur)) / rad;
}
/** Zonsop- en ondergang als minuten na middernacht (lokale tijd van dit apparaat), of 'op'/'onder'. */
export function zontijden(lat, lon, dag) {
  const nul = new Date(dag + 'T00:00:00').getTime(); let op, neer, vorige = zonhoogte(lat, lon, nul);
  const start = vorige > -.83;
  for (let m = 4; m <= 1440; m += 4) { const h = zonhoogte(lat, lon, nul + m * 6e4); if (vorige <= -.83 && h > -.83) op = m; if (vorige > -.83 && h <= -.83) neer = m; vorige = h; }
  if (op == null && neer == null) return { altijd: start ? 'op' : 'onder' };
  const f = m => m == null ? 'na middernacht' : `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  return { op: f(op), neer: f(neer) };
}
export const DEEL_UUR = { ochtend: 9, middag: 14, avond: 20 };
export const kilometer = (a, b) => { const r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lon - a.lon) * r / 2) ** 2; return Math.round(12742 * Math.asin(Math.sqrt(x))); };
export function husselaar(zaad) { let s = [...String(zaad)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < 5; i++) r(); return a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }; }

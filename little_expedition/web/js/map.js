// A real map (Natural Earth), fully offline. Drag, pinch and a route that reveals itself.
import { L, locale } from './i18n.js';
import { app, todayOf } from './store.js';
import { esc, kilometres } from './util.js';
import { drawing } from './art.js';
const TOP = 84; // room for the bar at the top
export const point = (lat, lon) => [(lon + 180) / 360 * 4000, (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2 * 4000];
const NAMES = [['NO', 61.6, 9.6], ['SE', 62.4, 15.6], ['FI', 63.4, 26.5], ['DK', 56.1, 9.3], ['NL', 52.4, 5.6], ['DE', 51.5, 10.3]];

const nr = is => is.length < 2 ? is[0] + 1 : is.at(-1) - is[0] === is.length - 1 ? `${is[0] + 1}–${is.at(-1) + 1}` : is.map(i => i + 1).join('·');
const br = is => Math.max(14, String(nr(is)).length * 4.2 + 6);

export function makeChart(el, trip, { pick, day, buddy = 'fox', margin = { below: 0, side: 0 } }) {
  const D = trip.days, group = new Map(), base = []; // days within 25 km share one dot
  D.forEach((d, i) => { const b = [...group.keys()].find(j => kilometres(D[j], d) < 25) ?? i; base[i] = b; group.has(b) ? group.get(b).push(i) : group.set(b, [i]); });
  const P = D.map((_, i) => point(D[base[i]].lat, D[base[i]].lon));
  const curves = P.slice(1).map((p, i) => { const a = P[i], dx = p[0] - a[0], dy = p[1] - a[1], z = i % 2 ? .13 : -.13; return Math.hypot(dx, dy) < .1 ? '' : `M${a}Q${a[0] + dx / 2 - dy * z} ${a[1] + dy / 2 + dx * z} ${p}`; });
  el.innerHTML = `<svg class="chart" role="img" aria-label="${esc(L('map.label'))}"><g class="land">${app.chart.map(([c, d]) => `<path class="l ${c ? 'l-' + c : ''}" d="${d}"/>`).join('')}</g>
    ${NAMES.map(([n, a, o]) => `<g class="scaled countryName" data-x="${point(a, o)[0]}" data-y="${point(a, o)[1]}"><text text-anchor="middle">${esc(new Intl.DisplayNames(locale(), { type: 'region' }).of(n).toLocaleUpperCase(locale()))}</text></g>`).join('')}
    <g class="route">${curves.map((d, i) => d ? `<path class="below" d="${d}"/><path class="line" data-i="${i}" d="${d}"/>` : '').join('')}</g>
    ${[...group].map(([, is]) => { const [x, y] = P[is[0]], d = trip.days[is[0]]; return `<g class="scaled stop" data-x="${x}" data-y="${y}" data-i="${is}" role="button" tabindex="0" aria-label="${esc(d.city)}"><circle r="24" fill="transparent"/><rect class="dot" x="${-br(is)}" y="-14" width="${2 * br(is)}" height="28" rx="14"/><text class="nr" y="4.5" text-anchor="middle">${nr(is)}</text><text class="city" y="32" text-anchor="middle">${esc(d.city)}</text></g>`; }).join('')}
    <g class="scaled buddy" data-x="${P[0][0]}" data-y="${P[0][1]}">${drawing(buddy).replace('<svg', '<svg x="-28" y="-74" width="56" height="56"')}</g></svg>`;
  const svg = el.firstChild, scaledAll = [...svg.querySelectorAll('.scaled')], m = svg.querySelector('.buddy');
  let v = null, anim; const size = () => el.getBoundingClientRect();
  const put = n => { v = n; const r = size(), k = v.w / (r.width || 1); svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.w * r.height / (r.width || 1)}`); scaledAll.forEach(g => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${k})`)); svg.classList.toggle('farAway', k > .3); };
  const go = (n, ms = 900) => { cancelAnimationFrame(anim); if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return put(n); const a = v, t0 = performance.now(); const step = t => { const p = Math.min(1, (t - t0) / ms), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; put({ x: a.x + (n.x - a.x) * e, y: a.y + (n.y - a.y) * e, w: a.w + (n.w - a.w) * e }); if (p < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); };
  const frame = (ps, min = 26) => { const r = size(), W = r.width - margin.side, H = r.height - margin.below - TOP, xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), bx = Math.max(...xs) - Math.min(...xs), by = Math.max(...ys) - Math.min(...ys); const k = Math.max((bx + min * .5) / (W * .78), (by + min * .5) / (H * .66), min / W); const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2; return { x: cx - k * W / 2, y: cy - k * (TOP + H / 2), w: k * r.width }; };
  const k = {
    all: ms => go(frame(P), ms),
    focusDay(i, ms) { svg.querySelectorAll('.stop').forEach(g => { const is = g.dataset.i.split(',').map(Number); g.classList.toggle('now', is.includes(i)); g.classList.toggle('past', is.at(-1) < i); }); svg.querySelectorAll('.line').forEach(l => l.classList.toggle('done', +l.dataset.i < i)); m.dataset.x = P[i][0]; m.dataset.y = P[i][1]; put(v); if (ms !== null) go(frame(i ? [P[i - 1], P[i]] : [P[i]]), ms); },
  };
  put(frame(P)); k.focusDay(day ?? Math.max(0, trip.days.indexOf(todayOf(trip))), null);
  const fingers = new Map(); let previous, moved = 0;
  svg.addEventListener('pointerdown', e => { cancelAnimationFrame(anim); fingers.set(e.pointerId, [e.clientX, e.clientY]); previous = null; if (fingers.size === 1) moved = 0; });
  const move = e => {
    if (!fingers.has(e.pointerId)) return; fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const p = [...fingers.values()].slice(0, 2), c = [0, 1].map(i => p.reduce((s, q) => s + q[i], 0) / p.length), a = p[1] ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0;
    if (previous) { const r = size(), k = v.w / r.width; moved += Math.abs(c[0] - previous.c[0]) + Math.abs(c[1] - previous.c[1]); zoom(previous.a && a ? previous.a / a : 1, c, (previous.c[0] - c[0]) * k, (previous.c[1] - c[1]) * k); }
    previous = { c, a };
  };
  const zoom = (f, c, dx = 0, dy = 0) => { const r = size(), w = Math.max(8, Math.min(1600, v.w * f)), fx = (c[0] - r.left) / r.width, fy = (c[1] - r.top) / r.width; put({ w, x: v.x + dx + (v.w - w) * fx, y: v.y + dy + (v.w - w) * fy }); };
  const loose = e => { fingers.delete(e.pointerId); previous = null; };
  svg.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(anim); zoom(Math.exp(e.deltaY * .0016), [e.clientX, e.clientY]); }, { passive: false });
  const tick = g => { const is = g.dataset.i.split(',').map(Number), now = svg.querySelector('.stop.now') === g ? is.indexOf(k.i) : -1; pick?.(is[(now + 1) % is.length]); };
  svg.addEventListener('click', e => { const g = e.target.closest('.stop'); if (g && moved < 12) tick(g); });
  svg.addEventListener('keydown', e => { const g = e.target.closest('.stop'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tick(g); } });
  const focusDay = k.focusDay; k.focusDay = (i, ms) => { k.i = i; focusDay(i, ms); }; k.i = day;
  addEventListener('pointermove', move); addEventListener('pointerup', loose); addEventListener('pointercancel', loose);
  const ro = new ResizeObserver(() => v && put(v)); ro.observe(el);
  k.cleanup = () => { cancelAnimationFrame(anim); ro.disconnect(); removeEventListener('pointermove', move); removeEventListener('pointerup', loose); removeEventListener('pointercancel', loose); };
  return k;
}

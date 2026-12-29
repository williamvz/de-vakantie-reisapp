// Een echte kaart (Natural Earth), volledig offline. Slepen, knijpen en een route die zichzelf tekent.
import { app, dagVandaag } from './store.js';
import { esc, kilometer } from './util.js';
import { tekening } from './art.js';
const BOVEN = 84; // ruimte voor de balk bovenin
export const punt = (lat, lon) => [(lon + 180) / 360 * 4000, (1 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / Math.PI) / 2 * 4000];
const NAMEN = [['NOORWEGEN', 61.6, 9.6], ['ZWEDEN', 62.4, 15.6], ['FINLAND', 63.4, 26.5], ['DENEMARKEN', 56.1, 9.3], ['NEDERLAND', 52.4, 5.6], ['DUITSLAND', 51.5, 10.3]];

const nr = is => is.length < 2 ? is[0] + 1 : is.at(-1) - is[0] === is.length - 1 ? `${is[0] + 1}–${is.at(-1) + 1}` : is.map(i => i + 1).join('·');
const br = is => Math.max(14, String(nr(is)).length * 4.2 + 6);

export function maakKaart(el, trip, { kies, dag, buddy = 'vos', marge = { onder: 0, zij: 0 } }) {
  const D = trip.days, groep = new Map(), basis = []; // dagen binnen 25 km delen één stip
  D.forEach((d, i) => { const b = [...groep.keys()].find(j => kilometer(D[j], d) < 25) ?? i; basis[i] = b; groep.has(b) ? groep.get(b).push(i) : groep.set(b, [i]); });
  const P = D.map((_, i) => punt(D[basis[i]].lat, D[basis[i]].lon));
  const bocht = P.slice(1).map((p, i) => { const a = P[i], dx = p[0] - a[0], dy = p[1] - a[1], z = i % 2 ? .13 : -.13; return Math.hypot(dx, dy) < .1 ? '' : `M${a}Q${a[0] + dx / 2 - dy * z} ${a[1] + dy / 2 + dx * z} ${p}`; });
  el.innerHTML = `<svg class="kaart" role="img" aria-label="Kaart met de route"><g class="land">${app.kaart.map(([c, d]) => `<path class="l ${c ? 'l-' + c : ''}" d="${d}"/>`).join('')}</g>
    ${NAMEN.map(([n, a, o]) => `<g class="schaal landnaam" data-x="${punt(a, o)[0]}" data-y="${punt(a, o)[1]}"><text text-anchor="middle">${n}</text></g>`).join('')}
    <g class="route">${bocht.map((d, i) => d ? `<path class="onder" d="${d}"/><path class="lijn" data-i="${i}" d="${d}"/>` : '').join('')}</g>
    ${[...groep].map(([, is]) => { const [x, y] = P[is[0]], d = trip.days[is[0]]; return `<g class="schaal stop" data-x="${x}" data-y="${y}" data-i="${is}" role="button" tabindex="0" aria-label="${esc(d.city)}"><circle r="24" fill="transparent"/><rect class="bol" x="${-br(is)}" y="-14" width="${2 * br(is)}" height="28" rx="14"/><text class="nr" y="4.5" text-anchor="middle">${nr(is)}</text><text class="stad" y="32" text-anchor="middle">${esc(d.city)}</text></g>`; }).join('')}
    <g class="schaal maatje" data-x="${P[0][0]}" data-y="${P[0][1]}">${tekening(buddy).replace('<svg', '<svg x="-28" y="-74" width="56" height="56"')}</g></svg>`;
  const svg = el.firstChild, schalen = [...svg.querySelectorAll('.schaal')], m = svg.querySelector('.maatje');
  let v = null, anim; const maat = () => el.getBoundingClientRect();
  const zet = n => { v = n; const r = maat(), k = v.w / (r.width || 1); svg.setAttribute('viewBox', `${v.x} ${v.y} ${v.w} ${v.w * r.height / (r.width || 1)}`); schalen.forEach(g => g.setAttribute('transform', `translate(${g.dataset.x} ${g.dataset.y}) scale(${k})`)); svg.classList.toggle('veraf', k > .3); };
  const naar = (n, ms = 900) => { cancelAnimationFrame(anim); if (!v || matchMedia('(prefers-reduced-motion: reduce)').matches) return zet(n); const a = v, t0 = performance.now(); const stap = t => { const p = Math.min(1, (t - t0) / ms), e = p < .5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; zet({ x: a.x + (n.x - a.x) * e, y: a.y + (n.y - a.y) * e, w: a.w + (n.w - a.w) * e }); if (p < 1) anim = requestAnimationFrame(stap); }; anim = requestAnimationFrame(stap); };
  const kader = (ps, min = 26) => { const r = maat(), W = r.width - marge.zij, H = r.height - marge.onder - BOVEN, xs = ps.map(p => p[0]), ys = ps.map(p => p[1]), bx = Math.max(...xs) - Math.min(...xs), by = Math.max(...ys) - Math.min(...ys); const k = Math.max((bx + min * .5) / (W * .78), (by + min * .5) / (H * .66), min / W); const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2; return { x: cx - k * W / 2, y: cy - k * (BOVEN + H / 2), w: k * r.width }; };
  const k = {
    alles: ms => naar(kader(P), ms),
    ga(i, ms) { svg.querySelectorAll('.stop').forEach(g => { const is = g.dataset.i.split(',').map(Number); g.classList.toggle('nu', is.includes(i)); g.classList.toggle('geweest', is.at(-1) < i); }); svg.querySelectorAll('.lijn').forEach(l => l.classList.toggle('af', +l.dataset.i < i)); m.dataset.x = P[i][0]; m.dataset.y = P[i][1]; zet(v); if (ms !== null) naar(kader(i ? [P[i - 1], P[i]] : [P[i]]), ms); },
  };
  zet(kader(P)); k.ga(dag ?? Math.max(0, trip.days.indexOf(dagVandaag(trip))), null);
  const vingers = new Map(); let vorige, bewogen = 0;
  svg.addEventListener('pointerdown', e => { cancelAnimationFrame(anim); vingers.set(e.pointerId, [e.clientX, e.clientY]); vorige = null; if (vingers.size === 1) bewogen = 0; });
  const beweeg = e => {
    if (!vingers.has(e.pointerId)) return; vingers.set(e.pointerId, [e.clientX, e.clientY]);
    const p = [...vingers.values()].slice(0, 2), c = [0, 1].map(i => p.reduce((s, q) => s + q[i], 0) / p.length), a = p[1] ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0;
    if (vorige) { const r = maat(), k = v.w / r.width; bewogen += Math.abs(c[0] - vorige.c[0]) + Math.abs(c[1] - vorige.c[1]); zoom(vorige.a && a ? vorige.a / a : 1, c, (vorige.c[0] - c[0]) * k, (vorige.c[1] - c[1]) * k); }
    vorige = { c, a };
  };
  const zoom = (f, c, dx = 0, dy = 0) => { const r = maat(), w = Math.max(8, Math.min(1600, v.w * f)), fx = (c[0] - r.left) / r.width, fy = (c[1] - r.top) / r.width; zet({ w, x: v.x + dx + (v.w - w) * fx, y: v.y + dy + (v.w - w) * fy }); };
  const los = e => { vingers.delete(e.pointerId); vorige = null; };
  svg.addEventListener('wheel', e => { e.preventDefault(); cancelAnimationFrame(anim); zoom(Math.exp(e.deltaY * .0016), [e.clientX, e.clientY]); }, { passive: false });
  const tik = g => { const is = g.dataset.i.split(',').map(Number), nu = svg.querySelector('.stop.nu') === g ? is.indexOf(k.i) : -1; kies?.(is[(nu + 1) % is.length]); };
  svg.addEventListener('click', e => { const g = e.target.closest('.stop'); if (g && bewogen < 12) tik(g); });
  svg.addEventListener('keydown', e => { const g = e.target.closest('.stop'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tik(g); } });
  const ga = k.ga; k.ga = (i, ms) => { k.i = i; ga(i, ms); }; k.i = dag;
  addEventListener('pointermove', beweeg); addEventListener('pointerup', los); addEventListener('pointercancel', los);
  const ro = new ResizeObserver(() => v && zet(v)); ro.observe(el);
  k.weg = () => { cancelAnimationFrame(anim); ro.disconnect(); removeEventListener('pointermove', beweeg); removeEventListener('pointerup', los); removeEventListener('pointercancel', los); };
  return k;
}

import { html } from './util.js';
import { L, setLang, browserLang } from './i18n.js';
import { app, load, refresh, flush, onChange, person, levelOf, activeTrip, fetchWeather } from './store.js';
import { sound, stop } from './sound.js';
import * as child from './child.js';
import * as play from './games.js';
import { adventure } from './adventure.js';
import { parentView } from './parent.js';

const el = document.getElementById('app');
let now = null, secretKey = '';
export const go = h => { if (location.hash === h) render(); else location.hash = h; };

function route() {
  const d = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean);
  if (d[0] !== 'parent' && !app.state?.family.length) history.replaceState(null, '', '#/parent/family'); // first run: stay in the settings
  const familyLang = app.state?.lang || browserLang(); setLang(familyLang);
  if (d[0] === 'parent' || !app.state?.family.length) return () => parentView(d.slice(1));
  const m = d[0] === 'k' && person(d[1]);
  if (!m) return () => child.whoAreYou();
  setLang(m.lang || familyLang);
  localStorage.setItem('le.last', m.id);
  const lv = levelOf(m), [what, a, b] = d.slice(2);
  if (what === 'trips') return () => child.trips(m, lv);
  if (what === 'book') return () => child.book(m, lv, a);
  if (what === 'play') return () => play.play(m, lv, a, b);
  const t = (what === 'trip' || what === 'day') && app.state.trips.find(x => x.id === a) || activeTrip();
  if (!t) return () => child.noTrip(m, lv);
  if (lv === 'adventurer') return () => adventure(m, t, what === 'day' ? b : null, d[5]);
  const day = what === 'day' && t.days.find(x => x.id === b);
  return day ? () => lv === 'spotter' ? child.daySpotter(m, t, day, +d[5] || 0) : child.dayExplorer(m, t, day) : () => child.trail(m, t, lv);
}

export function render(soft = false) {
  const apply = () => {
    const y = soft ? el.querySelector('[data-scroll]')?.scrollTop : 0;
    now?.cleanup?.(); if (!soft) stop();
    try { now = route()(); } catch (e) { console.error(e); now = { html: html`<main class="mid"><h1>${L('oops')}</h1><a class="btn" href="#/">${L('back_to_start')}</a></main>` }; }
    document.body.className = now.theme || '';
    el.innerHTML = String(now.html);
    if (!soft) scrollTo(0, 0);
    now.mount?.(el); const s = el.querySelector('[data-scroll]'); if (s && y) s.scrollTop = y;
    if (now.home !== false) el.querySelector('h1')?.setAttribute('tabindex', '-1');
  };
  const other = secretKey !== location.hash; secretKey = location.hash;
  if (other && !soft && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const v = document.startViewTransition(apply); v.ready.catch(() => {}); v.finished.catch(() => {}); } else apply();
}

el.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
  if (b.tagName !== 'INPUT') e.preventDefault();
  if (b.dataset.do === 'go') { sound('plop'); return go(b.dataset.arg); }
  now?.on?.[b.dataset.do]?.(b, b.dataset.arg, e);
});
el.addEventListener('submit', e => { e.preventDefault(); const f = e.target; now?.on?.[f.dataset.submit]?.(f, new FormData(f), e); });
el.addEventListener('change', e => { const b = e.target.closest('[data-change]'); if (b) now?.on?.[b.dataset.change]?.(b, b.value, e); });
addEventListener('hashchange', () => render());

// Depth: the layers of the landscape follow the finger, the mouse or the tilt of the tablet.
let aim = [0, 0], is = [0, 0], running = false;
const depth = () => { is = is.map((v, i) => v + (aim[i] - v) * .08); document.querySelectorAll('.lay').forEach(l => { l.style.transform = `translate(${-is[0] * l.dataset.d}px, ${-is[1] * l.dataset.d * .3}px)`; }); if (Math.abs(aim[0] - is[0]) + Math.abs(aim[1] - is[1]) > .004) requestAnimationFrame(depth); else running = false; };
const steer = (x, y) => { aim = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]; if (!running && document.querySelector('.lay')) { running = true; requestAnimationFrame(depth); } };
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('pointermove', e => steer(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma != null) steer(e.gamma / 30, (e.beta - 45) / 40); });
}

onChange(what => {
  // Never refresh under the fingers of someone who is typing, drawing or playing.
  if (now?.calm || el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (what === 'state') { fetchWeather(activeTrip()); cacheMedia(); }
  render(true);
});
addEventListener('online', () => { refresh(); flush(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
setInterval(() => { if (!document.hidden) { refresh(); } }, 60000);

if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
const cacheMedia = async () => { // keep photos and voices of the trip ready for on the road
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  const media = activeTrip()?.days.flatMap(d => d.acts.flatMap(a => [a.photo, a.audio])).filter(Boolean) || [];
  if (media.length) (await navigator.serviceWorker.ready).active?.postMessage({ media });
};
load().then(() => {
  const l = localStorage.getItem('le.last');
  if (!location.hash && l && person(l)) history.replaceState(null, '', '#/k/' + l);
  render(); fetchWeather(activeTrip()); cacheMedia();
}).catch(e => { console.error(e); el.innerHTML = String(html`<main class="mid"><h1>The app cannot load</h1><p>Check the connection and try again.</p><button class="btn" id="retry">Try again</button></main>`); document.getElementById('retry').onclick = () => location.reload(); });


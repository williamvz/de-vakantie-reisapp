import { html } from './util.js';
import { app, laad, ververs, stuur, bijWijziging, persoon, niveau, actief, haalWeer } from './store.js';
import { klank, stop } from './geluid.js';
import * as kind from './kind.js';
import * as spel from './spel.js';
import { avontuur } from './avontuur.js';
import { ouderView } from './ouder.js';

const el = document.getElementById('app');
let nu = null, sleutel = '';
export const naar = h => { if (location.hash === h) teken(); else location.hash = h; };

function route() {
  const d = decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/').filter(Boolean);
  if (d[0] !== 'ouder' && !app.state?.family.length) history.replaceState(null, '', '#/ouder/gezin'); // eerste keer: blijf in de instellingen
  if (d[0] === 'ouder' || !app.state?.family.length) return () => ouderView(d.slice(1));
  const m = d[0] === 'k' && persoon(d[1]);
  if (!m) return () => kind.wieBenJij();
  localStorage.setItem('reis.laatste', m.id);
  const lv = niveau(m), [wat, a, b] = d.slice(2);
  if (wat === 'reizen') return () => kind.reizen(m, lv);
  if (wat === 'boek') return () => kind.boek(m, lv, a);
  if (wat === 'spel') return () => spel.spel(m, lv, a, b);
  const t = (wat === 'reis' || wat === 'dag') && app.state.trips.find(x => x.id === a) || actief();
  if (!t) return () => kind.geenReis(m, lv);
  if (lv === 'avonturier') return () => avontuur(m, t, wat === 'dag' ? b : null, d[5]);
  const dag = wat === 'dag' && t.days.find(x => x.id === b);
  return dag ? () => lv === 'kijker' ? kind.dagKijker(m, t, dag, +d[5] || 0) : kind.dagOntdekker(m, t, dag) : () => kind.pad(m, t, lv);
}

export function teken(zacht = false) {
  const doe = () => {
    const y = zacht ? el.querySelector('[data-scroll]')?.scrollTop : 0;
    nu?.weg?.(); if (!zacht) stop();
    try { nu = route()(); } catch (e) { console.error(e); nu = { html: html`<main class="mid"><h1>Oeps, hier ging iets mis.</h1><a class="knop" href="#/">Terug naar het begin</a></main>` }; }
    document.body.className = nu.thema || '';
    el.innerHTML = String(nu.html);
    if (!zacht) scrollTo(0, 0);
    nu.mount?.(el); const s = el.querySelector('[data-scroll]'); if (s && y) s.scrollTop = y;
    if (nu.thuis !== false) el.querySelector('h1')?.setAttribute('tabindex', '-1');
  };
  const anders = sleutel !== location.hash; sleutel = location.hash;
  if (anders && !zacht && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const v = document.startViewTransition(doe); v.ready.catch(() => {}); v.finished.catch(() => {}); } else doe();
}

el.addEventListener('click', e => {
  const b = e.target.closest('[data-do]'); if (!b || b.disabled) return;
  if (b.tagName !== 'INPUT') e.preventDefault();
  if (b.dataset.do === 'naar') { klank('plop'); return naar(b.dataset.arg); }
  nu?.on?.[b.dataset.do]?.(b, b.dataset.arg, e);
});
el.addEventListener('submit', e => { e.preventDefault(); const f = e.target; nu?.on?.[f.dataset.submit]?.(f, new FormData(f), e); });
el.addEventListener('change', e => { const b = e.target.closest('[data-change]'); if (b) nu?.on?.[b.dataset.change]?.(b, b.value, e); });
addEventListener('hashchange', () => teken());

// Diepte: de lagen van het landschap bewegen mee met vinger, muis of het kantelen van de tablet.
let doel = [0, 0], is = [0, 0], loopt = false;
const diepte = () => { is = is.map((v, i) => v + (doel[i] - v) * .08); document.querySelectorAll('.lay').forEach(l => { l.style.transform = `translate(${-is[0] * l.dataset.d}px, ${-is[1] * l.dataset.d * .3}px)`; }); if (Math.abs(doel[0] - is[0]) + Math.abs(doel[1] - is[1]) > .004) requestAnimationFrame(diepte); else loopt = false; };
const richt = (x, y) => { doel = [Math.max(-1, Math.min(1, x)), Math.max(-1, Math.min(1, y))]; if (!loopt && document.querySelector('.lay')) { loopt = true; requestAnimationFrame(diepte); } };
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  addEventListener('pointermove', e => richt(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1), { passive: true });
  addEventListener('deviceorientation', e => { if (e.gamma != null) richt(e.gamma / 30, (e.beta - 45) / 40); });
}

bijWijziging(wat => {
  // Nooit verversen onder de vingers van iemand die typt, tekent of speelt.
  if (nu?.rustig || el.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) return;
  if (wat === 'state') { haalWeer(actief()); neemMee(); }
  teken(true);
});
addEventListener('online', () => { ververs(); stuur(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) ververs(); });
setInterval(() => { if (!document.hidden) { ververs(); } }, 60000);

if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
const neemMee = async () => { // foto's en stemmen van de reis alvast bewaren voor onderweg
  if (!('serviceWorker' in navigator) || !isSecureContext) return;
  const media = actief()?.days.flatMap(d => d.acts.flatMap(a => [a.photo, a.audio])).filter(Boolean) || [];
  if (media.length) (await navigator.serviceWorker.ready).active?.postMessage({ media });
};
laad().then(() => {
  const l = localStorage.getItem('reis.laatste');
  if (!location.hash && l && persoon(l)) history.replaceState(null, '', '#/k/' + l);
  teken(); haalWeer(actief()); neemMee();
}).catch(e => { console.error(e); el.innerHTML = String(html`<main class="mid"><h1>De app kan niet laden</h1><p>Controleer de verbinding en probeer het opnieuw.</p><button class="knop" id="opnieuw">Opnieuw proberen</button></main>`); document.getElementById('opnieuw').onclick = () => location.reload(); });


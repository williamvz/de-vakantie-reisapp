import { html, raw, vandaag, verschil, datum, zontijden, kilometer } from './util.js';
import { app, info, dagVandaag, datumVan, opSlot, weet, onthoud, punten, RANGEN, weerOp, weerWoord } from './store.js';
import { landschap, tekening } from './art.js';
import { klank } from './geluid.js';
import { maakKaart } from './kaart.js';
import { ico, geluidKnop, wisselGeluid, vraag, beantwoord, confetti, gezicht, STEMMING } from './kind.js';
import { naar } from './main.js';

const T = (n, c) => raw(tekening(n, c));
const RUNEN = { a: 'ᚨ', b: 'ᛒ', c: 'ᚲ', d: 'ᛞ', e: 'ᛖ', f: 'ᚠ', g: 'ᚷ', h: 'ᚺ', i: 'ᛁ', j: 'ᛃ', k: 'ᚲ', l: 'ᛚ', m: 'ᛗ', n: 'ᚾ', o: 'ᛟ', p: 'ᛈ', q: 'ᚲ', r: 'ᚱ', s: 'ᛊ', t: 'ᛏ', u: 'ᚢ', v: 'ᚹ', w: 'ᚹ', x: 'ᚲᛊ', y: 'ᛁ', z: 'ᛉ' };
const kaal = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae');
export const runen = s => [...kaal(s)].map(c => RUNEN[c] || (c === ' ' ? ' ᛫ ' : '')).join('');
const jaar = y => y < 0 ? `${(-y).toLocaleString('nl-NL')} v.Chr.` : String(y);

export function avontuur(m, t, dagId, tab) {
  const B = '#/k/' + m.id, v = vandaag(), nu = dagVandaag(t), dag = t.days.find(d => d.id === dagId) || null, i = dag ? t.days.indexOf(dag) : -1, tot = verschil(v, t.start);
  const xp = punten(m.id), r = RANGEN.findLastIndex(x => xp >= x[0]), volg = RANGEN[r + 1];
  const zicht = dag ? dag.acts.filter(a => !opSlot(t, dag, a)) : [], tijd = zicht.flatMap(a => (info(a).time || []).map(x => ({ j: x[0], kop: x[1], tekst: x[2], type: a.type, plek: info(a).plek?.name || a.title }))).sort((a, b) => a.j - b.j);
  const quiz = zicht.filter(a => info(a).aq?.length), woord = zicht.map(a => info(a).word?.[1]).find(Boolean) || dag?.city || '';
  // De volgorde van de tabbladen volgt wat dit kind leuk vindt.
  const tabs = dag ? [['plan', 'Plan'], ...(tijd.length ? [['tijd', 'Tijdmachine']] : []), ...(quiz.length ? [['quiz', 'Quiz']] : []), ['runen', 'Geheim'], ['log', 'Logboek']] : [];
  if (m.interests.includes('geschiedenis') === false && tijd.length && quiz.length) { const x = tabs.splice(1, 1); tabs.splice(2, 0, x[0]); }
  const T0 = tabs.some(x => x[0] === tab) ? tab : 'plan', H = `${B}/dag/${t.id}/${dag?.id}`;
  const kop = html`<header class="hud"><button class="rond ik" data-do="naar" data-arg="#/" style="--k:${m.color}" aria-label="Wissel van persoon">${T(m.buddy)}</button><div class="rang"><b>${RANGEN[r][1]}</b><span class="meter"><i style="width:${volg ? (xp - RANGEN[r][0]) / (volg[0] - RANGEN[r][0]) * 100 : 100}%"></i></span><small>${xp} punten${volg ? ` · nog ${volg[0] - xp} tot ${volg[1]}` : ''}</small></div><span class="ruimte"></span>
    ${app.state.trips.length > 1 ? html`<button class="rond klein" data-do="naar" data-arg="${B}/reizen" aria-label="Andere reizen">${ico('wissel')}</button>` : ''}<button class="rond klein" data-do="naar" data-arg="${B}/spel" aria-label="Spelen">${T('blokken')}</button><button class="rond klein" data-do="naar" data-arg="${B}/boek/${t.id}" aria-label="Mijn reisboek">${ico('boek')}</button>${geluidKnop()}</header>`;
  const km = t.days.slice(1).reduce((s, d, j) => s + kilometer(t.days[j], d), 0);
  const start = html`<div class="missiekop"><h1>${t.title}</h1><p class="aftel">${tot > 0 ? html`<b>${tot}</b> ${tot === 1 ? 'dag' : 'dagen'} tot vertrek` : nu ? html`<b>Dag ${t.days.indexOf(nu) + 1}</b> van ${t.days.length}` : 'Expeditie volbracht'}</p>
    <dl class="cijfers"><div><dt>Dagen</dt><dd>${t.days.length}</dd></div><div><dt>Hemelsbreed</dt><dd>${km.toLocaleString('nl-NL')} km</dd></div><div><dt>Stops</dt><dd>${new Set(t.days.map(d => d.city)).size}</dd></div></dl>
    <button class="knop vol" data-do="open" data-arg="${(nu || t.days[0]).id}">${nu ? `Open vandaag: ${nu.title}` : 'Bekijk dag 1'}</button></div>`;
  const z = dag && zontijden(dag.lat, dag.lon, datumVan(t, dag)), w = dag && weerOp(t, dag), k = dag && `${t.id}:${dag.id}`;
  const vk = f => [...m.interests.filter(x => f.facts?.[x]), ...Object.keys(f.facts || {}).filter(x => !m.interests.includes(x))];
  const inhoud = {
    plan: () => html`<div class="metingen"><span><small>Zon</small>${z.altijd === 'op' ? 'Gaat niet onder!' : z.altijd ? 'Komt niet op' : `${z.op} – ${z.neer}`}</span><span><small>Weer</small>${w ? `${Math.round(w.min)}–${Math.round(w.max)}°, ${weerWoord(w.code)}` : 'Nog niet bekend'}</span><span><small>Breedte</small>${dag.lat.toFixed(1)}° ${dag.lat < 0 ? 'ZB' : 'NB'}</span></div>
      ${dag.acts.map(a => { if (opSlot(t, dag, a)) return html`<article class="punt geheim"><span class="pl">${T('cadeau')}</span><div><small>${a.part}</small><h3>Geheime missie</h3><p>Gaat open op ${datum(datumVan(t, dag))}.</p></div></article>`; const f = info(a), af = weet(m.id, `done:${t.id}:${a.id}`), ms = weet(m.id, `mission:${t.id}:${a.id}`), fs = vk(f);
        return html`<article class="punt ${af ? 'af' : ''}"><span class="pl">${T(f.icon)}</span><div><small>${a.time || a.part}</small><h3>${a.title}</h3>${a.photo ? html`<img class="foto" src="media/${a.photo}" alt="Foto bij ${a.title}">` : ''}<p>${f.a}</p>${a.note ? html`<p>${a.note}</p>` : ''}
          ${fs.slice(0, 1).map(x => html`<p class="intel"><b>${x}</b> ${f.facts[x]}</p>`)}${fs.length > 1 ? html`<details><summary>Meer weten</summary>${fs.slice(1).map(x => html`<p class="intel"><b>${x}</b> ${f.facts[x]}</p>`)}</details>` : ''}
          ${f.mission?.a ? html`<button class="missie ${ms ? 'aan' : ''}" data-do="missie" data-arg="${a.id}"><i>${ico('ja')}</i><span><b>Missie</b> ${f.mission.a}</span></button>` : ''}<button class="klaar ${af ? 'aan' : ''}" data-do="klaar" data-arg="${a.id}">${af ? 'Voltooid' : 'Markeer als voltooid'}</button></div></article>`; })}${dag.acts.length ? '' : html`<p>Voor deze dag staat nog niets op het programma.</p>`}`,
    tijd: () => html`<div class="tijd"><div class="venster"></div><div class="tijdtekst" aria-live="polite"></div><input type="range" min="0" max="${tijd.length - 1}" step="0.01" value="${tijd.length - 1}" aria-label="Draai door de tijd"><div class="jaren">${tijd.map((x, j) => html`<button data-do="jaar" data-arg="${j}">${jaar(x.j)}</button>`)}</div></div>`,
    quiz: () => quiz.map(a => html`<h3>${a.title}</h3>${info(a).aq.map((q, j) => vraag(m, t, a, 'a' + j, q))}`),
    runen: () => { const ok = weet(m.id, 'geheim:' + k); return html`<div class="steen"><span class="rune" aria-label="Geheim woord in runen">${runen(woord)}</span></div><p>Kraak het woord van vandaag. Gebruik de sleutel hieronder.</p><form class="kraak" data-submit="kraak"><input name="w" autocomplete="off" autocapitalize="off" aria-label="Jouw oplossing" value="${ok ? woord : ''}" placeholder="Jouw oplossing"><button class="knop vol">Kraak</button></form><p class="uitslag" role="status">${ok ? 'Gekraakt!' : ''}</p>
      <div class="sleutel">${Object.entries(RUNEN).filter(([c]) => !'cqxvy'.includes(c)).map(([c, x]) => html`<span><b class="rune">${x}</b>${{ k: 'k / c', w: 'w / v', i: 'i / y' }[c] || c}</span>`)}</div>
      <h3>Schrijf zelf in runen</h3><input class="veld" data-rune value="${m.name}" maxlength="24" aria-label="Tekst voor runen"><p class="rune uit">${runen(m.name)}</p><p class="klein">Dit is het oudste runenalfabet, het Elder Futhark. Vikingen hadden later een kortere versie met maar 16 tekens.</p>`; },
    log: () => html`<div class="stemmen">${STEMMING.map(([s, n]) => html`<button class="${weet(m.id, 'mood:' + k) === s ? 'aan' : ''}" data-do="stem" data-arg="${s}">${gezicht(s)}<small>${n}</small></button>`)}</div><form data-submit="log"><label for="logtekst">Logboek van dag ${i + 1}</label><textarea id="logtekst" name="tekst" rows="6" maxlength="2500" placeholder="Wat heb je ontdekt?">${weet(m.id, 'log:' + k, '')}</textarea><button class="knop vol">Bewaar in logboek</button><p class="uitslag" role="status"></p></form><button class="knop licht" data-do="naar" data-arg="${B}/spel/tekenen/${t.id}.${dag.id}">${ico('kwast')} Teken deze dag</button>`,
  };
  let kaart;

  return {
    thema: 'oud exp', html: html`<div class="expeditie ${dag ? 'open' : ''}"><div class="kaartvak"></div>${kop}
      <section class="paneel" data-scroll>${dag ? html`<div class="paneelkop"><button class="rond klein" data-do="naar" data-arg="${B}/reis/${t.id}" aria-label="Terug naar de hele kaart">${ico('terug')}</button><div><small>Dag ${i + 1} · ${datum(datumVan(t, dag))}</small><h1>${dag.title}</h1></div></div><nav class="tabs">${tabs.map(([id, n]) => html`<button class="${id === T0 ? 'aan' : ''}" ${id === T0 ? raw('aria-current="page"') : ''} data-do="naar" data-arg="${H}/${id}">${n}</button>`)}</nav><div class="inhoud">${inhoud[T0]()}</div>` : start}</section>
      <nav class="dagen" aria-label="Dagen">${t.days.map((d, j) => html`<button class="${d === dag ? 'aan' : ''} ${d === nu ? 'nu' : ''}" data-do="open" data-arg="${d.id}" aria-label="Dag ${j + 1}: ${d.title}"><b>${j + 1}</b><small>${datum(datumVan(t, d), { weekday: 'short' })}</small></button>`)}</nav></div>`,
    on: {
      stil: wisselGeluid, open(b, id) { klank('tik'); naar(`${B}/dag/${t.id}/${id}`); }, antwoord: beantwoord(m),
      klaar(b, id) { const key = `done:${t.id}:${id}`, ja = !weet(m.id, key); onthoud(m.id, key, ja ? 1 : 0); b.classList.toggle('aan', ja); b.closest('.punt').classList.toggle('af', ja); b.textContent = ja ? 'Voltooid' : 'Markeer als voltooid'; klank(ja ? 'goed' : 'tik'); if (ja) confetti(30); },
      missie(b, id) { const key = `mission:${t.id}:${id}`, ja = !weet(m.id, key); onthoud(m.id, key, ja ? 1 : 0); b.classList.toggle('aan', ja); klank(ja ? 'goed' : 'tik'); },
      stem(b, s) { onthoud(m.id, 'mood:' + k, s); klank('tik'); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('aan', x === b)); },
      log(f, d) { const ok = onthoud(m.id, 'log:' + k, d.get('tekst').trim()); klank('goed'); f.querySelector('.uitslag').textContent = ok ? 'Bewaard.' : 'Dit apparaat zit vol: nog niet bewaard.'; },
      kraak(f, d) { const n = s => runen(s).replace(/\s/g, ''), ok = n(d.get('w')) === n(woord); document.querySelector('.uitslag').textContent = ok ? `Gekraakt! Het woord is ‘${woord}’.` : 'Nog niet. Vergelijk elke rune met de sleutel.'; klank(ok ? 'feest' : 'jammer'); if (ok) { confetti(); onthoud(m.id, 'geheim:' + k, 1); } },
      jaar(b, j) { const s = document.querySelector('.tijd input'); s.value = j; s.dispatchEvent(new Event('input')); },
    },
    mount(el) {
      const breed = innerWidth > 820;
      const p = el.querySelector('.paneel').getBoundingClientRect();
      kaart = maakKaart(el.querySelector('.kaartvak'), t, { buddy: m.buddy, dag: i < 0 ? undefined : i, kies: j => { klank('tik'); naar(`${B}/dag/${t.id}/${t.days[j].id}`); }, marge: breed ? { zij: p.width, onder: 70 } : { zij: 0, onder: innerHeight - p.top } });
      if (dag) kaart.ga(i, 1100); else kaart.alles(1);
      el.querySelector('.dagen .aan, .dagen .nu')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      const rn = el.querySelector('[data-rune]'); rn?.addEventListener('input', () => { el.querySelector('.uit').textContent = runen(rn.value); });
      const s = el.querySelector('.tijd input'); if (s) tijdmachine(el, s, tijd, dag);
    },
    weg() { kaart?.weg(); },
  };
}

function tijdmachine(el, s, tijd, dag) {
  const venster = el.querySelector('.venster'), tekst = el.querySelector('.tijdtekst'), knoppen = [...el.querySelectorAll('.jaren button')]; let was = -1;
  const doe = () => {
    const x = +s.value, j = Math.round(x), a = tijd[Math.floor(x)], b = tijd[Math.min(tijd.length - 1, Math.ceil(x))], jr = Math.round(a.j + (b.j - a.j) * (x % 1));
    if (j !== was) {
      was = j; const e = tijd[j], soort = e.j < 0 ? 'gletsjer' : e.j < 1100 ? 'viking' : e.j > 1850 ? e.type : { pretpark: 'stad', dieren: 'wandelen', trein: 'wandelen', rijden: 'boottocht' }[e.type] || e.type;
      venster.innerHTML = landschap(soort, { alt: e.j < 0 ? 12 : 8 + j * 9, zaad: dag.id }) + '<b class="teller"></b>'; venster.style.setProperty('--oud', Math.max(0, Math.min(.75, (1980 - e.j) / 1100)).toFixed(2));
      tekst.innerHTML = String(html`<small>${e.plek} · ${(new Date().getFullYear() - e.j).toLocaleString('nl-NL')} jaar geleden</small><h3>${e.kop}</h3><p>${e.tekst}</p>`); knoppen.forEach((k, n) => k.classList.toggle('aan', n === j)); knoppen[j].parentNode.scrollTo({ left: knoppen[j].offsetLeft - 120 }); klank('tik');
    }
    venster.querySelector('.teller').textContent = jaar(jr);
  };
  s.addEventListener('input', doe); s.addEventListener('change', () => { s.value = Math.round(s.value); doe(); }); doe();
}


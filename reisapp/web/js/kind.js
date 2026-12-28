import { html, raw, iso, vandaag, verschil, datum, zonhoogte, DEEL_UUR, husselaar } from './util.js';
import { app, info, actief, dagVandaag, datumVan, eind, opSlot, weet, onthoud, beeld, niveau, weerOp, weerWoord, reis } from './store.js';
import { landschap, tekening, DIEREN } from './art.js';
import { klank, zeg, tikOp, stil, stop } from './geluid.js';
import { naar, teken } from './main.js';

const T = (n, c) => raw(tekening(n, c));
export const STEMMING = [['super', 'Super!'], ['fijn', 'Fijn'], ['moe', 'Moe'], ['boos', 'Boos'], ['spannend', 'Spannend']];
export function gezicht(n) {
  const kl = { super: '#f8c457', fijn: '#8fc98a', moe: '#9bb8d9', boos: '#e8735f', spannend: '#c79ad6' }[n];
  const o = { super: 'M34 44q8-12 16 0M70 44q8-12 16 0', fijn: '', moe: 'M34 48h16M70 48h16', boos: 'M32 38l18 8M88 38l-18 8', spannend: '' }[n];
  const m = { super: 'M32 66Q60 104 88 66Z', fijn: 'M38 72q22 20 44 0', moe: 'M48 80q12-8 24 0', boos: 'M40 84q20-18 40 0', spannend: '' }[n];
  return raw(`<svg viewBox="0 0 120 120" class="gezicht" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="${kl}"/><path d="${o}" fill="none" stroke="#14202b" stroke-width="6" stroke-linecap="round"/>${['fijn', 'spannend', 'boos'].includes(n) ? `<circle cx="42" cy="50" r="${n === 'spannend' ? 10 : 6}" fill="#14202b"/><circle cx="78" cy="50" r="${n === 'spannend' ? 10 : 6}" fill="#14202b"/>` : ''}${n === 'spannend' ? '<circle cx="60" cy="82" r="10" fill="#14202b"/>' : `<path d="${m}" fill="${n === 'super' ? '#14202b' : 'none'}" stroke="#14202b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`}</svg>`);
}
const ICO = { terug: 'M15 5l-7 7 7 7', verder: 'M9 5l7 7-7 7', huis: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', hoor: 'M4 9v6h4l5 4V5L8 9zM16 9q3 3 0 6M18.500 6.500q5 5.500 0 11', stil: 'M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6', ja: 'M5 13l5 5L20 7', slot: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', wissel: 'M4 8h14l-4-4M20 16H6l4 4', plus: 'M12 5v14M5 12h14', weg: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', op: 'M6 15l6-6 6 6', neer: 'M6 9l6 6 6-6', mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3', print: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z', boek: 'M12 6Q8 3 3 4v14q5-1 9 2 4-3 9-2V4q-5-1-9 2zM12 6v14', kwast: 'M20 4L10 14M10 14q-5 0-6 6 6 0 8-4z', stop: 'M7 7h10v10H7z' };
export const ico = n => raw(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[n]}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`);

export function confetti(n = 60) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const d = document.createElement('div'); d.className = 'confetti';
  d.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#d1402f', '#f8c457', '#2a8aa0', '#5fa66b', '#fff'][i % 5]};animation-delay:${Math.random() * .5}s;--r:${Math.random() * 900 - 450}deg;--x:${Math.random() * 200 - 100}px"></i>`).join('');
  document.body.append(d); setTimeout(() => d.remove(), 3200);
}
export const hoogteOp = (t, dag, deel) => { const d = new Date(datumVan(t, dag) + 'T00:00:00Z').getTime() + (DEEL_UUR[deel] - dag.lon / 15) * 36e5; return zonhoogte(dag.lat, dag.lon, d); };
export const nuHoogte = dag => zonhoogte(dag.lat, dag.lon, Date.now() + verschil(iso(new Date()), vandaag()) * 864e5);
export function decor(t, dag, act, extra = {}) {
  const s = act?.type || dag.acts[0]?.type || 'vrij', d = act ? info(act).animal : null;
  return raw(landschap(s, { hoog: 170, alt: hoogteOp(t, dag, act?.part || 'ochtend'), zaad: dag.id, weer: weerOp(t, dag), dier: d, ...extra }));
}
const taps = { mount(el) { el.querySelectorAll('.landschap').forEach(s => s.addEventListener('click', e => { const g = e.target.closest('[data-tap]'); if (!g) return; tikOp(g.dataset.tap); g.classList.remove('spring'); void g.getBoundingClientRect(); g.classList.add('spring'); })); } };
export const geluidKnop = () => html`<button class="rond klein" data-do="stil" aria-label="Geluid aan of uit">${ico(stil.aan ? 'stil' : 'hoor')}</button>`;
export const balk = (m, terug, extra = '') => html`<nav class="balk">${terug ? html`<button class="rond" data-do="naar" data-arg="${terug}" aria-label="Terug">${ico('terug')}</button>` : html`<button class="rond ik" data-do="naar" data-arg="#/" style="--k:${m.color}" aria-label="Wissel van persoon">${T(m.buddy)}</button>`}<span class="ruimte"></span>${extra}${geluidKnop()}</nav>`;
export const wisselGeluid = () => { stil.wissel(); klank('plop'); teken(true); };
const begroet = () => { const u = new Date().getHours(); return u < 12 ? 'Goedemorgen' : u < 18 ? 'Hallo' : 'Goedenavond'; };

export function wieBenJij() {
  const t = actief(), dag = t && (dagVandaag(t) || t.days[0]);
  return {
    thema: 'wie', html: html`<div class="vol">${raw(landschap(dag ? 'boottocht' : 'vrij', { alt: dag ? nuHoogte(dag) : 20, zaad: 'wie' }))}
    <main class="wie-in"><h1>Wie gaat er mee op reis?</h1><div class="hoofden">${app.state.family.map(m => html`<button class="hoofd" data-do="kies" data-arg="${m.id}" style="--k:${m.color}"><span class="medaille">${T(m.buddy)}</span><b>${m.name}</b></button>`)}</div></main>
    <a class="ouder-link" href="#/ouder">${ico('slot')} Voor ouders</a></div>`,
    on: { kies(b, id) { const m = app.state.family.find(x => x.id === id); klank(DIEREN[m.buddy]?.klank); naar('#/k/' + id); setTimeout(() => niveau(m) !== 'avonturier' && zeg(`${begroet()} ${m.name}!`), 350); } }, mount: taps.mount,
  };
}
export const geenReis = m => ({ thema: 'jong', html: html`<div class="vol">${raw(landschap('kamperen', { zaad: 'leeg' }))}${balk(m)}<main class="onder"><div class="kaartje"><h1>Nog geen reis</h1><p>Vraag een ouder om een reis toe te voegen.</p><a class="knop" href="#/ouder/reizen">Voor ouders</a></div></main></div>`, on: { stil: wisselGeluid } });

export function reizen(m, lv) {
  const v = vandaag();
  return {
    thema: lv === 'avonturier' ? 'oud' : 'jong', html: html`${balk(m, '#/k/' + m.id)}<main class="blad"><h1>Onze reizen</h1><div class="planken">${[...app.state.trips].sort((a, b) => b.start.localeCompare(a.start)).map(t => html`<button class="reiskaart" data-do="naar" data-arg="#/k/${m.id}/reis/${t.id}">${decor(t, t.days[t.days.length / 2 | 0])}<span><b>${t.title}</b><small>${t.start > v ? `Nog ${verschil(v, t.start)} nachtjes` : eind(t) < v ? 'Geweest' : 'Nu bezig!'} · ${t.days.length} dagen</small></span></button>`)}</div></main>`,
    on: { stil: wisselGeluid },
  };
}

// --- Het reispad: voor kijkers en ontdekkers ---
const dagIcoon = d => { const a = d.acts.find(x => !x.surprise && x.placeId) || d.acts.find(x => !x.surprise && x.type !== 'rijden') || d.acts.find(x => !x.surprise); return a ? info(a).icon : 'ster'; };
export const dagKlaar = (pid, t, d) => d.acts.length > 0 && d.acts.every(a => weet(pid, `done:${t.id}:${a.id}`));
export function pad(m, t, lv) {
  const v = vandaag(), n = verschil(v, t.start), nu = dagVandaag(t), kijk = lv === 'kijker', toon = nu || t.days[0], B = '#/k/' + m.id;
  const zin = n > 0 ? (n === 1 ? 'Morgen gaan we op reis!' : `Nog ${n} nachtjes slapen. Dan gaan we op reis!`) : nu ? `Vandaag: ${nu.title}` : 'Wat een mooie reis was dat!';
  const breed = 150, X = i => 50 + Math.sin(i * 1.05) * 27, H = t.days.length * breed + 60;
  let weg = ''; t.days.forEach((_, i) => { const y = i * breed + 90, x = X(i); weg += i ? `C${X(i - 1)} ${y - 75} ${x} ${y - 75} ${x} ${y}` : `M50 0Q${x} 40 ${x} ${y}`; });
  return {
    thema: 'jong', html: html`<section class="held">${decor(t, toon, nu?.acts[0], { alt: nuHoogte(toon), hoog: innerWidth > 700 ? 70 : 170 })}${balk(m, null, app.state.trips.length > 1 ? html`<button class="rond klein" data-do="naar" data-arg="${B}/reizen" aria-label="Andere reizen">${ico('wissel')}</button>` : '')}
      <div class="groet"><button class="ballon" data-do="zin"><span class="hoorik">${ico('hoor')}</span><b>${zin}</b></button><button class="maat" data-do="maat" aria-label="${m.buddy}">${T(m.buddy)}</button></div></section>
    ${n > 0 ? html`<section class="nachtjes" aria-label="Nog ${n} nachtjes">${Array.from({ length: Math.min(n, 30) }, (_, i) => html`<button data-do="maan" data-arg="${i + 1}" aria-label="${i + 1}">${T('maan')}</button>`)}${n > 30 ? html`<b class="meer">en nog ${n - 30} meer</b>` : ''}</section>` : ''}
    <section class="knoppen"><button class="groot k1" data-do="${nu ? 'naar' : 'eerste'}" data-arg="${nu ? `${B}/dag/${t.id}/${nu.id}` : ''}">${T(nu ? dagIcoon(nu) : 'auto')}<b>${nu ? 'Vandaag' : 'De reis'}</b></button>
      <button class="groot k2" data-do="naar" data-arg="${B}/spel">${T('blokken')}<b>Spelen</b></button><button class="groot k3" data-do="naar" data-arg="${B}/boek/${t.id}">${T('ster')}<b>Mijn boek</b></button></section>
    <main class="pad" style="height:${H}px"><h2 class="${kijk ? 'sr' : ''}">${t.title}</h2><svg class="weglijn" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${weg}" class="w1"/><path d="${weg}" class="w2"/></svg>
      ${t.days.map((d, i) => { const dt = datumVan(t, d), is = dt === v; return html`<button class="halte ${is ? 'nu' : ''} ${dt < v ? 'geweest' : ''}" style="left:${X(i)}%;top:${i * breed + 90}px" data-do="dag" data-arg="${d.id}"><span class="rondje">${T(dagIcoon(d))}${dagKlaar(m.id, t, d) ? html`<i class="af">${ico('ja')}</i>` : ''}</span>${is ? html`<span class="hier">${T(m.buddy)}</span>` : ''}<b>${kijk ? i + 1 : `${i + 1}. ${d.title}`}</b>${kijk ? '' : html`<small>${datum(dt, { weekday: 'short', day: 'numeric', month: 'short' })}</small>`}</button>`; })}</main>`,
    on: {
      stil: wisselGeluid, zin: () => zeg(zin), maat() { klank(DIEREN[m.buddy]?.klank); setTimeout(() => zeg(zin), 500); }, maan(b, i) { klank('plop'); b.classList.toggle('uit'); zeg(i); },
      eerste() { klank('plop'); document.querySelector('.pad').scrollIntoView({ behavior: 'smooth' }); }, dag(b, id) { klank('plop'); naar(`${B}/dag/${t.id}/${id}`); },
    },
    mount(el) { taps.mount(el); },
  };
}

const pak = (pid, t, d, a) => { const k = `done:${t.id}:${a.id}`; if (!weet(pid, k)) { onthoud(pid, k, 1); klank('feest'); confetti(); return true; } onthoud(pid, k, 0); klank('tik'); return false; };
const cadeau = (n, lees) => html`<div class="cadeau" data-do="schud"><div class="doos">${T('cadeau')}</div>${lees ? html`<b>Een verrassing!</b><p>Nog ${n} ${n === 1 ? 'nachtje' : 'nachtjes'} slapen.</p>` : ''}</div>`;

export function dagKijker(m, t, dag, i) {
  const B = `#/k/${m.id}`, hier = `${B}/dag/${t.id}/${dag.id}`, N = dag.acts.length; i = Math.max(0, Math.min(i, N));
  const a = dag.acts[i], dicht = a && opSlot(t, dag, a), f = a && !dicht && info(a), w = weerOp(t, dag), key = `mood:${t.id}:${dag.id}`;
  const n = verschil(vandaag(), datumVan(t, dag));
  const zin = !a ? 'Hoe was het vandaag?' : dicht ? 'Een verrassing! Die mag nog niet open.' : f.k + (i === 0 && w ? ` Het wordt ${{ zonnig: 'lekker zonnig', wolken: 'een beetje bewolkt', mist: 'mistig', regen: 'nat, dus laarzen aan', sneeuw: 'wit van de sneeuw', onweer: 'boem, onweer' }[weerWoord(w.code)]}.` : '');
  const opname = a && !dicht ? a.audio : '', extra = f && f.mission?.k, bk = weet(m.id, key);
  const pr = beeld(a?.photo && !dicht ? { media: a.photo } : null);
  const speel = () => zeg(zin, opname);
  return {
    thema: 'jong kijk', html: html`<div class="vol">${decor(t, dag, dicht ? { ...a, type: 'vrij', placeId: '', content: null } : a || dag.acts.at(-1), a ? {} : { alt: 3 })}${balk(m, B)}
      <ol class="stippen">${[...dag.acts, null].map((x, j) => html`<li class="${j === i ? 'nu' : ''} ${x && weet(m.id, `done:${t.id}:${x.id}`) ? 'af' : ''}"><button data-do="ga" data-arg="${j}" aria-label="${x ? (opSlot(t, dag, x) ? 'Verrassing' : x.title) : 'Hoe was het?'}">${T(x ? (opSlot(t, dag, x) ? 'cadeau' : info(x).icon) : 'ster')}</button></li>`)}</ol>
      ${pr ? html`<img class="polaroid" src="${pr}" alt="Foto bij ${a.title}">` : ''}
      ${dicht ? cadeau(n) : ''}
      ${!a ? html`<div class="stemmen">${STEMMING.slice(0, 4).map(([s, naam]) => html`<button class="${bk === s ? 'aan' : ''}" data-do="stem" data-arg="${s}" aria-label="${naam}">${gezicht(s)}</button>`)}</div>` : ''}
      <div class="onderbalk">${i ? html`<button class="rond g" data-do="ga" data-arg="${i - 1}" aria-label="Vorige">${ico('terug')}</button>` : html`<span class="gat"></span>`}
        <div class="spreek"><button class="ballon" data-do="hoor"><span class="hoorik">${ico('hoor')}</span><b>${zin}</b></button><div class="doen">${extra ? html`<button class="doe" data-do="missie">${T(f.animal)}<span>${extra}</span></button>` : ''}${f ? html`<button class="plak ${weet(m.id, `done:${t.id}:${a.id}`) ? 'aan' : ''}" data-do="klaar" aria-label="Gedaan! Sticker">${T('ster')}</button>` : ''}${!a ? html`<button class="doe" data-do="naar" data-arg="${B}/spel/tekenen/${t.id}.${dag.id}">${T('ijsje')}<span>Teken iets!</span></button>` : ''}</div></div>
        ${i < N ? html`<button class="rond g" data-do="ga" data-arg="${i + 1}" aria-label="Volgende">${ico('verder')}</button>` : html`<button class="rond g" data-do="naar" data-arg="${B}" aria-label="Naar het pad">${ico('huis')}</button>`}</div></div>`,
    on: {
      stil: wisselGeluid, hoor: speel, ga(b, j) { klank('plop'); naar(`${hier}/${j}`); }, missie() { klank('jip'); zeg(extra); }, schud(b) { b.classList.remove('schud'); void b.offsetWidth; b.classList.add('schud'); klank('jip'); zeg(n === 1 ? 'Nog één nachtje slapen!' : `Nog ${n} nachtjes slapen!`); },
      klaar(b) { const ja = pak(m.id, t, dag, a); b.classList.toggle('aan', ja); if (ja) zeg('Goed zo! Een sticker voor jou.'); }, stem(b, s) { onthoud(m.id, key, s); klank('goed'); document.querySelectorAll('.stemmen button').forEach(x => x.classList.toggle('aan', x === b)); zeg({ super: 'Joepie! Super!', fijn: 'Fijn!', moe: 'Lekker slapen dan.', boos: 'Grrr. Morgen weer een nieuwe dag.' }[s]); },
    },
    mount(el) { taps.mount(el); const s = setTimeout(speel, 700); let x0; const v = el.querySelector('.vol'); v.addEventListener('pointerdown', e => { x0 = e.clientX; }); v.addEventListener('pointerup', e => { const d = e.clientX - x0; if (Math.abs(d) > 90) { const j = i + (d < 0 ? 1 : -1); if (j >= 0 && j <= N) naar(`${hier}/${j}`); } }); this.weg = () => clearTimeout(s); },
  };
}

/** Vraag met gehusselde antwoorden, zodat het goede antwoord niet steeds op dezelfde plek staat. */
export function vraag(m, t, a, j, q) {
  if (!q) return '';
  const key = `quiz:${t.id}:${a.id}:${j}`, was = weet(m.id, key), vol = husselaar(a.id + m.id + j)(q[1].map((_, i) => i));
  return html`<div class="vraag" data-vraag="${key}"><p><b>${q[0]}</b></p><div class="antw">${vol.map(i => html`<button data-do="antwoord" data-arg="${i}" data-goed="${i === q[2] ? 1 : ''}" class="${was ? i === q[2] ? 'goed' : was.i === i ? 'fout' : '' : ''}" ${was ? raw('disabled') : ''}>${q[1][i]}</button>`)}</div><p class="uitslag" role="status">${was ? was.ok ? 'Goed geraden!' : `Het was: ${q[1][q[2]]}.` : ''}</p></div>`;
}
export const beantwoord = m => (b, i) => {
  const v = b.closest('.vraag'), ok = !!b.dataset.goed; onthoud(m.id, v.dataset.vraag, { ok, i: +i });
  v.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.dataset.goed) x.classList.add('goed'); }); if (!ok) b.classList.add('fout');
  v.querySelector('.uitslag').textContent = ok ? 'Goed geraden!' : `Bijna! Het was: ${v.querySelector('[data-goed="1"]').textContent}.`;
  klank(ok ? 'goed' : 'jammer'); if (ok) confetti(30);
};

export function dagOntdekker(m, t, dag) {
  const B = `#/k/${m.id}`, i = t.days.indexOf(dag), dt = datumVan(t, dag), w = weerOp(t, dag), key = `mood:${t.id}:${dag.id}`;
  const n = verschil(vandaag(), dt), vind = id => dag.acts.find(a => a.id === id);
  const tekst = a => { const f = info(a); return f.o + (a.note ? ' ' + a.note : ''); };
  const voorkeur = f => m.interests.find(x => f.facts?.[x]) || Object.keys(f.facts || {})[0];
  return {
    thema: 'jong ont', html: html`<section class="held laag">${decor(t, dag, dag.acts.find(a => !opSlot(t, dag, a)), { hoog: innerWidth > 700 ? 10 : 150 })}${balk(m, B)}<div class="titel"><small>Dag ${i + 1} · ${datum(dt)}</small><h1>${dag.title}</h1>${w ? html`<span class="weer">${Math.round(w.max)}° · ${weerWoord(w.code)}</span>` : ''}</div></section>
    <main class="hoofdstukken">${dag.acts.map(a => { if (opSlot(t, dag, a)) return html`<article class="hs">${cadeau(n, true)}</article>`; const f = info(a), vk = voorkeur(f), af = weet(m.id, `done:${t.id}:${a.id}`), ms = weet(m.id, `mission:${t.id}:${a.id}`);
      return html`<article class="hs"><header><span class="pl">${T(f.icon)}</span><div><small>${a.time || a.part}</small><h2>${a.title}</h2></div><button class="rond klein" data-do="lees" data-arg="${a.id}" aria-label="Lees voor">${ico('hoor')}</button></header>
        ${a.photo ? html`<img class="foto" src="media/${a.photo}" alt="Foto bij ${a.title}">` : ''}<p class="tekst">${f.o}</p>${a.note ? html`<p class="tekst">${a.note}</p>` : ''}
        ${vk ? html`<p class="weetje">${T(f.animal)}<span><b>Wist je dat?</b> ${f.facts[vk]}</span></p>` : ''}
        ${f.word ? html`<button class="woord" data-do="woord" data-arg="${f.word[1]}"><b>${f.word[0]}</b> betekent <b>${f.word[1]}</b></button>` : ''}
        ${f.mission?.o ? html`<button class="missie ${ms ? 'aan' : ''}" data-do="missie" data-arg="${a.id}"><i>${ico('ja')}</i><span><b>Missie</b> ${f.mission.o}</span></button>` : ''}
        ${vraag(m, t, a, 'o', f.oq)}<button class="knop sticker ${af ? 'aan' : ''}" data-do="klaar" data-arg="${a.id}">${T('ster')} <span>${af ? 'Sticker geplakt!' : 'Gedaan! Plak je sticker'}</span></button></article>`; })}
      <article class="hs"><h2>Hoe was vandaag?</h2><div class="stemmen">${STEMMING.map(([s, naam]) => html`<button class="${weet(m.id, key) === s ? 'aan' : ''}" data-do="stem" data-arg="${s}">${gezicht(s)}<small>${naam}</small></button>`)}</div>
        <button class="knop" data-do="naar" data-arg="${B}/spel/tekenen/${t.id}.${dag.id}">Teken deze dag</button></article>
      <nav class="blader">${i ? html`<button class="knop licht" data-do="naar" data-arg="${B}/dag/${t.id}/${t.days[i - 1].id}">${ico('terug')} Dag ${i}</button>` : html`<span></span>`}${t.days[i + 1] ? html`<button class="knop licht" data-do="naar" data-arg="${B}/dag/${t.id}/${t.days[i + 1].id}">Dag ${i + 2} ${ico('verder')}</button>` : ''}</nav></main>`,
    on: {
      stil: wisselGeluid, lees: (b, id) => zeg(tekst(vind(id)), vind(id).audio), woord: (b, w) => zeg(w), antwoord: beantwoord(m), schud(b) { b.classList.remove('schud'); void b.offsetWidth; b.classList.add('schud'); klank('jip'); },
      klaar(b, id) { const ja = pak(m.id, t, dag, vind(id)); b.classList.toggle('aan', ja); b.querySelector('span').textContent = ja ? 'Sticker geplakt!' : 'Gedaan! Plak je sticker'; },
      missie(b, id) { const k = `mission:${t.id}:${id}`, ja = !weet(m.id, k); onthoud(m.id, k, ja ? 1 : 0); b.classList.toggle('aan', ja); klank(ja ? 'goed' : 'tik'); },
      stem(b, s) { onthoud(m.id, key, s); klank('goed'); document.querySelectorAll('.stemmen button').forEach(x => x.classList.toggle('aan', x === b)); },
    }, mount: taps.mount,
  };
}

// --- Mijn boek: stickers, tekeningen en herinneringen ---
export function boek(m, lv, tid) {
  const t = reis(tid) || actief(); if (!t) return geenReis(m);
  const v = vandaag(), alle = t.days.flatMap(d => d.acts.map(a => [d, a]));
  return {
    thema: (lv === 'avonturier' ? 'oud' : 'jong') + ' boekje', html: html`${balk(m, '#/k/' + m.id, html`<button class="rond klein" data-do="print" aria-label="Afdrukken">${ico('print')}</button>`)}<main class="blad"><h1>Het reisboek van ${m.name}</h1>
      <section class="stickers">${alle.map(([d, a]) => { const af = weet(m.id, `done:${t.id}:${a.id}`), s = opSlot(t, d, a); return html`<button class="${af ? 'vol2' : ''}" data-do="stk" data-arg="${s ? 'cadeau' : info(a).icon}" aria-label="${s ? 'Verrassing' : a.title}${af ? ', verdiend' : ''}">${T(s ? 'cadeau' : info(a).icon)}</button>`; })}</section>
      ${t.days.map((d, i) => { const k = `${t.id}:${d.id}`, st = weet(m.id, 'mood:' + k), tk = beeld(weet(m.id, 'draw:' + k)), lg = weet(m.id, 'log:' + k); if (datumVan(t, d) > v && !st && !tk && !lg) return ''; return html`<article class="bladzij"><header><small>Dag ${i + 1} · ${datum(datumVan(t, d))}</small><h2>${d.title}</h2>${st ? gezicht(st) : ''}</header>${tk ? html`<img src="${tk}" alt="Tekening van dag ${i + 1}">` : ''}${lg ? html`<p>${lg}</p>` : ''}<button class="knop licht" data-do="naar" data-arg="#/k/${m.id}/spel/tekenen/${t.id}.${d.id}">${ico('kwast')} ${tk ? 'Opnieuw tekenen' : 'Teken deze dag'}</button></article>`; })}</main>`,
    on: { stil: wisselGeluid, print: () => print(), stk(b, n) { tikOp(n); } }, weg: stop,
  };
}


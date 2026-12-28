import { html, raw, uid, plus, vandaag, vooruit, datum } from './util.js';
import { app, api, ouder, neemOver, ververs, niveau, eind, wachtend } from './store.js';
import { tekening, SOORTEN, DIEREN } from './art.js';
import { ico } from './kind.js';
import { naar, teken } from './main.js';

const T = n => raw(tekening(n)), KLEUREN = ['#e8553d', '#f0a33e', '#5fa66b', '#2a8aa0', '#6b5bb5', '#d9699a'], MAATJES = ['trol', 'vos', 'papegaaiduiker', 'eland', 'ijsbeer', 'zeehond', 'konijn', 'geit'];
const HOBBY = ['geschiedenis', 'dieren', 'natuur', 'techniek', 'sport', 'eten', 'kunst'];
const NIVEAU = { kijker: 'Kijker: plaatjes en voorlezen', ontdekker: 'Ontdekker: korte teksten en missies', avonturier: 'Avonturier: kaart, tijdmachine en quiz' };
let concept = null, open = null, bericht = '', sleutel = '', opname = null;
const kopie = x => JSON.parse(JSON.stringify(x));
const kader = (wat, body) => html`<header class="okop"><a class="rond klein" href="#/" aria-label="Terug naar de kinderen">${ico('terug')}</a><b>Voor ouders</b><nav>${[['gezin', 'Gezin'], ['reizen', 'Reizen'], ['meer', 'Claude & meer']].map(([k, n]) => html`<a class="${k === wat ? 'aan' : ''}" href="#/ouder/${k}">${n}</a>`)}</nav></header><main class="ouder"><p class="melding" role="status">${bericht}</p>${body}</main>`;
const zeg = (s, fout) => { bericht = fout ? '' : s; const e = document.querySelector('.melding'); if (e) { e.textContent = s; e.classList.toggle('fout', !!fout); e.scrollIntoView({ block: 'nearest' }); } };
async function probeer(f) { try { return await f(); } catch (e) { if (e.status === 401) { bericht = ''; teken(); } zeg(e.message, true); return undefined; } }

export function ouderView([wat, id]) {
  if (!app.state) return { thema: 'grote', html: html`<main class="mid"><h1>Geen verbinding</h1><p>De eerste keer heeft de app verbinding met Home Assistant nodig.</p><button class="knop" data-do="weer">Opnieuw proberen</button></main>`, on: { weer: async () => { await ververs(); teken(); } } };
  if (!ouder.token) return slot();
  const v = wat === 'reis' ? reisBewerk(id) : wat === 'reizen' ? reizen() : wat === 'meer' ? meer() : gezin();
  bericht = ''; return { thema: 'grote', rustig: true, ...v };
}

function slot() {
  const nieuw = !app.state.pinSet; let pin = '';
  const toon = () => { document.querySelector('.pin').textContent = '●'.repeat(pin.length) || ' '; };
  const klaar = async () => { try { ouder.token = (await api('POST', 'login', { pin })).token; await ververs(); app.state.pinSet = true; teken(); } catch (e) { pin = ''; toon(); document.querySelector('.uitslag').textContent = e.message; } };
  return {
    rustig: true, thema: 'grote', html: html`<main class="mid"><span class="logo">${T('kompas')}</span><h1>${nieuw ? 'Welkom op reis!' : 'Voor ouders'}</h1><p>${nieuw ? 'Kies een pincode voor ouders, van 4 tot 8 cijfers. Daarna voeg je je gezin toe.' : 'Vul de pincode in.'}</p><div class="pin" aria-live="polite"> </div><div class="toetsen">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => html`<button data-do="t" data-arg="${n}">${n}</button>`)}<button data-do="wis" aria-label="Wissen">${ico('terug')}</button><button data-do="t" data-arg="0">0</button><button class="ok" data-do="ok" aria-label="Klaar">${ico('ja')}</button></div><p class="uitslag fout" role="alert"></p>${app.state.family.length ? html`<a href="#/">Terug naar de kinderen</a>` : ''}</main>`,
    on: { t(b, n) { if (pin.length < 8) pin += n; toon(); }, wis() { pin = pin.slice(0, -1); toon(); }, ok: klaar },
    mount() { this.weg = () => removeEventListener('keydown', k); const k = e => { if (/^\d$/.test(e.key) && pin.length < 8) { pin += e.key; toon(); } else if (e.key === 'Backspace') { pin = pin.slice(0, -1); toon(); } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') klaar(); }; addEventListener('keydown', k); },
  };
}

// --- Gezin ---
function gezin() {
  const f = app.state.family, m = open === 'nieuw' ? { role: 'kind', name: '', age: 6, reads: false, level: 'auto', buddy: MAATJES[f.length % 8], color: KLEUREN[f.length % 6], interests: [] } : f.find(x => x.id === open);
  const bewaar = lijst => probeer(async () => { neemOver(await api('PUT', 'family', { family: lijst })); open = null; bericht = 'Bewaard.'; teken(); });
  const lees = d => ({ id: open === 'nieuw' ? undefined : open, name: d.get('name'), role: d.get('role'), age: d.get('age') === '' ? null : +d.get('age'), reads: d.has('reads'), level: d.get('level'), buddy: d.get('buddy'), color: d.get('color'), interests: d.getAll('interests') });
  return {
    html: kader('gezin', html`<h1>Wie gaat er mee?</h1><div class="leden">${f.map(x => html`<button class="lid ${x.id === open ? 'aan' : ''}" data-do="open" data-arg="${x.id}" style="--k:${x.color}"><span class="medaille">${T(x.buddy)}</span><b>${x.name}</b><small>${x.role === 'ouder' ? 'Ouder' : `${x.age} jaar`} · ${niveau(x)}</small></button>`)}<button class="lid nieuw" data-do="open" data-arg="nieuw">${ico('plus')}<b>Toevoegen</b></button></div>
      ${m ? html`<form class="vorm" data-submit="bewaar"><h2>${m.id ? m.name : 'Nieuwe reisgenoot'}</h2><div class="rij"><label>Naam<input name="name" required maxlength="30" value="${m.name}"></label><label>Leeftijd<input name="age" type="number" min="0" max="120" value="${m.age ?? ''}"></label><label>Rol<select name="role"><option value="kind">Kind</option><option value="ouder" ${m.role === 'ouder' ? raw('selected') : ''}>Ouder</option></select></label></div>
        <label class="vink"><input type="checkbox" name="reads" ${m.reads ? raw('checked') : ''}> Kan zelf lezen</label>
        <label>Ervaring<select name="level"><option value="auto">Automatisch, op leeftijd en lezen</option>${Object.entries(NIVEAU).map(([k, n]) => html`<option value="${k}" ${m.level === k ? raw('selected') : ''}>${n}</option>`)}</select></label>
        <fieldset><legend>Vindt leuk</legend><div class="chips">${HOBBY.map(h => html`<label class="chip"><input type="checkbox" name="interests" value="${h}" ${m.interests.includes(h) ? raw('checked') : ''}><span>${h}</span></label>`)}</div></fieldset>
        <fieldset><legend>Maatje op reis</legend><div class="kies">${MAATJES.map(b => html`<label><input type="radio" name="buddy" value="${b}" ${m.buddy === b ? raw('checked') : ''} aria-label="${DIEREN[b].naam}">${T(b)}</label>`)}</div></fieldset>
        <fieldset><legend>Kleur</legend><div class="kies kleur">${KLEUREN.map(c => html`<label><input type="radio" name="color" value="${c}" ${m.color === c ? raw('checked') : ''} aria-label="Kleur ${c}"><i style="background:${c}"></i></label>`)}</div></fieldset>
        <div class="acties"><button class="knop vol">Bewaren</button>${m.id ? html`<button class="knop rood" type="button" data-do="weg">Verwijderen</button>` : ''}</div></form>` : f.length ? html`<p><a class="knop vol" href="#/ouder/reizen">Naar de reizen</a></p>` : html`<p>Voeg eerst de kinderen toe. Leeftijd en lezen bepalen welke ervaring ze krijgen.</p>`}`),
    on: {
      open(b, id) { open = open === id ? null : id; teken(true); }, bewaar(_, d) { const n = lees(d); bewaar(n.id ? f.map(x => x.id === n.id ? n : x) : [...f, n]); },
      weg() { if (confirm(`${m.name} verwijderen?`)) bewaar(f.filter(x => x.id !== open)); },
    },
  };
}

// --- Reizen ---
function reizen() {
  const s = app.state.trips; concept = null;
  const maak = t => probeer(async () => { const r = await api('PUT', 'trip', t); await ververs(); bericht = 'De reis is gemaakt. Pas hem hier aan jullie plannen aan.'; naar('#/ouder/reis/' + r.trip.id); });
  const jaar = vandaag() > `${vandaag().slice(0, 4)}-07-15` ? +vandaag().slice(0, 4) + 1 : vandaag().slice(0, 4);
  return {
    html: kader('reizen', html`<h1>Reizen</h1>${[...s].sort((a, b) => a.start.localeCompare(b.start)).map(t => html`<a class="regel" href="#/ouder/reis/${t.id}">${T('kompas')}<span><b>${t.title}</b><small>${datum(t.start, { day: 'numeric', month: 'long', year: 'numeric' })} t/m ${datum(eind(t), { day: 'numeric', month: 'long' })} · ${t.days.length} dagen</small></span>${ico('verder')}</a>`)}
      <form class="vorm" data-submit="sjabloon"><h2>Begin met de voorbeeldreis</h2><p>16 dagen door Denemarken, Noorwegen en Zweden, van Legoland tot de Nærøyfjord. Dit is een voorbeeld, geen boeking: verander wat je wilt.</p><label>Vertrekdatum<input type="date" name="start" required value="${jaar}-07-10"></label><button class="knop vol">Maak voorbeeldreis</button></form>
      <form class="vorm" data-submit="leeg"><h2>Of begin leeg</h2><div class="rij"><label>Naam van de reis<input name="title" required maxlength="80" placeholder="Bv. Zomer in Noorwegen"></label><label>Vertrekdatum<input type="date" name="start" required></label><label>Aantal dagen<input type="number" name="n" min="1" max="120" value="14" required></label></div><button class="knop">Maak lege reis</button></form>
      <p class="tip">Claude gekoppeld? Vraag dan gewoon: ‘Zet onze reis in de vakantie-app.’ <a href="#/ouder/meer">Koppel Claude</a></p>`),
    on: { sjabloon: (_, d) => maak({ ...kopie(app.sjabloon), start: d.get('start') }), leeg: (_, d) => maak({ title: d.get('title'), start: d.get('start'), days: Array.from({ length: +d.get('n') }, (_, i) => ({ title: `Dag ${i + 1}`, city: '', lat: 59.91, lon: 10.75, acts: [] })) }) },
  };
}

function reisBewerk(id) {
  const echt = app.state.trips.find(t => t.id === id); if (!echt) { return reizen(); }
  if (concept?.id !== id) { concept = kopie(echt); open = null; }
  const t = concept, d = t.days.find(x => x.id === open), i = t.days.indexOf(d);
  const lees = () => { // formulier -> concept, zodat niets kwijtraakt bij opnieuw tekenen
    const q = s => document.querySelector(s); if (!q('[name=ttitel]')) return; t.title = q('[name=ttitel]').value; t.start = q('[name=tstart]').value || t.start;
    if (!d || !q('.dagvorm')) return; d.title = q('[name=dtitel]').value; d.city = q('[name=dstad]').value;
    document.querySelectorAll('[data-act]').forEach(f => { const a = d.acts.find(x => x.id === f.dataset.act); f.querySelectorAll('[data-v]').forEach(e => { a[e.dataset.v] = e.type === 'checkbox' ? e.checked : e.value; }); });
  };
  const her = () => { lees(); teken(true); };
  const act = b => d.acts.find(a => a.id === b.closest('[data-act]').dataset.act);
  const stuurBestand = (blob, klaar) => { const r = new FileReader(); r.onload = () => probeer(async () => { const n = (await api('POST', 'upload', { data: r.result.replace(/^data:([^;,]+)[^,]*,/, 'data:$1;base64,') })).name; klaar(n); teken(true); zeg('Toegevoegd. Vergeet niet te bewaren.'); }); r.readAsDataURL(blob); };
  const plekken = Object.values(app.plekken);
  return {
    html: kader('reizen', html`<a href="#/ouder/reizen">Alle reizen</a><div class="rij reisrij"><label>Naam van de reis<input name="ttitel" maxlength="80" value="${t.title}"></label><label>Vertrekdatum<input name="tstart" type="date" value="${t.start}"></label></div>
      <div class="acties plakboven"><button class="knop vol" data-do="bewaar">Reis bewaren</button><button class="knop rood" data-do="reisweg">Verwijderen</button></div>
      <ol class="daglijst">${t.days.map((x, j) => html`<li class="${x === d ? 'aan' : ''}"><button class="dagkop" data-do="dag" data-arg="${x.id}"><i>${j + 1}</i><span><b>${x.title}</b><small>${datum(plus(t.start, j), { weekday: 'short', day: 'numeric', month: 'short' })} · ${x.city || 'nog geen plaats'} · ${x.acts.length} ${x.acts.length === 1 ? 'activiteit' : 'activiteiten'}</small></span>${ico(x === d ? 'op' : 'neer')}</button>
        ${x === d ? html`<div class="dagvorm"><div class="rij"><label>Titel van de dag<input name="dtitel" maxlength="80" value="${d.title}"></label><label>Plaats<input name="dstad" maxlength="60" value="${d.city}"></label></div><div class="acties"><button class="knop" data-do="zoek">Zoek plaats op de kaart</button><small>Nu: ${d.lat.toFixed(2)}, ${d.lon.toFixed(2)}</small></div><div class="treffers"></div>
          ${d.acts.map((a, n) => html`<fieldset class="act" data-act="${a.id}"><legend>${T(app.plekken[a.placeId]?.icon || SOORTEN[a.type]?.icon)}</legend><div class="rij"><label>Wat gaan we doen?<input data-v="title" maxlength="80" value="${a.title}"></label><label>Dagdeel<select data-v="part">${['ochtend', 'middag', 'avond'].map(p => html`<option ${a.part === p ? raw('selected') : ''}>${p}</option>`)}</select></label><label>Tijd<input data-v="time" type="time" value="${a.time || ''}"></label></div>
            <div class="rij"><label>Bestemming met verhaal<select data-change="plek"><option value="">Geen</option>${plekken.map(p => html`<option value="${p.id}" ${a.placeId === p.id ? raw('selected') : ''}>${p.name} (${p.country})</option>`)}</select></label><label>Soort<select data-v="type" data-change="her">${Object.entries(SOORTEN).map(([k, s]) => html`<option value="${k}" ${a.type === k ? raw('selected') : ''}>${s.naam}</option>`)}</select></label></div>
            <details ${a.note || a.say || a.photo || a.audio ? raw('open') : ''}><summary>Eigen verhaal, foto of stem</summary><label>Voorleestekst voor wie nog niet leest<textarea data-v="say" rows="2" maxlength="400" placeholder="Leeg: de app vertelt zelf iets">${a.say || ''}</textarea></label><label>Extra tekst voor lezers<textarea data-v="note" rows="3" maxlength="1500">${a.note || ''}</textarea></label>
              <div class="acties"><label class="knop">${a.photo ? 'Andere foto' : 'Foto toevoegen'}<input class="sr" type="file" accept="image/*" data-change="foto"></label>${a.photo ? html`<img class="mini" src="media/${a.photo}" alt=""><button class="knop licht" data-do="wis" data-arg="photo">Foto weg</button>` : ''}<button class="knop" data-do="neemop">${ico(opname?.id === a.id ? 'stop' : 'mic')} ${opname?.id === a.id ? 'Stop opname' : a.audio ? 'Opnieuw inspreken' : 'Zelf inspreken'}</button>${a.audio ? html`<audio controls src="media/${a.audio}"></audio><button class="knop licht" data-do="wis" data-arg="audio">Opname weg</button>` : ''}</div></details>
            <div class="acties"><label class="vink"><input type="checkbox" data-v="surprise" ${a.surprise ? raw('checked') : ''}> Verrassing tot de dag zelf</label><span class="ruimte"></span><button class="rond klein" data-do="actop" ${n ? '' : raw('disabled')} aria-label="Omhoog">${ico('op')}</button><button class="rond klein" data-do="actweg" aria-label="Activiteit verwijderen">${ico('weg')}</button></div></fieldset>`)}
          <div class="acties"><button class="knop vol" data-do="actbij">${ico('plus')} Activiteit</button><span class="ruimte"></span><button class="knop licht" data-do="dagop" ${j ? '' : raw('disabled')}>Dag eerder</button><button class="knop licht" data-do="dagneer" ${j < t.days.length - 1 ? '' : raw('disabled')}>Dag later</button><button class="knop rood" data-do="dagweg" ${t.days.length > 1 ? '' : raw('disabled')}>Dag weg</button></div></div>` : ''}</li>`)}</ol><button class="knop" data-do="dagbij">${ico('plus')} Dag toevoegen</button>`),
    on: {
      her, dag(b, x) { lees(); open = open === x ? null : x; teken(true); document.querySelector('.daglijst .aan')?.scrollIntoView({ block: 'nearest' }); },
      bewaar: () => { lees(); probeer(async () => { try { concept = (await api('PUT', 'trip', t)).trip; } catch (e) { if (e.status !== 409) throw e; if (!confirm(`${e.message} De nieuwste versie laden? Je wijzigingen van net gaan dan verloren.`)) return; concept = null; } await ververs(); bericht = 'Bewaard.'; teken(true); scrollTo(0, 0); }); },
      reisweg: () => confirm(`‘${t.title}’ helemaal verwijderen?`) && probeer(async () => { await api('DELETE', 'trip/' + t.id); await ververs(); bericht = 'De reis is verwijderd.'; naar('#/ouder/reizen'); }),
      plek(b) { const a = act(b), p = app.plekken[b.value]; lees(); a.placeId = b.value; if (p) { a.type = p.type; if (!a.title || a.title === 'Nieuwe activiteit') a.title = p.name; if (!d.city) { d.city = p.name; d.lat = p.lat; d.lon = p.lon; } } teken(true); },
      actbij() { lees(); d.acts.push({ id: uid(), type: 'vrij', title: 'Nieuwe activiteit', part: d.acts.at(-1)?.part || 'ochtend' }); teken(true); }, actweg(b) { const a = act(b); lees(); d.acts = d.acts.filter(x => x !== a); teken(true); },
      actop(b) { const a = act(b), n = d.acts.indexOf(a); lees(); d.acts.splice(n, 1); d.acts.splice(n - 1, 0, a); teken(true); }, wis(b, v) { const a = act(b); lees(); a[v] = ''; teken(true); },
      dagbij() { lees(); const l = t.days.at(-1), n = { id: uid(), title: `Dag ${t.days.length + 1}`, city: l.city, lat: l.lat, lon: l.lon, acts: [] }; t.days.push(n); open = n.id; teken(true); }, dagweg() { if (d.acts.length && !confirm('Deze dag met activiteiten verwijderen?')) return; lees(); t.days = t.days.filter(x => x !== d); open = null; teken(true); },
      dagop() { lees(); t.days.splice(i, 1); t.days.splice(i - 1, 0, d); teken(true); }, dagneer() { lees(); t.days.splice(i, 1); t.days.splice(i + 1, 0, d); teken(true); },
      zoek: () => probeer(async () => { lees(); if (!d.city) return zeg('Vul eerst een plaats in.', true); const r = (await api('GET', 'geocode?q=' + encodeURIComponent(d.city))).results; document.querySelector('.treffers').innerHTML = String(r.length ? html`${r.map(x => html`<button class="knop licht" data-do="hier" data-arg="${JSON.stringify([x.name, x.lat, x.lon])}">${x.name}, ${x.region} ${x.country}</button>`)}` : html`<p>Niets gevonden.</p>`); }),
      hier(b, x) { lees(); [d.city, d.lat, d.lon] = JSON.parse(x); teken(true); },
      async foto(b) { const a = act(b), f = b.files[0]; if (!f) return; lees(); try { const im = await createImageBitmap(f), s = Math.min(1, 1400 / Math.max(im.width, im.height)), c = Object.assign(document.createElement('canvas'), { width: im.width * s, height: im.height * s }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob(x => stuurBestand(x, n => { a.photo = n; }), 'image/jpeg', .84); } catch { zeg('Deze foto kan niet geopend worden. Probeer een JPG of PNG.', true); } },
      async neemop(b) {
        const a = act(b); lees(); if (opname) { opname.rec.stop(); return; }
        try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }), rec = new MediaRecorder(st), delen = []; opname = { id: a.id, rec }; rec.ondataavailable = e => delen.push(e.data); rec.onstop = () => { st.getTracks().forEach(x => x.stop()); opname = null; stuurBestand(new Blob(delen, { type: rec.mimeType.split(';')[0] }), n => { a.audio = n; }); }; rec.start(); setTimeout(() => rec.state === 'recording' && rec.stop(), 60000); teken(true); } catch { opname = null; zeg('De microfoon is niet beschikbaar. Inspreken werkt alleen via https en met toestemming.', true); }
      },
    },
    weg() { if (!location.hash.startsWith('#/ouder/reis/')) lees(); },
  };
}

// --- Claude, vooruitkijken en meer ---
function meer() {
  const v = vooruit.get(), wacht = wachtend(), t = app.state.trips[0];
  return {
    html: kader('meer', html`<h1>Claude & meer</h1><section class="vorm"><h2>Koppel Claude</h2><p>Laat Claude reisgenoten toevoegen, je reis inplannen en verhalen, quizzen en missies schrijven voor elke leeftijd.</p>
        ${sleutel ? html`<p><b>Dit is je sleutel.</b> Je ziet hem maar één keer, dus kopieer hem nu.</p><code class="sleutelcode">${sleutel}</code><div class="acties"><button class="knop vol" data-do="kopieer">Kopieer sleutel</button></div><ol class="stappen"><li>Maak poort 8098 van deze app bereikbaar via https, bijvoorbeeld met een Cloudflare-tunnel. De documentatie van de app legt dat uit.</li><li>Ga in Claude naar Connectors en voeg een eigen connector toe met het adres <code>https://jouw-adres/mcp</code>.</li><li>Kies ‘API key’ met <code>Authorization: Bearer</code> en plak de sleutel.</li></ol>` : html`<p>${app.state.mcpSet ? 'Er is een sleutel actief. Een nieuwe sleutel vervangt de oude.' : 'Er is nog geen sleutel, dus niemand kan erbij.'}</p>`}
        <div class="acties"><button class="knop ${sleutel ? 'licht' : 'vol'}" data-do="sleutel">${app.state.mcpSet ? 'Nieuwe sleutel' : 'Maak sleutel'}</button>${app.state.mcpSet ? html`<button class="knop rood" data-do="sleutelweg">Koppeling stoppen</button>` : ''}</div></section>
      <form class="vorm" data-submit="vooruit"><h2>Vooruitkijken</h2><p>Bekijk op dit apparaat hoe de app er op een andere dag uitziet. Verrassingen gaan dan ook open.</p><div class="rij"><label>Doe alsof het is<input type="date" name="d" value="${v || (t ? t.start : vandaag())}"></label></div><div class="acties"><button class="knop vol">Bekijk</button>${v ? html`<button class="knop" type="button" data-do="echt">Terug naar vandaag</button>` : ''}</div></form>
      <section class="vorm"><h2>Mee op reis</h2><p>Open de app één keer als losse pagina op elke tablet, via https. Zet hem op het beginscherm. Daarna werkt hij ook zonder internet. ${wacht ? `Er wachten nog ${wacht} wijzigingen op verbinding.` : ''}</p><a class="knop" href="${location.pathname}" target="_blank" rel="noopener">Open als losse pagina</a></section>
      <form class="vorm" data-submit="pin"><h2>Pincode wijzigen</h2><label>Nieuwe pincode<input name="pin" inputmode="numeric" type="password" pattern="[0-9]{4,8}" required autocomplete="new-password"></label><button class="knop">Wijzig pincode</button></form><button class="knop licht" data-do="uit">Uitloggen</button>`),
    on: {
      sleutel: () => (!app.state.mcpSet || confirm('De oude sleutel werkt daarna niet meer. Doorgaan?')) && probeer(async () => { sleutel = (await api('POST', 'mcp-key', {})).key; await ververs(); teken(true); }), kopieer: async () => { try { await navigator.clipboard.writeText(sleutel); zeg('Gekopieerd.'); } catch { zeg('Selecteer de sleutel en kopieer hem zelf.', true); } },
      sleutelweg: () => confirm('Claude kan er dan niet meer bij. Doorgaan?') && probeer(async () => { await api('DELETE', 'mcp-key'); sleutel = ''; await ververs(); bericht = 'De koppeling is gestopt.'; teken(true); }),
      vooruit(_, d) { vooruit.set(d.get('d')); naar('#/'); }, echt() { vooruit.set(null); teken(true); }, pin: (_, d) => probeer(async () => { ouder.token = (await api('POST', 'pin', { pin: d.get('pin') })).token; bericht = 'De pincode is gewijzigd.'; teken(true); }), uit() { ouder.token = ''; sleutel = ''; naar('#/'); },
    },
  };
}


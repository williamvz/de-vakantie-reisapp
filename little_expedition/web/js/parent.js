import { L, LANGS, lang, setLang, browserLang } from './i18n.js';
import { html, raw, uid, addDays, today, ahead, formatDate } from './util.js';
import { app, api, parent, adopt, refresh, levelOf, endOf, pending } from './store.js';
import { drawing, TYPES, ANIMALS } from './art.js';
import { ico } from './child.js';
import { go, render } from './main.js';

const T = n => raw(drawing(n)), COLOURS = ['#e8553d', '#f0a33e', '#5fa66b', '#2a8aa0', '#6b5bb5', '#d9699a'], BUDDIES = ['troll', 'fox', 'puffin', 'moose', 'polar_bear', 'seal', 'rabbit', 'goat'];
const INTERESTS = ['history', 'animals', 'nature', 'technology', 'sport', 'food', 'art'];
const LEVELS = ['spotter', 'explorer', 'adventurer'];
const languageOptions = chosen => Object.entries(LANGS).map(([k, x]) => html`<option value="${k}" ${k === chosen ? raw('selected') : ''}>${x.name}</option>`);
let draft = null, open = null, message = '', secretKey = '', recording = null;
const copy = x => JSON.parse(JSON.stringify(x));
const frame = (what, body) => html`<header class="parentHead"><a class="round small" href="#/" aria-label="${L('parent.to_children')}">${ico('back')}</a><b>${L('parent.title')}</b><nav>${[['family', L('parent.family')], ['trips', L('parent.trips')], ['more', L('parent.more')]].map(([k, n]) => html`<a class="${k === what ? 'on' : ''}" href="#/parent/${k}">${n}</a>`)}</nav></header><main class="parent"><p class="notice" role="status">${message}</p>${body}</main>`;
const say = (s, wrong) => { message = wrong ? '' : s; const e = document.querySelector('.notice'); if (e) { e.textContent = s; e.classList.toggle('wrong', !!wrong); e.scrollIntoView({ block: 'nearest' }); } };
async function attempt(f) { try { return await f(); } catch (e) { if (e.status === 401) { message = ''; render(); } say(e.message, true); return undefined; } }

export function parentView([what, id]) {
  if (!app.state) return { theme: 'grown', html: html`<main class="mid"><h1>${L('parent.no_connection')}</h1><p>${L('parent.first_needs_connection')}</p><button class="btn" data-do="again">${L('try_again')}</button></main>`, on: { again: async () => { await refresh(); render(); } } };
  if (!parent.token) return lock();
  const v = what === 'trip' ? editTrip(id) : what === 'trips' ? trips() : what === 'more' ? more() : family();
  message = ''; return { theme: 'grown', calm: true, ...v };
}

function lock() {
  const fresh = !app.state.pinSet; let pin = '';
  const show = () => { document.querySelector('.pin').textContent = '●'.repeat(pin.length) || ' '; };
  const finish = async () => { try { parent.token = (await api('POST', 'login', { pin, lang: lang() })).token; await refresh(); app.state.pinSet = true; render(); } catch (e) { pin = ''; show(); document.querySelector('.result').textContent = e.message; } };
  return {
    calm: true, theme: 'grown', html: html`<main class="mid"><span class="logo">${T('compass')}</span><h1>${fresh ? L('parent.welcome') : L('parent.title')}</h1><p>${fresh ? L('parent.choose_pin') : L('parent.enter_pin')}</p>${fresh ? html`<div class="chips languages">${Object.entries(LANGS).map(([k, x]) => html`<button class="btn ${k === lang() ? 'full' : 'light'}" lang="${k}" data-do="language" data-arg="${k}">${x.name}</button>`)}</div>` : ''}<div class="pin" aria-live="polite"> </div><div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => html`<button data-do="t" data-arg="${n}">${n}</button>`)}<button data-do="clear" aria-label="${L('parent.erase')}">${ico('back')}</button><button data-do="t" data-arg="0">0</button><button class="ok" data-do="ok" aria-label="${L('parent.ok')}">${ico('yes')}</button></div><p class="result wrong" role="alert"></p>${app.state.family.length ? html`<a href="#/">${L('parent.to_children')}</a>` : ''}</main>`,
    on: { t(b, n) { if (pin.length < 8) pin += n; show(); }, clear() { pin = pin.slice(0, -1); show(); }, ok: finish, language(b, k) { app.state.lang = k; render(); } },
    mount() { this.cleanup = () => removeEventListener('keydown', k); const k = e => { if (/^\d$/.test(e.key) && pin.length < 8) { pin += e.key; show(); } else if (e.key === 'Backspace') { pin = pin.slice(0, -1); show(); } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') finish(); }; addEventListener('keydown', k); },
  };
}

// --- Family ---
function family() {
  const f = app.state.family, m = open === 'fresh' ? { role: 'child', name: '', age: 6, reads: false, level: 'auto', buddy: BUDDIES[f.length % 8], color: COLOURS[f.length % 6], interests: [] } : f.find(x => x.id === open);
  const save = list => attempt(async () => { adopt(await api('PUT', 'family', { family: list })); open = null; message = L('saved'); render(); });
  const read = d => ({ id: open === 'fresh' ? undefined : open, name: d.get('name'), role: d.get('role'), age: d.get('age') === '' ? null : +d.get('age'), reads: d.has('reads'), lang: d.get('lang'), level: d.get('level'), buddy: d.get('buddy'), color: d.get('color'), interests: d.getAll('interests') });
  return {
    html: frame('family', html`<h1>${L('parent.who')}</h1><div class="members">${f.map(x => html`<button class="member ${x.id === open ? 'on' : ''}" data-do="open" data-arg="${x.id}" style="--k:${x.color}"><span class="medal">${T(x.buddy)}</span><b>${x.name}</b><small>${x.role === 'parent' ? L('parent.role_parent') : L('parent.age_n', { n: x.age })} · ${L('levels.' + levelOf(x))}</small></button>`)}<button class="member fresh" data-do="open" data-arg="fresh">${ico('plus')}<b>${L('parent.add')}</b></button></div>
      ${m ? html`<form class="form" data-submit="save"><h2>${m.id ? m.name : L('parent.new_companion')}</h2><div class="row"><label>${L('parent.name')}<input name="name" required maxlength="30" value="${m.name}"></label><label>${L('parent.age')}<input name="age" type="number" min="0" max="120" value="${m.age ?? ''}"></label><label>${L('parent.role')}<select name="role"><option value="child">${L('parent.role_child')}</option><option value="parent" ${m.role === 'parent' ? raw('selected') : ''}>${L('parent.role_parent')}</option></select></label><label>${L('parent.language')}<select name="lang"><option value="">${L('parent.family_language')}</option>${languageOptions(m.lang)}</select></label></div>
        <label class="tickbox"><input type="checkbox" name="reads" ${m.reads ? raw('checked') : ''}> ${L('parent.reads')}</label>
        <label>${L('parent.level')}<select name="level"><option value="auto">${L('parent.level_auto')}</option>${LEVELS.map(k => html`<option value="${k}" ${m.level === k ? raw('selected') : ''}>${L('level_about.' + k)}</option>`)}</select></label>
        <fieldset><legend>${L('parent.likes')}</legend><div class="chips">${INTERESTS.map(h => html`<label class="chip"><input type="checkbox" name="interests" value="${h}" ${m.interests.includes(h) ? raw('checked') : ''}><span>${L('interests.' + h)}</span></label>`)}</div></fieldset>
        <fieldset><legend>${L('parent.buddy')}</legend><div class="pick">${BUDDIES.map(b => html`<label><input type="radio" name="buddy" value="${b}" ${m.buddy === b ? raw('checked') : ''} aria-label="${L('words.' + b)}">${T(b)}</label>`)}</div></fieldset>
        <fieldset><legend>${L('parent.colour')}</legend><div class="pick colour">${COLOURS.map(c => html`<label><input type="radio" name="color" value="${c}" ${m.color === c ? raw('checked') : ''} aria-label="${L('parent.colour')} ${c}"><i style="background:${c}"></i></label>`)}</div></fieldset>
        <div class="actions"><button class="btn full">${L('save')}</button>${m.id ? html`<button class="btn red" type="button" data-do="remove">${L('parent.delete')}</button>` : ''}</div></form>` : f.length ? html`<p><a class="btn full" href="#/parent/trips">${L('parent.to_trips')}</a></p>` : html`<p>${L('parent.add_children_first')}</p>`}`),
    on: {
      open(b, id) { open = open === id ? null : id; render(true); }, save(_, d) { const n = read(d); save(n.id ? f.map(x => x.id === n.id ? n : x) : [...f, n]); },
      remove() { if (confirm(L('parent.confirm_delete', { name: m.name }))) save(f.filter(x => x.id !== open)); },
    },
  };
}

// --- Trips ---
function trips() {
  const s = app.state.trips; draft = null;
  const make = t => attempt(async () => { const r = await api('PUT', 'trip', t); await refresh(); message = L('parent.trip_made'); go('#/parent/trip/' + r.trip.id); });
  const year = today() > `${today().slice(0, 4)}-07-15` ? +today().slice(0, 4) + 1 : today().slice(0, 4);
  return {
    html: frame('trips', html`<h1>${L('parent.trips')}</h1>${[...s].sort((a, b) => a.start.localeCompare(b.start)).map(t => html`<a class="item" href="#/parent/trip/${t.id}">${T('compass')}<span><b>${t.title}</b><small>${formatDate(t.start, { day: 'numeric', month: 'long', year: 'numeric' })} – ${formatDate(endOf(t), { day: 'numeric', month: 'long' })} · ${L('n_days', { n: t.days.length })}</small></span>${ico('forward')}</a>`)}
      <form class="form" data-submit="template"><h2>${L('parent.example')}</h2><p>${L('parent.example_about')}</p><label>${L('parent.departure')}<input type="date" name="start" required value="${year}-07-10"></label><button class="btn full">${L('parent.make_example')}</button></form>
      <form class="form" data-submit="blank"><h2>${L('parent.empty')}</h2><div class="row"><label>${L('parent.trip_name')}<input name="title" required maxlength="80" placeholder="${L('parent.trip_name_eg')}"></label><label>${L('parent.departure')}<input type="date" name="start" required></label><label>${L('parent.n_days')}<input type="number" name="n" min="1" max="120" value="14" required></label></div><button class="btn">${L('parent.make_empty')}</button></form>
      <p class="tip">${L('parent.claude_tip')} <a href="#/parent/more">${L('parent.connect')}</a></p>`),
    on: { template: (_, d) => make({ ...copy(app.template), start: d.get('start') }), blank: (_, d) => make({ title: d.get('title'), start: d.get('start'), days: Array.from({ length: +d.get('n') }, (_, i) => ({ title: L('day_n', { n: i + 1 }), city: '', lat: 59.91, lon: 10.75, acts: [] })) }) },
  };
}

function editTrip(id) {
  const real = app.state.trips.find(t => t.id === id); if (!real) { return trips(); }
  if (draft?.id !== id) { draft = copy(real); open = null; }
  const t = draft, d = t.days.find(x => x.id === open), i = t.days.indexOf(d);
  const read = () => { // form -> draft, so nothing gets lost when redrawing
    const q = s => document.querySelector(s); if (!q('[name=ttitle]')) return; t.title = q('[name=ttitle]').value; t.start = q('[name=tstart]').value || t.start;
    if (!d || !q('.dayForm')) return; d.title = q('[name=dtitle]').value; d.city = q('[name=dcity]').value;
    document.querySelectorAll('[data-act]').forEach(f => { const a = d.acts.find(x => x.id === f.dataset.act); f.querySelectorAll('[data-v]').forEach(e => { a[e.dataset.v] = e.type === 'checkbox' ? e.checked : e.value; }); });
  };
  const redraw = () => { read(); render(true); };
  const act = b => d.acts.find(a => a.id === b.closest('[data-act]').dataset.act);
  const sendFile = (blob, finish) => { const r = new FileReader(); r.onload = () => attempt(async () => { const n = (await api('POST', 'upload', { data: r.result.replace(/^data:([^;,]+)[^,]*,/, 'data:$1;base64,') })).name; finish(n); render(true); say(L('parent.added')); }); r.readAsDataURL(blob); };
  const places = Object.values(app.places);
  return {
    html: frame('trips', html`<a href="#/parent/trips">${L('parent.all_trips')}</a><div class="row tripRow"><label>${L('parent.trip_name')}<input name="ttitle" maxlength="80" value="${t.title}"></label><label>${L('parent.departure')}<input name="tstart" type="date" value="${t.start}"></label></div>
      <div class="actions stickyTop"><button class="btn full" data-do="save">${L('parent.save_trip')}</button><button class="btn red" data-do="deleteTrip">${L('parent.delete')}</button></div>
      <ol class="dayList">${t.days.map((x, j) => html`<li class="${x === d ? 'on' : ''}"><button class="dayHead" data-do="day" data-arg="${x.id}"><i>${j + 1}</i><span><b>${x.title}</b><small>${formatDate(addDays(t.start, j), { weekday: 'short', day: 'numeric', month: 'short' })} · ${x.city || L('parent.no_place')} · ${L('parent.n_acts', { n: x.acts.length })}</small></span>${ico(x === d ? 'up' : 'down')}</button>
        ${x === d ? html`<div class="dayForm"><div class="row"><label>${L('parent.day_title')}<input name="dtitle" maxlength="80" value="${d.title}"></label><label>${L('parent.place')}<input name="dcity" maxlength="60" value="${d.city}"></label></div><div class="actions"><button class="btn" data-do="find">${L('parent.find_place')}</button><small>${L('parent.now')} ${d.lat.toFixed(2)}, ${d.lon.toFixed(2)}</small></div><div class="hits"></div>
          ${d.acts.map((a, n) => html`<fieldset class="act" data-act="${a.id}"><legend>${T(app.places[a.placeId]?.icon || TYPES[a.type]?.icon)}</legend><div class="row"><label>${L('parent.what')}<input data-v="title" maxlength="80" value="${a.title}"></label><label>${L('parent.part')}<select data-v="part">${['morning', 'afternoon', 'evening'].map(p => html`<option value="${p}" ${a.part === p ? raw('selected') : ''}>${L('parts.' + p)}</option>`)}</select></label><label>${L('parent.time')}<input data-v="time" type="time" value="${a.time || ''}"></label></div>
            <div class="row"><label>${L('parent.destination')}<select data-change="place"><option value="">${L('parent.none')}</option>${places.map(p => html`<option value="${p.id}" ${a.placeId === p.id ? raw('selected') : ''}>${p.name} (${p.country})</option>`)}</select></label><label>${L('parent.type')}<select data-v="type" data-change="redraw">${Object.keys(TYPES).map(k => html`<option value="${k}" ${a.type === k ? raw('selected') : ''}>${L('types.' + k + '.name')}</option>`)}</select></label></div>
            <details ${a.note || a.say || a.photo || a.audio ? raw('open') : ''}><summary>${L('parent.own')}</summary><label>${L('parent.say')}<textarea data-v="say" rows="2" maxlength="400" placeholder="${L('parent.say_empty')}">${a.say || ''}</textarea></label><label>${L('parent.note')}<textarea data-v="note" rows="3" maxlength="1500">${a.note || ''}</textarea></label>
              <div class="actions"><label class="btn">${a.photo ? L('parent.other_photo') : L('parent.add_photo')}<input class="sr" type="file" accept="image/*" data-change="photo"></label>${a.photo ? html`<img class="mini" src="media/${a.photo}" alt=""><button class="btn light" data-do="clear" data-arg="photo">${L('parent.no_photo')}</button>` : ''}<button class="btn" data-do="record">${ico(recording?.id === a.id ? 'stop' : 'mic')} ${recording?.id === a.id ? L('parent.stop_rec') : a.audio ? L('parent.rec_again') : L('parent.rec')}</button>${a.audio ? html`<audio controls src="media/${a.audio}"></audio><button class="btn light" data-do="clear" data-arg="audio">${L('parent.no_rec')}</button>` : ''}</div></details>
            <div class="actions"><label class="tickbox"><input type="checkbox" data-v="surprise" ${a.surprise ? raw('checked') : ''}> ${L('parent.surprise')}</label><span class="spacer"></span><button class="round small" data-do="actUp" ${n ? '' : raw('disabled')} aria-label="${L('parent.up')}">${ico('up')}</button><button class="round small" data-do="deleteAct" aria-label="${L('parent.del_act')}">${ico('trash')}</button></div></fieldset>`)}
          <div class="actions"><button class="btn full" data-do="addAct">${ico('plus')} ${L('parent.activity')}</button><span class="spacer"></span><button class="btn light" data-do="dayUp" ${j ? '' : raw('disabled')}>${L('parent.day_up')}</button><button class="btn light" data-do="dayDown" ${j < t.days.length - 1 ? '' : raw('disabled')}>${L('parent.day_down')}</button><button class="btn red" data-do="deleteDay" ${t.days.length > 1 ? '' : raw('disabled')}>${L('parent.del_day')}</button></div></div>` : ''}</li>`)}</ol><button class="btn" data-do="addDay">${ico('plus')} ${L('parent.add_day')}</button>`),
    on: {
      redraw, day(b, x) { read(); open = open === x ? null : x; render(true); document.querySelector('.dayList .on')?.scrollIntoView({ block: 'nearest' }); },
      save: () => { read(); attempt(async () => { try { draft = (await api('PUT', 'trip', t)).trip; } catch (e) { if (e.status !== 409) throw e; if (!confirm(`${e.message} ${L('parent.load_newest')}`)) return; draft = null; } await refresh(); message = L('saved'); render(true); scrollTo(0, 0); }); },
      deleteTrip: () => confirm(L('parent.confirm_delete', { name: t.title })) && attempt(async () => { await api('DELETE', 'trip/' + t.id); await refresh(); message = L('parent.trip_deleted'); go('#/parent/trips'); }),
      place(b) { const a = act(b), p = app.places[b.value]; read(); a.placeId = b.value; if (p) { a.type = p.type; if (!a.title || a.title === L('parent.new_act')) a.title = p.name; if (!d.city) { d.city = p.name; d.lat = p.lat; d.lon = p.lon; } } render(true); },
      addAct() { read(); d.acts.push({ id: uid(), type: 'free', title: L('parent.new_act'), part: d.acts.at(-1)?.part || 'morning' }); render(true); }, deleteAct(b) { const a = act(b); read(); d.acts = d.acts.filter(x => x !== a); render(true); },
      actUp(b) { const a = act(b), n = d.acts.indexOf(a); read(); d.acts.splice(n, 1); d.acts.splice(n - 1, 0, a); render(true); }, clear(b, v) { const a = act(b); read(); a[v] = ''; render(true); },
      addDay() { read(); const l = t.days.at(-1), n = { id: uid(), title: L('day_n', { n: t.days.length + 1 }), city: l.city, lat: l.lat, lon: l.lon, acts: [] }; t.days.push(n); open = n.id; render(true); }, deleteDay() { if (d.acts.length && !confirm(L('parent.confirm_day'))) return; read(); t.days = t.days.filter(x => x !== d); open = null; render(true); },
      dayUp() { read(); t.days.splice(i, 1); t.days.splice(i - 1, 0, d); render(true); }, dayDown() { read(); t.days.splice(i, 1); t.days.splice(i + 1, 0, d); render(true); },
      find: () => attempt(async () => { read(); if (!d.city) return say(L('parent.place_first'), true); const r = (await api('GET', `geocode?lang=${lang()}&q=` + encodeURIComponent(d.city))).results; document.querySelector('.hits').innerHTML = String(r.length ? html`${r.map(x => html`<button class="btn light" data-do="here" data-arg="${JSON.stringify([x.name, x.lat, x.lon])}">${x.name}, ${x.region} ${x.country}</button>`)}` : html`<p>${L('parent.nothing_found')}</p>`); }),
      here(b, x) { read(); [d.city, d.lat, d.lon] = JSON.parse(x); render(true); },
      async photo(b) { const a = act(b), f = b.files[0]; if (!f) return; read(); try { const im = await createImageBitmap(f), s = Math.min(1, 1400 / Math.max(im.width, im.height)), c = Object.assign(document.createElement('canvas'), { width: im.width * s, height: im.height * s }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); c.toBlob(x => sendFile(x, n => { a.photo = n; }), 'image/jpeg', .84); } catch { say(L('parent.bad_photo'), true); } },
      async record(b) {
        const a = act(b); read(); if (recording) { recording.rec.stop(); return; }
        try { const st = await navigator.mediaDevices.getUserMedia({ audio: true }), rec = new MediaRecorder(st), chunks = []; recording = { id: a.id, rec }; rec.ondataavailable = e => chunks.push(e.data); rec.onstop = () => { st.getTracks().forEach(x => x.stop()); recording = null; sendFile(new Blob(chunks, { type: rec.mimeType.split(';')[0] }), n => { a.audio = n; }); }; rec.start(); setTimeout(() => rec.state === 'recording' && rec.stop(), 60000); render(true); } catch { recording = null; say(L('parent.no_mic'), true); }
      },
    },
    cleanup() { if (!location.hash.startsWith('#/parent/trip/')) read(); },
  };
}

// --- Claude, looking ahead and more ---
function more() {
  const v = ahead.get(), waiting = pending(), t = app.state.trips[0];
  return {
    html: frame('more', html`<h1>${L('parent.more')}</h1><form class="form" data-submit="familyLang"><h2>${L('parent.language')}</h2><label>${L('parent.family_language')}<select name="lang">${languageOptions(lang())}</select></label><p>${L('parent.language_about')}</p><button class="btn">${L('save')}</button></form><section class="form"><h2>${L('parent.connect')}</h2><p>${L('claude.about')}</p>
        ${secretKey ? html`<p><b>${L('claude.your_key')}</b> ${L('claude.once')}</p><code class="keyText">${secretKey}</code><div class="actions"><button class="btn full" data-do="copyKey">${L('claude.copy')}</button></div><ol class="steps"><li>${L('claude.step_1')}</li><li>${L('claude.step_2')} <code>https://…/mcp</code></li><li>${L('claude.step_3')} <code>Authorization: Bearer</code></li></ol>` : html`<p>${app.state.mcpSet ? L('claude.active') : L('claude.no_key')}</p>`}
        <div class="actions"><button class="btn ${secretKey ? 'light' : 'full'}" data-do="secretKey">${app.state.mcpSet ? L('claude.new_key') : L('claude.make_key')}</button>${app.state.mcpSet ? html`<button class="btn red" data-do="dropKey">${L('claude.stop')}</button>` : ''}</div></section>
      <form class="form" data-submit="ahead"><h2>${L('ahead.title')}</h2><p>${L('ahead.about')}</p><div class="row"><label>${L('ahead.pretend')}<input type="date" name="d" value="${v || (t ? t.start : today())}"></label></div><div class="actions"><button class="btn full">${L('ahead.view')}</button>${v ? html`<button class="btn" type="button" data-do="real">${L('ahead.back')}</button>` : ''}</div></form>
      <section class="form"><h2>${L('offline.title')}</h2><p>${L('offline.about')} ${waiting ? L('offline.waiting', { n: waiting }) : ''}</p><a class="btn" href="${location.pathname}" target="_blank" rel="noopener">${L('offline.open')}</a></section>
      <form class="form" data-submit="pin"><h2>${L('pin.change')}</h2><label>${L('pin.new')}<input name="pin" inputmode="numeric" type="password" pattern="[0-9]{4,8}" required autocomplete="new-password"></label><button class="btn">${L('pin.change')}</button></form><button class="btn light" data-do="off">${L('parent.log_out')}</button>`),
    on: {
      secretKey: () => (!app.state.mcpSet || confirm(L('claude.confirm_new'))) && attempt(async () => { secretKey = (await api('POST', 'mcp-key', {})).key; await refresh(); render(true); }), copyKey: async () => { try { await navigator.clipboard.writeText(secretKey); say(L('claude.copied')); } catch { say(L('claude.copy_self'), true); } },
      dropKey: () => confirm(L('claude.confirm_stop')) && attempt(async () => { await api('DELETE', 'mcp-key'); secretKey = ''; await refresh(); message = L('claude.stopped'); render(true); }),
      familyLang: (_, d) => attempt(async () => { adopt(await api('PUT', 'language', { lang: d.get('lang') })); setLang(app.state.lang); message = L('saved'); render(); }),
      ahead(_, d) { ahead.set(d.get('d')); go('#/'); }, real() { ahead.set(null); render(true); }, pin: (_, d) => attempt(async () => { parent.token = (await api('POST', 'pin', { pin: d.get('pin') })).token; message = L('pin.changed'); render(true); }), off() { parent.token = ''; secretKey = ''; go('#/'); },
    },
  };
}


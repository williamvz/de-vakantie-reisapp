import { L } from './i18n.js';
import { html, raw, iso, today, daysBetween, formatDate, sunAltitude, PART_HOUR, shuffler } from './util.js';
import { app, info, activeTrip, todayOf, dateOf, endOf, locked, recall, remember, imageOf, levelOf, weatherOn, weatherWord, trip } from './store.js';
import { landscape, drawing, ANIMALS } from './art.js';
import { sound, say, tapOn, mute, stop } from './sound.js';
import { go, render } from './main.js';

const T = (n, c) => raw(drawing(n, c));
export const MOODS = ['super', 'nice', 'tired', 'angry', 'exciting'];
export function moodFace(n) {
  const kl = { super: '#f8c457', nice: '#8fc98a', tired: '#9bb8d9', angry: '#e8735f', exciting: '#c79ad6' }[n];
  const o = { super: 'M34 44q8-12 16 0M70 44q8-12 16 0', nice: '', tired: 'M34 48h16M70 48h16', angry: 'M32 38l18 8M88 38l-18 8', exciting: '' }[n];
  const m = { super: 'M32 66Q60 104 88 66Z', nice: 'M38 72q22 20 44 0', tired: 'M48 80q12-8 24 0', angry: 'M40 84q20-18 40 0', exciting: '' }[n];
  return raw(`<svg viewBox="0 0 120 120" class="moodFace" aria-hidden="true"><circle cx="60" cy="60" r="54" fill="${kl}"/><path d="${o}" fill="none" stroke="#14202b" stroke-width="6" stroke-linecap="round"/>${['nice', 'exciting', 'angry'].includes(n) ? `<circle cx="42" cy="50" r="${n === 'exciting' ? 10 : 6}" fill="#14202b"/><circle cx="78" cy="50" r="${n === 'exciting' ? 10 : 6}" fill="#14202b"/>` : ''}${n === 'exciting' ? '<circle cx="60" cy="82" r="10" fill="#14202b"/>' : `<path d="${m}" fill="${n === 'super' ? '#14202b' : 'none'}" stroke="#14202b" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`}</svg>`);
}
const ICO = { back: 'M15 5l-7 7 7 7', forward: 'M9 5l7 7-7 7', house: 'M4 11l8-7 8 7v9H4zM10 20v-6h4v6', hear: 'M4 9v6h4l5 4V5L8 9zM16 9q3 3 0 6M18.500 6.500q5 5.500 0 11', mute: 'M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6', yes: 'M5 13l5 5L20 7', lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3', swap: 'M4 8h14l-4-4M20 16H6l4 4', plus: 'M12 5v14M5 12h14', trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', up: 'M6 15l6-6 6 6', down: 'M6 9l6 6 6-6', mic: 'M12 3a3 3 0 0 0-3 3v5a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5 11a7 7 0 0 0 14 0M12 18v3', print: 'M7 8V3h10v5M7 17H4V8h16v9h-3M7 14h10v7H7z', book: 'M12 6Q8 3 3 4v14q5-1 9 2 4-3 9-2V4q-5-1-9 2zM12 6v14', brush: 'M20 4L10 14M10 14q-5 0-6 6 6 0 8-4z', stop: 'M7 7h10v10H7z' };
export const ico = n => raw(`<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[n]}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`);

export function confetti(n = 60) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const d = document.createElement('div'); d.className = 'confetti';
  d.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${['#d1402f', '#f8c457', '#2a8aa0', '#5fa66b', '#fff'][i % 5]};animation-delay:${Math.random() * .5}s;--r:${Math.random() * 900 - 450}deg;--x:${Math.random() * 200 - 100}px"></i>`).join('');
  document.body.append(d); setTimeout(() => d.remove(), 3200);
}
export const altitudeAt = (t, day, part) => { const d = new Date(dateOf(t, day) + 'T00:00:00Z').getTime() + (PART_HOUR[part] - day.lon / 15) * 36e5; return sunAltitude(day.lat, day.lon, d); };
export const altitudeNow = day => sunAltitude(day.lat, day.lon, Date.now() + daysBetween(iso(new Date()), today()) * 864e5);
export function scenery(t, day, act, extra = {}) {
  const s = act?.type || day.acts[0]?.type || 'free', d = act ? info(act).animal : null;
  return raw(landscape(s, { rise: 170, alt: altitudeAt(t, day, act?.part || 'morning'), seed: day.id, weather: weatherOn(t, day), animal: d, ...extra }));
}
const taps = { mount(el) { el.querySelectorAll('.landscape').forEach(s => s.addEventListener('click', e => { const g = e.target.closest('[data-tap]'); if (!g) return; tapOn(g.dataset.tap); g.classList.remove('hop'); void g.getBoundingClientRect(); g.classList.add('hop'); })); } };
export const soundButton = () => html`<button class="round small" data-do="mute" aria-label="${L('sound_toggle')}">${ico(mute.on ? 'mute' : 'hear')}</button>`;
export const bar = (m, back, extra = '') => html`<nav class="bar">${back ? html`<button class="round" data-do="go" data-arg="${back}" aria-label="${L('back')}">${ico('back')}</button>` : html`<button class="round ik" data-do="go" data-arg="#/" style="--k:${m.color}" aria-label="${L('switch_person')}">${T(m.buddy)}</button>`}<span class="spacer"></span>${extra}${soundButton()}</nav>`;
export const toggleSound = () => { mute.swap(); sound('plop'); render(true); };
const greet = name => { const u = new Date().getHours(); return L(u < 12 ? 'greet.morning' : u < 18 ? 'greet.day' : 'greet.evening', { name }); };

export function whoAreYou() {
  const t = activeTrip(), day = t && (todayOf(t) || t.days[0]);
  return {
    theme: 'who', html: html`<div class="full">${raw(landscape(day ? 'boat' : 'free', { alt: day ? altitudeNow(day) : 20, seed: 'who' }))}
    <main class="who-in"><h1>${L('who')}</h1><div class="faces">${app.state.family.map(m => html`<button class="face" data-do="pick" data-arg="${m.id}" style="--k:${m.color}"><span class="medal">${T(m.buddy)}</span><b>${m.name}</b></button>`)}</div></main>
    <a class="parent-link" href="#/parent">${ico('lock')} ${L('parent.title')}</a></div>`,
    on: { pick(b, id) { const m = app.state.family.find(x => x.id === id); sound(ANIMALS[m.buddy]?.sound); go('#/k/' + id); setTimeout(() => levelOf(m) !== 'adventurer' && say(greet(m.name)), 350); } }, mount: taps.mount,
  };
}
export const noTrip = m => ({ theme: 'young', html: html`<div class="full">${raw(landscape('camping', { seed: 'blank' }))}${bar(m)}<main class="below"><div class="card"><h1>${L('no_trip')}</h1><p>${L('no_trip_ask')}</p><a class="btn" href="#/parent/trips">${L('parent.title')}</a></div></main></div>`, on: { mute: toggleSound } });

export function trips(m, lv) {
  const v = today();
  return {
    theme: lv === 'adventurer' ? 'old' : 'young', html: html`${bar(m, '#/k/' + m.id)}<main class="sheet"><h1>${L('our_trips')}</h1><div class="shelves">${[...app.state.trips].sort((a, b) => b.start.localeCompare(a.start)).map(t => html`<button class="tripCard" data-do="go" data-arg="#/k/${m.id}/trip/${t.id}">${scenery(t, t.days[t.days.length / 2 | 0])}<span><b>${t.title}</b><small>${t.start > v ? L('nights_left', { n: daysBetween(v, t.start) }) : endOf(t) < v ? L('trip_past') : L('trip_now')} · ${L('n_days', { n: t.days.length })}</small></span></button>`)}</div></main>`,
    on: { mute: toggleSound },
  };
}

// --- The trail: for spotters and explorers ---
const dayIcon = d => { const a = d.acts.find(x => !x.surprise && x.placeId) || d.acts.find(x => !x.surprise && x.type !== 'driving') || d.acts.find(x => !x.surprise); return a ? info(a).icon : 'star'; };
export const dayDone = (pid, t, d) => d.acts.length > 0 && d.acts.every(a => recall(pid, `done:${t.id}:${a.id}`));
export function trail(m, t, lv) {
  const v = today(), n = daysBetween(v, t.start), now = todayOf(t), look = lv === 'spotter', show = now || t.days[0], B = '#/k/' + m.id;
  const sentence = n > 0 ? L('countdown', { n }) : now ? L('today_is', { title: now.title }) : L('trip_was_great');
  const wide = 150, X = i => 50 + Math.sin(i * 1.05) * 27, H = t.days.length * wide + 60;
  let road = ''; t.days.forEach((_, i) => { const y = i * wide + 90, x = X(i); road += i ? `C${X(i - 1)} ${y - 75} ${x} ${y - 75} ${x} ${y}` : `M50 0Q${x} 40 ${x} ${y}`; });
  return {
    theme: 'young', html: html`<section class="hero">${scenery(t, show, now?.acts[0], { alt: altitudeNow(show), rise: innerWidth > 700 ? 70 : 170 })}${bar(m, null, app.state.trips.length > 1 ? html`<button class="round small" data-do="go" data-arg="${B}/trips" aria-label="${L('other_trips')}">${ico('swap')}</button>` : '')}
      <div class="greeting"><button class="bubble" data-do="sentence"><span class="hearIcon">${ico('hear')}</span><b>${sentence}</b></button><button class="pal" data-do="pal" aria-label="${L('words.' + m.buddy)}">${T(m.buddy)}</button></div></section>
    ${n > 0 ? html`<section class="sleeps" aria-label="${L('nights_left', { n })}">${Array.from({ length: Math.min(n, 30) }, (_, i) => html`<button data-do="moon" data-arg="${i + 1}" aria-label="${i + 1}">${T('moon')}</button>`)}${n > 30 ? html`<b class="more">${L('and_more', { n: n - 30 })}</b>` : ''}</section>` : ''}
    <section class="buttons"><button class="big k1" data-do="${now ? 'go' : 'begin'}" data-arg="${now ? `${B}/day/${t.id}/${now.id}` : ''}">${T(now ? dayIcon(now) : 'car')}<b>${now ? L('today') : L('the_trip')}</b></button>
      <button class="big k2" data-do="go" data-arg="${B}/play">${T('blocks')}<b>${L('games.title')}</b></button><button class="big k3" data-do="go" data-arg="${B}/book/${t.id}">${T('star')}<b>${L('my_book')}</b></button></section>
    <main class="trail" style="height:${H}px"><h2 class="${look ? 'sr' : ''}">${t.title}</h2><svg class="roadLine" viewBox="0 0 100 ${H}" preserveAspectRatio="none" aria-hidden="true"><path d="${road}" class="w1"/><path d="${road}" class="w2"/></svg>
      ${t.days.map((d, i) => { const dt = dateOf(t, d), is = dt === v; return html`<button class="stopover ${is ? 'now' : ''} ${dt < v ? 'past' : ''}" style="left:${X(i)}%;top:${i * wide + 90}px" data-do="day" data-arg="${d.id}"><span class="disc">${T(dayIcon(d))}${dayDone(m.id, t, d) ? html`<i class="done">${ico('yes')}</i>` : ''}</span>${is ? html`<span class="here">${T(m.buddy)}</span>` : ''}<b>${look ? i + 1 : `${i + 1}. ${d.title}`}</b>${look ? '' : html`<small>${formatDate(dt, { weekday: 'short', day: 'numeric', month: 'short' })}</small>`}</button>`; })}</main>`,
    on: {
      mute: toggleSound, sentence: () => say(sentence), pal() { sound(ANIMALS[m.buddy]?.sound); setTimeout(() => say(sentence), 500); }, moon(b, i) { sound('plop'); b.classList.toggle('off'); say(i); },
      begin() { sound('plop'); document.querySelector('.trail').scrollIntoView({ behavior: 'smooth' }); }, day(b, id) { sound('plop'); go(`${B}/day/${t.id}/${id}`); },
    },
    mount(el) { taps.mount(el); },
  };
}

const toggleSticker = (pid, t, d, a) => { const k = `done:${t.id}:${a.id}`; if (!recall(pid, k)) { remember(pid, k, 1); sound('party'); confetti(); return true; } remember(pid, k, 0); sound('tick'); return false; };
const gift = (n, read) => html`<div class="gift" data-do="shake"><div class="box">${T('gift')}</div>${read ? html`<b>${L('surprise.title')}</b><p>${L('nights_sleep', { n })}</p>` : ''}</div>`;

export function daySpotter(m, t, day, i) {
  const B = `#/k/${m.id}`, here = `${B}/day/${t.id}/${day.id}`, N = day.acts.length; i = Math.max(0, Math.min(i, N));
  const a = day.acts[i], closed = a && locked(t, day, a), f = a && !closed && info(a), w = weatherOn(t, day), key = `mood:${t.id}:${day.id}`;
  const n = daysBetween(today(), dateOf(t, day));
  const sentence = !a ? L('how_was_today') : closed ? L('surprise.closed') : f.spotter + (i === 0 && w ? ' ' + L('weather_say.' + weatherWord(w.code)) : '');
  const recording = a && !closed ? a.audio : '', extra = f && f.missions?.spotter, chosenMood = recall(m.id, key);
  const pr = imageOf(a?.photo && !closed ? { media: a.photo } : null);
  const playLine = () => say(sentence, recording);
  return {
    theme: 'young look', html: html`<div class="full">${scenery(t, day, closed ? { ...a, type: 'free', placeId: '', content: null } : a || day.acts.at(-1), a ? {} : { alt: 3 })}${bar(m, B)}
      <ol class="dots">${[...day.acts, null].map((x, j) => html`<li class="${j === i ? 'now' : ''} ${x && recall(m.id, `done:${t.id}:${x.id}`) ? 'done' : ''}"><button data-do="focusDay" data-arg="${j}" aria-label="${x ? (locked(t, day, x) ? L('surprise.word') : x.title) : L('how_was_today')}">${T(x ? (locked(t, day, x) ? 'gift' : info(x).icon) : 'star')}</button></li>`)}</ol>
      ${pr ? html`<img class="polaroid" src="${pr}" alt="${L('photo_of', { title: a.title })}">` : ''}
      ${closed ? gift(n) : ''}
      ${!a ? html`<div class="moods">${MOODS.slice(0, 4).map(s => html`<button class="${chosenMood === s ? 'on' : ''}" data-do="mood" data-arg="${s}" aria-label="${L('moods.' + s)}">${moodFace(s)}</button>`)}</div>` : ''}
      <div class="footer">${i ? html`<button class="round g" data-do="focusDay" data-arg="${i - 1}" aria-label="${L('previous')}">${ico('back')}</button>` : html`<span class="gap"></span>`}
        <div class="speech"><button class="bubble" data-do="hear"><span class="hearIcon">${ico('hear')}</span><b>${sentence}</b></button><div class="todo">${extra ? html`<button class="apply" data-do="mission">${T(f.animal)}<span>${extra}</span></button>` : ''}${f ? html`<button class="stick ${recall(m.id, `done:${t.id}:${a.id}`) ? 'on' : ''}" data-do="finish" aria-label="${L('sticker.do')}">${T('star')}</button>` : ''}${!a ? html`<button class="apply" data-do="go" data-arg="${B}/play/draw/${t.id}.${day.id}">${T('ice_cream')}<span>${L('draw.something')}</span></button>` : ''}</div></div>
        ${i < N ? html`<button class="round g" data-do="focusDay" data-arg="${i + 1}" aria-label="${L('next')}">${ico('forward')}</button>` : html`<button class="round g" data-do="go" data-arg="${B}" aria-label="${L('to_path')}">${ico('house')}</button>`}</div></div>`,
    on: {
      mute: toggleSound, hear: playLine, focusDay(b, j) { sound('plop'); go(`${here}/${j}`); }, mission() { sound('yip'); say(extra); }, shake(b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); sound('yip'); say(L('nights_sleep', { n })); },
      finish(b) { const yes = toggleSticker(m.id, t, day, a); b.classList.toggle('on', yes); if (yes) say(L('sticker.say')); }, mood(b, s) { remember(m.id, key, s); sound('good'); document.querySelectorAll('.moods button').forEach(x => x.classList.toggle('on', x === b)); say(L('mood_say.' + s)); },
    },
    mount(el) { taps.mount(el); const s = setTimeout(playLine, 700); let x0; const v = el.querySelector('.full'); v.addEventListener('pointerdown', e => { x0 = e.clientX; }); v.addEventListener('pointerup', e => { const d = e.clientX - x0; if (Math.abs(d) > 90) { const j = i + (d < 0 ? 1 : -1); if (j >= 0 && j <= N) go(`${here}/${j}`); } }); this.cleanup = () => clearTimeout(s); },
  };
}

/** Question with shuffled answers, so the right one is not always in the same place. */
export function question(m, t, a, j, q) {
  if (!q) return '';
  const key = `quiz:${t.id}:${a.id}:${j}`, was = recall(m.id, key), full = shuffler(a.id + m.id + j)(q[1].map((_, i) => i));
  return html`<div class="question" data-question="${key}"><p><b>${q[0]}</b></p><div class="answers">${full.map(i => html`<button data-do="answer" data-arg="${i}" data-good="${i === q[2] ? 1 : ''}" class="${was ? i === q[2] ? 'good' : was.i === i ? 'wrong' : '' : ''}" ${was ? raw('disabled') : ''}>${q[1][i]}</button>`)}</div><p class="result" role="status">${was ? was.ok ? L('quiz.right') : L('quiz.was', { answer: q[1][q[2]] }) : ''}</p></div>`;
}
export const answerTo = m => (b, i) => {
  const v = b.closest('.question'), ok = !!b.dataset.good; remember(m.id, v.dataset.question, { ok, i: +i });
  v.querySelectorAll('button').forEach(x => { x.disabled = true; if (x.dataset.good) x.classList.add('good'); }); if (!ok) b.classList.add('wrong');
  v.querySelector('.result').textContent = ok ? L('quiz.right') : L('quiz.almost', { answer: v.querySelector('[data-good="1"]').textContent });
  sound(ok ? 'good' : 'aww'); if (ok) confetti(30);
};

export function dayExplorer(m, t, day) {
  const B = `#/k/${m.id}`, i = t.days.indexOf(day), dt = dateOf(t, day), w = weatherOn(t, day), key = `mood:${t.id}:${day.id}`;
  const n = daysBetween(today(), dt), findAct = id => day.acts.find(a => a.id === id);
  const text = a => { const f = info(a); return f.explorer + (a.note ? ' ' + a.note : ''); };
  const preferred = f => m.interests.find(x => f.facts?.[x]) || Object.keys(f.facts || {})[0];
  return {
    theme: 'young explorerTheme', html: html`<section class="hero low">${scenery(t, day, day.acts.find(a => !locked(t, day, a)), { rise: innerWidth > 700 ? 10 : 150 })}${bar(m, B)}<div class="title"><small>${L('day_n', { n: i + 1 })} · ${formatDate(dt)}</small><h1>${day.title}</h1>${w ? html`<span class="weather">${Math.round(w.max)}° · ${L('weather.' + weatherWord(w.code))}</span>` : ''}</div></section>
    <main class="chapters">${day.acts.map(a => { if (locked(t, day, a)) return html`<article class="chapter">${gift(n, true)}</article>`; const f = info(a), vk = preferred(f), done = recall(m.id, `done:${t.id}:${a.id}`), ms = recall(m.id, `mission:${t.id}:${a.id}`);
      return html`<article class="chapter"><header><span class="pl">${T(f.icon)}</span><div><small>${a.time || L('parts.' + a.part)}</small><h2>${a.title}</h2></div><button class="round small" data-do="read" data-arg="${a.id}" aria-label="${L('read_aloud')}">${ico('hear')}</button></header>
        ${a.photo ? html`<img class="photo" src="media/${a.photo}" alt="${L('photo_of', { title: a.title })}">` : ''}<p class="text">${f.explorer}</p>${a.note ? html`<p class="text">${a.note}</p>` : ''}
        ${vk ? html`<p class="fact">${T(f.animal)}<span><b>${L('did_you_know')}</b> ${f.facts[vk]}</span></p>` : ''}
        ${f.word ? html`<button class="word" data-do="word" data-arg="${f.word[1]}"><b>${f.word[0]}</b> ${L('means')} <b>${f.word[1]}</b></button>` : ''}
        ${f.missions?.explorer ? html`<button class="mission ${ms ? 'on' : ''}" data-do="mission" data-arg="${a.id}"><i>${ico('yes')}</i><span><b>${L('mission')}</b> ${f.missions.explorer}</span></button>` : ''}
        ${question(m, t, a, 'o', f.quiz_explorer)}<button class="btn sticker ${done ? 'on' : ''}" data-do="finish" data-arg="${a.id}">${T('star')} <span>${done ? L('sticker.done') : L('sticker.do')}</span></button></article>`; })}
      <article class="chapter"><h2>${L('how_was_today')}</h2><div class="moods">${MOODS.map(s => html`<button class="${recall(m.id, key) === s ? 'on' : ''}" data-do="mood" data-arg="${s}">${moodFace(s)}<small>${L('moods.' + s)}</small></button>`)}</div>
        <button class="btn" data-do="go" data-arg="${B}/play/draw/${t.id}.${day.id}">${L('draw.this_day')}</button></article>
      <nav class="pager">${i ? html`<button class="btn light" data-do="go" data-arg="${B}/day/${t.id}/${t.days[i - 1].id}">${ico('back')} ${L('day_n', { n: i })}</button>` : html`<span></span>`}${t.days[i + 1] ? html`<button class="btn light" data-do="go" data-arg="${B}/day/${t.id}/${t.days[i + 1].id}">${L('day_n', { n: i + 2 })} ${ico('forward')}</button>` : ''}</nav></main>`,
    on: {
      mute: toggleSound, read: (b, id) => say(text(findAct(id)), findAct(id).audio), word: (b, w) => say(w), answer: answerTo(m), shake(b) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); sound('yip'); },
      finish(b, id) { const yes = toggleSticker(m.id, t, day, findAct(id)); b.classList.toggle('on', yes); b.querySelector('span').textContent = yes ? L('sticker.done') : L('sticker.do'); },
      mission(b, id) { const k = `mission:${t.id}:${id}`, yes = !recall(m.id, k); remember(m.id, k, yes ? 1 : 0); b.classList.toggle('on', yes); sound(yes ? 'good' : 'tick'); },
      mood(b, s) { remember(m.id, key, s); sound('good'); document.querySelectorAll('.moods button').forEach(x => x.classList.toggle('on', x === b)); },
    }, mount: taps.mount,
  };
}

// --- My book: stickers, drawings and memories ---
export function book(m, lv, tid) {
  const t = trip(tid) || activeTrip(); if (!t) return noTrip(m);
  const v = today(), allActs = t.days.flatMap(d => d.acts.map(a => [d, a]));
  return {
    theme: (lv === 'adventurer' ? 'old' : 'young') + ' booklet', html: html`${bar(m, '#/k/' + m.id, html`<button class="round small" data-do="print" aria-label="${L('print')}">${ico('print')}</button>`)}<main class="sheet"><h1>${L('book_of', { name: m.name })}</h1>
      <section class="stickers">${allActs.map(([d, a]) => { const done = recall(m.id, `done:${t.id}:${a.id}`), s = locked(t, d, a); return html`<button class="${done ? 'earned' : ''}" data-do="stk" data-arg="${s ? 'gift' : info(a).icon}" aria-label="${s ? L('surprise.word') : a.title}${done ? ', ' + L('earned') : ''}">${T(s ? 'gift' : info(a).icon)}</button>`; })}</section>
      ${t.days.map((d, i) => { const k = `${t.id}:${d.id}`, st = recall(m.id, 'mood:' + k), tk = imageOf(recall(m.id, 'draw:' + k)), lg = recall(m.id, 'log:' + k); if (dateOf(t, d) > v && !st && !tk && !lg) return ''; return html`<article class="page"><header><small>${L('day_n', { n: i + 1 })} · ${formatDate(dateOf(t, d))}</small><h2>${d.title}</h2>${st ? moodFace(st) : ''}</header>${tk ? html`<img src="${tk}" alt="${L('draw.of_day', { n: i + 1 })}">` : ''}${lg ? html`<p>${lg}</p>` : ''}<button class="btn light" data-do="go" data-arg="#/k/${m.id}/play/draw/${t.id}.${d.id}">${ico('brush')} ${tk ? L('draw.redo') : L('draw.this_day')}</button></article>`; })}</main>`,
    on: { mute: toggleSound, print: () => print(), stk(b, n) { tapOn(n); } }, cleanup: stop,
  };
}


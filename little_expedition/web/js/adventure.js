import { L, entry, locale } from './i18n.js';
import { html, raw, today, daysBetween, formatDate, sunTimes, kilometres } from './util.js';
import { app, info, todayOf, dateOf, locked, recall, remember, points, RANKS, weatherOn, weatherWord } from './store.js';
import { landscape, drawing } from './art.js';
import { sound } from './sound.js';
import { makeChart } from './map.js';
import { ico, soundButton, toggleSound, question, answerTo, confetti, moodFace, MOODS } from './child.js';
import { go } from './main.js';

const T = (n, c) => raw(drawing(n, c));
const RUNES = { a: 'ᚨ', b: 'ᛒ', c: 'ᚲ', d: 'ᛞ', e: 'ᛖ', f: 'ᚠ', g: 'ᚷ', h: 'ᚺ', i: 'ᛁ', j: 'ᛃ', k: 'ᚲ', l: 'ᛚ', m: 'ᛗ', n: 'ᚾ', o: 'ᛟ', p: 'ᛈ', q: 'ᚲ', r: 'ᚱ', s: 'ᛊ', t: 'ᛏ', u: 'ᚢ', v: 'ᚹ', w: 'ᚹ', x: 'ᚲᛊ', y: 'ᛁ', z: 'ᛉ' };
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ø/g, 'o').replace(/æ/g, 'ae');
export const runes = s => [...plain(s)].map(c => RUNES[c] || (c === ' ' ? ' ᛫ ' : '')).join('');
const year = y => y < 0 ? L('bce', { year: (-y).toLocaleString(locale()) }) : String(y);

export function adventure(m, t, dayId, tab) {
  const B = '#/k/' + m.id, v = today(), now = todayOf(t), day = t.days.find(d => d.id === dayId) || null, i = day ? t.days.indexOf(day) : -1, until = daysBetween(v, t.start);
  const xp = points(m.id), r = RANKS.findLastIndex(x => xp >= x), nextRank = RANKS[r + 1];
  const visible = day ? day.acts.filter(a => !locked(t, day, a)) : [], time = visible.flatMap(a => (info(a).timeline || []).map(x => ({ j: x[0], head: x[1], text: x[2], type: a.type, place: info(a).place?.name || a.title }))).sort((a, b) => a.j - b.j);
  const quiz = visible.filter(a => info(a).quiz_adventurer?.length), word = visible.map(a => info(a).word?.[1]).find(Boolean) || day?.city || '';
  // The order of the tabs follows what this child likes.
  const tabs = day ? [['plan', L('tabs.plan')], ...(time.length ? [['time', L('tabs.time')]] : []), ...(quiz.length ? [['quiz', L('tabs.quiz')]] : []), ['runes', L('tabs.secret')], ['log', L('tabs.log')]] : [];
  if (m.interests.includes('history') === false && time.length && quiz.length) { const x = tabs.splice(1, 1); tabs.splice(2, 0, x[0]); }
  const T0 = tabs.some(x => x[0] === tab) ? tab : 'plan', H = `${B}/day/${t.id}/${day?.id}`;
  const head = html`<header class="hud"><button class="round ik" data-do="go" data-arg="#/" style="--k:${m.color}" aria-label="${L('switch_person')}">${T(m.buddy)}</button><div class="rank"><b>${L('ranks.' + r)}</b><span class="meter"><i style="width:${nextRank ? (xp - RANKS[r]) / (nextRank - RANKS[r]) * 100 : 100}%"></i></span><small>${L('points', { n: xp })}${nextRank ? ' · ' + L('points_to_go', { n: nextRank - xp, rank: L('ranks.' + (r + 1)) }) : ''}</small></div><span class="spacer"></span>
    ${app.state.trips.length > 1 ? html`<button class="round small" data-do="go" data-arg="${B}/trips" aria-label="${L('other_trips')}">${ico('swap')}</button>` : ''}<button class="round small" data-do="go" data-arg="${B}/play" aria-label="${L('games.title')}">${T('blocks')}</button><button class="round small" data-do="go" data-arg="${B}/book/${t.id}" aria-label="${L('my_book')}">${ico('book')}</button>${soundButton()}</header>`;
  const km = t.days.slice(1).reduce((s, d, j) => s + kilometres(t.days[j], d), 0);
  const start = html`<div class="briefing"><h1>${t.title}</h1><p class="countdown">${until > 0 ? html`<b>${until}</b> ${L('days_to_go', { n: until })}` : now ? html`<b>${L('day_n', { n: t.days.indexOf(now) + 1 })}</b> ${L('of_n', { n: t.days.length })}` : L('expedition_done')}</p>
    <dl class="figures"><div><dt>${L('stats.days')}</dt><dd>${t.days.length}</dd></div><div><dt>${L('stats.distance')}</dt><dd>${km.toLocaleString(locale())} km</dd></div><div><dt>${L('stats.stops')}</dt><dd>${new Set(t.days.map(d => d.city)).size}</dd></div></dl>
    <button class="btn full" data-do="open" data-arg="${(now || t.days[0]).id}">${now ? L('open_today', { title: now.title }) : L('view_day_1')}</button></div>`;
  const z = day && sunTimes(day.lat, day.lon, dateOf(t, day)), w = day && weatherOn(t, day), k = day && `${t.id}:${day.id}`;
  const vk = f => [...m.interests.filter(x => f.facts?.[x]), ...Object.keys(f.facts || {}).filter(x => !m.interests.includes(x))];
  const content = {
    plan: () => html`<div class="readings"><span><small>${L('stats.sun')}</small>${z.always === 'up' ? L('sun_never_sets') : z.always ? L('sun_never_rises') : `${z.up} – ${z.down}`}</span><span><small>${L('stats.weather')}</small>${w ? `${Math.round(w.min)}–${Math.round(w.max)}°, ${L('weather.' + weatherWord(w.code))}` : L('weather.unknown')}</span><span><small>${L('stats.latitude')}</small>${day.lat.toFixed(1)}° ${day.lat < 0 ? L('south') : L('north')}</span></div>
      ${day.acts.map(a => { if (locked(t, day, a)) return html`<article class="point secret"><span class="pl">${T('gift')}</span><div><small>${L('parts.' + a.part)}</small><h3>${L('secret.mission')}</h3><p>${L('secret.opens', { date: formatDate(dateOf(t, day)) })}</p></div></article>`; const f = info(a), done = recall(m.id, `done:${t.id}:${a.id}`), ms = recall(m.id, `mission:${t.id}:${a.id}`), fs = vk(f);
        return html`<article class="point ${done ? 'done' : ''}"><span class="pl">${T(f.icon)}</span><div><small>${a.time || L('parts.' + a.part)}</small><h3>${a.title}</h3>${a.photo ? html`<img class="photo" src="media/${a.photo}" alt="${L('photo_of', { title: a.title })}">` : ''}<p>${f.adventurer}</p>${a.note ? html`<p>${a.note}</p>` : ''}
          ${fs.slice(0, 1).map(x => html`<p class="intel"><b>${entry('interests.' + x) || x}</b> ${f.facts[x]}</p>`)}${fs.length > 1 ? html`<details><summary>${L('know_more')}</summary>${fs.slice(1).map(x => html`<p class="intel"><b>${entry('interests.' + x) || x}</b> ${f.facts[x]}</p>`)}</details>` : ''}
          ${f.missions?.adventurer ? html`<button class="mission ${ms ? 'on' : ''}" data-do="mission" data-arg="${a.id}"><i>${ico('yes')}</i><span><b>${L('mission')}</b> ${f.missions.adventurer}</span></button>` : ''}<button class="finish ${done ? 'on' : ''}" data-do="finish" data-arg="${a.id}">${done ? L('completed') : L('mark_completed')}</button></div></article>`; })}${day.acts.length ? '' : html`<p>${L('nothing_planned')}</p>`}`,
    time: () => html`<div class="time"><div class="pane"></div><div class="timeText" aria-live="polite"></div><input type="range" min="0" max="${time.length - 1}" step="0.01" value="${time.length - 1}" aria-label="${L('turn_time')}"><div class="years">${time.map((x, j) => html`<button data-do="year" data-arg="${j}">${year(x.j)}</button>`)}</div></div>`,
    quiz: () => quiz.map(a => html`<h3>${a.title}</h3>${info(a).quiz_adventurer.map((q, j) => question(m, t, a, 'a' + j, q))}`),
    runes: () => { const ok = recall(m.id, 'secret:' + k); return html`<div class="stone"><span class="rune" aria-label="${L('runes.secret')}">${runes(word)}</span></div><p>${L('runes.how')}</p><form class="crack" data-submit="crack"><input name="w" autocomplete="off" autocapitalize="off" aria-label="${L('runes.answer')}" value="${ok ? word : ''}" placeholder="${L('runes.answer')}"><button class="btn full">${L('runes.crack')}</button></form><p class="result" role="status">${ok ? L('runes.cracked') : ''}</p>
      <div class="secretKey">${Object.entries(RUNES).filter(([c]) => !'cqxvy'.includes(c)).map(([c, x]) => html`<span><b class="rune">${x}</b>${{ k: 'k / c', w: 'w / v', i: 'i / y' }[c] || c}</span>`)}</div>
      <h3>${L('runes.write')}</h3><input class="field" data-rune value="${m.name}" maxlength="24" aria-label="${L('runes.write')}"><p class="rune off">${runes(m.name)}</p><p class="small">${L('runes.about')}</p>`; },
    log: () => html`<div class="moods">${MOODS.map(s => html`<button class="${recall(m.id, 'mood:' + k) === s ? 'on' : ''}" data-do="mood" data-arg="${s}">${moodFace(s)}<small>${L('moods.' + s)}</small></button>`)}</div><form data-submit="log"><label for="logText">${L('log.of_day', { n: i + 1 })}</label><textarea id="logText" name="text" rows="6" maxlength="2500" placeholder="${L('log.ask')}">${recall(m.id, 'log:' + k, '')}</textarea><button class="btn full">${L('log.save')}</button><p class="result" role="status"></p></form><button class="btn light" data-do="go" data-arg="${B}/play/draw/${t.id}.${day.id}">${ico('brush')} ${L('draw.this_day')}</button>`,
  };
  let chart;

  return {
    theme: 'old exp', html: html`<div class="expedition ${day ? 'open' : ''}"><div class="chartArea"></div>${head}
      <section class="panel" data-scroll>${day ? html`<div class="panelHead"><button class="round small" data-do="go" data-arg="${B}/trip/${t.id}" aria-label="${L('map.whole')}">${ico('back')}</button><div><small>${L('day_n', { n: i + 1 })} · ${formatDate(dateOf(t, day))}</small><h1>${day.title}</h1></div></div><nav class="tabs">${tabs.map(([id, n]) => html`<button class="${id === T0 ? 'on' : ''}" ${id === T0 ? raw('aria-current="page"') : ''} data-do="go" data-arg="${H}/${id}">${n}</button>`)}</nav><div class="content">${content[T0]()}</div>` : start}</section>
      <nav class="days" aria-label="${L('stats.days')}">${t.days.map((d, j) => html`<button class="${d === day ? 'on' : ''} ${d === now ? 'now' : ''}" data-do="open" data-arg="${d.id}" aria-label="${L('day_n', { n: j + 1 })}: ${d.title}"><b>${j + 1}</b><small>${formatDate(dateOf(t, d), { weekday: 'short' })}</small></button>`)}</nav></div>`,
    on: {
      mute: toggleSound, open(b, id) { sound('tick'); go(`${B}/day/${t.id}/${id}`); }, answer: answerTo(m),
      finish(b, id) { const key = `done:${t.id}:${id}`, yes = !recall(m.id, key); remember(m.id, key, yes ? 1 : 0); b.classList.toggle('on', yes); b.closest('.point').classList.toggle('done', yes); b.textContent = yes ? L('completed') : L('mark_completed'); sound(yes ? 'good' : 'tick'); if (yes) confetti(30); },
      mission(b, id) { const key = `mission:${t.id}:${id}`, yes = !recall(m.id, key); remember(m.id, key, yes ? 1 : 0); b.classList.toggle('on', yes); sound(yes ? 'good' : 'tick'); },
      mood(b, s) { remember(m.id, 'mood:' + k, s); sound('tick'); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); },
      log(f, d) { const ok = remember(m.id, 'log:' + k, d.get('text').trim()); sound('good'); f.querySelector('.result').textContent = ok ? L('saved') : L('device_full'); },
      crack(f, d) { const n = s => runes(s).replace(/\s/g, ''), ok = n(d.get('w')) === n(word); document.querySelector('.result').textContent = ok ? L('runes.word_is', { word: word }) : L('runes.not_yet'); sound(ok ? 'party' : 'aww'); if (ok) { confetti(); remember(m.id, 'secret:' + k, 1); } },
      year(b, j) { const s = document.querySelector('.time input'); s.value = j; s.dispatchEvent(new Event('input')); },
    },
    mount(el) {
      const wide = innerWidth > 820;
      const p = el.querySelector('.panel').getBoundingClientRect();
      chart = makeChart(el.querySelector('.chartArea'), t, { buddy: m.buddy, day: i < 0 ? undefined : i, pick: j => { sound('tick'); go(`${B}/day/${t.id}/${t.days[j].id}`); }, margin: wide ? { side: p.width, below: 70 } : { side: 0, below: innerHeight - p.top } });
      if (day) chart.focusDay(i, 1100); else chart.all(1);
      el.querySelector('.days .on, .days .now')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      const rn = el.querySelector('[data-rune]'); rn?.addEventListener('input', () => { el.querySelector('.off').textContent = runes(rn.value); });
      const s = el.querySelector('.time input'); if (s) timeMachine(el, s, time, day);
    },
    cleanup() { chart?.cleanup(); },
  };
}

function timeMachine(el, s, time, day) {
  const pane = el.querySelector('.pane'), text = el.querySelector('.timeText'), buttons = [...el.querySelectorAll('.years button')]; let was = -1;
  const apply = () => {
    const x = +s.value, j = Math.round(x), a = time[Math.floor(x)], b = time[Math.min(time.length - 1, Math.ceil(x))], jr = Math.round(a.j + (b.j - a.j) * (x % 1));
    if (j !== was) {
      was = j; const e = time[j], type = e.j < 0 ? 'glacier' : e.j < 1100 ? 'viking' : e.j > 1850 ? e.type : { theme_park: 'city', animals: 'hiking', train: 'hiking', driving: 'boat' }[e.type] || e.type;
      pane.innerHTML = landscape(type, { alt: e.j < 0 ? 12 : 8 + j * 9, seed: day.id }) + '<b class="counter"></b>'; pane.style.setProperty('--old', Math.max(0, Math.min(.75, (1980 - e.j) / 1100)).toFixed(2));
      text.innerHTML = String(html`<small>${e.place} · ${L('years_ago', { years: (new Date().getFullYear() - e.j).toLocaleString(locale()) })}</small><h3>${e.head}</h3><p>${e.text}</p>`); buttons.forEach((k, n) => k.classList.toggle('on', n === j)); buttons[j].parentNode.scrollTo({ left: buttons[j].offsetLeft - 120 }); sound('tick');
    }
    pane.querySelector('.counter').textContent = year(jr);
  };
  s.addEventListener('input', apply); s.addEventListener('change', () => { s.value = Math.round(s.value); apply(); }); apply();
}


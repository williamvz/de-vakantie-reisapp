import { html, raw, esc, today, shuffler } from './util.js';
import { L, entry } from './i18n.js';
import { activeTrip, todayOf, recall, remember, trip, imageOf } from './store.js';
import { landscape, drawing, ANIMALS } from './art.js';
import { sound, say, tapOn, wordFor } from './sound.js';
import { bar, confetti, toggleSound, ico } from './child.js';
import { go, render } from './main.js';
const T = (n, c) => raw(drawing(n, c));

export function play(m, lv, what, arg) {
  const f = { memory, bingo, find, draw }[what]; if (f) return f(m, lv, arg);
  const B = `#/k/${m.id}`, t = activeTrip(), day = t && (todayOf(t) || t.days[0]);
  const list = [['find', 'troll', L('games.find')], ['memory', 'puffin', L('games.memory')], ['bingo', 'car', L('games.bingo')], ...(day ? [[`draw/${t.id}.${day.id}`, 'ice_cream', L('games.draw')]] : [])];
  return { theme: lv === 'adventurer' ? 'old' : 'young', html: html`${bar(m, B)}<main class="sheet"><h1>${L('games.title')}</h1><div class="gameList">${list.map(([r, i, n]) => html`<button class="big" data-do="go" data-arg="${B}/play/${r}">${T(i)}<b>${n}</b></button>`)}</div></main>`, on: { mute: toggleSound }, mount() { if (lv === 'spotter') say(L('games.which')); } };
}

function memory(m, lv) {
  const n = lv === 'spotter' ? 4 : lv === 'explorer' ? 6 : 8, shuffle = shuffler(Date.now()), k = shuffle(shuffle([...Object.keys(ANIMALS), 'viking_ship', 'rorbu', 'stave_church', 'tent']).slice(0, n).flatMap(x => [x, x]));
  let open = [], found = 0, turns = 0, blocked = false;
  return {
    calm: true, theme: lv === 'adventurer' ? 'old' : 'young', html: html`${bar(m, `#/k/${m.id}/play`)}<main class="sheet"><h1>${L('games.memory')}</h1><div class="memory n${n}">${k.map((x, i) => html`<button data-do="turn" data-arg="${i}" aria-label="${L('memory.card', { n: i + 1 })}"><span class="cardBack">${T('compass')}</span><span class="front">${T(x)}</span></button>`)}</div><p class="result" role="status"></p><button class="btn" hidden data-do="again">${L('again')}</button></main>`,
    on: {
      mute: toggleSound, again: () => render(),
      turn(b, i) {
        if (blocked || b.classList.contains('flipped')) return; b.classList.add('flipped'); b.ariaLabel = wordFor(k[i]); sound('tick'); open.push([b, k[i]]); if (open.length < 2) return;
        turns++; const [[a, x], [c, y]] = open; open = [];
        if (x === y) { found++; setTimeout(() => tapOn(x), 250); a.classList.add('pair'); c.classList.add('pair'); if (found === n) setTimeout(() => { sound('party'); confetti(); say(L('memory.hooray')); document.querySelector('.result').textContent = L('memory.done', { n: turns }); document.querySelector('[data-do=again]').hidden = false; }, 900); }
        else { blocked = true; setTimeout(() => { [a, c].forEach(e => { e.classList.remove('flipped'); e.ariaLabel = L('memory.closed'); }); blocked = false; }, lv === 'spotter' ? 1500 : 1000); }
      },
    },
  };
}

const BINGO = ['car', 'tunnel', 'sheep', 'house', 'waterfall', 'sign', 'flag', 'bridge', 'tree', 'mountain', 'ferry', 'train', 'tent', 'rorbu', 'stave_church', 'goat', 'ice_cream', 'moose', 'plane', 'ferris_wheel'];
const nameOf = x => entry('bingo.names.' + x) || wordFor(x);
function bingo(m, lv) {
  const t = activeTrip(), z = lv === 'spotter' ? 3 : 4, cell = shuffler(m.id + today())(BINGO).slice(0, z * z), key = `bingo:${t?.id || 'loose'}:${today()}`;
  const on = new Set(recall(m.id, key, []));
  const rows = () => { const r = [...Array(z).keys()], l = [...r.map(y => r.map(x => y * z + x)), ...r.map(x => r.map(y => y * z + x)), r.map(i => i * z + i), r.map(i => i * z + z - 1 - i)]; return l.filter(q => q.every(i => on.has(i))); };
  return {
    calm: true, theme: lv === 'adventurer' ? 'old' : 'young', html: html`${bar(m, `#/k/${m.id}/play`)}<main class="sheet"><h1>${L('games.bingo')}</h1><p class="${lv === 'spotter' ? 'sr' : ''}">${L('bingo.how')}</p><div class="bingo" style="--z:${z}">${cell.map((x, i) => html`<button class="${on.has(i) ? 'on' : ''}" aria-pressed="${on.has(i)}" data-do="cell" data-arg="${i}">${T(x)}${lv === 'spotter' ? '' : html`<small>${nameOf(x)}</small>`}</button>`)}</div></main>`,
    on: { mute: toggleSound, cell(b, i) { i = +i; const before = rows().length; on.has(i) ? on.delete(i) : on.add(i); b.classList.toggle('on', on.has(i)); b.ariaPressed = on.has(i); remember(m.id, key, [...on]); if (rows().length > before) { sound('party'); confetti(); say(L('bingo.win')); } else { sound('plop'); say(nameOf(cell[i])); } } },
    mount() { if (lv === 'spotter') say(L('bingo.look')); },
  };
}

function find(m, lv) {
  let lap = 0, who, t0; const place = [[12, 81], [31, 78], [50, 83], [69, 79], [88, 82], [40, 92], [62, 94], [20, 95]];
  const hiders = ['troll', 'fox', 'rabbit', 'goat', 'polar_bear'];
  const fresh = el => {
    who = hiders[lap % hiders.length]; const count = Math.min(place.length, 4 + lap), pl = shuffler(Math.random())(place).slice(0, count), good = Math.random() * count | 0;
    const other = shuffler(Math.random())(hiders.filter(x => x !== who)); // from round 3 on, decoys hide behind the trees too
    el.querySelector('.bushes').innerHTML = pl.map(([x, y], i) => { const d = i === good ? who : lap > 2 && i % 2 ? other[i % 4] : ''; return `<button class="bush" style="left:${x}%;top:${y}%;z-index:${y | 0}" data-do="look" data-arg="${i === good ? 1 : ''}" aria-label="${esc(L('words.tree'))}">${d ? `<span class="peek ${i % 2 ? 'l' : 'r'}">${drawing(d)}</span>` : ''}${drawing('tree')}</button>`; }).join('');
    el.querySelector('.whoIcon').innerHTML = drawing(who); t0 = Date.now(); say(L('find.where.' + who));
  };
  let el0;
  return {
    calm: true, theme: 'young', html: html`<div class="full">${raw(landscape('free', { alt: 22, seed: 'find' }).replace(/<g class="thing[^>]*data-tap="(tent|rabbit)"[\s\S]*?<\/g><\/g>/g, '</g>'))}${bar(m, `#/k/${m.id}/play`)}<div class="bushes"></div><button class="findAsk" data-do="askAgain"><span class="whoIcon"></span><b class="${lv === 'spotter' ? 'sr' : ''}">${L('find.where_is_it')}</b><span class="score">0</span></button></div>`,
    on: { mute: toggleSound, askAgain: () => say(L('find.where.' + who)), look(b, good) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); if (!good) return sound('aww'); if (b.classList.contains('found')) return; b.classList.add('found'); sound(ANIMALS[who].sound); confetti(26); lap++; el0.querySelector('.score').textContent = lap; say(Date.now() - t0 < 3000 ? L('find.fast') : L('find.found')); setTimeout(() => el0.isConnected && el0.querySelector('.bushes') && fresh(el0), 1500); } },
    mount(el) { el0 = el; fresh(el); },
  };
}

function draw(m, lv, arg = '') {
  const [tid, did] = arg.split('.'), t = trip(tid) || activeTrip(), day = t?.days.find(d => d.id === did) || t?.days[0]; if (!t) return play(m, lv);
  const key = `draw:${t.id}:${day.id}`, kl = ['#14202b', '#d1402f', '#f0903a', '#f8c457', '#5fa66b', '#2a8aa0', '#6b5bb5', '#f29bb0', '#7d4e2e', '#ffffff'], st = ['star', 'ice_cream', 'troll', 'viking_ship', 'tree'];
  let colour = kl[5], stamp = '', c, g, dirty = false, undo = [];
  return {
    calm: true, theme: 'young draw', html: html`${bar(m, `#/k/${m.id}/day/${t.id}/${day.id}`, html`<button class="round small" data-do="back" aria-label="${L('draw.undo')}">${ico('swap')}</button><button class="round small" data-do="blank" aria-label="${L('draw.clear')}">${ico('trash')}</button>`)}<main class="atelier"><canvas width="1000" height="700" aria-label="${L('draw.sheet')}"></canvas><div class="paint">${kl.map(k => html`<button style="--c:${k}" class="${k === colour ? 'on' : ''}" data-do="colour" data-arg="${k}" aria-label="${L('draw.colour')}"></button>`)}${st.map(s => html`<button class="st" data-do="stamp" data-arg="${s}" aria-label="${wordFor(s)}">${T(s)}</button>`)}<button class="btn" data-do="save">${ico('yes')} ${L('save')}</button></div></main>`,
    on: {
      mute: () => sound('tick'), colour(b, k) { colour = k; stamp = ''; pick(b); sound('tick'); }, stamp(b, s) { stamp = s; pick(b); sound('plop'); },
      back() { const d = undo.pop(); if (d) g.putImageData(d, 0, 0); sound('tick'); }, blank() { snapshot(); whiten(); sound('tick'); },
      save() { const ok = remember(m.id, key, c.toDataURL('image/jpeg', .72)); dirty = false; if (!ok) return alert(L('device_full')); sound('party'); confetti(); say(L('draw.pretty')); setTimeout(() => go(`#/k/${m.id}/book/${t.id}`), 1300); },
    },
    mount(el) {
      c = el.querySelector('canvas'); g = c.getContext('2d', { willReadFrequently: true }); whiten(); const old = imageOf(recall(m.id, key)); if (old) { const i = new Image(); i.onload = () => { if (!dirty) g.drawImage(i, 0, 0, 1000, 700); }; i.src = old; }
      const loose = new Map(), p = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 700]; };
      c.addEventListener('pointerdown', e => {
        c.setPointerCapture(e.pointerId); const [x, y] = p(e); if (!loose.size) snapshot(); dirty = true;
        if (stamp) { const i = new Image(), svg = drawing(stamp).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"'); i.onload = () => g.drawImage(i, x - 80, y - 80, 160, 160); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); sound('plop'); return; }
        loose.set(e.pointerId, [x, y]); g.fillStyle = colour; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
      });
      c.addEventListener('pointermove', e => { const a = loose.get(e.pointerId); if (!a) return; const b = p(e); g.strokeStyle = colour; g.lineWidth = colour === '#ffffff' ? 46 : 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); loose.set(e.pointerId, b); });
      for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => loose.delete(e.pointerId));
      if (lv === 'spotter') say(L('draw.go'));
    },
  };
  function whiten() { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 1000, 700); }
  function snapshot() { undo.push(g.getImageData(0, 0, 1000, 700)); if (undo.length > 8) undo.shift(); }
  function pick(b) { b.parentNode.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); }
}

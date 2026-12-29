import { html, raw, vandaag, husselaar } from './util.js';
import { actief, dagVandaag, weet, onthoud, reis, beeld } from './store.js';
import { landschap, tekening, DIEREN } from './art.js';
import { klank, zeg, tikOp, woordVoor } from './geluid.js';
import { balk, confetti, wisselGeluid, ico } from './kind.js';
import { naar, teken } from './main.js';
const T = (n, c) => raw(tekening(n, c));

export function spel(m, lv, wat, arg) {
  const f = { memory, bingo, zoek, tekenen }[wat]; if (f) return f(m, lv, arg);
  const B = `#/k/${m.id}`, t = actief(), dag = t && (dagVandaag(t) || t.days[0]);
  const lijst = [['zoek', 'trol', 'Zoek de trol'], ['memory', 'papegaaiduiker', 'Memory'], ['bingo', 'auto', 'Autobingo'], ...(dag ? [[`tekenen/${t.id}.${dag.id}`, 'ijsje', 'Tekenen']] : [])];
  return { thema: lv === 'avonturier' ? 'oud' : 'jong', html: html`${balk(m, B)}<main class="blad"><h1>Spelen</h1><div class="spellen">${lijst.map(([r, i, n]) => html`<button class="groot" data-do="naar" data-arg="${B}/spel/${r}">${T(i)}<b>${n}</b></button>`)}</div></main>`, on: { stil: wisselGeluid }, mount() { if (lv === 'kijker') zeg('Welk spel wil jij spelen?'); } };
}

function memory(m, lv) {
  const n = lv === 'kijker' ? 4 : lv === 'ontdekker' ? 6 : 8, hus = husselaar(Date.now()), k = hus(hus([...Object.keys(DIEREN), 'vikingschip', 'rorbu', 'staafkerk', 'tent']).slice(0, n).flatMap(x => [x, x]));
  let open = [], gevonden = 0, beurten = 0, vast = false;
  return {
    rustig: true, thema: lv === 'avonturier' ? 'oud' : 'jong', html: html`${balk(m, `#/k/${m.id}/spel`)}<main class="blad"><h1>Memory</h1><div class="memory n${n}">${k.map((x, i) => html`<button data-do="draai" data-arg="${i}" aria-label="Kaart ${i + 1}"><span class="rug">${T('kompas')}</span><span class="voor">${T(x)}</span></button>`)}</div><p class="uitslag" role="status"></p><button class="knop" hidden data-do="weer">Nog een keer</button></main>`,
    on: {
      stil: wisselGeluid, weer: () => teken(),
      draai(b, i) {
        if (vast || b.classList.contains('om')) return; b.classList.add('om'); b.ariaLabel = woordVoor(k[i]); klank('tik'); open.push([b, k[i]]); if (open.length < 2) return;
        beurten++; const [[a, x], [c, y]] = open; open = [];
        if (x === y) { gevonden++; setTimeout(() => tikOp(x), 250); a.classList.add('paar'); c.classList.add('paar'); if (gevonden === n) setTimeout(() => { klank('feest'); confetti(); zeg('Hoera! Alles gevonden!'); document.querySelector('.uitslag').textContent = `Alles gevonden in ${beurten} beurten!`; document.querySelector('[data-do=weer]').hidden = false; }, 900); }
        else { vast = true; setTimeout(() => { [a, c].forEach(e => { e.classList.remove('om'); e.ariaLabel = 'Dichte kaart'; }); vast = false; }, lv === 'kijker' ? 1500 : 1000); }
      },
    },
  };
}

const BINGO = ['auto', 'tunnel', 'schaap', 'huis', 'waterval', 'bord', 'vlag', 'brug', 'boom', 'berg', 'veerboot', 'trein', 'tent', 'rorbu', 'staafkerk', 'geit', 'ijsje', 'eland', 'vliegtuig', 'reuzenrad'];
const NAAM = { bord: 'elandbord', tunnel: 'tunnel', vlag: 'vlag', waterval: 'waterval', boom: 'dennenboom', huis: 'gekleurde huizen', rorbu: 'rood houten huis', staafkerk: 'oude kerk', brug: 'brug' };
function bingo(m, lv) {
  const t = actief(), z = lv === 'kijker' ? 3 : 4, vak = husselaar(m.id + vandaag())(BINGO).slice(0, z * z), key = `bingo:${t?.id || 'los'}:${vandaag()}`;
  const aan = new Set(weet(m.id, key, []));
  const rijen = () => { const r = [...Array(z).keys()], l = [...r.map(y => r.map(x => y * z + x)), ...r.map(x => r.map(y => y * z + x)), r.map(i => i * z + i), r.map(i => i * z + z - 1 - i)]; return l.filter(q => q.every(i => aan.has(i))); };
  return {
    rustig: true, thema: lv === 'avonturier' ? 'oud' : 'jong', html: html`${balk(m, `#/k/${m.id}/spel`)}<main class="blad"><h1>Autobingo</h1><p class="${lv === 'kijker' ? 'sr' : ''}">Zie je het buiten? Tik het aan. Elke dag een nieuwe kaart.</p><div class="bingo" style="--z:${z}">${vak.map((x, i) => html`<button class="${aan.has(i) ? 'aan' : ''}" aria-pressed="${aan.has(i)}" data-do="vak" data-arg="${i}">${T(x)}${lv === 'kijker' ? '' : html`<small>${NAAM[x] || woordVoor(x)}</small>`}</button>`)}</div></main>`,
    on: { stil: wisselGeluid, vak(b, i) { i = +i; const voor = rijen().length; aan.has(i) ? aan.delete(i) : aan.add(i); b.classList.toggle('aan', aan.has(i)); b.ariaPressed = aan.has(i); onthoud(m.id, key, [...aan]); if (rijen().length > voor) { klank('feest'); confetti(); zeg('Bingo!'); } else { klank('plop'); zeg(NAAM[vak[i]] || woordVoor(vak[i])); } } },
    mount() { if (lv === 'kijker') zeg('Kijk naar buiten. Wat zie jij?'); },
  };
}

function zoek(m, lv) {
  let ronde = 0, wie, t0; const plek = [[12, 81], [31, 78], [50, 83], [69, 79], [88, 82], [40, 92], [62, 94], [20, 95]];
  const zoekbaar = ['trol', 'vos', 'konijn', 'geit', 'ijsbeer'];
  const nieuw = el => {
    wie = zoekbaar[ronde % zoekbaar.length]; const aantal = Math.min(plek.length, 4 + ronde), pl = husselaar(Math.random())(plek).slice(0, aantal), goed = Math.random() * aantal | 0;
    const anders = husselaar(Math.random())(zoekbaar.filter(x => x !== wie)); // vanaf ronde 3 zitten er ook afleiders achter de bomen
    el.querySelector('.struiken').innerHTML = pl.map(([x, y], i) => { const d = i === goed ? wie : ronde > 2 && i % 2 ? anders[i % 4] : ''; return `<button class="struik" style="left:${x}%;top:${y}%;z-index:${y | 0}" data-do="kijk" data-arg="${i === goed ? 1 : ''}" aria-label="Boom">${d ? `<span class="gluur ${i % 2 ? 'l' : 'r'}">${tekening(d)}</span>` : ''}${tekening('boom')}</button>`; }).join('');
    el.querySelector('.wiezoek').innerHTML = tekening(wie); t0 = Date.now(); zeg(`Waar is ${wie === 'trol' || wie === 'vos' || wie === 'ijsbeer' || wie === 'geit' ? 'de' : 'het'} ${wie}?`);
  };
  let el0;
  return {
    rustig: true, thema: 'jong', html: html`<div class="vol">${raw(landschap('vrij', { alt: 22, zaad: 'zoek' }).replace(/<g class="ding[^>]*data-tap="(tent|konijn)"[\s\S]*?<\/g><\/g>/g, '</g>'))}${balk(m, `#/k/${m.id}/spel`)}<div class="struiken"></div><button class="zoekvraag" data-do="nogeens"><span class="wiezoek"></span><b class="${lv === 'kijker' ? 'sr' : ''}">Waar is hij?</b><span class="score">0</span></button></div>`,
    on: { stil: wisselGeluid, nogeens: () => zeg(woordVoor(wie)), kijk(b, goed) { b.classList.remove('schud'); void b.offsetWidth; b.classList.add('schud'); if (!goed) return klank('jammer'); if (b.classList.contains('gevonden')) return; b.classList.add('gevonden'); klank(DIEREN[wie].klank); confetti(26); ronde++; el0.querySelector('.score').textContent = ronde; zeg(Date.now() - t0 < 3000 ? 'Wat snel!' : 'Gevonden!'); setTimeout(() => el0.isConnected && el0.querySelector('.struiken') && nieuw(el0), 1500); } },
    mount(el) { el0 = el; nieuw(el); },
  };
}

function tekenen(m, lv, arg = '') {
  const [tid, did] = arg.split('.'), t = reis(tid) || actief(), dag = t?.days.find(d => d.id === did) || t?.days[0]; if (!t) return spel(m, lv);
  const key = `draw:${t.id}:${dag.id}`, kl = ['#14202b', '#d1402f', '#f0903a', '#f8c457', '#5fa66b', '#2a8aa0', '#6b5bb5', '#f29bb0', '#7d4e2e', '#ffffff'], st = ['ster', 'ijsje', 'trol', 'vikingschip', 'boom'];
  let kleur = kl[5], stempel = '', c, g, vuil = false, undo = [];
  return {
    rustig: true, thema: 'jong tekenen', html: html`${balk(m, `#/k/${m.id}/dag/${t.id}/${dag.id}`, html`<button class="rond klein" data-do="terug" aria-label="Ongedaan maken">${ico('wissel')}</button><button class="rond klein" data-do="leeg" aria-label="Leeg vel">${ico('weg')}</button>`)}<main class="atelier"><canvas width="1000" height="700" aria-label="Tekenvel"></canvas><div class="verf">${kl.map(k => html`<button style="--c:${k}" class="${k === kleur ? 'aan' : ''}" data-do="kleur" data-arg="${k}" aria-label="Kleur"></button>`)}${st.map(s => html`<button class="st" data-do="stempel" data-arg="${s}" aria-label="Stempel">${T(s)}</button>`)}<button class="knop" data-do="bewaar">${ico('ja')} Bewaren</button></div></main>`,
    on: {
      stil: () => klank('tik'), kleur(b, k) { kleur = k; stempel = ''; kies(b); klank('tik'); }, stempel(b, s) { stempel = s; kies(b); klank('plop'); },
      terug() { const d = undo.pop(); if (d) g.putImageData(d, 0, 0); klank('tik'); }, leeg() { bewaarStap(); wit(); klank('tik'); },
      bewaar() { const ok = onthoud(m.id, key, c.toDataURL('image/jpeg', .72)); vuil = false; if (!ok) return alert('Dit apparaat zit vol. Verbind met thuis en probeer het nog eens.'); klank('feest'); confetti(); zeg('Wat mooi!'); setTimeout(() => naar(`#/k/${m.id}/boek/${t.id}`), 1300); },
    },
    mount(el) {
      c = el.querySelector('canvas'); g = c.getContext('2d', { willReadFrequently: true }); wit(); const oud = beeld(weet(m.id, key)); if (oud) { const i = new Image(); i.onload = () => { if (!vuil) g.drawImage(i, 0, 0, 1000, 700); }; i.src = oud; }
      const los = new Map(), p = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.height * 700]; };
      c.addEventListener('pointerdown', e => {
        c.setPointerCapture(e.pointerId); const [x, y] = p(e); if (!los.size) bewaarStap(); vuil = true;
        if (stempel) { const i = new Image(), svg = tekening(stempel).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"'); i.onload = () => g.drawImage(i, x - 80, y - 80, 160, 160); i.src = 'data:image/svg+xml,' + encodeURIComponent(svg); klank('plop'); return; }
        los.set(e.pointerId, [x, y]); g.fillStyle = kleur; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill();
      });
      c.addEventListener('pointermove', e => { const a = los.get(e.pointerId); if (!a) return; const b = p(e); g.strokeStyle = kleur; g.lineWidth = kleur === '#ffffff' ? 46 : 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke(); los.set(e.pointerId, b); });
      for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, e => los.delete(e.pointerId));
      if (lv === 'kijker') zeg('Teken maar iets moois!');
    },
  };
  function wit() { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, 1000, 700); }
  function bewaarStap() { undo.push(g.getImageData(0, 0, 1000, 700)); if (undo.length > 8) undo.shift(); }
  function kies(b) { b.parentNode.querySelectorAll('.aan').forEach(x => x.classList.remove('aan')); b.classList.add('aan'); }
}

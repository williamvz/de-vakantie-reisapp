// Geluiden worden ter plekke gemaakt, voorlezen gaat met de stem van het apparaat (of van papa of mama).
import { DIEREN } from './art.js';
let ctx; const ac = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
export const stil = { get aan() { return localStorage.getItem('reis.stil') === '1'; }, wissel() { localStorage.setItem('reis.stil', this.aan ? '0' : '1'); if (this.aan) stop(); } };
function toon(f, t = 0, d = .15, type = 'sine', vol = .16, naar = f, tril = 0) {
  if (stil.aan) return;
  try {
    const c = ac(), o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(naar, 20), s + d);
    if (tril) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = tril; lg.gain.value = f * .12; l.connect(lg).connect(o.frequency); l.start(s); l.stop(s + d); }
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(vol, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(g).connect(c.destination); o.start(s); o.stop(s + d + .03);
  } catch { /* geluid is een extraatje */ }
}
const K = {
  plop: () => toon(380, 0, .09, 'sine', .2, 760), tik: () => toon(620, 0, .05, 'triangle', .1),
  brom: () => { toon(110, 0, .5, 'sawtooth', .1, 75, 22); toon(90, .3, .35, 'sawtooth', .08, 60, 18); }, jip: () => { toon(620, 0, .1, 'triangle', .18, 980); toon(700, .15, .12, 'triangle', .18, 1100); },
  piep: () => [0, .14, .28].forEach(t => toon(900, t, .1, 'square', .05, 600)), loei: () => toon(170, 0, .8, 'sawtooth', .1, 115, 6),
  ork: () => [0, .22, .44].forEach(t => toon(330, t, .16, 'sawtooth', .1, 210, 30)), mee: () => toon(460, 0, .6, 'sawtooth', .08, 400, 13), zing: () => { toon(230, 0, .9, 'sine', .2, 520); toon(520, .8, .9, 'sine', .16, 180); },
  toeter: () => { toon(150, 0, .8, 'sawtooth', .1, 148); toon(225, 0, .8, 'sawtooth', .06, 223); }, toet: () => { toon(440, 0, .14, 'square', .06); toon(440, .2, .2, 'square', .06); }, fluit: () => { toon(880, 0, .2, 'triangle', .14); toon(1040, .22, .4, 'triangle', .14); },
  goed: () => [523, 659, 784, 1047].forEach((f, i) => toon(f, i * .09, .22, 'triangle', .16)), jammer: () => toon(300, 0, .25, 'sine', .14, 220), feest: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => toon(f, i * .11, .2, 'triangle', .15)),
};
export const klank = n => (K[n] || K.plop)();
const DING = { auto: ['toet', 'auto'], veerboot: ['toeter', 'boot'], schip: ['toeter', 'schip'], vikingschip: ['toeter', 'vikingschip'], trein: ['fluit', 'trein'], huis: ['plop', 'huisje'], rorbu: ['plop', 'huisje op pootjes'], tent: ['plop', 'tent'], berg: ['plop', 'berg'], staafkerk: ['plop', 'drakenkerk'], reuzenrad: ['feest', 'reuzenrad'], gletsjer: ['plop', 'ijs'], schaap: ['mee', 'schaap'], bord: ['plop', 'pas op, eland!'], ijsje: ['jip', 'ijsje'], zwaard: ['plop', 'zwaard'], maan: ['zing', 'maan'], zon: ['goed', 'zon'], vliegtuig: ['toeter', 'vliegtuig'], wafel: ['jip', 'wafel'] };
export const woordVoor = n => DIEREN[n]?.naam || DING[n]?.[1] || n;
export function tikOp(n) { klank(DIEREN[n]?.klank || DING[n]?.[0]); setTimeout(() => zeg(woordVoor(n)), 420); }

let stem, opname; const kies = () => { const v = speechSynthesis.getVoices().filter(v => /^nl/i.test(v.lang)); stem = v.find(x => /nl-NL/i.test(x.lang) && x.localService) || v.find(x => /nl.NL/i.test(x.lang)) || v[0]; };
if ('speechSynthesis' in window) { kies(); speechSynthesis.addEventListener?.('voiceschanged', kies); }
export const kanPraten = () => 'speechSynthesis' in window;
export function stop() { if (kanPraten()) speechSynthesis.cancel(); opname?.pause(); opname = null; }
export function zeg(tekst, audio) {
  stop(); if (stil.aan || !tekst && !audio) return;
  if (audio) { // via een blob, want Safari speelt geen audio rechtstreeks uit de offline opslag
    const a = opname = new Audio();
    fetch('media/' + audio).then(r => { if (!r.ok) throw r; return r.blob(); }).then(b => { a.src = URL.createObjectURL(b); a.onended = () => URL.revokeObjectURL(a.src); if (opname === a) return a.play(); }).catch(() => { if (opname === a) zeg(tekst); });
    return;
  }
  if (!kanPraten()) return;
  const u = new SpeechSynthesisUtterance(tekst); u.lang = 'nl-NL'; if (stem) u.voice = stem; u.rate = .92; u.pitch = 1.08; speechSynthesis.speak(u);
}

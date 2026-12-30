// Sounds are synthesised on the spot; reading aloud uses the voice of the device (or a parent's recording).
import { ANIMALS } from './art.js';
import { L, lang, locale } from './i18n.js';
let ctx; const ac = () => { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; };
export const mute = { get on() { return localStorage.getItem('le.mute') === '1'; }, swap() { localStorage.setItem('le.mute', this.on ? '0' : '1'); if (this.on) stop(); } };
function tone(f, t = 0, d = .15, type = 'sine', volume = .16, end = f, wobble = 0) {
  if (mute.on) return;
  try {
    const c = ac(), o = c.createOscillator(), g = c.createGain(), s = c.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, s); o.frequency.exponentialRampToValueAtTime(Math.max(end, 20), s + d);
    if (wobble) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = wobble; lg.gain.value = f * .12; l.connect(lg).connect(o.frequency); l.start(s); l.stop(s + d); }
    g.gain.setValueAtTime(.0001, s); g.gain.exponentialRampToValueAtTime(volume, s + .02); g.gain.exponentialRampToValueAtTime(.0001, s + d);
    o.connect(g).connect(c.destination); o.start(s); o.stop(s + d + .03);
  } catch { /* sound is a bonus */ }
}
const K = {
  plop: () => tone(380, 0, .09, 'sine', .2, 760), tick: () => tone(620, 0, .05, 'triangle', .1),
  growl: () => { tone(110, 0, .5, 'sawtooth', .1, 75, 22); tone(90, .3, .35, 'sawtooth', .08, 60, 18); }, yip: () => { tone(620, 0, .1, 'triangle', .18, 980); tone(700, .15, .12, 'triangle', .18, 1100); },
  peep: () => [0, .14, .28].forEach(t => tone(900, t, .1, 'square', .05, 600)), moo: () => tone(170, 0, .8, 'sawtooth', .1, 115, 6),
  ork: () => [0, .22, .44].forEach(t => tone(330, t, .16, 'sawtooth', .1, 210, 30)), bleat: () => tone(460, 0, .6, 'sawtooth', .08, 400, 13), sing: () => { tone(230, 0, .9, 'sine', .2, 520); tone(520, .8, .9, 'sine', .16, 180); },
  horn: () => { tone(150, 0, .8, 'sawtooth', .1, 148); tone(225, 0, .8, 'sawtooth', .06, 223); }, honk: () => { tone(440, 0, .14, 'square', .06); tone(440, .2, .2, 'square', .06); }, whistle: () => { tone(880, 0, .2, 'triangle', .14); tone(1040, .22, .4, 'triangle', .14); },
  good: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .09, .22, 'triangle', .16)), aww: () => tone(300, 0, .25, 'sine', .14, 220), party: () => [523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, i * .11, .2, 'triangle', .15)),
};
export const sound = n => (K[n] || K.plop)();
const SOUNDS = { car: 'honk', ferry: 'horn', ship: 'horn', viking_ship: 'horn', train: 'whistle', house: 'plop', rorbu: 'plop', tent: 'plop', mountain: 'plop', stave_church: 'plop', ferris_wheel: 'party', glacier: 'plop', sheep: 'bleat', sign: 'plop', ice_cream: 'yip', sword: 'plop', moon: 'sing', sun: 'good', plane: 'horn', waffle: 'yip' };
export const wordFor = n => L('words.' + n);
export function tapOn(n) { sound(ANIMALS[n]?.sound || SOUNDS[n]); setTimeout(() => say(wordFor(n)), 420); }

let recording; const pick = () => { const code = x => x.lang.replace('_', '-').toLowerCase(), v = speechSynthesis.getVoices().filter(x => code(x).startsWith(lang())), wish = locale().toLowerCase(); return v.find(x => code(x) === wish && x.localService) || v.find(x => code(x) === wish) || v[0]; };
if ('speechSynthesis' in window) speechSynthesis.getVoices(); // starts loading the list
export const canSpeak = () => 'speechSynthesis' in window;
export function stop() { if (canSpeak()) speechSynthesis.cancel(); recording?.pause(); recording = null; }
export function say(text, audio) {
  stop(); if (mute.on || !text && !audio) return;
  if (audio) { // through a blob, because Safari does not play audio straight from offline storage
    const a = recording = new Audio();
    fetch('media/' + audio).then(r => { if (!r.ok) throw r; return r.blob(); }).then(b => { a.src = URL.createObjectURL(b); a.onended = () => URL.revokeObjectURL(a.src); if (recording === a) return a.play(); }).catch(() => { if (recording === a) say(text); });
    return;
  }
  if (!canSpeak()) return;
  const u = new SpeechSynthesisUtterance(text); const voice = pick(); u.lang = locale(); if (voice) u.voice = voice; u.rate = .92; u.pitch = 1.08; speechSynthesis.speak(u);
}

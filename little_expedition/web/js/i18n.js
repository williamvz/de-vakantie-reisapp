// Interface texts, stories and formats per language. To add a language, see i18n/README.md.
export let LANGS = {};
const dict = {}; let cur = 'en';
const get = (o, key) => key.split('.').reduce((x, k) => x?.[k], o);
const json = u => fetch(u).then(r => r.json());

export async function loadLanguages() {
  const l = await json('i18n/languages.json');
  await Promise.all(Object.keys(l).map(async k => { const [ui, stories, trip] = await Promise.all(['ui', 'stories', 'trip'].map(n => json(`i18n/${k}/${n}.json`))); dict[k] = { ui, stories, trip }; }));
  LANGS = l;
}
export const lang = () => cur;
export const locale = () => LANGS[cur]?.locale || 'en-GB';
export const setLang = l => { cur = dict[l] ? l : 'en'; document.documentElement.lang = cur; };
export const browserLang = () => (navigator.languages || []).map(x => x.slice(0, 2).toLowerCase()).find(x => dict[x]) || 'en';
export const stories = () => dict[cur].stories;
export const exampleTrip = () => dict[cur].trip;
/** Raw entry (text, list or object), or undefined. */
export const entry = key => get(dict[cur]?.ui, key) ?? get(dict.en?.ui, key);
/** Text with {placeholders}. An entry with one/other is chosen by p.n. */
export function L(key, p = {}) {
  let s = entry(key);
  if (s && typeof s === 'object') s = s[new Intl.PluralRules(locale()).select(p.n)] ?? s.other;
  return s == null ? key : String(s).replace(/\{(\w+)\}/g, (_, k) => p[k] ?? '');
}

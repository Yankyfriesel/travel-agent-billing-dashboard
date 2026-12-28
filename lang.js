// English or Hebrew. English is written in the code itself; the Hebrew for it is in hebrew.js,
// found by the English words. Loaded in <head>, so the page opens in the right direction.
//   tr('Owes {x}', { x })   for text put together in code
//   H`<b>${a}</b> of ${b}`  needs no call: H looks its own text up, with the values numbered: 'of {0}'
//   'Cancelled#list'        a note after # tells two meanings of one English word apart
let LANG = 'en';

// Invisible marks that keep a name, price or code readable inside a sentence of the other direction.
const isolate = s => '\u2068' + s + '\u2069';
const apart = s => LANG === 'he' && s ? isolate(s) : s;
const plain = s => String(s).replace(/[\u200e\u200f\u2066-\u2069]/g, '');

function lookup(s) {
  const w = HEBREW[s];
  // Tests collect what has no Hebrew yet. Text that is already Hebrew is fine as it is.
  if (w == null && /[a-z]{2}/.test(s.replace(/\{\w+\}/g, '')) && !/[\u05d0-\u05ea]/.test(s)) globalThis.untranslated?.add(s);
  return w ?? s;
}
function tr(s, v) {
  const he = LANG === 'he', out = he ? lookup(s) : s.replace(/#\w+$/, '');
  return v ? (he ? '\u200f' : '') + out.replace(/\{(\w+)\}/g, (_, k) => he && v[k] && typeof v[k] === 'string' ? isolate(v[k]) : v[k]) : out;
}

// The Hebrew form of one H`...` template, worked out once. Pieces are text, or the number of the
// value that goes there: n as it is, ~n isolated. A translation may put the values in another order.
const localized = new WeakMap();
function localize(parts) {
  let out = localized.get(parts); if (out) return out;
  const VALUE = /[\ue000-\uefff]/g, all = parts.map((p, i) => i ? String.fromCharCode(0xe000 + i - 1) + p : p).join('');
  const words = (s, wrap) => {
    const [, a, mid, z] = s.match(/^((?:\s|[\ue000-\uefff](?=[\ue000-\uefff]*[A-Z]))*)([\s\S]*?)(\s*)$/), vals = []; // an icon in front stays in front
    const key = mid.replace(/\s+/g, ' ').replace(VALUE, c => { vals.push(c); return `{${vals.length - 1}}`; });
    const w = /[A-Za-z]/.test(key) ? lookup(key).replace(/\{(\d+)\}/g, (_, n) => vals[n]) : mid;
    return wrap ? (a + w + z).replace(VALUE, c => String.fromCharCode(c.charCodeAt(0) + 0x1000)) : a + w + z;
  };
  let typed = false; // inside a <textarea>, where every character belongs to the person
  const done = /^ [a-z-]+(=|$)/.test(all) && !all.includes('<') ? all : all.replace(/<[^>]*>|[^<]+/g, p => {
    if (p[0] !== '<') return typed ? p : words(p, true);
    typed = p.startsWith('<textarea');
    return p.replace(/ (aria-label|data-l|data-tip|placeholder|title)="([^"]*)"/g, (_, n, s) => ` ${n}="${s.split('\n').map(l => words(l, n === 'data-tip')).join('\n')}"`);
  });
  out = done.split(/([\ue000-\uf8ff])/).map((p, i) => { if (i % 2 === 0) return p; const c = p.charCodeAt(0); return c < 0xf000 ? c - 0xe000 : ~(c - 0xf000); });
  localized.set(parts, out); return out;
}

function setLang(l) {
  LANG = l === 'he' ? 'he' : 'en';
  const root = globalThis.document?.documentElement; if (root) { root.lang = LANG; root.dir = LANG === 'he' ? 'rtl' : 'ltr'; }
}
// A link that ends in ?lang=he opens in Hebrew. Otherwise the last choice on this device counts.
// A home-screen icon always opens the link it was added with, so there the last choice comes first.
{
  let link, kept;
  try { link = new URLSearchParams(location.search).get('lang'); kept = JSON.parse(localStorage.getItem('tb-ui') || '{}').lang; } catch { /* no storage: the link decides */ }
  const icon = globalThis.navigator?.standalone || globalThis.matchMedia?.('(display-mode: standalone)').matches;
  setLang(icon ? kept || link : link || kept);
}

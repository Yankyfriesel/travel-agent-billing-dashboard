// Every English phrase the page can show, read out of the code: used to prove each has its Hebrew.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

// The text parts of each H`...` template, nested ones included.
function templates(src) {
  const found = [];
  const skipString = i => { const q = src[i++]; while (src[i] !== q) { if (i >= src.length) throw Error('a quote never closes'); i += src[i] === '\\' ? 2 : 1; } return i + 1; };
  const code = (i, end) => { // walks code until the closing `end`, collecting templates on the way
    for (let depth = 0; i < src.length;) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; }
      else if (c === '/' && src[i + 1] === '*') i = src.indexOf('*/', i) + 2;
      else if (c === "'" || c === '"') i = skipString(i);
      else if (c === '/' && /([(,=:!&|?{;\n>]|return)\s*$/.test(src.slice(Math.max(0, i - 9), i))) { let set = false; for (i++; src[i] !== '/' || set; i++) { if (src[i] === '\\') i++; else if (src[i] === '[') set = true; else if (src[i] === ']') set = false; } i++; }
      else if (c === '`') i = text(i + 1, src[i - 1] === 'H' && !/\w/.test(src[i - 2]));
      else if (c === end && !depth) return i + 1;
      else { if (c === '{') depth++; if (c === '}') depth--; i++; }
    }
    return i;
  };
  const text = (i, isH) => {
    const parts = ['']; let part = 0;
    while (src[i] !== '`') {
      if (i >= src.length) throw Error('a template never closes');
      if (src[i] === '\\') { parts[part] += src.slice(i, i + 2); i += 2; }
      else if (src[i] === '$' && src[i + 1] === '{') { i = code(i + 2, '}'); parts[++part] = ''; }
      else parts[part] += src[i++];
    }
    if (isH) found.push(parts.map(p => Function('return `' + p + '`')()));
    return i + 1;
  };
  code(0, null); return found;
}
// String literals inside the calls that translate them. What follows === is a comparison, not text.
function calls(src) {
  src = src.replace(/^\s*\/\/.*$/gm, '');
  const out = [], quoted = s => [...s.matchAll(/([!=]== |case )?'((?:[^'\\]|\\.)*)'/g)].filter(m => !m[1]).map(m => Function(`return '${m[2]}'`)());
  for (const m of src.matchAll(/\btr\(/g)) { let i = m.index + 3, d = 1; const a = i; while (d) { const c = src[i]; if (c === "'") { i++; while (src[i] !== "'") i += src[i] === '\\' ? 2 : 1; } else if (c === '(' || c === '{') d++; else if (c === ')' || c === '}') d--; else if (c === ',' && d === 1) break; i++; } out.push(...quoted(src.slice(a, i))); }
  for (const m of src.matchAll(/(?:\b(?:fld|f|row|bar|dlgHead|S\.why = |S\.late = |ASK_IN = |heads)\(?|\bph: |\bhint: |\bpf\((?:flight \? )?)('(?:[^'\\]|\\.)*'(?: : '(?:[^'\\]|\\.)*')?)/g)) for (const s of quoted(m[1])) out.push(...s.split('|'));
  return out;
}

exports.read = read;
exports.load = () => {
  const box = vm.createContext({ console, URLSearchParams, untranslated: new Set() });
  vm.runInContext(['lang', 'hebrew', 'geo', 'icons', 'catalog', 'core', 'sample'].map(f => read(f + '.js')).join('\n') + ';globalThis.X = { HEBREW, COUNTS, PLACES, localize, lookup, tr, setLang, namePlaces, sampleBooks, PRODUCTS, GROUPS, PERIODS, AIRPORTS };', box);
  return { ...box.X, missing: box.untranslated };
};
// Runs all of it through the page's own lookup and returns what has no Hebrew.
exports.untranslated = X => {
  X.setLang('he'); X.namePlaces(); X.missing.clear();
  for (const f of ['ui.js', 'views.js', 'invoice.js', 'app.js']) { for (const t of templates(read(f))) X.localize(t); for (const s of calls(read(f))) X.lookup(s); }
  for (const s of calls(read('core.js'))) X.lookup(s);
  for (const x of [...X.PRODUCTS, ...X.GROUPS]) for (const s of [x.n, x.w, x.usual]) if (s) X.lookup(s);
  for (const [, n] of X.PERIODS) { X.lookup(n); X.lookup(n === 'Dates' ? 'your dates' : n.toLowerCase()); }
  X.sampleBooks(); return [...X.missing];
};
if (require.main === module) { const l = exports.untranslated(exports.load()); console.log(l.join('\n')); console.error(l.length + ' without Hebrew'); }

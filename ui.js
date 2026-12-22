// Shared pieces: safe HTML, money formatting, the data store, dialogs, toasts, tooltips.

// ---- H`...` builds markup and escapes every value put into it ----
class Raw { constructor(s) { this.s = s; } }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const flat = v => v == null || v === false || v === true ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(flat).join('') : esc(v);
const H = (s, ...v) => new Raw(s.reduce((a, p, i) => a + flat(v[i - 1]) + p));
const icon = n => new Raw(`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`);
const $ = id => document.getElementById(id);
const put = (el, h) => { el.innerHTML = flat(h); };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clone = o => JSON.parse(JSON.stringify(o));

// ---- state ----
const S = {
  mode: 'loading', why: '', route: 'dashboard', draft: null, base: 0, dirty: false, dlg: null, cents: false,
  ui: { period: 'y12', basis: 'booked', by: 'product', q: '', st: '', sort: 'departs', look: 'tickets', cq: '', bill: 'in', fq: '', fw: 'next', pq: '', a: '', b: '', more: 60 },
};
const DB = { clients: new Map(), bookings: new Map(), catalog: new Map(), agency: {} };
try { Object.assign(S.ui, JSON.parse(localStorage.getItem('tb-ui') || '{}'), { q: '', cq: '', fq: '', pq: '', more: 60 }); } catch { /* no storage: defaults are fine */ }
const saveUi = () => { try { localStorage.setItem('tb-ui', JSON.stringify(S.ui)); } catch { /* same */ } };

const agency = () => ({ name: '', currency: 'USD', prefix: 'INV-', terms: 14, taxRate: 0, taxName: 'Tax', ...DB.agency });
const bookings = () => [...DB.bookings.values()];
const clients = () => [...DB.clients.values()].sort((a, b) => a.name.localeCompare(b.name));
const clientOf = b => DB.clients.get(b.clientId);
const cname = b => clientOf(b)?.name || 'No client yet';
// Built-in products, with the agency's own rates and additions on top.
const products = () => {
  const own = DB.catalog, list = PRODUCTS.map(p => own.has(p.k) ? { ...p, r: num(own.get(p.k).r) } : p);
  for (const [k, o] of own) if (!PRODUCTS.some(p => p.k === k)) list.push({ k, g: GROUPS.some(g => g.k === o.g) ? o.g : 'special', n: String(o.n || 'Custom'), i: 'gift', earns: 'markup', r: num(o.r), w: String(o.w || 'Your own product.'), own: true });
  return list;
};
const product = k => products().find(p => p.k === k) || { k, n: k ? String(k) : 'Something else', i: 'ellipsis', earns: 'markup', r: 10, g: 'fees' };
const startRate = p => p.earns === 'commission' ? markupFromCommission(p.r) : p.earns === 'fee' ? 0 : p.r;

// ---- formatting ----
const fmtCache = {};
function cur(v, d) {
  const c = agency().currency, k = c + d; let f = fmtCache[k];
  if (!f) { try { f = new Intl.NumberFormat('en-US', { style: 'currency', currency: c, minimumFractionDigits: d, maximumFractionDigits: d }); } catch { f = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: d, maximumFractionDigits: d }); } fmtCache[k] = f; }
  return f.format(Math.abs(v) < 0.005 ? 0 : v).replace('-', '−');
}
const fm = v => cur(v, S.cents ? 2 : 0), fm2 = v => cur(v, 2);
const fmK = v => Math.abs(v) >= 1e4 ? cur(v / 1e3, 0) + 'K' : cur(v, 0);
const fp = v => v == null || !Number.isFinite(v) ? '–' : (Math.round(v * 10) / 10).toFixed(1).replace('-', '−') + '%';
const fd = (s, o = { day: 'numeric', month: 'short', year: 'numeric' }) => isDate(s) ? toDate(s).toLocaleDateString('en-US', o) : '–';
const fdShort = s => fd(s, { day: 'numeric', month: 'short' });
const ftime = s => isDate(s) && s.length > 11 ? toDate(s).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '';
const many = (n, one, more = one + 's') => n.toLocaleString('en-US') + ' ' + (n === 1 ? one : more);
const dayBox = s => H`<span class="day">${isDate(s) ? H`<b>${+s.slice(8, 10)}</b><span>${fd(s, { month: 'short', year: s.slice(0, 4) === today().slice(0, 4) ? undefined : '2-digit' })}</span>` : H`<b>–</b><span>No date</span>`}</span>`;

const PAY = { quote: ['Quote', '', 'file-text'], paid: ['Paid', 'good', 'circle-check'], part: ['Part paid', '', 'clock'], open: ['Not paid yet', '', 'clock'], overdue: ['Overdue', 'bad', 'circle-alert'], refund: ['Refund due', 'warn', 'rotate-ccw'] };
const STAGE = { quote: ['Quote', '', 'file-text'], confirmed: ['Confirmed', '', 'circle-check'], ticketed: ['Ticketed', '', 'ticket'], away: ['Travelling now', 'warn', 'plane'], travelled: ['Travelled', '', 'map-pinned'], cancelled: ['Cancelled', 'bad', 'circle-x'] };
const pill = ([n, c, i]) => H`<span class="pill ${c}">${icon(i)}${n}</span>`;

// ---- the store: writes go to the page at once, then to the saved books, one at a time per document ----
let db = null; const lanes = new Map();
function retotal() { S.cents = bookings().some(b => (b.items || []).some(it => num(it.cost) % 1 || num(it.sell) % 1 || num(it.qty) % 1) || (b.payments || []).some(p => num(p.amount) % 1) || money(b).due % 1); }
function localPut(col, id, data) { if (col === 'agency') DB.agency = data; else if (data) DB[col].set(id, { ...data, id }); else DB[col].delete(id); retotal(); }
function save(col, id, data) {
  localPut(col, id, data);
  if (S.mode !== 'live' || !db) return Promise.resolve(true);
  const path = col + '/' + id, run = async () => {
    const go = () => data ? db.doc(path).set(data) : db.doc(path).delete();
    try { await go(); return true; } catch (e) {
      if (e?.code === 'unavailable') { await new Promise(r => setTimeout(r, 600 + Math.random() * 900)); try { await go(); return true; } catch (e2) { e = e2; } }
      toast(e?.code === 'quota_exceeded' ? 'Not saved: the storage for these books is full.' : e?.code === 'invalid_argument' ? 'Not saved: you can look at these books but not change them.' : 'Not saved. Check your connection, then save again.'); return false;
    }
  };
  const p = (lanes.get(path) || Promise.resolve()).then(run); lanes.set(path, p); return p;
}
function removeWithUndo(col, id, what) {
  const old = DB[col].get(id); save(col, id, null); render();
  toast(what + ' deleted', 'Undo', () => { save(col, id, clone(old)); render(); });
}

// ---- toasts, tooltip, dialogs ----
function toast(text, act, fn) {
  const d = document.createElement('div'); d.append(text);
  if (act) { const b = document.createElement('button'); b.textContent = act; b.onclick = () => { d.remove(); fn(); }; d.append(b); }
  while ($('toasts').children.length > 1) $('toasts').firstChild.remove();
  $('toasts').append(d); setTimeout(() => d.remove(), act ? 9000 : 4500);
}
const tipBox = $('tip');
function showTip(t, x, y) {
  const [a, ...rest] = t.split('\n'), b = document.createElement('b'); b.textContent = a; tipBox.replaceChildren(b, rest.join('\n')); tipBox.hidden = false;
  const w = tipBox.offsetWidth, h = tipBox.offsetHeight;
  tipBox.style.left = Math.max(8, Math.min(innerWidth - w - 8, x + 14)) + 'px'; tipBox.style.top = (y - h - 14 < 6 ? y + 18 : y - h - 14) + 'px';
}
document.addEventListener('pointermove', e => { const t = e.target.closest?.('[data-tip]'); t ? showTip(t.dataset.tip, e.clientX, e.clientY) : tipBox.hidden = true; });
document.addEventListener('focusin', e => { const t = e.target.closest?.('[data-tip]'); if (t && t.matches(':focus-visible')) { const r = t.getBoundingClientRect(); showTip(t.dataset.tip, r.left + r.width / 2, r.top); } });
document.addEventListener('focusout', () => { tipBox.hidden = true; });
document.addEventListener('scroll', () => { tipBox.hidden = true; }, true);

const DLG = {}; // name -> function returning markup; filled by the views
function openDlg(name, arg, values) {
  S.dlg = { name, arg }; const d = $('dlg'); put(d, DLG[name](arg)); if (!d.open) d.showModal();
  if (values) for (const [k, v] of values) { const el = d.querySelector(`[name="${CSS.escape(k)}"]`); if (el) el.type === 'checkbox' ? el.checked = v : el.value = v; }
  (d.querySelector('[autofocus]') || d.querySelector('input,select,textarea'))?.focus();
}
const closeDlg = () => { if ($('dlg').open) $('dlg').close(); };
$('dlg').addEventListener('close', () => { S.dlg = null; put($('dlg'), ''); });
$('dlg').addEventListener('click', e => { if (e.target === $('dlg')) closeDlg(); });
const dlgHead = t => H`<div class="hdr"><h2>${t}</h2><button type="button" class="ic" data-a="closeDlg" aria-label="Close">${icon('x')}</button></div>`;

// ---- form fields ----
// fld('Label', 'name', value, {w: 6, type: 'date', opts: [[v, n]], ...})
function fld(label, name, value, o = {}) {
  const at = o.path ? H` data-p="${name}"` : H` name="${name}"`, id = 'f-' + name.replace(/\W/g, '-');
  const common = H` id="${id}"${at}${o.req ? H` required` : ''}${o.ph ? H` placeholder="${o.ph}"` : ''}${o.list ? H` list="${o.list}" autocomplete="off"` : ''}${o.focus ? H` autofocus` : ''}`;
  const v = value ?? '';
  const box = o.opts ? H`<select${common}>${o.opts.map(([k, n]) => H`<option value="${k}"${String(k) === String(v) ? H` selected` : ''}>${n}</option>`)}</select>`
    : o.type === 'area' ? H`<textarea${common}>${v}</textarea>`
      : o.type === 'money' ? H`<input type="text" inputmode="decimal"${common} value="${v}">`
        : H`<input type="${o.type || 'text'}"${common} value="${v}">`;
  return H`<label class="f w${o.w || 6}"><span>${label}</span>${box}${o.hint ? H`<small${o.hintId ? H` id="${o.hintId}"` : ''}>${o.hint}</small>` : ''}</label>`;
}

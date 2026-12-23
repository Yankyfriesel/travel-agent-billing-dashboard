// Money, dates and totals. No page code in here, so every number on every screen
// comes from the same few functions.

const num = v => { const n = typeof v === 'number' ? v : parseFloat(String(v ?? '').replace(/[^\d.\-]/g, '')); return Number.isFinite(n) ? n : 0; };
const r2 = n => Math.round((n + Number.EPSILON * Math.sign(n)) * 100) / 100;
const pct = (a, b) => b ? a / b * 100 : null;

// ---- dates: always local 'YYYY-MM-DD' strings, compared as text ----
const p2 = n => String(n).padStart(2, '0');
const ymd = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
const today = () => ymd(new Date());
const toDate = s => new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10), +(s.slice(11, 13) || 0), +(s.slice(14, 16) || 0));
const addDays = (s, n) => { const d = toDate(s.slice(0, 10)); d.setDate(d.getDate() + n); return ymd(d); };
const daysBetween = (a, b) => Math.round((Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10)) - Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10))) / 864e5);
const monthEnd = s => ymd(new Date(+s.slice(0, 4), +s.slice(5, 7), 0));
const addMonths = (s, n) => {
  const y = +s.slice(0, 4), m = +s.slice(5, 7) - 1 + n, last = new Date(y, m + 1, 0).getDate();
  const wasEnd = s === monthEnd(s);
  return ymd(new Date(y, m, wasEnd ? last : Math.min(+s.slice(8, 10), last)));
};
const isDate = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d/.test(s);

// ---- pricing ----
// A line stores cost and selling price per unit, plus the usual markup for that product.
const FEES = new Set(PRODUCTS.filter(p => p.earns === 'fee').map(p => p.k));
const markupFromCommission = c => c >= 100 ? 0 : c / (100 - c) * 100;
const lineMoney = it => {
  const q = it.qty === '' || it.qty == null ? 1 : num(it.qty);
  const cost = r2(q * num(it.cost)), sell = r2(q * num(it.sell));
  return { cost, sell, profit: r2(sell - cost), margin: pct(sell - cost, sell), markup: pct(sell - cost, cost) };
};
// Change one price field and let the others follow. `keep` remembers which side was typed last.
function reprice(it, field, raw) {
  const v = num(raw);
  if (field === 'cost') {
    it.cost = raw === '' ? '' : v;
    if (it.keep !== 'sell' && num(it.rate) >= 0) it.sell = raw === '' ? '' : r2(v * (1 + num(it.rate) / 100));
    it.keep = it.keep === 'sell' ? 'both' : it.keep || 'cost';
    if (it.keep === 'both') it.rate = v ? pct(num(it.sell) - v, v) : it.rate;
  } else if (field === 'sell') {
    it.sell = raw === '' ? '' : v;
    if (!it.keep && !FEES.has(it.kind)) { it.cost = raw === '' ? '' : r2(v / (1 + num(it.rate) / 100)); it.keep = 'sell'; }
    else if (it.keep !== 'sell') { it.keep = 'both'; if (num(it.cost)) it.rate = pct(v - num(it.cost), num(it.cost)); }
    else it.cost = raw === '' ? '' : r2(v / (1 + num(it.rate) / 100));
  } else if (field === 'markup') {
    it.rate = v;
    if (it.keep === 'sell') it.cost = r2(num(it.sell) / (1 + v / 100));
    else { it.sell = r2(num(it.cost) * (1 + v / 100)); it.keep = 'cost'; }
  } else if (field === 'margin') {
    const c = Math.min(v, 99.9); it.rate = markupFromCommission(c);
    if (it.keep === 'cost' || !num(it.sell)) { it.sell = r2(num(it.cost) / (1 - c / 100)); it.keep = 'cost'; }
    else { it.cost = r2(num(it.sell) * (1 - c / 100)); it.keep = 'sell'; }
  }
  return it;
}

// A cancelled booking counts only its cancellation fees. A quote counts nowhere until confirmed.
const liveItems = b => (b.items || []).filter(it => b.status !== 'cancelled' || it.kind === 'cancelfee');
const isSale = b => b.status !== 'quote';
function money(b) {
  let cost = 0, sell = 0, tax = 0, owed = 0;
  for (const it of liveItems(b)) {
    const m = lineMoney(it); cost += m.cost; sell += m.sell;
    if (it.taxable) tax += r2(m.sell * num(b.taxRate) / 100);
    if (!it.paidOut) owed += m.cost;
  }
  cost = r2(cost); sell = r2(sell); tax = r2(tax);
  const paid = r2((b.payments || []).reduce((a, p) => a + num(p.amount), 0));
  const due = r2(sell + tax);
  return { cost, sell, tax, due, paid, balance: r2(due - paid), owed: isSale(b) ? r2(owed) : 0, profit: r2(sell - cost), margin: pct(sell - cost, sell), markup: pct(sell - cost, cost) };
}
function payState(b, m = money(b), t = today()) {
  if (b.status === 'quote') return 'quote';
  if (m.balance < -0.004) return 'refund';
  if (m.balance < 0.005) return 'paid';
  if (b.dueOn && b.dueOn < t) return 'overdue';
  return m.paid > 0 ? 'part' : 'open';
}
function stage(b, t = today()) {
  if (b.status === 'confirmed' || b.status === 'ticketed') {
    const end = b.returnOn || b.departOn;
    if (end && end < t) return 'travelled';
    if (b.departOn && b.departOn <= t) return 'away';
  }
  return b.status || 'quote';
}
const segsOf = b => liveItems(b).filter(it => it.kind === 'flight').flatMap(it => (it.segs || []).map(s => ({ s, it, b })));
const suppliersOf = b => liveItems(b).filter(it => num(it.cost) > 0 && !it.paidOut).map(it => ({ it, b, cost: lineMoney(it).cost, due: it.due || b.departOn || '' }));

// ---- totals over many bookings ----
const sum = rows => {
  const t = { n: 0, pax: 0, cost: 0, sell: 0, profit: 0 };
  for (const b of rows) { const m = money(b); t.n++; t.pax += num(b.pax); t.cost += m.cost; t.sell += m.sell; }
  t.cost = r2(t.cost); t.sell = r2(t.sell); t.profit = r2(t.sell - t.cost); t.margin = pct(t.profit, t.sell); t.markup = pct(t.profit, t.cost);
  return t;
};
function breakdown(rows, keyOf) {
  const g = new Map();
  for (const b of rows) for (const it of liveItems(b)) {
    const k = keyOf(b, it), m = lineMoney(it);
    const r = g.get(k) || g.set(k, { k, n: 0, cost: 0, sell: 0, trips: new Set() }).get(k);
    r.n++; r.cost += m.cost; r.sell += m.sell; r.trips.add(b.id);
  }
  return [...g.values()].map(r => ({ ...r, cost: r2(r.cost), sell: r2(r.sell), profit: r2(r.sell - r.cost), margin: pct(r.sell - r.cost, r.sell), trips: r.trips.size }))
    .sort((a, b) => b.profit - a.profit || b.sell - a.sell);
}

// ---- periods ----
const PERIODS = [['month', 'This month'], ['quarter', 'This quarter'], ['year', 'This year'], ['y12', 'Last 12 months'], ['all', 'All time'], ['custom', 'Dates']];
function periodRange(p, basis, custom = {}, t = today()) {
  const m1 = t.slice(0, 8) + '01'; let a, b, back;
  if (p === 'month') { a = m1; b = monthEnd(t); back = 1; }
  else if (p === 'quarter') { a = addMonths(m1, -((+t.slice(5, 7) - 1) % 3)); b = monthEnd(addMonths(a, 2)); back = 3; }
  else if (p === 'year') { a = t.slice(0, 4) + '-01-01'; b = t.slice(0, 4) + '-12-31'; back = 12; }
  else if (p === 'y12') { a = addMonths(m1, -11); b = monthEnd(t); back = 12; }
  else if (p === 'custom' && (custom.a || custom.b)) {
    a = custom.a || '0000-01-01'; b = custom.b || '9999-12-31';
    if (!custom.a || !custom.b || a > b) return { a, b, prev: null };
    const len = daysBetween(a, b) + 1; return { a, b, prev: { a: addDays(a, -len), b: addDays(a, -1), label: tr('the {n} days before', { n: len }) } };
  } else return { a: '0000-01-01', b: '9999-12-31', prev: null };
  let cut = false;
  if (basis === 'booked' && b > t) { b = t; cut = true; }
  const label = p === 'month' ? tr(cut ? 'the same days last month' : 'last month') : p === 'quarter' ? tr(cut ? 'the same point last quarter' : 'last quarter') : p === 'year' ? tr(cut ? 'the same dates last year' : 'last year') : tr('the 12 months before');
  return { a, b, prev: { a: addMonths(a, -back), b: addMonths(b, -back), label } };
}
const basisDate = (b, basis) => (basis === 'travel' ? b.departOn : b.bookedOn) || '';
const inRange = (rows, basis, r) => rows.filter(b => { const d = basisDate(b, basis); return d ? d >= r.a && d <= r.b : r.a[0] === '0' && r.b[0] === '9'; });
function months12(rows, basis, r, t = today()) {
  let end = r.b[0] === '9' ? rows.reduce((m, b) => { const d = basisDate(b, basis); return d > m ? d : m; }, t) : r.b;
  if (basis === 'booked' && end > t) end = t;
  const last = end.slice(0, 7) + '-01', out = [];
  for (let i = 11; i >= 0; i--) { const a = addMonths(last, -i), b = monthEnd(a); out.push({ a, b, on: b >= r.a && a <= r.b, ...sum(inRange(rows, basis, { a, b })) }); }
  return out;
}

// ---- geography ----
const AIRPORTS = new Map(AIRPORT_ROWS.trim().split('\n').map(l => { const [c, n, cc, la, lo] = l.split('|'); return [c, { c, n, en: n, cc, la: +la, lo: +lo }]; }));
// `n` is the name in the chosen language, `en` stays English so both can be searched for.
const namePlaces = () => { for (const a of AIRPORTS.values()) a.n = LANG === 'he' && PLACES[a.c] || a.en; };
namePlaces();
const airport = c => AIRPORTS.get(String(c || '').trim().toUpperCase());
const RAD = Math.PI / 180;
function gcKm(a, b) {
  const h = Math.sin((b.la - a.la) * RAD / 2) ** 2 + Math.cos(a.la * RAD) * Math.cos(b.la * RAD) * Math.sin((b.lo - a.lo) * RAD / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
function gcPoints(a, b, n = 48) {
  const v = p => [Math.cos(p.la * RAD) * Math.cos(p.lo * RAD), Math.cos(p.la * RAD) * Math.sin(p.lo * RAD), Math.sin(p.la * RAD)];
  const A = v(a), B = v(b), w = Math.acos(Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2]))), s = Math.sin(w) || 1, out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, k1 = Math.sin((1 - t) * w) / s, k2 = Math.sin(t * w) / s, p = [0, 1, 2].map(j => A[j] * k1 + B[j] * k2);
    out.push([Math.atan2(p[1], p[0]) / RAD, Math.atan2(p[2], Math.hypot(p[0], p[1])) / RAD]);
  }
  return out;
}
// Where a trip goes: the first departure airport and the stop farthest from it.
function routeOf(b) {
  const s = segsOf(b).map(x => x.s); if (!s.length) return null;
  const from = airport(s[0].fr); if (!from) return null;
  let to = null, far = -1;
  for (const x of s) { const p = airport(x.to); if (p && p !== from) { const d = gcKm(from, p); if (d > far) { far = d; to = p; } } }
  return to ? { from, to, km: far } : null;
}
const isAbroad = b => segsOf(b).some(({ s }) => { const a = airport(s.fr), c = airport(s.to); return a && c && a.cc !== c.cc; });

// ---- still to sell: products that usually go with a trip but are missing from it ----
function gaps(b, t = today()) {
  if (stage(b, t) !== 'confirmed' && stage(b, t) !== 'ticketed') return [];
  if (!b.departOn || b.departOn < t) return [];
  const has = (...k) => b.items.some(it => k.includes(it.kind)), no = new Set(b.declined || []), out = [];
  const add = k => { if (!no.has(k)) out.push(k); };
  if (!has('insurance', 'cfar')) add('insurance');
  if (has('flight') && !has('transfer', 'chauffeur', 'car', 'rv')) add('transfer');
  if (has('car') && !has('excess')) add('excess');
  if (has('cruise') && !has('shore')) add('shore');
  if (has('flight') && !has('hotel', 'resort', 'villa', 'cruise', 'river', 'tour', 'yacht')) add('hotel');
  if (has('hotel', 'resort', 'villa') && !has('excursion', 'tour', 'park', 'event', 'active')) add('excursion');
  if (isAbroad(b) && !has('esim')) add('esim');
  return out;
}
function passportFlag(b, c) {
  if (!c || !isDate(c.passportExpiry) || !isAbroad(b)) return '';
  const end = b.returnOn || b.departOn; if (!end) return '';
  return c.passportExpiry < end ? 'expired' : c.passportExpiry < addMonths(end, 6) ? 'short' : '';
}

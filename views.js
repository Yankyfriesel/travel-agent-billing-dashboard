// The screens. Each view returns markup; charts are drawn afterwards by mount().

const sales = () => bookings().filter(isSale);
const rangeNow = () => periodRange(S.ui.period, S.ui.basis, { a: S.ui.a, b: S.ui.b });
const press = (on) => H` aria-pressed="${on ? 'true' : 'false'}"`;
const seg = (key, opts, cur) => H`<div class="seg" role="group">${opts.map(([k, n]) => H`<button id="sg-${key}-${k}" data-a="ui" data-x="${key}:${k}"${press(k === cur)}>${tr(n)}</button>`)}</div>`;
const V = {};

// ===== Dashboard =====
const KEYS = {
  product: ['Product', (b, it) => it.kind, k => product(k).n], client: ['Client', b => b.clientId || '', k => DB.clients.get(k)?.name || tr('No client')],
  supplier: ['Supplier', (b, it) => (it.supplier || '').trim(), k => k || tr('Your agency')], place: ['Destination', b => routeOf(b)?.to.c || '', k => k ? airport(k).n : tr('No flight on the trip')],
  agent: ['Agent', b => (b.agent || '').trim(), k => k || tr('Not set')],
};
const low = n => n[0].toLowerCase() + n.slice(1);
V.dashboard = () => {
  const u = S.ui, r = rangeNow(), rows = inRange(sales(), u.basis, r), t = sum(rows), p = r.prev && sum(inRange(sales(), u.basis, r.prev));
  const top = breakdown(rows, KEYS.product[1])[0], change = p && p.profit > 0 && t.n ? (t.profit - p.profit) / p.profit * 100 : null;
  const span = tr(u.period === 'custom' ? 'your dates' : PERIODS.find(x => x[0] === u.period)[1].toLowerCase());
  const fresh = !bookings().length, title = fresh ? tr('Your books are open') : !t.n ? tr('No sales in these dates') : change == null ? tr('Your top earner is {x}', { x: low(product(top.k).n) }) : Math.abs(change) < 1 ? tr('Profit is level with {p}', { p: r.prev.label }) : tr(change > 0 ? 'Profit is up {n}% on {p}' : 'Profit is down {n}% on {p}', { n: Math.round(Math.abs(change)), p: r.prev.label });
  const lead = fresh ? tr('Add your first booking and its route, cost and profit appear here.') : !t.n ? tr('Pick a longer period, or switch between booking date and travel date.') : t.profit <= 0 ? tr('Your costs are as high as your selling prices here. Check the lines below that show a loss.') : tr(change == null ? '{m} so far, or {n}% of the profit in these dates.' : 'Your top earner is {x}: {m}, or {n}% of the profit.', { m: fm(top.profit), n: Math.round(top.profit / t.profit * 100), x: low(product(top.k).n) });
  return H`<section class="sky hero ${S.flown ? '' : 'fresh'}"><svg class="map" id="map" role="group" aria-label="Map of routes sold"></svg>
    <div><h1>${title}</h1><p class="lead">${lead}</p>${fresh ? '' : H`
      <div class="chips" role="group" aria-label="Period">${PERIODS.map(([k, n]) => H`<button id="per-${k}" data-a="ui" data-x="period:${k}"${press(k === u.period)}>${tr(n)}</button>`)}</div>
      ${u.period === 'custom' ? H`<div class="dates"><input type="date" id="ui-a" data-ui="a" value="${u.a}" aria-label="First date"> to <input type="date" id="ui-b" data-ui="b" value="${u.b}" aria-label="Last date"></div>` : ''}
      <div class="row" style="margin-top:10px">${seg('basis', [['booked', 'By booking date'], ['travel', 'By travel date']], u.basis)}</div>`}
    </div><div class="gapmap"></div>
    <div class="shade"><div class="tk main-tk">
      <div class="mn"><div><span>Total selling price</span><b class="big">${fm(t.sell)}</b></div><div><span>Total cost price</span><b class="big">${fm(t.cost)}</b></div>
        ${barcode(rows)}
        <p class="under">${many(t.n, 'booking')}, ${many(t.pax, 'traveller')}, ${span}.${t.n ? ' ' + tr('An average booking sells for {x}.', { x: fm(r2(t.sell / t.n)) }) : ''}</p></div>
      <div class="st"><span>Profit, the difference</span><b class="big">${fm(t.profit)}</b>${t.margin == null ? H`<p style="margin-top:9px">Your profit % shows here</p>` : H`<p style="margin-top:9px"><b>${fp(t.margin)}</b> of the selling price</p>${t.markup == null ? '' : H`<p class="mute sm">${fp(t.markup)} on top of the cost price</p>`}`}</div>
    </div></div></section>
  <main class="dash">${fresh ? setup() : H`
    <div class="cols"><section class="sec"><div class="hdr"><div><h2>Selling price, month by month</h2><p>${tr(u.basis === 'travel' ? 'By travel date' : 'By booking date')}. The full column is what clients pay you.</p></div>
      <div class="lg"><span><i style="--c:var(--gain)"></i>Profit</span><span><i style="--c:var(--cost)"></i>Cost price</span></div></div>
      <div class="chart" id="months"></div>${monthTable(rows, r)}</section>
      <section class="sec"><h2>Money still to move</h2>${oweBlock()}</section></div>
    ${breakBlock(rows, t)}
    <div class="cols even"><section class="sec"><div class="hdr"><h2>Next departures</h2><a class="link sm" href="#flights">All flights</a></div>${departures()}</section>
      <section class="sec"><div class="hdr"><div><h2>Still to sell</h2><p>Trips leaving soon that are missing something clients usually need.</p></div></div>${toSell()}</section></div>`}
  </main>`;
};
const setup = () => H`<section class="sec"><h2>Set up in a few minutes</h2><div class="steps">
  <article>${icon('receipt')}<h3>Put your name on invoices</h3><p>Agency name, currency, tax, and how clients pay you.</p><a class="btn lt" href="#agency">${tr(agency().name ? 'Edit agency details' : 'Add agency details')}</a></article>
  <article>${icon('users')}<h3>Bring in your clients</h3><p>Import a spreadsheet, or add people as they book.</p><button class="btn lt" data-a="dlg" data-x="importc">Import a list</button></article>
  <article>${icon('ticket')}<h3>Add your first booking</h3><p>Type it in, or paste an airline or hotel confirmation.</p><span class="acts"><button class="btn go" data-a="newBooking">New booking</button><button class="btn lt" data-a="dlg" data-x="paste">Paste one</button></span></article></div></section>`;

// One bar per booking, thicker for more profit; past 70 bookings, one bar per month.
function barcode(rows) {
  const by = rows.length <= 70, list = by ? [...rows].sort((a, b) => a.bookedOn < b.bookedOn ? -1 : 1).map(b => ({ n: b.title || tr('Trip'), v: money(b).profit, id: b.id })) : months12(sales(), S.ui.basis, rangeNow()).map(m => ({ n: fd(m.a, { month: 'long', year: 'numeric' }), v: m.profit }));
  if (list.length < 4) return H`<div></div>`;
  const max = Math.max(...list.map(x => x.v), 1);
  return H`<div class="codebar" aria-label="Profit per booking">${list.map(x => H`<button data-a="open" data-x="${x.id || ''}" style="width:${(2 + Math.max(0, x.v) / max * 11).toFixed(1)}px" data-tip="${x.n}\nProfit ${fm(x.v)}" aria-label="${x.n}, profit ${fm(x.v)}"></button>`)}</div>`;
}
function monthTable(rows, r) {
  const ms = months12(sales(), S.ui.basis, r);
  return H`<details id="mt"><summary>Show these months as a table</summary><div class="scroll"><table><thead><tr><th>Month</th><th class="r">Cost price</th><th class="r">Selling price</th><th class="r">Profit</th><th class="r">Profit %</th></tr></thead><tbody>${ms.map(m => H`<tr><td>${fd(m.a, { month: 'short', year: 'numeric' })}</td><td class="r">${fm(m.cost)}</td><td class="r">${fm(m.sell)}</td><td class="r">${fm(m.profit)}</td><td class="r">${fp(m.margin)}</td></tr>`)}</tbody></table></div></details>`;
}
function owing() {
  const t = today(), a = { now: 0, d30: 0, d60: 0, more: 0, total: 0, late: 0, n: 0, refund: 0 };
  for (const b of sales()) {
    const m = money(b); if (m.balance < -0.004) a.refund += -m.balance; if (m.balance < 0.005) continue;
    a.total += m.balance; a.n++; const late = b.dueOn ? daysBetween(b.dueOn, t) : 0;
    a[late <= 0 ? 'now' : late <= 30 ? 'd30' : late <= 60 ? 'd60' : 'more'] += m.balance; if (late > 0) a.late += m.balance;
  }
  const bills = sales().flatMap(suppliersOf), s = { total: 0, soon: 0, late: 0, n: bills.length, soonN: 0 };
  for (const x of bills) { s.total += x.cost; if (x.due && x.due < t) s.late += x.cost; else if (x.due && x.due <= addDays(t, 14)) { s.soon += x.cost; s.soonN++; } }
  return { a, s };
}
function oweBlock() {
  const { a, s } = owing(), mx = Math.max(a.now, a.d30, a.d60, a.more, 1), my = Math.max(s.total, 1);
  const bar = (n, v, m, late) => H`<span>${tr(n)}</span><i class="${late ? 'late' : ''}" style="width:${v ? Math.max(1, v / m * 100) : 0}%"></i><span class="num b">${fm(v)}</span>`;
  return H`<div class="owe"><h3>Clients owe you</h3><b class="big">${fm(a.total)}</b><div class="age">${bar('Not due yet', a.now, mx)}${bar('1–30 days late', a.d30, mx, 1)}${bar('31–60 days late', a.d60, mx, 1)}${bar('Over 60 days', a.more, mx, 1)}</div></div>
  <div class="owe"><h3>You owe suppliers</h3><b class="big">${fm(s.total)}</b><div class="age">${bar('Past due', s.late, my, 1)}${bar('Due in 14 days', s.soon, my)}${bar('Later', r2(s.total - s.late - s.soon), my)}</div></div>
  <div class="row"><a class="btn lt" href="#billing">Open billing</a><span class="sm mute">Every open booking, whatever the period.</span></div>`;
}
function breakBlock(rows, t) {
  const by = KEYS[S.ui.by] ? S.ui.by : 'product', [head, key, name] = KEYS[by], g = breakdown(rows, key), mx = Math.max(...g.map(x => Math.abs(x.profit)), 1), cap = 14, show = g.slice(0, cap), rest = g.slice(cap);
  const line = (n, x, ic) => H`<tr><td><span class="pn">${ic || ''}${n}</span></td><td class="r">${x.n}</td><td class="r" data-l="Cost price">${fm(x.cost)}</td><td class="r" data-l="Selling price">${fm(x.sell)}</td><td class="r b">${fm(x.profit)}</td><td class="r" data-l="Profit %">${fp(x.margin)}</td><td class="barcell"><div class="bar ${x.profit < 0 ? 'neg' : ''}" style="width:${Math.abs(x.profit) / mx * 100}%"></div></td></tr>`;
  const other = rest.reduce((a, x) => ({ n: a.n + x.n, cost: r2(a.cost + x.cost), sell: r2(a.sell + x.sell), profit: r2(a.profit + x.profit) }), { n: 0, cost: 0, sell: 0, profit: 0 }); other.margin = pct(other.profit, other.sell);
  const lines = g.reduce((a, x) => a + x.n, 0);
  return H`<section class="sec"><div class="hdr"><h2>Where the profit comes from</h2>${seg('by', Object.entries(KEYS).map(([k, v]) => [k, v[0]]), by)}</div>
  ${g.length ? H`<table class="prod"><thead><tr><th>${tr(head)}</th><th class="r">Lines sold</th><th class="r">Cost price</th><th class="r">Selling price</th><th class="r">Profit</th><th class="r">Profit %</th><th class="barcell">Profit compared</th></tr></thead>
  <tbody>${show.map(x => line(name(x.k), x, by === 'product' ? icon(product(x.k).i) : ''))}${rest.length ? line(tr('{n} more', { n: rest.length }), other) : ''}</tbody>
  <tfoot><tr><td>Total</td><td class="r">${lines}</td><td class="r" data-l="Cost price">${fm(t.cost)}</td><td class="r" data-l="Selling price">${fm(t.sell)}</td><td class="r">${fm(t.profit)}</td><td class="r" data-l="Profit %">${fp(t.margin)}</td><td class="barcell"></td></tr></tfoot></table>` : H`<p class="mute">Nothing sold in these dates yet.</p>`}</section>`;
}
function flags(b) {
  const m = money(b), st = payState(b, m), pf = passportFlag(b, clientOf(b)), out = [];
  if (st === 'overdue') out.push([tr('Owes {x}', { x: fm(m.balance) }), 'bad', 'circle-alert']); else if (m.balance > 0.004) out.push([tr('Owes {x}', { x: fm(m.balance) }), '', 'clock']);
  if (pf) out.push([pf === 'expired' ? 'Passport expires before return' : 'Passport under 6 months', 'warn', 'id-card']);
  return out;
}
const codes = r => r ? H`<span class="code">${r.from.c}${icon('arrow-right')}${r.to.c}</span>` : '';
function departures() {
  const t = today(), next = sales().filter(b => b.status !== 'cancelled' && b.departOn >= t).sort((a, b) => a.departOn < b.departOn ? -1 : 1).slice(0, 5);
  if (!next.length) return H`<p class="mute">Nobody is due to leave. Confirmed trips show here by date.</p>`;
  return H`<div class="board">${next.map(b => H`<button data-a="open" data-x="${b.id}">${dayBox(b.departOn)}<span><span class="b">${tname(b)}</span><br><span class="mute sm">${cname(b)}</span>${flags(b).length ? H`<span class="meta">${flags(b).map(pill)}</span>` : ''}</span>${codes(routeOf(b)) || H`<span></span>`}</button>`)}</div>`;
}
function openGaps() {
  const t = today(), g = new Map();
  for (const b of bookings()) if (b.departOn && b.departOn <= addDays(t, 120)) for (const k of gaps(b, t)) (g.get(k) || g.set(k, []).get(k)).push(b);
  const past = new Map(breakdown(sales(), KEYS.product[1]).map(x => [x.k, x]));
  return [...g].map(([k, list]) => { const h = past.get(k), avg = h && h.trips >= 3 ? h.profit / h.trips : null; return { k, list: list.sort((a, b) => a.departOn < b.departOn ? -1 : 1), avg, est: avg == null ? null : avg * list.length }; }).sort((a, b) => (b.est ?? 0) - (a.est ?? 0));
}
function toSell() {
  const g = openGaps(); if (!g.length) return H`<p class="mute">Every trip in the next 120 days has cover, transfers and the rest.</p>`;
  const pot = g.reduce((a, x) => a + (x.est || 0), 0);
  return H`${pot >= 1 ? H`<div class="pot"><b class="big">${cur(pot, 0)}</b><span>more profit if they all say yes, going by what you usually make</span></div>` : ''}<div>${g.slice(0, 6).map(x => H`<div class="gap">${icon(product(x.k).i)}<div><b>${product(x.k).n}</b><div class="mute sm">Missing on ${many(x.list.length, 'trip')}${x.avg == null ? '' : '. ' + tr('You make about {x} on a trip that has it.', { x: cur(x.avg, 0) })}</div></div><button class="btn lt s" data-a="gaps" data-x="${x.k}">See trips</button></div>`)}</div>`;
}
DLG.gaps = k => { const g = openGaps().find(x => x.k === k); return H`<div class="in">${dlgHead(product(k).n)}<p>${product(k).w || ''}</p><div class="board">${(g?.list || []).map(b => H`<div>${dayBox(b.departOn)}<span><b>${tname(b)}</b><br><span class="mute sm">${cname(b)}, ${many(num(b.pax), 'traveller')}</span></span><span class="acts"><button class="btn s" data-a="addTo" data-x="${b.id}:${k}">Add it</button><button class="btn s lt" data-a="decline" data-x="${b.id}:${k}">Client declined</button></span></div>`)}</div></div>`; };

// ===== Bookings =====
const SORTS = { departs: ['Next to leave', (a, b) => { const t = today(), x = a.departOn || '9', y = b.departOn || '9', u = x >= t, v = y >= t; return u !== v ? (u ? -1 : 1) : x === y ? 0 : (x < y) === u ? -1 : 1; }], booked: ['Newest booking', (a, b) => b.bookedOn < a.bookedOn ? -1 : 1], profit: ['Highest profit', (a, b) => money(b).profit - money(a).profit], margin: ['Lowest profit %', (a, b) => (money(a).margin ?? 999) - (money(b).margin ?? 999)], owes: ['Largest balance', (a, b) => money(b).balance - money(a).balance] };
const hay = b => [b.title, b.ref, cname(b), b.agent, b.invoiceNo ? agency().prefix + b.invoiceNo : '', ...(b.items || []).flatMap(it => [it.desc, it.supplier, it.conf, product(it.kind).n, ...(it.segs || []).flatMap(s => [s.fr, s.to, airport(s.fr)?.n, airport(s.to)?.n, airport(s.fr)?.en, airport(s.to)?.en, s.al + s.no])])].join(' ').toLowerCase();
const match = (text, q) => q.toLowerCase().split(/\s+/).filter(Boolean).every(w => text.includes(w));
const isLeavingSoon = b => b.departOn >= today();
const BF = [['', 'All'], ['quote', 'Quotes'], ['up', 'Upcoming'], ['travelled', 'Travelled#list'], ['owes', 'Money owed'], ['cancelled', 'Cancelled#list']];
const bookingRows = () => bookings().filter(b => { const f = S.ui.st, s = stage(b); return !f || (f === 'up' ? s === 'confirmed' || s === 'ticketed' || s === 'away' : f === 'owes' ? isSale(b) && money(b).balance > 0.004 : s === f); }).filter(b => match(hay(b), S.ui.q)).sort((SORTS[S.ui.sort] || SORTS.departs)[1]);
const figs = l => H`<div class="figs">${l.map(([n, v]) => H`<div><span>${tr(n)}</span><b>${v}</b></div>`)}</div>`;
const more = n => n > S.ui.more ? H`<button class="btn lt" data-a="more">Show ${Math.min(60, n - S.ui.more)} more of ${n}</button>` : '';
V.bookings = () => {
  const u = S.ui, all = bookingRows(), rows = all.slice(0, u.more), qs = u.st === 'quote' ? 0 : all.filter(b => !isSale(b)).length, t = sum(qs ? all.filter(isSale) : all);
  return H`<section class="sky hd"><h1>Bookings</h1><div class="acts"><button class="btn lt" data-a="dlg" data-x="paste">${icon('sparkles')}Paste a confirmation</button><button class="btn lt" data-a="csvLines">${icon('download')}Export</button></div>
    ${figs([['Bookings shown', all.length], ['Selling price', fm(t.sell)], ['Cost price', fm(t.cost)], ['Profit', fm(t.profit)], ['Profit %', fp(t.margin)], ...(qs ? [['Quotes, not in the totals', qs]] : [])])}</section>
  <main style="gap:20px"><div class="tool"><label class="find">${icon('search')}<input id="ui-q" data-ui="q" type="search" dir="auto" value="${u.q}" placeholder="Client, trip, flight, airport, reference" aria-label="Search bookings"></label>
    <select id="ui-sort" data-ui="sort" aria-label="Sort by">${Object.entries(SORTS).map(([k, v]) => H`<option value="${k}"${k === u.sort ? H` selected` : ''}>${tr(v[0])}</option>`)}</select>${seg('look', [['tickets', 'Tickets'], ['table', 'Table']], u.look)}</div>
    <div class="chips" role="group" aria-label="Show">${BF.map(([k, n]) => H`<button id="st-${k}" data-a="ui" data-x="st:${k}"${press(k === u.st)}>${tr(n)}</button>`)}</div>
    ${!all.length ? emptyBookings() : u.look === 'table' ? bookingTable(rows, t) : H`<div class="list">${rows.map(ticket)}</div>`}${more(all.length)}</main>`;
};
const emptyBookings = () => bookings().length ? H`<div class="empty"><h2>Nothing matches</h2><p>Try fewer words, or choose All.</p><button class="btn" data-a="clearFind">Clear search</button></div>`
  : H`<div class="empty"><h2>No bookings yet</h2><p>A booking holds the client, the flights, everything else you sold with the trip, and what each part cost you.</p><div class="acts"><button class="btn go" data-a="newBooking">${icon('plus')}New booking</button><button class="btn lt" data-a="dlg" data-x="paste">${icon('sparkles')}Paste a confirmation</button></div></div>`;
function ticket(b) {
  const m = money(b), st = stage(b), kinds = [...new Set((b.items || []).map(it => it.kind))];
  return H`<button class="tk bk" data-a="open" data-x="${b.id}"><span class="mn">${dayBox(b.departOn)}<span><span class="t">${tname(b)}</span><br><span class="mute sm">${cname(b)}, ${many(num(b.pax) || 1, 'traveller')}, <span class="nw">${b.ref}</span></span>
    <span class="icons">${kinds.slice(0, 9).map(k => H`<span title="${product(k).n}">${icon(product(k).i)}</span>`)}</span></span>
    <span class="rt">${codes(routeOf(b))}<span class="meta">${pill(STAGE[st])}${st === 'quote' ? '' : pill(PAY[payState(b, m)])}</span></span></span>
    <span class="st"><span class="mute">Selling</span><b>${fm(m.sell)}</b><span class="mute">Cost</span><b>${fm(m.cost)}</b><span class="mute">Profit</span><b class="p">${fm(m.profit)}</b><span class="mute"></span><b>${fp(m.margin)}</b></span></button>`;
}
function bookingTable(rows, t) {
  return H`<div class="scroll"><table id="btable" class="stack"><thead><tr><th>Trip</th><th>Client</th><th>Departs</th><th>Status</th><th class="r">Cost price</th><th class="r">Selling price</th><th class="r">Profit</th><th class="r">Profit %</th><th class="r">Client owes</th></tr></thead><tbody>${rows.map(b => { const m = money(b); return H`<tr class="go" data-a="open" data-x="${b.id}"><td><b>${tname(b)}</b> <span class="mute sm nw">${b.ref}</span></td><td>${cname(b)}</td><td class="nw">${fd(b.departOn)}</td><td>${tr(STAGE[stage(b)][0])}</td><td class="r">${fm(m.cost)}</td><td class="r">${fm(m.sell)}</td><td class="r b">${fm(m.profit)}</td><td class="r">${fp(m.margin)}</td><td class="r">${isSale(b) ? fm(m.balance) : '–'}</td></tr>`; })}</tbody>
  <tfoot><tr><td>Total</td><td></td><td></td><td></td><td class="r">${fm(t.cost)}</td><td class="r">${fm(t.sell)}</td><td class="r">${fm(t.profit)}</td><td class="r">${fp(t.margin)}</td><td class="r"></td></tr></tfoot></table></div>`;
}

// ===== Booking editor =====
const QUICK = ['flight', 'hotel', 'insurance', 'transfer', 'excursion', 'car', 'esim', 'plan', 'ticketing'];
V.booking = () => {
  const d = S.draft, isNew = !DB.bookings.has(d.id), c = DB.clients.get(d.clientId), pf = passportFlag(d, c);
  return H`<section class="sky hd"><div><a class="link sm" href="#bookings">All bookings</a><h1 id="ed-title" style="margin-top:6px">${d.title || tr(isNew ? 'New booking' : 'Untitled trip')}</h1><p class="mute" style="margin-top:6px">${d.ref}, ${d.invoiceNo ? tr('invoice {x}', { x: agency().prefix + d.invoiceNo }) + ', ' : ''}${tr('booked {d}', { d: fd(d.bookedOn) })}</p></div>
    <div class="acts">${isNew ? '' : H`<button class="btn lt" data-a="invoice" data-x="${d.id}">${icon('receipt')}${docName(d)}</button><button class="btn lt" data-a="copyBooking">${icon('copy')}Duplicate</button>`}<button class="btn lt" data-a="dlg" data-x="paste">${icon('sparkles')}Paste a confirmation</button></div></section>
  <main><div class="ed"><div style="display:grid;gap:40px">
    <section class="sec"><h2>The trip</h2><div class="grid">
      <div class="w6 f"><span>Client</span><div class="row" style="flex-wrap:nowrap"><select id="f-clientId" data-p="clientId" aria-label="Client"><option value="">Choose a client</option>${clients().map(x => H`<option value="${x.id}"${x.id === d.clientId ? H` selected` : ''}>${x.name}</option>`)}</select><button class="ic" data-a="dlg" data-x="client:new" aria-label="Add a client" data-tip="Add a client">${icon('plus')}</button></div>${c?.prefs ? H`<small>${c.prefs}</small>` : ''}</div>
      ${fld('Trip name', 'title', d.title, { path: 1, w: 6, ph: 'Rome and the Amalfi Coast' })}
      ${fld('Departs', 'departOn', d.departOn, { path: 1, w: 3, type: 'date' })}${fld('Returns', 'returnOn', d.returnOn, { path: 1, w: 3, type: 'date' })}${fld('Travellers', 'pax', d.pax, { path: 1, w: 2, type: 'money' })}
      ${fld('Status', 'status', d.status, { path: 1, w: 4, opts: [['quote', 'Quote'], ['confirmed', 'Confirmed'], ['ticketed', 'Ticketed'], ['cancelled', 'Cancelled']] })}
      ${fld('Booked on', 'bookedOn', d.bookedOn, { path: 1, w: 3, type: 'date' })}${fld('Client pays by', 'dueOn', d.dueOn, { path: 1, w: 3, type: 'date' })}${fld('Agent', 'agent', d.agent, { path: 1, w: 6, list: 'dl-agent' })}
      ${fld('Private notes', 'notes', d.notes, { path: 1, w: 12, type: 'area', ph: 'Only you see this. It never prints on an invoice.' })}</div>
      ${pf ? H`<p>${pill([pf === 'expired' ? 'Passport expires before return' : 'Passport under 6 months', 'warn', 'id-card'])} ${c.name}’s passport runs out ${fd(c.passportExpiry)}. Many countries ask for six months after arrival.</p>` : ''}
      ${d.status === 'cancelled' ? H`<p>${pill(STAGE.cancelled)} Only cancellation fees count toward your totals now.</p>` : ''}</section>
    <section><div class="hdr" style="margin-bottom:16px"><div><h2>What you are selling</h2><p>Type the cost and the selling price fills in, or the other way round.</p></div></div>
      ${d.items.map(lineCard)}
      <div class="quick">${QUICK.map(k => H`<button data-a="addLine" data-x="${k}">${icon(product(k).i)}${product(k).n}</button>`)}<button data-a="dlg" data-x="pick">${icon('store')}Everything you can sell</button></div></section>
    <section class="sec"><div class="hdr"><h2>Client payments</h2><button class="btn lt" data-a="dlg" data-x="pay:draft">${icon('plus')}Add payment</button></div>${payList(d)}</section>
    ${isNew ? '' : H`<div><button class="btn no" data-a="delBooking" data-x="${d.id}">${icon('trash-2')}Delete this booking</button></div>`}
  </div><aside class="side"><div class="sumt" id="sumt">${sumCard(d)}</div>
    <button class="btn go" id="saveb" data-a="saveBooking">${tr(S.mode === 'demo' ? 'Keep in the sample' : 'Save booking')}</button><p class="sm mute" id="dirty">${S.dirty ? tr('You have changes that are not saved.') : isNew ? '' : tr('Saved.')}</p></aside></div>
    <div class="savebar"><span id="sumb">${sumBar(d)}</span><button class="btn go" data-a="saveBooking">Save</button></div></main>`;
};
const sumBar = d => { const m = money(d); return H`Profit <b>${fm2(m.profit)}</b><br><span class="sm mute">${fp(m.margin)} of ${fm2(m.sell)}</span>`; };
function sumCard(d) {
  const m = money(d), a = agency();
  return H`<span class="sm">Profit on this booking</span><b class="big">${fm2(m.profit)}</b><p style="margin-bottom:10px"><b>${fp(m.margin)}</b> of selling price, ${fp(m.markup)} on cost</p>
  <dl><dt>Selling price</dt><dd>${fm2(m.sell)}</dd><dt>Cost price</dt><dd>${fm2(m.cost)}</dd><hr>${m.tax ? H`<dt>${a.taxName} at ${num(d.taxRate)}%</dt><dd>${fm2(m.tax)}</dd>` : ''}<dt>Client pays</dt><dd>${fm2(m.due)}</dd><dt>Paid so far</dt><dd>${fm2(m.paid)}</dd><dt>${tr(m.balance < -0.004 ? 'Refund to client' : 'Client still owes')}</dt><dd>${fm2(Math.abs(m.balance))}</dd>${isSale(d) ? H`<dt>You still owe suppliers</dt><dd>${fm2(m.owed)}</dd>` : ''}</dl>`;
}
const lineOut = (it) => { const m = lineMoney(it); return H`<span>Cost <b>${fm2(m.cost)}</b></span><span>Selling <b>${fm2(m.sell)}</b></span><span>Profit <b>${fm2(m.profit)}</b></span><span class="mute">${fp(m.margin)}</span>`; };
const show = v => v === '' || v == null || !Number.isFinite(+v) ? '' : String(r2(+v));
function lineCard(it, i) {
  const p = product(it.kind), fee = p.earns === 'fee', P = 'items.' + i + '.', m = lineMoney(it), flight = it.kind === 'flight';
  const pf = (l, k, v, dis) => H`<label class="f"><span>${tr(l)}</span><input type="text" inputmode="decimal" dir="ltr" id="p-${i}-${k}" data-price="${i}:${k}" value="${show(v)}"${dis ? H` disabled` : ''}></label>`;
  return H`<div class="line"><div class="lh">${icon(p.i)}<h3>${p.n}</h3><button class="ic" data-a="copyLine" data-x="${i}" aria-label="Duplicate this line">${icon('copy')}</button><button class="ic" data-a="delLine" data-x="${i}" aria-label="Remove this line">${icon('trash-2')}</button></div>
    <div class="grid">${fld('Description on the invoice', P + 'desc', it.desc, { path: 1, w: fee ? 12 : 5 })}${fee ? '' : [fld('Supplier', P + 'supplier', it.supplier, { path: 1, w: 4, list: flight ? 'dl-al' : 'dl-sup' }), fld(flight ? 'Booking code (PNR)' : 'Confirmation no.', P + 'conf', it.conf, { path: 1, w: 3, ltr: 1 })]}
    ${flight ? [fld('Ticket numbers', P + 'ticket', it.ticket, { path: 1, w: 6, ltr: 1, ph: 'One per traveller' }), fld('Baggage', P + 'bags', it.bags, { path: 1, w: 6, ph: '1 checked bag each' })] : ''}</div>
    ${flight ? [(it.segs || []).map((s, j) => leg(s, i, j)), H`<div><button class="link sm" data-a="addLeg" data-x="${i}">Add a flight</button></div>`] : ''}
    <div class="price">${pf(flight ? 'Tickets' : 'Quantity', 'qty', it.qty ?? 1)}${pf('Cost each', 'cost', it.cost)}${pf('Selling each', 'sell', it.sell)}${fee && !num(it.cost) ? '' : [pf('Markup on cost %', 'markup', m.markup ?? it.rate), pf('Commission %', 'margin', m.margin ?? pct(num(it.rate), 100 + num(it.rate)))]}</div>
    <div class="foot"><div class="out" id="out-${i}">${lineOut(it)}</div>
    <div class="row">${num(it.cost) || !fee ? [H`<label class="ck"><input type="checkbox" id="po-${i}" data-p="${P}paidOut"${it.paidOut ? H` checked` : ''}>Supplier is paid</label>`, it.paidOut ? '' : H`<label class="ck">Pay supplier by <input type="date" id="pd-${i}" data-p="${P}due" value="${it.due || ''}" style="width:auto"></label>`] : ''}
    ${num(S.draft.taxRate) || it.taxable ? H`<label class="ck"><input type="checkbox" id="tx-${i}" data-p="${P}taxable"${it.taxable ? H` checked` : ''}>Charge ${agency().taxName}</label>` : ''}</div></div></div>`;
}
const legName = s => { const a = airport(s.fr), b = airport(s.to); return a && b ? tr('{a} to {b}', { a: a.n, b: b.n }) : tr('Flight'); };
const flightNo = s => `${s.al || ''} ${s.no || ''}`.trim();
function leg(s, i, j) {
  const P = `items.${i}.segs.${j}.`;
  return H`<div class="leg"><h4><span id="leg-${i}-${j}">${legName(s)}</span><button class="ic" data-a="delLeg" data-x="${i}:${j}" aria-label="Remove this flight">${icon('x')}</button></h4>
  ${fld('Airline', P + 'al', s.al, { path: 1, w: 2, list: 'dl-al', ltr: 1, ph: 'DL' })}${fld('Number', P + 'no', s.no, { path: 1, w: 2, ltr: 1, ph: '182' })}${fld('From', P + 'fr', s.fr, { path: 1, w: 2, list: 'dl-air', ltr: 1, ph: 'JFK' })}${fld('To', P + 'to', s.to, { path: 1, w: 2, list: 'dl-air', ltr: 1, ph: 'FCO' })}
  ${fld('Cabin', P + 'cls', s.cls, { path: 1, w: 4, opts: ['Economy', 'Premium', 'Business', 'First'].map(x => [x, x]) })}${fld('Leaves', P + 'dep', s.dep, { path: 1, w: 5, type: 'datetime-local' })}${fld('Lands', P + 'arr', s.arr, { path: 1, w: 5, type: 'datetime-local' })}${fld('Seats', P + 'seat', s.seat, { path: 1, w: 2, ltr: 1, ph: '14A' })}</div>`;
}
const HOW = ['Card', 'Bank transfer', 'Cash', 'Check', 'Zelle', 'PayPal', 'Refund'];
const payList = b => b.payments?.length ? H`<div class="pays">${b.payments.map((p, i) => H`<div><span>${fd(p.on)}<span class="mute">, ${tr(p.how || 'Payment')}${p.note ? H`, ${p.note}` : ''}</span></span><b class="num">${fm2(num(p.amount))}</b><button class="ic" data-a="delPay" data-x="${i}" aria-label="Remove this payment">${icon('trash-2')}</button></div>`)}</div>` : H`<p class="mute">No payments yet.</p>`;

DLG.pick = () => H`<div class="in">${dlgHead('What are you adding?')}<label class="find">${icon('search')}<input id="pq" data-pick type="search" dir="auto" placeholder="Insurance, visa, lounge" aria-label="Search products" autofocus></label><div class="pick" id="pick">${pickList('')}</div></div>`;
const pickList = q => { const l = products().filter(p => match([p.n, p.w, p.en].join(' ').toLowerCase(), q)); return groups().map(g => { const x = l.filter(p => p.g === g.k); return x.length ? H`<div><h3>${g.n}</h3><div>${x.map(p => H`<button data-a="addLine" data-x="${p.k}">${icon(p.i)}${p.n}</button>`)}</div></div>` : ''; }); };
DLG.pay = x => {
  const b = x === 'draft' ? S.draft : DB.bookings.get(x), m = money(b);
  return H`<form data-form="pay" data-x="${x}">${dlgHead('Record a payment')}<p>${cname(b)}, ${b.title || b.ref}. ${tr(m.balance < -0.004 ? 'You owe a refund of' : 'Still owed:')} <b>${fm2(Math.abs(m.balance))}</b></p><div class="grid">
  ${fld('Amount', 'amount', show(Math.abs(m.balance)), { w: 6, type: 'money', focus: 1, req: 1 })}${fld('Date', 'on', today(), { w: 6, type: 'date', req: 1 })}${fld('Paid by', 'how', m.balance < -0.004 ? 'Refund' : 'Card', { w: 6, opts: HOW.map(h => [h, h === 'Refund' ? 'Refund to the client' : h]) })}${fld('Note', 'note', '', { w: 6, ph: 'Deposit' })}</div><button class="btn go">Record payment</button></form>`;
};
DLG.paste = () => H`<form data-form="paste">${dlgHead('Paste a confirmation')}<p>Paste an airline, hotel or tour confirmation. Claude reads it and fills in the flights, dates, codes and prices. You check it before you save.</p>${fld('Confirmation text', 'text', '', { type: 'area', w: 12, focus: 1, req: 1 })}<p class="sm" id="paste-say" role="status">${tr(S.ask === false ? 'Reading confirmations needs Claude, which is not available in this view.' : 'Leave out card and passport numbers.')}</p><div class="acts"><button class="btn go" id="paste-go"${S.ask === false ? H` disabled` : ''}>${icon('sparkles')}Read it</button></div></form>`;
DLG.leave = to => H`<div class="in">${dlgHead('Save your changes?')}<p>This booking has changes that are not saved.</p><div class="acts"><button class="btn go" data-a="leaveSave" data-x="${to}" autofocus>Save and leave</button><button class="btn lt" data-a="leaveDrop" data-x="${to}">Leave without saving</button></div></div>`;
DLG.clash = () => H`<div class="in">${dlgHead('Someone else changed this booking')}<p>It was saved from another screen after you opened it. Saving now replaces that version with yours.</p><div class="acts"><button class="btn go" data-a="saveAnyway">Save mine</button><button class="btn lt" data-a="takeTheirs">Load the newer version</button></div></div>`;

// ===== Flights =====
V.flights = () => {
  const t = today(), all = bookings().filter(b => b.status !== 'cancelled').flatMap(segsOf), u = S.ui;
  const list = all.filter(({ s }) => u.fw === 'all' ? true : u.fw === 'past' ? (s.dep || '') < t : (s.dep || '9') >= t).filter(({ s, it, b }) => match([s.al, s.no, s.al + s.no, s.fr, s.to, airport(s.fr)?.n, airport(s.to)?.n, airport(s.fr)?.en, airport(s.to)?.en, it.conf, it.ticket, cname(b), b.title, AIRLINES.find(a => a.c === s.al)?.n].join(' ').toLowerCase(), u.fq)).sort((a, b) => ((a.s.dep || '9') < (b.s.dep || '9') ? -1 : 1) * (u.fw === 'next' ? 1 : -1));
  const fl = breakdown(sales(), KEYS.product[1]).find(x => x.k === 'flight') || { cost: 0, sell: 0, profit: 0, margin: null }, rt = new Map();
  for (const b of sales()) { const r = routeOf(b); if (r && b.status !== 'cancelled') { const k = r.from.c + r.to.c, m = money(b), x = rt.get(k) || rt.set(k, { r, n: 0, sell: 0, profit: 0 }).get(k); x.n++; x.sell += m.sell; x.profit += m.profit; } }
  return H`<section class="sky hd"><h1>Flights</h1><div class="acts"><button class="btn lt" data-a="csvFlights">${icon('download')}Export</button></div>${figs([['Flights ahead', all.filter(({ s }) => (s.dep || '') >= t).length], ['Airfare sold', fm(fl.sell)], ['Airfare cost', fm(fl.cost)], ['Profit on airfare', fm(fl.profit)], ['Profit %', fp(fl.margin)]])}</section>
  <main style="gap:22px"><div class="tool"><label class="find">${icon('search')}<input id="ui-fq" data-ui="fq" type="search" dir="auto" value="${u.fq}" placeholder="Flight, airport, client, booking code" aria-label="Search flights"></label>${seg('fw', [['next', 'Upcoming'], ['past', 'Past'], ['all', 'All']], u.fw)}</div>
  ${list.length ? H`<div class="scroll"><table id="ftable" class="stack"><thead><tr><th>Flight</th><th>Leaves</th><th>Route</th><th>Lands</th><th>Client</th><th>Booking code</th><th>Cabin</th><th>Seats</th></tr></thead><tbody>${list.slice(0, u.more).map(({ s, it, b }) => H`<tr class="go" data-a="open" data-x="${b.id}"><td class="b nw">${flightNo(s)}</td><td class="nw">${fd(s.dep, { weekday: 'short', day: 'numeric', month: 'short' })} <b>${ftime(s.dep)}</b></td><td><span class="code">${s.fr || '–'}${icon('arrow-right')}${s.to || '–'}</span></td><td class="nw">${ftime(s.arr)}${isDate(s.arr) && isDate(s.dep) && s.arr.slice(0, 10) > s.dep.slice(0, 10) ? H` <span class="mute sm">${fdShort(s.arr)}</span>` : ''}</td><td>${cname(b)}</td><td class="nw">${it.conf}</td><td>${tr(s.cls || '')}</td><td>${s.seat}</td></tr>`)}</tbody></table></div>${more(list.length)}` : H`<div class="empty"><h2>No flights here</h2><p>Add a Flights line to a booking and each leg shows on this board.</p></div>`}
  ${rt.size ? H`<section class="sec" style="margin-top:30px"><div><h2>Your routes</h2><p class="mute">Whole trips, counted by where the client flew.</p></div><div class="scroll"><table><thead><tr><th>Route</th><th class="r">Trips</th><th class="r">Selling price</th><th class="r">Profit</th></tr></thead><tbody>${[...rt.values()].sort((a, b) => b.profit - a.profit).slice(0, 12).map(x => H`<tr><td>${x.r.from.n} to ${x.r.to.n}</td><td class="r">${x.n}</td><td class="r">${fm(x.sell)}</td><td class="r b">${fm(x.profit)}</td></tr>`)}</tbody></table></div></section>` : ''}</main>`;
};

// ===== Clients =====
const clientStats = c => { const bs = bookings().filter(b => b.clientId === c.id), s = bs.filter(isSale), t = sum(s), up = bs.filter(b => isSale(b) && b.status !== 'cancelled' && b.departOn >= today()).sort((a, b) => a.departOn < b.departOn ? -1 : 1)[0]; return { c, bs, t, owes: r2(s.reduce((a, b) => a + money(b).balance, 0)), up }; };
V.clients = () => {
  const u = S.ui, all = clients().map(clientStats), list = all.filter(({ c }) => match([c.name, c.email, c.phone, c.address, c.companions, c.notes].join(' ').toLowerCase(), u.cq)).sort((a, b) => b.t.sell - a.t.sell);
  const again = all.filter(x => x.t.n > 1).length;
  return H`<section class="sky hd"><h1>Clients</h1><div class="acts"><button class="btn lt" data-a="dlg" data-x="importc">${icon('upload')}Import a list</button><button class="btn lt" data-a="dlg" data-x="client:new">${icon('plus')}New client</button></div>${figs([['Clients', all.length], ['Booked more than once', again], ['Owed to you', fm(all.reduce((a, x) => a + Math.max(0, x.owes), 0))]])}</section>
  <main style="gap:20px"><div class="tool"><label class="find">${icon('search')}<input id="ui-cq" data-ui="cq" type="search" dir="auto" value="${u.cq}" placeholder="Name, email, phone" aria-label="Search clients"></label></div>
  ${list.length ? H`<div class="scroll"><table id="ctable" class="stack"><thead><tr><th>Client</th><th>Contact</th><th>Next trip</th><th class="r">Bookings</th><th class="r">Selling price</th><th class="r">Profit</th><th class="r">Owes you</th></tr></thead><tbody>${list.slice(0, u.more).map(({ c, t, owes, up }) => H`<tr class="go" data-a="goto" data-x="cl-${c.id}"><td><b>${c.name}</b></td><td class="sm any">${c.email}${c.email && c.phone ? H`<br>` : ''}${c.phone}</td><td>${up ? H`<span class="nw">${fdShort(up.departOn)}</span> <span class="mute sm">${up.title}</span>` : ''}</td><td class="r">${t.n}</td><td class="r">${fm(t.sell)}</td><td class="r b">${fm(t.profit)}</td><td class="r">${owes > 0.004 ? fm(owes) : '–'}</td></tr>`)}</tbody></table></div>${more(list.length)}` : H`<div class="empty"><h2>${tr(all.length ? 'No client matches' : 'No clients yet')}</h2><p>${tr(all.length ? 'Try part of a name, an email or a phone number.' : 'Add people one by one, or import the list you already keep in a spreadsheet.')}</p><button class="btn go" data-a="dlg" data-x="client:new">${icon('plus')}New client</button></div>`}</main>`;
};
V.client = id => {
  const c = DB.clients.get(id); if (!c) return H`<main><div class="empty"><h2>This client is gone</h2><a class="btn" href="#clients">All clients</a></div></main>`;
  const { bs, t, owes } = clientStats(c), row = (n, v) => v ? H`<dt class="mute sm">${tr(n)}</dt><dd class="own" style="margin-bottom:12px">${v}</dd>` : '', exp = isDate(c.passportExpiry) && c.passportExpiry < addMonths(today(), 9);
  return H`<section class="sky hd"><div><a class="link sm" href="#clients">All clients</a><h1 style="margin-top:6px">${c.name}</h1></div><div class="acts"><button class="btn lt" data-a="dlg" data-x="client:${c.id}">${icon('pencil')}Edit</button><button class="btn lt" data-a="newBooking" data-x="${c.id}">${icon('plus')}Book a trip</button></div>
  ${figs([['Bookings', t.n], ['Selling price', fm(t.sell)], ['Cost price', fm(t.cost)], ['Profit', fm(t.profit)], ['Profit %', fp(t.margin)], [owes < -0.004 ? 'You owe a refund' : 'Owes you', fm(Math.abs(owes))]])}</section>
  <main><div class="cols"><section class="sec"><h2>Trips</h2>${bs.length ? H`<div class="list">${bs.sort((a, b) => (b.departOn || '') < (a.departOn || '') ? -1 : 1).map(ticket)}</div>` : H`<p class="mute">No trips yet.</p>`}</section>
  <section class="sec"><h2>Details</h2><dl>${row('Email', c.email)}${row('Phone', c.phone)}${row('Address', c.address)}${row('Name on passport', c.passportName)}${row('Passport', [apart(c.passportCountry), isDate(c.passportExpiry) ? tr('expires {d}', { d: fd(c.passportExpiry) }) : ''].filter(Boolean).join(', '))}${row('Date of birth', isDate(c.born) ? fd(c.born) : '')}${row('Likes', c.prefs)}${row('Frequent flyer', c.flyer)}${row('Travels with', c.companions)}${row('Emergency contact', c.emergency)}${row('Notes', c.notes)}</dl>${exp ? H`<p>${pill([c.passportExpiry < today() ? 'Passport has expired' : 'Passport expires within 9 months', 'warn', 'id-card'])}</p>` : ''}
  <div><button class="btn no s" data-a="delClient" data-x="${c.id}">${icon('trash-2')}Delete client</button></div></section></div></main>`;
};
DLG.client = id => {
  const c = DB.clients.get(id) || {};
  return H`<form data-form="client" data-x="${c.id || ''}">${dlgHead(c.id ? 'Edit client' : 'New client')}<div class="grid">${fld('Name', 'name', c.name, { w: 8, req: 1, focus: 1 })}${fld('Type', 'type', c.type, { w: 4, opts: [['person', 'Person or family'], ['company', 'Company or group']] })}
  ${fld('Email', 'email', c.email, { type: 'email' })}${fld('Phone', 'phone', c.phone, { type: 'tel' })}${fld('Billing address', 'address', c.address, { w: 12, type: 'area' })}
  ${fld('Name on passport', 'passportName', c.passportName)}${fld('Date of birth', 'born', c.born, { type: 'date' })}${fld('Passport country', 'passportCountry', c.passportCountry)}${fld('Passport expires', 'passportExpiry', c.passportExpiry, { type: 'date', hint: 'You get a warning when a trip runs too close.' })}
  ${fld('Seat, meals and other likes', 'prefs', c.prefs)}${fld('Frequent flyer', 'flyer', c.flyer, { ltr: 1 })}${fld('Travels with', 'companions', c.companions, { w: 12, type: 'area', ph: 'One person per line' })}${fld('Emergency contact', 'emergency', c.emergency)}${fld('Notes', 'notes', c.notes)}</div><button class="btn go">Save client</button></form>`;
};
DLG.importc = () => H`<form data-form="importc">${dlgHead('Import a client list')}<p>Save your spreadsheet as CSV. The first row needs column names such as Name, Email, Phone and Address. Clients you already have, by email or name, are skipped.</p><input type="file" id="cfile" name="file" accept=".csv,text/csv,text/plain" required><button class="btn go">Import</button></form>`;

// ===== Billing =====
V.billing = () => {
  const { a, s } = owing(), u = S.ui, t = today();
  const pays = bookings().flatMap(b => (b.payments || []).map(p => ({ p, b }))).sort((x, y) => (y.p.on || '') < (x.p.on || '') ? -1 : 1), got = r2(pays.reduce((n, x) => n + num(x.p.amount), 0));
  const owes = sales().map(b => ({ b, m: money(b) })).filter(x => Math.abs(x.m.balance) > 0.004).sort((x, y) => (x.b.dueOn || '9') < (y.b.dueOn || '9') ? -1 : 1), bills = sales().flatMap(suppliersOf).sort((x, y) => (x.due || '9') < (y.due || '9') ? -1 : 1);
  const tabs = {
    in: () => owes.length ? H`<table class="stack"><thead><tr><th>Client</th><th>Trip</th><th>Invoice</th><th>Due</th><th class="r">Total</th><th class="r">Paid</th><th class="r">Balance</th><th></th></tr></thead><tbody>${owes.map(({ b, m }) => H`<tr><td><b>${cname(b)}</b></td><td><button class="link" data-a="open" data-x="${b.id}">${b.title || b.ref}</button></td><td class="nw">${b.invoiceNo ? agency().prefix + b.invoiceNo : tr('Not sent')}</td><td>${pill(payState(b, m) === 'overdue' ? [tr('{n} late', { n: many(daysBetween(b.dueOn, t), 'day') }), 'bad', 'circle-alert'] : payState(b, m) === 'refund' ? PAY.refund : [b.dueOn ? fdShort(b.dueOn) : 'No date', '', 'clock'])}</td><td class="r">${fm(m.due)}</td><td class="r">${fm(m.paid)}</td><td class="r b">${fm(m.balance)}</td><td><span class="acts" style="flex-wrap:nowrap"><button class="btn s" data-a="dlg" data-x="pay:${b.id}">Record</button><button class="btn s lt" data-a="dlg" data-x="remind:${b.id}">Remind</button><button class="btn s lt" data-a="invoice" data-x="${b.id}">Invoice</button></span></td></tr>`)}</tbody><tfoot><tr><td>Total</td><td></td><td></td><td></td><td class="r">${fm(owes.reduce((n, x) => n + x.m.due, 0))}</td><td class="r">${fm(owes.reduce((n, x) => n + x.m.paid, 0))}</td><td class="r">${fm(owes.reduce((n, x) => n + x.m.balance, 0))}</td><td></td></tr></tfoot></table>` : H`<div class="empty"><h2>Every client is paid up</h2><p>Unpaid balances on confirmed trips show here, oldest first.</p></div>`,
    out: () => bills.length ? H`<table class="stack"><thead><tr><th>Supplier</th><th>For</th><th>Trip</th><th>Pay by</th><th class="r">Cost price</th><th></th></tr></thead><tbody>${bills.map(({ it, b, cost, due }) => H`<tr><td><b>${it.supplier || product(it.kind).n}</b></td><td>${product(it.kind).n}${it.conf ? H` <span class="mute sm nw">${it.conf}</span>` : ''}</td><td><button class="link" data-a="open" data-x="${b.id}">${b.title || b.ref}</button></td><td>${pill(due && due < t ? [tr('{n} late', { n: many(daysBetween(due, t), 'day') }), 'bad', 'circle-alert'] : [due ? fdShort(due) : 'No date', '', 'clock'])}</td><td class="r b">${fm(cost)}</td><td><button class="btn s" data-a="paySup" data-x="${b.id}:${it.id}">Mark paid</button></td></tr>`)}</tbody><tfoot><tr><td>Total</td><td></td><td></td><td></td><td class="r">${fm(s.total)}</td><td></td></tr></tfoot></table>` : H`<div class="empty"><h2>No supplier bills open</h2><p>Every cost you enter waits here until you mark it paid.</p></div>`,
    log: () => pays.length ? H`<table class="stack" id="ptable"><thead><tr><th>Date</th><th>Client</th><th>Trip</th><th>Paid by</th><th class="r">Amount</th></tr></thead><tbody>${pays.slice(0, u.more).map(({ p, b }) => H`<tr><td class="nw">${fd(p.on)}</td><td><b>${cname(b)}</b></td><td><button class="link" data-a="open" data-x="${b.id}">${b.title || b.ref}</button></td><td>${tr(p.how || 'Payment')}${p.note ? H` <span class="mute sm">${p.note}</span>` : ''}</td><td class="r b">${fm(num(p.amount))}</td></tr>`)}</tbody></table>${more(pays.length)}` : H`<div class="empty"><h2>No payments yet</h2><p>Record one from a booking or from the balances list.</p></div>`,
  };
  return H`<section class="sky hd"><h1>Billing</h1><div class="acts"><button class="btn lt" data-a="csvBalances">${icon('download')}Export balances</button></div>${figs([['Clients owe you', fm(a.total)], ['Overdue', fm(a.late)], ['You owe suppliers', fm(s.total)], ['Received from clients', fm(got)], ...(a.refund ? [['Refunds you owe', fm(a.refund)]] : [])])}</section>
  <main style="gap:22px">${seg('bill', [['in', 'Clients owe you'], ['out', 'You owe suppliers'], ['log', 'Payments received']], u.bill)}<div class="scroll">${(tabs[u.bill] || tabs.in)()}</div></main>`;
};
function reminderText(b) {
  const m = money(b), a = agency(), late = b.dueOn && b.dueOn < today();
  const say = { x: fm2(m.balance), trip: b.title || tr('your trip'), no: a.prefix + b.invoiceNo, d: fd(b.dueOn) }, no = b.invoiceNo;
  return [tr('Hello {x},', { x: cname(b) }), '',
    late ? tr(no ? 'This is a reminder that a balance of {x} for {trip} (invoice {no}) was due on {d}.' : 'This is a reminder that a balance of {x} for {trip} was due on {d}.', say)
      : tr(no ? 'Thank you for booking with us. A balance of {x} for {trip} (invoice {no}) is due on {d}.' : 'Thank you for booking with us. A balance of {x} for {trip} is due on {d}.', say), '',
    tr('Total: {x}', { x: fm2(m.due) }), tr('Received: {x}', { x: fm2(m.paid) }), tr('Balance: {x}', { x: fm2(m.balance) }), '',
    ...(b.departOn ? [tr('You travel on {d}, so we want to have everything settled in good time.', { d: fd(b.departOn) }), ''] : []),
    tr('If you have already paid, please ignore this message.'), '', a.name || tr('Your travel agency'), ...(a.phone ? [apart(a.phone)] : [])].join('\n');
}
DLG.remind = id => { const b = DB.bookings.get(id), c = clientOf(b), x = reminderText(b); return H`<div class="in">${dlgHead('Payment reminder')}<p>${c?.email ? tr('To {x}', { x: c.email }) : tr('To the client. No email address is saved yet.')}</p><textarea id="rem" dir="auto" style="min-height:300px" aria-label="Message">${x}</textarea><div class="acts"><button class="btn go" data-a="copyFrom" data-x="rem">${icon('copy')}Copy message</button>${c?.email ? H`<a class="btn lt" target="_blank" rel="noopener" href="mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(plain(tr('Balance for {x}', { x: b.title || tr('your trip') })))}&body=${encodeURIComponent(x)}">${icon('mail')}Open in email</a>` : ''}</div></div>`; };

// ===== What to sell =====
V.sell = () => {
  const list = products().filter(p => match([p.n, p.w, p.usual, p.en].join(' ').toLowerCase(), S.ui.pq)), hist = new Map(breakdown(sales(), KEYS.product[1]).map(x => [x.k, x])), trips = sales().filter(b => b.status !== 'cancelled').length, sold = products().filter(p => hist.has(p.k)).length;
  const ins = hist.get('insurance');
  const how = { commission: 'You keep', markup: 'You add', fee: 'You charge' };
  return H`<section class="sky hd"><div><h1>What to sell</h1><p class="lead" style="margin-top:8px;max-width:56ch">Everything a travel agent can put on a booking, how it pays you, and when to offer it. Change any rate and new bookings start from it.</p></div><div class="acts"><button class="btn lt" data-a="dlg" data-x="product">${icon('plus')}Add your own</button></div>
  ${figs([['Products you can sell', products().length], ['Products you have sold', sold], ['Trips with travel insurance', trips ? Math.round((ins?.trips || 0) / trips * 100) + '%' : '–']])}</section>
  <main style="gap:30px"><div class="tool"><label class="find">${icon('search')}<input id="ui-pq" data-ui="pq" type="search" dir="auto" value="${S.ui.pq}" placeholder="Insurance, honeymoon, visa" aria-label="Search products"></label></div>
  ${groups().map(g => { const x = list.filter(p => p.g === g.k); return x.length ? H`<section class="shelf"><div>${icon(g.i)}<h2>${g.n}</h2></div><div class="goods">${x.map(p => { const h = hist.get(p.k); return H`<article class="ware"><h3>${icon(p.i)}${p.n}</h3><p>${p.w}</p>${p.usual ? H`<p class="sm mute">${p.usual}</p>` : ''}
    <label class="rate">${tr(how[p.earns])} <input type="text" inputmode="decimal" dir="ltr" id="rate-${p.k}" data-rate="${p.k}" value="${show(p.r)}">${p.earns === 'fee' ? agency().currency : tr(p.earns === 'commission' ? '% of the selling price' : '% on top of the cost')}</label>
    <p class="sm">${h ? H`<b>${fm(h.profit)}</b> profit from ${many(h.n, 'sale')}` : H`<span class="mute">Not sold yet</span>`}${p.own ? H` <button class="link sm" data-a="delProduct" data-x="${p.k}">Remove</button>` : ''}</p></article>`; })}</div></section>` : ''; })}
  <p class="sm mute" style="max-width:78ch">Usual rates are approximate US trade figures and vary by supplier and contract. The starting rates without a note are placeholders for you to replace with your own.</p></main>`;
};
DLG.product = () => H`<form data-form="product">${dlgHead('Add your own product')}<div class="grid">${fld('Name', 'n', '', { w: 12, req: 1, focus: 1, ph: 'Safari outfitting' })}${fld('Shelf', 'g', 'special', { opts: groups().map(g => [g.k, g.n]) })}${fld('Usual markup on cost, %', 'r', '15', { type: 'money' })}${fld('When to offer it', 'w', '', { w: 12 })}</div><button class="btn go">Add product</button></form>`;

// ===== Agency =====
const CUR = 'USD EUR GBP CAD AUD NZD ILS CHF MXN BRL INR AED SAR ZAR JPY SGD HKD SEK NOK DKK PLN CZK TRY'.split(' ');
V.agency = () => {
  const a = agency(), names = new Intl.DisplayNames(LANG, { type: 'currency' }), f = (l, k, o) => fld(l, 'ag.' + k, a[k], { path: 1, ...o });
  return H`<section class="sky hd"><div><h1>Your agency</h1><p class="lead" style="margin-top:8px">These details print on every quote and invoice.</p></div></section>
  <main><section class="sec"><div class="grid" style="max-width:860px">${f('Agency name', 'name', { w: 8 })}${f('Currency', 'currency', { w: 4, opts: CUR.map(c => [c, apart(c) + ', ' + names.of(c)]) })}${f('Email', 'email', { type: 'email', w: 4 })}${f('Phone', 'phone', { type: 'tel', w: 4 })}${f('Website', 'web', { w: 4, ltr: 1 })}${f('Address', 'address', { type: 'area', w: 12 })}
  ${f('Licence or registration', 'licence', { w: 4 })}${f('Invoice prefix', 'prefix', { w: 4, ltr: 1 })}${f('Days to pay', 'terms', { w: 4, type: 'money' })}${f('Tax name', 'taxName', { w: 4 })}${f('Tax rate, %', 'taxRate', { w: 4, type: 'money', hint: 'Leave at 0 if you charge none. You choose which lines carry it.' })}
  ${f('How clients pay you', 'payInfo', { type: 'area', w: 12, ph: 'Bank transfer details or a payment link, printed under the total' })}${f('Terms printed at the foot', 'terms2', { type: 'area', w: 12 })}</div><p class="sm mute" id="ag-say" role="status">${tr(S.mode !== 'demo' ? 'Changes save by themselves.' : db ? 'Start your own books to keep these.' : 'Nothing you change here is saved.')}</p></section>
  <section class="sec out"><div><h2>Take your data out</h2><p class="mute">Files open in Excel, Google Sheets or your accountant’s software.</p></div><div class="acts"><button class="btn lt" data-a="csvLines">${icon('download')}Every line sold</button><button class="btn lt" data-a="csvClients">${icon('download')}Clients</button><button class="btn lt" data-a="csvBalances">${icon('download')}Balances</button><button class="btn lt" data-a="csvFlights">${icon('download')}Flights</button></div></section></main>`;
};

// ===== Drawing =====
function drawMap(svg) {
  const W = svg.clientWidth, Hh = svg.clientHeight; if (!W || !Hh) return;
  const wide = W > 900, rtl = LANG === 'he', KY = 1.22, rt = new Map();
  for (const b of inRange(sales(), S.ui.basis, rangeNow())) { const r = b.status !== 'cancelled' && routeOf(b); if (!r) continue; const k = r.from.c + '-' + r.to.c, m = money(b), x = rt.get(k) || rt.set(k, { ...r, n: 0, sell: 0, profit: 0 }).get(k); x.n++; x.sell += m.sell; x.profit += m.profit; }
  const R = [...rt.values()].sort((a, b) => b.profit - a.profit).slice(0, 40);
  let x0 = -128, x1 = 40, y0 = -66 * KY, y1 = 10;
  // Longitudes run on past ±180 so a Pacific route stays one line; the frame is fitted to the airports.
  const arcs = R.map(r => { let last = null; return gcPoints(r.from, r.to).map(([lo, la]) => { if (last != null) while (lo - last > 180) lo -= 360; if (last != null) while (last - lo > 180) lo += 360; last = lo; return [lo, -la * KY]; }); });
  if (arcs.length) { const P = [...R.flatMap(r => [r.from, r.to].map(p => [p.lo, -p.la * KY])), ...arcs.flat().filter(p => Math.abs(p[0]) < 120)]; x0 = Math.min(...P.map(p => p[0])); x1 = Math.max(...P.map(p => p[0])); y0 = Math.min(...P.map(p => p[1])); y1 = Math.max(...P.map(p => p[1])); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, bw = Math.max(x1 - x0, 70) * 1.1, bh = Math.max(y1 - y0, 40) * 1.12;
  // Leave the words their own side on wide screens, and the ticket its strip at the foot.
  const top = svg.getBoundingClientRect().top, gm = document.querySelector('.gapmap').getBoundingClientRect(), L = !wide ? 6 : rtl ? 24 : W * .385, T = wide ? 14 : gm.top - top, rw = wide ? W * .615 - 24 : W - 12, rh = wide ? Hh - T - 150 : gm.height, s = Math.min(rw / bw, rh / bh), ox = L + rw / 2 - cx * s, oy = T + rh / 2 - cy * s;
  const X = p => [p[0] * s + ox, p[1] * s + oy], n1 = v => v.toFixed(1), mx = Math.max(...R.map(r => r.profit), 1);
  const lines = []; for (let lo = -180; lo <= 180; lo += 15) { const [a] = X([lo, 0]); if (a > 0 && a < W) lines.push(`M${n1(a)} 0V${Hh}`); } for (let la = -75; la <= 75; la += 15) { const [, a] = X([0, -la * KY]); if (a > 0 && a < Hh) lines.push(`M0 ${n1(a)}H${W}`); }
  const ports = new Map(); R.forEach(r => { for (const p of [r.from, r.to]) if (!ports.has(p.c)) ports.set(p.c, p); });
  // Labels: strongest routes first, skipping any that would collide.
  const at = svg.getBoundingClientRect(), words = [...document.querySelectorAll('.hero h1,.hero .lead,.hero .chips button,.hero .seg')].map(e => e.getBoundingClientRect()).map(r => [r.left - at.left - 8, r.top - at.top - 6, r.right - at.left + 8, r.bottom - at.top + 6]);
  const boxes = [...ports.values()].map(p => { const [x, y] = X([p.lo, -p.la * KY]); return [x - 6, y, 12, p.c]; }), labels = []; for (const p of ports.values()) { const [x, y] = X([p.lo, -p.la * KY]), w = p.n.length * 7.4 + 10; for (const [dx, an] of [[11, 'start'], [-11, 'end']]) { const bx = an === 'start' ? x + dx : x + dx - w; if (words.some(r => bx < r[2] && bx + w > r[0] && y - 9 < r[3] && y + 9 > r[1]) || bx < 4 || bx + w > W - 4 || y < 14 || y > (wide ? Hh - 128 : gm.bottom - top + 6)) continue; if (boxes.some(b => b[3] !== p.c && bx < b[0] + b[2] && bx + w > b[0] && Math.abs(y - b[1]) < 17)) continue; boxes.push([bx, y, w]); labels.push(H`<text x="${n1(x + dx)}" y="${n1(y + 4.5)}" text-anchor="${an}">${p.n}</text>`); break; } }
  const path = pts => [-360, 0, 360].map(o => pts.map(q => X([q[0] + o, q[1]])).filter((p, i, a) => a.some(z => z[0] > -20 && z[0] < W + 20)).map((p, i) => (i ? 'L' : 'M') + n1(p[0]) + ' ' + n1(p[1])).join('')).join('');
  const way = new Raw(wide ? rtl ? 'x1="1" x2="0"' : 'x1="0" x2="1"' : 'x1="0" x2="0" y1="0" y2="1"');
  svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
  put(svg, H`<defs><path id="landp" d="${LAND}"/><linearGradient id="fade" ${way}><stop offset="${wide ? 0 : Math.max(0, T / Hh - .12)}" stop-color="#fff" stop-opacity="${wide ? .25 : .3}"/><stop offset="${wide ? .42 : T / Hh}" stop-color="#fff"/></linearGradient><linearGradient id="fade2" ${way}><stop offset="${wide ? .3 : Math.max(0, T / Hh - .06)}" stop-color="#fff" stop-opacity="0"/><stop offset="${wide ? .44 : T / Hh}" stop-color="#fff"/></linearGradient><mask id="fm2" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${Hh}"><rect width="${W}" height="${Hh}" fill="url(#fade2)"/></mask><mask id="fm" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${Hh}"><rect width="${W}" height="${Hh}" fill="url(#fade)"/></mask></defs>
  <g mask="url(#fm)"><path d="${lines.join('')}" stroke="var(--grat)" stroke-width="1" fill="none"/>${[-360, 0, 360].map(o => H`<use href="#landp" fill="var(--land)" transform="translate(${n1(ox + o * s)} ${n1(oy)}) scale(${s.toFixed(3)} ${(s * KY).toFixed(3)})"/>`)}</g>
  <g mask="url(#fm2)">${R.map((r, i) => { const d = path(arcs[i]); return H`<a tabindex="0" role="button" data-a="route" data-x="${r.to.c}" aria-label="${r.from.n} to ${r.to.n}, ${many(r.n, 'trip')}, profit ${fm(r.profit)}" data-tip="${r.from.n} to ${r.to.n}\n${many(r.n, 'trip')}\nSelling ${fm(r.sell)}\nProfit ${fm(r.profit)}"><path class="hit" d="${d}"/><path class="arc" pathLength="1" stroke-dasharray="1 1" style="--n:${i}" stroke-width="${(1.5 + Math.max(0, r.profit) / mx * 3.4).toFixed(1)}" d="${d}"/></a>`; }).reverse()}</g>
  ${[...ports.values()].map(p => { const [x, y] = X([p.lo, -p.la * KY]); return H`<path d="M${n1(x - 5.5)} ${n1(y)}l2.75-4.8h5.5l2.75 4.8-2.75 4.8h-5.5Z" fill="var(--panel)" stroke="var(--ink)" stroke-width="1.8"/><circle cx="${n1(x)}" cy="${n1(y)}" r="1.5" fill="var(--ink)"/>`; })}${labels}`);
}
function drawMonths(box) {
  const W = box.clientWidth, Hh = box.clientHeight, ms = months12(sales(), S.ui.basis, rangeNow()), top = Math.max(...ms.map(m => Math.max(m.sell, m.cost)), 1);
  const raw = top / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(k => k >= raw), n = Math.ceil(top / step), B = Hh - 28, T = 20, L = 50, y = v => B - v / (n * step) * (B - T), bw = (W - L) / 12, cw = Math.min(24, bw * .62);
  const best = ms.reduce((a, m) => m.on && m.sell > a.sell ? m : a, { sell: 0 }), f = v => v.toFixed(1);
  const cap = (x, y0, h, w) => h <= 0 ? '' : `M${f(x)} ${f(y0 + h)}V${f(y0 + Math.min(4, h))}Q${f(x)} ${f(y0)} ${f(x + 4)} ${f(y0)}H${f(x + w - 4)}Q${f(x + w)} ${f(y0)} ${f(x + w)} ${f(y0 + Math.min(4, h))}V${f(y0 + h)}Z`;
  put(box, H`<svg viewBox="0 0 ${W} ${Hh}" role="group" aria-label="Cost price and profit for each of 12 months">${Array.from({ length: n + 1 }, (_, i) => H`<line x1="${L}" x2="${W}" y1="${f(y(i * step))}" y2="${f(y(i * step))}" stroke="var(--line)"/><text x="${L - 9}" y="${f(y(i * step) + 4)}" text-anchor="end">${fmK(i * step)}</text>`)}
  ${ms.map((m, i) => { const x = L + bw * i + (bw - cw) / 2, c = Math.min(m.cost, m.sell), yc = y(c), ys = y(m.sell), hp = yc - ys - 2; return H`<g class="col" tabindex="0" role="img" aria-label="${fd(m.a, { month: 'long', year: 'numeric' })}: selling ${fm(m.sell)}, cost ${fm(m.cost)}, profit ${fm(m.profit)}" data-tip="${fd(m.a, { month: 'long', year: 'numeric' })}\nSelling ${fm(m.sell)}\nCost ${fm(m.cost)}\nProfit ${fm(m.profit)} (${fp(m.margin)})"><rect class="hl" x="${f(L + bw * i)}" y="${T}" width="${f(bw)}" height="${B - T}" rx="6"/><g opacity="${m.on ? 1 : .32}"><path d="${hp > 0 ? `M${f(x)} ${B}V${f(yc)}H${f(x + cw)}V${B}Z` : cap(x, y(Math.max(m.cost, m.sell)), B - y(Math.max(m.cost, m.sell)), cw)}" fill="var(--cost)"/>${hp > 0 ? H`<path d="${cap(x, ys, hp, cw)}" fill="var(--gain)"/>` : ''}</g><rect x="${f(L + bw * i)}" y="${T}" width="${f(bw)}" height="${B - T}" fill="transparent"/>${m === best ? H`<text class="v" x="${f(x + cw / 2)}" y="${f(ys - 7)}" text-anchor="middle">${fmK(m.sell)}</text>` : ''}<text x="${f(x + cw / 2)}" y="${Hh - 7}" text-anchor="middle">${W < 520 ? fd(m.a, { month: 'narrow' }) : fd(m.a, { month: 'short' })}</text></g>`; })}</svg>`);
}

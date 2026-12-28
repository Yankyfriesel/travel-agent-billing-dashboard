// Client-facing quote and invoice, as a page and as a PDF, plus spreadsheet exports.
// Nothing here ever shows a cost price to the client.

const invLines = b => liveItems(b).map(it => { const m = lineMoney(it), q = it.qty === '' || it.qty == null ? 1 : num(it.qty); return { name: product(it.kind).n, desc: [it.desc, it.kind === 'hotel' || it.kind === 'resort' || it.kind === 'villa' || it.kind === 'cruise' || it.kind === 'tour' ? it.supplier : ''].filter(Boolean).join(', '), q, each: num(it.sell), total: m.sell }; });
const segLine = s => [flightNo(s), tr('{a} to {b}', { a: airport(s.fr)?.n || s.fr || '', b: airport(s.to)?.n || s.to || '' }), isDate(s.dep) ? `${fd(s.dep, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}, ${ftime(s.dep)}` : '', ftime(s.arr) ? tr('lands {t}', { t: isDate(s.dep) && s.arr.slice(0, 10) > s.dep.slice(0, 10) ? tr('{time} {day}', { time: ftime(s.arr), day: fdShort(s.arr) }) : ftime(s.arr) }) : ''];
const segMore = (s, it) => [...segLine(s).slice(2), tr(s.cls || ''), it.conf ? tr('code {x}', { x: it.conf }) : ''].filter(Boolean).join(', ');
const docName = b => tr(b.status === 'quote' ? 'Quote' : 'Invoice');
const docNo = b => b.status === 'quote' ? b.ref : agency().prefix + b.invoiceNo;
const letterhead = a => [a.address, [apart(a.phone), a.email].filter(Boolean).join(', '), a.web, a.licence].filter(Boolean);
const tripDates = b => !isDate(b.departOn) ? '' : !isDate(b.returnOn) ? fd(b.departOn) : tr('{from} to {until}', { from: fd(b.departOn), until: fd(b.returnOn) });
const taxLine = (a, b) => `${a.taxName} (${num(b.taxRate)}%)`;

V.invoice = id => {
  const b = DB.bookings.get(id); if (!b) return H`<main><div class="empty"><h2>This booking is gone</h2><a class="btn" href="#bookings">All bookings</a></div></main>`;
  const a = agency(), c = clientOf(b), m = money(b), L = invLines(b), segs = segsOf(b), q = b.status === 'quote';
  return H`<section class="sky hd"><div><a class="link sm" href="#bk-${b.id}">Back to the booking</a><h1 style="margin-top:6px">${docName(b)} ${docNo(b)}</h1></div><div class="acts">${S.dl === false ? '' : H`<button class="btn go" data-a="pdf" data-x="${b.id}">${icon('download')}Download PDF</button>`}<button class="btn lt" data-a="copyInvoice" data-x="${b.id}">${icon('copy')}Copy as text</button>${q ? H`<button class="btn lt" data-a="confirmQuote" data-x="${b.id}">${icon('circle-check')}Client said yes</button>` : H`<button class="btn lt" data-a="dlg" data-x="pay:${b.id}">${icon('wallet')}Record payment</button>`}</div></section>
  <main class="inv"><label class="ck"><input type="checkbox" id="hidep" data-hide="${b.id}"${b.hidePrices ? H` checked` : ''}>Show one total instead of a price per line</label>
  <article class="sheet"><div class="hdr"><div><h2>${a.name || tr('Your agency name')}</h2><address>${letterhead(a).join('\n')}</address></div><div style="text-align:end"><h2>${docName(b)}</h2><p class="mute">${docNo(b)}<br>${fd(q ? b.bookedOn : b.invoicedOn || b.bookedOn)}</p></div></div>
  <div class="hdr"><div><p class="mute sm">${tr(q ? 'Prepared for' : 'Billed to')}</p><h3>${c?.name || tr('Client')}</h3><address>${[c?.address, c?.email].filter(Boolean).join('\n')}</address></div><div style="text-align:end;margin-inline-start:auto"><p class="mute sm">Trip</p><h3>${b.title || b.ref}</h3><p class="mute">${tripDates(b)}<br>${many(num(b.pax) || 1, 'traveller')}</p></div></div>
  <div class="scroll"><table><thead><tr><th>Included</th>${b.hidePrices ? H`<th class="r">Qty</th>` : H`<th class="r">Qty</th><th class="r">Each</th><th class="r">Amount</th>`}</tr></thead><tbody>${L.map(x => H`<tr><td><b>${x.name}</b>${x.desc ? H`<br><span class="mute sm">${x.desc}</span>` : ''}</td><td class="r">${x.q}</td>${b.hidePrices ? '' : H`<td class="r">${fm2(x.each)}</td><td class="r">${fm2(x.total)}</td>`}</tr>`)}</tbody></table></div>
  ${segs.length ? H`<div><h3 style="margin-bottom:8px">Flights</h3>${segs.map(({ s, it }) => { const [f, r] = segLine(s); return H`<p style="padding:7px 0;border-top:1px solid var(--line)"><b>${f}</b> ${r}<br><span class="mute sm">${segMore(s, it)}</span></p>`; })}</div>` : ''}
  ${(b.declined || []).includes('insurance') ? H`<p class="sm">Travel insurance was offered and declined.</p>` : ''}
  <dl class="tot">${m.tax ? H`<dt>Subtotal</dt><dd>${fm2(m.sell)}</dd><dt>${taxLine(a, b)}</dt><dd>${fm2(m.tax)}</dd>` : ''}<dt class="${q ? 'd' : ''}">Total</dt><dd class="${q ? 'd' : ''}">${fm2(m.due)}</dd>${q ? '' : H`<dt>Paid</dt><dd>${fm2(m.paid)}</dd><dt class="d">${tr(m.balance < -0.004 ? 'Refund due' : 'Balance due')}</dt><dd class="d">${fm2(Math.abs(m.balance))}</dd>`}${!q && m.balance > 0.004 && b.dueOn ? H`<dt class="mute">Please pay by</dt><dd>${fd(b.dueOn)}</dd>` : ''}</dl>
  ${a.payInfo && !q && m.balance > 0.004 ? H`<div><h3>How to pay</h3><address>${a.payInfo}</address></div>` : ''}${a.terms2 ? H`<address class="sm">${a.terms2}</address>` : ''}</article></main>`;
};

function invoiceText(b) {
  const a = agency(), m = money(b), q = b.status === 'quote', o = [];
  o.push(`${a.name}\n${docName(b)} ${docNo(b)}\n`, tr('For: {x}', { x: cname(b) }), tr('Trip: {x}', { x: b.title || b.ref }) + (tripDates(b) ? ', ' + tripDates(b) : '') + '\n');
  for (const x of invLines(b)) o.push(`${x.q} × ${x.name}${x.desc ? ' (' + apart(x.desc) + ')' : ''}${b.hidePrices ? '' : ': ' + fm2(x.total)}`);
  const s = segsOf(b); if (s.length) { o.push('\n' + tr('Flights')); for (const x of s) o.push(segLine(x.s).filter(Boolean).join(', ')); }
  if (m.tax) o.push(`\n${a.taxName}: ${fm2(m.tax)}`); o.push('\n' + tr('Total: {x}', { x: fm2(m.due) })); if (!q) o.push(tr('Paid: {x}', { x: fm2(m.paid) }), b.dueOn && m.balance > 0.004 ? tr('Balance due: {x} by {d}', { x: fm2(m.balance), d: fd(b.dueOn) }) : tr('Balance due: {x}', { x: fm2(m.balance) }));
  if (a.payInfo && !q) o.push('\n' + a.payInfo); return o.join('\n');
}

// ---- PDF: one layout, two painters. Plain Latin text is drawn as real text; anything else
// (Hebrew, Greek, Chinese names, ₪) is painted by the browser's own fonts and placed as a picture.
const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = no; document.head.append(s); });
async function makePdf(b) {
  if (!window.jspdf) await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js');
  const a = agency(), W = a.currency === 'USD' ? 612 : 595, Hh = a.currency === 'USD' ? 792 : 842, doc = new jspdf.jsPDF({ unit: 'pt', format: [W, Hh] });
  const all = JSON.stringify([a, clientOf(b) || '', b.title, b.items, fm2(1)]), latin = LANG !== 'he' && !/[^\u0000-\u007e\u00a0-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\u2212]/.test(all);
  const mc = document.createElement('canvas').getContext('2d'), font = (s, bold) => `${bold ? 'bold ' : ''}${s}px Helvetica, Arial, sans-serif`, width = (t, s, bold) => { mc.font = font(s, bold); return mc.measureText(t).width; };
  const rtl = LANG === 'he'; // laid out left to right below, then mirrored as it is painted
  let pages = [[]]; const ops = () => pages[pages.length - 1];
  const M = 48, INK = '#0a2231', MUTE = '#47606f', LINE = '#cbdfea'; let y = M;
  const text = (t, x, yy, s = 10, o = {}) => ops().push({ t: String(t).replace(/\u2212/g, '-'), x, y: yy, s, ...o }), rule = (yy, c = LINE, w = .8) => ops().push({ r: 1, x: M, y: yy, w: W - 2 * M, h: w, c }), page = need => { if (y + need > Hh - M) { pages.push([]); y = M; } };
  const wrap = (t, s, w, bold) => String(t || '').split('\n').flatMap(par => { const out = []; let l = ''; for (const wd of par.split(' ')) { const n = l ? l + ' ' + wd : wd; if (width(n, s, bold) > w && l) { out.push(l); l = wd; } else l = n; } out.push(l); return out; });
  const m = money(b), c = clientOf(b), q = b.status === 'quote', R = W - M, half = (W - 2 * M) / 2 - 12;
  ops().push({ r: 1, x: 0, y: 0, w: W, h: 10, c: '#8ed1f4' }); y = 58;
  text(a.name || tr('Travel agency'), M, y, 20, { b: 1 }); text(docName(b), R, y, 20, { b: 1, e: 1 });
  let l = y + 17; for (const t of [...wrap(a.address, 9.5, half), ...letterhead({ ...a, address: '' })].filter(Boolean)) { text(t, M, l, 9.5, { c: MUTE }); l += 13; }
  text(docNo(b), R, y + 17, 10, { e: 1, c: MUTE }); text(fd(q ? b.bookedOn : b.invoicedOn || b.bookedOn), R, y + 30, 10, { e: 1, c: MUTE }); y = Math.max(l, y + 43) + 20;
  text(tr(q ? 'Prepared for' : 'Billed to'), M, y, 9, { c: MUTE }); text(tr('Trip'), R, y, 9, { c: MUTE, e: 1 }); y += 15;
  text(c?.name || tr('Client'), M, y, 12, { b: 1 }); const tl = wrap(b.title || b.ref, 12, half, true); tl.forEach((t, i) => text(t, R, y + i * 14, 12, { b: 1, e: 1 }));
  l = y + 14; for (const t of [...wrap(c?.address, 9.5, half), c?.email].filter(Boolean)) { text(t, M, l, 9.5, { c: MUTE }); l += 13; }
  let r = y + tl.length * 14; if (isDate(b.departOn)) { text(tripDates(b), R, r, 9.5, { c: MUTE, e: 1 }); r += 13; } text(many(num(b.pax) || 1, 'traveller'), R, r, 9.5, { c: MUTE, e: 1 }); y = Math.max(l, r + 13) + 22;
  const c3 = R - 88, c2 = b.hidePrices ? R : c3 - 88;
  text(tr('Included'), M, y, 9, { c: MUTE }); text(tr('Qty'), c2, y, 9, { c: MUTE, e: 1 }); if (!b.hidePrices) { text(tr('Each'), c3, y, 9, { c: MUTE, e: 1 }); text(tr('Amount'), R, y, 9, { c: MUTE, e: 1 }); } rule(y + 6, INK, 1.2); y += 22;
  for (const x of invLines(b)) { const d = x.desc ? wrap(x.desc, 9, c2 - M - 50) : []; page(18 + d.length * 12); text(x.name, M, y, 10.5, { b: 1 }); text(x.q, c2, y, 10, { e: 1 }); if (!b.hidePrices) { text(fm2(x.each), c3, y, 10, { e: 1 }); text(fm2(x.total), R, y, 10, { e: 1 }); } y += 12; for (const t of d) { text(t, M, y, 9, { c: MUTE }); y += 12; } rule(y - 4); y += 13; }
  const segs = segsOf(b); if (segs.length) { page(60); y += 10; text(tr('Flights'), M, y, 12, { b: 1 }); y += 16; for (const { s, it } of segs) { page(30); const [f, ro] = segLine(s); text(f, M, y, 10, { b: 1 }); text(ro, M + 62, y, 10); y += 12; text(segMore(s, it), M + 62, y, 9, { c: MUTE }); y += 17; } }
  if ((b.declined || []).includes('insurance')) { page(20); text(tr('Travel insurance was offered and declined.'), M, y + 4, 9, { c: MUTE }); y += 18; }
  page(120); y += 14; const tot = (n, v, big) => { if (big) { ops().push({ r: 1, x: R - 230, y: y - 15, w: 230, h: 1.2, c: INK }); y += 4; } text(n, R - 230, y, big ? 14 : 10, { b: big }); text(v, R, y, big ? 14 : 10, { b: big, e: 1 }); y += big ? 22 : 17; };
  if (m.tax) { tot(tr('Subtotal'), fm2(m.sell)); tot(taxLine(a, b), fm2(m.tax)); }
  if (q) tot(tr('Total'), fm2(m.due), 1); else { tot(tr('Total'), fm2(m.due)); tot(tr('Paid'), fm2(m.paid)); y += 4; tot(tr(m.balance < -0.004 ? 'Refund due' : 'Balance due'), fm2(Math.abs(m.balance)), 1); if (m.balance > 0.004 && b.dueOn) tot(tr('Please pay by'), fd(b.dueOn)); }
  const foot = (h, t) => { if (!t) return; const w = wrap(t, 9.5, W - 2 * M); page(20 + w.length * 13); y += 14; if (h) { text(h, M, y, 11, { b: 1 }); y += 15; } for (const x of w) { page(13); text(x, M, y, 9.5, { c: MUTE }); y += 13; } };
  if (!q && m.balance > 0.004) foot(tr('How to pay'), a.payInfo); foot('', a.terms2);
  pages.forEach((p, i) => {
    if (i) doc.addPage([W, Hh]);
    if (latin) for (const o of p) { if (o.r) { doc.setFillColor(o.c); doc.rect(o.x, o.y, o.w, o.h, 'F'); } else { doc.setFont('helvetica', o.b ? 'bold' : 'normal'); doc.setFontSize(o.s); doc.setTextColor(o.c || INK); doc.text(o.t, o.x, o.y, { align: o.e ? 'right' : 'left' }); } }
    else { const cv = document.createElement('canvas'); cv.width = W * 3; cv.height = Hh * 3; const g = cv.getContext('2d'); g.scale(3, 3); g.fillStyle = '#fff'; g.fillRect(0, 0, W, Hh); if (rtl) g.direction = 'rtl'; for (const o of p) { g.fillStyle = o.c || INK; if (o.r) g.fillRect(rtl ? W - o.x - o.w : o.x, o.y, o.w, o.h); else { g.font = font(o.s, o.b); g.textAlign = !o.e === rtl ? 'right' : 'left'; g.fillText(o.t, rtl ? W - o.x : o.x, o.y); } } doc.addImage(cv.toDataURL('image/jpeg', .92), 'JPEG', 0, 0, W, Hh); }
  });
  return doc.output('blob');
}

// ---- spreadsheets ----
const cell = v => { let s = typeof v === 'number' ? String(v) : String(v ?? ''); if (typeof v !== 'number' && /^[=+\-@\t]/.test(s)) s = "'" + s; return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
const csv = rows => '\ufeff' + rows.map(r => r.map(cell).join(',')).join('\r\n');
const heads = s => s.split('|').map(h => tr(h));
const CSVS = {
  csvLines: () => ['every-line-sold', [heads('Booking|Invoice|Client|Trip|Status|Booked|Departs|Returns|Agent|Product|Description|Supplier|Confirmation|Quantity|Cost price|Selling price|Profit|Profit %|Supplier paid'), ...(S.route === 'bookings' ? bookingRows() : bookings()).flatMap(b => liveItems(b).map(it => { const m = lineMoney(it); return [b.ref, b.invoiceNo ? agency().prefix + b.invoiceNo : '', cname(b), b.title, tr(STAGE[stage(b)][0]), b.bookedOn, b.departOn, b.returnOn, b.agent, product(it.kind).n, it.desc, it.supplier, it.conf, num(it.qty ?? 1), m.cost, m.sell, m.profit, m.margin == null ? '' : r2(m.margin), tr(it.paidOut ? 'Yes' : 'No')]; }))]],
  csvClients: () => ['clients', [heads('Name|Email|Phone|Address|Bookings|Selling price|Profit|Owes'), ...clients().map(clientStats).map(({ c, t, owes }) => [c.name, c.email, c.phone, c.address, t.n, t.sell, t.profit, owes])]],
  csvBalances: () => ['balances', [heads('Booking|Invoice|Client|Trip|Due|Total|Paid|Balance|State'), ...sales().map(b => ({ b, m: money(b) })).filter(x => Math.abs(x.m.balance) > .004).map(({ b, m }) => [b.ref, b.invoiceNo ? agency().prefix + b.invoiceNo : '', cname(b), b.title, b.dueOn, m.due, m.paid, m.balance, tr(PAY[payState(b, m)][0])])]],
  csvFlights: () => ['flights', [heads('Airline|Flight|From|To|Leaves|Lands|Cabin|Seats|Booking code|Tickets|Client|Trip'), ...bookings().filter(b => b.status !== 'cancelled').flatMap(segsOf).map(({ s, it, b }) => [s.al, s.no, s.fr, s.to, s.dep, s.arr, tr(s.cls || ''), s.seat, it.conf, it.ticket, cname(b), b.title])]],
};
function parseCsv(t) {
  const rows = []; let r = [], c = '', q = false; t = t.replace(/^\ufeff/, ''); const sep = (t.split('\n')[0].match(/;/g) || []).length > (t.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === sep) { r.push(c); c = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; r.push(c); c = ''; if (r.some(Boolean)) rows.push(r); r = []; } else c += x; }
  r.push(c); if (r.some(Boolean)) rows.push(r); return rows;
}

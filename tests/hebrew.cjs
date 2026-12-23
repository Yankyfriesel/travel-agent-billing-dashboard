// The Hebrew version: every phrase has Hebrew, every screen reads right to left with no English
// left over, and switching keeps what was typed. Books are stored the same way in both languages.
const { open, OUT, store } = require('./lib.cjs'), words = require('./words.cjs'), assert = require('assert'), fs = require('fs');
const SCREENS = ['dashboard', 'bookings', 'flights', 'clients', 'billing', 'sell', 'agency'];

const X = words.load();
assert.deepEqual(words.untranslated(X).filter(s => !['DL', 'JFK', 'FCO'].includes(s)), [], 'phrases without Hebrew');
const holes = s => (s.match(/\{\w+\}/g) || []).sort().join();
for (const [en, he] of Object.entries(X.HEBREW)) {
  assert(!/[<>&"]/.test(he), 'unsafe in a page: ' + he); assert.equal(holes(he), holes(en), 'different values: ' + en);
}
for (const code of Object.keys(X.PLACES)) assert(X.AIRPORTS.has(code), 'no such airport: ' + code);

// Words that stay in Latin letters: codes, addresses, brand names, and the two language names.
const LATIN = /^(English|USD|PDF|PNR|INV|INV-|T-\d+|INV-\d+|CSV|JFK|eSIM|Excel|Google|Sheets|Claude|Contributor|US|AM|PM|Zelle|PayPal)$/;
const leftover = suppliers => {
  const out = new Set(), known = new Set(suppliers.flatMap(s => s.split(/[\s&]+/)));
  const see = s => { for (const w of s.replace(/\S+@\S+/g, '').split(/[\s,.()/:;–]+/)) { const t = w.replace(/^ו?ב?ל?מ?-|[\u200e\u200f\u2066-\u2069]/g, ''); if (/[A-Za-z]{2}/.test(t) && !known.has(t) && !/^[A-Z]{2,3}$|^[A-Z0-9]{2,3} ?\d*$|^[A-Z]{3}\d{3}$|^[A-Z]\d+$/.test(t)) out.add(t + ' ← ' + s.trim().slice(0, 60)); } };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const el = walk.currentNode.parentElement; if (!el.closest('script,style,datalist,.map') || el.closest('.map text')) see(walk.currentNode.data); }
  for (const el of document.querySelectorAll('[aria-label],[title],[placeholder],[data-l],[data-tip]')) for (const a of ['aria-label', 'title', 'placeholder', 'data-l', 'data-tip']) see(el.getAttribute(a) || '');
  for (const el of document.querySelectorAll('input:not([type=hidden]),textarea')) if (!/date|email|checkbox/.test(el.type)) see(el.value);
  return [...out];
};

const wrong = new Set();
async function sample() {
  const { b, p, errs } = await open({ page: 'index.html?lang=he', init: () => { globalThis.untranslated = new Set(); } });
  const go = async h => { await p.evaluate(h => { location.hash = h; }, h); await p.waitForTimeout(60); };
  const suppliers = await p.evaluate(() => [...DB.bookings.values()].flatMap(b => b.items.map(i => i.supplier || '')).filter(Boolean));
  const check = async at => {
    const [dir, wide, miss] = await p.evaluate(() => [document.documentElement.dir, document.documentElement.scrollWidth - innerWidth, [...untranslated]]);
    if (dir !== 'rtl') wrong.add('not right to left: ' + at);
    if (wide > 0) wrong.add(`sideways scroll of ${wide}: ` + at);
    for (const s of miss) wrong.add('no Hebrew: ' + s);
    for (const s of await p.evaluate(leftover, suppliers)) if (!LATIN.test(s.split(' ← ')[0])) wrong.add('English left: ' + s);
  };
  return { b, p, errs, go, check };
}

const widths = async sizes => {
  const { b, p, errs, go, check } = await sample();
  for (const w of sizes) {
    await p.setViewportSize({ width: w, height: 900 });
    for (const s of SCREENS) { await go(s); await check(s + ' ' + w); }
    for (const s of ['bk-s0', 'inv-s0', 'cl-c0']) { await go(s); await check(s + ' ' + w); }
  }
  assert.deepEqual(errs, []); await b.close();
};

// every booking, invoice and client: half of them in each run
const records = async half => {
  const { b, p, errs, go, check } = await sample();
  const all = await p.evaluate(() => [...DB.bookings.keys()].flatMap(k => ['bk-' + k, 'inv-' + k]).concat([...DB.clients.keys()].map(k => 'cl-' + k)));
  for (const h of all.filter((_, i) => i % 4 >> 1 === half)) { await go(h); await check(h); }
  assert.deepEqual(errs, []); await b.close();
};

// each way of looking at the lists, and every form
const buttons = async () => {
  const { b, p, errs, go, check } = await sample();
  for (const s of SCREENS) {
    await go(s); const n = await p.locator('main [data-ui]:not(select), .sky [data-ui]:not(select)').count();
    for (let i = 0; i < n; i++) { const e = p.locator('main [data-ui]:not(select), .sky [data-ui]:not(select)').nth(i); if (await e.isVisible() && await e.evaluate(x => x.tagName === 'BUTTON')) { await e.click(); await p.waitForTimeout(40); await check(s + ' button ' + i); } }
  }
  const form = async (h, sel) => { await go(h); await p.click(sel); await p.waitForTimeout(60); assert(await p.locator('#dlg').isVisible(), sel); await check('form ' + sel); await p.click('#dlg [data-a=closeDlg]'); };
  await form('clients', '[data-x="client:new"]'); await form('cl-c0', '[data-x^="client:"]'); await form('sell', '.sky [data-x]'); await form('bk-s0', '[data-x=pick]'); await form('inv-s0', '[data-x^="pay:"]');
  assert.deepEqual(errs, []); await b.close();
};

// the switch: English, back again, remembered, and a visitor's change survives it
const switching = async () => {
  const { b, p, errs, go } = await sample();
  await go('bk-s0'); await p.fill('#f-title', 'Shani’s trip'); await p.click('#saveb'); await p.waitForTimeout(60);
  await p.click('#lang-en'); await p.waitForTimeout(100);
  assert.deepEqual(await p.evaluate(() => [document.documentElement.lang, document.documentElement.dir, document.title, location.search]), ['en', 'ltr', 'Travel agency billing', '']);
  assert.equal(await p.inputValue('#f-title'), 'Shani’s trip'); await go('bookings');
  const en = await p.locator('main').innerText(); assert(!/[\u05d0-\u05ea]/.test(en), 'Hebrew left in English'); assert(en.includes('Orlando with the children'));
  await p.reload(); await p.waitForTimeout(300); assert.equal(await p.evaluate(() => LANG), 'en');
  await p.click('#lang-he'); await p.waitForTimeout(100); await p.reload(); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => LANG), 'he', 'the choice was not remembered');
  // on a phone only the other language shows; typing that is not saved yet stays
  await p.setViewportSize({ width: 390, height: 800 }); await go('bk-s1'); await p.fill('#f-notes', 'half typed'); assert.equal(await p.locator('.lang button').filter({ visible: true }).count(), 1);
  await p.click('#lang-en'); await p.waitForTimeout(100); assert.equal(await p.inputValue('#f-notes'), 'half typed'); assert.equal(await p.evaluate(() => document.activeElement.id), 'lang-he'); assert.deepEqual(errs, []); await b.close();
};

// real books kept in Hebrew: stored as in English, printed and exported in Hebrew
const books = async () => {
  const o = await open({ page: 'index.html?lang=he', init: store }), q = o.p, db = () => q.evaluate(() => window.__db()), w = (n = 120) => q.waitForTimeout(n);
  await w(300); await q.click('[data-a=start]'); await w(); await q.click('nav a[href="#agency"]'); await q.fill('#f-ag-name', 'נסיעות הדלת הכחולה'); await q.selectOption('#f-ag-currency', 'ILS'); await w(900);
  await q.click('header [data-a=newBooking]'); await w(); await q.click('[data-x="client:new"]'); await q.fill('#dlg [name=name]', 'שרה כהן (Cohen)'); await q.fill('#dlg [name=email]', 'sara@example.com'); await q.click('#dlg .btn.go'); await w();
  await q.click('.quick [data-x=flight]'); await w();
  for (const [k, v] of [['al', 'ly'], ['no', '1'], ['fr', 'tlv'], ['to', 'jfk'], ['dep', '2027-02-10T16:00'], ['arr', '2027-02-10T21:30']]) await q.fill('#f-items-0-segs-0-' + k, v);
  assert.equal((await q.locator('#leg-0-0').innerText()).replace(/[\u200f\u2066-\u2069]/g, ''), 'תל אביב – ניו יורק JFK'); await q.fill('#p-0-cost', '800'); await q.fill('#p-0-sell', '900');
  await q.click('.quick [data-x=insurance]'); await w(); await q.fill('#p-1-sell', '120'); await q.selectOption('#f-status', 'confirmed'); await q.click('#saveb'); await w(250);
  await q.click('[data-a=invoice]'); await w(250); await q.click('[data-x^="pay:"]'); await w(); await q.fill('#dlg [name=amount]', '500'); await q.click('#dlg .btn.go'); await w(250);
  const saved = await db(), bk = saved[Object.keys(saved).find(k => k.startsWith('bookings/'))];
  assert.equal(bk.status, 'confirmed'); assert.deepEqual(bk.items.map(i => i.kind), ['flight', 'insurance']); assert.equal(bk.payments[0].how, 'Card'); assert.equal(bk.items[0].segs[0].cls, 'Economy');
  assert(!/[\u200e\u200f\u2066-\u2069]/.test(JSON.stringify(saved)), 'invisible marks were stored');
  await q.screenshot({ path: OUT + 'he-invoice.png', fullPage: true }); await q.click('[data-a=pdf]'); await w(1500);
  const f = (await q.evaluate(() => window.__files))[0]; assert(f.head.startsWith('%PDF')); fs.writeFileSync(OUT + 'he-inv.pdf', Buffer.from(f.b64.split(',')[1], 'base64'));
  await q.click('nav a[href="#bookings"]'); await w(); await q.click('[data-a^=csv]'); await w(200); const csv = (await q.evaluate(() => window.__files)).pop(); assert(csv.head.includes('מחיר עלות') && csv.head.includes('שרה כהן') && !/[\u2066-\u2069]/.test(csv.head), csv.head);
  await q.click('#lang-en'); await w(200); assert.equal(JSON.stringify(await db()), JSON.stringify(saved), 'switching language changed the books'); assert((await q.locator('main').innerText()).includes('TLV'));
  assert.deepEqual(o.errs, []); await o.b.close();
};

Promise.all([widths([1280, 1000]), widths([760, 390, 320]), records(0), records(1), buttons(), switching(), books()]).then(() => {
  assert.deepEqual([...wrong], []); console.log('hebrew: every screen, record and form, switching, saving, invoice, spreadsheet');
}).catch(e => { console.error('FAIL', e.message, e.actual); process.exit(1); });

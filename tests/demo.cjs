// The page people are sent: sample bookings only, no way into real books, no dead buttons.
const { open, OUT } = require('./lib.cjs'), assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const scripts = h => [...h.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
// Claude is present here, with a store, to prove the page never asks for it.
const init = () => { window.__asked = []; window.claude = { use: async n => { window.__asked.push(n); return null; } }; };
const HIDDEN = '[data-a=start],[data-a^=csv],[data-a=pdf],[data-x=paste],.sec.out';
// The website built from it, added to an iPhone home screen: its icon, its name, and the language it opens in.
const homeScreen = async () => {
  require('../tools/build-site.cjs');
  const site = async (page, init) => { const o = await open({ page: 'site/index.html' + page, init, w: 390 }); return { ...o, lang: () => o.p.evaluate(() => document.documentElement.lang), name: () => o.p.getAttribute('meta[name=apple-mobile-web-app-title]', 'content') }; };
  let s = await site('');
  const icon = await (await s.p.request.get(await s.p.evaluate(() => document.querySelector('link[rel=apple-touch-icon]').href))).body();
  assert.equal(icon.toString('latin1', 1, 4), 'PNG'); assert.deepEqual([icon.readUInt32BE(16), icon.readUInt32BE(20), icon[25]], [180, 180, 2], '180 x 180 with no see-through parts, which an iPhone paints black');
  assert.equal(await s.name(), 'Travel billing'); await s.p.click('#lang-he'); await s.p.waitForTimeout(100);
  assert.equal(await s.p.evaluate(() => location.search), '?lang=he'); assert.equal(await s.name(), 'חיובי נסיעות'); await s.b.close();
  s = await site('?lang=he', () => { navigator.standalone = true; }); assert.equal(await s.lang(), 'he');
  await s.p.click('#lang-en'); await s.p.waitForTimeout(100); await s.p.goto(s.p.url().split('?')[0] + '?lang=he'); await s.p.waitForTimeout(300);
  assert.equal(await s.lang(), 'en', 'the icon forgot the choice made after adding it'); assert.deepEqual(s.errs, []); await s.b.close();
  console.log('demo: home-screen icon, name and language');
};
(async () => {
  assert.deepEqual(scripts(read('demo.html')), scripts(read('index.html')));
  const { b, p, errs } = await open({ init, page: 'demo.html' });
  const seen = async at => {
    assert.equal(await p.locator(HIDDEN).filter({ visible: true }).count(), 0, 'a hidden button shows on ' + at);
    const t = await p.locator('body').innerText();
    assert(!/own books|Sign in|Contributor/i.test(t), 'wrong wording on ' + at);
    assert(/sample bookings/.test(t), 'not marked as sample on ' + at);
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'sideways scroll on ' + at);
  };
  for (const w of [1280, 390]) {
    await p.setViewportSize({ width: w, height: 900 });
    for (const r of ['dashboard', 'bookings', 'flights', 'clients', 'billing', 'sell', 'agency']) { await p.evaluate(r => { location.hash = r; }, r); await p.waitForTimeout(150); await seen(r + ' ' + w); }
    await p.evaluate(() => { location.hash = 'dashboard'; }); await p.waitForTimeout(400); await p.screenshot({ path: OUT + 'demo-' + w + '.png' });
  }
  await p.setViewportSize({ width: 1280, height: 900 });
  await p.evaluate(() => { location.hash = 'bookings'; }); await p.waitForTimeout(150);
  assert.equal(await p.locator('.bk').count(), 48);
  await p.click('.bk >> nth=0'); await p.waitForTimeout(150); await seen('a booking');
  await p.fill('#f-title', 'Tried by a visitor'); await p.click('#saveb'); await p.waitForTimeout(150); await seen('a kept booking');
  await p.click('[data-a=invoice]'); await p.waitForTimeout(200); await seen('an invoice');
  await p.reload(); await p.evaluate(() => { location.hash = 'bookings'; }); await p.waitForTimeout(300);
  assert(!(await p.locator('main').innerText()).includes('Tried by a visitor'), 'a change outlived the visit');
  assert.deepEqual(await p.evaluate(() => window.__asked), []);
  assert.deepEqual(errs, []); console.log('demo: sample only, nothing saved'); await b.close();
  await homeScreen();
})().catch(e => { console.error('FAIL', e); process.exit(1); });

// The page people are sent: sample bookings only, no way into real books, no dead buttons.
const { open, OUT } = require('./lib.cjs'), assert = require('assert'), fs = require('fs'), path = require('path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const scripts = h => [...h.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]);
// Claude is present here, with a store, to prove the page never asks for it.
const init = () => { window.__asked = []; window.claude = { use: async n => { window.__asked.push(n); return null; } }; };
const HIDDEN = '[data-a=start],[data-a^=csv],[data-a=pdf],[data-x=paste],.sec.out';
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
})().catch(e => { console.error('FAIL', e); process.exit(1); });

// Serves the page, opens it in Chromium, and answers its font and PDF-library requests
// from node_modules so the tests need no network.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = +process.env.PORT || 8123;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const lib = f => fs.readFileSync(path.join(ROOT, 'node_modules', f));

exports.OUT = path.join(__dirname, 'out') + path.sep; // screenshots and PDFs, not committed
fs.mkdirSync(exports.OUT, { recursive: true });

const serve = () => new Promise((ok, no) => {
  const s = http.createServer((q, r) => {
    const u = q.url.split('?')[0], f = path.join(ROOT, u === '/' ? 'index.html' : path.normalize(u));
    if (!fs.existsSync(f) || !TYPES[path.extname(f)]) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'content-type': TYPES[path.extname(f)] });
    fs.createReadStream(f).pipe(r);
  });
  s.on('error', no); s.listen(PORT, '127.0.0.1', ok); s.unref();
});

exports.open = async (o = {}) => {
  await serve();
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: o.w || 1280, height: o.h || 900 }, colorScheme: o.dark ? 'dark' : 'light', reducedMotion: 'reduce' });
  await c.route('**fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(https://fonts.gstatic.com/a.woff2)}' }));
  await c.route('**fonts.gstatic.com/**', r => r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: lib('@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2') }));
  await c.route('**cdnjs.cloudflare.com/**', r => r.fulfill({ contentType: 'text/javascript', body: lib('jspdf/dist/jspdf.umd.min.js') }));
  if (o.init) await c.addInitScript(o.init);
  const p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(`http://localhost:${PORT}/` + (o.page || '') + (o.hash || ''));
  await p.waitForTimeout(500);
  return { b, c, p, errs };
};

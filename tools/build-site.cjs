// Builds the public demo website into site/: demo.html as index.html, plus the files it loads.
//   node tools/build-site.cjs
// Upload that folder to any web host.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), OUT = path.join(ROOT, 'site');
const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 26 26'%3E%3Cpath d='M13 1 23.4 7v12L13 25 2.6 19V7Z' fill='%23c2006b'/%3E%3Ccircle cx='13' cy='13' r='3.6' fill='%238fd0f5'/%3E%3C/svg%3E";
const SAY = 'See a travel agency billing system at work: clients, flights, cost and selling prices, invoices and profit. Sample data only.';
let html = fs.readFileSync(path.join(ROOT, 'demo.html'), 'utf8');
const swap = (a, b) => { if (!a.test(html)) throw Error('demo.html changed: ' + a); html = html.replace(a, b); };
swap(/<!-- The page to share[^\n]*\n/, '');
swap(/<meta name="claude:search"[^>]*>/, `<meta name="description" content="${SAY}">\n<meta property="og:title" content="Travel agency billing demo">\n<meta property="og:description" content="${SAY}">\n<link rel="icon" href="${ICON}">
<link rel="apple-touch-icon" href="apple-touch-icon.png">
<meta name="apple-mobile-web-app-title" content="Travel billing">
<meta name="apple-mobile-web-app-capable" content="yes">`);
// The icon, name and full screen a phone uses when someone adds the site to the home screen come from the three lines above.
const files = ['app.css', 'apple-touch-icon.png', ...[...html.matchAll(/<script src="([^"]+)"/g)].map(m => m[1])];
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
fs.writeFileSync(path.join(OUT, 'index.html'), html);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
for (const f of files) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
console.log('site/: index.html and ' + files.length + ' files');

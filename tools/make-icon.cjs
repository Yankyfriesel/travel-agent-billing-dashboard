// Draws apple-touch-icon.png (180 x 180, the iPhone home-screen size) from tools/app-icon.svg.
//   node tools/make-icon.cjs
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 180, height: 180 } });
  await p.setContent('<style>body{margin:0}svg{display:block;width:180px;height:180px}</style>' + fs.readFileSync(path.join(__dirname, 'app-icon.svg'), 'utf8'));
  await p.screenshot({ path: path.join(__dirname, '..', 'apple-touch-icon.png') }); await b.close();
})();

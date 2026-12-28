// Serves the page, opens it in Chromium, and answers its font and PDF-library requests
// from node_modules so the tests need no network.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PORT = +process.env.PORT || 8123;
const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png' };
const lib = f => fs.readFileSync(path.join(ROOT, 'node_modules', f));

exports.OUT = path.join(__dirname, 'out') + path.sep; // screenshots and PDFs, not committed
fs.mkdirSync(exports.OUT, { recursive: true });

let serving; // one server, however many pages a test opens
const serve = () => serving ??= new Promise((ok, no) => {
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
  await c.route('**fonts.googleapis.com/**', r => r.fulfill({ contentType: 'text/css', body: '@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(https://fonts.gstatic.com/archivo-latin-standard-normal.woff2)}@font-face{font-family:Heebo;font-weight:100 900;src:url(https://fonts.gstatic.com/heebo-hebrew-wght-normal.woff2);unicode-range:U+0590-05FF,U+20AA}' }));
  await c.route('**fonts.gstatic.com/**', r => r.fulfill({ contentType: 'font/woff2', headers: { 'access-control-allow-origin': '*' }, body: (f => lib(`@fontsource-variable/${f.split('-')[0]}/files/${f}`))(r.request().url().split('/').pop()) }));
  await c.route('**cdnjs.cloudflare.com/**', r => r.fulfill({ contentType: 'text/javascript', body: lib('jspdf/dist/jspdf.umd.min.js') }));
  if (o.init) await c.addInitScript(o.init);
  const p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto(`http://localhost:${PORT}/` + (o.page || '') + (o.hash || ''));
  await p.waitForTimeout(500);
  return { b, c, p, errs };
};

// Stands in for claude.ai: the saved store, downloads and a Claude that reads one confirmation.
exports.store=()=>{
  const K='mockdb',load=()=>JSON.parse(localStorage.getItem(K)||'{}'),subs=[];const keep=d=>localStorage.setItem(K,JSON.stringify(d));
  const snap=col=>{const d=load(),docs=Object.keys(d).filter(k=>k.startsWith(col+'/')).sort().map(k=>({id:k.split('/')[1],exists:true,data:()=>Object.freeze(d[k])}));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}}};
  const fire=()=>subs.forEach(([c,f])=>setTimeout(()=>f(snap(c)),5));window.__fire=fire;window.__db=load;window.__put=(k,v)=>{const d=load();d[k]=v;keep(d);fire()};window.__files=[];
  const db={collection:c=>({onSnapshot:(f)=>{subs.push([c,f]);setTimeout(()=>f(snap(c)),30);return()=>{}}}),doc:p=>({set:async v=>{if(window.__failWrites)throw{code:'invalid_argument'};const d=load();d[p]=JSON.parse(JSON.stringify(v));keep(d);fire()},delete:async()=>{const d=load();delete d[p];keep(d);fire()}})};
  const sample=async()=>({text:''});sample.json=async p=>{window.__prompt=p;return{title:'Honolulu holiday',client:'Avi <b>Stern</b>',email:'avi@example.com',travellers:2,departOn:'2027-03-02',returnOn:'2027-03-09',items:[{kind:'flight',desc:'Return flights',supplier:'United',conf:'AB12CD',qty:2,cost:410.5,segs:[{al:'UA',no:'363',fr:'EWR',to:'HNL',dep:'2027-03-02T09:00',arr:'2027-03-02T14:30',cls:'Economy'},{al:'UA',no:'362',fr:'HNL',to:'EWR',dep:'2027-03-09T18:00',arr:'2027-03-10T09:10',cls:'Economy'}]},{kind:'nonsense',desc:'Lei greeting',cost:30}]}};
  let hotState=JSON.parse(sessionStorage.getItem('hot')||'{}');
  window.claude={use:async n=>({db,sample,downloads:{save:async f=>{window.__files.push({n:f.filename,size:f.data.size||f.data.length,head:typeof f.data==='string'?f.data.slice(0,400):await f.data.slice(0,8).text(),b64:typeof f.data==='string'?null:await new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f.data)})})}}}[n]||null),hot:{data:hotState,ready:f=>f(hotState),snapshot:f=>{window.__snap=f}}};
};

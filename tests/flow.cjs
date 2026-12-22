const {open,OUT}=require('./lib.cjs');const assert=require('assert');const fs=require('fs');
const init=()=>{ // stand-in for the page's saved store
  const K='mockdb',load=()=>JSON.parse(localStorage.getItem(K)||'{}'),subs=[];const keep=d=>localStorage.setItem(K,JSON.stringify(d));
  const snap=col=>{const d=load(),docs=Object.keys(d).filter(k=>k.startsWith(col+'/')).sort().map(k=>({id:k.split('/')[1],exists:true,data:()=>Object.freeze(d[k])}));return{docs,size:docs.length,empty:!docs.length,metadata:{fromCache:false}}};
  const fire=()=>subs.forEach(([c,f])=>setTimeout(()=>f(snap(c)),5));window.__fire=fire;window.__db=load;window.__put=(k,v)=>{const d=load();d[k]=v;keep(d);fire()};window.__files=[];
  const db={collection:c=>({onSnapshot:(f)=>{subs.push([c,f]);setTimeout(()=>f(snap(c)),30);return()=>{}}}),doc:p=>({set:async v=>{if(window.__failWrites)throw{code:'invalid_argument'};const d=load();d[p]=JSON.parse(JSON.stringify(v));keep(d);fire()},delete:async()=>{const d=load();delete d[p];keep(d);fire()}})};
  const sample=async()=>({text:''});sample.json=async p=>{window.__prompt=p;return{title:'Honolulu holiday',client:'Avi <b>Stern</b>',email:'avi@example.com',travellers:2,departOn:'2027-03-02',returnOn:'2027-03-09',items:[{kind:'flight',desc:'Return flights',supplier:'United',conf:'AB12CD',qty:2,cost:410.5,segs:[{al:'UA',no:'363',fr:'EWR',to:'HNL',dep:'2027-03-02T09:00',arr:'2027-03-02T14:30',cls:'Economy'},{al:'UA',no:'362',fr:'HNL',to:'EWR',dep:'2027-03-09T18:00',arr:'2027-03-10T09:10',cls:'Economy'}]},{kind:'nonsense',desc:'Lei greeting',cost:30}]}};
  let hotState=JSON.parse(sessionStorage.getItem('hot')||'{}');
  window.claude={use:async n=>({db,sample,downloads:{save:async f=>{window.__files.push({n:f.filename,size:f.data.size||f.data.length,head:typeof f.data==='string'?f.data.slice(0,400):await f.data.slice(0,8).text(),b64:typeof f.data==='string'?null:await new Promise(r=>{const x=new FileReader();x.onload=()=>r(x.result);x.readAsDataURL(f.data)})})}}}[n]||null),hot:{data:hotState,ready:f=>f(hotState),snapshot:f=>{window.__snap=f}}};
};
(async()=>{
 const {b,p,errs}=await open({init,w:1280,h:950});const db=()=>p.evaluate(()=>window.__db());const txt=s=>p.locator(s).innerText();const w=(n=120)=>p.waitForTimeout(n);
 await w(300);assert((await txt('#note')).includes('sample bookings'));assert.deepEqual(await db(),{});console.log('sample shown, nothing saved');
 await p.click('[data-a=start]');await w();let d=await db();assert(d['agency/profile'].started);assert.equal((await txt('h1')),'Your books are open');await p.screenshot({path:OUT+'t0.png'});
 assert.equal(await p.locator('#note').innerText(),'');
 // agency details save by themselves
 await p.click('nav a[href="#agency"]');await p.fill('#f-ag-name','Blue Door Travel');await p.fill('#f-ag-taxRate','8.875');await w(900);d=await db();assert.equal(d['agency/profile'].name,'Blue Door Travel');assert.equal(d['agency/profile'].taxRate,8.875);
 // new booking with a new client from inside it
 await p.click('header [data-a=newBooking]');await w();await p.click('[data-x="client:new"]');await p.fill('#dlg [name=name]','Dana <i>Levi</i> & Co');await p.fill('#dlg [name=email]','dana@example.com');await p.fill('#dlg [name=passportExpiry]','2027-06-01');await p.click('#dlg .btn.go');await w();
 assert.equal(await p.locator('#f-clientId option:checked').innerText(),'Dana <i>Levi</i> & Co');
 await p.fill('#f-pax','2');await p.click('.quick [data-x=flight]');await w();
 await p.fill('#f-items-0-segs-0-al','dl');await p.fill('#f-items-0-segs-0-no','234');await p.fill('#f-items-0-segs-0-fr','jfk');await p.fill('#f-items-0-segs-0-to','tlv');assert.equal(await txt('#leg-0-0'),'New York JFK to Tel Aviv');
 await p.fill('#f-items-0-segs-0-dep','2027-02-10T16:00');await p.fill('#f-items-0-segs-0-arr','2027-02-11T09:30');
 await p.fill('#p-0-cost','800');assert.equal(await p.inputValue('#p-0-sell'),'840');await p.fill('#p-0-sell','900');assert.equal(await p.inputValue('#p-0-markup'),'12.5');assert.equal(await p.inputValue('#p-0-cost'),'800');
 await p.click('text=Add a flight');await w();assert.equal(await p.inputValue('#f-items-0-segs-1-fr'),'tlv');await p.fill('#f-items-0-segs-1-arr','2027-02-20T18:00');await p.fill('#f-items-0-segs-1-dep','2027-02-20T12:00');
 // commission product: type the selling price, the cost follows
 await p.click('.quick [data-x=insurance]');await w();await p.fill('#p-1-sell','120');assert.equal(await p.inputValue('#p-1-cost'),'90');assert.equal(await p.inputValue('#p-1-qty'),'2');
 await p.click('[data-x=pick]');await p.fill('#pq','lounge');await w();assert.equal(await p.locator('#pick button').count(),1);await p.fill('#pq','');await p.screenshot({path:OUT+'t1.png'});await p.fill('#pq','planning');await p.click('#pick button');await w();
 assert(await p.isChecked('#tx-2'));
 const s1=await txt('#sumt');assert(s1.includes('$2,190.00')&&s1.includes('$1,780.00')&&s1.includes('$410.00')&&s1.includes('$13.31'),s1);
 // leaving with unsaved work asks first
 await p.click('nav a[href="#clients"]');await w();assert((await txt('#dlg')).includes('Save your changes?'));assert((await p.evaluate(()=>location.hash)).startsWith('#bk-'));
 const snap=await p.evaluate(()=>window.__snap());assert.equal(snap.draft.items.length,3);
 await p.click('[data-a=leaveSave]');await w(250);assert.equal(await p.evaluate(()=>location.hash),'#clients');d=await db();const id=Object.keys(d).find(k=>k.startsWith('bookings/'));const bk=d[id];
 assert.equal(bk.departOn,'2027-02-10');assert.equal(bk.returnOn,'2027-02-20');assert.equal(bk.title,'Tel Aviv');assert.equal(bk.items[0].segs[0].fr,'JFK');assert.equal(bk.items[0].supplier,'Delta');assert.equal(bk.items[0].segs[0].no,'234');console.log('booking saved',bk.ref);
 assert.equal(await p.locator('#ctable i').count(),0);
 await p.click('nav a[href="#dashboard"]');await w();const tk=await txt('.main-tk');assert(tk.includes('$2,190')&&tk.includes('$1,780')&&tk.includes('$410')&&tk.includes('18.7%'),tk);assert.equal(await p.locator('#map .arc').count(),1);await p.screenshot({path:OUT+'t2.png'});
 // invoice, number, pdf
 await p.click('nav a[href="#bookings"]');await p.click('.bk');await w();await p.click('[data-a=invoice]');await w(250);assert.equal(await txt('h1'),'Invoice INV-1001');const inv=await txt('.sheet');assert(!/Cost|1,780|\$800\.00|\$90\.00/.test(inv),'cost leaked');assert(inv.includes('$2,203.31'));
 await p.click('[data-a=pdf]');await w(1200);let f=(await p.evaluate(()=>window.__files))[0];assert(f.head.startsWith('%PDF'));fs.writeFileSync(OUT+'inv.pdf',Buffer.from(f.b64.split(',')[1],'base64'));console.log(f.n,f.size);
 // payment
 await p.click('[data-x^="pay:"]');assert.equal(await p.inputValue('#dlg [name=amount]'),'2203.31');await p.fill('#dlg [name=amount]','1000');await p.click('#dlg .btn.go');await w(200);assert((await txt('.sheet')).includes('$1,203.31'));
 await p.click('nav a[href="#billing"]');await w();assert((await txt('main')).includes('INV-1001'));await p.click('#sg-bill-out');await w();assert.equal(await p.locator('main tbody tr').count(),2);await p.click('main tbody tr:first-child [data-a=paySup]');await w();assert.equal(await p.locator('main tbody tr').count(),1);await p.click('#toasts button >> nth=-1');await w();assert.equal(await p.locator('main tbody tr').count(),2);
 await p.click('#sg-bill-in');await p.click('text=Remind');await w();assert((await p.inputValue('#rem')).includes('$1,203.31'));await p.screenshot({path:OUT+'t3.png'});await p.keyboard.press('Escape');
 // paste a confirmation from the bookings page
 await p.click('nav a[href="#bookings"]');await p.click('[data-x=paste]');await p.fill('#dlg textarea','UA confirmation ...');await p.click('#paste-go');await w(250);assert((await txt('h1')).includes('Honolulu holiday'));assert.equal(await p.inputValue('#p-0-cost'),'410.5');assert.equal(await p.inputValue('#p-0-sell'),'431.03');assert.equal(await p.locator('.line').count(),2);await p.screenshot({path:OUT+'t4.png',fullPage:true});await p.click('#saveb');await w(200);
 // another person changes the booking while it is open and edited here
 const id2=(await p.evaluate(()=>location.hash)).slice(4);await p.fill('#f-title','Mine');await p.evaluate(i=>{const d=window.__db()['bookings/'+i];window.__put('bookings/'+i,{...d,title:'Theirs',savedAt:1})},id2);await w();assert.equal(await p.inputValue('#f-title'),'Mine');await p.click('#saveb');await w();assert((await txt('#dlg')).includes('Someone else'));await p.click('[data-a=takeTheirs]');await w();assert.equal(await p.inputValue('#f-title'),'Theirs');
 // delete and undo
 await p.click('[data-a=delBooking]');await w(250);assert.equal(await p.locator('.bk').count(),1);await p.click('#toasts button >> nth=-1');await w(200);assert.equal(await p.locator('.bk').count(),2);
 await p.fill('#ui-q','honolulu');await w();assert.equal(await p.locator('.bk').count(),1);assert.equal(await p.evaluate(()=>document.activeElement.id),'ui-q');await p.fill('#ui-q','');
 await p.click('[data-a=csvLines]');await w();f=(await p.evaluate(()=>window.__files)).at(-1);console.log(f.n,f.head.split('\r\n').slice(0,2));
 // import clients
 await p.click('nav a[href="#clients"]');await p.click('[data-x=importc]');await p.setInputFiles('#cfile',{name:'c.csv',mimeType:'text/csv',buffer:Buffer.from('Full Name,Email Address,Mobile\n"Cohen, Rae",rae@example.com,555\nDup,dana@example.com,1\nמשה כהן,m@example.com,2\n')});await p.click('#dlg .btn.go');await w(300);assert((await txt('#toasts')).includes('2 clients added, 1 skipped'),await txt('#toasts'));
 // a non-Latin name still makes a PDF
 await p.evaluate(()=>{const d=window.__db(),k=Object.keys(d).find(k=>k.startsWith('bookings/')),c=Object.keys(d).find(k=>d[k].name==='משה כהן');window.__put(k,{...d[k],clientId:c.split('/')[1],savedAt:5});location.hash='inv-'+k.split('/')[1]});await w(300);await p.click('[data-a=pdf]');await w(1200);f=(await p.evaluate(()=>window.__files)).at(-1);fs.writeFileSync(OUT+'inv2.pdf',Buffer.from(f.b64.split(',')[1],'base64'));console.log(f.n,f.size);
 // rates
 await p.click('nav a[href="#sell"]');await p.fill('#rate-insurance','30');await p.press('#rate-insurance','Tab');await w();d=await db();assert.equal(d['catalog/insurance'].r,30);
 // saved books open again after a reload, with unsaved work restored
 await p.click('nav a[href="#bookings"]');await p.click('.bk >> nth=0');await w();await p.fill('#f-notes','half typed');await p.evaluate(()=>sessionStorage.setItem('hot',JSON.stringify(window.__snap())));await p.goto('about:blank');await p.goto('http://localhost:8123/#dashboard');await w(700);assert.equal(await p.inputValue('#f-notes'),'half typed');console.log('unsaved work restored');
 // refused write is reported
 await p.evaluate(()=>{window.__failWrites=true});await p.click('#saveb');await w(200);assert((await txt('#toasts')).includes('Not saved'));assert((await txt('#dirty')).includes('not saved'));
 console.log('errors',errs);await b.close();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});

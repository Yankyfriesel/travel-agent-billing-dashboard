const fs=require('fs'),vm=require('vm');const D=require('path').join(__dirname,'..')+'/';
const src=['lang','hebrew','geo','icons','catalog','core','sample'].map(f=>fs.readFileSync(D+f+'.js','utf8')).join('\n');
const assert=require('assert');
vm.runInThisContext(src+`
globalThis.X={num,r2,reprice,lineMoney,money,payState,stage,sum,breakdown,periodRange,months12,sampleBooks,gaps,routeOf,addMonths,monthEnd,daysBetween,addDays,inRange,PRODUCTS,ICONS,gcKm,airport,passportFlag,GROUPS,AIRPORTS}`);
const x=globalThis.X;
assert.equal(x.r2(1.005),1.01);assert.equal(x.num('1,234.50'),1234.5);
let it={kind:'hotel',rate:11.111,qty:2};x.reprice(it,'cost','100');assert.equal(it.sell,111.11);
x.reprice(it,'sell','120');assert.equal(it.cost,100);assert(Math.abs(it.rate-20)<1e-9);
x.reprice(it,'markup','30');assert.equal(it.sell,130);x.reprice(it,'margin','20');assert.equal(it.sell,125);
it={kind:'cruise',rate:100/9,qty:1};x.reprice(it,'sell','5000');assert.equal(it.cost,4500);x.reprice(it,'margin','12');assert.equal(it.cost,4400);assert.equal(it.sell,5000);
x.reprice(it,'cost','4300');assert.equal(it.sell,5000);
let b={status:'cancelled',items:[{kind:'hotel',cost:5,sell:9},{kind:'cancelfee',cost:0,sell:100}],payments:[{amount:150}]};assert.equal(x.money(b).sell,100);assert.equal(x.payState(b),'refund');
b={status:'confirmed',taxRate:8.875,items:[{kind:'plan',sell:150,taxable:true}],payments:[]};assert.equal(x.money(b).due,163.31);
assert.equal(x.addMonths('2026-03-31',-1),'2026-02-28');assert.equal(x.addMonths('2026-02-28',1),'2026-03-31');assert.equal(x.addMonths('2026-12-22',-12),'2025-12-22');
assert.equal(x.daysBetween('2026-03-01','2026-04-01'),31);
console.log(x.periodRange('month','booked'),x.periodRange('quarter','travel'),x.periodRange('y12','booked'));
for(const p of x.PRODUCTS){assert(x.ICONS[p.i],p.i);assert(x.GROUPS.some(g=>g.k===p.g))}for(const g of x.GROUPS)assert(x.ICONS[g.i],g.i);
console.log(x.PRODUCTS.length,'products');
const s=x.sampleBooks();const sales=s.bookings.filter(b=>b.status!=='quote');
for(const p of ['month','quarter','year','y12','all']){const r=x.periodRange(p,'booked');const c=x.sum(x.inRange(sales,'booked',r));const q=r.prev&&x.sum(x.inRange(sales,'booked',r.prev));console.log(p,c.n,c.sell,c.profit,c.margin&&c.margin.toFixed(1),'| prev',q&&q.n,q&&q.profit)}
const bd=x.breakdown(sales,(b,i)=>i.kind);const tot=x.sum(sales);assert(Math.abs(bd.reduce((a,r)=>a+r.profit,0)-tot.profit)<.01);
console.log(bd.slice(0,6).map(r=>[r.k,r.n,r.profit,r.margin.toFixed(0)].join(' ')));
const st={};for(const b of s.bookings){const k=x.stage(b)+'/'+x.payState(b);st[k]=(st[k]||0)+1}console.log(st);
console.log(s.bookings.flatMap(b=>x.gaps(b).map(g=>b.title+':'+g)));
console.log(s.bookings.filter(b=>x.passportFlag(b,s.clients.find(c=>c.id===b.clientId))).map(b=>b.title));
console.log(JSON.stringify(s.bookings[0].items[0]));
console.log(x.months12(sales,'booked',x.periodRange('y12','booked')).map(m=>m.a.slice(0,7)+' '+m.sell));

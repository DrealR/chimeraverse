import test from 'node:test'
import assert from 'node:assert/strict'
import {cheapest,strongest,widest,level,carry} from './way.mjs'

const dice=seed=>()=>(seed=(seed*1103515245+12345)%2147483648)/2147483648
// A random map of n places. cost(r) makes each step.
const map=(r,n,cost)=>{const m={};for(let i=0;i<n;i++){m['p'+i]=[];for(let j=0;j<n;j++)if(i!==j&&r()<.4)m['p'+i].push(['p'+j,cost(r,i,j)])}return m}
// The slow, sure answer: try every road again and again until nothing changes.
const slow=(m,from,start,join,better)=>{const d={[from]:start};for(let k=0;k<Object.keys(m).length;k++)for(const a in m)if(a in d)for(const [b,c] of m[a]){const v=join(d[a],c);if(!(b in d)||better(v,d[b]))d[b]=v}return d}
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e*(1+Math.abs(b)),`${a} is not ${b}`)

test('the cheapest way is the one a slow, sure search finds, on 200 maps',()=>{
  const r=dice(7);for(let k=0;k<200;k++){const m=map(r,8,r=>Math.floor(r()*9)),s=slow(m,'p0',0,(a,c)=>a+c,(a,b)=>a<b),w=cheapest('p0',p=>m[p])
    for(const p in m){assert.equal(w.cost(p),s[p]??null);if(p in s){const road=w.road(p);let sum=0;for(let i=1;i<road.length;i++)sum+=Math.min(...m[road[i-1]].filter(e=>e[0]===road[i]).map(e=>e[1]));assert.equal(sum,s[p]);assert.equal(road[0],'p0')}else assert.equal(w.road(p),null)}}})
test('a step that pays you back is refused, and so is a step that is not a number',()=>{
  for(const c of [-1,-1e-3,NaN,Infinity,'2',undefined])assert.throws(()=>cheapest('a',p=>p==='a'?[['b',c]]:[]),/step/)
  for(const c of [1.01,-.1,NaN])assert.throws(()=>strongest('a',p=>p==='a'?[['b',c]]:[]),/step/)})
test('what survives multiplies: the strongest way is the cheapest way through the logarithms',()=>{
  const r=dice(11);for(let k=0;k<200;k++){const m=map(r,8,r=>.05+.95*r()),w=strongest('p0',p=>m[p]),l=cheapest('p0',p=>m[p].map(([q,s])=>[q,-Math.log(s)]))
    for(const p in m)w.cost(p)===null?assert.equal(l.cost(p),null):near(w.cost(p),Math.exp(-l.cost(p)))}})
test('a wall that lets nothing through is no road, and neither is a gap with no width',()=>{for(const f of [strongest,widest]){const w=f('a',p=>p==='a'?[['b',0]]:[]);assert.equal(w.cost('b'),null);assert.equal(w.road('b'),null)}})
test('falling looks like a gift until you count the height, then the answer is right',()=>{
  const r=dice(23);let gifts=0;for(let k=0;k<200;k++){const h=Array.from({length:8},()=>Math.floor(r()*50)),m=map(r,8,(r,i,j)=>h[j]-h[i]+Math.floor(r()*6)),high=p=>h[+p.slice(1)]
    if(Object.values(m).flat().some(e=>e[1]<0))gifts++
    const s=slow(m,'p0',0,(a,c)=>a+c,(a,b)=>a<b),w=cheapest('p0',level(p=>m[p],high))
    for(const p in m)if(p in s)near(w.cost(p)+high(p)-high('p0'),s[p])}
  assert.ok(gifts>150);assert.throws(()=>cheapest('top',p=>p==='top'?[['street',-40]]:[]),/height/)})
test('a loop that really makes energy out of nothing is refused at any height',()=>{
  const m={a:[['b',3]],b:[['a',-4]]},r=dice(5);for(let k=0;k<50;k++){const h={a:r()*99,b:r()*99};assert.throws(()=>cheapest('a',level(p=>m[p],p=>h[p])),/step/)}})
test('a tank is only a bigger map: the short road runs dry, so you go by the spring',()=>{
  const m={home:[['cliff',1,6],['spring',3,3]],cliff:[['city',1,6]],spring:[['city',4,8]],city:[]},w=carry('home',p=>m[p],{full:10,fills:['spring']})
  assert.deepEqual(w.road('city'),['home','spring','city']);assert.equal(w.cost('city'),7)
  assert.deepEqual(carry('home',p=>m[p],{full:12,fills:[]}).road('city'),['home','cliff','city'])
  assert.equal(carry('home',p=>m[p],{full:5,fills:[]}).cost('city'),null)})
test('the same map told in another order gives the same road, ties and all',()=>{
  const r=dice(31);for(let k=0;k<100;k++){const m=map(r,9,r=>Math.floor(r()*3)),a=cheapest('p0',p=>m[p]),b=cheapest('p0',p=>[...m[p]].reverse());for(const p in m)assert.deepEqual(a.road(p),b.road(p))}})
test('an endless map stops when it arrives, and says so when it never does',()=>{
  const line=p=>[[String(+p+1),1]];assert.equal(cheapest('0',line,{to:'500'}).cost('500'),500);assert.throws(()=>cheapest('0',line,{to:'-1',limit:2000}),/too big/)})

test('the widest way is the one a slow, sure search finds, and its road really is that wide',()=>{
  const r=dice(41);for(let k=0;k<200;k++){const m=map(r,8,r=>1+Math.floor(r()*9)),s=slow(m,'p0',Infinity,Math.min,(a,b)=>a>b),w=widest('p0',p=>m[p])
    for(const p in m){assert.equal(w.cost(p),s[p]??null);if(p in s&&p!=='p0'){const road=w.road(p);assert.equal(Math.min(...road.slice(1).map((q,i)=>Math.max(...m[road[i]].filter(e=>e[0]===q).map(e=>e[1])))),s[p])}}}
  for(const c of [-1,NaN,'3'])assert.throws(()=>widest('a',p=>p==='a'?[['b',c]]:[]),/step/)})
test('turning bandwidth upside down is not enough for adding: many good pipes add up to look worse than one bad one',()=>{
  const m={a:[['b',5],['x',8]],x:[['y',8]],y:[['b',8]],b:[]},flip=p=>m[p].map(([q,c])=>[q,9-c+1])
  assert.deepEqual(cheapest('a',flip).road('b'),['a','b']);assert.equal(widest('a',p=>m[p]).cost('b'),8)})
test('it is enough when each narrower pipe costs more than all the wider ones together',()=>{
  const r=dice(43);for(let k=0;k<200;k++){const m=map(r,7,r=>1+Math.floor(r()*9)),w=widest('p0',p=>m[p]),c=cheapest('p0',p=>m[p].map(([q,b])=>[q,7**(9-b)]))
    for(const p in m){const road=c.road(p);if(p==='p0'||!road){assert.equal(w.road(p)===null,road===null);continue}
      assert.equal(Math.min(...road.slice(1).map((q,i)=>m[road[i]].find(e=>e[0]===q)[1])),w.cost(p))}}})

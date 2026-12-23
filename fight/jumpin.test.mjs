import test from 'node:test'
import assert from 'node:assert/strict'
import {makeJumps,drawJumps,burst,NEAR,RUN,AGAIN} from './jumpin.mjs'
const {hypot}=Math,len=a=>hypot(...a),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const body=(i,side,x,o={})=>({i,side,x:[...x],v:[0,0,0],out:false,hold:null,heldBy:[],...o}),D=1/60
const tint=i=>[[1,.2,.1],[.1,.4,1],[.2,1,.3],[1,1,.2]][i]??[1,1,1]
const pen=()=>{const all=[],p=k=>(...a)=>all.push([k,...a]);return {all,glow:p('glow'),lamp:p('lamp'),shell:p('shell'),ring:p('ring')}}
const lines=p=>p.all.filter(([k,a,b])=>k==='glow'&&len(sub(a,b))>.05)
const out=()=>{const s=[];return {s,spark:(x,v,life,w,c)=>s.push({x,v,life,w,c}),puff:()=>{},r:()=>.37}}

test('two who change places: each runs from where they really were to where they are now',()=>{
  const j=makeJumps(),s={time:4,f:[body(0,'a',[60,10,0]),body(1,'b',[0,5,40]),body(2,'a',[-30,20,0])]}
  j.hear([{type:'tag',at:[15,15,0],by:0,to:2,from:[-30,20,0],into:[60,10,0]}],s);j.step(D,s)
  const t=j.list.filter(q=>q.kind==='tag');assert.equal(t.length,2);assert.deepEqual(t.find(q=>q.by===0).from,[-30,20,0]);assert.deepEqual(t.find(q=>q.by===2).from,[60,10,0])
  // the law's event says where each of them stood. The one it names first stood at `from`
  const at=i=>s.f[i].x;let near=1e9;for(let n=0;n<Math.ceil(RUN*60)+1;n++){const p=pen();drawJumps(p,j,{at,tint});for(const [,a,b] of lines(p))for(const q of [a,b])near=Math.min(near,len(sub(q,at(0))));j.step(D,s)}
  assert.ok(near<3,`the light of the first one ends ${near} m from them`)
  for(let n=0;n<120;n++)j.step(D,s);assert.equal(j.list.length,0)
})
test('who is held is what the law says, from the first picture to the last',()=>{
  const j=makeJumps(),s={time:0,f:[body(0,'a',[0,30,0],{hold:{to:1}}),body(1,'b',[2,30,0],{heldBy:[0]}),body(2,'a',[90,30,0])]};j.step(D,s);assert.deepEqual(j.held.map(h=>[h.by,h.to,h.kind]),[[0,1,'foe']])
  s.f[0].hold={to:2};s.f[1].heldBy=[];s.f[2].heldBy=[0];j.step(D,s);assert.deepEqual(j.held.map(h=>[h.by,h.to,h.kind]),[[0,2,'friend']])
  s.f[0].hold=null;s.f[2].heldBy=[];j.step(D,s);assert.equal(j.held.length,0)
  s.f[0].hold={piece:{},to:-1};j.step(D,s);assert.equal(j.held.length,0,'a piece of the city is nobody')
})
const pair=()=>({time:0,f:[body(0,'a',[0,30,0]),body(1,'b',[4,30,0]),body(2,'a',[0,30,200])]})
test('two on one is said once, when the second one gets there, with where they came from',()=>{
  const j=makeJumps(),s=pair();j.hear([{type:'hit',at:[2,30,0],by:0,to:1}],s)
  let first=null;for(let n=0;n<90;n++){s.time+=D;s.f[2].x[2]=Math.max(3,200-n*4);j.step(D,s);const q=j.list.find(q=>q.kind==='two');if(q&&!first){first={...q,n};assert.ok(len(sub(s.f[2].x,s.f[1].x))<=NEAR)}}
  assert.ok(first,'nobody saw it');assert.equal(first.by,2);assert.equal(first.with,0);assert.equal(first.to,1);assert.ok(first.from[2]>40&&first.from[2]<200,`from ${first.from}`);assert.equal(j.told,1)
  for(let n=0;n<60*(AGAIN-1);n++){s.time+=D;s.f[2].x[2]=n%40<20?3:60;j.step(D,s)}assert.equal(j.told,1,'in and out again is the same visit')
})
test('two on one is not said of a duel, of friends, of the fallen, or of three who only fly past',()=>{
  const none=(set,ev=[{type:'hit',at:[0,0,0],by:0,to:1}])=>{const j=makeJumps(),s=pair();set(s);j.hear(ev,s);for(let n=0;n<60;n++){s.time+=D;j.step(D,s)}return j.told}
  assert.equal(none(s=>{s.f.length=2}),0);assert.equal(none(s=>{s.f[2].x=[3,30,0];s.f[2].side='b'}),0);assert.equal(none(s=>{s.f[2].x=[3,30,0];s.f[2].out=true}),0);assert.equal(none(s=>{s.f[2].x=[3,30,0];s.f[1].out=true}),0);assert.equal(none(s=>{s.f[2].x=[3,30,0]},[]),0);assert.equal(none(s=>{s.f[2].x=[3,30,0]}),1)
})
test('the three do not look alike',()=>{
  const s=pair();s.f[2].x=[3,30,2];const at=i=>s.f[i]?.x
  const tag=out();burst({type:'tag',by:0,to:2,from:[0,0,0],into:[50,0,0],at:[25,0,0]},{tint,out:tag});for(const q of tag.s)assert.ok(Math.abs(q.v[0])<.2*len(q.v),'light of a switch leaves across the way they went')
  const grab=out();burst({type:'grab',at:[0,30,0],by:0,to:1},{tint,out:grab,body:at});for(const q of grab.s)assert.ok(dot(q.v,sub(at(1),q.x))>0,'light of a grab closes on the one who is held')
  const two=out();burst({type:'two',at:[4,30,0],by:2,with:0,to:1,from:[0,30,90]},{tint,out:two,body:at});assert.ok(new Set(two.s.map(q=>q.c.map(v=>v/Math.max(...q.c)).map(v=>v.toFixed(2)).join())).size===2,'both their colours')
  assert.equal(burst({type:'grab',at:[0,30,0],by:0,to:-1},{tint,out:out(),body:at}),null,'a slab in the hand has its own look');assert.equal(burst({type:'hit',at:[0,0,0]},{tint,out:out()}),null)
})
test('nothing that is broken gets in, and a full sky stays cheap',()=>{
  const j=makeJumps();for(const e of [null,{},{type:'tag'},{type:'tag',by:0,to:1,from:[NaN,0,0],into:[0,0,0]},{type:'tag',by:9,to:8,from:[0,0,0],into:[1,0,0]},{type:'grab',at:null,by:0,to:1},{type:'hit',to:77}])j.hear([e],pair())
  j.hear(null,null);j.step(D,null);j.step(NaN,pair());assert.equal(j.list.length,0);assert.equal(burst({type:'tag',by:0,to:1,from:[NaN,0,0],into:[0,0,0]},{tint,out:out()}),null)
  const s={time:0,f:Array.from({length:12},(_,i)=>body(i,i%2?'b':'a',[i,30,0]))};for(let i=0;i<12;i+=2){s.f[i].hold={to:i+1};s.f[i+1].heldBy=[i]}
  for(let n=0;n<40;n++)j.hear([{type:'tag',by:0,to:2,from:[0,0,0],into:[80,0,0],at:[40,0,0]},{type:'hit',at:[0,0,0],by:0,to:1}],s);j.step(D,s)
  const p=pen(),q=pen(),at=i=>s.f[i]?.x;drawJumps(p,j,{at,tint});drawJumps(q,j,{at,tint,calm:true});assert.ok(p.all.length<=260,`${p.all.length}`);assert.ok(q.all.length<p.all.length)
  for(const [,...a] of p.all)assert.ok(a.flat().every(v=>v===undefined||Number.isFinite(v)));drawJumps(pen(),j,{at:()=>null,tint});j.clear();assert.equal(j.list.length+j.held.length,0)
})

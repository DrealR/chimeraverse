// The picture of a saber that left its hand: near it, both in it, one cut, and then the fight again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP} from './arena.mjs'
import {makeTale,FALLS,COMES,HOME,RESTS,CLOSE,BESIDE} from './tale.mjs'
import {lens,opening,turn} from './voyage.mjs'
const idle={move:[0,0,0]},aspect=16/9,sub=(a,b)=>a.map((v,k)=>v-b[k]),dot=(a,b)=>a.reduce((n,v,k)=>n+v*b[k],0),len=a=>Math.hypot(...a)
const open=()=>{const a=arena({seed:5,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,city:'sky'}),s=a.s;s.f.forEach((f,i)=>{f.x=[i?9:-9,75,0];f.v=[0,0,0];f.p=[0,0,0]});return {a,s,D:a.arms(),tale:makeTale()}}
const see=(g,over={})=>g.tale.shot(g.s,g.D,1/60,{place:n=>g.D.things[n].x,at:i=>g.s.f[i].x,solid:()=>false,aspect,last:g.last,...over})
const on=(shot,x)=>{const l=lens(shot),o=opening(shot.wide,aspect),u=[l.r[1]*l.f[2]-l.r[2]*l.f[1],l.r[2]*l.f[0]-l.r[0]*l.f[2],l.r[0]*l.f[1]-l.r[1]*l.f[0]],d=sub(x,l.eye),z=dot(d,l.f);return {z,x:dot(d,l.r)/z/o.tx,y:dot(d,u)/z/o.ty}}
const go=(g,secs,hands=[idle,idle])=>{const out=[];for(let i=0;i<secs*60;i++){g.a.step(typeof hands==='function'?hands(i):hands);g.a.step(typeof hands==='function'?hands(i):hands);g.last=see(g)??g.last;out.push(g.tale.on?{...g.last,at:[...g.D.things[0].x],own:[...g.s.f[0].x]}:null)}return out}

test('while nobody loses anything there is no story',()=>{const g=open();assert(go(g,1).every(q=>q===null))})
test('a saber knocked away: one cut, close to it, in the picture all the way, and then it is over',()=>{
  const g=open();go(g,.2);g.D.part(g.D.things[0],[.3,.6,.4],14,'clash',1);const all=go(g,4),told=all.filter(Boolean);assert(told[0]&&all[0],'at once');assert(told[0].cut);assert(told.slice(1).every(q=>!q.cut),'one cut')
  assert(told.length<=FALLS*60+2&&told.length>60,'it is over '+told.length);for(const q of told){const p=on(q,q.at);assert(p.z>2&&p.z<CLOSE+6&&Math.abs(p.x)<1&&Math.abs(p.y)<1,JSON.stringify(p))}
  const own=on(told[10],told[10].own);assert(own.z>1&&Math.abs(own.x)<1&&Math.abs(own.y)<1,'and so is whoever lost it')
  for(let i=1;i<told.length;i++){assert(Math.abs(turn(told[i-1].yaw,told[i].yaw))<.09,'no snap');assert(told[i].x.every(Number.isFinite))}
})
test('somebody calls it: the picture goes to them without a cut, and ends with it in the hand',()=>{
  const g=open();go(g,.2);g.D.part(g.D.things[0],[0,.2,1],26,'clash',1);go(g,.9);const f=g.s.f[0];f.charge=3e7;const all=go(g,4,()=>[{move:[0,0,0],call:true},idle]),told=all.filter(Boolean);assert.equal(g.D.things[0].by,0,'it came');assert(told.length>12&&told.every(q=>!q.cut));assert(all.at(-1)===null)
  const last=told.at(-1),p=on(last,last.own);assert(p.z>2&&p.z<BESIDE+6&&Math.abs(p.x)<1&&Math.abs(p.y)<1,JSON.stringify(p))
})
test('after a story it rests, a round that ends stops it, and it never touches the fight',()=>{
  const g=open();go(g,.2);g.D.part(g.D.things[0],[0,1,0],14,'hit',1);go(g,FALLS+.2);assert.equal(g.tale.on,null);g.D.part(g.D.things[1],[0,1,0],14,'hit',0);assert(go(g,.5).every(q=>q===null),'a rest')
  const h=open();go(h,.2);h.D.part(h.D.things[0],[0,1,0],14,'hit',1);go(h,.3);assert(h.tale.on);h.s.phase='over';assert.equal(see(h),null);assert.equal(h.tale.on,null)
  const a=open(),b=open();for(const q of [a,b]){for(let i=0;i<60;i++){q.a.step([idle,idle]);if(i===10)q.D.part(q.D.things[0],[0,1,0],14,'hit',1);if(q===a)see(q)}}assert.equal(a.a.print?.(),b.a.print?.());assert.deepEqual(a.s.f.map(f=>f.x),b.s.f.map(f=>f.x))
  assert.equal(makeTale().shot(a.s,null,1/60,{place:()=>[0,0,0],at:()=>[0,0,0],aspect}),null,'a fight without sabers that fall')
})
test('somebody takes hold of somebody: that is the bigger story, so this one gives the picture back at once',()=>{
  const g=open();go(g,.2);g.D.part(g.D.things[0],[0,.2,1],14,'clash',1);go(g,.3);assert(g.tale.on);g.s.f[0].heldBy.push(1);assert.equal(see(g),null);assert.equal(g.tale.on,null);assert.equal(see(g),null,'and it does not begin again')
  const h=open();go(h,.2);h.s.f[1].heldBy.push(0);h.D.part(h.D.things[0],[0,.2,1],14,'clash',1);assert.equal(see(h),null,'nor does it begin while somebody is held')
})
test('a picture with nobody in it is no picture: when both of them fly off, the story is over before the eye misses them',()=>{
  const g=open();go(g,.2);g.D.part(g.D.things[0],[.3,.6,.4],14,'clash',1);const off=()=>{for(const [i,f] of g.s.f.entries()){f.v=[130,-90,i?8:-8];f.p=f.v.map(v=>v*f.mass)}};let gone=0,most=0,end=null
  for(let i=0;i<150;i++){if(i>12)off();g.a.step([idle,idle]);g.a.step([idle,idle]);const q=see(g);g.last=q??g.last;if(!q){end=i;break}const there=g.s.f.some(f=>{const p=on(q,f.x);return p.z>1&&Math.abs(p.x)<1&&Math.abs(p.y)<1});gone=there?0:gone+1;most=Math.max(most,gone)}
  assert(end!==null&&end<100,'it is over at '+end);assert(most<=12,'nobody to be seen for '+most+' pictures')
})

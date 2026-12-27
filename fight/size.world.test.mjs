// Growing and shrinking in a running fight. An open street with walls where they are needed, two people, no machine.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still,STEP} from './arena.mjs'
import {makeGrid} from './law.mjs'
import {velocity} from './clash.mjs'
import {worlds} from './voyage.mjs'
import {copy,back} from './kept.mjs'
import {carry} from './aloft.mjs'
import {SIZES,sizeOf} from './size.mjs'
import {bodyProfile,scale_light_cost,scaleToByte} from './body-scale/index.mjs'
const len=a=>Math.hypot(...a),near=(a,b,by,why='')=>assert.ok(Math.abs(a-b)<=by,`${why} ${a} and ${b}`)
const town=blocks=>{const g=makeGrid(144,80,144,2);for(let x=0;x<144;x++)for(let z=0;z<144;z++)g.set(x,0,z,2);for(const [x0,x1,y0,y1,z0,z1,id=5] of blocks)for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++)g.set(x,y,z,id);return g}
const say=(o={})=>({...still,jobs:[],on:[],...o})
function scene({blocks=[],fly=false,gap=30,h=60,atoms=6,blade=false,sizes=true,things=false,minds=[false,false],seed=5}={}){
  const a=arena({seed,tempo:true,sizes,minds,pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things,seas:true,wakes:true,city:town(blocks),climb:{home:0,worlds}}),s=a.s,S=s.climb
  for(let k=0;k<2;k++){S.atoms[k]=atoms;S.wings[k]=true}
  s.f[0].x=[0,fly?h:4.2,0];s.f[1].x=[gap,fly?h:4.2,0]
  for(let i=0;i<120;i++)a.step([0,1].map(()=>say({on:fly&&i>10&&i<50?['rise']:[],jobs:fly&&(i===10||i===30)?['rise']:[]})))
  s.f.forEach((f,k)=>{f.x=[k?gap:0,fly?h:f.x[1],0];f.p=[0,0,0];f.v=[0,0,0];f.charge=4e7;if(!blade){S.blade[k]=false;f.arms.holds[0]=-1}});return {a,s,f:s.f[0],o:s.f[1]}
}
const go=(c,sec,me=say,they=say)=>{const all=[];for(let i=0;i<Math.round(sec/STEP);i++){c.a.step([me(i),they(i)]);all.push(...c.s.events)}return all}
const hold=(o={})=>()=>say(o),big=hold({big:true}),small=hold({small:true})
// Hold until about this size, then let go.
const to=(c,k,i=0)=>{const f=c.s.f[i];for(let n=0;n<600&&(k>1?f.bulk.want<scaleToByte(k):f.bulk.want>scaleToByte(k));n++){const u=[say(),say()];u[i]=say(k>1?{big:true}:{small:true});c.a.step(u)}go(c,.8);near(sizeOf(f),k,.06,'the size asked for');return f}

test('not used, the fight is the same fight to the last bit',()=>{
  const line=[[0,0,0],[-1,-.2,.11]],w=(n,i)=>say({move:[Math.sin(n/40+i),0,Math.cos(n/50+i)],on:n%200>120?['boost']:[],boost:n%200>120,stroke:n%110===0?line:null,jobs:n%37===0?['quick']:n%91===0?['heavy']:n%170<3?['dodge']:n%260<4?['rise']:[],guard:n%230>200,power:n%700===(i?500:160)?'slow':n%700===(i?200:420)?'again':null,grab:n%300<20||null})
  for(const minds of [[false,false],[true,true]]){
    const run=sizes=>{const c=scene({gap:9,blade:true,sizes,minds,things:true}),out=[];for(let n=0;n<2400;n++){c.a.step(minds[0]?[null,null]:[w(n,0),w(n,1)]);if(n%60===0)out.push(...c.s.f.flatMap(f=>[...f.x,...f.p,...f.face,f.charge,f.down]),c.s.total.paid,c.s.total.hit)}return out}
    assert.deepEqual(run(true),run(false))
  }
})
test('held, you grow; let go, you stay; your feet stay on the street and you weigh the same',()=>{
  const c=scene(),{f}=c,mass=f.mass,floor=f.x[1]-SIZES.stand;let was=f.x[1],leap=0
  for(let i=0;i<180;i++){c.a.step([say({big:true}),say()]);leap=Math.max(leap,Math.abs(f.x[1]-was));was=f.x[1]}
  assert.ok(sizeOf(f)>1.8);go(c,1);const k=sizeOf(f);go(c,2);assert.equal(sizeOf(f),k);assert.equal(f.mass,mass);near(f.x[1]-SIZES.stand*k,floor,.02,'feet');assert.ok(leap<.12,'nobody pops: '+leap)
  go(c,.1,hold({myself:true}));go(c,1.5);assert.equal(sizeOf(f),1);near(f.x[1]-SIZES.stand,floor,.02,'feet')
})
test('it costs what the law says, home is free, and with too little light it says so',()=>{
  const c=scene(),{f}=c,all=c.s.total.paid;let paid=0;const need=()=>scale_light_cost(20,f.bulk.want)*SIZES.unit
  for(let i=0;i<120;i++){const p=c.s.total.paid;c.a.step([say({big:true}),say()]);paid+=c.s.total.paid-p}near(paid,need(),1);assert.ok(paid>0&&all>=0)
  const p=c.s.total.paid;go(c,.05,hold({myself:true}));go(c,1.5);assert.equal(c.s.total.paid,p);assert.equal(sizeOf(f),1)
  f.charge=0;const e=go(c,.1,big).filter(e=>e.type==='force-no');assert.equal(e.length,1);assert.equal(e[0].code,4);assert.equal(e[0].move,'size')
})
test('a big one walks with the feet on the street, small ones and big ones as fast as the law says',()=>{
  const pace=k=>{const c=scene({gap:200}),f=k===1?c.f:to(c,k);go(c,2.5,hold({move:[0,0,1]}));const v=Math.hypot(f.v[0],f.v[2]);near(f.x[1]-SIZES.stand*sizeOf(f),2,.08,'feet at '+k);return v}
  const one=pace(1);for(const k of [.25,.5,2,3])near(pace(k)/one,bodyProfile(k).speedScale,.03,'pace at '+k)
})
test('a big step shakes the street and says so, a small one does not',()=>{
  const steps=k=>{const c=scene({gap:200});to(c,k);return go(c,4,hold({move:[0,0,1]})).filter(e=>e.type==='foot'&&e.by===0)}
  const b=steps(3),l=steps(.4);assert.ok(b.length>1&&b.every(e=>e.shake>0&&e.size>2.9));assert.ok(l.length>b.length*3,'short legs, more steps: '+l.length+' and '+b.length);assert.ok(l.every(e=>!(e.shake>0)))
})
test('under a low roof: whoever is small walks in, whoever is their own size stays outside, and nobody grows in there',()=>{
  const roof=[[60,84,2,3,76,84]] // one block of room, 2 m, from z = 8 m on
  const c=scene({blocks:roof,gap:60});go(c,2,hold({move:[0,0,1]}));assert.ok(c.f.x[2]<8,'outside: '+c.f.x[2])
  const d=scene({blocks:roof,gap:60}),f=to(d,.45);go(d,1,hold({move:[0,0,1]}));assert.ok(f.x[2]>10&&f.x[2]<26,'inside: '+f.x[2]);assert.ok(f.x[1]<4);go(d,2,big);assert.ok(sizeOf(f)<.62,'no room: '+sizeOf(f));assert.ok(!d.a.sizes().inside(f))
  go(d,.05,hold({myself:true}));go(d,1);assert.ok(sizeOf(f)<.62,'still no room');go(d,4,hold({move:[0,0,-1]}));assert.ok(f.x[2]<6);near(sizeOf(f),1,1e-9,'outside it comes by itself')
})
test('beside a wall you are moved off it as you grow, and never stand in it',()=>{
  const c=scene({blocks:[[60,84,1,12,74,76]],gap:60}),{f}=c;go(c,1.2,hold({move:[0,0,1]}));const z=f.x[2];let worst=0;for(let i=0;i<300;i++){c.a.step([say({big:true}),say()]);if(c.a.sizes().inside(f))worst++}
  assert.ok(sizeOf(f)>2);assert.equal(worst,0);assert.ok(f.x[2]<z-.8);near(4-f.x[2],SIZES.wide*sizeOf(f),.1,'as far off as you are wide')
})
test('flying into a house at any size: the hole is as large as you, or you stop, and nobody stays in a block',()=>{
  const holes={};for(const id of [2,5])for(const k of [.3,1,2,4]){const c=scene({fly:true,h:14,gap:90,blocks:[[80,83,1,12,60,84,id]]}),f=k===1?c.f:to(c,k),left=()=>{let n=0;for(let x=80;x<84;x++)for(let y=1;y<13;y++)for(let z=60;z<85;z++)n+=c.s.grid.get(x,y,z)?1:0;return n};let bad=0
    for(let i=0;i<240;i++){c.a.step([say({move:[1,0,.1],boost:true,on:['boost']}),say()]);assert.ok(f.x.every(Number.isFinite)&&f.p.every(Number.isFinite));bad=c.a.sizes().inside(f,.5)&&len(f.v)<20?bad+1:0;assert.ok(bad<24,`in the wall at ${k}, ${id}`)}
    if(id===2){assert.ok(f.x[0]>30,'through, at '+k);holes[k]=1200-left()}else assert.ok(f.x[0]<18,'steel holds, at '+k)}
  assert.ok(holes[.3]<holes[1]&&holes[1]<holes[2]&&holes[2]<holes[4],JSON.stringify(holes))
})
const strike=(k,o)=>{const c=scene({fly:true,gap:60}),f=k===1?c.f:to(c,k);c.o.x=[f.x[0]+.875*k+.875+.6*k,f.x[1],0];c.o.p=[0,0,0];c.o.v=[0,0,0];f.p=[0,0,0];f.v=[0,0,0];f.face=[1,0,0]
  const t=c.s.total,sum=()=>[0,1,2].map(j=>f.p[j]+c.o.p[j]);let n=t.hit,before=null,seen=null;Object.defineProperty(t,'hit',{get:()=>n,set:v=>{n=v;before=sum()},configurable:true,enumerable:true}) // it counts up just before the push goes over
  for(let i=0;i<150&&!seen;i++){const put=Array.prototype.push;let list=[];const wrap=l=>{l.push=function(...e){for(const x of e)if(x.type==='hit'&&before&&!seen)seen={e:x,i,before,after:sum()};return put.apply(this,e)};return l}
    Object.defineProperty(c.s,'events',{get:()=>list,set:v=>{list=wrap(v)},configurable:true,enumerable:true});c.a.step([i===0?say(o):say(),say()])}
  return seen}
test('a blow from somebody big sweeps further, from somebody small it is quicker and bites deeper, and the push is counted once',()=>{
  const r=Object.fromEntries([.3,1,3].map(k=>[k,strike(k,{jobs:['heavy'],aim:'away'})]));for(const k of [.3,1,3])assert.ok(r[k],'it lands at '+k)
  assert.ok(r[.3].i<r[1].i&&r[1].i<r[3].i,'how soon: '+[r[.3].i,r[1].i,r[3].i]);const g=k=>r[k].e.moved.gives
  near(g(3)/g(1),bodyProfile(3).sweepWeightFactor,.05,'big');near(g(.3)/g(1),bodyProfile(.3).sweepWeightFactor,.05,'small')
  for(const k of [.3,1,3])for(let j=0;j<3;j++)near(r[k].before[j]-r[k].after[j],r[k].e.moved.held[j],2,`momentum ${j} at ${k}`)
})
test('a blade too: what the other one gets more is what you have less',()=>{
  const line=[[0,0,0],[-1,-.2,.11]];for(const k of [.4,1,3]){const c=scene({fly:true,gap:60,blade:true}),f=k===1?c.f:to(c,k);c.o.x=[f.x[0]+2.6*k+1,f.x[1],0];c.o.p=[0,0,0];c.o.v=[0,0,0];f.p=[0,0,0];f.v=[0,0,0];f.face=[1,0,0];let hit=null
    for(let i=0;i<120&&!hit;i++){c.a.step([say({stroke:i===0?line:null}),say()]);hit=c.s.events.find(e=>['hit','soak'].includes(e.type)&&e.by===0)}assert.ok(hit,'it lands at '+k);for(const g of c.s.f){const v=velocity(g);assert.ok(v.every((x,j)=>Math.abs(x-g.v[j])<1e-6),'the speed is the push')}}
})
test('knocked out, held, in deep water, and a new round: everybody comes back to their own size by themselves',()=>{
  const c=scene();to(c,2.5);c.f.down=2;go(c,1.2);near(sizeOf(c.f),1,1e-9,'down')
  const d=scene({fly:true,gap:3});to(d,.4,1);d.o.x=d.f.x.map((v,j)=>v+[1.6,0,0][j]);go(d,.3,hold({grab:true,gaze:[1,0,0]}));assert.ok(d.f.hold,'held');go(d,.7,hold({gaze:[1,0,0]}));near(sizeOf(d.o),1,1e-9,'held')
  const e=scene();to(e,3);to(e,.5,1);const y=e.f.x[1];e.a.sizes().reset();assert.ok(e.s.f.every(f=>sizeOf(f)===1&&f.bulk.want===20));near(e.f.x[1],y-SIZES.stand*2,.15,'and on the street')
})
test('a fall ends on the feet at every size',()=>{for(const k of [.3,3]){const c=scene({fly:true,h:40,gap:60}),f=to(c,k);let n=0;for(;n<1200&&!f.onFoot;n++)c.a.step([say({on:['low'],move:[0,-1,0]}),say()]);go(c,1.5);near(f.x[1]-SIZES.stand*sizeOf(f),2,.1,'feet at '+k)}})
test('three seconds back: you have the size you had there',()=>{
  const c=scene({gap:60}),{f}=c;go(c,2);const way=[];for(let i=0;i<120*4;i++){c.a.step([say({big:i>200,move:[0,0,1]}),say()]);way.push(sizeOf(f))}assert.ok(sizeOf(f)>2)
  c.a.step([say({power:'again'}),say()]);let was=sizeOf(f),leap=0;for(let i=0;i<120;i++){c.a.step([say(),say()]);leap=Math.max(leap,Math.abs(sizeOf(f)-was));was=sizeOf(f)}assert.equal(sizeOf(f),1,'as you were: '+way[120]);assert.ok(leap<.35,'on the way there it shrinks back: '+leap);near(f.x[1],4.2,.05,'feet')
})
const wild=(n,i)=>say({move:[Math.sin(n/40+i),0,Math.cos(n/50+i)],boost:n%200>120,on:n%200>120?['boost']:[],jobs:n%37===0?['quick']:n%91===0?['heavy']:n%170<3?['dodge']:n%260<4?['rise']:[],big:n%500>(i?300:60)&&n%500<(i?420:200),small:n%500>(i?20:300)&&n%500<(i?200:460),myself:n%900===880,power:n%700===(i?200:420)?'again':n%700===90?'slow':null,grab:n%300<20||null})
const plan=[[20,26,1,9,84,90,2],[78,80,1,5,70,74,5]]
test('a turned back planet brings every size back, and goes on the same way',()=>{
  const c=scene({gap:9,blocks:plan,things:true});for(let n=0;n<700;n++)c.a.step([wild(n,0),wild(n,1)]);const k=copy([c.a]),p=[];for(let n=700;n<1500;n++){c.a.step([wild(n,0),wild(n,1)]);if(n%80===0)p.push(c.a.print(),...c.s.f.map(sizeOf))}back(k);const q=[];for(let n=700;n<1500;n++){c.a.step([wild(n,0),wild(n,1)]);if(n%80===0)q.push(c.a.print(),...c.s.f.map(sizeOf))}assert.deepEqual(q,p);assert.ok(new Set(p).size>12)
})
test('two windows with the same presses see the same, and nothing breaks in two minutes of it',()=>{
  const a=scene({gap:9,blocks:plan,things:true}),b=scene({gap:9,blocks:plan,things:true}),seen=[9,0];for(let n=0;n<120*120;n++){const u=[wild(n,0),wild(n,1)];a.a.step(u);b.a.step(JSON.parse(JSON.stringify(u)));if(n%240===0)assert.equal(a.a.print(),b.a.print(),'at '+n);for(const f of a.s.f){assert.ok(f.x.every(Number.isFinite)&&f.p.every(Number.isFinite)&&f.charge>=0);const k=sizeOf(f);assert.ok(k>=SIZES.least-1e-9&&k<=SIZES.most+1e-9);seen[0]=Math.min(seen[0],k);seen[1]=Math.max(seen[1],k)}if(n%600===0)for(const f of [...a.s.f,...b.s.f])f.charge=4e7}
  assert.ok(seen[0]<.7&&seen[1]>1.6,'it was used: '+seen)
})
test('a fight that goes up over the clouds takes the size along, both ways, and leaves none behind',()=>{
  const c=scene({fly:true}),sky=arena({seed:77,tempo:true,sizes:true,pours:true,city:'sky',force:true,whole:true,might:true,grabs:true,drops:true,wakes:true,minds:[false,false]}),f=to(c,3),was=sizeOf(f),want=f.bulk.want
  carry(c.a,sky,{by:[0,0,0]});const g=sky.s.f[0];assert.equal(sizeOf(g),was);assert.equal(g.bulk.want,want);assert.equal(sizeOf(sky.s.f[1]),1);assert.equal(sizeOf(c.s.f[0]),1);assert.notEqual(g.bulk,c.s.f[0].bulk)
  for(let i=0;i<60;i++)sky.step([say(),say()]);near(sizeOf(g),was,.06,'it stays up there');const up=sizeOf(g);carry(sky,c.a,{by:[0,0,0]});assert.equal(sizeOf(c.s.f[0]),up);assert.equal(sizeOf(g),1)
})

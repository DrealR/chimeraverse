import assert from 'node:assert/strict';import test from 'node:test'
import {arena,STEP} from './arena.mjs'
import {SLOW,HOLD,FREE,OPEN,SHOWS,REST,READY} from './clocks.mjs'
import {GRAIN,HAND,sum} from './seconds.mjs'
import {older,reach,LIFE,YEARS,PASS} from './loaded.mjs'
import {copy,back} from './kept.mjs'
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),still=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const open=(more={})=>{const a=arena({seed:5,minds:[false,false],pours:true,whole:true,might:true,force:true,tempo:true,...more});for(let n=0;n<400&&a.s.phase!=='fight';n++)a.step([still(),still()]);for(const f of a.s.f)f.charge=4e7;return a}
const go=(a,sec,one=still,two=still)=>{const all=[];for(let n=0;n<Math.round(sec/STEP);n++){a.step([one(n),two(n)]);all.push(...a.s.events)}return all}
const put=(f,x,v=[0,0,0])=>{f.x=[...x];f.v=[...v];f.p=v.map(k=>k*f.mass);f.trail=[]}
const cut=[[0,0,0],[-1,-.2,.11]],press=(p,rest=still)=>n=>({...rest(n),power:n===0?p:null}),swing=n=>({...still(),stroke:n===0?cut:null})
const load=(a,S,i=0)=>{const b=a.s.tempo.secs,n=Math.round(S*GRAIN);b.hand[i]+=n;b.lent[i*(b.n+1)+(1-i)]+=n;b.own[1-i]-=n}

test('you move freely in your own Slow, and they do not',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,30]);go(a,1,press('slow'));const at=a.s.tempo.places[0].at;assert.ok(len(sub(at,o.x))<6,'it opens where they are: '+len(sub(at,o.x)).toFixed(1));put(f,at);go(a,.05);assert.equal(f.clock,1);assert.ok(o.clock<.4)
})
test('what they lose is in your hand, to the grain, and the sum of seconds is nothing at every step',()=>{
  const a=open(),[f,o]=a.s.f,b=a.s.tempo.secs;let lost=0;for(let n=0;n<Math.round(7/STEP);n++){put(o,[0,190,30]);put(f,[0,190,0]);const t=a.s.time;a.step([{...still(),power:n===0?'slow':null},still()]);lost+=(a.s.time-t)*(1-o.clock);assert.equal(sum(b),0)}
  assert.ok(lost>2.5&&lost<3.8,'they lost '+lost.toFixed(2)+' s');assert.ok(Math.abs(b.hand[0]/GRAIN-lost)<2/GRAIN,`in the hand: ${(b.hand[0]/GRAIN).toFixed(3)}, lost ${lost.toFixed(3)}`);assert.equal(b.own[1],-b.hand[0]);assert.equal(a.clock().look(0).held_,b.hand[0]/GRAIN)
})
test('press again and it lets go: they go on from where they were with all their motion, and you keep the seconds',()=>{
  const a=open(),[f,o]=a.s.f,on=()=>({...still(),move:[1,0,0]});put(f,[0,190,0]);put(o,[0,190,30]);go(a,1.2,press('slow'),on);const v=len(o.v),x=[...o.x],S=a.s.tempo.secs.hand[0];const e=go(a,.02,press('slow'),on);assert.ok(e.some(e=>e.type==='slow'&&e.part==='ends'));go(a,SLOW.shuts+.05,still,on)
  assert.equal(o.clock,1);assert.ok(len(o.v)>v*.95);assert.ok(len(sub(o.x,x))<30);assert.ok(a.s.tempo.secs.hand[0]>=S)
})
test('whoever is inside breaks out with their own light: it costs, and with none there is no way but to walk',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,30]);go(a,1,press('slow'));assert.ok(o.clock<.4);const c=o.charge,S=a.s.tempo.secs.hand[0];go(a,.02,still,()=>({...still(),jobs:{dodge:true}}));assert.equal(o.clock,1);assert.ok(Math.abs(c-o.charge-FREE.cost)<1e5,'paid '+(c-o.charge));go(a,.3);assert.ok(a.s.tempo.secs.hand[0]-S<12,'and they lend nothing any more')
  const b=open(),[g,p]=b.s.f;put(g,[0,190,0]);put(p,[0,190,30]);p.charge=0;go(b,1,press('slow'),()=>{p.charge=0;return still()});p.charge=0;go(b,.02,still,()=>({...still(),jobs:{dodge:true}}));assert.ok(p.clock<.4,'no light, no way out')
})
test('a wall gets older where the blow is, less further out, and each material has its own end',()=>{
  assert.equal(older(10,0),10*YEARS);assert.equal(older(10,reach(10)),0);for(let d=0;d<8;d+=.5)assert.ok(older(10,d)>=older(10,d+.5));assert.ok(older(4,0)>LIFE[1]&&older(4,0)<LIFE[4],'four seconds take glass and not bronze')
})
const wall=a=>{ // somewhere the city has a tower: a place just before it, at half its height
  const g=a.s.grid,{X,Y,Z}=g;for(let z=30;z<Z-30;z++)for(let x=30;x<X/2;x++)if((g.get(x,14,z)&7)===1&&g.get(x,30,z)&&!g.get(x-1,14,z)&&!g.get(x-2,14,z)&&!g.get(x-3,14,z)&&!g.get(x-4,14,z))return [(x-1.6-X/2)*2,29,(z+.5-Z/2)*2]
  for(let z=30;z<Z-30;z++)for(let x=30;x<X-30;x++)if(g.get(x,8,z)&&g.get(x,16,z)&&!g.get(x-1,8,z)&&!g.get(x-2,8,z)&&!g.get(x-3,8,z)&&!g.get(x-4,8,z))return [(x-1.6-X/2)*2,17,(z+.5-Z/2)*2]
}
const hit=(S,a=open())=>{const [f,o]=a.s.f,x=wall(a),n=a.blocks();put(o,[0,280,0]);put(f,x);f.face=[1,0,0];if(S)load(a,S);let e=[];for(let k=0;k<Math.round(6/STEP);k++){put(o,[0,280,0]);if(k<40)put(f,x,[16,0,0]);else put(f,[x[0]-60,120,x[2]]);a.step([k===0?{...still(),stroke:cut,aim:[1,0,0]}:{...still(),aim:[1,0,0]},still()]);e.push(...a.s.events);assert.equal(sum(a.s.tempo.secs),0)}return {a,e,n,x}}
test('a loaded blow makes a wall old: it crumbles by the years, no block is lost, and the hand is empty',()=>{
  const {a,e,n}=hit(8),y=e.find(e=>e.type==='slow'&&e.part==='years');assert.ok(y,'it went into the wall');assert.ok(Math.abs(y.count-8)<.01);assert.ok(y.blocks>20,'blocks that came to their end: '+y.blocks);assert.equal(a.s.tempo.secs.hand[0],0);assert.equal(a.s.tempo.secs.wall,8*GRAIN);assert.equal(a.blocks(),n,'nothing is lost')
  assert.equal(a.s.tempo.walls[0].next,y.blocks,'all of them went');const few=hit(1.5).e.find(e=>e.part==='years');assert.ok(few.blocks<y.blocks*.5,`few seconds, few blocks: ${few.blocks} and ${y.blocks}`)
})
test('twelve seconds take the foot from a tower of steel, and it comes down the city\u2019s own way',()=>{
  const a=open(),g=a.s.grid,{X,Y,Z}=g,T=[];for(let z=20;z<Z-20;z++)for(let x=20;x<X-20;x++)if((g.get(x,8,z)&7)===5&&g.get(x,16,z)&&[1,2,3,4].every(k=>!g.get(x-k,8,z))&&g.get(x,8,z-1)&&g.get(x,8,z+1))T.push([x,z])
  const [tx,tz]=T[T.length>>1],[f,o]=a.s.f,x=[(tx-1.6-X/2)*2,17,(tz+.5-Z/2)*2],n=a.blocks(),seen=[];load(a,12);for(let k=0;k<Math.round(6/STEP);k++){put(o,[0,280,0]);if(k<60)put(f,x,[16,0,0]);else put(f,[x[0]-60,150,x[2]]);a.step([{...still(),stroke:k===0?cut:null,aim:[1,0,0]},still()]);seen.push(...a.s.events)}
  assert.ok(seen.some(e=>e.type==='topple'&&e.blocks>300),'the tower goes over');assert.equal(a.blocks(),n)
})
test('with an empty hand the same blow leaves the wall alone',()=>{const {a,e}=hit(0);assert.ok(!e.some(e=>e.part==='years'));assert.equal(a.s.tempo.walls.length,0)})
test('on somebody it becomes a push, their time stays their own, and a light blow or a guard keeps the seconds in the hand',()=>{
  const run=(S,guard=false,stroke=cut)=>{const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,5]);if(S)load(a,S);let fast=0,e=[];for(let n=0;n<70;n++){a.step([{...still(),stroke:n===0?stroke:null},{...still(),guard}]);e.push(...a.s.events);fast=Math.max(fast,len(o.v))}return {a,e,fast,o}}
  const plain=run(0),full=run(6);assert.ok(full.e.some(e=>e.part==='push'&&Math.abs(e.count-6)<.01),'it was given');assert.ok(full.fast>plain.fast+60,`${plain.fast.toFixed(0)} and ${full.fast.toFixed(0)} m/s`);assert.equal(full.a.s.tempo.secs.own[1],0,'they have their seconds back');assert.equal(full.a.s.tempo.secs.hand[0],0);assert.equal(full.o.armour.cells.length,plain.o.armour.cells.length)
  const held=run(6,true);assert.ok(held.e.some(e=>e.type==='soak'),'it met the guard');assert.equal(held.a.s.tempo.secs.hand[0],6*GRAIN,'a guard gives nothing')
  const light=run(6,false,[[0,0,0],[0,0,.05]]);assert.ok(light.e.some(e=>e.type==='hit'&&e.shape==='tap'),'a light one landed');assert.equal(light.a.s.tempo.secs.hand[0],6*GRAIN,'and gives nothing')
})
test('a full hand lets go by itself',()=>{const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,30]);load(a,29.5);const e=go(a,2.2,press('slow'));assert.ok(e.some(e=>e.type==='slow'&&e.part==='ends'));assert.equal(a.s.tempo.secs.hand[0],HAND)})
test('what nobody used goes home when the fight ends, and going back in time brings the hand along',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,30]);go(a,2,press('slow'));const k=copy([a]),S=a.s.tempo.secs.hand[0];assert.ok(S>100);const p=[];for(let n=0;n<200;n++){a.step([swing(n%50),still()]);p.push(a.print())}back(k);assert.equal(a.s.tempo.secs.hand[0],S);for(let n=0;n<200;n++){a.step([swing(n%50),still()]);assert.equal(a.print(),p[n])}
  load(a,3);a.clock().clear();assert.deepEqual(a.s.tempo.secs.hand,[0,0]);assert.equal(sum(a.s.tempo.secs),0)
})
test('ten bodies, five in one Slow: ten seconds and more in one hand, and the law takes less than a third of a millisecond',()=>{
  const a=arena({seed:3,fighters:Array.from({length:10},(_,i)=>({side:i<5?0:1,mind:false})),pours:true,whole:true,force:true,tempo:true});for(let n=0;n<400&&a.s.phase!=='fight';n++)a.step(a.s.f.map(still));for(const f of a.s.f){f.charge=4e7;put(f,f.side?[(f.i-7)*5,190,30]:[(f.i-2)*5,190,-20])}
  a.s.f[0].target=7;const c=a.clock(),t0=performance.now();let own=0,n=0;const st=c.step,ha=c.hands;for(;n<600;n++){for(const f of a.s.f)put(f,f.side?[(f.i-7)*5,190,30]:[(f.i-2)*5,190,-20]);a.step(a.s.f.map((f,i)=>({...still(),power:i===0&&n===0?'slow':null,target:i===0?7:null})))}
  const S=a.s.tempo.secs.hand[0]/GRAIN;assert.ok(S>10,'seconds in the hand: '+S.toFixed(1));assert.equal(sum(a.s.tempo.secs),0)
  for(let k=0;k<3;k++)a.s.tempo.places.push({kind:'slow',by:k+1,at:[0,190,30],of:-1,what:'',from:-1,r:21,k:1/3,stage:OPEN,open:1,t:0,J:0,heavy:0,some:0});const u=a.s.f.map(still),t=performance.now();for(let k=0;k<2000;k++){c.hands(u,STEP);c.step(STEP)}const ms=(performance.now()-t)/2000;console.log('the law of time, ten bodies, three places: '+ms.toFixed(4)+' ms');assert.ok(ms<.3)
})

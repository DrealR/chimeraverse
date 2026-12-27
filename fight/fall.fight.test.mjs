// Laid out as fight/fall.fight.test.mjs: what a body does when nobody pushes it any more, inside the real fight.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,TIRE} from './arena.mjs'
import {FALL,FAR,PARTS} from './downed.mjs'
import {near as townOf} from './skyline.mjs'
import {worlds} from './voyage.mjs'
const {hypot,abs,max}=Math,STEP=1/120
const town=(o={})=>{const a=arena({seed:worlds[0].seed,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,seas:true,wakes:true,city:townOf(worlds[0].key,worlds[0].seed).grid,...o});for(let i=0;i<600&&a.s.phase!=='fight';i++)a.step([{},{}]);return a}
const put=(a,i,x,v=[0,0,0])=>{const f=a.s.f[i];f.x=[...x];f.p=v.map(q=>q*f.mass);f.v=[...v];if(f.sea){f.sea.at=[...x];f.sea.wet=0}f.was=null}
const run=(a,n,u=()=>[{},{}],each=()=>{})=>{const seen=[];for(let i=0;i<n;i++){a.step(u(i));seen.push(...a.s.events.map(e=>({...e,tick:a.s.tick})));if(each(a.s,i))break}return seen}
const beat=(a,i)=>{const c=a.s.f[i].armour.cells;for(let k=0;k<c.length;k++)c[k]=0;a.s.f[i].bitten=true} // the last plate is gone
const knock=(a,i)=>assert.ok(a.wake().struck(a.s.f[i],9e6,1-i),'the blow did not put them out')
test('knocked out at full speed: the next steps lose nothing but what the planet takes',()=>{
  const a=town();put(a,1,[-60,160,0],[150,20,60]);put(a,0,[90,120,90]);const f=a.s.f[1];const p=[...f.p];knock(a,1);assert.deepEqual(f.p,p,'being put out is no push');let t=0
  for(let i=0;i<40;i++){a.step([{},{}]);t+=STEP*a.s.pace;assert.equal(PARTS[f.downed.part],'limp');for(const k of [0,2])assert.ok(abs(f.p[k]-p[k])<1e-6*abs(p[k]),`step ${i}: ${f.p[k]/f.mass} was ${p[k]/f.mass}`);assert.ok(abs((p[1]-f.p[1])/f.mass-FALL*t)<.02,`fell ${(p[1]-f.p[1])/f.mass}, the planet takes ${FALL*t}`)}
})
test('a knockout high up ends in a crash and never in a stop',()=>{
  for(const [x,v] of [[[-140,150,0],[60,0,0]],[[-100,150,0],[300,0,0]],[[0,170,-100],[0,-40,120]],[[-20,100,0],[4,57,0]]]){ // the last one is knocked out on the way up and has the longest way down
  // the second one goes as fast as anybody flies, and meets the wind at the edge of the world on the way
  const a=town();put(a,1,x,v);put(a,0,[90,120,90]);const f=a.s.f[1];knock(a,1);let slowest=1e9,hit=null
  const seen=run(a,(FAR+3)*120,undefined,s=>{const e=s.events.find(q=>q.to===1&&q.type==='floored'||q.by===1&&q.type==='splash');if(e){hit=e;return true}if(v[1]<=0)slowest=Math.min(slowest,hypot(...f.v));assert.equal(PARTS[f.downed.part],'limp',`up again in the air at ${f.x[1]} m`)})
  assert.ok(hit,'they never met anything');assert.ok(slowest>12,`slowed to ${slowest} m/s on the way`);assert.ok(hit.speed>40,`${hit.speed} m/s`);assert.ok(!seen.some(e=>e.type==='wake'))
  const after=run(a,3*120);assert.ok(after.some(e=>e.type==='wake'&&e.by===1),'they get up afterwards')}
})
test('a press on the way down is a hand on yourself: you fly again',()=>{
  const a=town();put(a,1,[0,190,0],[0,0,0]);put(a,0,[90,120,90]);const f=a.s.f[1];knock(a,1);let up=-1;run(a,3*120,i=>[{},{gather:i%20<8&&i>60}],(s,i)=>{if(!f.downed.part&&up<0)up=i;return up>=0});assert.ok(up>=90&&up<1.8*120,`up after ${up/120} s`);assert.ok(f.x[1]>120)
})
test('what a machine flies goes all the way down',()=>{
  const a=town({minds:[false,true]});put(a,1,[-40,150,0],[90,0,0]);put(a,0,[90,190,90]);const f=a.s.f[1];knock(a,1);let how='';run(a,FAR*120,()=>[{},null],s=>{if(s.events.some(q=>q.type==='floored'&&q.to===1||q.type==='splash'&&q.by===1))how='crash';else if(!f.downed.part)how='woke in the air';return !!how});assert.equal(how,'crash')
})
test('beaten: the round waits for the end of the fall, and the last blow is the only slow moment',()=>{
  const a=town();run(a,30);put(a,1,[-140,150,0],[60,0,0]);put(a,0,[90,120,90]);const f=a.s.f[1];beat(a,1);let was=null,t=0,mended=0,hit=0,slow=0
  run(a,30*120,undefined,(s,i)=>{if(s.phase==='slow'){if(was&&!hit&&f.out){const go=f.p[0]/f.mass;assert.ok(abs(go-was)<1e-6*abs(was)+1e-9||f.rub===s.tick||s.events.some(e=>e.type==='break'),`lost speed in the air: ${was} to ${go}`)}was=f.p[0]/f.mass;if(!hit&&s.pace<.9)slow++;t++}
    if(s.events.some(e=>(e.type==='floored'&&e.to===1||e.type==='splash'&&e.by===1)))hit||=i;if(s.phase==='mend'){mended=i;return true}})
  assert.ok(hit,'no crash');assert.ok(mended>hit+60,`mended ${mended-hit} steps after the crash`);assert.ok(slow<90,`${slow} slow steps`);assert.ok(t<(FAR+2)*120);assert.ok(f.out===false)
  let back=0;run(a,20*120,undefined,s=>{back++;return s.phase==='fight'});assert.ok(back<20*120,'no new round')
})
test('between two worlds nothing pulls: they drift on as fast as they went',()=>{
  const a=arena({seed:77,minds:[false,false],city:'sky',force:true,whole:true,might:true,grabs:true,drops:true,wakes:true});run(a,2);const f=a.s.f[1];put(a,1,[0,70,0],[3,1,2]);put(a,0,[9,74,0]);a.s.aloft.reach=1e3;knock(a,1);const p=[...f.p];run(a,30);for(const k of [0,1,2])assert.ok(abs(f.p[k]-p[k])/f.mass<.01,`${f.p[k]} was ${p[k]}`)
})
test('the same fall twice',()=>{const go=()=>{const a=town({minds:[true,true]});put(a,1,[-60,150,0],[120,0,0]);knock(a,1);run(a,5*120,()=>[null,null]);return a.print()};assert.equal(go(),go())})
test('an arena that did not ask for it is as it was',()=>{const a=town({wakes:false}),f=a.s.f[1];put(a,1,[-60,190,0],[100,0,0]);f.down=2;a.step([{},{}]);assert.ok(f.p[0]/f.mass<100-.3)})

// ------------------------------------------------------------- down: one hold, one long fall
const wide=(o={})=>{const a=town({climb:{home:0,worlds},...o});for(const i of [0,1]){a.climb().fly(i,true);a.s.f[i].charge=3e7}return a}
const ground=(a,sea)=>{const S=a.sea(),G=a.s.grid,top=(x,z)=>{for(let y=60;y>=0;y--)if(G.get(Math.floor(x/2+G.X/2),y,Math.floor(z/2+G.Z/2)))return y;return -1};for(let r=10;r<140;r+=2)for(let k=0;k<60;k++){const x=Math.cos(k/9.549)*r,z=Math.sin(k/9.549)*r;let ok=true;const m=sea?8:3;for(let u=-m;u<=m&&ok;u+=m/4)for(let w=-m;w<=m&&ok;w+=m/4)ok=sea?!!S.open(x+u,z+w):top(x+u,z+w)===0;if(ok)return [x,z]}return null}
// 0 takes 1 at height H and flies down with them. what(i, hold): the hands of the one who is held.
const ride=(a,at,H,what=()=>({}),more=()=>({}))=>{const X=at[0]-(H>1000?17:4.5);put(a,0,[X,H,at[1]]);put(a,1,[X+3,H,at[1]]);a.s.f[0].face=[1,0,0];const seen=[];let from=0,held=0
  for(let i=0;i<120*9;i++){const h=a.s.f[0].hold;if(h&&!from)from=i;a.step([{grab:h?null:!from,move:h?[0,-1,0]:[0,0,0],boost:!!h,...more(i,h)},{grab:null,...what(i,h)}]);if(h)held=(i-from)*STEP
    for(const e of a.s.events)seen.push({...e,t:(i-from)*STEP});if(seen.some(e=>e.type==='dive'||e.type==='splash'))break}
  return {seen,held,type:t=>seen.filter(e=>e.type===t)}}
test('down from high above: three to five seconds, the hold lasts, and the one who is held goes in first',()=>{
  for(const [H,most] of [[1000,5.2],[1600,6]]){const a=wide(),at=ground(a,true),r=ride(a,at,H);const hit=r.type('splash')[0];assert.ok(hit,'they arrive');assert.ok(hit.t>3&&hit.t<most,`${hit.t.toFixed(2)} s from ${H} m`);assert.ok(r.held>hit.t-.1,`held for ${r.held.toFixed(2)} of ${hit.t.toFixed(2)} s`);assert.equal(hit.by,1)}
})
test('on the street the fall is the blow: more height hurts more, and the held one most',()=>{
  const go=H=>{const a=wide(),at=ground(a,false);assert.ok(at,'an open street');const left=i=>a.s.f[i].armour.cells.reduce((n,c)=>n+(c>0?1:0),0),was=[left(0),left(1)],r=ride(a,at,H),hit=r.type('dive')[0];assert.ok(hit,`from ${H} m: ${[...new Set(r.seen.map(e=>e.type))]}`);return {hit,lost:[was[0]-left(0),was[1]-left(1)]}}
  const low=go(60),high=go(400);assert.ok(high.hit.speed>low.hit.speed);assert.ok(high.lost[1]>=low.lost[1]&&high.lost[1]>high.lost[0],`${high.lost} and ${low.lost}`)
})
test('whoever is held can pull free on the way, and with a hand closed at the right moment they turn it',()=>{
  const pull=i=>({move:[.6,.8,0],boost:true}),a=wide(),at=ground(a,true),r=ride(a,at,1600,(i,h)=>h&&h.age>.2?pull(i):{});const slip=r.type('slip')[0];assert.ok(slip&&slip.why==='tired'&&slip.t<4.5,JSON.stringify(slip));assert.equal(r.type('turn').length,0)
  const b=wide(),q=ride(b,[at[0]-14,at[1]],1600,(i,h)=>h&&h.age>.2?{...pull(i),grab:h.tire>TIRE*.85?true:null}:{move:[0,-1,0],boost:true});const turn=q.type('turn')[0];assert.ok(turn,'they turned');assert.equal(turn.by,1);assert.equal(turn.to,0);const end=q.seen.find(e=>e.type==='dive'||e.type==='splash');assert.ok(end,`the ride has an end: ${b.s.f.map(f=>f.x.map(v=>v.toFixed(0)))}`);assert.ok(end.type==='splash'||[-1,0,1].some(x=>[-1,0,1].some(z=>!b.sea().open(end.at[0]+x,end.at[2]+z))),'over water it ends in the water');assert.equal(end.type==='dive'?end.to:end.by,0,'now the other one goes in first')
})
test('somebody who is out and falling can be caught and carried the rest of the way',()=>{
  const a=wide(),at=ground(a,true);put(a,1,[at[0],420,at[1]],[0,-60,0]);put(a,0,[at[0]+2.5,424,at[1]],[0,-60,0]);const f=a.s.f[1];assert.ok(a.wake().struck(f,2e7,0)||f.downed.part);a.s.f[0].face=[-1,0,0];let had=false,hit=null
  for(let i=0;i<120*6&&!hit;i++){const h=a.s.f[0].hold;a.step([{grab:h?null:!had,move:[0,-1,0],boost:!!h},{}]);if(h?.to===1)had=true;hit=a.s.events.find(e=>e.type==='splash')??null}
  assert.ok(had,'a hand closes on them');assert.ok(hit);assert.equal(hit.by,1)
})

test('somebody awake pulls in bursts: mostly the ride from high up goes all the way, and now and then they slip out or turn it',()=>{
  let there=0,other=0;for(const H of [500,800,1100,1300]){const a=wide({minds:[false,true]}),at=ground(a,true),X=at[0]-(H>1000?17:4.5);put(a,0,[X,H,at[1]]);put(a,1,[X+3,H,at[1]]);a.s.f[0].face=[1,0,0];let how='';for(let i=0;i<120*7&&!how;i++){const h=a.s.f[0].hold;a.step([{grab:h?null:i<60,move:h?[0,-1,0]:[0,0,0],boost:!!h},null]);const e=a.s.events.find(q=>/^(slip|splash|dive|turn)$/.test(q.type));if(e)how=e.type+(e.why??'')}/^(splash|dive|slipground)/.test(how)?there++:other++}
  assert.ok(there>=3,`${there} arrived, ${other} did not`)
})

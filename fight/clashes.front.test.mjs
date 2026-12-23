// Two beams close on each other by 20 m in one step. They must meet before either of them burns anyone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still,price,STEP} from './arena.mjs'
import {C} from './clash.mjs'
import {CELL,X,Z,paints} from './city.mjs'
const UP=150,cast={...still,power:'beam'}
const pair=(gap,way=[1,0,0],whole=true)=>{const a=arena({seed:5,whole,minds:[false,false]});a.s.f.forEach((f,i)=>{f.charge=3e7;f.x=way.map((v,k)=>(i-.5)*gap*v+(k===1?UP:0))});return a}
const crowd=(sides,xs)=>arena({seed:13,whole:true,fighters:xs.map((x,i)=>({side:sides[i],mind:false,x:[x,UP,0]}))})
const count=(events,type)=>events.filter(e=>e.type===type).length
const total=s=>s.f.reduce((n,f)=>n+f.charge,0)+s.seams.reduce((n,q)=>{if(q.gone)return n;const L=q.it.ledger();return n+L.flight+L.seam+L.hands},0)+s.atom.home
// One real beam, as the arena makes it, and how far in front of a body standing still it starts.
const [shot,ARM]=(()=>{const a=pair(100),x=a.s.f[0].x[0];for(let i=0;i<120;i++){a.step(i?null:[cast,null]);const b=a.s.beams[0];if(b)return [{...b,head:0,done:0},b.from[0]-x]}})()
const ray=(by,x,sign,z=0,more={})=>({...shot,by,from:[x,UP+.5,z],dir:[sign,0,0],...more})
const block=(s,x,z)=>{const i=Math.floor(x/CELL+X/2)+X*(Math.floor(z/CELL+Z/2)+Z*Math.floor((UP+.5)/CELL));s.grid.cells[i]=paints.steel;return i}

// Both fire on one tick. Returns the steps the light flew before something happened, and all that was said.
function fire(gap,way){
  const a=pair(gap,way),s=a.s,start=total(s),events=[];let born=0
  for(let i=1;i<=120;i++){a.step(i===1?[cast,cast]:null);events.push(...s.events);if(count(s.events,'beam'))born=i
    if(s.seams.length||count(events,'burn'))return {s,events,flew:i-born+1,off:total(s)-start}}
  assert.fail('neither a meeting nor a burn at '+gap)
}
function meets(gap,way){
  const {s,events,flew,off}=fire(gap,way),due=Math.max(1,Math.ceil((gap-2*ARM)/(2*C*STEP)-1e-9)),at=events.find(e=>e.type==='seam-open')?.at
  assert.equal(count(events,'burn'),0,'burned at '+gap+' m');assert.equal(count(events,'seam-open'),1,'meetings at '+gap+' m');assert.equal(s.seams.length,1);assert.equal(s.beams.length,0)
  assert.equal(flew,due,'steps of flight at '+gap+' m');assert.ok(Math.hypot(at[0],at[1]-UP,at[2])<.002,'not halfway at '+gap+' m: '+at);assert.ok(Math.abs(off)<.001,'joules out by '+off+' at '+gap+' m')
}
test('beams fired at each other meet halfway, burn nobody and lose no joule, on either side of one whole step',()=>{
  for(const gap of [23.999,24,24.001])meets(gap)
  assert.deepEqual([23.999,24,24.001].map(g=>fire(g).flew),[1,1,2])
})
test('and so at every distance from arm to arm out to 280 m',()=>{
  for(const gap of [7,7.5,8,9,10,11,12,13,14,15,15.39,15.4,16,18,22,24.25,25,26,28,34,54,60,88,120,185,200,280])meets(gap)
})
test('and from every side',()=>{for(const way of [[-1,0,0],[0,0,-1],[.6,0,.8],[0,1,0]])for(const gap of [8,12,20,24.001,34])meets(gap,way)})
test('a wall between them is hit first; a wall beyond the meeting changes nothing',()=>{
  for(const [x,open] of [[-4,0],[4,1]]){const a=pair(40),s=a.s,at=block(s,x,.5);s.beams.push(ray(0,-8,1,.5,{energy:1}),ray(1,8,-1,-.5));a.step()
    assert.equal(s.seams.length,open,'wall at '+x);assert.equal(s.grid.cells[at],paints.steel);if(!open)assert.ok(s.beams.some(b=>b.by===0&&b.done>0),'the wall took it')}
})
test('a third body in the way takes the light before the beams can meet',()=>{
  const a=crowd([0,1,0],[-20,20,-4]),s=a.s;s.beams.push(ray(0,-8,1),ray(1,8,-1));a.step()
  assert.equal(s.seams.length,0);assert.ok(s.events.some(e=>e.type==='burn'&&e.by===0&&e.to===2))
})
test('light that has landed, runs beside, misses, waits, leaves, is a crowd’s or has gone its whole way does not meet',()=>{
  const cases={landed:(b,c)=>{b.done=.1},beside:(b,c)=>{c.dir=[1,0,0]},misses:b=>{b.from[2]=4},waits:b=>{b.wait=true},leaves:(b,c)=>{b.dir=[-1,0,0];c.dir=[1,0,0]},'landed long ago':(b,c)=>{c.done=.55},'a crowd’s':b=>{b.crowd=3},'gone its whole way':b=>{b.from[0]-=419;b.head=419}}
  for(const [name,change] of Object.entries(cases)){const a=pair(60),b=ray(0,-8,1),c=ray(1,8,-1);change(b,c);a.s.beams.push(b,c);a.step();assert.equal(a.s.seams.length,0,name)}
})
test('light that is a moment short of leaving has flown no way yet: it is waited for, and nothing breaks',()=>{
  for(const head of [-1e-9,-1,-3]){const a=pair(30),s=a.s;s.beams.push(ray(0,-8,1,0,{head}),ray(1,8,-1));a.step();assert.equal(s.seams.length,1,`${head}`);assert.ok(s.seams[0].it.s.at.every(Number.isFinite));assert.equal(count(s.events,'burn'),0)}
})
test('light a guard sent back is still paid home to the one who fired it',()=>{
  const a=pair(40),s=a.s;s.f.forEach((f,i)=>f.charge=i?1e6:3e6);s.beams.push(ray(0,17,1));a.step([null,{...still,guard:true}]);assert.equal(count(s.events,'mirror'),1);assert.equal(s.beams[0].by,1)
  const had=s.f.map(f=>f.charge);s.beams.push(ray(0,5,1));a.step();assert.equal(s.seams.length,1)
  assert.ok(Math.abs(s.f[0].charge-had[0]-2*price.beam)<.05,'both were theirs');assert.ok(Math.abs(s.f[1].charge-had[1])<.05,'the guard paid for neither')
})
test('of two beams coming the nearer one is met, whichever was fired first',()=>{
  for(const turned of [false,true]){const a=crowd([0,1,1],[-30,30,40]),s=a.s,two=[ray(1,8,-1),ray(2,3,-1)];s.beams.push(ray(0,-8,1),...(turned?two.reverse():two));a.step()
    assert.equal(s.seams.length,1);assert.equal(s.events.find(e=>e.type==='seam-open').to,2);assert.deepEqual(s.beams.map(b=>b.by),[1]);assert.ok(Math.abs(s.seams[0].it.s.at[0]+2.5)<1e-5)}
})
test('the classic duel, with no struggle in it, still lets both beams burn',()=>{
  const a=pair(12,[1,0,0],false);let burns=0;for(let i=0;i<30;i++){a.step(i?null:[cast,cast]);burns+=count(a.s.events,'burn')}assert.equal(a.s.seams,undefined);assert.equal(burns,2)
})

// A planet breaks, and it costs. Four times out of a real afternoon: twice from outside above the town, once seen from another world, once from right above it.
//   node fight/planet/toll.test.mjs   (on a laid-out game)
import test from 'node:test'
import assert from 'node:assert/strict'
import {game,has,all,place,still,near,len,sub,unit,N,worlds,FULL} from './rig.mjs'
import {left} from '../crier.mjs'
import {TOLL,thin,arrives,front} from './toll.mjs'
import {WHITE} from './crack.mjs'
const zero=worlds[0].top,mid=k=>sub(sub(worlds[k].top,[0,worlds[k].R,0]),zero),whole=g=>g.s.f.map(f=>f.armour.cells.reduce((n,c)=>n+(c>0),0))
// One planet that has just been gone through, with everybody where they really were. x: places from the town, out: who is outside its air.
function breaks_({k=0,x,out=[],took=2.5e7,by=0,hands=()=>[still,still],secs=6,before=1/60,then}){
  const g=game(),s=g.s,full=whole(g);place(g,...x);for(const i of out)g.a.climb().side(i,false);then?.(g)
  g.broken[k]={age:WHITE-before,mend:null,given:0,k,by,J:took,hole:unit([.3,.9,.3]),out:unit([-.2,-1,.1]),took:null,wings:null}
  const life=s.f.map((f,i)=>left(f,full[i])),v0=s.f.map(f=>[...f.v]);for(let i=0;i<120*secs;i++)g.step(hands(g))
  const hits=has(g,'world-hits').filter(e=>!e.first);return {g,s,hits,of:i=>hits.find(e=>e.to===i),lost:i=>life[i]-min_(g,i,full),full,v0}
}
const min_=(g,i,full)=>left(g.s.f[i],full[i])
const FOUR=[
  {name:'from space, 9 km from its middle, the other one in the town',k:0,x:[[-4574.6,1069.2,-3308.6],[8.5,38.6,79.5]],out:[0],took:25090000,least:[.15,.45]},
  {name:'from 33 km up, the other one in the town',k:0,x:[[1763.4,33286.8,-9433.3],[15.4,13.5,1.8]],out:[0],took:25070000,least:[0,.45]},
  {name:'another world, 57 km away',k:1,x:[[8.2,60.6,5.5],[34,63.5,3.6]],out:[],took:24010000,least:[0,0]},
  {name:'right above it',k:0,x:[[-195,695.3,-144],[-207.1,719.3,-115.5]],out:[],took:22600000,least:[.35,.35]},
]
for(const q of FOUR)test('a planet breaks and everybody pays: '+q.name,()=>{
  const r=breaks_(q);assert.equal(has(r.g,'world-breaks').length,1);assert.equal(r.hits.length,2,'both of them are told')
  for(const i of [0,1]){const e=r.of(i);assert.ok(e.life>=q.least[i],i+' lost '+e.life);assert.ok(left(r.s.f[i],r.full[i])>.0099,'and lives');assert.ok(!r.s.f[i].out);if(q.least[i])assert.ok(e.speed>25,'thrown '+e.speed)}
  const w=r.g.broken[q.k].wave;near(w.Q,w.speed+w.armour+w.town+w.sea+w.flown+w.left,1,'to the joule');assert.ok(w.Q===q.took)
})
test('the same law whoever broke it',()=>{const a=breaks_({x:[[0,120,0],[60,120,0]],by:0}),b=breaks_({x:[[0,120,0],[60,120,0]],by:1});for(const i of [0,1]){near(a.of(i).life,b.of(i).life,.03);near(a.of(i).speed,b.of(i).speed,1e-6)}near(a.of(0).life,a.of(1).life,.03,'and you no less than they')})
test('further away is less, by one law, and a guard lets less than half through',()=>{
  const lost=h=>breaks_({x:[[0,h,0],[60,120,0]],out:h>1300?[0]:[]}).of(0),near_=lost(120),up=lost(6000),far=lost(18000);assert.ok(near_.life>up.life&&up.life>far.life,[near_.life,up.life,far.life]+'');near(up.energy/near_.energy,.25,.08);near(thin(12000,6000),.25,1e-9);near(arrives(5700+front(2),5700),2,1e-9);assert.ok(arrives(57000,5700)<4,'nobody waits long')
  const g=breaks_({x:[[0,120,0],[60,120,0]],hands:()=>[{move:N,guard:true},still]});assert.ok(g.of(0).guard);assert.ok(g.of(0).life<g.of(1).life*.6,g.of(0).life+' of '+g.of(1).life)
})
test('nobody goes under, not even with one plate left to lose',()=>{const r=breaks_({x:[[0,120,0],[60,120,0]],took:9e7,then:g=>{const c=g.s.f[1].armour.cells,n=c.reduce((n,v)=>n+(v>0),0);let cut=0;for(let i=0;i<c.length&&cut<n*.6;i++)if(c[i]>0){c[i]=0;cut++}}});assert.equal(has(r.g,'win').length,0);for(const f of r.s.f)assert.ok(!f.out);assert.ok(left(r.s.f[0],r.full[0])>=.01)})
test('it throws them away from the middle, and the front takes its time',()=>{const r=breaks_({x:[[0,120,0],[60,120,0]],secs:1.4});assert.ok(r.of(0).dir[1]>.9);assert.ok(r.of(0).t-has(r.g,'world-breaks')[0].t>=TOLL.wait-.02);assert.ok(r.s.f[0].x[1]>130,'up '+r.s.f[0].x[1])})
test('the town pays too, and every block of it is somewhere',()=>{const g0=game();const n=s=>s.grid.cells.reduce((n,c)=>n+(c>0),0),was=n(g0.s);const r=breaks_({x:[[0,300,0],[60,300,0]]});assert.ok(was-n(r.s)>60,'opened '+(was-n(r.s)));assert.ok(r.g.broken[0].wave.town>0)})
test('all of it from the hands: the light that went in is what comes out, and the first blow is felt where it goes in',()=>{
  const g=game();place(g,[0,120,0],[40,20,0]);const s=g.s;all(g,[0,-1,0],{after:2.3});const f=has(g,'world-hits',e=>e.first);assert.equal(f.length,1,'the one beside the hole');assert.equal(f[0].to,1);assert.ok(f[0].life>.02&&f[0].speed>10,JSON.stringify(f[0]))
  for(let i=0;i<120*6&&!g.broken[0];i++)g.step([still,still]);assert.ok(g.broken[0]?.J>2e7);while(s.time<90&&!has(g,'world-hits',e=>!e.first).length)g.step([still,still]);for(let i=0;i<120*14;i++)g.step([still,still]);const w=g.broken[0].wave;assert.ok(!w.open);near(w.Q,w.speed+w.armour+w.town+w.sea+w.flown,1);const b=s.lasts;near(b.paid*2.4,b.bodies+b.blocks+b.worlds+b.flown+b.flying,b.paid*1e-6,'and the book of the light still closes')
})
test('whoever carries somebody there: both of them pay, and neither goes under',()=>{
let held=0;const r=breaks_({x:[[0,300,0],[4,300,0]],before:1.5,hands:g=>{const f=g.s.f[0];if(f.hold&&!has(g,'world-breaks').length)held=1;return [{move:N,grab:true,target:1},still]}});assert.ok(held,'one carries the other');for(const i of [0,1]){const e=r.of(i);assert.ok(e,i+' is told');assert.ok(e.life>.3&&e.speed>25,JSON.stringify([e.life,e.speed]));assert.ok(left(r.s.f[i],r.full[i])>=.01&&!r.s.f[i].out)}
  near(r.of(0).life,r.of(1).life,.04)
})
test('the same again, to the last plate',()=>{const run=()=>{const r=breaks_(FOUR[3]);return JSON.stringify([r.s.f.map(f=>[f.x,f.p,f.armour.cells.join('')]),r.g.broken])};assert.equal(run(),run())})

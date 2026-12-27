// Take somebody up, fly down with them and land: on stone that is one blow, from every height and on every kind of ground that is stone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from '../arena.mjs'
import {SOFT} from '../dive.mjs'
import {near as townOf} from '../skyline.mjs'
import {worlds} from '../voyage.mjs'
import * as L from './land.mjs'
const {max,abs,hypot}=Math,STEP=Number(process.env.FALLS)||19 // m between two heights: FALLS=2 looks at every second metre, and takes its time
const town=()=>{const a=arena({seed:worlds[0].seed,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,seas:true,wakes:true,climb:{home:0,worlds},city:townOf(worlds[0].key,worlds[0].seed).grid});
  for(let i=0;i<600&&a.s.phase!=='fight';i++)a.step([{},{}]);for(const i of [0,1]){a.climb().fly(i,true);a.s.f[i].charge=3e7}return a}
const put=(a,i,x)=>{const f=a.s.f[i];f.x=[...x];f.p=[0,0,0];f.v=[0,0,0];f.sea.at=[...x];f.sea.wet=0;f.was=null}
const plates=f=>f.armour.cells.reduce((n,c)=>n+(c?1:0),0)
// The first one takes the second in the air at height H, so that both come down at about (x,z), and flies down with them until something ends it. Then a second passes.
function ride(x,z,H,kg=0){
  const a=town();if(kg)for(const f of a.s.f)f.mass=kg
  put(a,0,[x-.3,H,z]);put(a,1,[x+2.7,H,z]);a.s.f[0].face=[1,0,0];const had=a.s.f.map(plates),seen=[];let held=0,end=0,most=0,where=0
  for(let i=0;i<120*9;i++){const h=a.s.f[0].hold;held||=h?i:0;const go=held&&!end;a.step([{grab:h?null:!held,move:go?[0,-1,0]:[0,0,0],boost:!!go},{grab:null}]);if(!end){most=max(most,-a.s.f[1].v[1]);where=a.s.f[1].x[0]}
    seen.push(...a.s.events.map(e=>({...e})));if(!end&&held&&(!a.s.f[0].hold||seen.some(e=>e.type==='dive'||e.type==='splash')))end=i;if(end&&i>end+120)break}
  const now=a.s.f.map(plates),of=t=>seen.filter(e=>e.type===t);return {a,seen,of,most,where,held:had[1]-now[1],holder:had[0]-now[0]}
}
const heights=(from,to,step)=>Array.from({length:Math.floor((to-from)/step)+1},(_,i)=>from+i*step)
// town 0: the middle of streets, and the edge of the quay, where the stone begins at x=10: from there on, and up to .7 m out over the water. A body is 1.46 m wide
const STREET=[16,0],INLAND=[STREET,[3,16],[-15,7]],EDGE=[[9.3,0],[9.7,0],[10.2,0],[11,0]]
for(const [name,places] of [['a dry street',INLAND],['the edge of a quay',EDGE]])test(`down on ${name}: one blow from every height, and the one who is held takes the most`,()=>{
  let n=0;for(const H of heights(20,400,STEP)){const [x,z]=places[n++%places.length],r=ride(x,z,H),hits=r.of('dive'),at=`${x} m (${r.where.toFixed(1)}), from ${H} m`
    assert.equal(hits.length,1,`${hits.length} blows at ${at}: ${r.seen.filter(e=>/slip|touch|splash/.test(e.type)).map(e=>e.type+(e.why??'')).join(' ')}`);assert.ok(hits[0].speed>SOFT);assert.equal(hits[0].to,1);assert.ok(r.held>r.holder,`held ${r.held}, holder ${r.holder} at ${at}`)}
})
test('higher never hurts less: what the ground gives back grows with the way down',()=>{
  let best=0;for(const H of [20,40,70,100,130,160,190,210,217,220,223,226,240,280,340,400]){const e=ride(...STREET,H).of('dive')[0]?.energy??0;assert.ok(e>best*.8,`${(e/1e6).toFixed(2)} MJ from ${H} m, and ${(best/1e6).toFixed(2)} MJ from lower down`);best=max(best,e)}
})
test('nothing is made up: what counts is never more than both of them carried',()=>{
  for(const H of [20,60,130,220,330]){const r=ride(...STREET,H),e=r.of('dive')[0],m=r.a.s.f[0].mass;assert.ok(e.energy<=.5*2*m*r.most*r.most*1.03,`${e.energy} J from ${H} m`);assert.ok(e.speed<=r.most*1.01+1)}
})
test('beside the quay it is water: a splash, and no blow',()=>{
  for(const H of [30,60,90,150,250]){const r=ride(5,0,H);assert.equal(r.of('dive').length,0,`a blow on water from ${H} m`);assert.ok(r.of('splash').length>0,`no splash from ${H} m`)}
})
test('light ones and heavy ones land too: no arm has to tear for it',()=>{
  for(const kg of [90,1500])for(const H of [40,120])assert.equal(ride(...STREET,H,kg).of('dive').length,1,`${kg} kg from ${H} m`)
})
test('a blow in the air is no landing, nor is a wall you slide down along',()=>{
  const s={tick:100,time:1},b=(v,o={})=>({v:[0,v,0],...o}),h={way:{f:120,o:120,energy:1e6}}
  assert.equal(L.landed(h,b(-120),b(0),s,SOFT,false),false,'nothing there to land on');assert.equal(L.landed(h,b(-120),b(0,{rub:99}),s,SOFT,true),true,'stone is stone, whatever is under your middle')
  assert.equal(L.landed(h,b(-120),b(-118,{rub:99}),s,SOFT,false),false,'down along a wall');assert.equal(L.landed(h,b(-120),b(0,{rub:99,sea:{wet:.2}}),s,SOFT,false),false,'the sea took them')
  assert.equal(L.landed(h,b(0,{rub:99}),b(-120),s,SOFT,true),false,'one on the quay, the other beside it over the water');assert.equal(L.landed({way:{f:50,o:50,energy:1}},b(-50),b(0,{rub:99}),s,SOFT,false),false,'too slow to hurt')
  const w={};L.mark(w,b(-120),b(-110),5);L.mark(w,b(0),b(-110),0);assert.ok(w.way.f>=.6*120&&w.way.f<120&&w.way.o===110,'a step later it still knows how fast they came')
})

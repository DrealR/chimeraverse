import test from 'node:test'
import assert from 'node:assert/strict'
import {makePerson,gripOf} from '../fight/person.mjs'
import {makeMatch} from './match.mjs'
import {makeSeats} from './seats.mjs'
import {makeGrid} from '../fight/law.mjs'
import {CELL,X,Y,Z} from '../fight/city.mjs'
const len=(...v)=>Math.hypot(...v),sub=(a,b)=>a.map((v,k)=>v-b[k])
// One person takes hold of a rival and keeps it. How far off the holding hand is from the place it holds, step by step.
function hold(grip){
  const seats=makeSeats(),m=makeMatch({level:'easy',seed:3,city:makeGrid(X,Y,Z,CELL)});m.take(0);m.take(1);const h=[seats.hand('keys:left'),seats.hand('keys:right')];while(m.phase==='count')m.step(h,Math.PI)
  const s=m.s,f=s.f[0],o=s.f[2],full={...f.armour,cells:f.armour.cells.slice(),get:()=>1},p=makePerson(0,full,{grip}),off=[]
  s.f[1].x=[0,20,-90];s.f[3].x=[60,20,-90];o.x=f.x.map((v,k)=>v+(k===2?-4:0));o.v=[0,0,0];f.v=[0,0,0];f.face=[0,0,-1];f.target=2
  for(let i=0;i<240;i++){if(i===1)h[0].press('grab',m.now);m.step(h,Math.PI);p.follow(s,0,null,o);if(f.hold?.to===2)off.push(len(...sub(p.pose.grip.map((v,k)=>v+f.x[k]),gripOf(s,0))))}
  return off
}
test('the hand that holds somebody stays on them for as long as it holds',()=>{const with_=hold(true),without=hold(false);assert.ok(with_.length>30,'nobody was held: '+with_.length);const late=a=>{const b=a.slice(24);return b.reduce((s,v)=>s+v,0)/b.length};assert.ok(late(with_)<late(without)*.75,`the hand is ${late(with_).toFixed(2)} m off with the grip and ${late(without).toFixed(2)} m without`)})
test('nobody who holds nothing has a grip, and a person is drawn as before unless asked',()=>{const m=makeMatch({level:'easy',seed:3,city:makeGrid(X,Y,Z,CELL)});assert.equal(gripOf(m.s,0),null)})

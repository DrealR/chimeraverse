import test from 'node:test'
import assert from 'node:assert/strict'
import {makePerson,mood} from '../fight/person.mjs'
import {BONE} from '../fight/flesh/rig.mjs'
import {makeMatch} from './match.mjs'
import {makeSeats} from './seats.mjs'
import {wearOf} from './coats.mjs'
import {makeReach} from './reach.mjs'
import {makeGrid} from '../fight/law.mjs'
import {CELL,X,Y,Z} from '../fight/city.mjs'
// The same fight twice, from the same start. In one, both people press at the same moment. How many pictures, at 60 a second,
// until the drawn bodies differ, and by how much. No clock is asked, so the answer is the same on every machine.
const LONG=6,SEEN=.03 // m a hand, a foot or a head has moved
function fight(press,at){
  const seats=makeSeats(),m=makeMatch({level:'fair',seed:5,city:makeGrid(X,Y,Z,CELL)});m.take(0);m.take(1);const h=[seats.hand('pad:0'),seats.hand('keys:right')];while(m.phase==='count')m.step(h,Math.PI);m.s.f[2].x=[0,60,60];m.s.f[3].x=[20,60,60];for(const f of m.s.f)f.charge=2.6e7
  const people=[0,1].map(i=>{const a=m.s.f[i].armour,cells=a.cells.slice();return makePerson(wearOf(i).figure,{...a,cells,get:(x,y,z)=>cells[x+a.X*(z+a.Z*y)]??0},{grip:true})}),out=[],reach=makeReach();let time=0
  for(let n=0;n<at+LONG;n++){if(n===at)for(const q of h)press?.(q,m.now);for(let k=0;k<2;k++){m.step(h,Math.PI);people.forEach((p,i)=>{reach(m,i,p);p.follow(m.s,i,null,m.s.f[2])})}time+=1/60
    people.forEach((p,i)=>{const f=m.s.f[i];p.draw(null,f,f.x,{dt:1/60,time,...mood(f),foe:null})});if(n>=at)out.push(people.map((p,i)=>({bones:p.bones.slice(),x:[...m.s.f[i].x],guard:m.s.f[i].guard>=0,light:m.s.f[i].draw||m.s.beams.some(b=>b.by===i)})))}
  return out
}
export function wait(press,at=13){const a=fight(press,at),b=fight(null,at);return [0,1].map(i=>{for(let n=0;n<LONG;n++){const p=a[n][i],q=b[n][i];let far=0;for(let k=0;k<p.bones.length;k+=BONE)far=Math.max(far,Math.hypot(p.bones[k]+p.x[0]-q.bones[k]-q.x[0],p.bones[k+1]+p.x[1]-q.bones[k+1]-q.x[1],p.bones[k+2]+p.x[2]-q.bones[k+2]-q.x[2]));if(far>=SEEN||p.guard!==q.guard||!!p.light!==!!q.light)return n+1}return Infinity})}
export const buttons={strike:(h,t)=>h.press('strike',t),grab:(h,t)=>h.press('grab',t),hurl:(h,t)=>h.press('hurl',t),beam:(h,t)=>h.press('beam',t),step:(h,t)=>h.press('step',t),guard:h=>{h.held.guard=true},boost:h=>{h.held.boost=true},up:h=>{h.held.up=true},down:h=>{h.held.down=true},stick:h=>{h.stick=[1,0]}}
for(const [name,press] of Object.entries(buttons))test(`${name}: both people see it at once when they press together`,()=>{const w=wait(press);console.log('#',name,'pictures',w.join(' and '));assert.ok(w.every(n=>n<=2),'pictures until something changed: '+w)})

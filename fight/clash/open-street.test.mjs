import {test} from 'node:test'
import assert from 'node:assert/strict'
import {score,obscured,street} from './open-street.mjs'
import {rise_clear} from './street-rule.mjs'
import {throughLens,subject,fits} from '../games/moving/contact-shot.mjs'
import {onScreen} from '../games/camera.mjs'

const space=()=>false
const plus=(p,d)=>p.map((v,k)=>v+d[k])
const length=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]))
const me=[0,13.7,0],foe=[22,11.4,177],at=[12,12.4,98]
const wall=([x,y,z])=>x>=-3.3&&x<4.7&&y<16&&z>=-9.6&&z< -1.6
const turn=([x,y,z],t)=>[x*Math.cos(t)-z*Math.sin(t),y,x*Math.sin(t)+z*Math.cos(t)]
function scene(angle=0){
 const a=turn(me,angle),b=turn(foe,angle),p=turn(at,angle)
 const q={it:{s:{at:p,lean:[{on:true,side:0,id:0},{on:true,side:1,id:1}]}},fight:{}}
 const g={takeover:2,show:true,many:30,seat:-1,s:{time:0,grid:{district:true},seams:[q],
   f:[{i:0,x:a,seam:q},{i:1,x:b,seam:q}]}}
 const base={eye:turn([14,16,-14],angle),fov:.94}
 const finish=throughLens(),street=p=>wall(turn(p,-angle))
 const next=(solid=street,dt=1/30,role='first-person',aspect=16/9)=>{
  g.s.time+=dt
  return finish(role,{g,i:0,a,b,base,pair:subject(g,0),dt,aspect,solid})
 }
 return {a,b,p,q,g,next,street}
}
test('the final contact camera gets past a new wall without leaving the chosen side',()=>{
 for(const angle of [0,.6,Math.PI/2,Math.PI,4.9])for(const fps of [12,24,30,60]){
  const {a,b,p,q,next,street}=scene(angle),dt=1/fps
  const before=JSON.stringify(q),normal=next(space,dt)
  assert(obscured(normal.eye,a,street))
  let old=normal
  for(let i=0;i<fps;i++){
   const shot=next(street,dt)
   assert(shot?.contest&&!shot.cut&&!street(shot.eye))
   assert(turn(shot.eye,-angle)[0]>0)
   assert(length(shot.eye,old.eye)<=37.51*dt)
   assert(fits(shot,a,16/9,1.1)&&fits(shot,b,16/9,1.1)&&fits(shot,p,16/9))
   assert(onScreen(shot,a,16/9).z<=onScreen(normal,a,16/9).z*1.1)
   old=shot
  }
  assert(!obscured(old.eye,a,street))
  assert.equal(JSON.stringify(q),before)
 }
})
test('no extra camera takes a player or a finished exchange',()=>{
 for(const patch of [{seat:0},{result:{}},{flight:true},{travel:{active:true}}]){
  const {g,next}=scene()
  next(space)
  Object.assign(g,patch)
  assert.equal(next(()=>assert.fail('touched the street')),null)
 }
})
test('the same air stays unchanged for calm, water and distant views',()=>{
 for(const flag of ['calm','grid','altitude','sea']){
  const {g,next,a,b}=scene()
  if(flag==='calm')g.calm=true
  if(flag==='grid')g.s.grid=null
  if(flag==='altitude')a[1]=b[1]=321
  if(flag==='sea')a[1]=b[1]=-5
  const shot=next(space)
  for(let i=0;i<30;i++)assert(length(next(wall).eye,shot.eye)<1e-5)
 }
})
test('both bodies stay in the shot at different screen shapes',()=>{
 for(const role of ['kick','x','first-person'])for(const aspect of [16/9,4/3,1,9/16]){
  const {a,b,next,street}=scene()
  const before=next(space,1/30,role,aspect)
  assert(before)
  for(let i=0;i<25;i++){
   const shot=next(street,1/30,role,aspect)
   assert(shot&&fits(shot,a,aspect,1.1)&&fits(shot,b,aspect,1.1))
   assert(!street(shot.eye))
  }
 }
})
test('a narrow chimney can cover the shaft but leave all three main points clear',()=>{
 const here={me:[-26,10,0],foe:[26,10,0],at:[0,10,0]},eye=[0,15,40]
 const chimney=p=>length(p,[-6.5,12.5,20])<1.4
 for(const p of [here.me,here.foe,here.at])assert.equal(obscured(eye,p,chimney),false)
 assert.equal(score(eye,here,chimney),1)
})
test('bound the work between probes and reject an occupied or badly framed ledge',()=>{
 const eye=[14,16,-14],shot={view:{eye},offset:plus(eye,me.map(x=>-x))},o={me,foe,at}
 let last=null,reads=0
 function look(){return last=street(shot,last,o,()=>{reads++;return false},1/30,()=>assert.fail('new angle'))}
 assert.equal(look().view,shot.view)
 const first=reads
 assert(first>0&&first<=2881)
 look();look();assert.equal(reads,first)
 look();assert.equal(reads,2*first)
 for(const solid of [()=>true,wall])assert.equal(street(shot,null,o,solid,1/30,()=>null).view,shot.view)
})
test('a blocked collision outweighs both ends and all six cuts. Ties keep the old angle',()=>{
 for(let a=0;a<256;a++)for(let b=0;b<256;b++)
  assert.equal(rise_clear(a,b),Number(a<=42&&b<42&&b<a))
 assert(7>6&&21>2*7+6)
})
test('a cornice crossing a settled camera does not drop it all the way down',()=>{
 const {next,street,a,b}=scene()
 const base=next(space)
 let high
 for(let i=0;i<34;i++)high=next(street)
 assert(length(base.eye,high.eye)>4)
 const cover=p=>length(p,high.eye)<.72||street(p)
 let last=high
 for(let i=0;i<24;i++){
  const shot=next(i<12?cover:street)
  assert(!cover(shot.eye)||i>=12)
  assert(length(last.eye,shot.eye)<=1.26,'camera jumped '+length(last.eye,shot.eye))
  assert(fits(shot,a,16/9,1.1)&&fits(shot,b,16/9,1.1))
  last=shot
 }
})
test('a climb decays at the top of the district instead of snapping back',()=>{
 const {next,street,a,b,p}=scene()
 const base=next(space)
 let last
 for(let i=0;i<33;i++)last=next(street)
 const old=[...last.eye]
 assert(length(old,base.eye)>4)
 const lift=[0,252,0]
 for(const point of [a,b,p])point[1]+=lift[1]
 last={eye:plus(old,lift)}
 for(let i=0;i<45;i++){
  const shot=next(space)
  assert(length(last.eye,shot.eye)<=1.26)
  last=shot
 }
 assert(length(last.eye,plus(base.eye,lift))<.01)
})

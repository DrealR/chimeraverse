// One press finds the opponent, and the camera does the turning. Asked of the rule alone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {begin,step,REST_TILT} from './freelook.mjs'
const {hypot,abs,PI,atan2,cos,sin,max}=Math,DT=1/60
const turn=(a,b)=>{const d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d}
const still={turn:[0,0],zoom:1},hero=[0,400,0]
const open=(foes,o={})=>({hero:{x:hero,v:[0,0,0],face:[1,0,0]},foes,target:foes[0]?.i??null,solid:()=>false,low:1.3,aspect:1.6,calm:false,drift:true,travel:false,...o})
const run=(s,input,world,seconds)=>{for(let i=0;i<Math.round(seconds/DT);i++)s=step(s,typeof input==='function'?input(i):input,typeof world==='function'?world(i):world,DT);return s}
const at=(round,up,l)=>({i:1,x:[hero[0]+l*cos(up)*sin(round),hero[1]+l*sin(up),hero[2]+l*cos(up)*cos(round)]})
const wobble=i=>({turn:[.012*(i%2?1:-.6),.008*(i%3?-1:1)],zoom:1}) // the thumb that clicks the stick also moves it
const press=(s,w,input=still)=>step(s,{...input,lock:true},w,DT)
const heads=(s,f)=>{const v=begin({yaw:0,tilt:REST_TILT});let q=press(run(v,still,open([f]),1),open([f]));q=run(q,still,open([f]),4);return q}

test('wherever the opponent is, one press brings them into the picture, though the thumb wobbles on the stick',()=>{
  for(const round of [0,PI/4,PI/2,3*PI/4,PI,-3*PI/4,-PI/2,-PI/4])for(const up of [-1,-.4,0,.4,1]){
    const f=at(round,up,60),w=open([f]);let s=run(begin({yaw:0,tilt:REST_TILT}),wobble,w,.5);s=press(s,w,wobble(1));assert.equal(s.lock,true)
    const goal=heads(null,f);s=run(s,wobble,w,.2);s=run(s,still,w,.2)
    assert.ok(abs(turn(s.yaw,goal.yaw))<.15&&abs(s.tilt-goal.tilt)<.15,`round ${round.toFixed(2)} up ${up}: ${turn(s.yaw,goal.yaw).toFixed(2)} ${(s.tilt-goal.tilt).toFixed(2)} still to go`)
  }
})
test('the four presses that found nobody: 236, 280, 3038 and 5051 metres away',()=>{
  for(const l of [236,280,3038,5051]){const w=open([at(2.2,.3,l)]);let s=press(run(begin({yaw:0,tilt:REST_TILT}),still,w,1),w);assert.equal(s.lock,true,l+' m');s=run(s,still,w,2);assert.equal(s.lock,true,l+' m, two seconds later');assert.equal(s.on,1)}
})
test('somebody close and in view still comes before the one far away',()=>{
  const near={...at(0,0,50),i:2},far={...at(PI,0,900),i:1},w=open([far,near]);const s=press(run(begin({yaw:heads(null,near).yaw,tilt:REST_TILT}),still,w,1),w);assert.equal(s.on,2)
})
test('it holds through a long knock, and lets go of somebody who is really gone',()=>{
  const w=l=>open([at(1,0,l)]);let s=press(run(begin({yaw:0,tilt:REST_TILT}),still,w(80),1),w(80));s=run(s,still,i=>w(80+i*8),1);assert.equal(s.lock,true,'knocked half a kilometre away');s=run(s,still,w(9000),.5);assert.equal(s.lock,false)
})
test('a real push looks away and it comes back by itself, soon',()=>{
  const f=at(PI/2,0,60),w=open([f]);let s=run(press(run(begin({yaw:0,tilt:REST_TILT}),still,w,1),w),still,w,1);const home=s.yaw
  s=run(s,{turn:[.05,0],zoom:1},w,.4);assert.ok(abs(turn(s.yaw,home))>.9,'the hand wins');s=run(s,still,w,1.1);assert.ok(abs(turn(s.yaw,home))<.12,'and back: '+turn(s.yaw,home))
})
test('high above and far below stay in the picture',()=>{
  for(const up of [-1.4,-1.2,1.2,1.4]){const s=heads(null,at(.5,up,60));assert.ok(abs(up-(s.tilt-REST_TILT))<.5,`up ${up}: ${(up-s.tilt+REST_TILT).toFixed(2)}`)}
})
test('calm turns slower, and no picture jumps',()=>{
  const go=calm=>{const w=open([at(PI,0,60)],{calm});let s=press(run(begin({yaw:0,tilt:REST_TILT}),still,w,1),w),most=0,was=s.yaw;for(let i=0;i<90;i++){s=step(s,still,w,DT);most=max(most,abs(turn(was,s.yaw))/DT);was=s.yaw}return most}
  const loud=go(false),calm=go(true);assert.ok(loud<=15&&calm<=4&&calm<loud,`${loud.toFixed(1)} ${calm.toFixed(1)}`)
})

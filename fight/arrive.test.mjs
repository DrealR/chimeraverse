import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {above,coming,wayIn,room,makeArrival,HANG,DROP,SPEED,DOWN,LAST,SOON,FADE,WALKS} from './arrive.mjs'
import {lens} from './voyage.mjs'
const spot=[10,3,-40],own={x:spot,yaw:.4,tilt:-.16,dist:9,wide:0,lean:0,side:.4},far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),from=above({spot,yaw:.4})
test('from above you see the quay, and with less motion the picture does not move at all',()=>{
  const a=above({spot,yaw:1,t:0,calm:true}),b=above({spot,yaw:1,t:40,calm:true});assert.deepEqual(a,b);assert.ok(far(a.x,spot)>200)
  let most=0;for(let t=0;t<120;t+=1/60)most=Math.max(most,far(above({spot,yaw:1,t}).x,above({spot,yaw:1,t:t+1/60}).x)*60);assert.ok(most<4,`${most} m/s`)
})
test('the way down begins where you were, ends in your own camera, only comes nearer and never jumps',()=>{
  const at=t=>coming({spot,from,own,t});assert.ok(far(lens(at(0)).eye,from.x)<1e-6);assert.equal(at(DOWN),own)
  let last=at(0),d=1e9,step=0;for(let t=1/60;t<DOWN+.05;t+=1/60){const now=at(t),e=lens(now).eye,f=lens(now).f;step=Math.max(step,1-lens(last).f.reduce((s,v,i)=>s+v*f[i],0));const n=far(e,lens(own).eye);assert.ok(n<=d+1e-6,`${t}`);d=n;last=now}
  assert.ok(step<.002,`${step}`);assert.ok(far(lens(at(DOWN-1/60)).eye,lens(own).eye)<.05)
})
test('it comes in over open ground, and never through a wall if there is another way',()=>{
  const wall=p=>p[0]>40&&p[0]<90&&p[1]<90&&Math.abs(p[2])<200,yaw=wayIn({spot:[0,3,0],solid:wall});assert.ok(Math.sin(yaw)>.3,`${yaw}`);assert.ok(above({spot:[0,3,0],yaw,calm:true}).x[0]<0) // the city stands to the east, so you look east, from over the sea
  assert.equal(room([0,3,0],()=>false),DROP);const low=room([0,3,0],p=>p[1]>12);assert.ok(low<9&&low>0)
})
test('you steer from the step your feet touch, and nobody waits longer than the limit',()=>{
  const air=(Math.sqrt(SPEED*SPEED+2*9.81*DROP)-SPEED)/9.81;assert.ok(air>1&&air<1.5,`${air}`);assert.ok(DOWN<2&&LAST<3)
  const run=(calm,lands)=>{const a=makeArrival();assert.equal(a.step(1,true),false);assert.equal(a.start(calm),true);assert.equal(a.start(calm),false);let t=0,hands=null;while(a.phase!=='done'&&t<9){t+=1/120;if(a.step(1/120,t>=lands))hands=t}return {hands,t}}
  const r=run(false,1.25);assert.ok(Math.abs(r.hands-1.25)<.02&&Math.abs(r.t-DOWN)<.02);assert.ok(Math.abs(run(false,99).hands-LAST)<.02);const c=run(true,0);assert.ok(Math.abs(c.hands-SOON)<.02&&Math.abs(c.t-FADE)<.02)
})
test('only the keys that walk may be down when you land',()=>{for(const k of ['KeyW','ArrowUp','ShiftLeft'])assert.ok(WALKS.test(k));for(const k of ['Space','Enter','KeyE','KeyWW','Escape'])assert.ok(!WALKS.test(k))})

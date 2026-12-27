// What the picture makes of a size: pure numbers, no page and no card.
import test from 'node:test'
import assert from 'node:assert/strict'
import {SIZES} from './size.mjs'
import {makePath,makeJelly,swell,put,armOf,windowOf,faceOf,feltShake,sized,near as closeBy} from './size.view.mjs'
const near=(a,b,e=1e-6,why='')=>assert.ok(Math.abs(a-b)<=e,`${why} ${a} is not ${b}`),body=(x,v=[0,0,0],k=1)=>({x,v,bulk:{at:k}}),DT=1/120
test('at your own size nothing is worked out: the very same fighter goes on, and the very same foe',()=>{
  const p=makePath(),f=body([3,2.2,1],[4,0,0]),foe=body([9,2.2,1]);p.step(f,foe,1,DT,1);assert.equal(p.f,f);assert.equal(p.g,f);assert.equal(p.foe,foe);assert.equal(p.on,false);const at=[1,2,3];assert.equal(p.at(at),at);assert.equal(p.x(at,f,1),at)
  const steps=[{at:[1,0,1],speed:4,tick:1}];p.told(steps,f,1,1);assert.deepEqual(steps,[{at:[1,0,1],speed:4,tick:1}]);const L=[{of:f,x:[1,1,1]}];assert.equal(p.plates(L,f.x,f,1),L)
})
test('the feet of somebody small take their own small steps: a metre of street is four of theirs',()=>{
  const p=makePath(),k=.25;let x=[0,SIZES.stand*k,0];p.step(body(x,[0,0,8],k),null,k,DT,1);const a=[...p.f.x]
  for(let t=2;t<=16;t++){x=[0,SIZES.stand*k,x[2]+8*DT];p.step(body(x,[0,0,8],k),null,k,DT,t)}
  near(p.f.x[2]-a[2],4*x[2],1e-9);near(p.f.v[2],32);near(p.f.x[1],a[1],1e-9,'the floor stays');near(p.g.v[2],8/Math.sqrt(k),1e-9,'what the trunk feels of a speed goes with the root of the size')
})
test('growing on the spot moves no foot: only the middle goes up',()=>{
  const p=makePath();let k=1;p.step(body([5,2.2,5]),null,1,DT,0);for(let t=1;t<240;t++){k=Math.exp(t/120);p.step(body([5,SIZES.stand*k,5],[0,0,0],k),null,k,DT,t);near(p.f.x[0],5,1e-9);near(p.f.x[1],2.2,1e-9);near(p.f.x[2],5,1e-9)}
})
test('whoever they fight stands as far away as it feels, and the same way',()=>{
  const p=makePath(),k=4,f=body([10,8.8,0],[0,0,0],k),foe=body([10,2.2,-12],[4,0,0]);p.step(f,foe,k,DT,1);const d=p.foe.x.map((v,i)=>v-p.g.x[i]);near(d[2],-3);near(d[0],0);near(d[1],(2.2-8.8)/4);near(p.foe.v[0],2);assert.deepEqual(foe.x,[10,2.2,-12],'and nobody is moved for it')
  const q=p.at([10,8.8,-4]);near(q[2]-p.g.x[2],-1)
})
test('a step is told where it is on the street, with its own weight',()=>{
  const p=makePath(),k=3,f=body([7,6.6,7],[0,0,6],k);p.step(f,null,k,DT,5);const steps=[{at:[1,1,1],speed:1,tick:2},{at:[p.f.x[0]+.3,p.f.x[1]-2.2,p.f.x[2]+1],speed:2,tick:5}];p.told(steps,f,k,5);assert.deepEqual(steps[0],{at:[1,1,1],speed:1,tick:2});near(steps[1].at[0],7.9);near(steps[1].at[1],0);near(steps[1].at[2],10);near(steps[1].speed,6);assert.equal(steps[1].size,3)
})
test('the way goes on after they are their own size again, and starts anew where somebody is put down somewhere else',()=>{
  const p=makePath();let x=0;for(let t=1;t<60;t++){x+=.05;p.step(body([x,1.1,0],[6,0,0],.5),null,.5,DT,t)}
  const was=p.f.x[0];p.step(body([x+.05,2.2,0],[6,0,0],1),null,1,DT,60);near(p.f.x[0]-was,.05,1e-9);near(p.f.x[1],2.2,1e-6);assert.ok(p.on)
  const f=body([400,2.2,0],[6,0,0],1);p.step(f,null,1,DT,61);assert.equal(p.f,f);assert.equal(p.on,false)
})
test('two machines that go back a few steps go back in this as well',()=>{
  const p=makePath(),at=t=>[t*.05,.55,0],go=t=>p.step(body(at(t),[6,0,0],.25),null,.25,DT,t);for(let t=1;t<=40;t++)go(t);const was=[...p.f.x];for(let t=33;t<=40;t++)go(t);was.forEach((v,i)=>near(p.f.x[i],v,1e-9))
})
test('loose plates keep their place in the world while the body they hang on is drawn larger',()=>{
  const p=makePath(),k=2,f=body([4,4.4,0],[0,0,0],k),shape={...f,x:p.x([4,4.4,0],f,k)};p.step(f,null,k,DT,1);shape.x=p.x(f.x,f,k);const [l]=p.plates([{of:shape,plate:3,x:[6,1,0],q:[0,0,0,1]}],f.x,shape,k);assert.equal(l.of,shape);const v=l.x.map((q,i)=>(q-shape.x[i])*k+f.x[i]);near(v[0],6);near(v[1],1);near(v[2],0)
})
test('the body swells about its soles, every bone turned as it was',()=>{
  const bones=Float32Array.from([0,-2.2,0,1,.1,.2,.3,.9, .5,1,-.5,1,0,0,0,1, 0,0,0,0,0,0,0,1]),was=Float32Array.from(bones);swell(bones,2,.1,1,8);near(bones[1],-4.4,1e-6,'the soles stay on the floor');near(bones[8],.95,1e-6);near(bones[9],2*(1.1+.22),1e-6);near(bones[3],2);near(bones[19],0,0,'a hand that is gone stays gone');for(const o of [4,5,6,7])assert.equal(bones[o],was[o])
  const v=[.5,1,-.5];assert.deepEqual(put(v,1,0,1),v);assert.deepEqual(put(v,2,.1,1).map(q=>+q.toFixed(5)),[.95,2.64,-.95])
})
test('it swings like something soft when it stops, a little, and never jumps; with less motion not at all',()=>{
  const j=makeJelly(),c=makeJelly({calm:true});let k=1,last=0,most=0,step=0,sign=false;for(let t=0;t<180;t++){if(t<40)k*=Math.exp(1.2/60);const w=j.step(k,1/60);assert.equal(c.step(k,1/60),0);most=Math.max(most,Math.abs(w));step=Math.max(step,Math.abs(w-last));if(t>45&&w<-.002)sign=true;last=w}
  assert.ok(most>.03&&most<=.12,'at the most '+most);assert.ok(step<.03,'from one picture to the next '+step);assert.ok(sign,'it swings back once');assert.equal(last,0,'and is still again');const still=makeJelly();for(let t=0;t<20;t++)assert.equal(still.step(1,1/60),0)
  const far=makeJelly();far.step(1,1/60);assert.ok(Math.abs(far.step(4,1/60))<.03,'a new round sets them down at another size: that is no swing')
})
test('the lens stands nearer to somebody small and farther from somebody tall, and nobody of their own size sees a difference',()=>{
  assert.equal(armOf(1),1);assert.equal(windowOf(1),1);let last=0;for(const k of [.2,.5,1,2,4]){assert.ok(armOf(k)>last);last=armOf(k)}assert.ok(armOf(.2)*10*Math.tan(.5)>.2*2.2,'all of them is in the picture');assert.ok(armOf(4)*10>4*SIZES.wide+1.5,'the lens is never in their clothes');assert.ok(armOf(4)*10<=27);assert.ok(windowOf(4)>3)
})
test('eyes, their light and their lines go along with the head',()=>{
  const face={cubes:[{at:[1,5.1,0],size:.1}],q:[0,0,0,1],strokes:[{a:[1,5,0],b:[1.1,5,0],width:.02,color:[1,1,1]}],halos:[{a:[1,5,0],b:[1,5,0],width:.3,color:[1,1,1]}],lamp:{at:[1,5,.2],power:8,color:[1,1,1]}};assert.equal(faceOf(face,[1,5,0],1),face);const b=faceOf(face,[1,5,0],3);near(b.cubes[0].at[1],5.3);near(b.cubes[0].size,.3);near(b.strokes[0].b[0],1.3);near(b.halos[0].width,.9);near(b.lamp.at[2],.6);assert.equal(b.q,face.q);near(face.cubes[0].size,.1)
})
test('a heavy step shakes the picture of whoever is near it, less the farther away, and an ordinary one not at all',()=>{
  assert.equal(feltShake({},[0,0,0]),0);assert.equal(feltShake({at:[0,0,0],shake:0},[0,0,0]),0);const a=feltShake({at:[0,0,0],shake:.5},[3,0,0]),b=feltShake({at:[0,0,0],shake:.5},[40,0,0]);assert.ok(a>b&&b>0);assert.ok(feltShake({at:[0,0,0],shake:9},[0,0,0])<=.9);assert.equal(feltShake({at:[0,0,0],shake:.5},[300,0,0]),0)
})
test('a place that carries its size is the same place',()=>{const x=[1,2,3];assert.equal(sized(x,1),x);const y=sized(x,2);assert.deepEqual([...y],x);assert.equal(y.length,3);assert.equal(y.size,2)})
test('a lens just above the street, or just off a wall, is told so; one that is clear of everything is not',()=>{
  const grid={get:(x,y,z)=>y===0||x===80&&y<20?1:0},at=(x,y,z)=>closeBy(grid,[x,y,z],.8)
  assert.equal(at(0,3.4,0),true);assert.equal(at(0,3.7,0),false);assert.equal(at(0,9,0),false)
  assert.equal(at(14.5,20,0),true);assert.equal(at(14.3,20,0),false);assert.equal(closeBy(null,[0,0,0],.8),false)
})

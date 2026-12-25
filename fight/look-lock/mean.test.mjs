import test from 'node:test'
import assert from 'node:assert/strict'
import {mean,fresh,says,TAKES,LEAVES,HIDES,SIGHT} from './mean.mjs'
const {sin,cos,PI,hypot}=Math,dt=1/60
// The lens stands 10 m behind the body and a little above it. deg: to the right of straight ahead, seen from the lens.
const x=[0,40,0],eye=[0,42,10],look=(deg,up=0)=>{const a=deg*PI/180,b=up*PI/180;return [sin(a)*cos(b),sin(b),-cos(a)*cos(b)]},at=(deg,l,up=0)=>look(deg,up).map((v,k)=>eye[k]+v*l)
const go=(s,deg,all,more={},n=1)=>{for(let i=0;i<n;i++)s=mean(s,{eye,d:look(deg),x,all,dt,...more});return s}
const A={i:1,x:at(-14,50)},B={i:2,x:at(14,56)}

test('the look decides at once: in the very picture in which the other one is nearer, it is them',()=>{
  let s=go(fresh(),-14,[A,B]);assert.equal(s.on,1);let first=null
  for(let a=-14;a<=14&&first===null;a+=.5){s=go(s,a,[A,B]);if(s.on===2)first=a}
  assert.ok(first>0&&first<=1,'passed at '+first+' degrees past the middle')
})
test('the far one of two is meant when the look lies on them, and the near one when it lies on them',()=>{
  const near={i:1,x:at(-2,25)},far={i:2,x:at(2,75)};let s=go(fresh(),-2,[near,far]);assert.equal(s.on,1);s=go(s,2,[near,far]);assert.equal(s.on,2);s=go(s,2,[near,far],{},60);assert.equal(s.on,2);s=go(s,-2,[near,far]);assert.equal(s.on,1)
})
test('a look that rests between two does not flicker, however the thumb trembles',()=>{
  const a={i:1,x:at(-1,50)},b={i:2,x:at(1,50)};let s=go(fresh(),-.4,[a,b]),n=0,was=s.on;for(let i=0;i<600;i++){s=go(s,.22*sin(i*2.1),[a,b]);if(s.on!==was)n++;was=s.on}assert.equal(n,0)
  s=go(s,1,[a,b]);assert.equal(s.on,2,'and a real look at the other one still passes at once');n=0;was=2;for(let i=0;i<24;i++){s=go(s,.1-.5*(i%2),[a,b]);if(s.on!==was)n++;was=s.on}assert.equal(n,0,'it does not go back for a tremble')
  s=go(s,-1,[a,b]);assert.equal(s.on,1,'but it does for a look')
})
test('while your hand rests nobody takes over by flying past, and a hand that turns passes at once',()=>{
  const two=(p,q)=>[{i:1,x:at(p,45)},{i:2,x:at(q,45)}],run=hand=>{let s=go(fresh(),-1,two(-1.6,1.6),{hand:true}),n=0,was=s.on;for(let i=0;i<480;i++){const w=1.4*sin(i*dt*2*PI/3.1),v=1.4*sin(i*dt*2*PI/2.3+2);s=go(s,0,two(-1.6+w,1.6+v),{hand});if(s.on!==was)n++;was=s.on}return n}
  assert.equal(run(false),0);const s=go(fresh(),-1,two(-1.6,1.6),{hand:true});assert.equal(s.on,1);assert.equal(go(s,.4,two(-1.6,1.6),{hand:true}).on,2)
  assert.equal(go(s,0,two(-6,0),{hand:false}).on,2,'but whoever really stands where you look is the one, hand or no hand')
})
test('nobody is chosen behind you, beside the picture or too far off. Then you mean the open air',()=>{
  for(const deg of [180,150,-120,90,60])assert.equal(go(fresh(),0,[{i:1,x:at(deg,30)}]).on,-1,String(deg));assert.equal(go(fresh(),0,[{i:1,x:[0,40,14]}]).on,-1,'behind the lens, 14 m from the body');assert.equal(go(fresh(),0,[{i:1,x:at(0,SIGHT+30)}]).on,-1)
  const frame={f:look(0),r:[1,0,0],ty:1,tx:.47};assert.equal(go(fresh(),0,[{i:1,x:at(32,60)}],{frame}).on,-1,'off the side of a phone held upright');assert.equal(go(fresh(),0,[{i:1,x:at(20,60)}],{frame}).on,1)
})
test('a chosen one stays until the look is clearly away from them, and is not taken back by a hair',()=>{
  let s=go(fresh(),0,[A]),left=null;for(let a=-14;a<100&&left===null;a++){s=go(s,a,[A]);if(s.on<0)left=a+14}assert.ok(left>=LEAVES&&left<=LEAVES+15,String(left));assert.ok(LEAVES>TAKES+8)
  for(let a=left-14;a>left-20;a--){s=go(s,a,[A]);assert.equal(s.on,-1)}
})
test('nobody is chosen through a wall. Whoever goes behind one is kept for a fifth of a second, no longer',()=>{
  const solid=p=>p[2]<-20&&p[2]>-22&&p[0]<6&&p[0]>-30;assert.equal(go(fresh(),-14,[A],{solid}).on,-1,'the look lies on them, and there is a wall');assert.equal(go(fresh(),-4,[A,B],{solid}).on,2,'the one who can be seen')
  let s=go(fresh(),-14,[A]),n=0;while(s.on===1&&n<100){s=go(s,-14,[A],{solid});n++}assert.ok(Math.abs(n*dt-HIDES)<=2*dt,`${n} pictures`);s=go(s,-14,[A]);assert.equal(s.on,1,'and they are taken again as soon as they come out')
})
test('somebody locked on to is kept behind a wall and behind your back, and passes only when your own hand looks at another',()=>{
  const solid=p=>p[2]<-20&&p[2]>-22&&p[0]<6&&p[0]>-30,on={...fresh(),on:1};let s=go(on,-14,[A,B],{keeps:true,solid},120);assert.equal(s.on,1);assert.equal(go(on,170,[A],{keeps:true},120).on,1)
  assert.equal(go(on,14,[A,B],{keeps:true,hand:false},60).on,1,'somebody who flies through the picture takes nothing');assert.equal(go(on,14,[A,B],{keeps:true,hand:true}).on,2)
})
test('whoever is out, a friend, inside another body or in your own hands is never meant',()=>{
  const all=[{...A,friend:true},{...B,out:true}];assert.equal(go(fresh(),-14,all).on,-1);assert.equal(go(fresh(),-14,[A,B],{holds:1}).on,2,'you hold the first, so you mean the other');let s=go(fresh(),-14,[A,B]);s=go(s,-14,[B]);assert.equal(s.on,2,'gone: the next one in the picture, at once');s=go(s,-14,[]);assert.equal(s.on,-1)
})
test('the same looks give the same answers, the state is plain, and nonsense changes nothing',()=>{
  const run=()=>{let s=fresh();const out=[];for(let i=0;i<200;i++){s=go(s,20*sin(i*.13),[A,B]);out.push(s.on)}return out.join()};assert.equal(run(),run());const s=go(fresh(),-14,[A,B]);assert.deepEqual(JSON.parse(JSON.stringify(s)),s)
  for(const bad of [{eye:[NaN,0,0]},{d:[0,0,0]},{d:null},{x:[1,2]}])assert.equal(mean(s,{eye,d:look(0),x,all:[A,B],dt,...bad}),s);assert.equal(go(s,-14,[A,{i:3,x:[NaN,0,0]}]).on,1);assert.equal(go(fresh(),0,[{i:1,x:[...eye]}]).on,-1)
})
test('in a round world they are meant where the picture draws them',()=>{
  const k=1/12000,p=at(0,220,.2),down=k*((p[0]-eye[0])**2+(p[2]-eye[2])**2),a={i:1,x:p},b={i:2,x:[p[0],p[1]-down*.55,p[2]+2]};assert.ok(down>3);const d=(q=>q.map(v=>v/hypot(...q)))([p[0]-eye[0],p[1]-down-eye[1],p[2]-eye[2]])
  assert.equal(mean(fresh(),{eye,d,x,all:[a,b],dt,round:k}).on,1);assert.equal(mean(fresh(),{eye,d,x,all:[a,b],dt}).on,2)
})
test('what a press says of whom, for the second player as for the first',()=>{
  const aim=[0,0,-1],to={target:2},air={aim};assert.deepEqual(says({stroke:1,target:9,aim:[1,0,0]},to),{stroke:1,target:2});assert.deepEqual(says({grab:true,target:9},to),{grab:true},'an open hand may also take a piece of the city')
  assert.deepEqual(says({grab:true},air),{grab:true,aim});assert.deepEqual(says({throw:true},air),{throw:[0,0,-1],aim});assert.deepEqual(says({throw:true},to),{throw:true,target:2});assert.deepEqual(says({throw:[1,0,0]},air),{throw:[1,0,0],aim},'a stick that is pushed says it itself');assert.deepEqual(says({grab:true},null),{grab:true})
})

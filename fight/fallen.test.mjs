// What the picture shows of a saber that left the hand. It is where the law says it is, and nothing blinks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP} from './arena.mjs'
import {makePerson} from './person.mjs'
import {makeFallen,edge,lying,arms} from './fallen.mjs'
import {SLOTS,PALM} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
import {spin,BLADE} from './pose.mjs'
import {wear} from './arena.mjs'
const full=wear()
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((x,i)=>x-b[i]),near=(a,b,e,why='')=>assert.ok(Math.abs(a-b)<=e,`${why} ${a} is not ${b}`),HUE=[[1,.7,.3],[.4,.7,1]]
const size=(p,s)=>p.bones[s*BONE+3],at=(b,s)=>[b[s*BONE],b[s*BONE+1],b[s*BONE+2]]
function stage(o={}){
  const a=arena({seed:5,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,city:'sky',...o}),people=[0,1].map(i=>makePerson(i,full)),fallen=makeFallen(people),glows=[],bodies=[],T={t:0}
  const pen={glow:(a,b,w,k,r,g,bl)=>{for(const v of [...a,...b,w,r,g,bl])assert(Number.isFinite(v),'a light with no place');glows.push({a:[...a],b:[...b],w,k,light:r+g+bl})},lamp(){},ring(){}},flesh={put:p=>bodies.push({slight:p.slight,index:p.index,bones:p.bones.slice(),at:[...p.at]})}
  const show=(lag=1)=>{glows.length=bodies.length=0;const x=a.s.f.map(f=>f.x);T.t+=1/60;people.forEach((p,i)=>p.draw({flesh},a.s.f[i],x[i],{dt:1/60,time:T.t,foe:a.s.f[1-i]}));fallen.draw(a.s,{lag,flesh,pen,eye:[0,75,40],at:i=>x[i],tint:i=>HUE[i],dt:1/60,time:T.t});return {glows,bodies}}
  const step=(n,hands)=>{for(let k=0;k<n;k++){a.step(hands??[{move:[0,0,0]},{move:[0,0,0]}]);people.forEach((p,i)=>p.follow(a.s,i,null))}}
  return {a,s:a.s,D:a.arms(),people,fallen,show,step}
}
const put=(f,x)=>{f.x=[...x];f.v=[0,0,0];f.p=[0,0,0]}

test('while everybody holds their own, nothing is added to the picture',()=>{
  const g=stage();g.step(4);const {glows,bodies}=g.show();assert.equal(bodies.length,2);assert.equal(glows.length,0);for(const p of g.people){assert.equal(size(p,SLOTS.hilt),1);assert.equal(size(p,SLOTS.wristB),1);assert.equal(p.wields,g.people.indexOf(p))}
})
test('a saber out of the hand is drawn where the law has it, and the hand is empty',()=>{
  const g=stage();g.step(2);g.D.part(g.D.things[0],[0,1,0],20,'clash',1);g.step(8);const {bodies}=g.show(1),t=g.D.things[0];assert.equal(g.people[0].wields,-1);assert.equal(size(g.people[0],SLOTS.hilt),0);assert.equal(size(g.people[0],SLOTS.blade),0)
  const b=bodies.find(q=>q.slight);assert(b,'its grip is a body in the picture');assert.equal(b.index,0,'in its own colour');const x=at(b.bones,SLOTS.hilt).map((v,k)=>v+b.at[k]);near(len(sub(x,t.x)),0,1e-4,'the grip')
  const q=b.bones.slice(SLOTS.hilt*BONE+4,SLOTS.hilt*BONE+8),z=spin(q,[0,0,1]);near(len(sub(z,t.d.map(v=>v/len(t.d)))),0,1e-4,'it points where the blade points');let shown=0;for(let k=3;k<b.bones.length;k+=BONE)shown+=b.bones[k]>0;assert.equal(shown,1,'and nothing else of that body')
})
test('lit while it tumbles, a small steady light once it lies still, and never a jump of light between',()=>{
  const g=stage({city:undefined});put(g.s.f[0],[-14,40,0]);g.step(1);g.D.part(g.D.things[0],[0,1,0],14,'clash',1);/* light times the room it takes in the picture */let last=null,rest=0,most=0;for(let i=0;i<60*24;i++){put(g.s.f[0],[-14,95,0]);g.step(2);const {glows}=g.show(),all=glows.reduce((n,q)=>n+q.light*q.w*(q.w+len(sub(q.a,q.b))),0);if(last!==null)most=Math.max(most,Math.abs(all-last)/Math.max(last,1));last=all;if(g.D.things[0].rest)rest++;if(rest>90)break}
  assert(rest>60,'it came to rest');assert(most<.6,`one picture to the next: ${most}`);const {glows}=g.show();assert(glows.length>0&&glows.reduce((n,q)=>n+q.light,0)>1,'and it can still be found');const again=g.show().glows.reduce((n,q)=>n+q.light,0);near(again,glows.reduce((n,q)=>n+q.light,0),1e-6,'steady')
})
test('a hand that is gone is gone from the arm, and lies where it fell',()=>{
  for(const side of [0,1]){const g=stage();g.step(2);g.D.part(g.D.things[2+side],[0,1,0],5,'cut',1);g.step(6);const {bodies,glows}=g.show(),p=g.people[0],wrist=side?SLOTS.wristA:SLOTS.wristB;assert.equal(size(p,wrist),0);assert.equal(size(p,side?SLOTS.wristB:SLOTS.wristA),1);const b=bodies.find(q=>q.slight);assert(b);const x=at(b.bones,wrist).map((v,k)=>v+b.at[k]);near(len(sub(x,g.D.things[2+side].x)),0,1e-3);assert(glows.length>0,'the edge glows')}
})
test('somebody else’s saber is drawn in the hand that has it, in its own colour',()=>{
  const g=stage();g.step(2);const t=g.D.things[1];g.D.part(t,[0,1,0],2,'clash',0);g.D.part(g.D.things[0],[0,1,0],30,'clash',1);put(g.s.f[1],[60,90,0]);for(let i=0;i<500&&t.by<0;i++)g.step(1,[{move:[0,0,0],call:1},{move:[0,0,0]}]);assert.equal(t.by,0,'taken');g.step(1);const {bodies}=g.show();assert.equal(g.people[0].wields,1);const b=bodies.find(q=>q.slight&&q.index===1);assert(b,'the grip of the other one');const x=at(b.bones,SLOTS.hilt).map((v,k)=>v+b.at[k]);assert(len(sub(x,g.people[0].hand))<.4,'in the hand')
})
test('a pull is a line of light from whoever pulls, and two pulls are two lines',()=>{
  const g=stage();put(g.s.f[0],[-14,70,0]);put(g.s.f[1],[14,70,0]);g.D.part(g.D.things[0],[0,1,0],20,'clash',1);g.D.things[0].x=[0,70,0];g.D.things[0].v=[0,0,0];const n=[];for(const hands of [[{move:[0,0,0]},{move:[0,0,0]}],[{move:[0,0,0],call:0},{move:[0,0,0]}],[{move:[0,0,0],call:0},{move:[0,0,0],call:0}]]){g.step(1,hands);n.push(g.show().glows.length)}assert(n[1]>n[0]+20&&n[2]>n[1]+20,n+'')
})
test('how somebody stands who calls, who lost a hand, or who has it in the other one',()=>{
  const g=stage();g.step(1);assert.deepEqual(arms(g.s,g.s.f[0]),{});put(g.s.f[0],[-14,70,0]);g.D.part(g.D.things[0],[0,1,0],20,'clash',1);g.D.things[0].x=[0,70,0];g.step(1,[{move:[0,0,0],call:0},{move:[0,0,0]}]);const o=arms(g.s,g.s.f[0]);assert(o.reach?.b||o.reach?.a);g.D.part(g.D.things[2],[0,1,0],5,'cut',1);assert(arms(g.s,g.s.f[0]).hurt>0)
})
test('the mark for something out of the picture sits at the edge it left by',()=>{
  const o={w:960,h:540};assert.equal(edge({x:0,y:0,w:9},o),null);const r=edge({x:3,y:0,w:9},o);assert(r.x>700&&Math.abs(r.y-270)<2);near(r.turn,0,1e-9);const b=edge({x:.5,y:0,w:-4},o);assert(b&&b.x<480,'behind you, it is on the other side');for(const p of [{x:0,y:0,w:-1},{x:1e9,y:-1e9,w:2},{x:-2,y:5,w:.1}]){const e=edge(p,o);assert(e.x>=0&&e.x<=960&&e.y>=0&&e.y<=540)}
})
test('which way round a thing lies is a turn, whatever way it points',()=>{
  for(const d of [[0,1,0],[0,-1,0],[1,0,0],[.001,1,0],[0,0,1],[0,0,0]]){const q=lying(d);near(Math.hypot(...q),1,1e-6);const z=spin(q,[0,0,1]);if(len(d)>.5)near(len(sub(z,d.map(v=>v/len(d)))),0,1e-6)}void PALM;void BLADE;void STEP
})

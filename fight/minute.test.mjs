// The last whole minute of the real fight: what it weighs, what a step back costs, and how it runs under a finger. It runs in a laid-out game.
import test from 'node:test'
import assert from 'node:assert/strict'
import {real} from './one-world/world.rig.mjs'
import {fight,hands} from './past.rig.mjs'
import {makePast,RATE} from './past.mjs'
import {makeTimeRoom,runOf,HOLD} from './timeroom.mjs'
import {mark} from './timeroom.mjs'
const now=()=>performance.now(),mid=a=>[...a].sort((p,q)=>p-q)[a.length>>1],at=(a,k)=>[...a].sort((p,q)=>p-q)[Math.floor(a.length*k)],say=(...a)=>console.log(...a)
// How fast this computer is just now, against a quiet one: the same small piece of work took 1.4 ms there.
const slow=()=>{const a=[];for(let k=0;k<3;k++){const t=now();let n=1;for(let i=0;i<2e6;i++)n=Math.imul(n^i,16777619);a.push(now()-t+(n&0))}return Math.max(1,Math.min(...a)/1.4)}
test('a whole minute of the open world: any moment of it is there at once',()=>{
  const x=real({towns:1}),s=x.cities[0].s,step=u=>{x.P.step(0,u);s.dirty.clear()},past=makePast({step,now:()=>s.tick,roots:()=>x.roots}),looks=[],steps=[],marks=new Map()
  for(let t=0;t<66*RATE;t++){const u=hands(t),n=past.copies,a=now();past.note(u);const b=now();step(u);const c=now();past.spent(c-b);if(past.copies!==n||b-a>1)looks.push(b-a);steps.push(c-b);marks.set(s.tick,mark(s))}
  const k=slow(),back=[],end=s.tick;let wrong=0;assert.ok(end-past.oldest>=60*RATE);for(let i=0;i<60;i++){const goal=past.oldest+Math.floor((end-past.oldest)*((i*37%60)/60)),a=now();past.to(goal);back.push(now()-a);assert.equal(s.tick,goal);if(marks.get(goal)!==mark(s))wrong++}
  say(`${past.copies} copies, ${(past.weight/1e6).toFixed(1)} MB. A copy: ${mid(looks).toFixed(1)} ms in the middle, ${at(looks,.95).toFixed(1)} for 19 of 20, ${Math.max(...looks).toFixed(1)} at most. A step ${mid(steps).toFixed(2)}, ${Math.max(...steps).toFixed(1)} at most. To any moment: ${mid(back).toFixed(1)} in the middle, ${Math.max(...back).toFixed(1)} at most. This computer is ${k.toFixed(1)} times as slow as a quiet one.`)
  assert.equal(wrong,0);past.to(end);assert.equal(mark(s),marks.get(end));assert.ok(past.weight<6e7);assert.ok(Math.max(...back)<100*k,'any moment in a tenth of a second');assert.ok(at(looks,.95)<10*k,'a copy is no slow picture')
})
function open(){
  const F=fight({seed:7}),said=[],lands=[],g={others:[],now:0,wind:0},room=makeTimeRoom({law:()=>F.s,rules:u=>F.step(u),rest:()=>{F.s.dirty.clear();F.P.news(0)},roots:F.roots,counts:()=>true,inside:()=>true,between:()=>false,others:()=>g.others,busy:()=>false,
    clock:()=>g.now,wind:()=>g.wind,wins:()=>[0,0],cells:()=>null,facts:()=>0,say:t=>said.push(t),waits(){},still:q=>{g.still=q},land:q=>lands.push(q)})
  const go=n=>{for(let i=0;i<n;i++){g.wind+=1/120;g.now+=1000/120;room.step(hands(F.s.tick));F.s.dirty.clear();F.P.news(0)}}
  const pad=(x,...on)=>({connected:true,id:'pad',index:0,mapping:'standard',timestamp:0,axes:[0,0,x,0],buttons:Array.from({length:18},(_,i)=>({pressed:on.includes(i),touched:false,value:0}))})
  const press=(x,...on)=>{g.now+=1000/60;const o=room.pads([pad(x,...on)],()=>0,1/60)[0];let n=0;while(room.work(1e9))if(n++>50)assert.fail('it never lands');return o}
  const hold=()=>{press(0,8);g.now+=HOLD;press(0,8)}
  return {F,g,room,said,lands,go,press,hold}
}
test('held, the minute runs backwards under the finger, and let go it goes on from there',()=>{
  const p=open(),was=new Map();for(let t=0;t<2400;t++){if(t>600)was.set(t,mark(p.F.s));p.go(1)}p.hold();assert.equal(p.room.held,true);let last=p.F.s.tick;const way=[]
  for(let i=0;i<120;i++){p.press(0,8);const t=p.F.s.tick;assert.ok(t<=last&&last-t<=20,`${last-t} steps in one picture`);assert.equal(mark(p.F.s),was.get(t));way.push(last-t);last=t}
  assert.ok(way.slice(0,20).every(n=>n>=1&&n<=3),'at first as fast as it went');assert.ok(way.at(-1)>=4,'then faster');assert.equal(p.room.trips,0,'nothing is lost while it runs');const t=p.F.s.tick;p.press(0);assert.equal(p.room.still,false);assert.equal(p.F.s.tick,t);assert.equal(p.room.past.newest,t);assert.equal(p.room.before.from,t);p.go(300);assert.equal(p.room.drift,0)
})
test('the whole minute is under one finger, and at its end it waits',()=>{let s=0,n=0;while(s<60){s+=runOf(n/60)/60;n++}assert.ok(n/60<12,n/60+' s');const p=open();p.go(700);p.hold();for(let i=0;i<400;i++)p.press(0,8);assert.equal(p.F.s.tick,p.room.past.oldest);assert.deepEqual(p.said,['As far back as it goes'],'said once');p.press(0);p.go(100);assert.equal(p.room.drift,0)})
test('whoever takes the stick or an arrow steers from then on, and the cross makes it stay',()=>{
  const p=open();p.go(2400);p.hold();for(let i=0;i<30;i++)p.press(0,8);const a=p.F.s.tick;assert.ok(a<2400-40);p.press(1,8);p.press(1,8);const b=p.F.s.tick;assert.ok(b>a);for(let i=0;i<20;i++)p.press(0,8);assert.ok(Math.abs(p.F.s.tick-b)<40,'it stands where it was left');const c=p.F.s.tick;p.press(0,8);assert.equal(p.F.s.tick,c);p.press(0,8,14);assert.equal(p.F.s.tick,c-4);p.press(0,8)
  p.press(0);assert.equal(p.room.still,false);p.go(400);p.hold();p.press(0,8);p.press(0,8,0);p.press(0);const d=p.F.s.tick;for(let i=0;i<20;i++)p.press(0);assert.equal(p.room.still,true);assert.equal(p.F.s.tick,d)
})
test('with somebody else in it, holding it down does nothing until each of them said yes',()=>{
  const p=open();p.go(1000);p.g.others=[{seat:'pad 1',w:1}];p.room.agreed=()=>false;p.hold();for(let i=0;i<20;i++)p.press(0,8);assert.equal(p.room.still,false);assert.equal(p.F.s.tick,1000);p.press(0);p.room.agreed=()=>true;p.g.now+=9999;p.hold();for(let i=0;i<20;i++)p.press(0,8);assert.ok(p.F.s.tick<1000);p.press(0);assert.equal(p.room.drift,0)
})

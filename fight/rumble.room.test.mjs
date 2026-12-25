// What the fight says, felt in the hands: the controller's own reader, the real room around it (padroom.mjs) and the real fight, joined as the page joins them. The motors only write down what they are asked.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT,COUNT} from './padmap.mjs'
const fitted=['./padroom.mjs','./arena.mjs'].every(n=>existsSync(new URL(n,import.meta.url)))
const {makePadRoom}=fitted?await import('./padroom.mjs'):{},{makePad}=fitted?await import('./pad.mjs'):{},{arena}=fitted?await import('./arena.mjs'):{}
const still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null}
function sit({gap=900,calm=false}={}){
  let ms=0;Object.defineProperty(globalThis.performance,'now',{value:()=>ms,configurable:true})
  const a=arena({seed:3,minds:[false,false],whole:true,drops:true,might:true,grabs:true}),s=a.s,said=[],felt=[],pads=makePad(),[f,o]=s.f;[f,o].forEach((q,i)=>{q.x=[0,120,i*gap];q.charge=3e7;q.target=1-i})
  const own={law:()=>s,me:()=>0,arms:()=>a.arms(),rival:()=>o,near:()=>true,inside:()=>true,ready:()=>true,mine:()=>true,time:()=>s.time,price:()=>1.4e7,takes:()=>[],named:i=>'Player '+i,foe:()=>'Player 1',caption(){},trip:()=>false,talking:()=>false,friend:()=>false,options:()=>[],ears:{},touch:false,training:false,own:()=>null}
  const room=makePadRoom(new Proxy(own,{get:(t,k)=>k in t?t[k]:()=>null}),{pads,calm}),motor={type:'dual-rumble',playEffect(_,q){felt.push({at:ms,strong:q.strongMagnitude,weak:q.weakMagnitude,ms:q.duration});return Promise.resolve('complete')},reset:()=>Promise.resolve()}
  const pad=down=>({connected:true,index:0,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller',vibrationActuator:motor,axes:[0,0,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
  pads.read([pad([])],true,1/60);room.inHands('DualSense Wireless Controller')
  const run=(n,...down)=>{for(let i=0;i<n;i++){ms+=1000/60;const all=[pad(down)],g=pads.read(all,true,1/60);room.tick(g,all,1/60);for(let k=0;k<2;k++){const out=room.turn({...still,stroke:g.stroke??null,guard:!!g.guard,gather:!!g.gather});a.step([out,still]);said.push(...s.events.map(e=>e.type));room.hear(s.events)}}}
  return {a,s,f,o,run,said,felt,room,wipe(){felt.length=0;said.length=0},say:e=>room.hear([{at:[...f.x],...e}])}
}
const only={skip:!fitted&&'it needs the fight around it'},knocks=(q,ms)=>q.felt.filter(k=>k.ms===ms)
test('hold L2 until you are full: two knocks, once',only,()=>{
  const q=sit();q.run(10);q.wipe();for(let i=0;i<900&&!q.said.includes('brink');i++)q.run(1,AT.l2);assert.ok(q.said.includes('brink'),'full');q.run(12,AT.l2)
  const k=knocks(q,70);assert.equal(k.length,2);assert.ok(k.every(e=>e.weak===.7&&e.strong===.3));assert.ok(k[1].at-k[0].at>=70)
})
test('the ink hit is two beats for both, softer for the one who gives it, and between two one that names nobody is for both',only,()=>{
  const q=sit();q.run(10);q.wipe();q.say({type:'ink',by:1,to:0});q.run(30);let k=knocks(q,150);assert.equal(k.length,2);assert.equal(k[0].strong,1);assert.ok(k[1].at-k[0].at>150)
  q.wipe();q.say({type:'ink',by:0,to:1});q.run(30);k=knocks(q,150);assert.equal(k.length,2);assert.equal(k[0].strong,.8)
  q.wipe();q.say({type:'ink',by:1,to:-1});q.run(30);k=knocks(q,150);assert.equal(k.length,2);assert.equal(k[0].strong,1)
})
test('round the world: twice the first time, once after, and not for somebody else',only,()=>{
  const q=sit();q.run(10);q.wipe();q.say({type:'lap',by:0,n:1});q.run(30);assert.equal(knocks(q,110).length,2);q.wipe();q.say({type:'lap',by:0,n:2});q.run(30);assert.equal(knocks(q,110).length,1);q.wipe();q.say({type:'lap',by:1,n:1});q.run(30);assert.equal(knocks(q,110).length,0)
})
test('a blow brought at speed is felt by the one who brings it, and more by the one it lands on',only,()=>{
  const q=sit();q.run(10);const blow=(by,o={})=>{q.run(40);q.wipe();q.say({type:'hit',shape:'fist',energy:6e5,speed:500,rush:1,by,to:1-by,...o});return q.felt[0]}
  const mine=blow(0),his=blow(1),plain=blow(1,{rush:0});assert.ok(his.strong>mine.strong&&mine.strong>.5,JSON.stringify([mine,his]));assert.ok(his.strong>plain.strong,JSON.stringify([his,plain]))
})
test('calm hands and the off switch: nothing at all',only,()=>{
  const q=sit({calm:true});q.run(10);for(const e of [{type:'ink',by:1,to:0},{type:'lap',by:0,n:1},{type:'brink',by:0},{type:'hit',energy:1e6,speed:500,rush:1,by:1,to:0}])q.say(e);q.run(200,AT.l2);assert.equal(q.felt.length,0)
  const off=sit();off.run(10);off.room.buzz.set(false,null);off.wipe();off.say({type:'ink',by:1,to:0});off.run(60,AT.l2);assert.equal(off.felt.length,0)
})

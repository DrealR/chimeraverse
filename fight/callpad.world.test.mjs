// The real open world and the real fight under two controllers, taking turns the way the page lends them its hands. No picture is drawn.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {near} from './skyline.mjs'
import {makeFree} from './free.mjs'
const thing=()=>({style:{},dataset:{},textContent:'',hidden:false,classList:{add(){},toggle(){},remove(){},contains:()=>false},append(){},addEventListener(){},setAttribute(){},querySelectorAll:()=>[]})
const doc={...thing(),createElement:thing,body:thing()},view={glow(){}},DOWN=[[0,1,0],[0,0,.14]]
// say(i,t): what player i holds. Every step both hands are read, the first player's first, as on the page.
function play(){
  let me=0,time=0;const a=arena({seed:worlds[0].seed,minds:[false,false],whole:true,drops:true,covers:true,things:true,dives:true,city:near(worlds[0].key,worlds[0].seed).grid,climb:{home:0,worlds}}),s=a.s,heard=[]
  const free=makeFree({get:()=>null,doc,who:['One','Two'],me:()=>me,rival:()=>1-me,worlds,out:{tint:()=>[1,1,1]},say(){},named:()=>({jump:'cross',heavy:'triangle',strike:'square'})})
  const go=(secs,say=()=>({}))=>{const calls=[0,0];for(let k=0,n=Math.round(secs*60);k<n;k++){free.draw(view,s,i=>s.f[i].x,[0,0,0],1/60);for(const first of [true,false]){const u=[0,1].map(i=>{me=i;return free.ask({...still,move:[0,0,0],jobs:[],on:[],...say(i,k/60)},first,s)});me=0;a.step(u);heard.push(...s.events);for(const i of [0,1])calls[i]+=!!s.f[i].call/120}time+=1/60}return calls}
  go(.5);return {s,S:s.climb,go,heard,free}
}
const only=(i,x)=>j=>j===i?x:{},ask={act:'ask'}
for(const i of [0,1])test(`player ${i+1}: short is the call, kept is all powers and no call, and with all powers kept is the call`,()=>{
  const {s,S,go}=play(),f=s.f[i],had=S.atoms[i];assert.ok(had<12);assert.ok(go(.1,only(i,ask))[i]<.001,'not before it is let go')
  const up=go(2)[i];assert.ok(up>1.95,`a short press calls: ${up} s of 2`);assert.equal(s.f[1-i].call??null,null,'and nobody else');assert.equal(S.atoms[i],had);const end=go(3)[i];assert.ok(Math.abs(up+end-3.5)<.1,`${up+end} s in all`)
  assert.equal(go(1,only(i,ask))[i]+go(.5)[i],0,'kept down: no call');assert.equal(S.atoms[i],12);assert.ok(S.wings[i])
  const kept=go(1.5,only(i,ask))[i];assert.ok(kept>1.45,`${kept}`);assert.ok(s.f[i].call.joules>0);go(.1);assert.equal(f.call,null);assert.equal(go(1)[i],0);assert.equal(S.atoms[i],12)
})
test('both at once: one calls while the other takes all powers, and neither wipes what the other one holds',()=>{
  const {S,go,s}=play();go(.1,only(0,ask));const calls=go(1,only(1,ask));assert.ok(calls[0]>.95&&calls[1]===0,String(calls));assert.deepEqual(S.atoms,[12,12],'the switch is one for everybody, as it was')
  go(.05);const two=go(1.2,j=>j?ask:{});assert.ok(two[0]>1.15&&two[1]>1.15,String(two));assert.ok(s.f[0].call.joules>1e5)
})
test('your own blow, or a hit, ends a short call and it does not come back',()=>{
  for(const end of [f=>only(0,{stroke:DOWN}),f=>{f.down=.5;return ()=>({})}]){const {s,go}=play(),f=s.f[0];go(.1,only(0,ask));assert.ok(go(1)[0]>.95);go(.05,end(f));go(.05);assert.equal(f.call,null);assert.equal(go(1.5)[0],0)}
})
test('right: short asks a friend to become one, kept is the fight',()=>{
  const {s,S,go,heard}=play();s.f[1].side=s.f[0].side;heard.length=0;go(.1,only(0,{act:'join'}));go(.2);assert.ok(heard.some(e=>e.type==='wish'&&e.by===0&&e.act==='join'));assert.equal(S.mood,'calm')
  const b=play();b.heard.length=0;b.go(.7,only(1,{act:'join'}));assert.equal(b.S.mood,'fight','the second controller too');assert.ok(!b.heard.some(e=>['wish','alone'].includes(e.type)))
})

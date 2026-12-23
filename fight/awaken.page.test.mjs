// The awakening beside a fight somebody else already runs: the live page's own arena, with a person in it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {mind,draw} from './minds.mjs'
import {room} from './room.mjs'
import * as A from './awaken.mjs'
import {write} from './awaken.law.mjs'
import {world} from './awaken.world.mjs'
const {whens,dids,PASS}=A,W=k=>whens.indexOf(k),D=k=>dids.indexOf(k)
const nothing=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const minds=seed=>[mind('hero',{side:0,seed}),mind('ra',{side:1,seed})]
const told=l=>l.path.map(m=>[whens[m[0]],m[1]===PASS?'pass':dids[m[1]]])
// Somebody who has answered every blow with a guard, often enough for the world to have learned it, and a lot else by chance.
const guards=(name,n=90)=>({name,friends:[],path:Array.from({length:n*2},(_,k)=>k%2?[W('blow'),D('guard'),1,-1]:[W('light'),k%4?D('step'):PASS,1,-1])})
const cut=draw('right',120),close=(o={})=>{const a=arena({seed:1,minds:[false,false],whole:true}),w=world({arena:a,...o});a.s.f[0].x=[-17,140,0];a.s.f[1].x=[17,140,0];return w}

test('standing beside a fight changes nothing in it while everybody is asleep',()=>{
  for(const seed of [3,8]){const a=arena({seed,minds:minds(seed),whole:true}),b=arena({seed,minds:minds(seed),whole:true}),w=world({arena:b});assert.equal(w.a,b)
    for(let i=0;i<120*8;i++){a.step();w.step()}assert.equal(b.print(),a.print());assert.ok(w.lives.every(l=>l.path.length>5),'control: both were read, '+w.lives.map(l=>l.path.length))}
})
test('a person’s hands are read as they are, and nobody at the keys writes nothing',()=>{
  const w=close();for(let i=0;i<200;i++)w.step([i>=10&&i<70?{...nothing(),guard:true}:nothing(),{...nothing(),stroke:i===4?cut:null}])
  assert.ok(told(w.lives[0]).some(m=>m[0]==='blow'&&m[1]==='guard'),JSON.stringify(told(w.lives[0])))
  const idle=close();for(let i=0;i<200;i++)idle.step([nothing(),{...nothing(),stroke:i===4?cut:null}]);assert.deepEqual(idle.lives[0].path,[])
})
test('when hands change, the life changes with them: what the machine did is never told as yours',()=>{
  const seed=3,a=arena({seed,minds:minds(seed),whole:true}),w=world({arena:a});for(let i=0;i<120*6;i++)w.step();const machine=w.lives[0],n=machine.path.length;assert.ok(n>3)
  const mine={name:'Aster',friends:[],path:[]},was=w.live(0,mine);assert.equal(was,machine);assert.equal(w.lives[0].path.length,0);assert.equal(w.awake[0].awake,false)
  for(let i=0;i<120*6;i++)w.step([nothing(),null]);assert.equal(w.lives[0].path.length,0);assert.equal(machine.path.length,n)
  w.live(0,guards('Aster'));assert.equal(w.awake[0].awake,true,'a life that had woken is awake at once');assert.throws(()=>w.live(0,guards('Mei')),/somebody else/)
})
test('a rule bends the page’s fight for the one it belongs to, and the one who is hushed waits',()=>{
  const go=(who,hush)=>{const w=close({hush});w.live(who,guards(w.s.f[who].name));assert.ok(w.awake[who].awake);assert.equal(w.awake[who].rules[0].did,'guard');let bent=0
    for(let i=0;i<120;i++){const me={...nothing(),gather:i<2,guard:i>=8&&i<60},foe={...nothing(),stroke:i===4?cut:null};w.step(who?[foe,me]:[me,foe]);bent+=w.bends.filter(b=>b.me===who).length}return bent}
  assert.ok(go(0)>0,'control: awake, the world does its part');assert.ok(go(1)>0,'control: for either of them');assert.equal(go(1,i=>i===1),0);assert.ok(go(0,i=>i===1)>0)
})
test('friends’ own hands are heard, and no second hand moves the light or the plates',()=>{
  const crew=()=>[{name:'Chai',side:'us',x:[0,70,0],mind:false},{name:'Mei',side:'us',x:[10,70,0],mind:false},{name:'Foe',side:'them',x:[150,70,0],mind:false}]
  const run=wrap=>{const a=arena({seed:2,fighters:crew(),whole:true}),w=wrap?world({arena:a}):null;a.s.f[0].charge=2e7;a.s.f[1].charge=2e6;const did=[]
    for(let i=0;i<240;i++){const u=[{...nothing(),act:i>5&&i<90?'give':null,mate:1,move:i<4?[0,1,0]:[0,0,0]},nothing(),nothing()];w?w.step(u):a.step(u);if(w)did.push(...w.acts)}return {print:a.print(),light:a.s.f.map(f=>f.charge),did}}
  const plain=run(false),read=run(true);assert.ok(plain.light[1]>2.5e6,'control: light does cross, '+plain.light[1]);assert.equal(read.print,plain.print);assert.deepEqual(read.light,plain.light);assert.deepEqual(read.did,[{by:0,did:'give'}])
})

// The one law the awakening asks for. Past light opens inside a law its writer bends, and nowhere else.
test('past light: only inside the moment of a law you wrote yourself, with your last door open',()=>{
  const l={...guards('Aster',50),friends:['Mei'],gave:0};assert.ok(A.door(l).open);const law=write(l,{when:'blow',did:'guard',tag:null,is:false})
  const go=(life,laws,rich=false)=>{const w=close({laws});if(life)w.live(0,life);const open=[];for(let i=0;i<240;i++){if(rich){w.s.f[0].charge=6e7}w.step([{...nothing(),guard:i>=8&&i<60},{...nothing(),stroke:i===30?cut:null}]);const p=w.past(0);if(p)open.push([i,p])}return open}
  const yes=go(l,[law]);assert.ok(yes.length>10&&yes.length<240,'a moment, not a switch: '+yes.length);assert.ok(yes[0][0]>=30);assert.deepEqual(yes[0][1].law,law);assert.ok(yes[0][1].until>yes[0][1].since)
  assert.deepEqual(go(l,[]),[],'a habit is not a law');assert.deepEqual(go(guards('Aster',50),[law]),[],'the door is shut');assert.deepEqual(go(null,[law],true),[],'all the light there is does not buy it')
  assert.deepEqual(go(l,[{...law,by:'Oro'}]),[],'somebody else’s law bends for them, not for you')
})
test('against a person who is still asleep the rival keeps its own awakening to itself',()=>{
  const seed=3,a=arena({seed,minds:[false,room('ra',{side:1,seed})],whole:true}),w=world({arena:a,hush:i=>i===1&&!w.awake[0].awake});w.live(1,guards('Oro'));let n=0
  for(let i=0;i<120*20;i++){w.step([{...nothing(),stroke:i%60===0?cut:null,move:[1,0,0],boost:true},null]);n+=w.bends.length}assert.equal(n,0);assert.ok(w.events&&w.awake[1].awake)
})

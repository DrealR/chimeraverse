// The lives on the live page: whose hands these are, what this device keeps, and when the world speaks.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {mind} from './minds.mjs'
import {whens,dids,tags,PASS,FACTS} from './awaken.mjs'
import {paths} from './paths.mjs'
const W=k=>whens.indexOf(k),D=k=>dids.indexOf(k),nothing=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const guards=(name,n=90)=>({name,friends:[],path:Array.from({length:n*2},(_,k)=>k%2?[W('blow'),D('guard'),1,-1]:[W('light'),k%4?D('step'):PASS,1,-1])})
const cities=(n=2)=>Array.from({length:n},(_,k)=>arena({seed:k+1,minds:[mind('hero',{side:0,seed:k+1}),mind('ra',{side:1,seed:k+1})],whole:true}))
const shelf=(text=null)=>({text,get(){return this.text},set(t){this.text=t},drop(){this.text=null}})
const kept=(...lives)=>shelf(JSON.stringify({v:1,lives,laws:[]}))
const go=(P,k,s,u=()=>[nothing(),null])=>{for(let i=0;i<120*s;i++)P.step(k,u(i))}

test('your path is yours: it goes where you go, and what the machine did in your seat stays the machine’s',()=>{
  const c=cities(),P=paths({cities:c});go(P,0,9,()=>[null,null]);const machine=P.worlds[0].lives[0];assert.ok(machine.path.length>2)
  P.sit(0,0);assert.equal(P.life().path.length,0);c[0].s.minds[0]=false
  for(let i=0;i<120*6;i++)P.step(0,[{...nothing(),guard:i%60<20},null]);const n=P.life().path.length;assert.ok(n>0,'control: something was written')
  P.sit(1,0);assert.equal(P.life().path.length,n,'the path came along');assert.equal(P.worlds[0].lives[0].path.length,machine.path.length,'the machine has its own back')
  P.rise();assert.equal(P.worlds[1].lives[0].path.length,0);assert.equal(P.life(),null);P.sit(0,0);assert.equal(P.life().path.length,n)
})
test('this device keeps it, and a broken or strange shelf is an empty one',()=>{
  const at=shelf(),c=cities(1),P=paths({cities:c,store:at});P.sit(0,0);c[0].s.minds[0]=false;for(let i=0;i<120*6;i++)P.step(0,[{...nothing(),guard:i%60<20},null]);const n=P.life().path.length;P.keep()
  const again=paths({cities:cities(1),store:at});again.sit(0,0);assert.equal(again.life().path.length,n);assert.ok(n>0)
  for(const bad of ['','{','null','[]','{"v":1}','{"v":1,"lives":[{"name":"Aster"}],"laws":[{"by":"Aster"}]}',JSON.stringify({v:1,lives:[guards('Aster'),{name:'Aster',friends:[],path:[[99,0,0,-1]]}],laws:[]})]){
    const Q=paths({cities:cities(1),store:shelf(bad)});Q.sit(0,0);assert.ok([0,180].includes(Q.life().path.length),bad)}
  const shut={get(){throw new Error('blocked')},set(){throw new Error('blocked')},drop(){throw new Error('blocked')}},Q=paths({cities:cities(1),store:shut});Q.sit(0,0);Q.keep();Q.forget();assert.equal(Q.life().path.length,0)
})
test('the rival keeps quiet about its own until you have yours, and is only quiet about you',()=>{
  const c=cities(1),P=paths({cities:c});P.worlds[0].live(1,guards('Oro'));assert.equal(P.quiet(0,1),false,'nobody is playing');P.sit(0,0);assert.equal(P.quiet(0,1),true);assert.equal(P.quiet(0,0),false)
  const Q=paths({cities:cities(1),store:kept(guards('Aster'))});Q.sit(0,0);assert.equal(Q.quiet(0,1),false)
})
test('news is told once: your awakening first, and then the one that was waiting for it',()=>{
  const one=guards('Aster',50);one.path=one.path.slice(0,14);const c=cities(1),P=paths({cities:c,store:kept(one)});P.worlds[0].live(1,guards('Oro'));P.sit(0,0);assert.deepEqual(P.news(0),[],'asleep: nothing to tell')
  P.life().path.push(...guards('Aster',50).path);c[0].s.minds=[false,false];go(P,0,21,()=>[nothing(),nothing()])
  const n=P.news(0);assert.deepEqual(n.map(q=>[q.name,q.yours]),[['Aster',true],['Oro',false]]);assert.match(n[0].says,/^When a blow comes at you/);assert.deepEqual(P.news(0),[])
})
test('a life that woke on another day is not news today',()=>{
  const P=paths({cities:cities(1),store:kept(guards('Aster'))});P.sit(0,0);assert.deepEqual(P.news(0),[])
})
test('one law, once the last door is open. It holds in every world, for both of them, and you can take it back',()=>{
  const P=paths({cities:cities(),store:kept(guards('Aster',50))});P.sit(0,0);assert.match(P.write().why,/last door is still shut/);assert.equal(P.worlds[0].laws.length,0)
  const at=kept(guards('Aster')),Q=paths({cities:cities(),store:at});Q.sit(0,0);const r=Q.write();assert.equal(r.why,undefined);assert.match(r.says,/^Aster’s law\. When/)
  assert.deepEqual(Q.worlds.map(w=>w.laws.length),[1,1]);Q.write();assert.deepEqual(Q.worlds.map(w=>w.laws.length),[1,1],'the newer one stands in for the older one')
  const later=paths({cities:cities(),store:at});assert.deepEqual(later.worlds.map(w=>w.laws.length),[1,1],'it is still there tomorrow');later.sit(0,0);assert.equal(later.back(),true);assert.deepEqual(later.worlds.map(w=>w.laws.length),[0,0]);assert.equal(later.back(),false)
})
test('forget means forget: the path, the law and the shelf',()=>{
  const at=kept(guards('Aster')),P=paths({cities:cities(),store:at});P.sit(0,0);P.write();P.forget();assert.equal(at.text,null);assert.equal(P.life().path.length,0);assert.deepEqual(P.worlds.map(w=>w.laws.length),[0,0]);assert.equal(P.worlds[0].awake[0].awake,false)
  P.keep();assert.equal(JSON.parse(at.text??'{"lives":[]}').lives.length,0,'and nothing empty is written down')
})
test('what it tells you is what is there',()=>{
  const P=paths({cities:cities(1)});assert.match(P.tell(),/Nobody is flying/);P.sit(0,0);assert.match(P.tell(),/^Nothing yet/)
  const Q=paths({cities:cities(1),store:kept(guards('Aster'))});Q.sit(0,0);const t=Q.tell();assert.match(t,/180 moments/);assert.match(t,/When a blow comes at you/);assert.match(t,/last door is open/);assert.match(t,/this device/)
})
test('when the fight goes to another world both paths go with it, and nobody is in two places',()=>{
  const c=cities(3),P=paths({cities:c});P.sit(0,0);c[0].s.minds[0]=false;for(let i=0;i<120*8;i++)P.step(0,[{...nothing(),guard:i%60<20},null])
  const mine=P.life().path.length,theirs=P.worlds[0].lives[1].path.length;assert.ok(mine>0&&theirs>0,`control: ${mine} ${theirs}`)
  P.move(0,2);assert.equal(P.life().path.length,mine);assert.equal(P.worlds[2].lives[0].path.length,mine);assert.equal(P.worlds[2].lives[1].path.length,theirs);assert.ok(P.worlds[0].lives.every(l=>l.path.length===0))
  P.rise();assert.equal(P.worlds[2].lives[0].path.length,0,'the machine that flew for you had nothing yet');P.move(2,1);assert.equal(P.life(),null);assert.equal(P.worlds[1].lives[1].path.length,theirs);P.sit(1,0);assert.equal(P.life().path.length,mine)
})
test('a rival that is awake is news once, not once in every world',()=>{
  const c=cities(3),P=paths({cities:c}),told=[];P.worlds[0].live(1,guards('Oro'));P.sit(0,0);P.life().path.push(...guards('Aster').path);P.worlds[0].live(0,P.life())
  told.push(...P.news(0).map(n=>n.name));P.move(0,1);told.push(...P.news(1).map(n=>n.name));P.move(1,2);told.push(...P.news(2).map(n=>n.name));assert.equal(told.filter(n=>n==='Oro').length,1,told.join());assert.ok(P.worlds[2].awake[1].awake)
})

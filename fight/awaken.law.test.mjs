// The last step: they write one law, others play it, and it stays.
import test from 'node:test'
import assert from 'node:assert/strict'
import {draw} from './minds.mjs'
import * as A from './awaken.mjs'
import {draft,write,card,empty,add,play,take,standing,onTrial,tell} from './awaken.law.mjs'
import {world} from './awaken.world.mjs'

const w=A.whens.indexOf.bind(A.whens),d=A.dids.indexOf.bind(A.dids)
const path=(when,did,n=200)=>Array.from({length:n},()=>[w(when),d(did),0,0])
const one=(name,when='friend',did='stand',gave=0)=>A.life({name,friends:['Pal'],path:path(when,did),...(gave===null?{}:{gave})})
const nothing=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})

test('only somebody whose last door is open writes a law, and it starts from the rule they live by',()=>{
  const l=one('Mei'),q=draft(l);assert.deepEqual(q,{when:'friend',did:'stand',tag:null,is:false})
  const c=write(l,q);assert.equal(c.by,'Mei');assert.equal(c.mark,A.mark(l));assert.equal(tell(c),'Mei’s law. When a blow comes at a friend, the push comes to you instead.')
  assert.throws(()=>write(one('Mei','friend','stand',null),q),/door/);assert.throws(()=>write(A.life({name:'Mei',friends:['Pal'],path:[],gave:0}),{when:'open',did:'spare',tag:null,is:false}),/asleep/)
})
test('they may write another law than their own rule, out of the same words',()=>{
  const c=write(one('Mei'),{when:'open',did:'spare',tag:'few',is:true});assert.match(tell(c),/a foe lies open and there are more of them, no push passes/)
})
test('a law cannot pay, price or reward: only the words of the world fit in it',()=>{
  const l=one('Mei'),q=draft(l);for(const bad of [{...q,price:3},{...q,share:1},{...q,when:'you are hurt'},{...q,when:'out'},{...q,did:'heal'},{...q,did:'PASS'},{...q,tag:'rich'},{...q,is:1},{...q,tag:null,is:true},null,[],'law',{...q,__proto__:{gold:1},did:undefined}])assert.throws(()=>write(l,bad),undefined,JSON.stringify(bad))
  assert.throws(()=>card({...write(l,q),mark:'x'}));assert.throws(()=>card({...write(l,q),by:'<b>'}))
})
test('a friend’s fall never feeds a blow, in a law or in a rule',()=>{
  const l=one('Mei');for(const when of ['low','down'])for(const did of A.dids){const kind=A.KIND.includes(did),q={when,did,tag:null,is:false}
    if(kind)assert.ok(write(l,q));else assert.throws(()=>write(l,q),/never feeds/)
    const rules=A.awaken(A.life({name:'Oro',friends:['Pal'],path:path(when,did)})).rules;assert.equal(rules.length>0,kind,when+' '+did)}
})
test('others play it and it stays. The writer has no vote, and nobody answers for a law they never felt',()=>{
  let b=add(empty(),write(one('Mei'),draft(one('Mei'))));const was=JSON.stringify(b)
  assert.throws(()=>play(b,0,{name:'Mei',felt:9,keep:true}),/their own/);assert.throws(()=>play(b,0,{name:'Oro',felt:0,keep:true}),/felt/)
  let c=play(b,0,{name:'Oro',felt:2,keep:true});assert.equal(JSON.stringify(b),was)
  c=play(play(play(c,0,{name:'Oro',felt:1,keep:true}),0,{name:'Oro',felt:1,keep:true}),0,{name:'Ra',felt:1,keep:true});assert.equal(standing(c).length,0,'one voice counts once')
  c=play(c,0,{name:'Chai',felt:1,keep:false});c=play(c,0,{name:'Aster',felt:1,keep:true});assert.equal(standing(c).length,1);assert.equal(onTrial(c).length,0)
  for(const name of ['P','Q','R','S','T'])c=play(c,0,{name,felt:1,keep:false});assert.equal(standing(c).length,1,'once it stays, it stays')
})
test('somebody can change their mind while a law is on trial',()=>{
  let b=add(empty(),write(one('Mei'),draft(one('Mei'))));for(const name of ['Oro','Ra'])b=play(b,0,{name,felt:1,keep:true});b=play(b,0,{name:'Ra',felt:1,keep:false});b=play(b,0,{name:'Chai',felt:1,keep:true});assert.equal(standing(b).length,0)
  b=play(b,0,{name:'Ra',felt:1,keep:true});assert.equal(standing(b).length,1)
})
test('one law on trial for each writer, no law twice, and a law on trial can be taken back',()=>{
  const l=one('Mei'),b=add(empty(),write(l,draft(l)));assert.throws(()=>add(b,write(l,{when:'open',did:'spare',tag:null,is:false})),/on trial/)
  assert.throws(()=>add(b,write(one('Oro'),draft(l))),/already/)
  assert.throws(()=>take(b,0,'Oro'),/their own/);const c=take(b,0,'Mei');assert.equal(onTrial(c).length,0);assert.equal(add(c,write(l,draft(l))).laws.length,2,'the page stays in the book')
  let s=b;for(const name of ['Oro','Ra','Chai'])s=play(s,0,{name,felt:1,keep:true});assert.throws(()=>take(s,0,'Mei'),/stays/)
})
const duel=(laws,more={})=>world({seed:1,laws,audit:true,fighters:[{name:'Me',side:'A',mind:false,x:[0,70,14]},{name:'Mei',side:'A',mind:false,x:[0,70,0]},{name:'Foe',side:'B',mind:s=>s.tick===4?{...nothing(),stroke:draw('right',110),target:1}:nothing(),x:[22,70,0]}],...more})
test('a law bends the world for everybody the same, awake or not, and the books balance',()=>{
  const law=write(one('Aster'),draft(one('Aster'))),a=duel([law]),b=duel([]);let felt=0;for(let i=0;i<60;i++){a.step();b.step()}
  assert.ok(a.awake.every(q=>!q.awake));assert.ok(a.felt[0][0]>0);assert.ok(Math.hypot(...a.s.f[1].p)<Math.hypot(...b.s.f[1].p));assert.ok(a.ledger.off<1,a.ledger.off+'')
  assert.throws(()=>duel([{...law,when:'gold'}]));assert.throws(()=>duel(Array(25).fill(law)))
})
test('many laws in one world: a push is only ever there once, whoever wants it',()=>{
  const all=['stand','leave','guard','spare'].flatMap((did,i)=>[['friend',did],['blow',did]].map(([when,did],j)=>({...write(one('W'+i+j,'friend','stand'),{when,did,tag:null,is:false})})))
  const a=duel(all),b=duel([]);let most=0,plain=0,back=null;for(let i=0;i<60;i++){a.step();b.step();if(back===null&&b.s.events.some(e=>e.type==='hit'))back=a.s.f[1].p.reduce((n,v,k)=>n+v*b.s.f[1].p[k],0);most=Math.max(most,...a.s.f.map(f=>Math.hypot(...f.p)));plain=Math.max(plain,...b.s.f.map(f=>Math.hypot(...f.p)))}
  assert.ok(back!==null&&back>=0,'four laws together threw the blow the other way');assert.ok(most<=plain*1.05,most+' against '+plain);assert.ok(a.ledger.off<1)
  const c=duel(all);for(let i=0;i<60;i++)c.step();assert.deepEqual(c.s.f.map(f=>f.p),a.s.f.map(f=>f.p),'the same laws, the same world')
})

// The path and the rule it comes down to. No arena here: awaken.world.test.mjs walks real fights.
import test from 'node:test'
import assert from 'node:assert/strict'
import {dice} from './build.mjs'
import * as A from './awaken.mjs'

// A plain crowd to compare with: everybody answers everything in every way, equally often.
const flat={rate:A.whens.map(()=>10),did:A.whens.map(()=>A.dids.map(()=>10)),tag:A.whens.map(()=>A.tags.map(()=>50))}
const W=k=>A.whens.indexOf(k),D=k=>A.dids.indexOf(k)
// A made-up life: `habits` says what this one does when something opens, and how often. The rest is chance.
function made(name,habits,{n=300,seed=1,friends=['Mei','Ra'],tags=null}={}){
  const r=dice(seed),path=[]
  for(let i=0;i<n;i++){
    const w=Math.floor(r()*A.whens.length),h=habits.find(h=>W(h.when)===w&&(h.from??0)<=i&&(h.to??1e9)>i),t=Math.floor(r()*(1<<A.tags.length))
    const fits=h&&(h.tag===undefined||(t>>A.tags.indexOf(h.tag)&1)===1),did=fits&&r()<h.p?D(h.did):Math.floor(r()*A.dids.length)
    path.push([w,did,tags??t,h?.beside!==undefined&&r()<.95?friends.indexOf(h.beside):Math.floor(r()*(friends.length+1))-1])
  }
  return A.life({name,friends,path})
}

test('bits come from plain sums: log2 is right to a millionth',()=>{
  for(const x of [1e-6,.01,.3,.5,1,1.5,2,3,1000,1e9])assert.ok(Math.abs(A.log2(x)-Math.log2(x))<1e-6,x+'')
  assert.equal(A.log2(8),3);assert.throws(()=>A.log2(0));assert.throws(()=>A.log2(NaN))
})
test('a habit nobody else has comes out as the rule',()=>{
  const w=A.awaken(made('One',[{when:'friend',did:'stand',p:.8}]),{common:flat})
  assert.equal(w.awake,true);assert.equal(w.rules[0].when,'friend');assert.equal(w.rules[0].did,'stand');assert.ok(w.rules[0].bits>A.WAKE)
})
test('a life that answers like everybody does not wake up',()=>{
  let woke=0;for(let s=0;s<200;s++)if(A.awaken(made('Any',[],{seed:s,n:600}),{common:flat}).awake)woke++
  assert.ok(woke<=2,woke+' of 200 woke by chance')
})
test('the rule is found because it makes this life shorter to tell, and it makes other lives longer',()=>{
  const one=made('One',[{when:'friend',did:'stand',p:.8}]),two=made('Two',[{when:'open',did:'spare',p:.8}],{seed:2}),a=A.awaken(one,{common:flat}),b=A.awaken(two,{common:flat})
  assert.ok(A.saves(a.rules[0],one,{common:flat})>40);assert.ok(A.saves(b.rules[0],two,{common:flat})>40)
  assert.ok(A.saves(a.rules[0],two,{common:flat})<0);assert.ok(A.saves(b.rules[0],one,{common:flat})<0)
})
test('a rule can be about one kind of moment only',()=>{
  const w=A.awaken(made('One',[{when:'blow',did:'guard',p:.95,tag:'alone'}],{n:900}),{common:flat})
  assert.equal(w.rules[0].when,'blow');assert.equal(w.rules[0].tag,'alone');assert.equal(w.rules[0].is,true)
})
test('a habit kept for one friend wakes, though they let it go for everybody else',()=>{
  const r=dice(41),friends=['Mei','Chai','Ra','Oro'],S=A.whens.indexOf('friend'),path=[];for(let i=0;i<120;i++){const who=Math.floor(r()*4);path.push([S,who===2?(r()<.9?A.dids.indexOf('stand'):A.PASS):A.PASS,0,who])}
  const l=A.life({name:'One',friends,path}),w=A.awaken(l,{common:flat});assert.equal(w.rules[0]?.beside,'Ra');assert.equal(w.rules[0].did,'stand');assert.ok(w.rules[0].n<60,'it speaks for Ra alone')
  assert.equal(A.say(w.rules[0]),'When a blow comes at Ra, the push comes to you instead.');assert.equal(A.say({when:'open',did:'spare',tag:null,is:false,beside:'Ra'}),'When a foe lies open and Ra is near, no push passes between you and your foe.')
  assert.equal(A.saves(w.rules[0],{...l,friends:['Mei','Chai','Pip','Oro']},{common:flat}),0,'nobody else has that friend')
})
test('whom they stood beside is part of the rule when it is one person',()=>{
  const near=A.awaken(made('One',[{when:'friend',did:'stand',p:.9,beside:'Mei'}]),{common:flat}),all=A.awaken(made('One',[{when:'friend',did:'stand',p:.9}]),{common:flat})
  assert.equal(near.rules[0].beside,'Mei');assert.equal(all.rules[0].beside,null)
})
test('how often follows the life: a habit that grew rarer still tells its own path',()=>{
  const l=made('One',[{when:'friend',did:'stand',p:.95,to:300},{when:'friend',did:'stand',p:.3,from:300}],{n:1500}),q=A.awaken(l,{common:flat}).rules[0],n=l.path.filter(m=>m[0]===W('friend')),k=n.filter(m=>m[1]===D('stand'))
  assert.equal(q.did,'stand');assert.ok(Math.abs(q.p/1024-k.length/n.length)<.03,q.p/1024+' said, '+k.length/n.length+' lived');assert.ok(A.saves(q,l,{common:flat})>0)
})
test('it keeps growing: a later habit adds a rule and never changes the ones before it',()=>{
  const l=made('One',[{when:'friend',did:'stand',p:.9},{when:'open',did:'spare',p:.9,from:500},{when:'quiet',did:'give',p:.9,from:1000}],{n:2400}),full=A.awaken(l,{common:flat})
  assert.ok(full.rules.length>=3);let was=0,high=0
  for(let n=0;n<=2400;n+=100){const w=A.awaken(A.life({...l,path:l.path.slice(0,n)}),{common:flat});assert.ok(w.rules.length>=was);assert.ok(w.height>=high,'height fell at '+n)
    w.rules.forEach((q,i)=>{for(const k of ['when','did','tag','is','beside','at'])assert.equal(q[k],full.rules[i][k])});was=w.rules.length;high=w.height}
})
test('one habit alone goes half the way, and nobody goes past the top',()=>{
  const drill=A.awaken(made('Drill',[{when:'friend',did:'stand',p:1}],{n:20000,friends:[]}),{common:flat})
  assert.ok(drill.height<=.5&&drill.height>.45,drill.height+'')
  const many=A.awaken(made('Many',A.whens.slice(0,8).map((when,i)=>({when,did:A.dids[i],p:.95})),{n:20000}),{common:flat})
  assert.ok(many.height>.9&&many.height<=1,many.height+'')
})
test('what they gave up is seen: a move they used and then never again',()=>{
  const r=dice(4),path=[];for(let i=0;i<600;i++){const w=Math.floor(r()*A.whens.length);let d=r()<.35?D('beam'):Math.floor(r()*A.dids.length);if(i>250)while(d===D('beam'))d=Math.floor(r()*A.dids.length);path.push([w,d,0,-1])}
  const w=A.awaken(A.life({name:'Vow',friends:[],path}),{common:flat});assert.equal(w.vow?.did,'beam')
  assert.equal(A.awaken(made('One',[{when:'friend',did:'stand',p:.9}],{n:600}),{common:flat}).vow,null)
})
test('pain is not a word it knows',()=>{
  const all=JSON.stringify([A.whens,A.dids,A.tags,Object.values(A.says.when),Object.values(A.says.did)]).toLowerCase()
  for(const bad of ['hurt','pain','die','death','dead','blood','wound','struck me','i fall'])assert.ok(!all.includes(bad),bad)
})
test('a rule says itself in plain words',()=>{
  const w=A.awaken(made('One',[{when:'friend',did:'stand',p:.9,beside:'Mei'}]),{common:flat}),t=A.words(w)
  assert.match(t,/When a blow comes at Mei/);assert.ok(t.length<240);assert.match(A.words(A.awaken(made('Any',[],{n:40}),{common:flat})),/asleep/i)
})
test('a life that is not a life is refused',()=>{
  const ok={name:'One',friends:['Mei'],path:[[0,0,0,0]]}
  for(const bad of [null,{},{...ok,name:'__proto__'},{...ok,name:'<b>'},{...ok,friends:['Mei','Mei']},{...ok,friends:['One']},{...ok,path:[[0,0,0,1]]},{...ok,path:[[99,0,0,0]]},{...ok,path:[[0,NaN,0,0]]},{...ok,path:[[0,0,0]]},{...ok,path:[[0,0,1<<A.tags.length,0]]},{...ok,path:Array(A.LONGEST+1).fill([0,0,0,0])}])assert.throws(()=>A.life(bad))
  assert.equal(A.life(ok).path.length,1)
})
test('the same path gives the same awakening, and a different path another mark',()=>{
  const a=made('One',[{when:'friend',did:'stand',p:.8}]),b=A.life({...a,path:[...a.path.slice(0,-1),[0,0,0,-1]]})
  assert.deepEqual(A.awaken(a,{common:flat}),A.awaken(a,{common:flat}));assert.match(A.mark(a),/^[0-9a-f]{16}$/);assert.notEqual(A.mark(a),A.mark(b))
})
test('letting it go by counts against a habit, and can never be the habit',()=>{
  const l=n=>A.life({name:'One',friends:[],path:Array.from({length:200},(_,i)=>[0,i%n?A.PASS:0,0,-1])})
  assert.equal(A.awaken(l(1),{common:flat}).awake,true);assert.equal(A.awaken(l(10),{common:flat}).awake,false);assert.equal(A.PASS,A.dids.length)
  assert.throws(()=>A.life({name:'One',friends:[],path:[[0,A.PASS+1,0,-1]]}))
})

test('reading on is the same as reading again from the start',()=>{
  const l=made('One',[{when:'friend',did:'stand',p:.9},{when:'open',did:'spare',p:.9,from:500}],{n:1500}),r=A.waking(l,{common:flat});for(const n of [0,7,8,300,301,900,1500]){const now={...l,path:l.path.slice(0,n)};assert.deepEqual(r.read(now),A.awaken(now,{common:flat}),n+'')}
})

test('a rule tells a moment, misses it, or is not about it',()=>{
  const l=A.life({name:'One',friends:['Mei','Chai'],path:[]}),q={when:'friend',did:'stand',tag:'high',is:true,beside:'Mei'}
  for(const [m,want] of [[[W('friend'),D('stand'),2,0],1],[[W('friend'),D('strike'),2,0],-1],[[W('friend'),A.PASS,2,0],-1],[[W('friend'),D('stand'),0,0],0],[[W('friend'),D('stand'),2,1],0],[[W('blow'),D('stand'),2,0],0]])assert.equal(A.tells(q,l,m),want,m+'')
  assert.equal(A.tells({...q,beside:'Nobody'},l,[W('friend'),D('stand'),2,-1]),0);assert.equal(A.tells({...q,beside:null,tag:null,is:false},l,[W('friend'),D('stand'),0,-1]),1)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {BODIES} from '../powers/powers.mjs'
import {voice,say,FEEL,apart,kept,meet,forms} from './voice.mjs'
const all=Object.keys(BODIES).flatMap(body=>[.5,1,3,12].map(size=>voice({body,size})))
test('every body has a voice, and the same body always has the same one',()=>{
  for(const v of all)for(const k of ['low','bright','breath','rough','ring','pace'])assert.ok(Number.isFinite(v[k])&&v[k]>0,`${v.body} ${k}`)
  assert.deepEqual(voice({body:'stone',size:3}),voice({body:'stone',size:3}))
})
test('bigger is lower, and it stays where a person can hear it',()=>{
  for(const body of Object.keys(BODIES)){const s=[.2,.5,1,3,12,200].map(size=>voice({body,size}).low);for(let i=1;i<s.length;i++)assert.ok(s[i]<=s[i-1]);assert.ok(s.every(f=>f>=40&&f<=1000))}
})
test('no two bodies of one size sound alike',()=>{
  const one=Object.keys(BODIES).map(body=>voice({body,size:1}))
  for(const a of one)for(const b of one)if(a!==b)assert.ok(apart(a,b)>.03,`${a.body} ${b.body}`)
})
test('a feeling moves the voice and never turns it into somebody else',()=>{
  const one=Object.keys(BODIES).map(body=>voice({body,size:1}))
  for(const v of one)for(const f of Object.keys(FEEL)){const s=say(v,f,1);assert.ok(f==='calm'||s.pace!==v.pace||s.low!==v.low,f)
    assert.equal(s.body,v.body);assert.equal(s.ring,v.ring);for(const o of one)if(o!==v)assert.ok(apart(s,v)<apart(s,o),`${v.body} ${f} sounds like ${o.body}`)}
})
const hit={act:'strike',who:'rival',not:false,many:1,how:.8}
test('a meaning that arrives whole is done; one that lost a piece is asked about',()=>{
  assert.deepEqual(kept(hit,{...hit}).lost,[])
  for(const [k,x] of [['not',true],['who','friend'],['act','guard'],['many',3]]){const r=kept(hit,{...hit,[k]:x});assert.deepEqual(r.lost,[k]);assert.equal(r.ok,false)}
  assert.equal(kept(hit,{...hit,how:.7}).ok,true);assert.equal(kept(hit,{...hit,how:.2}).ok,false)
})
const door={name:'the red door',can:['open','lock','sing']}
test('anything can be spoken to, and it only claims what it can do',()=>{
  assert.deepEqual(meet(door,{act:'open',sure:.9}),{do:'open'})
  assert.deepEqual(meet(door,{act:'fly',sure:.9}),{cannot:'fly',can:['open','lock','sing']})
  assert.deepEqual(meet(door,{act:'open',sure:.4}),{ask:'open'})
  assert.deepEqual(meet(door,{act:'open',sure:.9,not:true}),{hold:'open'})
  assert.deepEqual(meet(door,{}),{can:['open','lock','sing']})
  assert.deepEqual(meet({name:'a stone'},{act:'open',sure:1}),{cannot:'open',can:[]})
})
test('one meaning goes out as sound, light and touch, in the same beats',()=>{
  for(const v of all)for(const f of Object.keys(FEEL)){const o=forms(v,f,3);assert.equal(o.sound.length,3);assert.equal(o.light.length,3);assert.equal(o.touch.length,3)
    o.sound.forEach((n,i)=>{assert.equal(n.at,o.light[i].at);assert.equal(n.at,o.touch[i].at)})
    for(let i=1;i<3;i++)assert.ok(o.light[i].at-o.light[i-1].at>=1/3-1e-9,'light never beats faster than three a second')
    assert.ok(o.touch.every(t=>t.push>0&&t.push<=1))}
})
test('nonsense is refused or left quiet, never acted on',()=>{
  assert.throws(()=>voice({body:'cheese'}));assert.throws(()=>voice({body:'stone',size:-1}))
  assert.equal(kept(hit,null).ok,false);assert.throws(()=>say(voice({body:'air'}),'hangry',1))
  assert.deepEqual(meet(door,{act:'constructor',sure:1}),{cannot:'constructor',can:['open','lock','sing']})
})

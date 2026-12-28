import test from 'node:test'
import assert from 'node:assert/strict'
import {choices} from './entry.mjs'
import {remembered} from './harbor/circuit.mjs'
test('one tournament strip gives a truthful action for every seat',()=>{
  const s={field:true,active:true,me:'Reemy',world:'Bell Deep',round:3}
  assert.equal(choices(),null)
  assert.equal(choices({open:true}).act,'play')
  assert.equal(choices({open:true}).second,'field')
  assert.equal(choices({...s,field:false}),null)
  assert.equal(choices(s).act,'join')
  assert.equal(choices(s).second,'reserve')
  for(const v of [{travel:true},{out:true},{over:true}]){
    const q=choices({...s,...v})
    assert.equal(q.main,'Join round 4');assert.equal(q.act,'reserve')
  }
  const promised=choices({...s,queued:true,over:true})
  assert.equal(promised.act,'cancel');assert.equal(promised.exit,undefined)
  assert.match(promised.line,/R4 as Reemy/)
  const p=choices({...s,seat:2})
  assert.match(p.line,/Playing as Reemy/);assert.equal(p.act,'watch')
})
test('re-entry accepts only a fresh, positive round and seed',()=>{
  const read=q=>remembered({getItem:()=>JSON.stringify(q)})
  const q={seed:3,round:3,at:Date.now(),play:true}
  assert.deepEqual(read(q),q)
  for(const f of [{round:0},{round:1.5},{seed:-1},{at:0}])assert.equal(read({...q,...f}),null)
})
import {hand_open} from './seat-check/laws.mjs'
test('a player can move only in the active seat',()=>{
  for(let city=0;city<256;city++)for(let field=0;field<256;field++){
    const allowed=city<=1&&(field===2||field===0&&city===1)
    assert.equal(hand_open(city,field),+allowed)
  }
})

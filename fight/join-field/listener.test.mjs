import test from 'node:test'
import assert from 'node:assert/strict'
import {Server} from 'node:http'
import {syncBuiltinESMExports} from 'node:module'
import os from 'node:os'
import {serve} from '../../serve.mjs'
import {openHost,houses} from '../one-world/host.mjs'
import {openRoom} from './room.mjs'

// Node accepts a whole listen options object in place of a port. Even
// a caller who supplies one must not be able to move a local listener.
function recorder(t){
  const calls=[]
  t.mock.method(Server.prototype,'listen',function(port,host,done){
    calls.push({port,host})
    this.address=()=>({address:host,port:9784})
    this.close=fn=>fn?.()
    done()
  })
  return calls
}
test('a port for either door or the page cannot carry another listening address',async t=>{
  const calls=recorder(t)
  for(const open of [port=>serve('.',port),port=>openHost({port}),port=>openRoom({port})]){
    const port={port:0,host:'localhost'}
    await assert.rejects(async()=>{const h=await open(port);await h.close()},/port/i)
  }
  assert.equal(calls.length,0)
})
test('only the local page can be offered, without a name or password in its address',async t=>{
  const calls=recorder(t)
  await assert.rejects(async()=>{
    const h=await openHost({port:0,game:'http://name@127.0.0.1:9784/fight/'})
    await h.close()
  })
  assert.equal(calls.length,0)
})
test('a field room does not look up or offer other addresses of the machine',async t=>{
  const calls=recorder(t)
  const seen=t.mock.method(os,'networkInterfaces',()=>({}))
  syncBuiltinESMExports()
  try{
    const h=await openRoom({port:0});await h.close()
    assert.ok(calls.length>0&&calls.every(c=>c.host==='127.0.0.1'))
    assert.equal(seen.mock.callCount(),0)
    // The door for two people in one house does look, as it did before this block.
    assert.deepEqual(houses(),[]);assert.equal(seen.mock.callCount(),1)
  }finally{seen.mock.restore();syncBuiltinESMExports()}
})

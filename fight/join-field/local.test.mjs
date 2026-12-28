import test from 'node:test'
import assert from 'node:assert/strict'
import {Server} from 'node:http'
import {fileURLToPath} from 'node:url'
import {serve} from '../../serve.mjs'
import {openHost} from '../one-world/host.mjs'
import {openRoom} from './room.mjs'
import {HERE,direct,invite,invitation} from './invite.mjs'
const local='http://'+HERE+':9746/fight/?open&field=30&watch'
const key='p'.repeat(22),elsewhere=['wrong','invalid'].join('.')
const wrong=[local.replace(HERE,elsewhere),local.replace(HERE,'user@'+HERE),local.replace(HERE,HERE+'@'+elsewhere),
  local.replace('http','file'),local.replace(':9746',':99999'),'//'+elsewhere+'/fight/?open&field=30&watch']

test('the page itself must be local, even when an otherwise good key is pasted onto it',()=>{
  for(const url of wrong){
    assert.equal(invitation(url+'#field='+key),null)
    assert.equal(direct(url+'#field='+key),null)
    assert.throws(()=>invite(url,{key}))
  }
  for(const url of [local,local.replace(HERE,'localhost')]){
    const sent=invite(url,{key})
    assert.equal(direct(sent),'?open')
    assert.deepEqual(invitation(sent),{key})
  }
})

function watch(t){
  const listeners=[]
  t.mock.method(Server.prototype,'listen',function(port,ip,done) {
    listeners.push(ip)
    this.address=()=>({address:ip,port:9748})
    this.close=fn=>fn?.()
    done()
  })
  return listeners
}
test('the page server stays here unless its owner names a place, and only here it hands out field doors',async t=>{
  const listeners=watch(t)
  const root=fileURLToPath(new URL('../../',import.meta.url))
  for(const at of [HERE,undefined,'localhost',elsewhere]){
    const host=await serve(root,0,at)
    const said=await new Promise(done=>{
      const r={writeHead(code){this.code=code},end(){done(this.code)},on(){},once(){}}
      host.emit('request',{method:'POST',url:'/__field',headers:{host:(at??HERE)+':9748'},socket:{remoteAddress:elsewhere},on(){},once(){},resume(){},destroy(){}},r)
    })
    assert.ok(said>=400,'nobody from another address gets a field door')
    if(at===elsewhere)assert.equal(said,405,'and out there the question does not even exist')
    host.close()
  }
  assert.deepEqual(listeners,[HERE,HERE,'localhost',elsewhere])
})
test('field doors refuse every other interface before listening',async t=>{
  const listeners=watch(t),other=[10,0,0,8].join('.')
  for(const open of [o=>openHost({...o,room:{size:30}}),openRoom]){
    await assert.rejects(async()=>{const h=await open({at:other,port:0});await h.close()})
  }
  assert.deepEqual(listeners,[])
})
test('a bad page cannot leave a listener behind. A legitimate room has one loopback listener',async t=>{
  const listeners=watch(t)
  for(const game of wrong){
    await assert.rejects(async()=>{const h=await openRoom({game});await h.close()})
    assert.deepEqual(listeners,[])
  }
  const h=await openRoom({game:local})
  assert.deepEqual(listeners,[HERE])
  assert.equal(invitation(h.link).at,HERE)
  await h.close()
})

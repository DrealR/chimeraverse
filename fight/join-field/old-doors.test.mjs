// The shared field stays inside this computer. What two computers in one house could
// already do before it came must still work. Nothing here listens outside this computer.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {openHost,houses} from '../one-world/host.mjs'
import {makeDoor} from '../one-world/door.page.mjs'
import {openRoom} from './home.mjs'
const HOUSE='192.168.254.253' // an address of the house kind that this computer does not have
const game='http://127.0.0.1:9376/'

test('two people in one house may still open their own door, a stranger’s address is still refused',async()=>{
  await assert.rejects(openHost({at:HOUSE,port:0,game}),e=>e.code==='EADDRNOTAVAIL','the rule lets it through, only the address is not ours')
  await assert.rejects(openHost({at:'8.8.8.8',port:0,game}),/Only inside this house/)
  assert.deepEqual(houses({en0:[{family:'IPv4',internal:false,address:HOUSE}]}),[{name:'en0',at:HOUSE}])
  assert.equal(houses.length,0);assert.match(houses.toString(),/networkInterfaces\(\)/,'without a list it looks up the real ones')
})
test('a room for a whole field never leaves this computer',async()=>{
  await assert.rejects(openHost({at:HOUSE,port:0,game,room:{size:30}}),/Only inside this house/)
  const seen=[];class Socket{constructor(u){seen.push(u);throw Error('shut')}}
  makeDoor({at:HOUSE,port:8490,key:'k',who:'a',birth:'b',room:{size:30},Socket}).close()
  assert.deepEqual(seen,[],'a link to a field on another computer is not even tried')
  assert.equal(typeof openRoom,'function')
})
test('the page of the second computer looks here first and then at the house',async()=>{
  const seen=[];class Socket{constructor(u){seen.push(u);this.readyState=0}close(){}}
  const due=[],d=makeDoor({at:HOUSE,port:8490,key:'k',who:'a',birth:'b',Socket,later:f=>due.push(f),stop(){}})
  for(let i=0;i<4&&seen.length<2;i++)for(const f of due.splice(0))f()
  assert.deepEqual(seen.slice(0,2),['ws://127.0.0.1:8490/','ws://'+HOUSE+':8490/']);d.close()
})
test('the little server still listens where its owner says, and here if nothing is said',async()=>{
  const {serve}=await import('../../serve.mjs')
  for(const [host,want] of [['::1','::1'],[undefined,'127.0.0.1']]){const s=await serve(new URL('../../',import.meta.url).pathname,0,host);assert.equal(s.address().address,want);await new Promise(r=>s.close(r))}
  assert.match(await readFile(new URL('../../serve.mjs',import.meta.url),'utf8'),/process\.env\.HOST/)
})

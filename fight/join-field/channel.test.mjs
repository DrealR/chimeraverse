import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {EventEmitter} from 'node:events'
import {issue} from './issue.mjs'
import {invitation,fieldDoor} from './invite.mjs'
import {openField,birth} from './play.mjs'
import {localSockets} from './sockets.rig.mjs'

const pause=ms=>new Promise(r=>setTimeout(r,ms))
const page='127.0.0.1:9483'
const headers={origin:'http://'+page,host:page,'x-chimera':'field'}
function offer(over={},ip='127.0.0.1') {
  const game=new EventEmitter()
  game.address=()=>({address:ip})
  let status,head,data
  const answer={writeHead(n,h){status=n;head=h},end(t){data=JSON.parse(t)}}
  return issue({headers:{...headers,...over}},answer,game).then(()=>({status,head,data,game}))
}
test('only a deliberate local request can open a field. The link is never cached',async t=>{
  const Socket=localSockets(t)
  for(const change of [{origin:'https://elsewhere.invalid'},{origin:''},{'x-chimera':''},{host:'elsewhere.invalid'}])
    assert.equal((await offer(change)).status,403)
  assert.equal((await offer({},'0.0.0.0')).status,403)
  const {status,head,data,game}=await offer()
  assert.equal(status,200)
  assert.equal(head['cache-control'],'no-store')
  assert.ok(data.link.startsWith('http://'+page+'/fight/?open&field=30&watch#field=127.0.0.1:'))
  const seat=await new Promise((resolve,reject)=>{
    const door=fieldDoor({...invitation(data.link),who:'visitor1',Socket,birth:birth(),say(k,v){
      if(k==='seat')resolve({door,first:v.first})
      if(k==='gone')reject(Error(v.why))
    }})
  })
  assert.equal(seat.first,true)
  game.emit('close')
  for(let n=0;n<30&&seat.door.state()!=='shut';n++)await pause(10)
  assert.equal(seat.door.state(),'shut')
  seat.door.close()
})

test('a live thirty reaches three visitors through the sealed room, and one can reconnect',async t=>{
  const Socket=localSockets(t)
  const {data,game}=await offer()
  const peers=[],doors=[],names=['keeper1','visitor1','visitor2','visitor3']
  let count=0,late=0,disconnected=false,reconnect
  const now=()=>count*(1000/120), notices=[],reports=[]
  t.after(()=>{for(const p of peers)p.close();for(const d of doors)d.close();game.emit('close')})
  async function enter(i) {
    const result=await new Promise((resolve,reject)=>{
      const door=fieldDoor({...invitation(data.link),who:names[i],Socket,birth:birth(),
        later(f,ms){
          if(i===1&&disconnected&&ms===400){reconnect=f;return}
          return setTimeout(f,ms)
        },say(k,v){
        notices.push([i,k])
        if(k==='seat')resolve({door,owner:v.first})
        if(k==='gone'||k==='sorry')reject(Error(v.why))
      }})
      doors[i]=door
    })
    assert.equal(result.owner,i===0)
    const carrier=result.door.way()
    let copies=0
    const way={...carrier,send(m){if(m.k==='copy')copies++;carrier.send(m)}}
    peers[i]=openField({id:names[i],owner:i===0,way,now,say:(...m)=>reports.push([i,...m])})
    return ()=>copies
  }
  const copies=await enter(0)
  const live=async n=>{
    while(n--){
      count++
      for(const p of peers){p.tick({move:[.25,0,.5]});p.flush()}
      await pause(2)
    }
  }
  // A packed arrival, not a toy and not a calm interval.
  for(;count<650;count++){peers[0].tick();if(count%4===3)peers[0].flush()}
  const start=performance.now()
  await Promise.all([enter(1),enter(2),enter(3)])
  while(!peers.every(p=>p?.ready&&p.peer.seats().length)&&late++<500)await live(1)
  assert.ok(peers.every(p=>p?.ready&&p.peer.seats().length),JSON.stringify(reports))
  console.log('three sealed arrivals after',Math.round(performance.now()-start),'ms, copies',copies())
  for(const p of peers)assert.ok(p.take(12))
  await live(16)
  assert.equal(new Set(peers.map(p=>p.seat)).size,4)
  assert.ok(peers.every(p=>p.seat>=0))
  const held=peers[1].seat
  disconnected=true
  doors[1].cut()
  await live(70)
  assert.equal(peers[0].field.reserved(names[1]),held)
  assert.equal(peers[0].field.seat(names[1]),-1)
  disconnected=false
  reconnect()
  for(let n=0;n<80 && !notices.some(([i,k])=>i===1&&k==='back');n++)await pause(10)
  await live(50)
  assert.equal(peers[0].field.seat(names[1]),held)
  await pause(20)
  for(let j=0;j<25;j++)for(const p of peers.slice(1))if(p.field.n<peers[0].field.n)p.tick()
  const fingerprint=peers[0].field.fingerprint()
  for(const p of peers) {
    assert.equal(p.field.n,peers[0].field.n)
    assert.equal(p.field.fingerprint(),fingerprint)
  }
  assert.equal(copies(),3)
  assert.ok(reports.every(([,k])=>k==='in'),JSON.stringify(reports))
})

test('a local invitation starts while the page dresses, then gives the page the same room once',async t=>{
  const {approach}=await import('./approach.mjs')
  const Socket=localSockets(t)
  const {game,data}=await offer()
  const info=invitation(data.link)
  const clock=()=>performance.now(),owner='keeper1'
  const keep=await new Promise(resolve=>{
    const d=fieldDoor({...info,Socket,who:owner,birth:birth(),say(k){
      if(k==='seat')resolve({d,room:openField({id:owner,owner:true,now:clock,way:d.way()})})
    }})
  })
  t.after(()=>{keep.room.close();keep.d.close();game.emit('close')})
  const handle=approach(info,'visitor1',Socket)
  t.after(()=>handle.door.close())
  for(let i=0;i<120&&!handle.room?.ready;i++){
    keep.room.flush();await pause(8)
  }
  assert.ok(handle.room.ready)
  assert.equal(handle.room.field.fingerprint(),keep.room.field.fingerprint())
  const events=[]
  handle.attach({signal:k=>events.push(k),say:k=>events.push(k),change:f=>events.push(f.n),before(){},after(){}})
  assert.deepEqual(events,['seat',0,'in'])
  keep.room.tick();keep.room.flush()
  for(let i=0;i<80&&!handle.room.peer.behind();i++)await pause(5)
  handle.room.tick()
  assert.equal(handle.room.field.n,1)
  assert.equal(handle.room.field.fingerprint(),keep.room.field.fingerprint())
  handle.room.close()
})

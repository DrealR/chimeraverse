import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {localSockets} from './sockets.rig.mjs'
import {openRoom} from './home.mjs'
import {invitation,fieldDoor} from './invite.mjs'
import {birth,openField} from './play.mjs'
import {PEOPLE} from '../one-world/words.mjs'

// All seats in the room, one arena per seat. The numbered streams are
// in memory. Everybody asks for the last standing fighter at once.
test('a packed thirty admits the whole room, deals eight different hands and returns them to a single fight',async t=>{
  const Socket=localSockets(t),host=await openRoom()
  const peers=[],doors=[],reports=[],copies=[]
  const keys=Array.from({length:PEOPLE},(_,i)=>'hand00'+i)
  let n=0
  const now=()=>n*1000/120
  t.after(async()=>{for(const p of peers)p?.close();for(const d of doors)d?.close();await host.close()})
  const enter=i=>new Promise((resolve,reject)=>{
    const door=doors[i]=fieldDoor({...invitation(host.link),who:keys[i],birth:birth(),Socket,
      say(k,v){
        if(k==='gone'||k==='sorry')return reject(Error(i+' '+v.why))
        if(k!=='seat')return
        const route=door.way()
        peers[i]=openField({id:keys[i],owner:v.first,admitted:v.keeper,now,
          way:{...route,send(m){
            if(m.k==='copy')copies.push(m.to)
            route.send(m)
          }},say:k=>reports.push([i,k])})
        resolve()
      }})
  })
  await enter(0)
  const a=peers[0]
  for(;n<680;n++){a.tick();if(n%4===3)a.flush()}
  const start=performance.now()
  await Promise.all(keys.slice(1).map((_,j)=>enter(j+1)))
  const beat=async()=>{
    n++
    for(const p of peers){p.tick();p.flush()}
    await wait(2)
  }
  const all=()=>peers.every(p=>p.ready&&p.peer.seats().length&&p.peer.line().length===PEOPLE)
  for(let j=0;!all()&&j<300;j++)await beat()
  console.log('All seated at',n,'after',Math.round(performance.now()-start),'ms in the same process, copies',copies.length)
  assert.ok(all(),JSON.stringify(reports))
  assert.deepEqual(copies.sort(),keys.slice(1))
  assert.ok(peers.every(p=>p.seat<0))
  const last=a.field.match.s.f.findLast(f=>!f.out).i
  for(const p of peers)assert.ok(p.take(last))
  for(const p of peers.slice(1)){p.tick();p.flush()}
  await wait(45)
  for(let j=0;j<18;j++)await beat()
  const chosen=peers.map(p=>p.seat)
  console.log('Asked for',last,'got',chosen)
  assert.ok(chosen.every(i=>i>=0))
  assert.equal(new Set(chosen).size,PEOPLE)
  assert.equal(chosen[0],last)
  const same=async()=>{
    await wait(50)
    const mark=a.field.fingerprint()
    for(const p of peers){
      for(let j=0;p.field.n<n&&j<20;j++)p.tick()
      assert.equal(p.field.n,n)
      assert.equal(p.field.fingerprint(),mark)
    }
    console.log('Eight full readings at',n,mark)
  }
  await same()
  for(const p of peers)assert.ok(p.release())
  for(let j=0;j<18;j++)await beat()
  await same()
  assert.ok(peers.every(p=>p.seat===-1&&p.field.places.size===0))
  assert.ok(reports.every(([,k])=>k==='in'),JSON.stringify(reports))
})

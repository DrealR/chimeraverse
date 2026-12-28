// Real local host and doors with only the listening socket replaced.
import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {localSockets} from './sockets.rig.mjs'
import {openRoom} from './room.mjs'
import {invitation,fieldDoor} from './invite.mjs'
import {hands,heard,packPresses,PEOPLE,PRESSES} from '../one-world/words.mjs'
import {TEXT} from '../one-world/wire.mjs'

async function party(t) {
  const Socket=localSockets(t)
  const room=await openRoom({now:()=>100})
  const doors=[],received=Array.from({length:PEOPLE+1},()=>[])
  t.after(async()=>{for(const d of doors)d?.close();await room.close()})
  const id=i=>'person'+i
  const arrive=i=>new Promise((resolve,reject)=>{
    const door=doors[i]=fieldDoor({...invitation(room.link),who:id(i),Socket,birth:'field.test',
      say(k,v){
        if(k==='seat'){
          const way=door.way()
          way.on(m=>received[i].push(m))
          resolve(way)
        }else if(k==='gone'||k==='sorry')reject(Error(i+' '+v.why))
      }})
  })
  const keeper=await arrive(0)
  const others=Array.from({length:PEOPLE-1},(_,i)=>i+1)
  return {keeper,id,arrive,received,others}
}
async function until(check) {
  for(let n=0;n<100&&!check();n++)await wait(5)
}
test('a full queue of long, distinct strokes still delivers the last Let go, including repeats at the seams',async t=>{
  const {id,arrive,received}=await party(t)
  const visitor=await arrive(1)
  const entries=[]
  for(let j=0;j<PRESSES-1;j++){
    const turn=j%6===0&&j?j-1:j
    const stroke=Array.from({length:64},(_,i)=>[.382391013*(turn+1),-.31814717*(i+1),.00399572*i])
    entries.push({hands:[[1,hands({stroke,aim:[.1,.2,.3]})]],words:[]})
  }
  entries.push({hands:[[1,{seat:-1}]],words:[]})
  const q=41,m={k:'press',w:'wperson0',id:id(1),q,list:packPresses(entries)}
  assert.ok(JSON.stringify(m).length>TEXT*2)
  visitor.send(m)
  const rows=()=>received[0].filter(m=>m.k==='press')
  await until(()=>rows().reduce((sum,v)=>sum+v.list.length,0)===PRESSES)
  console.log('letters before',JSON.stringify(m).length,'in numbered texts',rows().map(v=>JSON.stringify(v).length))
  const arrived=[]
  for(const r of rows()){
    assert.ok(JSON.stringify(r).length<=TEXT)
    assert.equal(r.q,q+arrived.length)
    arrived.push(...heard(r,PEOPLE).list)
  }
  assert.equal(arrived.length,entries.length)
  assert.deepEqual(arrived,entries)
})
test('all seven invited people can knock together and a ninth still cannot enter',async t=>{
  const {arrive,others}=await party(t)
  const seats=await Promise.allSettled(others.map(i=>arrive(i)))
  assert.deepEqual(seats.map(p=>p.reason?.message??'in'),others.map(()=>'in'))
  await assert.rejects(arrive(PEOPLE),/full/)
})
test('each of seven friends has room for the first parcel, addressed only to them, with the count still',async t=>{
  const {keeper,id,arrive,received,others}=await party(t)
  for(const i of others)await arrive(i)
  const copy=i=>({k:'copy',w:'wperson0',id:id(0),to:id(i),r:1,b:0,n:1200,line:[],sum:15,world:{seed:1,n:1200}})
  for(const i of others)keeper.send(copy(i))
  await until(()=>others.every(i=>received[i].length))
  console.log('first parcels',others.map(i=>received[i].length))
  for(const i of others)assert.deepEqual(received[i],[copy(i)])
  keeper.send(copy(1))
  await wait(70)
  assert.equal(received[1].length,1,'the burst is still bounded')
})

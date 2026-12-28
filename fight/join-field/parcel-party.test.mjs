import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {localSockets} from './sockets.rig.mjs'
import {openRoom,roomRules} from './room.mjs'
import {invitation,fieldDoor,address} from './invite.mjs'
import {birth,openField} from './play.mjs'
import {newField,readField} from './field.mjs'
import {printer} from './packet.mjs'
import {Helper} from './helper.rig.mjs'

test('the keeper presses one actual copy for three people on the same step and nobody else gets it',async t=>{
  const Socket=localSockets(t),host=await openRoom()
  const ids=['keeper1','visitor1','visitor2','visitor3','watcher4']
  const doors=[],letters=ids.map(()=>[])
  let a
  t.after(async()=>{a?.close();for(const d of doors)d.close();await host.close()})
  async function until(f){for(let i=0;i<500&&!f();i++)await wait(10);assert.ok(f())}
  async function enter(i){
    const door=doors[i]=fieldDoor({...invitation(host.link),who:ids[i],birth:birth(),Socket})
    await until(()=>door.state()==='in')
    const way=door.way()
    if(i>0)way.on(m=>letters[i].push(m))
    return way
  }
  const way=await enter(0)
  const field=newField({seed:7})
  for(let i=0;i<610;i++)field.live({n:i+1,hands:[],line:[[ids[0],0]],words:[]})
  const copies=printer(field,Helper)
  assert.ok(copies)
  a=openField({id:ids[0],owner:true,field,copies,now:()=>7500,way:{...way,
    on:f=>way.on(m=>{if(m.k==='ask')letters[0].push(m);f(m)})}})
  const targets=await Promise.all([1,2,3,4].map(enter))
  for(let i=1;i<4;i++)targets[i-1].send({id:ids[i],w:'wkeeper1',k:'ask',birth:birth()})
  await until(()=>letters[0].length===3)
  a.flush()
  const parcels=i=>letters[i].filter(m=>m.k==='copy')
  await until(()=>[1,2,3].every(i=>parcels(i).length))
  await wait(30)
  console.log('One step',field.n,'times packed',a.published,'delivered',ids.slice(1).map((_,k)=>parcels(k+1).length))
  assert.equal(a.published,1,'send the same count through the helper once')
  for(let i=1;i<=3;i++){
    assert.equal(parcels(i).length,1)
    const [m]=parcels(i)
    assert.equal(m.to,ids[i])
    assert.equal(m.sum,field.fingerprint())
    assert.equal(readField(m.world,m.sum).fingerprint(),m.sum)
  }
  assert.deepEqual(parcels(4),[])
})

test('a shared parcel can go only to a short, unique list at the keeper’s door',()=>{
  const rules=roomRules(),keeper={who:'keeper1',first:true}
  const seats=[keeper,...Array.from({length:7},(_,i)=>({who:'person'+i}))]
  const ns=seats.slice(1).map(q=>q.who)
  const piece=to=>address(new Uint8Array([34,26]),{to})
  for(const who of [ns,ns.slice(0,2),ns.slice(2,6)]){
    const to=who.join(','),p=rules.piece(keeper,piece(to))
    assert.ok(p)
    assert.equal(p.to,to)
    assert.deepEqual(rules.deliver(seats,keeper,null,to).map(s=>s.who),who)
    assert.deepEqual([...p.body],[34,26])
    assert.equal(rules.piece(seats[1],piece(to)),null)
  }
  for(const bad of ['bad,person1','person0,','person1,,person2','person0,person0','NotOur0,person0',
      [...ns,'person8'].join(','),'a'.repeat(25)+',person0'])
    assert.equal(rules.piece(keeper,piece(bad)),null)
})

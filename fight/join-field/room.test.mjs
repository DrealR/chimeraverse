import test from 'node:test'
import assert from 'node:assert/strict'
import {newKey} from '../one-world/door.mjs'
import {openRoom as home} from './home.mjs'
import {openRoom as cloud} from './cloud.mjs'
import {invite, invitation, fieldDoor} from './invite.mjs'
import {localSockets} from './sockets.rig.mjs'

const game='http://127.0.0.1:9483/fight/?open&field=30&watch'
const ids=['keeper1','visitor2','visitor3','visitor4','visitor5','visitor6','visitor7','visitor8']
const wait=ms=>new Promise(done=>setTimeout(done,ms))
async function until(f) {
  for(let n=0;n<250;n++){if(f())return;await wait(10)}
  assert.ok(f(),'the right reply before the door times out')
}

test('a link carries just the invitation after the # and accepts only a local door',()=>{
  const key=newKey(), target={at:'127.0.0.1',port:9386,key}
  const text=invite(game+'#old',target)
  assert.ok(text.startsWith(game+'#field='))
  assert.deepEqual(invitation(text),target)
  assert.deepEqual(invitation(invite(game,{key})),{key})
  for(const bad of ['0.0.0.0','localhost','127.1.0.1','192.168.0.2','10.0.0.1','127.0.0.1:9300@a']) {
    assert.equal(invitation(text.replace('#field=127.0.0.1','#field='+bad)),null)
    assert.throws(()=>invite(game,{...target,at:bad}))
  }
  for(const bad of [text+'x',text.slice(0,-1),text.replace('9386','80'),text+'#field='+key,text.replace('#','?')])
    assert.equal(invitation(bad),null)
})

for(const [where,open] of Object.entries({home,cloud})){
  test(where+' stays here, admits an owner and three visitors and delivers their own presses only',async t=>{
    for(const at of ['0.0.0.0','::','192.168.1.2'])await assert.rejects(open({port:0,at}))
    const Socket=process.env.FIELD_LOOPBACK==='1' ? WebSocket : localSockets(t)
    const host=await open({port:0,game})
    const doors=[]
    t.after(async()=>{for(const d of doors)d.close();await host.close()})
    assert.equal(host.at,'127.0.0.1')
    const info=invitation(host.link)
    assert.equal(info.port,host.port)
    function arrive(id,more={}) {
      const events=[], messages=[]
      const d=fieldDoor({...info,Socket,who:id,birth:'fields.1~a',say:(k,v)=>events.push([k,v]),...more})
      const way=d.way()
      way.on(m=>messages.push(m))
      doors.push(d)
      return {d,way,events,messages,has:k=>events.some(e=>e[0]===k)}
    }
    const a=arrive(ids[0]);await until(()=>a.has('seat'))
    assert.ok(a.events[0][1].first)
    const b=arrive(ids[1]), c=arrive(ids[2]), d=arrive(ids[3])
    await until(()=>[b,c,d].every(q=>q.has('seat')))
    const w='wkeeper1',press=(id,n)=>({id,w,k:'press',q:1,list:[[[[n,{move:[1,0,0],seat:12}]],[]]]})
    b.way.send(press(ids[1],1));c.way.send(press(ids[2],2));d.way.send(press(ids[3],3))
    await until(()=>a.messages.length===3)
    assert.deepEqual(a.messages.map(m=>m.id).sort(),ids.slice(1,4))
    assert.equal(b.messages.length+c.messages.length+d.messages.length,0)
    const count={id:ids[0],w,k:'steps',at:1,b:0,r:1,list:[Array(8).fill(null)]}
    b.way.send(press(ids[2],2));b.way.send({...count,id:ids[1]});b.way.send(count)
    a.way.send(count)
    await until(()=>[b,c,d].every(q=>q.messages.length))
    for(const q of [b,c,d])assert.deepEqual(q.messages,[count])
    const copy={id:ids[0],w,k:'copy',to:ids[2],r:1,b:0,n:2,line:[],sum:99,world:{x:new Uint8Array(200000).fill(34)}}
    b.way.send({...copy,id:ids[1]});a.way.send(copy)
    await until(()=>c.messages.length>=2)
    assert.deepEqual(c.messages[1],copy)
    const fake=arrive(ids[1]), wrong=arrive('version3',{birth:'fields.2~b'}), noKey=arrive('guessing',{key:newKey()})
    await until(()=>fake.has('sorry')&&wrong.has('sorry')&&noKey.has('gone'))
    assert.equal(host.seats().length,4)
    assert.equal(host.wrong(),1)
    assert.equal(a.messages.length,3)
    assert.equal(b.messages.length+d.messages.length,2)
    b.d.cut()
    await until(()=>b.has('back'))
    b.way.send(press(ids[1],1))
    await until(()=>a.messages.length===4)
    assert.ok(!a.has('left'))
    assert.equal(host.seats().filter(s=>s.here).length,4)
    d.d.close();await until(()=>a.has('left'))
    assert.deepEqual(a.messages.at(-1),{k:'bye',id:ids[3],w,n:0})
    assert.equal(host.seats().length,3)
  })
}

test('only an explicit field invitation goes straight to the ring and comes home without the key',async()=>{
  const {direct}=await import('./invite.mjs')
  const url=invite(game,{key:newKey()})
  assert.equal(direct(url),'?open')
  for(const u of [game,game+'#field=missing',url.replace('field=30','field=2'),url.replace('&watch',''),url.replace('?open','?train'),url.replace('?open','?open&heads')])assert.equal(direct(u),null)
})

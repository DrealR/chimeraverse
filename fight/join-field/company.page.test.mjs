import test from 'node:test'
import assert from 'node:assert/strict'
import {windowAt} from './page.rig.mjs'

async function visit(t,device){
 const a=await windowAt(t)
 await a('run',.25)
 const link=await a('share')
 await a('pick',24)
 const host=await a('key',2,'KeyW')
 assert.equal(host.seat,24)
 const b=await windowAt(t,link,device)
 const together=async(n=1)=>{
   let state
   for(let i=0;i<n;i++){
     await a('frame',2)
     state=await b('frame',2)
   }
   return state
 }
 for(let i=0;i<80;i++)if((await together()).shared?.painted)break
 const s=await together(2)
 assert.equal(s.seat,-1)
 assert.equal(s.follow,host.seat)
 assert.equal(s.tick,(await a()).tick)
 assert.ok(s.buttons.includes('Find your friend'))
 assert.ok(s.buttons.includes('With you'))
 assert.ok(s.buttons.includes('Against you'))
 return {a,b,host,together}
}
test('a visiting pad finds a hand from any view, joins its side and comes back by holding right',async t=>{
 const {a,b,together,host}=await visit(t,{pad:true})
 await b('pick',2)
 assert.equal((await b('pad',2,0)).follow,host.seat)
 await b('pad',2,2)
 const guest=await together(5)
 assert.ok(guest.seat>=0&&guest.seat!==host.seat)
 const names=new Set([host.name,guest.name])
 assert.deepEqual(new Set(guest.shared.names),names)
 const sides=await b('sides')
 assert.equal(sides[host.seat],sides[guest.seat])
 assert.ok(!guest.buttons.includes('With you'))
 assert.equal(await a('read'),await b('read'))
 await b('pad',39,15)
 const back=await together(8)
 assert.equal(back.seat,-1)
 assert.equal((await a()).seat,host.seat)
 assert.equal(await a('read'),await b('read'))
})
test('across the street by key, one call on either glass, still the same fight under both names',async t=>{
 const {a,b,host,together}=await visit(t)
 await b('key',1,'Digit2')
 const guest=await together(5)
 assert.ok(guest.seat>=0)
 const sides=await a('sides')
 assert.notEqual(sides[guest.seat],sides[host.seat])
 await a('key',1,'Semicolon')
 await b('key',1,'Semicolon')
 await together(18)
 const [x,y]=[await a('glass'),await b('glass')]
 assert.equal(x.friend,guest.seat)
 assert.equal(y.friend,host.seat)
 assert.equal((await a()).seat,host.seat)
 assert.equal((await b()).seat,guest.seat)
 assert.ok(x.labels.includes(guest.name),JSON.stringify(x))
 assert.ok(y.labels.includes(host.name),JSON.stringify(y))
 assert.equal(await a('read'),await b('read'))
 await b('key',1,'Comma')
 await together(6)
 assert.equal((await b()).seat,-1)
 assert.equal(await a('read'),await b('read'))
})
test('a phone can call a friend and join the other side with a finger, then refuse the next offer',async t=>{
 const {a,b,host,together}=await visit(t,{phone:true,calm:true})
 await b('pick',2)
 assert.equal((await b('tap',1,'Find your friend')).follow,host.seat)
 await b('tap',1,'Against you')
 const guest=await together(5)
 const sides=await b('sides')
 assert.ok(guest.seat>=0)
 assert.notEqual(sides[guest.seat],sides[host.seat])
 await b('tap',2,'Find your friend')
 await together(14)
 const sight=await b('glass')
 assert.equal(sight.friend,host.seat)
 assert.ok(sight.labels.includes(host.name))
 await b('tap',1,'Let go')
 await together(6)
 await a('key',1,'Comma')
 const quiet=await together(11)
 assert.equal(quiet.seat,-1)
 assert.ok(!quiet.buttons.includes('Find your friend'))
 assert.deepEqual((await b('glass')).labels,[])
})

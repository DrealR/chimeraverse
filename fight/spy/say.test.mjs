import test from 'node:test'
import assert from 'node:assert/strict'
import {STEPS,MOST,next,narrow,strength,far,fast,deed,against,words,place} from './say.mjs'
test('one button: twice as close each time, and the last press puts it away',()=>{
  let z=1;const seen=[];for(let i=0;i<4;i++){z=next(z);seen.push(z)}assert.deepEqual(seen,[2,4,8,1]);assert.equal(next(3),1);assert.equal(narrow(.6,4),.15);assert.equal(narrow(.6,1),.6)
})
test('the number is the light in them plus half their weight times speed squared',()=>{
  assert.equal(strength({light:12e6}),12);assert.equal(strength({light:0,mass:80,speed:100}),.4);assert.equal(strength({light:1e6,mass:100,speed:200}),3)
})
test('how far and how fast read like a sign',()=>{
  assert.deepEqual([4.4,99.4,104,996,1449].map(far),['4 m','99 m','100 m','1.0 km','1.4 km']);assert.deepEqual([.4,2,20,300].map(fast),['','7 km/h','72 km/h','1080 km/h'])
})
test('what they do is said by the world first, then by how they move',()=>{
  assert.equal(deed({doing:'mends a net'}),'Mends a net');assert.equal(deed({motion:'still'}),'Stands still');assert.equal(deed({motion:'still',air:true}),'Hangs in the air')
  assert.equal(deed({motion:'approaching',speed:9}),'Runs toward you');assert.equal(deed({motion:'receding',speed:90,air:true}),'Flies away from you');assert.equal(deed({motion:'crossing',speed:2}),'Walks')
})
test('against you is a word anybody understands, both ways round',()=>{
  assert.equal(against(10,10),'as strong as you');assert.equal(against(20,10),'2 times as strong as you');assert.equal(against(14,10),'stronger than you');assert.equal(against(5,10),'weaker than you');assert.equal(against(0,10),'no light');assert.equal(against(3,0),'stronger than you')
  for(let a=1;a<40;a++)for(let b=1;b<40;b++){const p=against(a,b),q=against(b,a);assert.equal(p==='as strong as you',q==='as strong as you');if(p==='weaker than you')assert.match(q,/strong(er than| as strong|)|times/)}
})
test('only somebody who fights has a strength in the line',()=>{
  assert.deepEqual(words({kind:'fighter',name:'Oro',distance:120,speed:0,motion:'still',light:9e6},9),{name:'Oro',line:'Stands still · 120 m',strong:'9.0 MJ, as strong as you'})
  assert.equal(words({kind:'townsperson',name:'Nettle',distance:12,doing:'mends a net'},9).strong,'')
})
test('no two lines lie over each other or off the glass, whoever stands where, and the one in the middle comes first',()=>{
  let n=7;const dice=()=>(n=n*1103515245+12345&0x7fffffff)/0x7fffffff
  for(const [W,H] of [[1280,720],[390,844],[960,600]])for(let r=0;r<400;r++){
    const list=Array.from({length:1+(dice()*9|0)},(_,i)=>({id:'b'+i,x:dice()*W*1.2-W*.1,y:dice()*H*1.2-H*.1})),got=place(list,{W,H});assert.ok(got.length<=MOST)
    const on=list.filter(q=>q.x>0&&q.x<W&&q.y>0&&q.y<H);assert.equal(got.length>0,on.length>0);if(got.length){const d=q=>Math.hypot(q.x-W/2,q.y-H/2);assert.ok(got[0].first&&on.every(q=>d(q)>=d(got[0])-1e-9))}
    for(const [i,a] of got.entries()){assert.ok(a.lx>=8&&a.lx+190<=W-8+1e-9&&a.ly>=60&&a.ly+44<=H-120);for(const b of got.slice(i+1))assert.ok(Math.abs(a.lx-b.lx)>=196||Math.abs(a.ly-b.ly)>=50,'two lines over each other')}
  }
})
test('the same people in another order give the same picture',()=>{
  const a=[{id:'a',x:600,y:350},{id:'b',x:640,y:360},{id:'c',x:200,y:300}];assert.deepEqual(place(a,{W:1280,H:720}),place([...a].reverse(),{W:1280,H:720}))
})

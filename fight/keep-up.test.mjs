// How rich a picture this machine can hold. A pretend machine draws each picture in a time worked out by hand:
// its own fixed part, plus its speed times how much each look has to read, on a screen that ticks at its own pace.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeKeepUp,LOOKS,work,plain} from './keep-up.mjs'
// base: milliseconds that no smaller picture saves. each: milliseconds for one unit of work. tick: the screen's own pace.
const machine=({phone=false,base=2,each=0,tick=1000/60,closer=true}={})=>{const k=makeKeepUp({phone});if(closer)k.arrive();const seen=[];let t=0
  const o={k,seen,each,tick,base,run(seconds,moving=false){for(const end=t+seconds;t<end;){const ms=Math.max(o.tick,o.base+o.each*work(k.at,phone));t+=ms/1000;const c=k.step(ms/1000,moving);if(c)seen.push({at:t,...k.at})}return o}};return o}

test('a quick machine keeps the whole picture, and a phone starts with fewer dots, inside its forty reads',()=>{
  const wide=machine({each:.05}).run(60);assert.deepEqual(wide.k.at,{look:2,scale:1});assert.deepEqual(wide.seen,[])
  const hand=machine({phone:true,each:.05}).run(60);assert.deepEqual(hand.k.at,{look:2,scale:.8});assert.ok(work(hand.k.at,true)<=40)
})
test('the fight opens on the first picture, and only the closer one\'s arrival changes that',()=>{
  const m=machine({closer:false,each:.05}).run(20);assert.deepEqual(m.k.at,{look:0,scale:1});m.k.arrive();assert.deepEqual(m.k.at,{look:2,scale:1});m.k.lose();assert.deepEqual(m.k.at,{look:0,scale:1})
})
test('a machine that falls behind gives up a few dots, then the carved shapes, and never the light',()=>{
  const m=machine({base:4,each:.5}).run(60),looks=m.seen.map(s=>s.look);assert.ok(m.seen.length>=2);for(let i=1;i<looks.length;i++)assert.ok(looks[i]<=looks[i-1])
  assert.equal(looks[0],2,'dots go first');assert.ok(m.seen.every(s=>s.look!==1),'a picture without the bounced light is never shown');assert.ok(4+.5*work(m.k.at,false)<=21,'and it holds')
  const slow=machine({phone:true,base:4,each:2}).run(60);assert.equal(slow.k.at.look,0);assert.ok(4+2*work(slow.k.at,true)<=21)
})
test('it steps down fast: eleven pictures a second become thirty within one second, and fifty within four',()=>{
  const m=machine({phone:true,base:4,each:2.3}),ms=()=>4+2.3*work(m.k.at,true);assert.ok(ms()>85);m.run(1);assert.ok(ms()<=33.4,JSON.stringify(m.k.at));m.run(3);assert.ok(ms()<=21,JSON.stringify(m.k.at))
})
test('a first picture that already had to shrink is not asked to climb',()=>{
  const m=machine({phone:true,closer:false,base:4,each:.9}).run(30);assert.equal(m.k.at.look,0);assert.ok(m.k.at.scale<.8,String(m.k.at.scale));const was={...m.k.at};m.k.arrive();assert.deepEqual(m.k.at,was)
})
test('a screen that only ticks thirty times a second keeps the whole picture',()=>{
  const m=machine({phone:true,base:2,each:.3,tick:1000/30}).run(120);assert.deepEqual(m.k.at,{look:2,scale:.8});assert.ok(m.seen.length<14,'it settles: '+m.seen.length)
  const last=m.seen.at(-1);assert.ok(last.at<60,'and it settles soon: '+last.at)
})
test('a slow machine on a slow screen comes back to the richest picture it can hold there',()=>{
  // 5 + 1 * work: the top of the phone's ladder costs 36.5, so 41.5 ms there. 33.3 ms holds up to 28.3 units of work.
  const m=machine({phone:true,base:5,each:1,tick:1000/30}).run(400);assert.ok(5+work(m.k.at,true)<=38.4,JSON.stringify(m.k.at));assert.ok(work(m.k.at,true)>=28,JSON.stringify(m.k.at))
})
test('when the screen turns quick again, a picture that only held at thirty is given up for smoothness',()=>{
  const m=machine({phone:true,base:2,each:.8,tick:1000/30}).run(200);assert.deepEqual(m.k.at,{look:2,scale:.8});m.tick=1000/60;m.base=1;m.each=.5
  m.run(10);assert.ok(1+.5*work(m.k.at,true)<=21);m.each=1.1;m.run(60);assert.ok(1+1.1*work(m.k.at,true)<=21,JSON.stringify(m.k.at))
})
test('it gives back what it took, and asks less and less often when that keeps failing',()=>{
  const m=machine({phone:true,base:4,each:1}).run(15),low={...m.k.at};assert.equal(low.look,0);assert.ok(low.scale<1);m.each=.1;m.run(160);assert.deepEqual(m.k.at,{look:2,scale:.8})
  const edge=machine({phone:true,base:2,each:.8}).run(1200),downs=edge.seen.filter((s,i)=>i&&work(s,true)<work(edge.seen[i-1],true)).length;assert.ok(downs<14,'tries '+downs)
})
test('while the picture is still climbing it may step down, but it learns nothing about the screen from it',()=>{
  const m=machine({phone:true,base:4,each:1.2});m.run(2,true);assert.ok(m.seen.length>0);m.run(60);assert.equal(m.k.limit,.021)
})
test('one long wait, such as a tab at the back, is no reason to shrink; a number that is no number is refused',()=>{
  const k=makeKeepUp({phone:true});k.arrive();for(let i=0;i<20;i++)k.step(3);assert.deepEqual(k.at,{look:2,scale:.8});for(const bad of [NaN,-1,'1',undefined])assert.throws(()=>k.step(bad),RangeError)
  assert.deepEqual(LOOKS,['blocks','built','lit'])
})
test('a device that needs over a second for every picture is slow, not asleep. Two long waits in a row are still only waits',()=>{
  for(const phone of [true,false]){const l=makeKeepUp({phone}),full=work(l.at,phone);l.step(1.1);l.step(1.1);assert.equal(work(l.at,phone),full);l.step(.016);l.step(1.1);l.step(1.1);assert.equal(work(l.at,phone),full,'a quick one in between starts the count again')
    l.step(1.1);assert.ok(work(l.at,phone)<full*.5,'the third in a row: '+work(l.at,phone)+' of '+full)}
})
test('a dial that is held keeps its look and gives up only dots',()=>{
  const k=makeKeepUp({phone:true,held:true});k.arrive();assert.deepEqual(k.at,{look:2,scale:1});for(let i=0;i<4000;i++)k.step(.08+k.at.scale*k.at.scale*.1);assert.equal(k.at.look,2);assert.ok(k.at.scale<1)
})
test('people give up their fine skin only in the first picture, once dots alone were not enough',()=>{
  assert.equal(plain({look:0,scale:1}),false);assert.equal(plain({look:0,scale:.86}),false);assert.equal(plain({look:0,scale:.74}),true);assert.equal(plain({look:0,scale:.5}),true);for(const look of [1,2])for(const scale of [1,.55,.5])assert.equal(plain({look,scale}),false)
  const slow=makeKeepUp({phone:true});slow.arrive();for(let i=0;i<4000;i++)slow.step(work(slow.at,true)*.006);assert.equal(plain(slow.at),true,JSON.stringify(slow.at))
})

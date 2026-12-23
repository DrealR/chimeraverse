import test from 'node:test'
import assert from 'node:assert/strict'
import {makeDoor,light,pace,lit8,ALL,FADE} from './door.mjs'
import {C} from './clash.mjs'
const run=(d,s,hz=60)=>{for(let i=0;i<s*hz;i++)d.step(1/hz);return d}

test('the place is lit in the first picture, and until you touch it only its clock stands still',()=>{
  for(const calm of [false,true])for(const s of [0,1/60,6]){const d=run(makeDoor({calm}),s);assert.equal(d.phase,'chalk');assert.ok(d.picture.front>ALL,'light from the furthest world is here');assert.equal(d.picture.veil,0);assert.equal(d.picture.ring,0);assert.equal(d.pace,0);assert.ok(d.done,'nothing of the door lies over the picture')}
})
test('a tap sends the ring a little way out and it comes back',()=>{
  const d=run(makeDoor(),1);d.hold(true);run(d,.4);assert.equal(d.phase,'opening');const most=d.picture.ring;assert.ok(most>20&&most<200,String(most));assert.ok(!d.done);d.hold(false);d.step(1/60);assert.equal(d.phase,'closing');assert.ok(d.picture.ring<most);run(d,1);assert.equal(d.phase,'chalk');assert.equal(d.picture.ring,0);assert.ok(d.done)
})
test('hold it a second and a half and the place is yours, at any frame rate, whatever you do next',()=>{
  for(const hz of [30,60,144]){const d=run(makeDoor(),1,hz);d.hold(true);let t=0;while(d.phase!=='yours'&&t<9){d.step(1/hz);t+=1/hz}assert.ok(t>1.3&&t<1.8,hz+' '+t);d.hold(false);run(d,5,hz);assert.equal(d.phase,'yours');run(d,60,hz);assert.ok(d.done)}
})
test('letting go and holding again never makes the light jump',()=>{
  const d=run(makeDoor(),1);let last=0,worst=0;for(let i=0;i<60*12;i++){d.hold(i%50<34&&i<400||i>500);d.step(1/60);const f=d.picture.ring;worst=Math.max(worst,Math.abs(f-last)-C*3/60);last=f}assert.ok(worst<=1e-6,String(worst))
})
test('the light is the realm clock times its own light speed, and the clock never runs faster than yours',()=>{
  let sum=0;for(let i=0;i<9000;i++){const t=(i+.5)/1000;sum+=pace(t)/1000;assert.ok(pace(t)<=1&&pace(t)>.05)}assert.ok(Math.abs(sum-light(9))<1e-5,sum+' '+light(9))
  const d=run(makeDoor(),1);d.hold(true);run(d,3);assert.ok(Math.abs(d.picture.ring-light(d.t)*C)<1e-6);assert.equal(lit8(99),255);assert.equal(lit8(-1),0)
})
test('the ring passes the street, then the towers, and is gone before it reaches the open sky',()=>{
  const when=m=>{let t=0;while(light(t)*C<m)t+=.01;return t};const a=[20,250,FADE].map(when);for(let i=1;i<a.length;i++)assert.ok(a[i]>a[i-1]+.3,a.join());assert.ok(a[2]<7,a.join())
  const d=run(makeDoor(),1);d.hold(true);run(d,a[2]+.2);assert.ok(d.done);assert.ok(ALL>57800)
})
test('skipping goes straight to yours without a hand on the pin',()=>{const d=run(makeDoor(),.5);d.skip();d.step(1/60);assert.equal(d.phase,'yours')})
test('the sound follows the light: silence while their time stands still, one swell, then the place, with no step in it',()=>{
  const d=run(makeDoor(),1);assert.deepEqual(d.sound,{chalk:0,dawn:0,real:0});d.hold(true);let was=d.sound,peak=0
  for(let i=0;i<60*70;i++){d.step(1/60);const s=d.sound;if(i>0)for(const k of ['dawn','real'])assert.ok(Math.abs(s[k]-was[k])<.12,k+' '+i+' '+(s[k]-was[k]));peak=Math.max(peak,s.dawn);was=s}
  assert.ok(peak>.95);assert.deepEqual(was,{chalk:0,dawn:0,real:1})
})
test('for people who want less motion the picture fades to the drawing and back, and nothing sweeps',()=>{
  const d=run(makeDoor({calm:true}),1);d.hold(true);run(d,2);assert.ok(d.done);let last=0;const go=(on,n)=>{d.peek(on);for(let i=0;i<n;i++){d.step(1/60);const p=d.picture;assert.ok(Math.abs(last-p.veil)<.03);assert.ok(on?p.veil>=last:p.veil<=last);assert.ok(p.front>ALL&&p.ring===0);last=p.veil}}
  go(true,60);assert.equal(last,1);assert.ok(!d.done);go(false,120);assert.equal(last,0);assert.ok(d.done)
})
test('later you can hold the pin to see the drawing, and it comes back',()=>{const d=run(makeDoor({open:true}),1);assert.ok(d.picture.front>=ALL);d.peek(true);run(d,2.5);assert.ok(d.picture.front<30);d.peek(false);run(d,9);assert.ok(d.picture.front>=ALL)})
test('a tick that is no length of time moves nothing: it cannot break the door or open it',()=>{
  for(const bad of [NaN,-10,-1/60,-Infinity,Infinity,undefined]){const d=run(makeDoor(),1),was=[d.t,d.idle,d.phase];d.step(bad);assert.deepEqual([d.t,d.idle,d.phase],was,String(bad));d.step(1/60);assert.equal(d.phase,'chalk',String(bad));d.hold(true);run(d,3);assert.equal(d.phase,'yours')}
})
test('the drawing sweeps in from the far sky and back out again: no one frame jumps the whole way',()=>{
  for(const hz of [30,60,144]){const d=run(makeDoor({open:true}),1,hz);let was=d.picture.front,worst=0;const go=(on,s)=>{d.peek(on);for(let i=0;i<s*hz;i++){d.step(1/hz);const f=d.picture.front;worst=Math.max(worst,Math.abs(f-was)*hz);was=f}}
    go(true,2.5);assert.ok(was<30);go(false,9);assert.ok(was>=ALL&&d.done);assert.ok(worst/60<2e4,hz+' '+worst/60)}
})
test('asking for the drawing before the place is yours does not wait for you inside',()=>{
  const d=run(makeDoor(),1);d.peek(true);assert.equal(d.peeking,false);d.hold(true);run(d,3);assert.equal(d.phase,'yours');assert.equal(d.peeking,false);assert.equal(d.picture.front,ALL*2,'the place, not the drawing');d.peek(true);assert.equal(d.peeking,true)
})
test('however fast the drawing is asked for, by a held key or a drummed one, nothing flashes more than three times in any second',()=>{
  // One flash is a change of a tenth or more and a change back. Watched at every depth from 30 m to the sky, as light.mjs mixes it.
  const mix=(front,reach)=>{const w=1.2+front*.07,u=Math.max(0,Math.min(1,(front-reach+w)/(2*w)));return u*u*(3-2*u)}
  for(const calm of [false,true])for(const hz of [30,60,144])for(const each of [1,2,3,4,6,8,11,15,20]){const d=run(makeDoor({open:true,calm}),1,hz),deep=calm?[0]:Array.from({length:40},(_,i)=>30*1.22**i),low=deep.map(()=>1),high=deep.map(()=>1),way=deep.map(()=>0),turns=deep.map(()=>[])
    for(let i=0;i<hz*6;i++){if(i%each===0)d.peek(!d.peeking);d.step(1/hz);const p=d.picture;deep.forEach((r,k)=>{const v=calm?1-p.veil:mix(p.front,r);low[k]=Math.min(low[k],v);high[k]=Math.max(high[k],v)
      if(way[k]<=0&&v-low[k]>=.1||way[k]>=0&&high[k]-v>=.1){way[k]=v-low[k]>=.1?1:-1;turns[k].push(i/hz);low[k]=high[k]=v}else if(way[k]>0)low[k]=high[k]=Math.max(high[k],v);else if(way[k]<0)low[k]=high[k]=Math.min(low[k],v)})}
    for(const [k,t] of turns.entries())for(let i=0;i+6<t.length;i++)assert.ok(t[i+6]-t[i]>=1,`calm ${calm}, ${hz} a second, asked every ${each}, at ${deep[k].toFixed()} m: seven turns in ${(t[i+6]-t[i]).toFixed(2)} s`)}
})
test('looking at the drawing, looking back and skipping the way in are heard as slides, never as steps',()=>{
  for(const hz of [30,60,144]){const watch=(d,does)=>{let was=d.sound,worst=0;does();for(let i=0;i<hz*2;i++){d.step(1/hz);const s=d.sound;for(const k in s)worst=Math.max(worst,Math.abs(s[k]-was[k])*hz/60);was=s}return worst}
    const d=run(makeDoor({open:true}),1,hz);for(const on of [true,false]){const w=watch(d,()=>d.peek(on));assert.ok(w<.12,`${hz}: looking ${on} steps by ${w}`)}assert.deepEqual(d.sound,{chalk:0,dawn:0,real:1})
    const s=run(makeDoor(),.5,hz),w=watch(s,()=>s.skip());assert.ok(w<.12,`${hz}: skipping steps by ${w}`)}
})

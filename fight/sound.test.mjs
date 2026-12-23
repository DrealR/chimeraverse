import test from 'node:test'
import assert from 'node:assert/strict'
import {voice,voices,tune,pitch,ringTime,hear,crowd,bed,doppler,RATE} from './sound.mjs'
import {arena} from './arena.mjs'
const power=(a,from=0,to=a.length)=>{let e=0;for(let i=from;i<to;i++)e+=a[i]*a[i];return e/(to-from)}
// Energy near a list of pitches, by direct correlation. Slow and plain.
const at=(a,hz)=>{let c=0,s=0;const n=Math.min(a.length,RATE);for(let i=0;i<n;i++){const w=2*Math.PI*hz*i/RATE;c+=a[i]*Math.cos(w);s+=a[i]*Math.sin(w)}return Math.hypot(c,s)/n}
const bright=a=>{let top=0,sum=0;for(let k=0;k<26;k++){const hz=60*1.23**k,e=at(a,hz)*hz**.5;top+=e*Math.log(hz);sum+=e}return Math.exp(top/sum)}
// How long until the sound stays under a twentieth of its loudest moment.
const lasts=a=>{const n=RATE*.02|0;let top=0,end=0;for(let i=0;i+n<a.length;i+=n)top=Math.max(top,power(a,i,i+n));for(let i=0;i+n<a.length;i+=n)if(power(a,i,i+n)>top/400)end=i;return end/RATE}
test('every voice is finite, loud enough, never clips and closes without a click',()=>{
  for(const name of voices)for(const mat of ['glass','stone']){const a=voice(name,{mat,energy:8e6,speed:220,blocks:300,tall:70},5);let top=0,sum=0;for(const x of a){assert.ok(Number.isFinite(x),name);top=Math.max(top,Math.abs(x));sum+=x}
    assert.ok(top<=.93&&top>.5,name+' peak '+top);assert.ok(Math.abs(sum/a.length)<.004,name+' leans');assert.ok(Math.abs(a.at(-1))<.002&&Math.abs(a[0])<.002,name+' edge')}
})
test('the same words make the same sound, and another seed makes a sibling',()=>{
  const a=voice('break',{mat:'glass'},7),b=voice('break',{mat:'glass'},7),c=voice('break',{mat:'glass'},8);assert.deepEqual(a,b);assert.notDeepEqual(a,c);assert.throws(()=>voice('nope'),RangeError)
})
test('you can tell what broke: glass is bright, stone is dark, bronze rings on after cedar stops',()=>{
  const s=m=>voice('break',{mat:m,speed:200},3);assert.ok(bright(s('glass'))>2*bright(s('stone')),bright(s('glass'))+' '+bright(s('stone')));assert.ok(bright(s('cedar'))<bright(s('glass')))
  assert.ok(lasts(s('bronze'))>1.4*lasts(s('cedar')),lasts(s('bronze'))+' '+lasts(s('cedar')))
  assert.ok(pitch('glass',.2)>pitch('stone',1));assert.ok(ringTime('bronze',400)>20*ringTime('cedar',400))
})
test('a bigger blast is deeper and lasts longer',()=>{
  const small=voice('boom',{energy:3e4},2),big=voice('boom',{energy:3e7},2);assert.ok(lasts(big)>lasts(small)*1.4);assert.ok(bright(big)<bright(small))
})
test('the flash comes first and the boom follows, one second for every 343 metres',()=>{
  const ear={x:[0,0,0],v:[0,0,0],right:[1,0,0]},h=hear({type:'shock',at:[343,0,0],energy:1e7},ear),near=hear({type:'shock',at:[20,0,0],energy:1e7},ear)
  assert.equal(h.late,1);assert.ok(near.gain>h.gain);assert.ok(near.dull>h.dull,'far sound is duller');assert.ok(h.side>.9);assert.equal(hear({type:'nothing',at:[0,0,0]},ear),null)
})
test('coming at you it rises, leaving it falls, and it stays a sound near the speed of sound',()=>{
  assert.ok(doppler(100)>1.3&&doppler(-100)<.8);assert.equal(doppler(0),1);assert.ok(doppler(5000)<=2.6&&doppler(-5000)>=.35)
  const ear={x:[0,0,0]},on=hear({type:'swing',at:[60,0,0],v:[-100,0,0],speed:100},ear),off=hear({type:'swing',at:[60,0,0],v:[100,0,0],speed:100},ear);assert.ok(on.play>1&&off.play<1)
})
test('ringing things lean to one key, and stone does not have to',()=>{
  for(const hz of [101,333,777,1500]){const n=12*Math.log2(tune(hz)/73.416);assert.ok(Math.abs(n-Math.round(n))<1e-9);assert.ok([0,3,5,7,10].includes(((Math.round(n)%12)+12)%12))}
  assert.equal(tune(100,0),100)
})
test('leaving the air: wind and city fade, the orbit chord arrives, with no step anywhere',()=>{
  const low=bed({height:0,speed:300}),high=bed({height:9000,speed:300});assert.ok(low.wind>.1&&high.wind<.001&&high.city<.001);assert.ok(low.orbit<.001&&high.orbit>.35);assert.ok(high.muffle<400&&low.muffle>15000)
  let last=null;for(let h=0;h<=9000;h+=5){const b=bed({height:h,speed:300});if(last)for(const k of ['wind','city','orbit','air'])assert.ok(Math.abs(b[k]-last[k])<.012,k+' at '+h);last=b}
})
test('fifty stones landing at once are one clatter, and big blows are never dropped for them',()=>{
  const ok=crowd();let n=0;for(let i=0;i<50;i++)n+=ok('land','stone',1+i*.001);assert.equal(n,1);assert.ok(ok('hit','',1.01));assert.ok(ok('boom','',1.02))
})
for(const whole of [false,true])test(`every event a real fight makes has a voice${whole?', and so does held light':''}`,()=>{
  const a=arena({seed:whole?6:4,minds:[true,true],whole}),seen=new Set(),ear={x:[0,60,0],v:[0,0,0],right:[1,0,0]};for(let i=0;i<120*(whole?40:12);i++){if(whole&&i%360===0)for(const f of a.s.f)f.charge=Math.max(f.charge,3e7);for(const e of a.step([null,null]).events){seen.add(e.type);const h=hear(e,ear);assert.ok(h,'silent: '+e.type);assert.ok(Object.entries(h).every(([k,v])=>k==='name'||Number.isFinite(v)),e.type+JSON.stringify(h))}}
  if(whole)assert.ok([...seen].some(t=>t.startsWith('seam-')),[...seen].join());assert.ok(seen.size>=10,[...seen].join())
})
test('an ear held tight hears less of the world, and as much of everything as of the next thing',()=>{
  const at={height:300,speed:300,scale:900},open=bed(at),held=bed({...at,keep:.25});for(const k of ['wind','city','orbit','engine'])assert.ok(open[k]>0&&Math.abs(held[k]-open[k]*.25)<1e-12,k);assert.deepEqual(bed({...at,keep:1}),open);assert.equal(held.muffle,open.muffle)
})

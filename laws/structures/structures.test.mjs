import test from 'node:test'
import assert from 'node:assert/strict'
import {STUFF,KINDS,AGES,most,stand,first,taper,SAIL,city,swing,track,cloud,sail} from './structures.mjs'
const near=(a,b,t=.03)=>assert.ok(Math.abs(a/b-1)<t,`${a} is not near ${b}`)
test('worked by hand: steel wire in a ring, a hanging bridge and a string',()=>{
  const s=1.8e9/7850;near(most('ring','steel'),s/9.81/2);near(most('bridge','steel'),s/9.81/2*8*.1/Math.sqrt(1+16*.01));near(most('harp','steel'),Math.sqrt(s/2)/40)
})
test('a sail that floats on sunlight weighs about a gram and a half a square metre, at any distance',()=>{near(SAIL,1.53e-3)})
test('a line to the sky: steel is hopeless, nanotube is not',()=>{
  assert.ok(taper('steel')>1e30);assert.ok(taper('nanotube')<10);assert.ok(taper('carbon')>1e5)
})
test('stronger for its weight always reaches further, and nothing reaches forever',()=>{
  const o=Object.keys(STUFF).sort((a,b)=>STUFF[a].pull/STUFF[a].dense-STUFF[b].pull/STUFF[b].dense)
  for(const k of ['ring','bridge','harp'])for(let i=1;i<o.length;i++)assert.ok(most(k,o[i])>most(k,o[i-1]),`${k} ${o[i]}`)
  for(const k of Object.keys(KINDS))for(const s of Object.keys(STUFF))assert.ok(Number.isFinite(most(k,s))&&most(k,s)>=0)
})
test('it stands up to its limit and comes down just past it, and says where it gives',()=>{
  for(const k of Object.keys(KINDS))for(const s of Object.keys(STUFF)){const m=most(k,s);if(!m)continue
    assert.equal(stand(k,m*.99,s).holds,true);const r=stand(k,m*1.01,s);assert.equal(r.holds,false);assert.ok(r.gives.length>3)}
})
test('each age keeps what the last one could build, and the big step is already in a lab',()=>{
  const names=Object.keys(AGES);for(const k of Object.keys(KINDS)){const s=names.map(a=>city(a).find(c=>c.kind===k).size);for(let i=1;i<s.length;i++)assert.ok(s[i]>=s[i-1],k)}
  const ring=a=>city(a).find(c=>c.kind==='ring').size
  assert.ok(ring('lab')>ring('now')*5);assert.ok(ring('far')<ring('lab')*1.5,'past the lab, stuff barely gets stronger: what is missing is size')
})
test('it says when a thing could first stand, and "not in this universe we know" when nothing holds it',()=>{
  assert.equal(first('ring',1000),'now');assert.equal(first('ring',1e6),'lab');assert.equal(first('tether',3.5786e7),'lab');assert.equal(first('ring',1e9),null)
})
test('the four ruled by something else, worked by hand',()=>{
  near(track(7800),7800**2/(6*9.81));near(cloud(20,5),3*20*288/(1.225*5));near(sail('steel'),1.53e-3/7850)
  near(swing(1),2.006);near(swing(1e12),5066);assert.ok(cloud(20,10)<cloud(20,5),'warmer lifts sooner')
})
test('nonsense is refused',()=>{for(const f of [()=>most('castle','steel'),()=>most('ring','cheese'),()=>stand('ring',-1,'steel'),()=>stand('ring',NaN,'steel'),()=>city('soon')])assert.throws(f,RangeError)})

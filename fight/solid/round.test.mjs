// Friends who drive the same way never drive inside each other, in a whole round of thirty.
// The same round without the rule has to show the fault, else this test would prove nothing.
import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games/games.mjs'
import {copy,back} from '../kept.mjs'

const play=(seed,apart)=>games({seed,many:30,show:true,own:{name:'A'},mediumRevision:1,contest:2,routing:1,walls:2,powers:2,wary:1,bed:1,apart})
const busy=f=>f.out||f.hold||f.heldBy.length
// how often two folded cars share one place, and the longest any two bodies do
function shared(seed,apart,seconds){
  const g=play(seed,apart),since=new Map();let cars=0,met=0,longest=0,n=0
  while(!g.result&&n<seconds*120){g.step();n++;if(n%6)continue
    const F=g.s.f,car=F.map((f,i)=>!f.out&&g.stats[i].morph?.car>.8)
    for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){const a=F[i],b=F[j];if(busy(a)||busy(b))continue
      const d=Math.hypot(b.x[0]-a.x[0],b.x[1]-a.x[1],b.x[2]-a.x[2]),k=i*30+j
      if(car[i]&&car[j]&&d<6){met++;if(d<1.8)cars++}
      if(d<1.2){since.set(k,(since.get(k)||0)+.05);longest=Math.max(longest,since.get(k))}else since.delete(k)}}
  return {cars,met,longest}}

test('without the rule two cars of one side drive inside each other, with it they never do',()=>{
  const old=shared(7,0,24),now=shared(7,1,24)
  assert.ok(old.cars>20,`the old round has to show the fault: ${old.cars}`)
  assert.ok(old.longest>1.5,`and for long enough to see: ${old.longest}`)
  assert.ok(now.met>20,`cars still drive close together: ${now.met}`)
  assert.equal(now.cars,0)
  assert.ok(now.longest<.6,`nobody stays inside anybody: ${now.longest}`)})

test('going back in time and playing on gives the same round to the last bit',()=>{
  const g=play(11,1);for(let n=0;n<900;n++)g.step()
  const kept=copy([g.a,g.s,g.step]),sum=()=>g.s.f.reduce((q,f)=>q+f.x[0]*3+f.x[1]*5+f.x[2]*7+f.v[0]+f.v[2],0)
  for(let n=0;n<240;n++)g.step();const first=sum();back(kept);for(let n=0;n<240;n++)g.step()
  assert.equal(sum(),first)})

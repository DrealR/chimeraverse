import assert from 'node:assert/strict'
import test from 'node:test'
import {makeMantle,distance,wrap} from './mantle.mjs'
const ritual=t=>({
 time:t, velocity:[4*Math.sin(t),0,7+Math.sin(4*t)],gravity:9.81,
 pole:{a:[-1.9,-1,-.62+.45*Math.sin(4*t)],b:[3.4+.8*Math.cos(3*t),-.94,-.62+.45*Math.sin(4*t)],r:.076},
 line:[[-.66,0,-.34],[.66,0,-.34]],back:[0,0,-1],
 core:{a:[0,.2,0],b:[0,-1.56,0],r:.31}
})
const clearance=(tail,p)=>{
 let low=Infinity
 for(const [a,b,r] of tail.strands()){
   for(let i=0;i<=20;i++)low=Math.min(low,distance(a.map((v,k)=>v+(b[k]-v)*i/20),p)-r)
 }
 return low
}
test('a staff through the resting pattern leaves a visible miss. Bending clears the whole hem',()=>{
 const pose=ritual(0),c=makeMantle(7)
 const virgin=[0,-1.01,-.62]
 assert.ok(distance(virgin,pose.pole)<0)
 const p=[...virgin];wrap(p,pose.pole,.16,[0,0,-1])
 assert.ok(distance(p,pose.pole)>.159)
 let worst=100,height=0
 for(let frame=0;frame<121;frame++){
   const q=ritual(frame/60)
   c.draw(q,1/60);worst=Math.min(worst,clearance(c,q.pole))
   for(const [a,b] of c.strands()){assert.ok(a.every(Number.isFinite));height=Math.min(height,b[1])}
 }
 assert.ok(worst>=-1e-5,'closest staff contact '+worst)
 assert.ok(height< -1.25&&height> -3.25,'hem height '+height)
})
test('seek to a saved cloth pose and play the same steps. Redrawing a pause spends no time',()=>{
 const c=makeMantle(5)
 for(let j=0;j<51;j++)c.draw(ritual(j/60),1/60)
 const at=c.save(),other=makeMantle(5)
 other.restore(structuredClone(at));c.draw(ritual(50/60),0)
 assert.deepEqual(c.save(),at)
 for(let j=51;j<=102;j++){c.draw(ritual(j/60),1/60);other.draw(ritual(j/60),1/60)}
 assert.deepEqual(other.save(),c.save())
 assert.notDeepEqual(c.save().now,at.now)
 assert.throws(()=>other.restore({...at,now:[NaN]}))
 assert.throws(()=>makeMantle(9).restore(at))
})

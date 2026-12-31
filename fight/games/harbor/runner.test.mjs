import {test} from 'node:test'
import assert from 'node:assert/strict'
import {arcStep,landingIn} from './runner.mjs'
import {can_plant} from './plant.rule.mjs'
test('no support outside the available travel or during the far half-cycle',()=>{
 for(let a=0;a<256;a++)for(let r=0;r<256;r++)assert.equal(can_plant(a,r),Number(a<=r&&a<128))
})
test('a planted ankle cancels travel in both stances and clears the other boot',()=>{
 for(const stride of [4.82,5.22,5.65]){
   const contacts=[0,0],lifts=[0,0]
   for(let i=0;i<1000;i++)for(let j=0;j<2;j++){
      const t=i/1000,q=arcStep(t*Math.PI*2,j,stride,.7)
      assert.ok(Math.abs(q.distance)<1.03&&q.raise>=0)
      if(q.down){
        contacts[j]++
        const m=t+.5*j
        assert.ok(Math.abs((m-Math.floor(m)-.5)*stride+q.distance)<1e-6)
        assert.equal(q.raise,0)
        assert.equal(arcStep(t*Math.PI*2,1-j,stride,.7).down,false)
      }else lifts[j]=Math.max(lifts[j],q.raise)
   }
   assert.ok(contacts.every(n=>n>230&&n<320))
   assert.ok(lifts.every(n=>n>.5))
 }
})

test('approach reads real streets, follows current travel, and leaves open water alone',()=>{
 const grid={X:48,Y:32,Z:48,cell:8,district:true,get:(x,y,z)=>x===24&&y===0&&z===24}
 const down=[0,-60,0]
 assert.ok(Math.abs(landingIn(grid,[1,22.05,1],down)-.2)<1e-8)
 assert.equal(landingIn(grid,[1,45,1],down),Infinity)
 assert.equal(landingIn(grid,[1,22,1],[0,20,0]),Infinity)
 assert.equal(landingIn(grid,[1,22,1],[60,-60,0]),Infinity)
 assert.ok(landingIn(grid,[-8,22.05,1],[60,-60,0])<.201)
 assert.equal(landingIn(grid,[1,22,9],down),Infinity)
 assert.equal(landingIn(grid,[1,-12,1],down),Infinity)
 assert.equal(landingIn(null,[1,22,1],down),Infinity)
})

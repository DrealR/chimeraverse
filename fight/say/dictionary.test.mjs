import test from 'node:test'
import assert from 'node:assert/strict'
import {ROOTS,VERBS,MARKS,readWords,spoken} from './words.mjs'
import {price,shape} from './law.mjs'
import {C,energyOf,body} from '../clash.mjs'
import {listen} from '../talk.mjs'

test('the 51,200 phrases that fit under one thumb all reach the same reader and have distinct paid shapes',t=>{
  const shapes=new Set(),f={charge:8e6}
  let count=0,high=0
  for(const root of ROOTS)for(const second of [null,...ROOTS])if(root!==second){
    for(const verb of VERBS)for(let m=0;m<64;m++){
      const key=[root,second,verb,...MARKS.filter((_,i)=>m&(1<<i))].filter(Boolean).join(' ')
      const sentence='say '+key,form=spoken(sentence,listen(sentence))
      assert.equal(form?.key,key)
      assert.equal(readWords(key)?.key,key)
      const cost=price(f,form)
      assert.ok(cost>0&&cost<=f.charge)
      assert.equal(price({charge:0},form),0)
      const E=cost*.94,p=shape(form,E)
      const stamp=[p.speed,p.mass,p.radius,p.life,p.count,p.span,p.gain,p.range,p.power.body,p.power.by,p.touch.by,p.power.share].join()
      assert.ok(!shapes.has(stamp),'duplicate for '+key)
      shapes.add(stamp)
      assert.ok(p.mass>0&&p.speed<C&&p.speed>0)
      const used=energyOf(body({mass:p.mass,v:[p.speed,0,0]}))
      assert.ok(used<=E)
      high=Math.max(high,used/E)
      count++
    }
  }
  assert.equal(count,51200)
  t.diagnostic(JSON.stringify({phrases:count,distinct:shapes.size,mostMotionPerJoule:high}))
})

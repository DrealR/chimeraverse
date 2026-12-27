import test from 'node:test'
import assert from 'node:assert/strict'
import {body,energyOf,velocity,C} from '../clash.mjs'
import {ROOTS,VERBS,MARKS,readWords} from './words.mjs'
import {price,shape,impulse,meeting,thinning,steam,unit} from './law.mjs'

const near=(u,v,e=1e-6)=>assert.ok(Math.abs(u-v)<=e,[u,v].join(' ≠ '))
test('every sentence changes a real property, even after putting its name and colour away',()=>{
  const found=new Set()
  for(const r of ROOTS)for(const v of VERBS)for(let mask=0;mask<64;mask++){
    const form=readWords([r,v,...MARKS.filter((_,i)=>mask&(1<<i))].join(' '))
    const p=shape(form,1e6)
    const signature=[p.speed,p.radius,p.life,p.count,p.mass,p.power.by,p.power.body,p.power.share,p.gain,p.span,p.range]
    assert.ok(!found.has(signature.join()),'duplicate physics for '+form.key)
    assert.ok(p.speed>0&&p.speed<C&&p.radius>0&&p.life>0&&p.mass>0&&p.count>=1&&p.count<=5)
    assert.ok(energyOf(body({mass:p.mass,v:[p.speed,0,0]}))<=1e6)
    found.add(signature.join())
  }
  assert.equal(found.size,5120)
})
test('only the speaker’s light buys size, soft is gentler and echoes fade',()=>{
  const loud=readWords('fire push'),soft=readWords('fire push soft'),wisp=readWords('zimm')
  const big=price({charge:4e7},loud),small=price({charge:2e6},loud)
  assert.ok(big>small&&shape(loud,big).radius>shape(loud,small).radius)
  assert.ok(price({charge:4e7},soft)<big)
  assert.ok(price({charge:4e7},wisp)<.01*big)
  assert.equal(price({charge:0},loud),0)
  const one=thinning(null,loud,0),two=thinning(one,loud,.6),three=thinning(two,loud,1.2)
  assert.ok(one.keep>two.keep&&two.keep>three.keep&&three.keep>0)
  assert.equal(thinning(three,soft,1.3).keep,1)
  assert.equal(thinning(three,loud,60).keep,1)
})
test('even fast, light and heavy bodies can gain at most the budget, in every direction',()=>{
  for(const speed of [0,60,450,1040,1199.99])for(const mass of [40,400,40000]){
    const f=body({mass,v:[speed,0,0]})
    for(const n of [[1,0,0],[-1,0,0],[0,0,1],unit([1,2,-7])])for(const E of [0,4,1500,8e6]){
      const k=impulse(f,n,E),to={mass,p:k.p}
      const gain=energyOf(to)-energyOf(f)
      assert.ok(gain<=E+.01&&k.work<=E&&k.lost>=0)
      near(k.work-k.lost,gain,.01)
      assert.ok(Math.hypot(...velocity(to))<C)
      assert.ok(energyOf({mass,p:n.map(v=>k.push*v)})<=E+.001)
    }
  }
})
test('heat and water meet by kilogram, in either order, with a survivor on either side',()=>{
  assert.deepEqual(steam(5.2e6,1),{joules:2.6e6,kilos:1})
  assert.deepEqual(steam(1.3e6,1),{joules:1.3e6,kilos:.5})
  const q=(root,E)=>({form:readWords(root),energy:E,...shape(readWords(root),E)})
  for(const [flame,tide,wins] of [[3e6,1e5,0],[1e5,3e6,1]]){
    const a=q('fire',flame),b=q('water',tide),m=meeting(a,b),n=meeting(b,a)
    assert.equal(m.steam,true)
    near(m.a,n.b)
    near(m.b,n.a)
    near(m.joules,m.kilos*2.6e6)
    assert.ok(m.kilos<=b.mass+1e-9)
    assert.equal(m.a<flame,wins===0)
    assert.equal(m.b<tide,wins===1)
    assert.ok(m.a>0&&m.a<=flame&&m.b>0&&m.b<=tide)
  }
})

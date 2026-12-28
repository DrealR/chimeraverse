import test from 'node:test'
import assert from 'node:assert/strict'
import {wings} from './wings.mjs'

test('both ends of the light still clear Mo Shift’s width and roof line on the street',()=>{
  const f=[{v:[0,0,0]}],stats=[{morph:{car:0}}],hand=new Map([['friend',{i:0,until:0}]])
  const show=wings(hand,f,false,stats),at=[[0,9,0]],x=[0,6.648,0],model=[{i:0,x,rig:'kestrel',pivot:.648}]
  const eye={eye:[0,9,9],r:[1,0,0],f:[0,0,-1]}
  function span(car){
    stats[0].morph.car=car
    const ink=[]
    show({glow:(a,b)=>ink.push(a,b)},at,eye,1/60,false,[],model)
    return [-1,1].map(side=>Math.max(...ink.filter(p=>p[0]*side>0).map(p=>p[1]-x[1])))
  }
  for(let i=0;i<60;i++)span(0)
  const low=span(0),middle=span(.5),high=span(1)
  for(let i=0;i<2;i++){
    assert.ok(high[i]>1.9&&high[i]<2.6,'above the roof but below a standing coat')
    assert.ok(low[i]<middle[i]&&middle[i]<high[i])
  }
  assert.deepEqual(span(0),low)
})

test('a hand from a restored street that went away before the first drawing casts no light at the origin',()=>{
  const places=new Map([['earlier',{i:0,until:0}]])
  const show=wings(places,[{v:[0,0,0]}])
  places.clear()
  const ink=[]
  for(let i=0;i<60;i++)show({glow:(...a)=>ink.push(a)},[[18,4,200]],{eye:[0,3,20],r:[1,0,0],f:[0,0,-1]},1/60,false)
  assert.equal(ink.length,0)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {axle} from '../games/harbor/suspension.mjs'
import {wings} from './wings.mjs'

test('when the suspension lowers the car, the hand and the warm light travel with its roof',()=>{
  const chassis=[59,9,-188],at=[chassis],eye={eye:[59,10,-179],r:[1,0,0],f:[0,0,-1]}
  const road={X:128,Z:128,cell:6,district:true,get:(x,y,z)=>y===0?1:0}
  const places=new Map([['friend',{i:0,until:0}]]),body=[{v:[0,0,0]}]
  const show=wings(places,body),ink=[],view={glow:(...g)=>ink.push(g)}
  const s=structuredClone({places,body,at,eye})
  function draw(car){
    const x=axle(road,chassis,car,.9),pivot=.9*(2.35*(1-car)+.72*car)
    const models=[{i:1,rig:'vesper',pivot,x:[-4,20,13]},{i:0,x,rig:'kestrel',pivot,angles:[0,0,0]}]
    const before=structuredClone(models),lamps=[]
    ink.length=0
    show(view,at,eye,1/60,false,lamps,models)
    assert.deepEqual(models,before)
    return {x,y:lamps[0].at[1],feet:Math.min(...ink.flatMap(([a,b])=>[a[1],b[1]]))}
  }
  for(let j=0;j<24;j++)draw(0)
  let prev=draw(0)
  for(let j=1;j<=30;j++){
    const step=draw(j/30)
    assert.ok(step.feet<prev.feet,'the root left the pilot’s standing height')
    assert.ok(step.y<prev.y)
    assert.ok(Math.abs(step.y-step.x[1]-.8)<1e-6)
    assert.ok(Math.abs(step.feet-step.x[1])<.4)
    prev=step
  }
  assert.deepEqual({places,body,at,eye},s)
  assert.ok(prev.y<chassis[1]-1)
})

test('a plate, a loose spar or another machine cannot carry somebody else’s light',()=>{
  const show=wings(new Map([['friend',{i:1,until:0}]]),[{}, {v:[0,0,0]}])
  const at=[[3,0,0],[4,5,6]],eye={eye:[0,0,19],r:[1,0,0],f:[0,0,-1]},lamps=[]
  show({glow(){}},at,eye,1/60,false,lamps,[{i:1,rush:{},x:[0,1,0]},{rig:'kestrel',x:[3,2,1]},{i:0,rig:'kestrel',pivot:1,x:[0,0,0]}])
  assert.deepEqual(lamps[0].at,[4,5.8,6])
})

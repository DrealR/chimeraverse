import test from 'node:test'
import assert from 'node:assert/strict'
import {crowns} from './names.mjs'

test('the little thread clears the raised helmet on Motor Row and comes down with the roof',()=>{
  const scale=.9,at=[0,0,0],project=([x,y])=>({x,y:y/10,w:21})
  const frame={eye:[0,2,21],width:960,height:600,project,
    people:[{i:3,name:'Mo Shift'}],at:[,,,at],bodies:[{i:3}],blocked:()=>false}
  let previous=0
  for(let n=0;n<=30;n++){
    const car=n/30,pivot=scale*(2.35*(1-car)+.72*car)
    const [label]=crowns({...frame,harbor:[{i:3,rig:'kestrel',pivot,x:at,scale}]})
    assert.ok(label)
    // At 30 px/m the crown of the upright helmet is 70 px above the
    // middle. Leave a clear gap even at the lower end of the thread.
    if(!n)assert.ok(label.tip[1]<230&&label.y<211,'the thread still crosses the helmet')
    if(n)assert.ok(label.y>=previous&&label.y-previous<3)
    if(n===30)assert.ok(label.y>245,'the name was left up at standing height')
    previous=label.y
  }
})

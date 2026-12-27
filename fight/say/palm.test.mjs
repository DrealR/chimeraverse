import test from 'node:test'
import assert from 'node:assert/strict'
import {drawWords} from './light.mjs'
import {street,advance} from './road.mjs'
import {gap} from './paths.mjs'
import {add} from './law.mjs'

test('the warm thread follows the animated guarding palm without moving the paid word',()=>{
  const a=street(),s=a.s
  advance(a,175,i=>[{say:i?null:'water push'},{guard:true}],'catch')
  advance(a,38,()=>[{}, {guard:true}])
  const q=s.say.air[0],before=structuredClone(q),at=add(s.f[1].x,[.1,.05,0])
  const paint=(palm,expected)=>{
    const strokes=[]
    drawWords({glow:(...line)=>strokes.push(line)},s.say,{puppets:[null,palm&&{at,palm}],eye:[25,71,9],lag:1,calm:true,phone:true})
    assert.ok(strokes.some(([a,b,,kind,r,g,c])=>!kind&&r>g&&g>c&&gap(a,q.x)<1e-6&&gap(b,expected)<1e-6),'no line to '+expected)
    assert.deepEqual(q,before)
  }
  for(const palm of [[-.7,.52,.39],[-.4,.66,.13]])paint(palm,add(at,palm))
  paint(null,q.hand)
})

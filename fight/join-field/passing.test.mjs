import test from 'node:test'
import assert from 'node:assert/strict'
import {crowns} from './names.mjs'

// At night, a tall coat passes straight between a pilot and their eye.
// Its feet and chest are well below the helmet's own keep-clear circle.
function shot(z) {
  return {
    width:960,height:590,eye:[0,0,0],blocked:()=>false,
    people:[{i:0,name:'Halo II'},{i:1,name:'Torch II'}],
    bodies:[{i:0},{i:1}],at:[[1,-10,112],[.2,-.4,z]],
    project:([x,y,w])=>({x:x/w*1.25,y:y/w*2,w}),
    harbor:[{i:0,x:[1,-10,112],rush:{}},{i:1,x:[.2,-.4,z],rush:{}}]
  }
}
test('a name beyond a passing coat clears the nearer chest as well as its face',()=>{
  const labels=crowns(shot(10))
  assert.equal(labels.length,2)
  const back=labels.find(p=>p.i===0),front=labels.find(p=>p.i===1)
  assert.ok(back.tip[0]>480&&back.tip[0]<490)
  assert.ok(back.tip[1]>327&&back.tip[1]<339)
  assert.ok(Math.abs(back.x-492)>back.width/2+47,'Halo II looks sewn on Torch II')
  assert.ok(Math.abs(back.x-back.tip[0])<130)
  assert.equal(front.x,front.tip[0])
  assert.equal(front.x,(.2/10*1.25+1)*960/2)
  assert.ok(front.y<170)
})
test('when the passing coat is clear, the far word belongs over its own tip',()=>{
  const street=shot(10)
  street.harbor[1].x[0]+=5
  const [back]=crowns(street)
  assert.equal(back.x,back.tip[0])
  assert.ok(back.tip[1]-back.y<21)
})

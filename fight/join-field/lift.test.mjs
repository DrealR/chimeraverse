import test from 'node:test'
import assert from 'node:assert/strict'
import {wings} from './wings.mjs'

// A fast field pilot can be a street away by the time the first
// light has finished lifting. Another player reaches for the same car.
function road(calm){
  const hands=new Map([['pilot',{i:0,until:0}]]),at=[[0,3,0]],bodies=[{v:[60,0,0]}]
  const show=wings(hands,bodies,calm),eye={eye:[0,4,25],r:[1,0,0],f:[0,0,-1]}
  function draw(){
    const heads=[],lamps=[]
    show({glow(a,b,w,t){if(t===8)heads.push(a)}},at,eye,1/60,false,lamps)
    assert.ok(heads.length<=1&&lamps.length<=1)
    return {head:heads[0],lamp:lamps[0]}
  }
  for(let k=0;k<65;k++)draw()
  hands.clear()
  const flight=[]
  for(let j=1;j<110;j++){
    at[0][0]=j
    if(j===8)hands.set('next',{i:0,until:0})
    flight.push(draw())
  }
  return flight
}
test('a second driver across the street cannot drag the rising light off its old path',()=>{
  const flight=road(false)
  for(let j=1;j<47;j++){
    const here=flight[j].head,last=flight[j-1].head
    assert.ok(here&&last&&here[1]>last[1],'the way out is still rising at '+j)
    assert.ok(Math.hypot(...here.map((v,k)=>v-last[k]))<1,'one step along the arc at '+j)
  }
  assert.ok(!flight.at(-1).head)
})
for(const calm of [false,true])test('the old warmth dies on the spot and the new warmth grows on the new car'+(calm?' in calm':'') ,()=>{
  const flight=road(calm)
  let old=13
  for(let j=0;j<16;j++){
    const {head,lamp}=flight[j]
    if(calm)assert.equal(head,undefined)
    assert.ok(lamp.at[0]===0&&lamp.power<old,'the release still fading at '+j)
    old=lamp.power
  }
  assert.ok(flight[39].lamp.power>0&&flight[39].lamp.at[0]===40)
  assert.ok(flight.at(-1).lamp.power>12.9&&flight.at(-1).lamp.at[0]===109)
})

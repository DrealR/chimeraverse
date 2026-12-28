import {test} from 'node:test'
import assert from 'node:assert/strict'
import {wings} from './wings.mjs'

// As in figure.test and ink.test, count a reversal after a tenth of
// full brightness. Check the source at the hand, even when the area
// covered on the screen would be much smaller than a ninth.
function bursts(values,hz){
  let lo=0,hi=0,way=0,most=0,left=0
  const turns=[]
  values.forEach((v,i)=>{
    lo=Math.min(lo,v);hi=Math.max(hi,v)
    if(way<=0&&v-lo>=.1){way=1;hi=v}
    else if(way>=0&&hi-v>=.1){way=-1;lo=v}
    else return
    turns.push(i)
    while(i-turns[left]>=hz)left++
    most=Math.max(most,Math.ceil((turns.length-left)/2))
  })
  return most
}
function repeat(hz,every,calm,reserve){
  const p={i:0,until:0},places=new Map(),bodies=[{v:[0,0,0]}]
  if(reserve)places.set('hand',p)
  const eye={eye:[0,4,11],r:[1,0,0],f:[0,0,-1]},at=[[0,4,0]]
  const show=wings(places,bodies,calm),heat=[],travel=[],crest=[]
  for(let k=0;k<4*hz;k++){
    const on=k>3*hz||Math.floor(k/every)%2===0
    if(reserve)p.until=on?0:9999
    else if(on)places.set('hand',p)
    else places.clear()
    const lamps=[]
    let head=0,tip=0
    show({glow(a,b,w,t,r,g,c){
      if(t===8)head=Math.max(head,r/2.92)
      if(t===9&&g>r&&Math.abs(g/c-1.68/1.31)<1e-6)tip=Math.max(tip,g/(1.68*.81))
    }},at,eye,1/hz,false,lamps)
    heat.push((lamps[0]?.power??0)/13)
    travel.push(head)
    crest.push(tip)
  }
  assert.ok(heat.at(-1)>.99,'a steady hand can still be seen')
  if(calm||reserve)assert.equal(Math.max(...travel),0)
  return [heat,travel,crest].map(list=>bursts(list,hz))
}

for(const calm of [true,false])for(const reserve of [true,false])
  test((calm?'a quiet':'a moving')+' view stays at three flashes or fewer during rapid '+(reserve?'returns':'changes of hand'),()=>{
    const worst=[0,0,0]
    for(const hz of [30,60,120]){
      for(const each of [1,2,3,4,5,7,8,10,12,13,15,16,18,19,20,22,24,26,30,35,40,45,48,55,60,70]){
        const n=repeat(hz,each,calm,reserve)
        for(let i=0;i<n.length;i++)worst[i]=Math.max(worst[i],n[i])
      }
    }
    console.log('Most changes of a tenth and back in a second, warmth / spark / tips',...worst)
    assert.ok(worst.every(x=>x<=3),worst.join(', '))
  })

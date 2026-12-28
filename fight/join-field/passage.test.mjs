import test from 'node:test'
import assert from 'node:assert/strict'
import {wings} from './wings.mjs'

function lens({calm=false,before=false,d=14}={}){
  const places=new Map(),p={i:0,until:0}
  if(before)places.set('friend',p)
  const at=[[1,5,0],[-4,12,6]],bodies=at.map(()=>({out:false,v:[-4,0,2]}))
  const eye={eye:[1,5,d],r:[1,0,0],f:[0,0,-1]},show=wings(places,bodies,calm)
  function frame(playing=false){
    const air=[],lamps=[]
    show({glow:(...a)=>air.push(a)},at,eye,1/60,playing,lamps)
    const stars=air.filter(q=>q[3]===8)
    return {air,lamps,stars,heat:lamps.reduce((k,q)=>k+q.power,0)}
  }
  const run=(n,hide)=>Array.from({length:n},()=>frame(hide))
  return {places,at,bodies,eye,frame,run,p,enter:()=>places.set('friend',p),leave:()=>places.clear()}
}
const one=s=>{
  assert.equal(s.stars.length,1,'one light joins the coat')
  return s.stars[0][0]
}
const height=s=>one(s)[1]-5
const fixed=s=>s.air.map(([a,b,w,t])=>[a,b,w,t])
const quiet=s=>!s.air.length&&!s.lamps.length

test('a first hand comes down from above and rises from the last place it held, even if the fighter keeps moving',()=>{
  const {enter,leave,frame,run,at,places,bodies,eye}=lens()
  assert.ok(quiet(frame()))
  enter()
  const old=structuredClone({at,places,bodies,eye}),fall=run(72)
  assert.ok(height(fall[12])>5&&height(fall[12])>height(fall[25]))
  assert.ok(height(fall[25])>height(fall[41])&&height(fall[41])>0)
  assert.ok(Math.abs(one(fall[12])[0]-one(fall[41])[0])>.25,'an arc, not a pole')
  const landed=fall.at(-1)
  assert.equal(landed.stars.length,0)
  assert.ok(landed.heat>0&&landed.heat<30)
  assert.ok(landed.air.length>=6)
  assert.deepEqual({at,places,bodies,eye},old)
  leave()
  at[0][0]+=60
  const rise=run(80)
  assert.ok(height(rise[11])<height(rise[25])&&height(rise[25])<height(rise[40]))
  for(const {air,stars} of rise){
    assert.ok(stars.length<=1&&air.length<=32)
    for(const [a,b] of air)assert.ok(Math.abs(a[0]-1)<8&&Math.abs(b[0]-1)<8)
  }
  assert.ok(quiet(rise.at(-1)))
})
test('a late view, an absent line and the return to watching do not stage another arrival',()=>{
  const {run,places,p}=lens({before:true})
  const lit=run(75)
  assert.ok(lit.every(s=>s.stars.length===0))
  const warm=lit.at(-1).heat
  assert.ok(warm>0)
  p.until=900
  const away=run(75)
  assert.ok(away.every(s=>s.stars.length===0))
  assert.ok(away.at(-1).heat<warm)
  p.until=0
  assert.ok(run(75).every(s=>s.stars.length===0))
  assert.ok(run(30,true).every(quiet))
  assert.ok(run(75).every(s=>s.stars.length===0))
  places.set('other',{i:1,until:0})
  const two=run(75)
  assert.equal(two.at(-1).lamps.length,2)
  assert.ok(two.at(-1).heat>warm)
  assert.ok(two.every(s=>s.stars.length<=1))
  for(const {power,at,color:[r,g,b]} of two.at(-1).lamps){
    assert.ok(power>0&&r>g&&g>b&&b>0)
    assert.ok(at.every(Number.isFinite))
  }
})
test('reduced motion is a fade in place, including the last light. Nothing passes across the lens',()=>{
  const {enter,leave,run,eye}=lens({calm:true})
  enter()
  const first=run(75)
  assert.ok(first[0].heat>0&&first[0].heat<first[5].heat&&first[5].heat<first.at(-1).heat)
  const body=fixed(first.at(-1))
  assert.ok(body.length)
  leave()
  const last=run(75)
  for(const s of [...first,...last]){
    assert.equal(s.stars.length,0)
    if(s.air.length)assert.deepEqual(fixed(s),body)
  }
  assert.ok(quiet(last.at(-1)))
  eye.eye[2]=1
  enter()
  assert.ok(run(40).every(quiet))
})
test('quick changes never stack travelling lights or show anything through the fighting lens',()=>{
  const {run,enter,leave}=lens({d:420})
  for(let n=0;n<36;n++){
    if(n%2)leave()
    else enter()
    for(const s of run(4)){
      assert.ok(s.air.length<=32&&s.stars.length<=1&&s.lamps.length<=1)
      for(const [a,b,w,k,r,g,c] of s.air)assert.ok(w>0&&[...a,...b,w,k,r,g,c].every(Number.isFinite))
    }
  }
  enter()
  assert.ok(height(run(26).at(-1))>45)
  assert.ok(run(66,true).every(quiet))
})

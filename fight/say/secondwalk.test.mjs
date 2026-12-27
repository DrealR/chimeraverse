import test from 'node:test'
import assert from 'node:assert/strict'
import {street,advance,near} from './road.mjs'
import {X,Z} from '../city.mjs'
import {drawWords} from './light.mjs'
import {wide} from '../size.mjs'

test('the default push cannot evade an echo by leaving out the verb',()=>{
  const a=street()
  for(const [n,t] of ['wind','wind push','viento','empuja viento'].entries()){
    const e=advance(a,1,()=>[{say:t}]).at(-1)
    assert.equal(e.echo,n>0)
    advance(a,50)
  }
})
test('a late catch still leaves a whole return trip, paid with the remainder',()=>{
  const a=street(),s=a.s
  s.f[0].x=[-40,70,0];s.f[1].x=[40,70,0]
  advance(a,270,i=>[{say:i?null:'wind push'},{guard:true}],'catch')
  const q=s.say.air[0]
  assert.equal(q.heldBy,1)
  const held=q.energy
  advance(a,92,()=>[{}, {guard:true}])
  const events=advance(a,270,()=>null,'hit')
  assert.ok(events.some(e=>e.part==='throw'&&e.by===1))
  assert.ok(events.some(e=>e.part==='hit'&&e.to===0&&e.energy<held))
})
test('a broad word can settle into a guard without losing all its width at once',()=>{
  const a=street(),s=a.s
  advance(a,180,i=>[{say:i?null:'water push wide'},{guard:true}],'catch')
  const q=s.say.air[0],r=q.radius
  const widths=()=>{
    const errors=[]
    drawWords({glow:(p,b,w)=>errors.push(w)},s.say,{eye:[-30,72,2]})
    return Math.max(...errors)
  }
  assert.ok(widths()>r)
  advance(a,28,()=>[{}, {guard:true}])
  assert.ok(widths()<r)
  assert.ok(q.hand?.every(Number.isFinite))
})
test('a small drawing budget cannot close a circle with three straight sides',()=>{
  const a=street()
  advance(a,42,i=>i?null:[{say:'fire hold'}])
  const q=a.s.say.air[0]
  const lines=[]
  drawWords({glow:(a,b,w,k)=>{if(!k)lines.push(Math.hypot(...a.map((v,i)=>v-b[i])))}},a.s.say,{eye:[-25,70,0],phone:true,calm:true})
  assert.ok(!lines.some(x=>x>q.radius*1.25))
})
const pane=(s,m=5)=>s.grid.set(X/2,35,Z/2,m)
test('a corner pane catches a diagonal even with both tick endpoints outside',()=>{
  const a=street(),s=a.s
  pane(s)
  advance(a,1,()=>[{say:'light push sharp'}])
  const q=s.say.air[0]
  q.age=.4;q.x=[-.19,71,1.7];q.dir=[Math.SQRT1_2,0,Math.SQRT1_2]
  const e=advance(a,1)
  assert.ok(e.some(e=>e.part==='wall'&&e.at[0]>=0&&e.at[2]<2))
})
test('a wide brush cannot tag a body through the unbroken pane',()=>{
  const a=street(),s=a.s
  pane(s)
  s.f[1].x=[2.8,71,1]
  s.f[0].x=[-15,70,1]
  s.f[0].charge=4e7
  const e=advance(a,90,i=>i?null:[{say:'wind push wide',aim:[1,0,0]}])
  assert.ok(e.some(e=>e.part==='wall'))
  assert.ok(e.every(e=>e.part!=='hit'))
  assert.equal(s.f[1].chips.length,0)
})
test('a friend gathering behind glass cannot drink a gift through it',()=>{
  const a=street(),s=a.s
  pane(s,1)
  s.f[0].side=s.f[1].side
  s.f[0].charge=4e7
  s.f[0].x=[-9,70,1];s.f[1].x=[2.4,71,1]
  const e=advance(a,70,i=>[{say:i?null:'light carry wide',aim:[1,0,0]},{gather:true}])
  assert.ok(!e.some(e=>e.part==='carry'))
  assert.equal(s.say.given,0)
})
test('a rival can see fire after a fifth of a second and answer with paid water, never on someone else’s controls',()=>{
  for(const human of [true,false]){
    const a=street(),s=a.s
    s.minds[1]=true
    // Lead the moving rival. Straight at their old position misses by five metres.
    const hand=i=>[{say:i?null:'fire push',aim:human?[1,0,0]:[1,.02,.15]},human?{}:null]
    const first=advance(a,23,hand)
    assert.ok(!first.some(e=>e.part==='speak'&&e.by===1))
    const more=advance(a,90,i=>hand(i+1))
    const reply=more.find(e=>e.part==='speak'&&e.by===1)
    if(human)assert.ok(!reply)
    else{
      assert.equal(reply?.key,'water push')
      assert.ok(s.say.paid>reply.energy&&s.f[1].charge<8e6)
      assert.ok(more.some(e=>e.part==='steam'))
    }
  }
})
test('an earlier meeting with water on the same tick saves the body behind it',()=>{
  const a=street(),s=a.s
  advance(a,1,()=>[{say:'fire push'},{say:'water push'}])
  const [fire,water]=s.say.air
  fire.x=[0,71,0];fire.dir=[1,0,0];fire.age=.35
  water.x=[fire.radius+water.radius+.05,71,0];water.dir=[-1,0,0];water.age=.35
  s.f[1].x=[fire.radius+wide(s.f[1])+.32,71,0]
  const e=advance(a,1)
  assert.ok(e.some(e=>e.part==='steam'))
  assert.equal(s.f[1].chips.length,0)
})
test('a poured beam has a paid amount of light distinct from its bright pressure',()=>{
  const a=street(),s=a.s
  advance(a,75,i=>i?null:[{say:'dark hide',aim:[1,0,0]}])
  const q=s.say.air[0],J=q.energy*.4
  const b={by:1,energy:J*2.4,paid:J,big:.3,from:[q.x[0]+6,q.x[1],0],dir:[-1,0,0],head:0,born:s.time,done:0}
  s.beams.push(b)
  const left=q.energy,heat=s.total.heat
  const e=advance(a,1).find(e=>e.part==='hide')
  near(e.energy,J)
  near(left-q.energy,J)
  near(s.total.heat-heat,J*2)
  near(b.paid,0)
  near(b.energy,0)
})
test('a rival stepping out of the way of a straight fire keeps their water',()=>{
  const a=street(),s=a.s
  s.minds[1]=true
  const e=advance(a,95,i=>[i?{}:{say:'fire push'},null])
  assert.ok(s.f[1].x[2]>10)
  assert.ok(!e.some(x=>x.by===1||x.part==='hit'))
})

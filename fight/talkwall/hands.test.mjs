// One DualSense. The sticks do the walking and looking. A friend still has
// priority on Give. Nothing teleports the reader to a wall in this test.
import test from 'node:test'
import assert from 'node:assert/strict'
import {visit} from '../twohands.mjs'
import {AT} from '../padmap.mjs'
import {SPARK} from './reader.mjs'
import {read} from './law.mjs'

test('from the first stones, a turn, a walk, a pause and D-pad up send one spark',async t=>{
  await visit('?open&you=reemy',p=>{
    const {g}=p,w=g.folks.wall,s=g.arena.s
    const pads=navigator.getGamepads
    let rx=0,ry=0
    navigator.getGamepads=()=>pads().map(d=>!d?d:{...d,axes:[d.axes[0],d.axes[1],rx,ry]})
    const pose=()=>[s.tick,...s.f[0].x,g.shot.yaw,g.shot.tilt].map(x=>+x.toFixed(3))
    p.tap(0)
    p.hold(60)
    t.diagnostic('first step '+pose())
    for(let i=0;i<150;i++){
      const d=Math.atan2(Math.sin(g.shot.yaw),Math.cos(g.shot.yaw))
      if(Math.abs(d)<.035)break
      rx=-Math.sign(d)*Math.min(.94,.27+1.6*Math.abs(d));p.hold(1)
    }
    rx=0;p.hold(15)
    t.diagnostic('looking north '+pose())
    assert.ok(Math.cos(g.shot.yaw)>.99)
    p.hold(88,['stick']);p.hold(10)
    t.diagnostic('end of walk '+pose())
    assert.ok(s.f[0].x[2]<-38)
    p.hold(80)
    t.diagnostic('at rest '+pose()+' '+JSON.stringify(w.state.reading))
    const r=w.state.reading
    assert.ok(r?.open)
    assert.equal(r.wall,0)
    const topic=()=>w.state.topics.find(a=>a.id===r.id)
    assert.ok(topic()?.print.cast[0].joints.length)
    const caption=()=>document.getElementById('caption').textContent
    const absent=/Nobody here to give light/
    p.hold(6,[AT.up]);p.hold(8)
    assert.equal(topic().spark,undefined)
    assert.doesNotMatch(caption(),absent)
    p.hold(46,[AT.up]);p.hold(10)
    t.diagnostic('gift '+JSON.stringify(w.state.reading)+' '+topic().lines.map(l=>l.role))
    assert.equal(topic().spark.sent,SPARK)
    for(const i of [0,1,2,3,4,5])assert.equal(read(w.state,i,s.tick)[0].id,r.id)
    const tick=topic().spark.tick
    p.hold(50,[AT.up]);p.hold(4)
    assert.equal(topic().spark.tick,tick)
    rx=1;p.hold(37);rx=0;p.hold(24)
    assert.equal(w.state.reading,null)
    p.hold(4,[AT.up]);assert.match(caption(),absent)
    // During a rewind there is no camera. The city must still know exactly
    // which strip the eyes were on and when the hand made its choice.
    const time=globalThis.chimeraTime,past=time.past,end=past.newest
    const home=s.atom.home,remaining=s.f[0].charge,print=topic().print
    past.to(r.since-1)
    assert.equal(w.state.reading?.open??null,null)
    past.to(r.open)
    assert.equal(w.state.reading?.id,r.id)
    assert.equal(w.state.reading.open,r.open)
    past.to(tick-1)
    assert.equal(topic()?.spark,undefined)
    assert.equal(w.state.reading.hold,tick-60)
    past.to(tick)
    assert.equal(topic()?.spark?.sent,SPARK)
    assert.deepEqual(topic().print,print)
    past.to(end)
    assert.equal(w.state.reading,null)
    assert.equal(topic()?.spark?.tick,tick)
    assert.equal(s.f[0].charge,remaining)
    assert.equal(s.atom.home,home)
    assert.equal(time.drift,0)
  },{pages:true,at:[0,-1]})
})

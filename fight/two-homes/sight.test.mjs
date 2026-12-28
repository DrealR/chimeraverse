// Ask from the eye, in the same local cells a visitor sees. Never trust a camera label.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createMatch,STEP} from './law.mjs'
import {makeCamera,boardPilot} from './camera.mjs'
import {localToGrid} from './spec.mjs'
import {projects,clear} from '../games/harbor/angles.mjs'
const minus=(a,b)=>a.map((x,i)=>x-b[i])
function view(s,frame,seat,aspect){
  const me=s.fighters[seat],p=s.planets[me.planet]
  for(const h of [.72,2.2,3.72]){
    const goal=me.worldPos.slice()
    goal[1]+=h
    const label=[s.tick,seat,me.zone,h,aspect].join('/')
    assert.ok(projects(frame,goal,aspect),'framing '+label)
    if(me.zone==='planet'){
      const solid=w=>{const xyz=localToGrid(...minus(w,p.top));return p.grid.inside(...xyz)&&p.grid.get(...xyz)!==0}
      assert.ok(clear(frame.eye,goal,solid),'wall '+label)
      assert.ok(!solid(frame.eye),'eye '+label)
    }
  }
}
test('see the whole pilot at birth and at the feet of both launch towers',()=>{
  const {s}=createMatch({seed:100,seat:0})
  for(const seat of [0,10,1,11,8,18]){
    const me=s.fighters[seat],p=s.planets[me.planet]
    for(const at of [me.localPos,[p.yardAt[0]+8,2,-4],[p.yardAt[0]-7,2,4]]){
      me.localPos=at.slice()
      me.worldPos=at.map((x,i)=>x+p.top[i])
      for(const aspect of [16/9,390/844]){
        const cam=makeCamera()
        for(let i=0;i<44;i++)view(s,cam.frame(s,1/60,{seat,aspect,drag:[i?29:0,0]}),seat,aspect)
      }
    }
  }
})
test('leaving overview to follow Wren puts the fighter back in frame immediately',()=>{
  const m=createMatch({seed:100}),c=makeCamera()
  c.setMode('overview')
  for(let i=0;i<8/STEP;i++)m.step()
  c.frame(m.s,1/60)
  c.setFollow(19)
  view(m.s,c.frame(m.s,1/60),19,16/9)
})
test('a climb, coast, landing and return to watch keep the actor visible',()=>{
  const m=createMatch({seed:100,seat:0}),c=makeCamera()
  for(let i=0;i<600;i++){
    for(let j=0;j<4;j++)m.step({seat:0,move:[0,i<60?1:i<100?-1:0,0],gather:i>=100,launch:i>=540})
    view(m.s,c.frame(m.s,1/30,{seat:0}),0,16/9)
  }
})

test('Watch and Play keep all thirty pilots, including a crossing from Cinder',()=>{
  for(const forever of [false,true]){
    const {s}=createMatch({seed:405,sky:405,forever}),c=makeCamera()
    const list=s.fighters,n=list.length
    assert.equal(n,forever?30:20)
    for(const f of list){
      c.setFollow(f.i)
      const frame=c.frame(s,STEP)
      assert.equal(frame.followId,f.i)
      assert.equal(boardPilot(list,f.side,f.i,frame.followId),f)
      assert.equal(boardPilot(list,f.side,f.i,undefined),f)
      assert.equal(boardPilot(list,f.side,f.i,f.side===1?0:10),f)
      assert.equal(boardPilot(list,-1,0,f.i),f)
      c.stepFollow(1)
      assert.equal(c.follow,(f.i+1)%n)
    }
    const last=list.at(-1)
    assert.equal(boardPilot(list,1,10,last.i),last)
    last.state='aboard'
    assert.equal(boardPilot(list,1,last.i,0),last)
    last.state='down'
    assert.equal(boardPilot(list,1,last.i,last.i),list[10])
    for(const f of list)if(f.side===1)f.state='down'
    assert.equal(boardPilot(list,1,last.i,0),null)
  }
})

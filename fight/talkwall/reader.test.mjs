import test from 'node:test'
import assert from 'node:assert/strict'
import {near} from '../skyline.mjs'
import {RATE} from '../past.mjs'
import {C} from '../clash.mjs'
import {WALLS} from './walls.mjs'
import {blank,read,step} from './law.mjs'
import {report} from './events.mjs'
import {aim,attend,DWELL,HOLD,SPARK} from './reader.mjs'

const grid=near('spark',4).grid,at=[-5,4.2,-21]
const f={i:0,name:'Reemy',x:at}
const eye=[-5,6,-34],camera={off:eye.map(x=>-x),W:1280,H:720,VP:[.94,0,0,0,0,1.65,0,0,0,0,0,-1,0,0,0,0]}
const reader=i=>({i,side:i,x:[-5,4.2,-44],name:i?'Oro':'Reemy',v:[0,0,0],p:[21,0,-32],charge:5e6,wasAct:null,down:0,giving:-1,within:-1})
const story=(tick,type)=>report({type,by:0,at},{grid,tick,f:[f]})
const source={id:'w',name:'Wick',eye:[-5,4,-30]}
const open=()=>step(blank(4),{tick:0,grid,voices:[source],stories:[story(0,'leap')]})
const gaze={by:0,wall:0,id:1}
const see=(q,tick,person=reader(0),look=gaze,options={})=>attend(q,{tick,grid,person,look,...options})
const stared=()=>see(see(open(),12).state,12+DWELL).state
const pressed=()=>see(stared(),13+DWELL,{...reader(0),wasAct:'give'}).state

test('the two lines have different places to look, and turning away, speed or a wall cancels the look',()=>{
  const q=open(),r=reader(0)
  assert.deepEqual(aim(q,46,grid,r,camera),gaze)
  const next=step(q,{tick:400,grid,voices:[source],stories:[story(400,'beam')]})
  assert.equal(read(next,0,420).length,2)
  const top={...camera,off:[5,-5,34]}
  const low={...camera,off:[5,-7,34]}
  assert.equal(aim(next,450,grid,r,top).id,1)
  assert.equal(aim(next,450,grid,r,low).id,2)
  for(const probe of [{...r,x:[-5,4.2,-21]},{...r,out:true},{...r,v:[14,0,0]},{...r,down:1},{...r,x:[-5,8,-55]}])
    assert.equal(aim(q,46,grid,probe,camera),null)
  assert.equal(aim(q,46,grid,r,{...camera,VP:camera.VP.map(n=>-n)}),null)
  const i=grid.at(69,3,48),saved=grid.cells[i]
  grid.cells[i]=6;assert.equal(aim(q,46,grid,r,camera),null);grid.cells[i]=saved
})
test('only a continuous look opens a line and any hand can turn away without paying',()=>{
  const q=open(),on=see(q,12).state
  assert.equal(on.reading.open,null)
  assert.equal(see(on,11+DWELL).state.reading.open,null)
  const away=see(on,11+DWELL,reader(0),null)
  assert.equal(away.state.reading,null)
  assert.equal(see(away.state,12+DWELL).state.reading.open,null)
  const opened=stared()
  assert.ok(opened.reading.open)
  for(const r of [reader(0),{...reader(0),wasAct:'give'}]){
    const x=see(opened,320,r,null)
    assert.equal(x.state.reading,null)
    assert.equal(x.payment,null)
  }
  assert.equal(see(opened,q.topics[0].gone).state.reading,null)
})
test('a spark is an explicit fresh offer, not an old held button, a tap, a friend’s share or a forced loan',()=>{
  const down={...reader(0),wasAct:'give'}
  const held=see(open(),3,down).state
  const old=see(held,10+DWELL,down).state
  assert.equal(see(old,13+DWELL+HOLD,down).payment,null)
  const ready=pressed()
  assert.equal(see(ready,12+DWELL+HOLD,down).payment,null)
  const released=see(ready,12+DWELL+HOLD).state
  assert.equal(see(released,15+DWELL+HOLD,down).payment,null)
  for(const part of [{charge:SPARK-1},{giving:1},{down:1},{guard:0},{hold:{}},{heldBy:[1]},{out:true},{x:at},{seam:true},{willing:false}]){
    assert.equal(see(ready,300,{...down,...part}).payment,null)
  }
  assert.equal(see(ready,300,down,gaze,{shared:true}).payment,null)
  assert.equal(see(ready,300,down,gaze,{busy:true}).payment,null)
  assert.equal(see(ready,300,down,gaze,{hasMate:true}).payment,null)
})
test('one paid spark reaches every street at the speed of light, with the same cost for either hand',()=>{
  for(const by of [0,1]){
    const p=reader(by),look={...gaze,by},a=see(open(),1,p,look)
    const b=see(a.state,DWELL+1,p,look),d={...p,wasAct:'give'}
    const c=see(b.state,DWELL+2,d,look)
    const tick=DWELL+HOLD+2,{state,payment}=see(c.state,tick,d,look)
    assert.ok(payment)
    assert.equal(payment.sent,SPARK)
    assert.equal(payment.charge+payment.home,p.charge)
    assert.equal(payment.arrived+payment.back,payment.sent)
    assert.equal(d.charge,p.charge)
    assert.equal(state.topics[0].spark.by,by)
    assert.equal(c.state.topics[0].spark,undefined)
    assert.equal(see(state,tick+100,d,look).payment,null)
    for(const [i,w] of WALLS.entries()){
      const distance=Math.hypot(...w.at.map((x,k)=>x-WALLS[0].at[k]))
      const when=tick+Math.ceil(distance*RATE/C)
      if(!w.high&&i!==0)assert.equal(read(state,i,when-1).length,0)
      assert.equal(read(state,i,when)[0].id,1)
      assert.equal(read(state,i,state.topics[0].gone).length,0)
    }
  }
})
test('no light is taken when a post is under attack, broken, far away or about to fade',()=>{
  const q=pressed(),key={...reader(0),wasAct:'give'},[t]=q.topics
  const guarded={...q,topics:[{...t,sheltered:true}]}
  assert.equal(see(guarded,300,key).payment,null)
  assert.equal(see(q,t.gone-20,key).payment,null)
  const i=WALLS[0].cells[0],saved=grid.cells[i]
  grid.cells[i]=0;const broken=see(q,300,key);grid.cells[i]=saved
  assert.equal(broken.payment,null);assert.equal(broken.state.reading,null)
})
test('A reader can finish the first topic while two more arrive',()=>{
  const start=stared()
  const next=step(start,{tick:400,grid,voices:[source],stories:[story(400,'beam')]})
  const more=step(next,{tick:800,grid,voices:[source],stories:[story(800,'hit')]})
  assert.equal(more.topics.length,3)
  assert.ok(read(more,0,800).some(t=>t.id===1))
  assert.equal(see(more,801).state.reading?.id,1)
  const away=see(more,810,reader(0),null).state
  assert.deepEqual(read(away,0,810).map(t=>t.id),[3,2])
})
test('a second gift cannot pull a carried story off a distant open wall',()=>{
  const t=open().topics[0],spark={tick:20,arrival:WALLS.map(()=>50)}
  const prev={...t,spark},next={...t,id:2,spark:{...spark,tick:81,arrival:WALLS.map(()=>110)}}
  const r={by:0,wall:1,id:t.id,since:51,open:147}
  const q={...blank(22),topics:[next,prev],reading:r}
  assert.deepEqual(read(q,1,175).map(t=>t.id),[2,1])
  assert.deepEqual(read({...q,reading:null},1,175).map(t=>t.id),[2])
  assert.equal(read(q,1,t.gone).length,0)
})
test('a stone over the words stops the offer even if the middle of the enamel is clear',()=>{
  const first=open()
  const two=step(first,{tick:400,grid,voices:[source],stories:[story(400,'beam')]})
  const p={...reader(0),x:[-5,6.2,-44],wasAct:'give'}
  const upper={by:0,id:two.topics[0].id,wall:0}
  const q={...two,reading:{...upper,since:404,open:500,down:true,hold:510}}
  const place=grid.at(69,4,47),saved=grid.cells[place]
  assert.ok(see(q,580,p,upper).payment)
  try{
    grid.cells[place]=5
    const result=see(q,580,p,upper)
    assert.ok(!result.payment)
    assert.equal(result.state.reading,null)
  }finally{grid.cells[place]=saved}
})

test('a planted fist winding up, a dodge or a stagger puts the story down before the next spark',()=>{
  const q=pressed(),atRest={move:null,next:null,dodge:null,rush:null,spear:null,reel:0}
  const hand={...reader(0),wasAct:'give',fist:atRest}
  assert.equal(see(q,300,hand).payment.sent,SPARK)
  for(const action of [{move:'jab',phase:'wind'},{next:'jab'},{dodge:{}},{rush:{}},{spear:{}},{reel:.2}]){
    const p={...hand,fist:{...atRest,...action}}
    assert.equal(aim(q,240,grid,p,camera),null,JSON.stringify(action))
    const away=see(q,300,p)
    assert.equal(away.state.reading,null)
    assert.equal(away.payment,null)
  }
})

test('the short reader needs a clear path at their own height, even with a high camera',()=>{
  const q=pressed(),p={...reader(0),x:[-5,2.55,-44],bulk:{at:.25},wasAct:'give'}
  const stone=grid.at(grid.X/2-3,1,grid.Z/2-23),before=grid.cells[stone]
  try{
    grid.cells[stone]=0
    assert.equal(see(q,300,p).payment?.sent,SPARK)
    grid.cells[stone]=1
    assert.equal(see(q,300,p).payment,null)
    assert.equal(aim(q,290,grid,p,camera),null)
    assert.deepEqual(aim(q,290,grid,reader(0),camera),gaze)
  }finally{grid.cells[stone]=before}
})

test('the street gives way to a piece in the hands and to light already being charged',()=>{
  const q=pressed(),p={...reader(0),wasAct:'give'}
  for(const pose of [{grip:{piece:{}}},{charging:true},{fist:{phase:'wind'}}]){
    const hand={...p,...pose}
    assert.equal(see(q,300,hand).payment,null)
    assert.equal(aim(q,280,grid,hand,camera),null)
  }
})

test('when a different hand looks later, the wall credits the right spark',()=>{
  const {state}=see(pressed(),300,{...reader(0),wasAct:'give'})
  assert.equal(state.reading.why,'sent')
  const look={...gaze,by:1},start=see(state,301,reader(1),look).state
  const next=see(start,301+DWELL,reader(1),look)
  assert.equal(next.state.reading.why,'carried')
  assert.equal(next.payment,null)
})

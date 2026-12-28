import test from 'node:test'
import assert from 'node:assert/strict'
import {railway,stops,SPACING,readWorks,pieces,fresh} from './route.mjs'
import {camera,platform} from './platform.mjs'
import {makeLine} from './visit.mjs'
test('one rail reaches all three builds, even if the rider changes their mind',()=>{
 const r=railway()
 assert.equal(r.x,-SPACING)
 assert.ok(!r.go(-1)&&!r.go(1.5)&&!r.go(3))
 r.go(2)
 for(let i=0;i<9;i++)r.tick(.05)
 const a=r.x
 assert.ok(a>-SPACING&&a<SPACING)
 r.go(1)
 assert.equal(r.x,a)
 for(let i=0;i<130;i++)r.tick(.05)
 assert.equal(r.x,0)
 assert.equal(r.rolling,false)
 r.go(2,true)
 assert.equal(r.x,SPACING)
})
test('progress counts only the six places at each stop',()=>{
 const malformed=[{},null,{bridge:-1,cistern:1,beacon:0},{bridge:NaN,cistern:1,beacon:0},{bridge:1,cistern:'2',beacon:0}]
 for(const data of malformed)assert.equal(readWorks(data),null)
 for(let x=0;x<256;x++)for(let y=0;y<256;y++){
   const model=readWorks({bridge:x,cistern:y,beacon:0})
   if(x>24||y>24)assert.equal(model,null)
   else assert.deepEqual(model,{bridge:Math.min(6,x),cistern:Math.min(6,y),beacon:0})
 }
 assert.equal(pieces(-1),0);assert.equal(pieces(null),0)
})
test('each plan changes its model without placing anything in the room',()=>{
 const counts=Object.freeze(fresh())
 for(let n=0;n<3;n++){
   const x=(n-1)*SPACING
   for(const aspect of [.46,.85,1.8,2.6]){
     const {eye,f,r}=camera(x,aspect)
     assert.ok(eye.every(Number.isFinite))
     assert.ok(Math.abs(f.reduce((s,k,i)=>s+k*r[i],0))<1e-10)
   }
   function count(preview,amount){
     let cubes=0,glows=0
     const view={cube(...v){assert.ok(v.every(Number.isFinite));cubes++},glow(...v){assert.ok(v.flat().every(Number.isFinite));glows++}}
     platform(view,{x,time:1,preview,counts:amount,small:true})
     assert.ok(cubes<1800&&glows<700)
     return [cubes,glows]
   }
   const wanted=count(n,counts)
   assert.notDeepEqual(wanted,count(-1,counts))
   assert.deepEqual(wanted,count(-1,{...counts,[stops[n].key]:6}))
   assert.deepEqual(counts,fresh())
 }
})

test('a teammate finishing the visible plan restores the live tally and keeps the seat free',()=>{
 const nodes=[],pauses=[],seat={seat:-1,queued:false,active:true}
 function node(tag){
   const element={tag,classList:{add(){},remove(){}},setAttribute(){},append(){},focus(){},addEventListener(){},showModal(){this.open=true},close(){this.open=false}}
   nodes.push(element)
   return element
 }
 const entry=node('div')
 const doc={getElementById:()=>entry,body:node('body'),head:node('head'),createElement:node}
 const by=text=>nodes.find(q=>q.textContent===text)
 const click=text=>by(text).onclick({stopPropagation(){}})
 let report,back
 const room=({change,backToLine})=>{
   report=change;back=backToLine
   return {show(){this.visible=true},hide(){this.visible=false},end(){}}
 }
 const train=makeLine({doc,arena:()=>seat,pause:x=>pauses.push(x),room})
 const ride=by('Ride the build train')
 seat.seat=2;train.draw(0)
 assert.equal(ride.hidden,true)
 seat.seat=-1;seat.queued=true;train.draw(0)
 assert.equal(ride.hidden,true)
 seat.queued=false;train.draw(0)
 assert.equal(ride.hidden,false)
 click('Ride the build train');click('Join & build')
 report({...fresh(),bridge:3},1);back()
 click('See the plan')
 assert.ok(by('Plan · 3 / 6 planks'))
 report({...fresh(),bridge:6},2)
 assert.ok(by('2 here · 6 / 6 planks'))
 assert.ok(by('See the plan').hidden)
 report({...fresh(),bridge:3},1)
 assert.ok(by('1 here · 3 / 6 planks'))
 assert.equal(by('See the plan').hidden,false)
 click('Leave room · tournament')
 assert.equal(train.open,false);assert.deepEqual(pauses,[true,false])
})

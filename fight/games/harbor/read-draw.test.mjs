import assert from 'node:assert/strict'
import test from 'node:test'
import {readDraw,sight} from './read-draw.mjs'
import {answer_beam} from './counter-rule/laws.mjs'
import {cases} from './counter-rule/cases.mjs'
const price=14e6
const pilot={pilot:'Breakwater',model:0}
function setup(p=pilot,known=(i,u)=>u){
  const me={i:0,side:0,x:[1,1,1],face:[1,0,0],target:1,heldBy:[],charge:price,guard:-1}
  const foe={i:1,side:1,x:[63,1,1],face:[-1,0,0],draw:{age:0},target:0}
  const s={f:[me,foe],phase:'fight',time:0}
  let wall=false,update=readDraw([p,{pilot:'Kestrel'}],x=>wall&&x===25,2,price,known)
  const beat=(n=1,who=-1)=>{
    let answer
    for(let j=0;j<n;j++){
      const old=Object.freeze({move:[0,0,1],target:1,power:null,stroke:'next'})
      const u=[old,old],before=JSON.stringify(s)
      update(s,u,who);assert.equal(JSON.stringify(s),before);assert.equal(u[1],old)
      answer=u[0];s.time+=1/120
    }
    return answer
  }
  return {me,foe,s,beat,setWall:w=>{wall=w}}
}
test('the three timing styles each wait before acting and only answer once',()=>{
 for(let style=0;style<3;style++){
   const q=setup({...pilot,model:style}),n=[15,20,26][style]
   q.me.charge+=style*1e6
   assert(!q.beat(n-1).answer)
   const a=q.beat()
   assert.equal(a.power,'beam');assert.equal(a.target,1);assert.equal(a.stroke,null)
   assert(!q.beat().answer);assert(!q.beat(260).answer)
 }
 for(let i=0;i<256;i++)for(let j=0;j<256;j++)assert.equal(answer_beam(i,j),cases.answer_beam(i,j))
})
test('loss of sight, a new gesture and a change of seat restart the count',()=>{
 const a=setup()
 a.beat(14);a.setWall(true);assert(!a.beat().answer);a.setWall(false)
 assert(!a.beat(14).answer);a.foe.draw={age:0}
 assert(!a.beat().answer);assert(!a.beat(13).answer);assert(!a.beat(1,0).answer)
 assert(!a.beat(14).answer);assert(a.beat().answer)
})
test('no pressure on the human or authored pilot, hand-built powers still pass through known',()=>{
 for(const p of [{pilot:'Deji'},{pilot:'Kestrel'}, {...pilot,own:true},{}]){
  const q=setup(p)
  assert(!q.beat(15).answer)
  q.me.seam={born:0};assert(!q.beat().brace)
 }
 let requests=0
 const q=setup(pilot,(i,u)=>{requests++;return {...u,power:null}})
 assert(!q.beat(15).answer);assert.equal(requests,1)
})
test('only the public gesture and the angle matter, never a future input or intended victim',()=>{
 const q=setup()
 Object.defineProperty(q.foe.draw,'at',{get(){throw Error('private intent')}})
 assert(q.beat(15).answer)
 for(const change of [o=>o.face=[1,0,0],o=>o.x[0]=201,o=>o.side=0,o=>o.out=true,o=>o.within=0,o=>o.draw=null]){
  const t=setup();change(t.foe);assert(!t.beat(15).answer)
 }
})
test('a crowded line or an occupied hand leaves the player alone',()=>{
 const q=setup()
 q.s.f.push({i:2,x:[31,4,1],side:0})
 assert(!q.beat(15).answer)
 for(const x of [{out:true},{within:0},{charge:price-1},{guard:.1},{step:{}},{hold:{}},{heldBy:[1]},{grip:{}},{act:{}},{down:.2},{upFrozen:true},{face:[-1,0,0]}]){
   const t=setup();Object.assign(t.me,x);assert(!t.beat(15).answer)
 }
})
test('maintain one response, brace in a lock, honor a takeover and let a spent hand leave',()=>{
 const a=setup()
 a.beat(15);a.me.draw={at:1,age:.02}
 assert.equal(a.beat().power,null);assert.equal(a.beat().stroke,null)
 a.me.draw=null;a.me.seam={born:a.s.time}
 assert(a.beat().brace);assert(!a.beat(1,0).brace)
 a.me.charge=1e5;assert(!a.beat().brace)
 a.me.charge=price;a.s.time=4;assert(!a.beat().brace)
})
test('the grid traversal sees slivers, negative directions, and a shared corner',()=>{
 const wall=(x,y,z)=>x===-1&&y===1
 for(const [a,b] of [[[-3,1,1],[3,3.01,1]],[[3,3.01,1],[-3,1,1]],[[0,1,1],[-4,1,1]]]){
   assert.equal(sight(a,b,wall,2),false)
 }
 assert.equal(sight([-4,-4,1],[4,4,1],wall,2),true)
 assert.equal(sight([1,1,1],[1,1,1],wall,2),true)
})

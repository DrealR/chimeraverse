import test from 'node:test'
import assert from 'node:assert/strict'
import {widen,capacity,sphereSet,uniforms} from './firmament.mjs'
import {createMatch} from './law.mjs'
import {skyFS} from '../light.mjs'
import {worlds} from '../voyage.mjs'
import {fakeGL} from '../fakepage.mjs'
import {makeView} from '../view.mjs'

test('a fifth world has its own shader slot. The station still uses four and so do ripples',()=>{
 assert.equal(widen(skyFS,4),skyFS)
 for(let n=5;n<=8;n++){
   const code=widen(skyFS,n)
   for(const key of ['uC','uW','uPole','uRingOn','uKb','uKx','uKc'])assert.ok(code.includes(key+'['+n+']'),key)
   assert.ok(code.includes('uKp['+(22*n)+']'))
   assert.ok(code.includes('uKq['+(22*n)+']'))
   assert.ok(code.includes('uWave[4]'))
   assert.ok(code.includes('i<'+n+';i++){ // the furthest world first'))
 }
 assert.throws(()=>widen('old',5))
 assert.throws(()=>widen(skyFS,9))
})
test('broken worlds keep the order of their own plates across sky batches',()=>{
 const world=ids=>{
   const row={uKb:new Float32Array(16)}
   if(!ids.includes(4))return row
   row.uKp=new Float32Array(4*22*4)
   row.uKx=new Float32Array(16)
   const i=ids.indexOf(4)
   row.uKb[i*4]=4
   row.uKp[i*22*4+12]=9
   return row
 }
 for(const ids of [[4,0,2,3,1],[1,0,3,2,4]]){
   const raw=uniforms(world,ids,[],[])
   const i=ids.indexOf(4)
   assert.equal(raw.uKb[i*4],4)
   assert.equal(raw.uKp[i*22*4+12],9)
   assert.equal(raw.uKx.length,20)
   assert.equal(raw.uKp.length,5*22*4)
 }
})
test('under a tight uniform budget the world underfoot always owns the last full slot',()=>{
 const m=createMatch({forever:true,atlas:true,sky:405,seed:405}),{s}=m
 const small={getParameter:()=>224},ample={getParameter:()=>1024}
 assert.equal(capacity(small,5),4)
 for(const p of s.planets){
   const cam={city:p.worldIndex,eye:p.top,planetIndex:p.index}
   for(const gpu of [small,ample]){
     const {slots,sky,extra,city}=sphereSet(gpu,s,cam,worlds)
     assert.equal(sky[city],p.spec)
     assert.equal(slots[p.index],city)
     assert.equal(sky.length+extra.length,s.planets.length)
     assert.ok(!extra.includes(p))
   }
 }
 assert.equal(worlds.length,4)
})

// The fifth world's shader is compiled after the opening sequence has ended.
// Exercise its first draw and a return trip with the game renderer.
test('Lantern Reach can draw the fifth sky, return to the four and come back',()=>{
 const {gl}=fakeGL(),sun=new Set(),centers=[],active=new Map()
 const get=gl.getProgramParameter,send=gl.uniform3fv
 let current
 gl.getProgramParameter=(p,k)=>{
   if(k===gl.ACTIVE_UNIFORMS)active.set(p,(active.get(p)??0)+1)
   return get(p,k)
 }
 gl.useProgram=p=>{current=p}
 gl.uniform3fv=(at,v)=>{
   if(at==='uSun')sun.add(current)
   if(at==='uC[0]')centers.push([current,v.length])
   send(at,v)
 }
 const canvas={getContext:()=>gl,width:640,height:360,clientWidth:640,clientHeight:360}
 const view=makeView(canvas,{phone:true})
 const {s}=createMatch({seed:405,sky:405,forever:true,atlas:true})
 const p=s.planets[1],eye=p.top.map((x,i)=>x+[0,80,120][i])
 const {sky}=sphereSet({getParameter:()=>1024},s,{eye,planetIndex:1,city:1},worlds)
 assert.equal(sky.length,5)
 for(const ws of [worlds,sky,sky,worlds,sky]){
   sun.clear()
   view.begin()
   view.draw({worlds:ws,eye,f:[0,0,-1],r:[1,0,0],fov:1,time:0,city:1,base:p.top,cut:true})
   assert.ok(sun.has(centers.at(-1)?.[0]),'each sky received daylight in its own frame')
 }
 assert.deepEqual(centers.map(([,len])=>len),[12,15,15,12,15])
 const [a,b,c,d,e]=centers.map(([owner])=>owner)
 assert.notEqual(a,b,'the fifth world needs a wider program')
 assert.equal(a,d,'the ordinary sky must return')
 assert.equal(b,c,'the crossing program must be reused')
 assert.equal(b,e,'the crossing must survive a return trip')
 assert.equal(active.get(b),1,'one layout lookup per compiled sky')
})

// The smooth-city worker can finish several frames after the landing. Its
// shadow atlas uses the city list, where the fifth slot does not exist.
// Exercise the stage, the camera handoff and the view together.
import {makeStage} from './stage.mjs'
test('land at Mothwake with a working city shadow, mine there and take the city view home',()=>{
 const {gl}=fakeGL(),read=gl.getParameter
 gl.getParameter=k=>k===gl.MAX_FRAGMENT_UNIFORM_VECTORS?1024:read(k)
 const canvas={getContext:()=>gl,width:640,height:360,clientWidth:640,clientHeight:360}
 const view=makeView(canvas,{phone:true}),stage=makeStage({phone:true,calm:true})
 const {s}=createMatch({seed:405,sky:405,forever:true,atlas:true})
 const prepared=[],painted=[],heard=[]
 let shown=false
 const town={
   hear(grid){heard.push(grid)},
   prepare({grid,world}){
     if(!grid){shown=false;return false}
     prepared.push(world)
     // This is the same sun target as city/join's shadow pass.
     assert.ok(worlds[world].top)
     return false
   },
   draw(){return false},moving(){}
 }
 view.smooth=town
 const paint=view.draw
 view.draw=opts=>{
   assert.equal(shown,false,'release captured city pieces before painting another world')
   painted.push(opts.worlds[opts.city])
   paint(opts)
 }
 const land=index=>{
   const p=s.planets[index]
   const eye=p.top.map((x,i)=>x+[0,28,56][i])
   const cam={eye,planetIndex:index,city:p.worldIndex,base:p.top,f:[0,0,-1],r:[1,0,0],fov:1}
   stage.draw(view,s,cam,1/60)
   assert.equal(view.smooth,town,'the city keeps its shadow painter')
   assert.equal(painted.at(-1),p.spec)
 }
 land(4)
 shown=true
 s.planets[4].dirty.add(17)
 land(4)
 land(3)
 land(2)
 assert.deepEqual(heard,[],'away edits stay with the visiting grid')
 assert.deepEqual(prepared,[])
 const original=view.draw
 view.draw=()=>{throw Error('interrupt landing')}
 assert.throws(()=>land(4),/interrupt landing/)
 view.draw=original
 assert.equal(view.smooth,town,'restore a city even after an interrupted landing')
 land(1);land(0)
 assert.deepEqual(prepared,[1,0],'home cities still have their original light')
})

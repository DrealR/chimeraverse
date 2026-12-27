// The light somebody gathers is as large as they are. Runs beside the game's files.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCharge,flat} from './charge.look.mjs'
import {FULL} from './arena.mjs'
const grid={cell:1,X:64,Y:40,Z:64,inside:()=>true,get:(i,j,k)=>j===0?1:0},body=(id,x)=>({id,x,glow:{bright:1,radius:2,far:8},lens:{bend:0},hush:0,music:{pulse:1}})
function run(k){const c=makeCharge({}),glows=[],pen={glow:(...a)=>glows.push(a),lamp(){},ring(){},bend(){}},x=[0,1+2.2*(k??1),0],s={charge:FULL,v:[0,0,0]},q={bodies:[body(0,x)],stones:[],bolts:[],cracks:[],music:{pulse:1},light:0}
  for(let n=0;n<60;n++){glows.length=0;c.draw(pen,q,{at:()=>x,door:()=>1,tint:()=>[1,1,1],time:n/60,eye:[0,3,-9],f:()=>s,grid,...(k?{size:()=>k}:{})})}return {glows,now:c.now,x}}
test('the threads and the ring on the ground go with the size, and at your own size nothing is changed',()=>{
  const a=run(),b=run(1);assert.deepEqual(b.glows,a.glows);assert.deepEqual(b.now.rings,a.now.rings)
  for(const k of [.2,3]){const c=run(k);assert.equal(c.glows.length,a.glows.length);assert.ok(Math.abs(c.now.rings[0].size/a.now.rings[0].size-k)<1e-9);c.glows.forEach((g,i)=>{for(let j=0;j<3;j++)assert.ok(Math.abs((g[0][j]-c.x[j])-k*(a.glows[i][0][j]-a.x[j]))<1e-9);assert.ok(Math.abs(g[2]-k*a.glows[i][2])<1e-12)})}
})
test('the skin of light is the same shape round a small body and a large one, seen from as many body lengths away',()=>{
  const eye=k=>({r:[1,0,0],u:[0,1,0],f:[0,0,1],off:[0,0,10*k]}),a=flat(eye(1),[0,0,0],null,[0,1,0])
  assert.deepEqual(flat(eye(1),[0,0,0],null,[0,1,0],1),a)
  for(const k of [.25,4]){const b=flat(eye(k),[0,0,0],null,[0,1,0],k);b.segments.forEach((v,i)=>assert.ok(Math.abs(v-a.segments[i])<1e-5));b.box.forEach((v,i)=>assert.ok(Math.abs(v-a.box[i])<1e-9));b.side.forEach((v,i)=>assert.ok(Math.abs(v-k*a.side[i])<1e-12));assert.ok(Math.abs(b.crown[1]-a.crown[1])<1e-9)}
})

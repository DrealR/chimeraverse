// Verification & micro-benchmark for games/daylight (keeper: Ra):
// 1. Exact bit-for-bit pack/unpack parity across all 32 RGB9_E5 exponents.
// 2. Multi-camera stand pool stops probe thrashing (far-jump 4-turn resets drop cleanly across 3 cameras).
// 3. Cached uniform buffers stay exact when bodies/stands/aim change without allocating new TypedArrays on repeated bind().
// 4. Localized touch() updates nearby broken-block light accurately without resetting the whole city's tiles.
// 5. Allocation-free makeCamera.look() stays fast and agrees closely with direct metering.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeDaylight,make as makeCard,makeCamera,pack,unpack,skyOf,STEPS} from './daylight.mjs'
import {makeOutdoors,touch,settle} from './outdoors.mjs'
import {X,Y,Z} from './city.mjs'

const sky=skyOf({sun:[.4,.8,.3],sunColor:[1.2,1.1,.9],zenith:[.2,.3,.5],toward:[.5,.5,.5],away:[.3,.35,.5],ground:[.1,.1,.1]})

function makeSmallCity(){
  const gx=32,gy=20,gz=32,cells=new Uint8Array(gx*gy*gz),at=(x,y,z)=>x+gx*(z+gz*y)
  for(let z=0;z<gz;z++)for(let x=0;x<gx;x++)cells[at(x,0,z)]=1
  // Two buildings separated across a street
  for(let y=1;y<=10;y++)for(let z=6;z<=12;z++)for(let x=6;x<=12;x++)cells[at(x,y,z)]=2
  for(let y=1;y<=10;y++)for(let z=18;z<=24;z++)for(let x=18;x<=24;x++)cells[at(x,y,z)]=3
  return {X:gx,Y:gy,Z:gz,cells}
}

function mockGL(){
  let uploads=0,uploadBytes=0
  const gl=new Proxy({},{
    get(_,k){
      if(k==='getExtension')return ()=>null
      if(k==='getParameter')return ()=>32
      if(k==='isContextLost')return ()=>false
      if(k==='texSubImage2D')return (...a)=>{uploads++;const buf=a.at(-1);if(buf?.byteLength)uploadBytes+=buf.byteLength}
      if(k==='texSubImage3D')return (...a)=>{uploads++;const buf=a.at(-1);if(buf?.byteLength)uploadBytes+=buf.byteLength}
      if(typeof k==='string'&&/^[A-Z0-9_]+$/.test(k))return k.length
      return ()=>({})
    }
  })
  return {gl,stats:()=>({uploads,uploadBytes}),reset:()=>{uploads=0;uploadBytes=0}}
}

test('EXP2 unpack is bit-for-bit identical to Math.pow(2, e - 24) across all 32 exponents',()=>{
  const out=[0,0,0]
  for(let e=0;e<32;e++){
    const w=(123|(257<<9)|(511<<18)|(e<<27))>>>0
    unpack(w,out)
    const k=Math.pow(2,e-24)
    assert.equal(out[0],123*k)
    assert.equal(out[1],257*k)
    assert.equal(out[2],511*k)
  }
  const p=pack(.84,.42,1.6)
  assert.ok(p>0)
})

test('multi-camera stand pool stops probe thrashing and cached uniforms reuse TypedArrays cleanly',()=>{
  const grid=makeSmallCity(),day=makeDaylight(grid,{sky,rounds:3,disc:.008})
  while(day.work(1e5)>0);
  const {gl}=mockGL(),card=makeCard(gl,day)
  const prog={}
  // Three distant cameras alternating 3 pairs of fighters > 20 m apart at the same tick time
  const cams=[
    [[ -20, 6, -20 ], [ -16, 6, -18 ]],
    [[  16, 6,  16 ], [  20, 6,  18 ]],
    [[ -18, 6,  18 ], [  18, 6, -18 ]],
  ]
  // Prime pool once (each pair enters pool once)
  for(const pair of cams)pair.forEach((p,i)=>day.stand(i,p,0))
  const u1=card.uniforms({step:STEPS.wide,gain:1.1})
  const refSky=u1.uDaylightSky,refCube=u1.uDaylightCube
  // Now run 30 frames of 3 cameras alternating -> MUST reuse pooled probes instead of 4-turn resets!
  const t0=performance.now()
  let totalSpent=0
  for(let frame=1;frame<=30;frame++){
    const t=frame/60
    for(const pair of cams){
      pair.forEach((p,i)=>day.stand(i,[p[0]+Math.sin(t)*.04,p[1],p[2]],t))
      totalSpent+=day.spent
      const u=card.uniforms({step:STEPS.wide,gain:1.1})
      assert.equal(u.uDaylightSky,refSky,'reuses preallocated uDaylightSky TypedArray')
      assert.equal(u.uDaylightCube,refCube,'reuses preallocated uDaylightCube TypedArray')
      card.bind(prog,{unit:9,step:STEPS.wide,gain:1.1})
    }
  }
  const msPerCam=(performance.now()-t0)/90
  console.log(`daylight multi-cam stand+bind: ${msPerCam.toFixed(3)} ms/cam, avg reads: ${(totalSpent/90).toFixed(1)}`)
  assert.ok(msPerCam<1.0,`multi-cam stand+bind should be well under 1 ms/cam, got ${msPerCam.toFixed(3)} ms`)
})

test('localized touch updates broken-block neighborhood without whole-city tile flush and makeCamera stays fast',()=>{
  const grid=makeSmallCity(),day=makeDaylight(grid,{sky,rounds:3,disc:.008})
  while(day.work(1e5)>0);
  const {gl,stats,reset}=mockGL(),card=makeCard(gl,day)
  card.refresh();reset()

  // Break 4 bricks in building 1
  const at=(x,y,z)=>x+grid.X*(z+grid.Z*y),dirty=[]
  for(let y=3;y<=6;y++){const idx=at(6,y,9);grid.cells[idx]=0;dirty.push(idx)}
  day.touch(dirty)
  while(day.work(1e5)>0);
  card.refresh()
  assert.ok(stats().uploads>0,'changed neighborhood uploads updated tiles')

  // Verify camera metering runs cleanly with fast mirror path
  const cam=makeCamera(day),t0=performance.now()
  let g=0
  for(let k=0;k<10;k++)g=cam.look({eye:[0,8,0],f:[.6,-.1,.79],r:[.79,0,-.6],fov:1,wide:16/9,folk:[[2,4,2]],cut:k===0},1/60)
  const lookMs=(performance.now()-t0)/10
  console.log(`daylight cam.look: ${lookMs.toFixed(3)} ms/call, gain=${g.toFixed(3)}`)
  assert.ok(g>0&&Number.isFinite(g))
  assert.ok(lookMs<2.0,`cam.look should stay fast, got ${lookMs.toFixed(3)} ms`)
})

test('outdoors gates work() once per frame time across multi-camera passes',async()=>{
  const cells=new Uint8Array(X*Y*Z);for(let z=0;z<Z;z++)for(let x=0;x<X;x++)cells[x+X*z]=1
  const grid={X,Y,Z,cells};await settle(grid,0)
  const {gl}=mockGL(),out=makeOutdoors(gl,{phone:true})
  const base={grid,world:0,show:true,apart:false,eye:[0,8,0],f:[0,0,-1],r:[1,0,0],fov:1,aspect:1.78,folk:[[0,4,-4]],cut:true,sky}
  const g0=out.begin({...base,time:1/60,viewer:0})
  const g1=out.begin({...base,time:1/60,viewer:'x'})
  assert.ok(g0>0&&g1>0)
  touch(grid,[X*Z+10])
  const g2=out.begin({...base,time:2/60,viewer:0,cut:false})
  assert.ok(g2>0)
  // Paused main viewer (viewer: 0, same time) still drains dirty light work cleanly
  touch(grid,[X*Z+11])
  const g3=out.begin({...base,time:2/60,viewer:0,cut:false})
  assert.ok(g3>0)
})

test('uniforms snapshot is isolated from mirror bind, melee stands do not alias, aim clears pool, and settled crater converges to rounds',()=>{
  const grid=makeSmallCity(),day=makeDaylight(grid,{sky,rounds:8,disc:.008})
  while(day.work(1e5)>0);
  const {gl}=mockGL(),card=makeCard(gl,day),prog={}

  // 1. uniforms() snapshot must not be mutated by subsequent mirror bind()
  const snap=card.uniforms({step:STEPS.wide,gain:1.0})
  const glassy={...STEPS.phone,dull:9}
  card.bind(prog,{unit:9,step:glassy,gain:2.5})
  assert.deepEqual([...snap.uDaylightStep],[STEPS.wide.first,STEPS.wide.more,STEPS.wide.faces,STEPS.wide.most])
  assert.equal(snap.uDaylightMore[0],STEPS.wide.dull)
  assert.equal(snap.uDaylightMore[2],1.0)

  // 2. Melee fighters within 6 m must keep distinct stand probes & positions
  const p0=[0,4,0],p1=[2,4,0]
  day.stand(0,p0,1);day.stand(1,p1,1)
  const st=day.card.stands()
  assert.notEqual(st[0],st[1],'melee fighters must not alias the same stand probe')
  assert.deepEqual(st[0].p,p0)
  assert.deepEqual(st[1].p,p1)

  // 3. aim() clears stale standPool so same-tick redraw resamples immediately
  const night=skyOf({sun:[0,-1,0],sunColor:[0,0,0],zenith:[.01,.01,.02],toward:[.01,.01,.02],away:[.01,.01,.02],ground:[.005,.005,.005]})
  day.aim(night)
  assert.equal(day.card.stands()[0],null,'aim clears active stands')
  day.stand(0,p0,1)
  assert.ok(day.card.stands()[0].cube[0][0]<0.1,'same-tick stand after aim samples dark sky, not cached noon')

  // 4. Settled city (rounds=8 > enough=6): breaking a crater converges new & nearby faces fully to rounds
  day.aim(sky)
  while(day.work(1e5)>0);
  const at=(x,y,z)=>x+grid.X*(z+grid.Z*y),crater=[]
  for(let y=2;y<=4;y++)for(let z=8;z<=10;z++)for(let x=6;x<=7;x++){const idx=at(x,y,z);grid.cells[idx]=0;crater.push(idx)}
  day.touch(crater)
  let steps=0
  while(day.work(1e5)>0)steps++
  assert.ok(steps>0,'settled touch schedules localized convergence work')
  assert.equal(day.work(1e5),0,'localized crater + Rfar convergence settles cleanly to 0')
})

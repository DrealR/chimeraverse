import test from 'node:test'
import assert from 'node:assert/strict'
import {read,shapes,blade,cut} from './stroke.mjs'
import {makeGrid,materials,count} from './law.mjs'

// Points are [x, y, seconds]; y points up.
const lerp=(a,b,t)=>a+(b-a)*t
function trace(corners,seconds=.4,per=14,{scale=1,dx=0,dy=0,shake=0}={}){
  const out=[],n=corners.length-1;let k=1
  const noise=()=>{k=(k*16807)%2147483647;return (k/2147483647-.5)*2*shake}
  for(let i=0;i<n;i++)for(let j=0;j<per;j++){const t=j/per;out.push([lerp(corners[i][0],corners[i+1][0],t),lerp(corners[i][1],corners[i+1][1],t)])}
  out.push(corners[n])
  return out.map(([x,y],i)=>[(x+noise())*scale+dx,(y+noise())*scale+dy,seconds*i/(out.length-1)])
}
const circle=Array.from({length:41},(_,i)=>[Math.cos(i/40*2*Math.PI),Math.sin(i/40*2*Math.PI)])
const draw={right:[[0,0],[1,0]],left:[[1,0],[0,0]],up:[[0,0],[0,1]],down:[[0,1],[0,0]],
  triangle:[[0,0],[.5,.9],[1,0],[0,0]],square:[[0,0],[0,1],[1,1],[1,0],[0,0]],circle,zed:[[0,1],[1,1],[0,0],[1,0]]}
const per=k=>k==='circle'?1:14

test('every shape is read as itself',()=>{for(const k in draw)assert.equal(read(trace(draw[k],.4,per(k))).shape,k)})
test('size, place and a shaky hand do not change the shape',()=>{
  for(const k in draw)for(const scale of [.05,1,900])for(const shake of [0,.018])
    assert.equal(read(trace(draw[k],.4,per(k),{scale,dx:3e3,dy:-70,shake})).shape,k,`${k} at ${scale} with shake ${shake}`)
})
test('a slow device and a fast one read the same shape and nearly the same speed',()=>{
  for(const k of ['right','triangle','square','zed']){
    const a=read(trace(draw[k],.4,5)),b=read(trace(draw[k],.4,120))
    assert.equal(a.shape,b.shape);assert.ok(Math.abs(a.speed/b.speed-1)<.02)
  }
})
test('a tap is a tap, and nonsense is refused',()=>{
  assert.equal(read([[4,4,0],[4,4,.05]]).shape,'tap')
  for(const bad of [null,[],[[0,0,0],[NaN,0,1]],[[0,0,1],[1,0,0]],[[0,0,0],[1,0]],'go'])assert.throws(()=>read(bad))
  assert.throws(()=>read(Array.from({length:5000},(_,i)=>[i,0,i])))
})
test('twice the speed carries four times the energy, and there is a ceiling',()=>{
  const slow=blade(read(trace(draw.right,.8))),fast=blade(read(trace(draw.right,.4)))
  assert.ok(Math.abs(fast.energy/slow.energy-4)<1e-6)
  assert.equal(blade(read(trace(draw.right,1e-4))).energy,blade(read(trace(draw.right,1e-5))).energy)
})
const wall=id=>{const g=makeGrid(48,32,8);for(let y=0;y<28;y++)for(let x=4;x<44;x++)for(let z=2;z<5;z++)g.set(x,y,z,id);return g}
test('the same shape drawn faster breaks more, and bronze holds where glass gives',()=>{
  const hit=(id,seconds)=>cut(wall(id),trace(draw.right,seconds)).broken
  assert.ok(hit(materials.glass.id,.25)>hit(materials.glass.id,1)*3)
  assert.ok(hit(materials.bronze.id,.25)<hit(materials.glass.id,.25))
})
test('the crack follows the blade in order, and no block is lost',()=>{
  const g=wall(materials.glass.id),n=count(g),r=cut(g,trace(draw.down,.3))
  assert.equal(count(g),n)
  for(let i=1;i<r.hits.length;i++)assert.ok(r.hits[i].at>=r.hits[i-1].at)
  assert.ok(r.hits[0].y>r.hits.at(-1).y)
})
test('the list of shapes is the list the reader can return',()=>assert.deepEqual([...shapes].sort(),['tap',...Object.keys(draw)].sort()))
// The same flick is the same blow in every direction.
const spun=(points,turn)=>points.map(([x,y,t])=>[x*Math.cos(turn)-y*Math.sin(turn),x*Math.sin(turn)+y*Math.cos(turn),t])
test('one flick carries one energy whichever way it points',()=>{
  const flat=blade(read([[0,0,0],[1,0,.11]])).energy
  for(let k=0;k<64;k++){const e=blade(read(spun([[0,0,0],[1,0,.11]],k*Math.PI/32))).energy;assert.ok(Math.abs(e/flat-1)<1e-9,`${(k*5.625).toFixed(1)} degrees gives ${(e/flat).toFixed(3)} times`)}
  assert.ok(Math.abs(blade(read([[0,0,0],[1,-1,.11]])).energy/flat-1)<1e-9)
})
test('a bent one-way cut keeps nearly the same energy when you turn it',()=>{
  const hook=trace([[0,0],[1,0],[1.3,.5]],.3),all=Array.from({length:32},(_,k)=>read(spun(hook,k*Math.PI/16)).speed)
  assert.ok(Math.max(...all)/Math.min(...all)<1.03,`${Math.max(...all)/Math.min(...all)}`)
})
test('straight cuts, loops and the zed keep the force they had',()=>{
  const was={right:2.5,left:2.5,up:2.5,down:2.5,triangle:7.648,square:10,circle:7.66,zed:8.536}
  for(const k in was)assert.ok(Math.abs(read(trace(draw[k],.4,per(k))).speed/was[k]-1)<.02,`${k} ${read(trace(draw[k],.4,per(k))).speed}`)
})
test('the longest scribble allowed is read inside one picture',()=>{
  const wild=Array.from({length:4096},(_,i)=>[Math.sin(i*2.399)*(1+i%7),Math.cos(i*2.399)*(1+i%5),i/1000]),best=Math.min(...[1,2,3,4,5].map(()=>{const t=process.cpuUsage().user;read(wild);return(process.cpuUsage().user-t)/1000}));assert.ok(!process.env.SPEED||best<60,`${best} ms of work`)
})
test('another chip, whose sine and cosine round the other way, reads the very same stroke',async()=>{
  const {sin,cos}=Math,off=f=>x=>{const v=f(x);return v+(v||1)*Number.EPSILON};let z=5;const r=()=>(z=z*1103515245+12345&0x7fffffff)/0x7fffffff
  const path=()=>{let x=0,y=0,t=0,a=r()*7;return Array.from({length:3+r()*20|0},()=>{a+=r()-.5;return [x+=r()*.4*(a%2-1),y+=r()*.4*(a%3-1),t+=r()*.02]})},all=Array.from({length:400},path)
  let other;try{Math.sin=off(sin);Math.cos=off(cos);other=await import('./stroke.mjs?chip')}finally{Math.sin=sin;Math.cos=cos}
  assert.equal(all.filter(p=>other.read(p).speed!==read(p).speed).length,0)
})

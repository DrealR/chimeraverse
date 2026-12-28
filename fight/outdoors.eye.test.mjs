// One picture must not change how bright another one is. Three cameras look at the same town: one in the open, one in a dark room.
import test from 'node:test'
import assert from 'node:assert/strict'
const HERE=`file://${process.env.COPY??new URL('.',import.meta.url).pathname}`,{makeOutdoors,dawn,settle}=await import(`${HERE}/outdoors.mjs`),{X,Y,Z}=await import(`${HERE}/city.mjs`)
// A graphics card that says yes to everything. What is tested here is the number the camera works out, not a pixel.
const card=()=>new Proxy({},{get:(o,k)=>k==='getExtension'?()=>null:k==='getParameter'?()=>16384:k==='getShaderParameter'||k==='getProgramParameter'?()=>true:k==='checkFramebufferStatus'?()=>1:k==='FRAMEBUFFER_COMPLETE'?1:k==='isContextLost'?()=>false:typeof k==='string'&&/^[A-Z0-9_]+$/.test(k)?k.length:()=>({})})
function build(){const cells=new Uint8Array(X*Y*Z),at=(x,y,z)=>x+X*(z+Z*y)
  for(let y=0;y<Y;y++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++){const room=x>=62&&x<=69&&z>=62&&z<=69&&y<=8,wall=room&&(x===62||x===69||z===62||z===69||y===8||y===0);if(y===0||wall)cells[at(x,y,z)]=1}
  return {X,Y,Z,cells}}
const sky={up:true,sun:[.4,.8,.3],sunColor:[1.2,1.1,.9],zenith:[.2,.3,.5],toward:[.5,.5,.5],away:[.3,.35,.5],ground:[.1,.1,.1]}
// Drawing one more picture also helps the town light along a little, so "the same" is within a fiftieth of a stop: nobody sees that.
// Every run gets a town of its own with its light finished before anybody looks, so one run leaves nothing behind for the next.
const town=async()=>{const g=build();dawn(g,0);await settle(g,0);return g}
const w=(x,y,z)=>[x*2-X,y*2,z*2-Z]
const run=async(others,frames=90)=>{const grid=await town(),out=makeOutdoors(card(),{phone:true}),g=[]
  const open={eye:w(80,5,80),f:[.6,-.1,.79],r:[.79,0,-.6]},dark={eye:w(65.5,4,65.5),f:[-1,0,0],r:[0,0,-1]}
  const shot=(v,time,cut,viewer)=>out.begin({grid,world:0,show:true,apart:false,...v,fov:1,aspect:1.78,folk:[],cut,time,sky,viewer})
  for(let n=0;n<frames;n++){const t=n/60;g.push(shot(open,t,n===0,0));for(const o of others)if(n%o.every===o.at)o.g=[...o.g??[],shot(o.dark?dark:open,t,true,o.name)]}
  return {g,others}}
const worst=g=>g.slice(2).reduce((m,v,i)=>Math.max(m,Math.abs(Math.log2(v/g[i+1]))),0)
test('the dark room really asks for another brightness',async()=>{const {others:[d]}=await run([{name:'x',dark:true,every:7,at:3}],24),{g}=await run([],24);assert.ok(Math.abs(Math.log2(d.g.at(-1)/g.at(-1)))>1,`${d.g.at(-1)} against ${g.at(-1)}`)})
test('a camera in a dark room leaves the main picture as bright as it was',async()=>{const alone=(await run([])).g,{g}=await run([{name:'x',dark:true,every:7,at:3},{name:'high',dark:false,every:5,at:1}])
  const off=Math.max(...g.map((v,i)=>Math.abs(Math.log2(v/alone[i]))));assert.ok(off<.02,`the main picture is off by ${off.toFixed(2)} stops`);assert.ok(worst(g)<.05,`one frame to the next jumps ${worst(g).toFixed(2)} stops`)})
test('the extra camera keeps its own brightness steady too',async()=>{const {others}=await run([{name:'x',dark:true,every:3,at:1},{name:'high',dark:false,every:3,at:2}]);for(const o of others)assert.ok(worst(o.g)<.05,`${o.name} jumps ${worst(o.g).toFixed(2)} stops`)})
test('a real cut is bright enough at once',async()=>{const grid=await town(),out=makeOutdoors(card(),{phone:true}),b={grid,world:0,show:true,apart:false,fov:1,aspect:1.78,folk:[],sky,cut:true,viewer:'x'}
  const a=out.begin({...b,eye:w(80,5,80),f:[.6,-.1,.79],r:[.79,0,-.6],time:0}),d=out.begin({...b,eye:w(65.5,4,65.5),f:[-1,0,0],r:[0,0,-1],time:1/60}),again=out.begin({...b,eye:w(65.5,4,65.5),f:[-1,0,0],r:[0,0,-1],time:2/60});assert.ok(Math.abs(Math.log2(d/a))>1);assert.ok(Math.abs(Math.log2(again/d))<.02)})

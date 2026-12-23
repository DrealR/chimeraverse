import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFlesh,ordered,interleave,weightOf,tiers} from './draw.mjs'
import {fakeGL} from '../fakepage.mjs'
import {makeView} from '../view.mjs'
import {worlds} from '../voyage.mjs'
import {city} from '../city.mjs'
import {grow,STRIDE} from './body.mjs'
import {makePuppet} from '../flesh.mjs'
import {wear} from '../arena.mjs'
const light=grow('aster',2)
// A card that draws nothing and counts what it is asked to draw.
function card(){const drawn=[],num=new Map(),gl={drawn,drawingBufferHeight:720,getProgramParameter:(p,k)=>k===face.ACTIVE_UNIFORMS?0:true,getShaderInfoLog:()=>'',getProgramInfoLog:()=>'',drawElements:(m,n)=>{drawn.push(n)}},face=new Proxy(gl,{get:(o,k)=>k in o?o[k]:/^[A-Z0-9_]+$/.test(k)?(num.has(k)||num.set(k,num.size+1),num.get(k)):/^create/.test(k)?()=>({}):()=>{}});return face}
const FULL=wear()

test('the view draws a person in four places, in order, hands over its own daylight, and takes its own program back after each',()=>{
  const {gl}=fakeGL(),calls=[];let bound=null;gl.useProgram=p=>{bound=p};gl.drawArrays=gl.drawArraysInstanced=()=>{assert.notEqual(bound,'person','the view drew with a program that is not its own, after '+calls.at(-1))}
  const canvas={clientWidth:640,clientHeight:360,width:640,height:360,getContext:()=>gl},view=makeView(canvas,{}),w=worlds[0],grid=city(w.seed,w.city),say=name=>{calls.push(name);bound='person'}
  const sun={},gave=f=>{let n=0;const was=gl.uniform3fv;gl.uniform3fv=(l,v)=>{n++;was(l,v)};f();gl.uniform3fv=was;return n}
  view.work(grid,1e9);const shot={eye:[0,60+w.top[1],40],f:[0,-.2,-1],r:[1,0,0],fov:1,time:20,city:0,grid,base:w.top,lamps:[],blur:0,cut:true}
  view.begin();view.cube(0,60,0,2,0,0,0,1,1,0,0,3);view.draw(shot);assert.deepEqual(calls,[],'a view without people is the view of before')
  view.flesh={begin:()=>calls.push('begin'),shade(E){assert.ok(E.uSun.length===3);say('shade')},draw(pass,...bags){const D=Object.assign({},...bags);assert.ok(D.uVP&&D.uOff,pass+' knows where to draw');assert.equal(D.uEmit,1,pass+' lets a power glow');sun[pass]=gave(()=>D.day('person',pass==='mirror'));say(pass)}}
  view.begin();view.cube(0,60,0,2,0,0,0,1,1,0,0,3);view.draw(shot);assert.deepEqual(calls,['begin','shade','mirror','main']);assert.ok(sun.main>0&&sun.mirror>0,'the light of this place is set on the program that draws a person')
})
test('drawing order keeps every triangle: closed skins first, then what has two sides',()=>{
  const o=ordered(light),key=(I,k)=>[I[k],I[k+1],I[k+2]].join(),bag=I=>{const c=new Map();for(let k=0;k<I.length;k+=3){const q=key(I,k);c.set(q,(c.get(q)??0)+1)}return c},A=bag(light.index),B=bag(o.index);assert.equal(o.all,light.index.length);assert.ok(o.one>0&&o.one<o.all&&o.one%3===0);assert.deepEqual([...B].sort(),[...A].sort())
})
test('what goes to the card is what was grown, byte for byte, and its size is told',()=>{
  const b=interleave(light),w=weightOf(light),I=new Int16Array(b),B=new Uint8Array(b),U=new Uint32Array(b);assert.equal(b.byteLength,light.count*STRIDE);assert.equal(w.bytes,b.byteLength+light.index.byteLength);assert.equal(w.triangles,light.index.length/3)
  for(const v of [0,7,light.count-1]){for(let k=0;k<4;k++){assert.equal(I[v*STRIDE/2+k],light.pos[v*4+k]);assert.equal(B[v*STRIDE+16+k],light.bone[v*4+k]);assert.equal(B[v*STRIDE+20+k],light.weight[v*4+k]);assert.equal(B[v*STRIDE+24+k],light.tag[v*4+k])}assert.equal(U[v*STRIDE/4+2],light.nor[v])}
})
test('the glow of a power being gathered reaches the picture',()=>{
  const gl=card(),flesh=makeFlesh(gl,{tier:'least'}),pup=makePuppet(0,FULL,'aster')
  flesh.begin();flesh.put({kind:'aster',at:[0,0,0],bones:pup.rig.bones,rig:pup.rig,health:new Float32Array(17).fill(1),glow:.5});assert.equal(flesh.list[0].glow,.5)
  flesh.put({kind:'aster',at:[0,0,0],bones:pup.rig.bones,rig:pup.rig,health:new Float32Array(17).fill(1),glow:NaN});assert.equal(flesh.list[1].glow,0)
})
test('nobody asked for draws nothing, two fighters are drawn in every pass, and far away they are light',()=>{
  const gl=card(),flesh=makeFlesh(gl,{tier:'least'}),pup=makePuppet(0,FULL,'aster'),one=at=>({kind:'aster',at,bones:pup.rig.bones,rig:pup.rig,health:new Float32Array(17).fill(1),glow:0}),D={uOff:[0,0,0],uVP:new Float32Array(16)}
  flesh.begin();for(const p of ['mirror','main'])flesh.draw(p,D);assert.equal(gl.drawn.length,0)
  flesh.put(one([0,0,9]));flesh.put(one([0,0,300]));flesh.shade({uSun:[0,1,0]});for(const p of ['mirror','main'])flesh.draw(p,D);assert.equal(gl.drawn.reduce((a,b)=>a+b)/3,flesh.stats.triangles);assert.equal(flesh.stats.triangles,light.index.length/3*4);assert.deepEqual(flesh.stats.levels,[2,2])
  flesh.begin();assert.equal(flesh.list.length,0);assert.throws(()=>makeFlesh(gl,{tier:'__proto__'}));assert.equal(tiers.length,3)
})
test('one fighter inside another shows only what rides on the back, never a second person in the same place',()=>{
  for(const kind of ['aster','oro']){const b=grow(kind,2),worn=b.parts.filter(p=>p.plate===7||p.plate===8).reduce((s,p)=>s+p.count,0),o=ordered(b);assert.ok(worn>0);assert.equal(o.all-o.worn,worn)
    const gl=card(),flesh=makeFlesh(gl,{tier:'least'}),pup=makePuppet(kind==='oro'?1:0,FULL,kind),put=bare=>flesh.put({kind,at:[0,0,0],bones:pup.rig.bones,rig:pup.rig,health:new Float32Array(17).fill(1),glow:0,bare})
    // far off, so every pass draws the same coarse body
    for(const pass of ['mirror','main']){flesh.begin();put(true);gl.drawn.length=0;flesh.draw(pass,{uOff:[0,0,900]});assert.deepEqual(gl.drawn,[worn],pass);flesh.begin();put(false);gl.drawn.length=0;flesh.draw(pass,{uOff:[0,0,900]});assert.equal(gl.drawn.reduce((a,c)=>a+c,0),b.index.length,pass)}}
})
test('made a piece at a time it is the same thing, no piece grows two bodies, and it waits for a card that is still busy',()=>{
  const gl=card(),put=[];let busy=5;Object.assign(gl,{flush(){},isContextLost:()=>false,getExtension:k=>k==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:'done?'}:null,getProgramParameter:(p,k)=>k==='done?'?--busy<0:k===gl.ACTIVE_UNIFORMS?0:(assert.ok(busy<0,'asked before it was ready'),true),bufferData:(t,d)=>{if(d instanceof ArrayBuffer)put.push(d.byteLength)}})
  const it=makeFlesh(gl,{tier:'phone',bake:()=>new Promise(()=>{}),sliced:true}),says=[];let made;for(let n=0;n<99&&!made;n++){const was=put.length,p=it.next();assert.ok(put.length-was<=1,'two bodies in one piece');if(p.done)made=p.value;else says.push(p.value)}
  assert.deepEqual(says,['compile',...Array(5).fill('pending'),'uniforms','uniforms','body','body']);assert.equal(put.length,2);assert.equal(typeof made.draw,'function');assert.equal(made.tier,'phone')
})
test('a machine that stays slow gets the simpler skin without a wait, with the same bodies, and the fine one back when it can',()=>{
  const gl=card(),made=[],put=[];let busy=-1,dark=0;Object.assign(gl,{flush(){},shaderSource:(h,s)=>made.push(s),getExtension:k=>k==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:'done?'}:null,getProgramParameter:(p,k)=>k==='done?'?--busy<0:k===gl.ACTIVE_UNIFORMS?0:(assert.ok(busy<0,'asked before it was ready'),true),bufferData:(t,d)=>{if(d instanceof ArrayBuffer)put.push(d.byteLength)},polygonOffset:()=>{dark++}})
  const flesh=makeFlesh(gl,{tier:'phone',bake:null}),pup=makePuppet(0,FULL,'aster'),show=()=>{flesh.begin();flesh.put({kind:'aster',at:[0,0,0],bones:pup.rig.bones,rig:pup.rig,health:new Float32Array(17).fill(1),glow:0});flesh.shade({uSun:[0,1,0]});for(const p of ['mirror','main'])flesh.draw(p,{uOff:[0,0,14]});return flesh.stats.triangles}
  const fine=show(),texts=made.length,sent=put.length;assert.equal(flesh.tier,'phone');assert.equal(dark,1)
  flesh.ease(true);busy=3;show();assert.equal(flesh.tier,'phone','drawn as before while the card is busy');for(let i=0;i<4;i++)show();assert.equal(flesh.tier,'least');assert.equal(made.length,texts+2);dark=0
  const plain=show();assert.ok(plain<fine*.55,`${fine} then ${plain} triangles`);assert.equal(dark,0,'no shadow of its own');assert.equal(put.length,sent,'no body is sent again')
  flesh.ease(false);assert.equal(show(),fine);assert.equal(flesh.tier,'phone');flesh.ease(true);show();assert.equal(flesh.tier,'least');assert.equal(made.length,texts+2,'made once')
})
test('a simpler skin that cannot be made leaves the fine one, and the simplest has nothing to give up',()=>{
  const gl=card();let ok=true;Object.assign(gl,{flush(){},getExtension:()=>null,getProgramParameter:(p,k)=>k===gl.ACTIVE_UNIFORMS?0:ok});const said=[],warn=console.warn;console.warn=(...a)=>said.push(a.join(' '))
  try{const flesh=makeFlesh(gl,{tier:'phone',bake:null});ok=false;flesh.ease(true);for(let i=0;i<9;i++)flesh.begin();assert.equal(flesh.tier,'phone');assert.equal(said.length,1)}finally{console.warn=warn}
  ok=true;const least=makeFlesh(gl,{tier:'least',bake:null});least.ease(true);least.begin();assert.equal(least.tier,'least');least.ease(false);least.begin();assert.equal(least.tier,'least')
})

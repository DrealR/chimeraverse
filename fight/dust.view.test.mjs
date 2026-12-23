// Dust in the last pass of the picture: the numbers the law keeps are the numbers the card is given, seen from the eye.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {fakeGL} from './fakepage.mjs'
import {makeView} from './view.mjs'
import {worlds} from './voyage.mjs'
import {city} from './city.mjs'
import {quadVS,lastFS} from './light.mjs'
import {glsl} from './presence.mjs'
function shot(dust){
  const {gl}=fakeGL(),got={};for(const k of ['uniform2fv','uniform3fv','uniform4fv']){const was=gl[k];gl[k]=(l,v)=>{was(l,v);got[l]=Array.from(v)}}
  const canvas={clientWidth:640,clientHeight:360,width:640,height:360,getContext:()=>gl},view=makeView(canvas,{}),w=worlds[0],grid=city(w.seed,w.city),eye=[4,60+w.top[1],40]
  view.work(grid,1e9);view.begin();view.draw({eye,f:[0,-.2,-1],r:[1,0,0],fov:1,time:20,city:0,grid,base:w.top,lamps:[],blur:0,cut:true,...(dust?{dust}:{})});return {got,name:n=>got[n]??got[n+'[0]'],top:w.top,eye}
}
const near=(a,b)=>a.forEach((v,i)=>assert.ok(Math.abs(v-b[i])<1e-3,`${a} and ${b}`))
test('a column of dust reaches the last pass where it stands, seen from the eye',()=>{
  const s=shot([{at:[3,10,-5],foot:7,tall:31,thick:.04,flow:2}]);near(s.name('uDust').slice(0,4),[3+s.top[0]-s.eye[0],10+s.top[1]-s.eye[1],-5+s.top[2]-s.eye[2],7]);near(s.name('uDustUp').slice(0,2),[31,.04]);near(s.name('uDust').slice(4),[0,0,0,0]);assert.ok(s.name('uDustC').every(v=>v>0),'dust is lit by the day')
})
test('no dust, nothing to work out; and never more than two columns',()=>{
  assert.ok(shot().name('uDust').every(v=>v===0));const s=shot([1,2,3].map(k=>({at:[k,0,0],foot:k,tall:9,thick:.1})));assert.equal(s.name('uDust').length,8);assert.equal(s.name('uDust')[7],2)
})
test('the last pass reads the law\'s own dust, and a real card takes it',async t=>{
  assert.ok(lastFS.includes(glsl.slice(glsl.indexOf('float presence_dust'),glsl.lastIndexOf('}')+1)),'one dust, not two');let browser=null;try{browser=await createRequire(import.meta.url)('playwright').chromium.launch({args:['--mute-audio']})}catch{}if(!browser)return t.skip('no browser here')
  try{const p=await browser.newPage(),said=await p.evaluate(([vs,fs])=>{const gl=document.createElement('canvas').getContext('webgl2'),p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))return gl.getShaderInfoLog(h);gl.attachShader(p,h)}gl.linkProgram(p);return gl.getProgramParameter(p,gl.LINK_STATUS)?(gl.getUniformLocation(p,'uDust')?'':'the dust is not used'):gl.getProgramInfoLog(p)},[quadVS,lastFS]);assert.equal(said,'')}finally{await browser.close()}
})
// One flat colour in the round is a hole in the picture, not dust (seen in a fight dragged through a street). The law says how much there is, the lumps only say where in it.
test('dust hangs in lumps, lit from the side the sun is on, and there is as much of it as the law says',()=>{
  const at=lastFS.indexOf('presence_dust(uDust[i]'),line=lastFS.slice(at,lastFS.indexOf('}}',at));assert.match(line,/pow\(thru,lump\)/);assert.match(line,/uSun/)
  const [,least,more]=lastFS.match(/lump=([\d.]+)\+([\d.]+)\*/).map(Number);assert.ok(Math.abs(least+more*.5-1)<1e-9,'the lumps make one on average');assert.ok(least>0,'and nowhere is there none')
})

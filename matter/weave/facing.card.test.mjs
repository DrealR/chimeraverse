// Which way a wall faces has to arrive. The closer picture keeps it as one number beside three others. Lives in matter/weave/ once it is laid out.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
import {head,oct} from './march.mjs'
let browser=null;try{browser=await createRequire(import.meta.url)('playwright').chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})}catch{}
const skip=!browser&&'no browser here';test.after(()=>browser?.close())
const WAYS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1],[.6,.64,-.48],[-.36,.48,.8]]
// Writes four numbers the way the city does, reads them the way the light does. Hands back the numbers and the direction.
const there=async()=>{const page=await browser.newPage();try{return await page.evaluate(({head,oct,WAYS})=>{
  const gl=document.createElement('canvas').getContext('webgl2');gl.getExtension('EXT_color_buffer_float')
  const make=fs=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4(vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.,0,1);}'],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);return p}
  const store=(inside,format,type)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,inside,1,1,0,format,type,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return {t,f}}
  const facts=store(gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT),seen=store(gl.RGBA32F,gl.RGBA,gl.FLOAT);gl.viewport(0,0,1,1)
  const write=make(head+oct+'uniform vec3 uN;layout(location=0)out uvec4 oG;void main(){oG=uvec4(11u,packN(uN),33u,44u);}'),read=make(head+oct+'uniform highp usampler2D uG;layout(location=0)out vec4 oC;void main(){oC=vec4(openN(texelFetch(uG,ivec2(0),0).y),1.);}')
  return WAYS.map(n=>{gl.bindFramebuffer(gl.FRAMEBUFFER,facts.f);gl.useProgram(write);gl.uniform3fv(gl.getUniformLocation(write,'uN'),n);gl.drawArrays(gl.TRIANGLES,0,3);const g=new Uint32Array(4);gl.readPixels(0,0,1,1,gl.RGBA_INTEGER,gl.UNSIGNED_INT,g)
    gl.bindFramebuffer(gl.FRAMEBUFFER,seen.f);gl.bindTexture(gl.TEXTURE_2D,facts.t);gl.useProgram(read);gl.drawArrays(gl.TRIANGLES,0,3);const o=new Float32Array(4);gl.readPixels(0,0,1,1,gl.RGBA,gl.FLOAT,o);return {n,beside:[g[0],g[2],g[3]],back:[o[0],o[1],o[2]]}})
},{head,oct,WAYS})}finally{await page.close()}}
test('the way a wall faces arrives on a real card, and so do the three numbers kept beside it',{skip},async()=>{
  for(const {n,beside,back} of await there()){assert.deepEqual(beside,[11,33,44],'beside '+n);n.forEach((v,k)=>assert.ok(Math.abs(v-back[k])<2e-4,`${n} came back as ${back.map(x=>x.toFixed(3))}`))}
})
test('no picture asks the card to pack for it: one browser spills that number over its neighbours',()=>assert.doesNotMatch(oct,/\bpackSnorm2x16\(/))

import test from 'node:test'
import assert from 'node:assert/strict'
import {baker,answer} from './bake.mjs'
import {makeFlesh} from './draw.mjs'
import {grow} from './body.mjs'
import {makePuppet} from '../flesh.mjs'
import {wear} from '../arena.mjs'
const FULL=wear(),tick=()=>new Promise(r=>setTimeout(r,0))
// A helper that does its work on the same thread, one turn later, through a copy, as a real one would.
const helper=(o={})=>class{constructor(url,how){Object.assign(this,{url:String(url),how,asked:0});helper.last=this}postMessage(m){this.asked++;if(o.dead)return void setTimeout(()=>this.onerror?.({preventDefault(){}}),0);setTimeout(()=>this.onmessage?.({data:structuredClone(answer(m))}),0)}terminate(){this.gone=true}}
function card(){const num=new Map(),gl={drawingBufferHeight:720,getProgramParameter:(p,k)=>k===face.ACTIVE_UNIFORMS?0:true,getShaderInfoLog:()=>'',getProgramInfoLog:()=>''},face=new Proxy(gl,{get:(o,k)=>k in o?o[k]:/^[A-Z0-9_]+$/.test(k)?(num.has(k)||num.set(k,num.size+1),num.get(k)):/^create/.test(k)?()=>({}):()=>{}});return face}
const seen=(flesh,kind,z=2)=>{const pup=makePuppet(kind==='oro'?1:0,FULL,kind);flesh.begin();flesh.put({kind,at:[0,0,z],bones:pup.rig.bones,rig:pup.rig,health:new Float32Array(17).fill(1),glow:0});flesh.shade({uSun:[0,1,0]});flesh.draw('main',{uOff:[0,0,0],uVP:new Float32Array([1,0,0,0,0,1.8,0,0,0,0,1,0,0,0,0,1])});return flesh.stats.triangles}
const size=(kind,l)=>grow(kind,l).index.length/3

test('without a helper there is no baker, and a body is grown where it is asked for',()=>assert.equal(baker({Worker:undefined}),null))

test('a body made by the helper is the same body, number for number',async()=>{
  const b=await baker({Worker:helper()})('aster',2),a=grow('aster',2);assert.equal(b.count,a.count);for(const k of ['pos','nor','tan','bone','weight','tag','index'])assert.deepEqual(b[k],a[k],k);assert.deepEqual(b.parts,a.parts);assert.equal(helper.last.how.type,'module');assert.match(helper.last.url,/flesh\/bake\.mjs$/)
})

test('a helper that dies is not waited for: the body is still grown, and nothing is asked of it again',async()=>{
  const bake=baker({Worker:helper({dead:true})}),b=await bake('oro',2);assert.equal(b.count,grow('oro',2).count);const w=helper.last;assert.ok(w.gone);const n=w.asked;await bake('aster',2);assert.equal(w.asked,n)
})

test('only what exists is grown',async()=>{const bake=baker({Worker:helper()});for(const [k,l] of [['__proto__',0],['aster',3],['aster',NaN],['aster','0']])await assert.rejects(bake(k,l),RangeError)})

test('the first picture waits for nothing: the light body stands in, and the fine one takes over when it lands',async()=>{
  const wait=[],asked=[],flesh=makeFlesh(card(),{tier:'wide',bake:(k,l)=>{asked.push(k+l);return new Promise(r=>wait.push(()=>r(grow(k,l))))}}),first=seen(flesh,'aster');assert.equal(first,size('aster',2)*2);assert.deepEqual(flesh.stats.levels,[0])
  seen(flesh,'aster');assert.equal(new Set(asked).size,asked.length,'asked twice');for(const f of wait)f();await tick();assert.equal(seen(flesh,'aster'),size('aster',1)+size('aster',0))
})

test('a phone never asks for a body it will never draw',async()=>{for(const [tier,not] of [['phone','0'],['least','1']]){const asked=[];makeFlesh(card(),{tier,bake:(k,l)=>{asked.push(k+l);return new Promise(()=>{})}});assert.ok(asked.every(a=>!a.endsWith(not)&&!a.endsWith('0')),tier+' '+asked)}})

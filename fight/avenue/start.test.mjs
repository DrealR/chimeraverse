import test from 'node:test'
import assert from 'node:assert/strict'
import {startAvenue} from './draw.mjs'

function card(){
  const sent=[],asked=[],waits=[2,4]
  const gl={
    getExtension:name=>name==='KHR_parallel_shader_compile'?{COMPLETION_STATUS_KHR:'done'}:null,
    createProgram:()=>sent.length,createShader:()=>({}),shaderSource(){},compileShader(){},attachShader(){},
    linkProgram:p=>sent.push(p),flush:()=>{assert.deepEqual(sent,[0,1])},isContextLost:()=>false,
    getProgramParameter(p,q){assert.equal(q,'done');asked.push(p);return --waits[p]<=0},
  }
  return {gl,sent,asked}
}

test('two street lights can finish on different turns with no early link query',()=>{
  const {gl,sent,asked}=card(),work=startAvenue(gl)
  assert.deepEqual(sent,[0,1])
  assert.deepEqual(asked,[])
  for(let i=0;i<3;i++)assert.deepEqual(work.next(),{value:'pending',done:false})
  assert.deepEqual(work.next(),{value:[0,1],done:true})
  assert.deepEqual(asked,[0,1,0,1,0,1,0,1])
})

test('without asynchronous linking the usual path submits the pair itself',()=>{
  const {gl,sent,asked}=card()
  gl.getExtension=()=>null
  assert.equal(startAvenue(gl),null)
  assert.deepEqual(sent,[])
  assert.deepEqual(asked,[])
})

test('a lost card interrupts its waiting loop',()=>{
  const {gl,asked}=card(),work=startAvenue(gl)
  work.next()
  gl.isContextLost=()=>true
  assert.throws(()=>work.next(),/avenue/)
  assert.deepEqual(asked,[0,1])
})

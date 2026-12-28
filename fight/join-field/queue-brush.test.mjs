import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareWall,wall} from './wall.mjs'

// If the page is stalled the deadline and a completed helper can
// already be waiting on the same turn. No need for a second sheet.
test('the timer lets an already queued wall through before remaking all its strokes',async t=>{
  const jobs=new Map()
  let painter,stopped=0
  t.mock.method(globalThis,'setTimeout',(fn,ms)=>{jobs.set(fn,ms);return fn})
  t.mock.method(globalThis,'clearTimeout',id=>jobs.delete(id))
  class Brush{
    constructor(){painter=this}
    postMessage(){}
    terminate(){stopped++}
  }
  const done=prepareWall(true,Brush)
  const data={size:512,levels:[]}
  for(let n=512;n;n>>=1)data.levels.push({n,data:new Uint8Array(4*n*n)})
  const [deadline]=jobs.keys()
  jobs.delete(deadline)
  deadline()
  painter.onmessage({data})
  for(const [f] of [...jobs]){jobs.delete(f);f()}
  await done
  let received
  wall({},null,12,512,()=>{throw Error('painting twice')},q=>{received=q})
  assert.equal(received,data)
  assert.equal(stopped,1)
  assert.equal(jobs.size,0)
})

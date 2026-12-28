import test from 'node:test'
import assert from 'node:assert/strict'
import {makeDoor} from '../one-world/door.page.mjs'
import {HERE} from './invite.mjs'

test('an old invitation or a mistaken port cannot send a page to a second address',()=>{
  const visited=[]
  class Glass {
    constructor(url){visited.push(url);queueMicrotask(()=>this.onclose?.())}
    close(){}
  }
  for(const [at,port] of [['elsewhere',9483],[HERE,'9483'],[HERE,{}],[HERE,-1],[HERE,65536]]){
    const d=makeDoor({at,port,Socket:Glass})
    try{assert.equal(d.state(),'shut');assert.deepEqual(visited,[])}
    finally{d.close()}
  }
})
test('when a local invitation has expired the page stops after one local call',async()=>{
  const visited=[]
  class Glass {
    constructor(url){visited.push(url);queueMicrotask(()=>this.onclose?.())}
    close(){}
  }
  const d=makeDoor({at:HERE,port:9483,Socket:Glass})
  try{
    await new Promise(resolve=>setImmediate(resolve))
    assert.deepEqual(visited,['ws://127.0.0.1:9483/'])
    assert.equal(d.state(),'shut')
  }finally{d.close()}
})

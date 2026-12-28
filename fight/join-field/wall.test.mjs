import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {makePaint,sheet,scatter} from '../paint.mjs'
import * as field from './page.mjs'
import {Helper} from './helper.rig.mjs'

// Capture the bytes, target, binding and size of every level that would
// reach the graphics card. Other city textures can bind in between.
function screen(){
  let serial=0,bound=null
  const levels=[],rims=[]
  return {levels,rims,
    createTexture:()=>({which:++serial}),
    bindTexture(t,q){bound=q},
    getParameter(){return bound},
    texParameteri(){},getExtension(){return null},deleteTexture(){},
    RGBA8:4,R8:1,
    texImage2D(t,level,format,n,h,border,rgb,how,data){
      if(format===4){
        assert.equal(n,h)
        assert.equal(bound.which,1,'a late wall must not paint somebody else’s texture')
        assert.equal(level,levels.length)
        levels.push({n,data})
      }else rims.push({n,h,data})
    }
  }
}
const ordinary=size=>sheet(scatter(),{size}).levels
const begin=(...a)=>field.prepareWall?.(...a)
test('a busy invitation can make all eleven painted levels while the page fits the suits',async()=>{
  const gl=screen(),before=performance.now()
  const done=begin(false,Helper)
  const paint=makePaint(gl)
  const spent=performance.now()-before
  assert.equal(gl.levels.length,0,'strokes are still being made away from the lens')
  assert.equal(gl.rims.length,1)
  assert.equal(paint.tier,'full')
  const unseen=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,unseen)
  await done
  const finished=performance.now()
  assert.equal(gl.getParameter(),unseen)
  assert.equal(gl.levels.length,11)
  const time=performance.now()
  const levels=ordinary(1024)
  const normal=performance.now()-time
  assert.deepEqual(gl.levels,levels)
  console.log('All',levels.reduce((n,q)=>n+q.data.length,0),'bytes match. First turn',spent.toFixed(2),'ms, ready after',
    (finished-before).toFixed(2),'ms, ordinary sheet',normal.toFixed(2),'ms')
})
test('a different seed cannot spend the phone’s prepared brush, and a refused job uses the usual strokes',async()=>{
  let helper,closed=0
  class Wait{
    constructor(){helper=this}
    postMessage(){}
    terminate(){closed++}
  }
  const done=begin(true,Wait)
  const other=screen(),gl=screen()
  makePaint(other,{tier:'phone',seed:7})
  assert.equal(other.levels.length,10)
  makePaint(gl,{tier:'phone'})
  assert.equal(gl.levels.length,0)
  helper.onerror({preventDefault(){}})
  await done
  assert.equal(closed,1)
  assert.deepEqual(gl.levels,ordinary(512))
  const still=screen()
  makePaint(still,{tier:'phone'})
  assert.equal(still.levels.length,10)
})
test('early answers, interrupted paint, bad data and a machine without helpers always leave the phone all its detail',async()=>{
  const data=ordinary(512)
  let closed=0
  class Early{
    postMessage(){queueMicrotask(()=>this.onmessage?.({data:{size:512,levels:data}}))}
    terminate(){closed++}
  }
  class Short extends Early{
    postMessage(){queueMicrotask(()=>this.onmessage?.({data:{size:512,levels:data.slice(1)}}))}
  }
  class Missing extends Early{postMessage(){}}
  for(const job of [Early,Short,Missing,null,class {constructor(){throw Error('cannot start')}}]){
    const gl=screen()
    await begin(true,job,30)
    makePaint(gl,{tier:'phone'})
    assert.deepEqual(gl.levels,data)
    assert.equal(gl.rims.length,0)
  }
  assert.equal(closed,3)
})

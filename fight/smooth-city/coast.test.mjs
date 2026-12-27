import assert from 'node:assert/strict'
import {test} from 'node:test'
import {street,corner} from './street.rig.mjs'
import {makeTown} from '../town.mjs'
import {worlds} from '../voyage.mjs'
import {look} from '../view.mjs'
import * as coast from './coast.mjs'

test('a distant house keeps its address, height and direction on the first coast',()=>{
  for(const w of worlds.slice(0,3)){
    const t=makeTown(w)
    const shore=coast.coast(t,look,false)
    const {key,seed,lots}=coast.readShore(shore.request)
    assert.equal(key,w.key)
    assert.equal(seed,w.seed)
    assert.equal(lots.length,t.sky.lots.length)
    assert.ok(shore.request.sites.byteLength<125000)
    for(const [i,p] of lots.entries())for(const prop of ['x','z','w','h','kind','tone','dir','far']){
      assert.deepEqual(p[prop],t.sky.lots[i][prop])
    }
    let n=0,count=0
    for(const part of [...shore.parts,...shore.turning]){
      const {data,index,box}=part
      assert.ok(box.every(Number.isFinite))
      assert.ok(box[0]<box[3]&&box[1]<box[4]&&box[2]<box[5])
      assert.ok(index.every(i=>i>=0&&i<data.byteLength/32))
      const f=new Float32Array(data.buffer)
      for(let i=0;i<data.length/32;i++)for(let j=0;j<3;j++)assert.ok(Number.isFinite(f[8*i+j]))
      count+=part.lots??0
      n+=index.length/3
    }
    assert.equal(count,lots.length,'no plot goes missing')
    assert.ok(n<96000,'too many triangles on the first coast '+n)
    assert.ok(shore.parts.some(q=>!q.lots),'the great landmarks')
    assert.equal(!!shore.turning.length,w.key!=='lantern')
  }
})

test('the two coasts hand over together but the 500 m view stays light',async()=>{
  const g={X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  const island=n=>({...corner(0,n),box:[141,0,141,148,1,148]})
  const far={parts:[island(21)],turning:[],globe:[144,144,6000],request:{sites:new Float64Array(9)}}
  const fronts=new Map([[g,{...corner(),far}]])
  const r=street({grid:g,grids:[g],keeps:true,auto:false,fronts})
  assert.ok(await r.open())
  const post=r.sent.shift()
  assert.equal(post.do,'city')
  assert.ok(post.shore)
  r.picture()
  assert.equal(r.join.stats.across,7)
  r.answer({key:post.key,upgrade:true,far:{parts:[island(39)],turning:[],globe:far.globe}})
  r.answer({key:post.key,walls:[corner()],layers:[],cuts:[],n:0,done:true})
  r.picture()
  assert.equal(r.join.stats.across,20,'both coasts have complementary coverage')
  for(let i=0;i<60;i++)r.picture()
  assert.equal(r.join.stats.across,13)
  assert.ok(!r.join.busy(g))
  r.frame.eye=[0,500,0];r.frame.off=[0,-500,0];r.frame.from=r.frame.off
  // Aim down at the same island. The first eye looked straight ahead.
  r.frame.VP=[1,0,0,0,0,0,-1,-1,0,-1,0,0,0,0,-.7,0]
  r.picture()
  assert.equal(r.join.stats.across,7)
  r.join.end()
})

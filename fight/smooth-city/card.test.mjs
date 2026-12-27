import assert from 'node:assert/strict'
import test from 'node:test'
import {openPage} from '../fakepage.mjs'

// A real view and a held worker. The city is hit before losing the card.
// The replacement view must open on this hole, with no hidden block town.
test('when the card comes back the old worker lets go and the same window is still broken',async()=>{
  const page=openPage({audio:false,search:'?open',wide:390,tall:844,touch:true})
  const workers=[]
  globalThis.Worker=class{
    postMessage(m){if(m.do==='city')workers.push(this)}
    terminate(){this.done=true}
  }
  try{
    await import('../play.mjs?card-after-a-hit')
    const c=globalThis.chimera
    c.hold(true)
    const old=c.view,sky=page.get('sky'),g=c.cities[0].s.grid
    c.one(1/60)
    const i=g.cells.findIndex((v,j)=>v&&j>20736*20)
    assert.ok(i>0)
    g.cells[i]=0
    old.mark(g,new Set([i]))
    c.one(1/60)
    assert.equal(old.smooth.stats.missing,1)
    assert.equal(workers.length,1)
    sky.dispatchEvent(new Event('webglcontextlost',{cancelable:true}))
    sky.dispatchEvent(new Event('webglcontextrestored'))
    assert.notEqual(c.view,old)
    c.one(1/60)
    assert.equal(workers.length,2)
    assert.equal(c.view.smooth.stats.missing,1,'the earlier hit')
    assert.equal(c.view.stats.chunks,0)
    assert.equal(c.view.stats.cubes,0)
    assert.equal(c.view.stats.wait,405,'the old city was never built behind the new one')
    assert.equal(workers[0].done,true,'a lost card must not leave its worker running')
    assert.ok(!workers[1].done)
    c.view.smooth.end()
  }finally{page.close()}
})

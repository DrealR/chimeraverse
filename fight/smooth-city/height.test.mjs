import assert from 'node:assert/strict'
import {test} from 'node:test'
import {wallVS,wallFS} from '../../city/join/light.mjs'
import {street,corner} from './street.rig.mjs'

test('from the air, fine details and taps smaller than a pixel give way to the same daylight',()=>{
  assert.match(wallVS,/if\(uHigh>0\.\)return daylightRound\(3,n\)/)
  assert.ok(wallVS.indexOf('if(uHigh>0.)')<wallVS.indexOf('daylightLeft=99'))
  assert.match(wallFS,/if\(uHigh>0\.\)return above\(/)
  assert.ok(wallFS.indexOf('if(uHigh>0.)')<wallFS.indexOf('Stuff s=stuffAt('))
  assert.ok(wallFS.indexOf('vec3 rim=window()')<wallFS.indexOf('if(uHigh>0.)'))
  assert.match(wallFS,/vKin==1/)
  assert.match(wallFS,/uOther>0\./)
  assert.equal((wallFS.match(/oC=vec4/g)??[]).length,1)
})

test('a hit seen from 500 m must not leave an unbroken roof in front of it',async()=>{
  const g={X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)}
  const i=144*144+80
  g.cells[i]=17
  const r=street({grid:g,keeps:true,grids:[g],walls:[corner(40,12)],fronts:new Map([[g,corner()]])})
  await r.open()
  r.frame.eye=[0,500,0];r.frame.off=[0,-500,0]
  r.frame.VP=[1,0,0,0, 0,0,-1,-1, 0,1,0,0, 0,0,-.7,0] // look down at the city
  for(let n=0;n<90;n++)r.picture()
  assert.equal(r.join.stats.outline,1)
  assert.equal(r.join.stats.triangles,1)
  g.cells[i]=0
  r.join.hear(g,[i]);r.picture()
  assert.equal(r.join.stats.outline,0)
  assert.equal(r.join.stats.triangles,4)
  assert.equal(r.join.stats.maskBytes,4)
  r.join.end()
})

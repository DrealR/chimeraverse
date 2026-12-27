import test from 'node:test'
import assert from 'node:assert/strict'
import {street,corner} from './street.rig.mjs'
import {PICTURE} from './upload.mjs'
const town=()=>({X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)})
const front=()=>({...corner(),districts:true,far:{parts:[{...corner(0,60000),box:[136,0,94,146,40,121]}],globe:[144,144,5000],turning:[]}})

test('a quiet street never pays for every island of another world in one picture',async()=>{
  const grids=[town(),town(),town()],fronts=new Map(grids.map(g=>[g,front()]))
  let bytes=0
  const r=street({grid:grids[0],grids,fronts,keeps:true,watch(k,a){
    if(k==='bufferData')bytes+=a[1]?.byteLength??0
    if(k==='bufferSubData')bytes+=(a[4]??a[2].length)*a[2].BYTES_PER_ELEMENT
  }})
  assert.ok(await r.open())
  for(let i=0;i<130;i++){
    bytes=0
    const p=r.picture()
    assert.ok(p.main&&p.far)
    assert.ok(bytes<=PICTURE,'at '+i+' a distant world cost '+bytes+' bytes')
  }
  for(let i=1;i<=2;i++){
    r.frame.grid=grids[i]
    r.frame.world=i
    for(let j=0;j<35;j++){
      bytes=0
      r.join.begin()
      assert.equal(r.join.far(i===1?'lantern':'bell',[0,0,0],()=>0),true)
      assert.equal(r.join.prepare(r.frame),true)
      assert.equal(r.join.draw('main',r.frame),true)
      assert.ok(bytes<=PICTURE,'the crossing cost '+bytes+' bytes')
      assert.ok(r.join.stats.across>0)
    }
  }
  r.join.end()
})

test('a phone may fold a wall away while its skyline and every earlier hit stay put',async()=>{
  const grids=[town(),town()],fronts=new Map(grids.map(g=>[g,front()]))
  const hits=[],deleted=new Set()
  let jobs=0,bytes=0
  const i=12+144*(7+144*5)
  grids[1].cells[i]=17
  const r=street({grid:grids[0],grids,fronts,keeps:true,phone:true,spawn(){
    jobs++
    return {terminate(){},postMessage(m){
      const {do:what,key,n}=m
      if(what==='mend')hits.push(m.at)
      this.onmessage({data:{key,n:n??0,done:true,walls:what==='city'?[corner()]:[],layers:[],cuts:[]}})
    }}
  },watch(k,a){
    if(k==='bufferData')bytes+=a[1]?.byteLength??0
    if(k==='deleteVertexArray'){
      assert.ok(!deleted.has(a[0]),'a skyline was returned twice')
      deleted.add(a[0])
    }
  }})
  assert.equal(jobs,0)
  await r.open()
  assert.equal(jobs,1)
  grids[1].cells[i]=0
  r.join.hear(grids[1],[i])
  function stay(world,count){
    r.frame.world=world;r.frame.grid=grids[world]
    for(let j=0;j<count;j++){
      bytes=0
      r.join.begin()
      assert.ok(r.join.far(world?'lantern':'spark',[0,0,0],()=>0))
      assert.ok(r.join.prepare(r.frame))
      assert.ok(r.join.draw('main',r.frame))
      assert.ok(r.join.stats.across>0)
      assert.ok(bytes<PICTURE)
    }
  }
  stay(0,650)
  assert.equal(jobs,1,'leave the other rooms asleep')
  stay(1,50)
  assert.deepEqual(hits,[[i]])
  assert.equal(r.join.stats.missing,1)
  stay(0,650)
  assert.equal(jobs,2)
  stay(1,50)
  assert.equal(jobs,3)
  assert.deepEqual(hits,[[i],[i]])
  assert.equal(r.join.stats.missing,1)
  r.join.end()
})

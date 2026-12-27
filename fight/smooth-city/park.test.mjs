import assert from 'node:assert/strict'
import test from 'node:test'
import {street,corner} from './street.rig.mjs'

test('the returning phone reads only new addresses and sends no second whole texture',async()=>{
  let reads=0,visiting=false,uploads=0
  const fresh=()=>({X:144,Y:80,Z:144,cells:new Uint8Array(144*144*80)})
  const grids=[fresh(),fresh()],g=grids[0],i=144*144+32,j=i+1
  g.cells[i]=g.cells[j]=1
  const fronts=new Map(grids.map(q=>[q,{...corner(),districts:true,far:{parts:[],turning:[],globe:[144,144,6000]}}]))
  const r=street({grid:g,grids,fronts,keeps:true,phone:true,spawn(){
    return {terminate(){},postMessage(m){
      this.onmessage({data:{n:m.n??0,key:m.key,walls:m.do==='city'?[corner()]:[],cuts:[],layers:[],done:true}})
    }}
  },watch(k,a){
    if(visiting&&k==='texImage3D')uploads+=a.at(-1)?.byteLength??0
  }})
  await r.open()
  function stay(i,n){
    r.frame.grid=grids[i];r.frame.world=i
    for(let k=0;k<n;k++){
      r.join.begin()
      r.join.far(['spark','lantern'][i],[0,0,0],()=>0)
      r.join.prepare(r.frame);r.join.draw('main',r.frame)
    }
  }
  visiting=true
  stay(0,50)
  g.cells[i]=0;r.join.hear(g,[i])
  stay(0,10)
  assert.equal(r.join.stats.missing,1)
  stay(1,650)
  const cells=g.cells
  g.cells=new Proxy(cells,{get(a,k){
    if(typeof k==='string'&&/^\d+$/.test(k))reads++
    return Reflect.get(a,k,a)
  }})
  // Mend the first stone and break a different one while nobody is watching.
  cells[i]=1;cells[j]=0
  r.join.hear(g,[i,j])
  stay(0,1)
  assert.equal(r.join.stats.missing,1)
  assert.ok(reads<90,'after a trip the phone read '+reads+' cells')
  assert.equal(uploads,0,'the first visit and the return reused the standing texture')
  cells[j]=1;r.join.hear(g,[j])
  stay(0,70)
  assert.equal(r.join.stats.missing,0)
  assert.equal(r.join.busy(g),false)
  r.join.end()
})

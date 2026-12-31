import assert from 'node:assert/strict'
import test from 'node:test'
import {arch} from './arches/laws.mjs'
import {cases} from './arches/cases.mjs'
import {quarters} from './quarters.mjs'
import {coast,revealCoast,readyCoast} from './coast.mjs'
import {count,strike,settle,materialOf} from '../../law.mjs'
import {street} from './skyline.mjs'
const cellAt=(g,pos)=>[Math.floor(pos[0]/g.cell)+g.X/2,Math.floor(pos[1]/g.cell),Math.floor(pos[2]/g.cell)+g.Z/2]
const at=(g,pos)=>g.get(...cellAt(g,pos))
test('a gate cuts only its own opening, for all pairs of bytes',()=>{
 for(let s=0;s<256;s++)for(let l=0;l<256;l++)assert.equal(arch(s,l),cases.arch(s,l))
})
for(const [town,descriptor] of Object.entries(quarters)){
 test(descriptor.port+' lets a whole pilot cross every marked opening, in either direction',()=>{
   const g=coast(town)
   assert.ok(g.passages.length>=6)
   assert.ok(g.passages.some(p=>p.centre[1]>16))
   assert.deepEqual(new Set(g.passages.map(p=>p.axis)),new Set([0,2]))
   for(const {centre,axis,half,span} of g.passages){
     const side=2-axis
     for(let m=-half-8;m<=half+8;m++){
       for(const dx of [-6,0,6])for(const dy of [-6,0,6]){
          const p=centre.slice();p[axis]+=m;p[side]+=dx;p[1]+=dy
          assert.equal(at(g,p),0,'closed at '+p)
       }
     }
     for(const sign of [-1,1]){
       const p=centre.slice();p[side]+=sign*(span/2+2)
       assert.ok(at(g,p),'missing pier '+p)
     }
     const p=centre.slice();p[1]+=g.cell*2+.25
     assert.ok(at(g,p),'missing lintel at '+p)
   }
 })
 test(descriptor.port+' keeps the roads and every roof supported',()=>{
   const g=coast(town)
   for(let i=-72;i<72;i++)for(let j=-72;j<72;j++){
     if(!street(i,j)||j===58&&[-38,37,-6,5].includes(i))continue
     for(let y=1;y<g.Y;y++)assert.ok(!g.get(i+72,y,j+72),'blocked at '+[i,y,j])
   }
   const before=count(g)
   const check=settle(g)
   assert.deepEqual(check,{fallen:0,floating:0,seconds:0})
   assert.equal(count(g),before)
 })
 test(descriptor.port+' has a breakable lintel and a clean return before the next landing',()=>{
   const g=coast(town),{centre,axis,half}=g.passages[0],q=centre.slice()
   q[axis]+=half-1;q[1]+=g.cell*2+.25
   const [x,y,z]=cellAt(g,q),id=at(g,q)
   assert.ok(id)
   const energy=6*g.cell*g.cell*materialOf(id).toughness
   const broken=strike(g,{x,y,z,energy})
   assert.deepEqual(broken,[{x,y,z,id,at:0}])
   g.set(x,y,z,0)
   let changed=null
   const k=revealCoast(town,g,0,{mark:(grid,diff)=>{assert.equal(grid,g);changed=diff}})
   assert.equal(k,g)
   assert.deepEqual(changed,new Set([g.at(x,y,z)]))
   assert.equal(at(k,q),id)
   assert.ok(readyCoast(town,k).cells.every((c,i)=>c===g.cells[i]))
 })
}

// A recorded 30-seat circuit uses 8 m blocks. The original street uses 2 m.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {districtLook} from './district.mjs'
import {field,watch} from './law.mjs'
function district(cell=8){
 const X=24,Y=16,Z=18,cells=new Uint8Array(X*Y*Z)
 const index=(x,y,z)=>x+X*(z+Z*y)
 const g={X,Y,Z,cell,cells,district:true,town:'breakwater',
   get:(x,y,z)=>cells[index(x,y,z)]||0,
   wall(x){for(let z=0;z<Z;z++)for(let y=0;y<Y;y++)cells[index(x,y,z)]=13}}
 g.wall(17);g.wall(6)
 return g
}
const origin=[0,10,0],east=[1,0,0],west=[-1,0,0]
const shine=(v,g,k=0,d=east,t=0)=>{
 let a
 for(let n=0;n<=30;n++)a=districtLook(v,k,t+n/30,g,origin,d)
 return a
}
test('the first wall in a six or eight metre district receives light in its own coordinates',()=>{
 for(const c of [6,8]){
   const g=district(c),v={},before=g.cells.slice()
   const a=shine(v,g)
   assert(field(a,[5*c,10,0])>.86)
   assert(field(a,[0,10,0])<.1)
   assert.deepEqual(g.cells,before)
 }
})
test('two cameras never brighten each other and the little corner cannot steal a look',()=>{
 const g=district(),v={}
 const a=shine(v,g),b=shine(v,g,'first-person',west),ref=a.slice()
 assert(field(b,[-40,10,0])>.86)
 assert(field(b,[40,10,0])<.01)
 assert(field(a,[-40,10,0])<.01)
 const small=shine(v,g,'side',west)
 assert.deepEqual(a,ref)
 assert.equal(field(small,[-40,10,0]),0)
})
test('one draw per game time, a punched hole, a change of cities and a rewind',()=>{
 const g=district(),v={},a=shine(v,g),ref=a.slice()
 districtLook(v,0,1,g,origin,west)
 assert.deepEqual(a,ref)
 g.cells.fill(0)
 const fading=districtLook(v,0,1.5,g,origin,east)
 assert(fading[3]>0&&fading[3]<ref[3])
 const next=district(6)
 const first=districtLook(v,0,1.6,next,origin,west)
 assert.equal(field(first,[40,10,0]),0)
 shine(v,next,0,west,1.7)
 assert.equal(field(districtLook(v,0,.1,next,origin,east),[-30,10,0]),0)
})
test('no invisible lights at sunrise, no repeated floor under the sea or flashes above the roofs',()=>{
 const g=district(),v={}
 for(const y of [-6,157])for(let n=0;n<=20;n++){
    const a=districtLook(v,0,n/20,g,[0,y,0],east)
    assert.equal(a[3]+a[7]+a[11]+a[15],0)
 }
})
test('a normal street retains the common law including its current memory',()=>{
 const a={},b={},g={cells:new Uint8Array(144*144*80)}
 g.cells.fill(1)
 for(const t of [0,.2,.4,.6,1,1.2]){
   const x=districtLook(a,0,t,g,origin,east)
   assert.deepEqual(x,watch(b,0,t,g.cells,origin,east))
   assert.equal(x,a.gazes.get(0).here)
 }
})

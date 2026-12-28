import assert from 'node:assert/strict'
import test from 'node:test'
import {coast,placeFor,zone,radius,cityScale,steer,lanes} from './coast.mjs'
import {district} from './breakwater-blocks.mjs'
import {street} from './skyline.mjs'
import {avenue} from './boulevard-rule/laws.mjs'
import {paints as P} from '../../city.mjs'
const {floor,abs,min,max,hypot}=Math
const cellAt=(g,x,y,z)=>g.get(floor(x/g.cell)+g.X/2,floor(y/g.cell),floor(z/g.cell)+g.Z/2)
const towns=['spark','lantern','bell','breakwater']
test('a four-bay crossing at every original Switchyard street, on both sides of zero',()=>{
 for(let i=0;i<256;i++)for(let j=0;j<256;j++)assert.equal(avenue(i,j),Number(max(i,j)>=4))
 for(let x=-72;x<72;x++)for(let z=-72;z<72;z++){
   const middle=n=>abs(n+.5-12*Math.round((n+.5)/12))
   assert.equal(street(x,z),max(middle(x),middle(z))>4)
 }
})
for(const town of towns){
 test(town+' has one real beacon, four high towers and sixteen smaller ones on original lots',()=>{
   const g=coast(town)
   const take=r=>g.landmarks.filter(k=>k.role===r)
   assert.equal(g.cell,8);assert.equal(g.X*g.cell,1152);assert.equal(g.Z*g.cell,1152)
   assert.equal(g.cell,cityScale)
   assert.deepEqual(['spire','super','tall'].map(k=>take(k).length),[1,4,16])
   assert.ok(g.buildings>=65)
   assert.equal(take('spire')[0].height,g.high)
   assert.ok(g.high>=520&&g.high<g.Y*g.cell)
   const lots=district().towers
   const addresses=new Set()
   for(const q of g.landmarks){
     assert.ok(q.height>({spire:500,super:400,tall:200})[q.role])
     assert.ok(lots.some(b=>b.i===q.i&&b.j===q.j))
     const name=q.i+','+q.j
     assert.ok(!addresses.has(name))
     addresses.add(name)
     const center=q=>q*12
     let top=0,lit=false
     for(let x=center(q.i)-4;x<center(q.i)+4;x++)
       for(let z=center(q.j)-4;z<center(q.j)+4;z++){
         let gap=false
         for(let y=0;y<g.Y;y++){
           const v=g.get(x+72,y,z+72)
           if(!v){gap=true;continue}
           assert.ok(!gap,'a lantern or a setback is floating at '+[x,y,z])
           top=max(top,(y+1)*g.cell)
           if(v===P.beacon&&(y+1)*g.cell===q.height)lit=true
         }
       }
     assert.equal(top,q.height)
     if(q.role==='spire')assert.ok(lit)
   }
 })
 test(town+' has a continuous 32 m road from Motor Row around the water and back',()=>{
   const g=coast(town)
   const tires=(x,z)=>{
     assert.equal(cellAt(g,x,4,z),P.slab,'lane absent at '+[x,z])
     for(const y of [9,15,19,28])assert.ok(!cellAt(g,x,y,z),'obstructed at '+[x,y,z])
   }
   for(const offset of [-15.99,-8.1,-.25,.25,8.1,15.99]){
     for(let x=-496;x<496;x+=2)tires(x,-240+offset)
     for(let z=-240;z<=432;z+=2)for(const side of [-1,1])tires(240*side+offset,z)
     for(let x=-240;x<=240;x+=2)tires(x,432+offset)
   }
   // No hidden deck spans the water between the two approaches.
   for(let z=279;z<396;z+=6)for(let x=-160;x<=160;x+=8)assert.equal(cellAt(g,x,4,z),0)
 })
 test(town+' keeps every starting volume clear in both directions',()=>{
   const g=coast(town)
   for(const seed of [1,2]){
     const positions=[]
     for(let i=0;i<30;i++){
       const p=placeFor(i,seed),[x,y,z]=p
       assert.ok(hypot(x,z)<radius(0)-18)
       assert.ok(positions.every(q=>hypot(...q.map((v,k)=>v-p[k]))>9))
       positions.push(p)
       assert.ok(y>=2&&y<1540&&abs(x)<460&&abs(z)<460)
       for(const dx of [-2,0,2])for(const dy of [-2,0,2])for(const dz of [-2,0,2]){
         assert.ok(!cellAt(g,x+dx,y+dy,z+dz),'body intersects a block at '+[i,x+dx,y+dy,z+dz])
       }
       if(zone(i)<2)assert.equal(cellAt(g,x,4,z),P.slab)
       if(zone(i)===2)assert.equal(cellAt(g,x,4,z),0)
     }
   }
 })
}
test('steering reads the actual avenue height and the narrowing play circle',()=>{
 const grid=coast('breakwater'),s={grid,time:3}
 assert.ok(radius(0)>620);assert.equal(radius(148),46)
 for(let t=1;t<160;t++)assert.ok(radius(t)<=radius(t-1))
 for(const row of [0,1]){
   const id=lanes[row][2],j=lanes[row][5]
   const f={x:placeFor(id,1),i:id,side:id,heldBy:[]},o={i:j,x:placeFor(j,1),side:j}
   const u={move:[0,0,0],boost:false}
   const d=steer(s,f,o,u)
   assert.ok(abs(d.move[1])<.1)
   assert.equal(d.move[row?0:2],0)
   f.x[1]+=3
   assert.ok(steer(s,f,o,u).move[1]<0)
   assert.deepEqual(u,{move:[0,0,0],boost:false})
 }
})

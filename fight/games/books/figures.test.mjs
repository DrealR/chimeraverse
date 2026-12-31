// The eight visitors are people. Keeper: Mei.
import test from 'node:test'
import assert from 'node:assert/strict'
import {lineup} from './company.mjs'
import {figures} from './figure-dies.mjs'
import {line,looks,wield} from './figures.mjs'
import {EASE,SEATS,pieces,seat,sew,weight} from './troupe.mjs'
import {forms,machines} from '../harbor/rush-dies.mjs'
import {stamps,dress} from '../harbor/rush-plates.mjs'
import {selectCast} from '../harbor/enamel.mjs'
import {bones,sketch,styles} from '../harbor/rush-motion.mjs'
import {kits} from '../harbor/kits.mjs'
import {rememberSuit} from '../first-light/iron.mjs'
const STEEL=new Set(['edge','sickle','axe']),kindOf=h=>kits[h.uniform].index
function pilot(hero,over={}){
 const kind=kindOf(hero),a={kind,pilot:hero.i,id:hero.i,rig:bones(kind),gait:1.2,out:Infinity,alive:true,bankSide:1,side:1,yaw:.35,vx:2.1,vy:0,vz:3.4,x:0,y:0,z:0,
  begin:0,duration:styles[kind].span,stagger:0,sway:0,size:1,broken:Array(10).fill(false),time:.4,legend:hero,suit:kits[hero.uniform].suit,...over}
 sketch(a,.4);return a
}
function shown(a,lod){
 const ink=stamps(),strokes=[],stamp=(...q)=>{strokes.push(q);ink.stamp(...q)}
 dress({stamp,bar:ink.bar,tie(){}},a,.4,lod,false)
 return {strokes,bins:ink.bins,total:[...ink.bins.values()].reduce((n,b)=>n+b.n,0)}
}
test('every mould is whole: finite places, unit normals, indices that exist',()=>{
 for(const [key,make] of Object.entries(figures)){
  assert.equal(forms[key],make,key+' must be a die the shop can find')
  const {vertices:v,indices}=make(),n=v.length/7
  assert.ok(n<=65535&&indices.length%3===0,key)
  for(const x of v)assert.ok(Number.isFinite(x),key)
  for(let i=0;i<v.length;i+=7)assert.ok(Math.abs(Math.hypot(v[i+3],v[i+4],v[i+5])-1)<1e-3,key)
  for(const i of indices)assert.ok(i<n,key)
 }
})
test('no figure takes the name of a piece the machines wear',()=>{
 for(const key of Object.keys(machines)){assert.ok(!Object.hasOwn(figures,key),key+' is a machine piece');assert.equal(forms[key],machines[key],key)}
})
const LIMIT=[75000,20000,6000]
test('each is sewn into one light mesh, and every piece finds its seat',()=>{
 const once=new Map(),form=key=>{if(!once.has(key))once.set(key,forms[key]());return once.get(key)}
 const edges=(mesh,rows)=>{const f=new Float32Array(mesh.data),b=new Uint8Array(mesh.data),lo=[9,9,9],hi=[-9,-9,-9];for(const c of new Set(mesh.indices)){const r=b[c*20+15]*16,p=[f[c*5],f[c*5+1],f[c*5+2]];for(let k=0;k<3;k++){const x=rows[r+k]*p[0]+rows[r+4+k]*p[1]+rows[r+8+k]*p[2]+rows[r+3+4*k];lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x)}}return [...lo,...hi]}
 for(const hero of lineup){
  let heavier=null,full
  for(const k of [0,1,2]){
   const {bins,total}=shown(pilot(hero),k),mesh=sew(pieces(bins),form,EASE[k],heavier);if(k)heavier=mesh.made
   assert.ok(total<=SEATS&&mesh.indices.length/3<LIMIT[k],`${hero.id} ${k} ${mesh.indices.length/3}`)
   assert.ok(mesh.indices.every(i=>i<mesh.corners)&&new Float32Array(mesh.data).filter((_,i)=>i%5!==3).every(Number.isFinite),hero.id)
   const rows=new Float32Array(SEATS*16);seat(bins,new Map(),mesh.seats,rows,0)
   assert.ok([...bins.values()].every(b=>b.n===0),hero.id+' leaves a piece behind')
   // The outline is what people know from far away: cape, hat, plume, staff.
   const box=edges(mesh,rows);full??=box;box.forEach((x,i)=>assert.ok(Math.abs(x-full[i])<.09,`${hero.id} ${k} side ${i} moved ${(x-full[i]).toFixed(3)}`))
   // Hurt, asleep or without their things, they still wear only what has a seat.
   for(const over of [{alive:false},{broken:[true,...Array(9).fill(false)]},{gone:true}]){
    const one=shown(pilot(hero,over),k).bins;seat(one,new Map(),mesh.seats,rows,0,k===2);assert.ok([...one.values()].every(b=>b.n===0),hero.id+JSON.stringify(over))}
  }
 }
})
test('the change of weight has slack, so nobody flickers on the line',()=>{
 assert.equal(weight(0,90),0);assert.equal(weight(1,18,0),0);assert.equal(weight(1,18,1),1);assert.equal(weight(2,36,2),2);assert.equal(weight(2,36,1),1);assert.equal(weight(2,60,1),2);assert.equal(weight(1,5,1),0)
})
test('nobody of the eight is drawn as a machine, and the machines are left alone',()=>{
 const gl={canvas:{addEventListener(){}},isContextLost:()=>true},hero=lineup[0]
 const list=[{rush:{kit:kits[hero.uniform],legend:hero},dense:false,lod:0,distance:10,time:1},{rush:{kit:kits['Spark II'],legend:null},dense:false,lod:0,distance:10,time:1}]
 selectCast(gl,list);assert.ok(!list[0].dense)
 const only=[{rush:{kit:kits[hero.uniform],legend:hero},lod:0,distance:8,time:2}]
 selectCast(gl,only);assert.ok(!only[0].dense)
})
test('each has one head, two hands, their own look, and never a steel blade beside the light',()=>{
 for(const lod of [0,1,2]){
  const seen=new Set()
  for(const hero of lineup){
   const {strokes,bins,total}=shown(pilot(hero),lod),L=looks[hero.id],n=k=>bins.get(k)?.n??0
   assert.ok(total>24&&total<130,`${hero.id} at ${lod}: ${total} parts`)
   assert.equal(n(L.skull),1,hero.id+' has one head');assert.equal(n('fist'),2,hero.id+' has two hands')
   for(const q of strokes)assert.ok(!STEEL.has(q[0]),hero.id+' shows '+q[0])
   assert.ok(!strokes.some(q=>q[0]==='seal'&&q[1]==='beacon'),hero.id+' has no lamp on the chest')
   seen.add([...bins.keys()].sort().join())
  }
  assert.equal(seen.size,8,'eight silhouettes at '+lod)
 }
})
test('the light is one blade on the line of the blow, and at rest it is carried clear of the face',()=>{
 for(const hero of lineup){
  const hit=pilot(hero);hit.act={live:true};hit.rest=undefined
  const b=hit.rig.beams[0],w=wield(hit,0),v=[b.tip.x-b.base.x,b.tip.y-b.base.y,b.tip.z-b.base.z],u=w.tip.map((x,i)=>x-w.base[i]),cos=v.reduce((s,x,i)=>s+x*u[i],0)/Math.hypot(...v)/Math.hypot(...u)
  assert.ok(cos>.999,hero.id+' '+cos)
  if(hero.id!=='monkey')assert.equal(wield(hit,1),null,hero.id+' has one light')
  if(kindOf(hero)===1)continue
  const calm=pilot(hero);calm.rest=undefined
  for(const i of [0,1]){
   const {p,v:d,far}=line(calm,i),t=calm.rig.top;let near=9
   for(let k=0;k<=40;k++)near=Math.min(near,Math.hypot(p.x+d[0]*far*k/40-t.x,p.y+d[1]*far*k/40-t.y,p.z+d[2]*far*k/40-t.z))
   if(i===0||['nemo','creature'].includes(hero.id))assert.ok(near>.45*calm.rig.scale,`${hero.id} hand ${i} comes within ${near.toFixed(2)} m of the face`)
  }
 }
})
test('one who falls stays whole',()=>{
 for(const hero of lineup){
  const shell=rememberSuit(pilot(hero),{out:true,i:hero.i,arms:null},stamps,dress)
  assert.ok(shell&&shell.rows.length>=15,hero.id)
 }
})

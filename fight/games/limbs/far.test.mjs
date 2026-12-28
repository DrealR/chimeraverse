// A machine seen from far away is still one machine: every outer arm hangs
// from the chest and every blade sits in a hand, at each level of detail.
import test from 'node:test'
import assert from 'node:assert/strict'
import {bones,sketch} from '../harbor/rush-motion.mjs'
import {stamps,dress} from '../harbor/rush-plates.mjs'

const soft=new Set(['motion','frame','joints','smooth','heightAbove','ports','footYaw','flight','walk','suit','groundY','precise','lookYaw','lookPitch'])
function fan(more={}){
  const raw={kind:3,pilot:1,size:1,bankSide:1,sway:0,serial:0,side:1,x:0,y:200,z:0,vx:0,vy:0,vz:0,yaw:0,gait:0,brace:0,stagger:-9,out:9e9,alt:false,alive:true,
    broken:Array(10).fill(0),spent:Array(10).fill(9),blocked:Array(10).fill(0),rig:bones(3),...more}
  const a=new Proxy(raw,{get:(o,k)=>k in o||typeof k!=='string'||soft.has(k)?o[k]:0,set:(o,k,v)=>(o[k]=v,true)})
  sketch(a,5);return {a,r:raw.rig}
}
/** Centimetres of a straight line that no drawn piece covers. */
function open(h){
  const P=[];for(const b of h.bins.values())for(let n=0;n<b.n;n++)P.push(b.data.slice(n*16,n*16+12))
  const inside=(x,y,z)=>P.some(m=>[0,4,8].every(o=>{
    const vx=m[o],vy=m[o+1],vz=m[o+2]
    return Math.abs(vx*(x-m[3])+vy*(y-m[7])+vz*(z-m[11]))<=.5*(vx*vx+vy*vy+vz*vz)+1e-6}))
  return (u,v)=>{let n=0;for(let k=0;k<=40;k++){const t=k/40;if(!inside(u.x+(v.x-u.x)*t,u.y+(v.y-u.y)*t,u.z+(v.z-u.z)*t))n++}
    return n/41*Math.hypot(u.x-v.x,u.y-v.y,u.z-v.z)*100}
}
const poses={standing:{},flying:{vx:30,vz:60},turned:{yaw:1.9,vx:-40,vz:12,gait:2.4}}
for(const [name,more] of Object.entries(poses))test(`${name}: no blade floats beside its hand, near or far`,()=>{
  for(const lod of [0,1,2]){
    const {a,r}=fan(more),h=stamps();dress(h,a,5,lod);const gap=open(h)
    r.arms.forEach((k,i)=>assert.ok(gap(k.hand,r.beams[i].base)<3,`detail ${lod}, arm ${i}: ${gap(k.hand,r.beams[i].base).toFixed(0)} cm open`))
  }
})
for(const [name,more] of Object.entries(poses))test(`${name}: from afar every arm still hangs from the chest`,()=>{
  const {a,r}=fan(more),h=stamps();dress(h,a,5,2);const gap=open(h)
  r.arms.forEach((k,i)=>assert.ok(gap(r.chest,k.base)<3,`arm ${i}: ${gap(r.chest,k.base).toFixed(0)} cm open`))
})
test('a broken arm stays gone from afar: no blade is held where the forearm fell off',()=>{
  const whole=stamps(),torn=stamps(),broken=Array(10).fill(0);broken[5]=1
  dress(whole,fan().a,5,2);dress(torn,fan({broken}).a,5,2)
  const n=h=>[...h.bins.values()].reduce((s,b)=>s+b.n,0)
  assert.ok(n(torn)<n(whole))
})

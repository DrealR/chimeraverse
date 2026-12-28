import assert from 'node:assert/strict'
import {test} from 'node:test'
import {bones} from './rush-motion.mjs'
import {watch} from './support.mjs'
import {bank,incline,fit,pivot,lookDown} from './air-turn.mjs'
import {cases} from '../moving/flight-check/cases.mjs'
import {tuck_free} from '../moving/flight-check/laws.mjs'

const {hypot,sin,cos,PI,abs}=Math
const spot=(x,y,z)=>({x,y,z})
const gap=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const close=(a,b,eps=2e-9)=>assert.ok(abs(a-b)<eps,[a,b].join(' ≠ '))
const pairs=points=>points.flatMap((a,i)=>points.slice(i+1).map(b=>gap(a,b)))
const fall=()=>({dt:1/30,vx:0,vy:-62,vz:23,yaw:0,flight:1,y:20,floor:0,reach:0,hit:0})
function body(k=3){
 const r=bones(k)
 Object.assign(r,{belt:spot(0,17,0),chest:spot(0,17.8,.44),neck:spot(0,18,.5),top:spot(0,18.45,.8),scale:1})
 let i=0
 const part=()=>{const d=++i;return spot(sin(d),16+cos(d),.4*(d%4))}
 for(const leg of r.feet)for(const name of ['hip','knee','ankle','toe'])leg[name]=part()
 for(const arm of r.arms)for(const name of ['base','joint','hand'])arm[name]=part()
 for(const beam of r.beams)for(const name of ['base','tip'])beam[name]=part()
 const sides=[1,-1]
 for(const [j,s] of sides.entries()){
   r.arms[j].base=spot(s*.53,17.8,.44);r.feet[j].hip=spot(s*.216,17,0)
 }
 return r
}
function points(r){return [r.belt,r.chest,r.neck,r.top,...r.feet.flatMap(l=>[l.hip,l.knee,l.ankle,l.toe]),
 ...r.arms.flatMap(h=>[h.base,h.joint,h.hand]),...r.beams.flatMap(b=>[b.base,b.tip])]}
const pilot=()=>({rig:body(),glide:{inAir:1},alive:true})

test('Rattle body • only an uncommitted airborne pilot can start the dive',()=>{
 for(let i=0;i<256;i++)for(let j=0;j<256;j++)assert.equal(tuck_free(i,j),cases.tuck_free(i,j))
})
test('Every shoulder, joint, heel and blade rotates rigidly about the anchored belt',()=>{
 for(const k of [0,1,2,3]){
   const r=body(k),at={...r.belt},p=points(r),before=pairs(p)
   assert.equal(r.arms.length,k===3?10:2)
   for(const turn of [0,.2,-.34,PI/2,PI]){
     incline(r,sin(turn),cos(turn),1.35)
     const after=pairs(p)
     before.forEach((v,i)=>close(v,after[i]))
     assert.deepEqual(r.belt,at)
   }
 }
})
test('Floor, planted feet, strikes, recoveries, stun and steps all preempt a fresh dive',()=>{
 for(const q of [{floor:17},{hit:.25},{reach:.27},{flight:0},{dt:0},{reset:true},{vy:53},{vy:-4,vz:0}]){
   const a=pilot(),prior=structuredClone(a.rig)
   bank(a,{...fall(),...q},{})
   assert.deepEqual(a.rig,prior)
 }
 for(const gate of [{pinL:true},{pinR:true},{alive:false},{glide:{inAir:0}},...['struck','recover','calm'].map(k=>({glide:{inAir:1,[k]:true}}))]){
   const a={...pilot(),...gate},prior=structuredClone(a.rig)
   bank(a,fall(),{});assert.deepEqual(a.rig,prior)
 }
 for(const k of ['hold','step','draw','seam','act']){
   const a=pilot(),prior=structuredClone(a.rig)
   bank(a,fall(),{[k]:1});assert.deepEqual(a.rig,prior)
 }
})
test('A full dive aligns head and belt, releases on approach, and forgets its turn at touchdown',()=>{
 for(const hz of [24,30,60,120]){
   const a=pilot(),b={...fall(),dt:1/hz}
   for(let i=0;i<hz;i++){
     const prior=a.glide.nose?.theta??0
     a.rig=body();bank(a,b,{})
     assert.ok(abs(a.glide.nose.theta-prior)<=6.101/hz)
   }
   assert.ok(a.rig.top.y<a.rig.belt.y-.2)
   for(let i=0;i<hz*.5;i++){
     a.rig=body();bank(a,b,{draw:1})
   }
   assert.ok((a.glide.nose?.theta??0)<.02)
   a.rig=body();bank(a,b,{})
   assert.ok(a.glide.nose)
   a.rig=body();bank(a,{...b,y:3.2},{})
   assert.equal(a.glide.nose,null)
   assert.deepEqual(a.rig,body())
 }
})
const basis=(m,k)=>[m[k+'x'],m[k+'y'],m[k+'z']]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
function check(m){
 const [x,y,z]=['x','y','z'].map(k=>basis(m,k))
 for(const u of [x,y,z])close(hypot(...u),1)
 close(dot(x,y),0);close(dot(y,z),0);close(dot(z,x),0)
 close(dot(z,[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]]),1)
}
test('Carry the shoulder frame through a vertical pitch, an antipode and a collapsed axis',()=>{
 for(const hz of [24,30,60,120]){
   let old
   for(let n=0;n<600;n++){
     const p=2*PI*n/119,o=spot(.12,31,7)
     const up=n===1?[0,-1,0]:n===2?[0,0,0]:[0,cos(p),sin(p)]
     const m=pivot(o,up,n%47?[cos(p),0,sin(p)]:up,old,1/hz,26)
     check(m);close(gap(o,m),0)
     if(old)for(const k of ['x','y','z'])assert.ok(dot(basis(m,k),basis(old,k))>cos(14.5/hz))
     old=m
   }
 }
})
test('A cut resets the shell, a knockout or calm frame releases the mount',()=>{
 const a=pilot(),b=fall()
 fit(a,b);check(a.glide.shell.core);check(a.glide.shell.belt)
 const one=structuredClone(a.glide.shell)
 incline(a.rig,0,1,1.5);fit(a,b)
 assert.notDeepEqual(a.glide.shell,one)
 a.rig=body();fit(a,{...b,reset:true});assert.deepEqual(a.glide.shell,one)
 a.glide.calm=true;fit(a,b);assert.equal(a.glide.shell,null)
 a.glide.calm=false;fit(a,b);a.alive=false;fit(a,b);assert.equal(a.glide.shell,null)
})

test('The helmet gets one steering budget even when the dive starts, ends or reverses',()=>{
 for(const hz of [24,30,60,120]){
   const a=Object.assign(pilot(),{yaw:0,flinch:0,lookYaw:0,lookPitch:0}),b={...fall(),dt:1/hz}
   let high=-Infinity
   for(let i=0;i<hz*2;i++){
     a.rig=body()
     if(i===hz)b.vy=85
     const prior=a.lookPitch
     bank(a,b,{})
     watch(a,b,[.3,39,.9],lookDown)
     high=Math.max(high,a.lookPitch)
     assert.ok(abs(a.lookPitch-prior)<=5.5/hz+1e-10)
   }
   assert.ok(high>.8);assert.ok(a.lookPitch<-.3)
 }
})

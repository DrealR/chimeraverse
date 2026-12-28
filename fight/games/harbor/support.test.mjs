import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mountFrame} from './rush-mounts.mjs'
import {watch,transfer,exhaust} from './support.mjs'
import {anchor_heel} from './sole-check/laws.mjs'
const {abs,hypot,cos,sin,PI}=Math
const diff=(a,b)=>hypot(a.x-b.x,a.y-b.y,a.z-b.z)
const ok=(a,b)=>assert.ok(abs(a-b)<1e-5,`${a} != ${b}`)

function model(scale=1){
 const rig={scale,feet:[{},{}]}
 return {rig,vy:0,alive:true,flinch:0,glide:{lead:1,skid:0,brake:0,struck:false,free:1}}
}
function pose(a,{x=0,h=0,z=0,yaw=0,ground=0,delta=1/30,reset=false,vx=0,vz=0,vy=0,flight=0,walk=false,gait=0,push=0}={}){
 const s=a.rig.scale
 Object.assign(a,{vx,vy,vz,visualVX:vx,visualVZ:vz})
 const b={dt:delta,y:2.05+h,vx,vz,floor:ground,reset,flight,footYaw:yaw,hit:a.flinch,gait,walk}
 for(const [i,l]of a.rig.feet.entries()){
   const X=x+(i?-.29:.29)*s
   l.hip={x:X,y:h+1.99*s,z}
   l.knee={x:X,y:h+1.16*s,z:z+.37*s}
   l.ankle={x:X,y:h+.24*s,z:z+push*s}
   l.toe={x:X+sin(yaw)*.38*s,y:h+.13*s,z:z+push*s+cos(yaw)*.38*s}
 }
 transfer(a,b)
 for(const l of a.rig.feet){
   ok(diff(l.hip,l.knee),1.023*s);ok(diff(l.knee,l.ankle),.989*s)
   assert.ok([l.hip,l.knee,l.ankle,l.toe].every(p=>Object.values(p).every(Number.isFinite)))
 }
 return structuredClone(a.rig.feet)
}
test('speed threshold and release flags agree for the full byte domain',()=>{
 for(let f=0;f<256;f++)for(let w=0;w<256;w++)assert.equal(anchor_heel(f,w),Number(!f&&w<68))
})
test('a loaded boot stays on the same patch of ground as the hips advance',()=>{
 for(const s of [.72,1,1.32])for(const hz of [20,30,60,90]){
  const a=model(s),delta=1/hz
  const original=pose(a,{vz:3,walk:true,delta})[1].ankle
  for(let i=1;i<=hz*.14;i++){
    const feet=pose(a,{z:i*delta*3,vz:3,walk:true,delta,gait:i*delta*5})
    ok(diff(original,feet[1].ankle),0)
    ok(feet[1].toe.y,.139*s)
  }
 }
})
test('an idle pivot never leaves both toes facing the old opponent',()=>{
 for(const dir of [-1,1]){
  const a=model(),base=pose(a)
  let last=0
  for(let i=1;i<=45;i++){
    const yaw=dir*PI*i/45,l=pose(a,{yaw})[1]
    ok(diff(l.ankle,base[1].ankle),0)
    assert.ok(abs(l.soleYaw-last)<.38)
    assert.ok(cos(l.soleYaw-yaw)>.84)
    last=l.soleYaw
  }
 }
})
test('lift, knockback, a new deck or an interrupted frame releases both feet',()=>{
 for(const opts of [{ground:null,flight:1,h:4},{ground:15,h:15},{delta:.34},{reset:true},{vy:9},{flight:.7},{struck:true},{recovering:true}]){
  const a=model(),base=pose(a)
  if(opts.struck)a.glide.struck=true
  if(opts.recovering)a.flinch=.86
  const next=pose(a,{...opts,x:.4})
  assert.ok(diff(base[1].ankle,next[1].ankle)>.2)
  if(opts.ground===15)ok(next[1].ankle.y,15.242)
 }
})
test('a powered coast tucks the lead foot, sweeps the rear boot and stops at rest',()=>{
 for(const sign of [-1,1]){
  const a=model()
  a.glide.lead=sign
  const feet=pose(a,{vz:52,walk:true})
  assert.ok(sign*(feet[0].ankle.z-feet[1].ankle.z)>.5)
  assert.ok(sign*(feet[0].ankle.y-feet[1].ankle.y)>.13)
  assert.ok(feet.every(l=>l.toe.y>.25))
  assert.ok(a.rig.jets>.8)
  for(let i=0;i<36;i++)pose(a)
  assert.ok(a.rig.jets<.001)
 }
})
test('the plume comes from the boot, points against travel and is absent when struck, calm or distant',()=>{
 const a=model(),lines=[],view={glow:(...v)=>lines.push(v)}
 const hue=[0,1,1],feet=pose(a,{vx:60})
 exhaust(view,a,hue,120,false,false)
 exhaust(view,a,hue,33,true,false)
 exhaust(view,a,hue,7,false,true)
 exhaust({},a,hue,7,false,false)
 assert.equal(lines.length,0)
 exhaust(view,a,hue,10,true,false)
 assert.equal(lines.length,2)
 for(let i=0;i<2;i++){
   const [p,q]=lines[i],l=feet[i]
   assert.ok(hypot(p[0]-l.ankle.x,p[1]-l.ankle.y,p[2]-l.ankle.z)<.2)
   assert.ok(p[0]-q[0]>1)
 }
 a.glide.struck=true;pose(a,{vx:80})
 exhaust(view,a,hue,9,false,false)
 assert.equal(lines.length,2)
})
test('take-off into a reversal, then a landing, stays inside the real limb lengths',()=>{
 const a=model()
 for(let i=0;i<120;i++)pose(a,{h:sin(i*PI/120)*40,flight:i>2&&i<117?1:0,vy:20*cos(i*PI/120),vx:85*sin(i*.17),vz:105*cos(i*.38),yaw:sin(i*.5)*3,push:2*sin(i*.27)})
})

test('the visor tracks the actual opponent and returns to neutral without an about-face',()=>{
 for(const hz of [20,30,60,90]){
   const a=model(),b={dt:1/hz},above=[10,16,4]
   a.rig.top={x:0,y:4,z:0};a.yaw=0
   watch(a,b,null)
   ok(a.lookYaw,0);ok(a.lookPitch,0)
   for(let i=0;i<hz;i++)watch(a,b,above)
   ok(a.lookYaw,.91);ok(a.lookPitch,-.57)
   for(let i=1;i<=hz;i++){
     const yaw=a.lookYaw,tilt=a.lookPitch
     watch(a,b,i<2?[-10,-15,4]:[i%2?.004:-.004,4,-6])
     assert.ok(abs(a.lookYaw-yaw)<=7.1/hz+1e-8)
     assert.ok(abs(a.lookPitch-tilt)<=5.5/hz+1e-8)
   }
   ok(a.lookYaw,0)
   a.alive=false;watch(a,{reset:true,dt:0},above);ok(a.lookPitch,0);ok(a.lookYaw,0)
 }
})
test('the head and boot mounts used in close-ups read the same articulated pose',()=>{
 const a=model()
 Object.assign(a,{kind:0,id:0,brace:0,yaw:0,footYaw:0,lastTaken:-3})
 const r=a.rig
 Object.assign(r,{arms:[],beams:[],run:0,lean:0,angle:0,top:{x:0,y:3.4,z:0},chest:{x:0,y:2.9,z:0},belt:{x:0,y:2,z:0}})
 pose(a,{yaw:.8})
 watch(a,{dt:0,reset:true},[12,11,4])
 const aim=mountFrame(a,0)
 assert.ok(aim.head.zx>.6&&aim.head.zy>.25)
 assert.ok(aim.boot0.zx>.57&&aim.boot1.zx>.57)
 assert.equal(aim.head,aim.cowl)
})

import {at,shift,tilt,mountsFor} from './rush-frames.mjs'
import {clamp,turn,lerp} from './rush-motion.mjs'
const {cos,sin,sqrt,PI}=Math
// Breakable parts rotate about their own centres. The same local centres
// are used when hydrating a vehicle, emitting a part and calling it home.
export const plateCentres={cowl:[0,.034,-.001]}
for(let i=0;i<2;i++){
 const s=i?-1:1
 for(const [key,xyz] of Object.entries({
   breast:[s*.262,-.003,.201],foil:[s*.258,.061,-.377],
   thigh:[0,.012,.068],shin:[0,.031,.048],knee:[0,.024,.175],
   hood:[s*.118,.047,0],guard:[0,.009,.078]}))plateCentres[key+i]=xyz
}
for(let i=2;i<10;i++)plateCentres['guard'+i]=[0,0,.033]
export const plateNames=Object.keys(plateCentres)
export function mountFrame(a,t,kit={}){
 const {here,tilt,aim,link,sin,cos,atan2}=mountsFor(a)
 const r=a.rig,k=a.kind,f={},rest=kit.rest
 const y=r.angle,yf=a.footYaw??a.yaw,b=r.belt,c=r.chest,s=r.scale
 const hit=clamp((a.lastTaken+.242-t)/.242)
 const body=link(b,c,y,1)
 const roll=Math.max(-.314,Math.min(.314,body.xy))
 const lean=Math.min(.741,atan2(body.yz*cos(y)+body.yx*sin(y),body.yy))
 const chest=a.glide?.shell?.core?{...a.glide.shell.core}:tilt(here(c,y),lean*.698,0,roll*.428)
 f.belt=a.glide?.shell?.belt?{...a.glide.shell.belt}:tilt(here(b,yf+.398*turn(y-yf)),lean*.28,0,-.056*r.lean)
 f.waist={...body,x:(b.x+c.x)*.5,y:(b.y+c.y)*.5,z:(b.z+c.z)*.5,ys:clamp(body.d/s,.477,1.12)}
 f.core=chest
 f.head=kit.head||tilt(shift(here(r.top,kit.headYaw??(a.yaw+(a.lookYaw??0)+(a.motion?.[5]||0)*.884)),0,[-.088,-.124,-.077,-.086][kit.design?.head??k]*s,.032*s),kit.headPitch??((a.lookPitch??0)+.047-.183*hit+.125*a.brace-.087*r.run+.02*sin(t*4.315+a.id)+(a.motion?.[6]||0)*.515),0,.11*r.lean)
 f.cowl=f.head
 f.waist.wide=[1.112,1.202,.971,1.163][k]
 f.core.wide=k===1?1.073:1
 for(let i=0;i<2;i++){
   const u=i?-1:1,l=r.feet[i]
   f['breast'+i]=chest
   f['foil'+i]=tilt(chest,-r.run*.162,0,u*(.016*sin(t*3.46+a.id)-.172*r.run))
   f['thigh'+i]=f['femur'+i]=link(l.knee,l.hip,yf)
   const low=link(l.ankle,l.knee,yf)
   f['shin'+i]=f['strut'+i]=low
   f['knee'+i]={...low,x:l.knee.x,y:l.knee.y,z:l.knee.z}
   f['boot'+i]=tilt(here(l.ankle,l.soleYaw??yf),clamp(((l.ankle.y-l.toe.y)/s-.103)*2,0,.557),u*.089,0)
 }
 for(let i=0;i<r.arms.length;i++){
   const u=i&1?-1:1,l=r.arms[i],b=r.beams[k===1?0:i],q=l.hand
   const upper=link(l.joint,l.base,y),lower=link(q,l.joint,y)
   f['upper'+i]=upper;f['drive'+i]=lower;f['guard'+i]=lower
   f['axle'+i]=tilt(here(l.base,y),.286*lean,0,0)
   if(i<2)f['hood'+i]=tilt(shift(f['axle'+i],u*[.087,.149,.049,.116][kit.design?.arms??k]*s,(k===1?.033:.029)*s,0),-.092-.096*r.run+.049*hit,u*.063,-u*(.1+.171*r.run+.089*a.brace))
   f['fist'+i]=b&&!rest?aim(q,{x:q.x+b.tip.x-b.base.x,y:q.y+b.tip.y-b.base.y,z:q.z+b.tip.z-b.base.z},y,0):link(q,l.joint,y,0)
 }
 if(k===1){
    const [a,b]=r.beams
    f.staff=aim(b.base,a.base,y)
 }
 return f
}
export function pivot(g,name,s){
 const xyz=plateCentres[name]
 return xyz?shift(g,xyz[0]*s,xyz[1]*s,xyz[2]*s):g
}
export function unpivot(g,name,s){return pivot(g,name,-s)}
export function away(g,name,i,s,gap){
 const sign=i&1?-1:1,n=Number(name.at(-1))||0,u=n%2?-1:1
 const x=(.613+.08*(i%3))*u,y=sin(1.571*i+.162)*.65,z=/foil/.test(name)?-.911:/breast|knee/.test(name)?.899:.376
 const f=pivot(g,name,s)
 const p=shift(f,x*s*gap,(name==='cowl'?1.347:y)*s*gap,z*s*gap)
 return unpivot(tilt(p,.11*gap*sign,-.351*u*gap,.148*gap*u),name,s)
}

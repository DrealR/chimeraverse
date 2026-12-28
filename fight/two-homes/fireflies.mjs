// The atlas is a picture of the trip that actually arrived. Bow the lines
// apart in the high view for readability. The points on the way stay at
// their measured position. One sparse necklace of lights on small screens.
import {ports} from './ports.mjs'
import {roads} from './keeps.mjs'
import {goods,placement,distance,source} from './parcels.mjs'
import {weather} from './weather.mjs'
import {groundHeightAt} from './spec.mjs'
const tau=Math.PI*2,{sin,cos,min,max}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const above=(a,x,y,z)=>[a[0]+x,a[1]+y,a[2]+z]
export function replayPath(s,t,base,high){
 const path=t.path
 return u=>{
   const along=Math.max(0,Math.min(1,u))*(path.length-1)
   const i=min(path.length-2,Math.floor(along)),m=along-i
   const point=path[i].map((v,j)=>v*(1-m)+path[i+1][j]*m)
   const at=sub(s.arch.sample(...point),base)
   if(high){
     const offset=(t.home===1?1:-1)*sin(Math.PI*u)*(920+260*t.origin)
     at[1]+=offset;at[2]+=offset*.62
   }
   return at
 }
}
function lightRoads(ink,s,cam,base,a,calm,phone){
 if(!cam.overview&&!cam.inSpace)return
 for(const t of roads(a,s.time)){
   const travel=replayPath(s,t,base,cam.overview),k=t.glow/180
   const color=ports[t.origin].color
   if(cam.overview){
     ink.curve(travel,phone?10:18,40+k*71,color,.82*k)
     for(let i=0;i<(phone?2:4);i++){
       const u=calm ? .2*i+.1 : (i*.29+s.time*.078)%1
       ink.bead(travel(u),132+86*k,color,k*(.18+1.42*sin(Math.PI*u)))
     }
   }else{
     const n=phone?16:36
     for(let j=0;j<=n;j++){
       const u=j/n,r=travel(u)
       if(distance(sub(cam.eye,base),r)>4800)continue
       ink.bead(r,4.3+2*k,color,k*(calm?1:.85+.53*cos(u*32-s.time*4)))
     }
   }
 }
}
// Baked silhouettes use at most four blocks per find. The light reads
// weight, age and the actual number of hands. No new texture or pass.
function relic(view,ink,mat,at,i,scale,clock,phone){
 const c=ports[i].color,phase=clock*.92
 const v=(x,y,z)=>above(at,x*scale,y*scale,z*scale)
 const rim=(h,r,n=1)=>ink.curve(u=>v(cos(tau*u)*r,h+.11*sin(tau*u)*n,sin(tau*u)*r),phone?8:14,.053*scale,c,.98)
 const stone=(p,size,paint,yaw=phase,roll=0)=>{
   const x=sin(roll*.5),w=cos(roll*.5),y=sin(yaw*.5),q=cos(yaw*.5)
   view.cube(...p,size*scale,x*q,y*w,-x*y,w*q,paint,19+i,18,8)
 }
 switch(i){
   case 0:
     stone(at,.92,mat.glassEdge,phase,.76)
     rim(0,1.12,4);ink.bead(at,.82*scale,c,1.3);break
   case 1:
     for(let k=0;k<3;k++){
       const u=k*tau/3+phase*.3
       const root=v(0,-.5,0),tip=v(cos(u)*.66,.6,sin(u)*.66)
       ink.line(root,tip,.17*scale,c,.91);stone(tip,.53,mat.glassWarm,u,.28)
     }
     rim(-.19,.51);break
   case 2:
     for(let h=-1;h<2;h++)stone(v(h*.67,0,0),.72,mat.steel,0,.22)
     for(const h of [-.31,.31])ink.line(v(-1,h,.37),v(1,h,.37),.09*scale,c,1.2)
     break
   case 3:
     stone(v(0,-.36,0),.64,mat.glassWarm,phase,.68)
     rim(-.46,.61);rim(.45,.37)
     ink.curve(u=>v(.48*sin(tau*2*u+phase),1.28*u-.57,.48*cos(tau*2*u+phase)),phone?12:25,.1*scale,c,1.32)
     ink.bead(v(0,.08,0),.51*scale,c,1.25);break
   case 4:
     for(const h of [-1,1])stone(v(.34*h,.16,0),.76,mat.glassEdge,.23*h,.69*h)
     stone(v(0,-.25,0),.81,mat.glassEdge,.8,.67)
     rim(-.1,1.03,5);ink.bead(at,(.64+.13*sin(clock*3))*scale,c,1.22)
 }
}
export function lights(view,ink,s,cam,base,calm,phone,paints){
 const a=goods(s)
 if(!a)return
 const clock=calm?0:s.time
 lightRoads(ink,s,cam,base,a,calm,phone)
 for(const w of a.lots){
   const p=s.planets[w.origin],c=ports[w.origin].color
   const site=placement(s,w,groundHeightAt),unit=w.unit
   if(!site)continue
   let where
   if(site.carrier){
     const body=site.carrier
     where=above(body.worldPos,body.face[0]*1.09,1.08,body.face[2]*1.09)
   }else if(site.sail)where=s.arch.sample(...site.sail)
   else where=above(s.planets[site.planet].top,...site.pos)
   const at=sub(where,base)
   if(cam.overview){
     if(!unit)continue
     const count=unit.ids?.length??0
     ink.bead(at,190+count*77,c,1.55)
     if(count)ink.curve(u=>above(at,cos(tau*u)*(255+count*110),sin(tau*u)*(255+count*110),0),12,39,c,1.21)
     continue
   }
   if(!unit&&distance(cam.eye,p.top)<520){
     const h=weather(s,p.index),ring=sub(above(p.top,...source(p,groundHeightAt)),base)
     if(h?.warning){
       const wave=h.active?1.4:.56+.22*cos(clock*7)
       ink.curve(u=>above(ring,18*cos(u*tau),.08,18*sin(u*tau)),phone?16:28,.18,[2,.31,.12],wave)
       for(let n=0;n<(phone?5:10);n++){
         const u=tau*n/(phone?5:10)+clock*.73
         ink.line(above(ring,17.8*cos(u),0,17.8*sin(u)),above(ring,18*cos(u),.95+3*h.power,18*sin(u)),.1,c,wave)
       }
     }
   }
   if(distance(where,cam.eye)>420)continue
   if(!unit){
     at[1]+=.34+.19*sin(clock*1.87)
     ink.line(above(at,0,-1,0),above(at,0,6.5,0),.06,c,.62)
     ink.bead(above(at,0,6.5,0),.38,c,1)
   }
   relic(view,ink,paints,at,w.origin,unit?.ids?.length>1?1.12:unit?.ids?.length ? .53 : .93,clock,phone)
   if(unit?.ids)for(const i of unit.ids){
     const f=s.fighters[i],hands=above(sub(f.worldPos,base),f.face[0]*.52,1.02,f.face[2]*.52)
     ink.line(hands,at,.073,c,1)
   }
 }
 if(cam.overview||cam.inSpace)return
 for(const side of [0,1]){
   const p=s.planets[side]
   if(p.broken||distance(cam.eye,p.top)>510)continue
   for(const w of a.lots){
     const n=w.bank[side]
     if(!n)continue
     const c=ports[w.origin].color,phase=2.46+w.origin*1.74
     const here=above(sub(p.top,base),p.yardAt[0]+11*cos(phase),p.yardAt[1],p.yardAt[2]+11*sin(phase))
     const high=above(here,0,2+.88*min(n,4),0)
     ink.line(here,high,.16,c,.95);relic(view,ink,paints,high,w.origin,.86,clock,phone)
   }
 }
}

// The Games Keeper. Bring the original Breakwater match lens into a Chimera
// fight. Work in the city's coordinates. Add the planet offset only at draw.
import {composeLens} from './match-lens.mjs'
const {hypot,abs,min,max,atan2,cos,sin,exp,PI,tan}=Math
const Y=[0,1,0],Z=[0,0,-1]
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const sub=(a,b)=>add(a,b,-1)
const mix=(a,b,k)=>add(a,sub(b,a),k)
const mul=(v,k)=>v.map(x=>x*k)
const length=a=>hypot(...a)
const distance=(a,b)=>length(sub(a,b))
const norm=(v,d=Z)=>length(v)>1e-4?mul(v,1/length(v)):d
const side=f=>norm([-f[2],0,f[0]],[1,0,0])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const valid=v=>v?.length===3&&v.every(Number.isFinite)
const stop=(n,low,high)=>max(low,min(high,n))
export function clear(a,b,blocked,padding=0){
  if(!valid(a)||!valid(b))return false
  if(!blocked)return true
  const ray=sub(b,a),d=length(ray)
  if(d<.001)return !blocked(b)
  const n=min(144,Math.ceil(d/.65))
  for(let i=1;i<=n;i++){
    const p=add(a,ray,i/n)
    if(i/n*d<=padding&&i<n)continue
    if(blocked(p))return false
  }
  return true
}
export function projects({eye,f,r,fov},p,aspect=16/9){
  const q=sub(p,eye),z=dot(f,q),w=z*tan(fov/2),x=dot(q,r)
  const y=Math.sqrt(max(0,dot(q,q)-z*z-x*x))
  return z>1.25&&abs(x)<w*aspect*.76&&y<w*.62
}
function shot(eye,target,fov,mode){
  const f=norm(sub(target,eye)),r=side(f)
  return {eye,f,r,fov,mode,far:distance(eye,target),whole:false,cut:true}
}
function actor(g,k,at){
  const f=g.s.f[k],a=at[k],m=g.stats?.[k]?.morph
  const v=f.v||[0,0,0],z=f.face??Z
  const q=m?stop(1-m.car-2*m.wing,-1,1):1
  // Breakwater measures from tyres. Align its chest to the actual body.
  const lift=m?2.2*(1-m.car-m.wing)+.75*m.car+1.28*m.wing:2.35
  return {id:k,x:a[0],y:a[1]-lift,z:a[2],team:f.side,
    vx:v[0],vy:v[1],vz:v[2],yaw:atan2(z[0],z[2]),q,unfolded:abs(q),
    saberOn:!!(f.act&&['cut','strike'].includes(f.act.kind)),beamActive:!!(f.seam||f.draw)}
}
const choices=['lock','side','front','lock','overhead','side']
const fallback=['lock','side','front','overhead']
// Neural Arena, BattleCanvas3D, clash response. Evaluate the three decay
// bands analytically at simulation time, so drops and slow motion do not
// stretch an impact. Keep the old timing, scale the travel to a human body.
// No negative flash. This never changes a player camera or a physics tick.
export function response(t){
  if(!Number.isFinite(t)||t<0)return {zoom:0,shake:0}
  const b=.8/1.5,c=b+.4/2.5
  const z=t<b?1.5-t*1.5:t<c?.7-(t-b)*2.5:max(0,.3-(t-c)*4)
  return {zoom:sin(PI*z)*z,shake:max(0,.7-t*(.05/.03))}
}
export function ringside({calm=false}={}){
 let prev=null,since=0,manual=0,match=null
 return function compose(g,{follow,foe,at,base,dt,look,aspect,solid,playing}){
   if(match!==g){prev=null;since=0;match=g;manual=0}
   if([...(look?.look??[]),...(look?.turn??[]),...(look?.drag??[])].some(x=>abs(x)>.015)||abs((look?.scale??1)-1)>.01)manual=5
   manual=max(0,manual-dt)
   const a=at[follow],b=at[foe],hero=g.s.f[follow]
   if(!g.show||playing||manual||!hero||hero.out||g.result||!valid(a)){prev=null;return manual?{...base,manual:true}:base}
   const aim=add(a,Y,.48),pair=valid(b)&&foe!==follow&&!g.s.f[foe]?.out
   const rival=pair?add(b,Y,.48):null,gap=pair?distance(aim,rival):1e6
   const evt=g.broadcast?.().event
   const clash=pair&&((evt?.name==='Beam clash'&&((evt.i===follow&&evt.j===foe)||(evt.i===foe&&evt.j===follow)))||hero.seam&&g.s.f[foe].seam)
   const close=pair&&gap<(clash?74:36)
   const actors=[actor(g,follow,at)]
   if(pair)actors.push(actor(g,foe,at))
   const frame={actors,clash:clash?{aIndex:0,bIndex:1,active:true}:null}
   const same=prev?.follow===follow
   since=same?since+dt:0
   const first=clash?'lock':same&&since<3.4?prev.mode:close&&gap<16?'lock':choices[(follow+Math.floor(g.s.time/4)+g.seed)%choices.length]
   const dive=g.many===30&&a[1]<-.5,blocked=p=>(dive?(p[1]<-46.5||p[1]>-.25):p[1]<1.3)||solid(...p)
   function usable(q,both){
     if(!valid(q.eye)||distance(q.eye,aim)<4||blocked(q.eye)||!projects(q,aim,aspect)||!clear(aim,q.eye,blocked,.7))return false
     return !both||projects(q,rival,aspect)&&clear(rival,q.eye,blocked,.65)
   }
   let best=null,spare=null
   const modes=new Set([first,...(close?fallback:['side','lock','front','overhead'])])
   for(const mode of modes){
      const v=composeLens({},frame,0,aspect,mode,pair?1:-1)
      const focus=mode==='lock'&&close?mix(aim,rival,.49):mix(aim,v.target,min(.24,2/max(1,distance(aim,v.target))))
      // The old lens frames vehicles. Keep its bearing, then move closer
      // for an exchange on foot. Never discard the original if it fits.
      const reach=mode==='lock'&&close?max(8.5,gap*.68+2):mode==='overhead'?19:12
      const d=distance(focus,v.eye),near=add(focus,sub(v.eye,focus),min(1,reach/max(.01,d)))
      let eye=near
      // A reversing fighter or a fast vertical drop can bring the old car
      // camera under the street. Check the reverse angle before a hard cut.
      for(let i=0;i<(d>reach+.2&&close?4:2);i++){
        if(i===2)eye=v.eye
        if(i%2)eye=[2*focus[0]-eye[0],max(eye[1],focus[1]+3),2*focus[2]-eye[2]]
        const lens=shot(eye,focus,stop(v.fov*PI/180+.13,.83,1.15),mode)
        if(!usable(lens,false))continue
        if(!spare)spare=distance(eye,aim)>17?null:shot(eye,aim,lens.fov,mode)
        if(!close||projects(lens,rival,aspect)&&clear(rival,eye,blocked,.65)){best=lens;break}
      }
      if(best)break
   }
   const both=!!best&&close
   best??=spare
   if(!best&&usable(base,false))best={...base,mode:'street'}
   if(!best){
     const yaw=atan2(hero.face[0],hero.face[2])
     for(const pitch of (dive?[-.28,.35,-.79,.91]:[.4,.88,1.36])){
       for(const d of [0,1,-1,2,-2,3]){
         const angle=yaw+d*PI/3,dir=[-sin(angle)*cos(pitch),sin(pitch),-cos(angle)*cos(pitch)]
         const eye=add(aim,dir,pitch>1?14:9)
         const s=shot(eye,aim,1.02,'street')
         if(usable(s,false)){best=s;break}
       }
       if(best)break
     }
   }
   if(!best){prev=null;return base}
   if(same&&prev.mode===best.mode&&dt<=.22&&distance(prev.eye,best.eye)<21){
      const t=1-exp(-dt*11)
      // Damp in the fighter's frame so glides do not lag behind a boost.
      const eased=mix(add(prev.eye,sub(aim,prev.aim)),best.eye,t)
      const target=add(best.eye,best.f,best.far)
      const smooth=shot(eased,target,best.fov,best.mode)
      if(usable(smooth,both)){best=smooth;best.cut=false}
   }
   if(!same||prev.mode!==best.mode)since=0
   prev={follow,mode:best.mode,eye:best.eye,aim}
   if(!calm&&evt?.name==='Beam clash'&&(evt.i===follow||evt.j===follow)){
      const t=g.s.time-evt.t,{shake,zoom}=response(t)
      if(shake||zoom){
        const fov=stop(best.fov-.06*zoom,.78,1.27)
        const punch=shot(add(best.eye,best.r,.11*shake*sin(68*t)),add(best.eye,best.f,best.far),fov,best.mode)
        if(usable(punch,both))return {...punch,cut:best.cut}
      }
   }
   return best
 }
}

// The eye camera never switches seats here. Turn toward visible action
// before the nose reaches masonry. If grappled, rise to the brow or step
// the lens a fraction forward so the two bodies do not fill the picture.
export function pointOfView(role,lens,{a,b,base,solid,face,velocity,zoom='normal'}){
 if(!valid(a)||!valid(b)||!valid(base)||!lens)return lens
 const inside=role==='opponent',body=inside?b:a,rival=inside?a:b
 const aim=add(body,Y,.59),target=add(rival,Y,.54),toward=norm(sub(target,aim),lens.f)
 const near=distance(aim,target)
 const blocked=p=>p[1]<.5||!!solid?.(p)
 if(role==='first-person'||inside){
   const facing=norm(face??lens.f,lens.f),get=v=>norm(v,lens.f)
   const eye=add(lens.eye,base,-1)
   const on=near>1&&near<61&&dot(toward,facing)>-.08&&clear(eye,target,blocked)
   const desired=on?get(mix(lens.f,toward,.78)):lens.f
   const lifted=near<2.1?1.05:0
   const eyes=[add(eye,Y,lifted),add(aim,Y,1.1),add(aim,Y,.22),aim]
   for(const origin of eyes){
     if(blocked(origin)||!clear(aim,origin,blocked,.18))continue
     const sideway=side(desired)
     for(const f of [desired,toward,get(add(desired,sideway,.85)),get(add(desired,sideway,-.85)),get(add(desired,Y,.75)),get(add(desired,Y,1.7))]){
        if(!clear(origin,add(origin,f,min(3.6,max(1.7,near))),blocked))continue
        return {...lens,eye:add(origin,base),f,r:side(f),fov:near<4?1.45:1.24,aside:body}
     }
   }
   return lens
 }
 if(role!=='x')return lens
 const start=sub(lens.eye,base),dotAt=near<30?mix(aim,target,.19):aim
 const F=zoom==='close'?.83:zoom==='wide'?1.3:1.09
 const flat=velocity&&length(velocity)>12?velocity:face??lens.f
 const yaw=atan2(flat[0],flat[2])
 const candidates=[start]
 for(const tilt of [.42,.85,1.3])for(const n of [.1,-.9,.9,-1.65,1.65,PI]){
    const r=tilt>.8?10:8
    candidates.push(add(aim,[-sin(yaw+n)*cos(tilt),sin(tilt),-cos(yaw+n)*cos(tilt)],r))
 }
 let safe=null
 for(const eye of candidates){
   if(distance(eye,aim)<4.2||blocked(eye)||!clear(aim,eye,blocked,.55))continue
   const q=shot(eye,dotAt,F,'shoulder')
   if(!projects(q,aim))continue
   const at={...lens,eye:add(eye,base),f:q.f,r:q.r,fov:F}
   if(near>34||projects(q,target)&&clear(target,eye,blocked,.62))return at
   safe??=at
 }
 return safe??lens
}

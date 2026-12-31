// A level horizon and a moving midpoint. Each shot is measured in the
// fighter's local frame. Moving into a wall interrupts the ease immediately.
export {rival} from './match-lens.mjs'
import {protectLead} from './reverse.mjs'
import {moreRoom,silhouetteRoom,screened,flightRoom} from './room.mjs'
import {coverage} from './scene-angle.mjs'
import {uniformFor} from '../harbor/foundry.mjs'
import {portrait,podium} from './podium.mjs'
import {axle} from '../harbor/suspension.mjs'
import {clear} from '../harbor/angles.mjs'
import {keep_pair} from './pair-check/laws.mjs'
import {subject,throughLens} from './contact-shot.mjs'
import {beside} from '../harbor/beam-lens.mjs'
const {hypot,sin,cos,atan2,tan,max,min,abs,PI,exp}=Math
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const add=(a,b,t=1)=>[a[0]+t*b[0],a[1]+t*b[1],a[2]+t*b[2]]
const sub=(a,b)=>add(a,b,-1),len=v=>hypot(...v),mix=(a,b,t)=>add(a,sub(b,a),t)
const good=v=>v?.length===3&&v.every(Number.isFinite)
const norm=(v,d=[0,0,-1])=>len(v)>.00001?v.map(x=>x/len(v)):d
const Y=[0,1,0],clamp=(v,lo,hi)=>max(lo,min(hi,v))
// The original wall window already clips cities and moving rubble.
// Give it this camera's own pair, with a quiet edge. Never reveal a rival in player mode.
export function sightline(g,i,j,a,b,lens){
 if(g?.result&&podium(g))return [] // The portrait already has a clear path. Keep the road solid.
 const tint=[.055,.11,.13]
 if(!g?.show||g.many!==30||g.seat>=0||i<0||!good(a))return []
 const make=(slot,p)=>({at:add(p,Y,.26),r:max(uniformFor(g.people?.[slot])?.kind==='rush'?3.3:2.38,lens?.window?.[slot]??0),color:tint})
 const lead=make(i,a)
 return [lead,j>=0&&j!==i&&good(b)&&(lens?.contest||len(sub(a,b))<30)?make(j,b):lead]
}
export function fieldCamera(){
 const scene=coverage(),last=new Map(),endShot=throughLens(),clash=beside()
 return function focus(role,{g,i,j,a,b,at,base,solid,dt,face,zoom='normal',aspect=16/9}){
    if(!g?.show||g.many!==30||!['x','first-person','kick'].includes(role)||!good(a)||!good(base))return null
    // Frame where the body is painted. Tyres settle below the pilot's
    // collision centre, which used to put a racing car under the score.
    const contact=subject(g,i)
    if(contact&&contact.other!==j){j=contact.other;b=typeof at==='function'?at(j):g.s.f[j].x}
    const hero=g.stats?.[i]?.morph,road=hero?.car??0
    const centre=(p,k,h)=>{const q=g.stats?.[k]?.morph?.car??0
      if(q<=.001||!g.s?.grid?.district)return add(p,Y,h)
      return add(axle(g.s.grid,p,q,.90),Y,h*(1-q)+.18*q)}
    const A=centre(a,i,.12),B=good(b)&&j>=0&&j!==i?centre(b,j,.18):A,d=sub(B,A),gap=len(d)
    const orbit=!!g.flight,dive=!orbit&&A[1]<-.35
    const highDesk=role==='first-person',link=!!(g.s?.f?.[i]?.seam||g.s?.f?.[i]?.hold||g.s?.f?.[j]?.seam)
    // Follow the lead out of a chase. At a distance the second body used
    // to pull the lens back over dark water and both bodies went under
    // the graphics. Keep real exchanges and arriving hits in the shot.
    const duo=keep_pair(+link,min(255,Math.ceil(gap*4)))
    const edge=link?25:14,fadeTo=link?47:highDesk?34:role==='kick'?41:29
    const dr=orbit||duo?0:clamp((gap-edge)/(fadeTo-edge),0,1)
    const weightB=1-dr*dr*(3-2*dr)
    const span=gap*weightB
    const close=gap>.4&&gap<(orbit?(highDesk?34:role==='x'?14:21):dive?23:fadeTo)
    const framePair=close&&(orbit||duo||dr<.18)
    const anchor=close&&weightB<1?mix(A,B,weightB):B
    const high=role==='first-person',broad=role==='kick'
    const kit=uniformFor(g.people?.[i]),fan=kit?.kind==='rush'&&kit.index===3
    const blades=fan&&!high
    const old=last.get(role),same=old&&old.g===g&&old.i===i
    if(g.result){
       const shot=portrait(role,{g,i,a:A,base,face,solid,old:same?old:null,dt})
       if(shot){
          last.set(role,{i,j,g,A,offset:shot.offset,portrait:true,heading:shot.heading,turn:shot.turn,sky:shot.sky})
          return shot
       }
    }
    const fov=(high?.90:broad?.95:zoom==='wide'?1.14:zoom==='close'?.86:.995)
    const trail=!high&&!broad
    const weight=trail?min(.36-.11*road,(4.5-1.3*road)/max(1,abs(d[1]))):high?.5:.46
    const aim=close?mix(A,anchor,weight):add(A,good(face)?face:[0,0,-1],.8)
    const distance=orbit?(close?(high?10.2:broad?8.4:7.9)+span*(high?.48:broad?.39:.27):high?12:9.8):close?dive?clamp((high?10:8.4)+span*.42,9,21):fan?clamp(9.75+span*.48,10,45):high?clamp(10.7+span*.55,10.7,71):broad?clamp(8.82+span*.59,9,46):clamp(8.55+1.58*road+span*(.37+.11*road),9.1,30):high?12.5:11.6
    const runs=good(face)?face:[0,0,-1],side=close&&hypot(d[0],d[2])>1.8?d:runs
    const heading=atan2(side[0],side[2])
    // The high camera knows north even while a fighter spins around.
    const bearing=high?.35+(g.course??0)*.86:blades&&good(face)&&gap<13?atan2(face[0],face[2])+(broad?2.51:.49):heading+(broad?PI*.48:.38)
    const blocked=p=>orbit?false:(dive?(p[1]>-.6||p[1]<-46.5):(p[1]<.5&&A[1]>0))||solid?.(p)
    const make=(eye,q,kind)=>{
       const f=norm(sub(q,eye)),r=norm([-f[2],0,f[0]],[1,0,0])
       return {eye,f,r,fov,mode:kind,far:len(sub(q,eye)),whole:false,cut:true,aside:null}
    }
    const projects=(o,p)=>{
       const v=sub(p,o.eye),z=dot(v,o.f),x=dot(v,o.r),half=z*tan(fov/2)
       return z>3&&abs(x)<half*aspect*.78&&dot(v,v)-z*z-x*x<Math.pow((half*.65),2)
    }
    const covers=(o,p)=>projects(o,p)&&clear(p,o.eye,blocked,.82)
    const framed=o=>{
       if(!trail)return true
       const v=sub(A,o.eye),z=dot(v,o.f),x=dot(v,o.r),half=z*tan(fov/2)
       // Keep the featured fighter in the clear central band, including
       // at the fast end of a chase. No extra draw calls or GPU readback.
       return z>5.4+road&&abs(x)<half*aspect*.6&&max(0,dot(v,v)-z*z-x*x)<Math.pow((half*(.46-.15*road)),2)
    }
    const valid=o=>!blocked(o.eye)&&framed(o)&&covers(o,A)&&(!blades||len(sub(o.eye,A))>6.4)&&clear(a,o.eye,solid,.2)
    const both=o=>!framePair||covers(o,B)
    const low=dive?(high?.29:broad?-.16:.07):high?.99:blades?.16:broad?.33:.32,kind=high?'stratos':broad?'side':'trail'
    // The eye rides the midpoint. A stable look direction survives a
    // crossing or a change in the vertical order of the combatants.
    // Budget distance from projected body bounds in the camera frame.
    const active=same&&!old.portrait&&good(old.f)&&dt>0&&dt<.47&&
       (orbit&&g.seat<0&&old.orbit||len(sub(A,old.A))<64)
    const tau=active?min(dt,.1):0
    const wide=tan(fov*.5)*aspect,half=tan(fov*.5)
    const turns=n=>atan2(sin(n),cos(n))
    const lastYaw=active?atan2(old.f[0],old.f[2]):bearing
    const lastPitch=active?Math.asin(clamp(-old.f[1],-1,1)):low
    // When two chests line up along the boom, take a three-quarter
    // angle. Pick the nearer shoulder instead of cutting across faces.
    let target=bearing,tiltTo=low
    if(close&&gap<17&&hypot(d[0],d[2])>1.8){
       const turn=turns(lastYaw-heading),side=sin(turn)<0?-1:1
       if(trail)target=heading+side*(road>.6?.61:.99)
       if(high&&abs(d[1])>gap*.61)tiltTo=.56
       if(high&&abs(cos(turn))>.88&&abs(d[1])>gap*.34)target=heading+side*(cos(turn)>0?.84:PI-.84)
    }
    let delta=turns(target-lastYaw)
    if(broad&&abs(delta)>PI*.5)delta=turns(delta+PI)
    const yaw=active?lastYaw+clamp(delta*(1-exp(-tau*(high?1.7:2.3))),-1.36*tau,1.36*tau):target
    const pitch=active?lastPitch+clamp(tiltTo-lastPitch,-1.23*tau,1.23*tau):tiltTo
    // A large fan stays open as a clash unwinds. Size the next camera
    // from the extended blades as well, so the falling pilot stays whole.
    const body=fan?(g.seat<0&&!orbit?6.7:2.66):2.42,limit=orbit?(high?32:broad?23:17):dive?26:high?79:broad?57:35
    const compose=(theta,tilt,q=aim,pair=close)=>{
       const cp=cos(tilt),sp=sin(tilt),sx=sin(theta),cz=cos(theta)
       const f=[sx*cp,-sp,cz*cp],r=[-cz,0,sx],u=[sx*sp,cp,cz*sp]
       const fit=(p,k)=>{
          const v=sub(p,q),z=dot(v,f)
          return max((abs(dot(v,r))+k)/(wide*.85),(abs(dot(v,u))+k)/(half*.79),6.3)-z
       }
       const need=max(fit(A,body),pair?fit(anchor,2.18):0)
       let d=max(need,pair?distance:(high?11.8:9.65))
       if(active&&old.far>0){
          // Moving out to reveal a body has priority. On approach, avoid
          // stranding distant specks while two fighters are already touching.
          const eased=old.far+(d-old.far)*(1-exp(-tau*(d<old.far?10.5:7.5)))
          d=max(need,min(d*(gap<8?1.085:1.25),eased))
       }
       d=min(d,limit)
       const eye=add(q,f,-d)
       return {eye,r,f,fov,mode:kind,far:d,whole:false,cut:!active,aside:null}
    }
    let best=null,single=null,saved=null,veiled=0
    const consider=o=>{
       if(!valid(o))return false
       single??=o
       if(active&&projects(o,B)&&gap<30)saved??=o
       if(!both(o))return false
       best=o
       return true
    }
    const initial=compose(yaw,pitch)
    if(orbit&&g.seat<0){
       // The map camera can change shoulders when a wall closes in. In
       // flight keep its limited turn rate and slide in the picture plane.
       // Choose depth from the overlap of the two safe screen rectangles.
       const near=high?25.8:broad?18.35:15.15
       const stageEnd=high?34:broad?25.5:20
       const fade=clamp((stageEnd-gap)/(stageEnd-near),0,1)
       const paired=j>=0&&i!==j&&fade>0
       const ahead=active?add(old.offset,old.f,old.far):sub(aim,A)
       const focus=mix(ahead,sub(aim,A),active?1-exp(-tau*8):1)
       const pose=(turn,up,extra,side=0,lift=0)=>{
          const o=turn||up?compose(yaw+turn,clamp(pitch+up,-1.2,1.32),A,false):{...initial}
          const {r,f}=o,u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
          const x=dot(d,r),y=dot(d,u),z=dot(d,f)
          const margins=(n,scale,pad)=> (abs(n)+pad-scale*.745*z)/(scale*(.745+.605))
          const fit=paired?max(margins(x,wide,1.85),margins(y,half,1.75),4.75-z):0
          const need=max(7.3,min(high?36:broad?27:23,fit*fade))
          const want=max(need,min(limit,distance))
          const delta=active?clamp((want-old.far)*(1-exp(-tau*6.3)),-tau*42,tau*59):0
          const back=max(need,active?old.far+delta:want)+extra
          const slide=(axis,n,scale,pad,shift)=>{
             const room=max(0,back*scale*.605-pad)
             const rest=clamp(dot(focus,axis)+shift,-room,room)
             if(!paired)return rest
             const span=max(0,(back+z)*scale*.745-.55)
             const aim=clamp(clamp(rest,n-span,n+span),-room,room)
             return rest+(aim-rest)*fade
          }
          const h=slide(r,x,wide,1.25,side),v=slide(u,y,half,1.15,lift)
          o.eye=add(add(add(A,f,-back),r,h),u,v)
          o.far=back
          return o
       }
       best=flightRoom({g,i,at,a,view:pose(0,0,0),pose})
    }else consider(initial)
    // Ride out a brief obstruction on the same side. Only a spectator
    // can use the cutaway. The eye itself always stays outside scenery.
    if(!best&&active&&g.seat<0&&gap<9&&(old.veiled??0)<.074&&
       !blocked(initial.eye)&&projects(initial,A)&&projects(initial,B)&&framed(initial)){
       best=initial;veiled=(old.veiled??0)+tau
    }
    if(!best&&active)consider(compose(lastYaw,lastPitch))
    if(!best&&active){
       for(const ratio of [.86,.72,.58]){
          const q=compose(yaw,pitch)
          q.eye=mix(aim,q.eye,ratio);q.far*=ratio
          if(q.far>8.6&&consider(q))break
       }
    }
    if(!best&&active){
       // Slip around a parapet near the last angle before cutting away.
       for(const [dy,dp] of [[0,.16],[0,-.16],[-.23,0],[.23,0],[0,.36],[-.52,.13],[.52,.13]]){
          if(consider(compose(yaw+dy,clamp(pitch+dp,-1.16,1.28))))break
       }
    }
    if(!best&&saved)best={...saved,cut:false}
    if(!best&&active&&abs(A[1])<3.8){
       // At a crossing of the waterline, switch the eye to the other
       // side of the surface. Preserve its bearing even on a fast dive.
       const plane=dive?-.95:1.25
       for(const h of [plane,plane+(dive?-2.4:2.4),plane+(dive?-5:5)]){
          const pair=close&&gap<12,q=pair?aim:A
          const sep=pair?min(14,max(9,8+gap*.6)):10
          const eye=add(q,[sin(yaw),0,cos(yaw)],-sep);eye[1]=h
          if(consider(make(eye,q,kind)))break
       }
    }
    if(!best&&active&&g.seat<0&&gap<9){
       // A tunnel can be too narrow to fit a camera boom. Before
       // reversing the angle, check an open mount over the same shoulder.
       for(const h of [0,.39,-.42,.91,-.91]){
         const q=compose(yaw+h,clamp(pitch*.68,-1,1))
         if(!blocked(q.eye)&&projects(q,A)&&projects(q,B)&&framed(q)){
            best=q;veiled=(old.veiled??0)+tau;break
         }
       }
    }
    if(!best&&active){
       // Keep the shot of the attacker after a long launch if there is
       // no nearby angle where both are in sight. Do not chase a 180 cut.
       if(single&&(!close||gap>16)&&projects(single,B))best=single
    }
    if(!best&&active){
       const q=compose(yaw,pitch,A,false)
       if(valid(q)){single??=q;if(!close||gap>19)best=q}
    }
    if(!best){
      for(const pitch of (dive?[low,-.39,.56,-.8]:[low,high?.86:.67,high?1.34:1.12])){
       for(const turn of [0,-.6,.66,1.56,-1.56,PI]){
         const yaw=bearing+turn,dir=[-sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)]
         const eye=add(aim,dir,distance)
         const q=make(eye,aim,kind)
         if(!valid(q))continue
         single??=q
         if(both(q)){best=q;break}
       }
       if(best)break
      }
      if(!best&&single&&close&&gap<14&&projects(single,B))best=single
      if(!best){
        for(const pitch of (dive?[low,-.46,.52]:[low,.76,1.25]))for(let n=0;n<6&&!best;n++){
          const angle=bearing+n*PI/3,dir=[-sin(angle)*cos(pitch),sin(pitch),-cos(angle)*cos(pitch)]
          const q=make(add(A,dir,high?14:8.7),A,kind)
          if(valid(q))best=q
        }
      }
      best??=single
      if(!best){
         // A collapsed street may surround the fighter. Search the open
         // pocket first, then a clear mount beyond the obstruction. Only
         // spectator mode has a wall window to use in the second case.
         let mount=null
         const yawStep=2.39996322973
         for(const rad of [9.6,7.26,6.58,13.8,18.6,23.4,34,52,74]){
            for(let step=0;step<13;step++){
               const turn=yaw+step*yawStep
               const tilt=step===0?pitch:step===1?.06:step===2?-.49:
                 (dive?[-.24,.28,-.73,.69]:[.23,-.46,1.21,.66,-1.15])[step%(dive?4:5)]
               const ray=[-sin(turn)*cos(tilt),sin(tilt),-cos(turn)*cos(tilt)]
               const centre=close&&gap<8?aim:A
               const eye=add(centre,ray,rad)
               if(blocked(eye))continue
               const q=make(eye,centre,kind)
               if(!projects(q,A))continue
               mount??=q
               if(clear(a,eye,solid,.2)&&covers(q,A)){best=q;break}
            }
            if(best||mount&&rad>=13.8)break
         }
         best??=mount
         if(!best){
            // No hard-coded overhead fallback. Test every height against
            // the city, including the space above a covered flyover.
            const top=max(128,(g.s?.grid?.Y??0)*(g.s?.grid?.cell??1)+14)
            for(let n=8;n<=top&&!best;n+=5){
               const eye=[A[0]+.25,A[1]+n,A[2]+.25]
               if(!blocked(eye))best=make(eye,A,kind)
            }
            if(!best)return null
         }
      }

    }
    if(!(orbit&&g.seat<0)&&close&&gap<8&&!projects(best,B)){
       // Preserve the mount while retargeting the composition. The rival
       // may be a whole storey below the lead in a sunken courtyard.
       const pair=make(best.eye,mix(A,B,.5),kind)
       if(projects(pair,A)&&projects(pair,B)&&framed(pair))best={...pair,cut:best.cut}
    }
    // The middle of the lens can be clear while the score covers the
    // helmet, or a foot leaves the bottom. Adjust the aim around the
    // tested mount. Do not trade away a close opponent to fix an edge.
    if(!orbit&&g.seat<0){
       const pair=gap>.4&&gap<=15
       const box=(o,p,rise=.23)=>{
          const x=p[0]-o.eye[0],y=p[1]-o.eye[1]-rise,z=p[2]-o.eye[2]
          const depth=x*o.f[0]+y*o.f[1]+z*o.f[2]
          const vertical=Math.sqrt(max(.00001,1-o.f[1]*o.f[1]))
          const tilt=(y-o.f[1]*depth)/vertical
          const across=x*o.r[0]+z*o.r[2]
          if(depth<2)return 10
          return max(abs(across)/(wide*depth*.63),(abs(tilt)+1.68*vertical)/(half*depth*.69))
       }
       const off=box(best,a),near=pair?box(best,b):0
       if(off>1||near>1){
          const point=pair?mix(a,b,.46):a
          const head=make(best.eye,add(point,Y,-.22),best.mode)
          if(box(head,a)<max(1.004,off)&&(!pair||box(head,b)<max(1.004,near))&&
             (!pair||projects(head,B))&&projects(head,A)&&dot(head.f,best.f)>.958){
             best={...head,cut:best.cut}
          }
       }
    }
    // Shoot a long beam down its actual line. The collision can be
    // hundreds of metres away. Move the eye behind the caster, keep the
    // impact on the opposite third and never put it inside the scenery.
    const meeting=g.s?.f?.[i]?.seam?.it?.s
    if(!orbit&&g.seat<0&&meeting&&!meeting.over&&good(meeting.at)&&gap>15){
       const centre=meeting.at,to=sub(centre,A),reach=len(to)
       if(reach>10){
          const direction=norm(to)
          const ourSide=norm([-direction[2],0,direction[0]],[1,0,0])
          const side=high?-1:1
          // Halo's raised fan extends beyond a pilot's shoulders. Leave
          // enough vertical space for the upper tips during a diving shot.
          const back=high?13.4:broad?11.8:9.3
          const baseShot=add(A,direction,fan?-Math.max(15.9,back+3.4):-back)
          const intercept=add(A,direction,min(reach*.5,fan?6.2:high?13:9.8))
          for(const a of [side,-side]){
             const offset=add(baseShot,ourSide,a*(broad?6.7:4.6))
             const eye=add(offset,Y,dive?-1.1:high?3.25:1.25)
             const ray=make(eye,intercept,kind)
             if(valid(ray)&&projects(ray,centre)&&clear(centre,eye,solid,.55)){
                best={...ray,cut:!active||!old.ray,ray:true}
                break
             }
          }
       }
    }
    // A cutout can leave buildings all around a visible fighter. After
    // several crowded frames seek a clearer angle on the same encounter.
    let room=null
    if(!orbit&&!dive&&g.seat<0&&solid&&active&&A[1]<260&&!best.ray){
       const covered=!clear(a,best.eye,solid,.2)
       const paired=close&&gap<17&&projects(best,B)
       room=moreRoom({view:best,A,solid,dt:tau,previous:old.room,covered,
         candidate:(turn,h,near,carry)=>{
            if(near&&(framePair||fan))return null
            const shot=carry?old:compose(lastYaw+turn,clamp(lastPitch+h,-1.16,1.32))
            const q=near?make(add(A,shot.f,-(6.05+road)),A,kind):shot
            return valid(q)&&both(q)&&(!paired||covers(q,B))&&dot(q.f,old.f)>.968&&dot(q.f,best.f)>.62?q:null
         }})
       best=room.view
    }
    const exchange=clash(role,{g,i,j,a,b,base:best,solid:blocked,dt,aspect})
    const finish=endShot(role,{g,i,a,b,base:exchange??best,pair:contact,dt,aspect,solid:p=>!!solid?.(p)})
    if(finish||exchange)best=finish??exchange
    const closeup=scene(role,{g,i,a,at,base:best,solid:blocked,aspect})
    if(closeup)best=closeup
    if(!orbit&&g.seat<0)best=protectLead(best,A,role,aspect)
    screened(g,role,i,gap,room)
    const window={}
    // Spectators can look through scenery. Size that cut in screen space,
    // so a wall cannot turn a close-up into two tiny holes. Solid geometry,
    // collision tests, and player vision never receive this enlargement.
    const open=(slot,p)=>{
       if(g.seat>=0||!solid||!good(p))return false
       const distance=len(sub(p,best.eye))
       if(distance<3||distance>85)return false
       // The lead gets air around the silhouette even when a narrow ray
       // clears a corner but the rest of the screen is a wall.
       if(slot===i&&!orbit&&distance>9)window[slot]=silhouetteRoom(fan,distance,half,room?.stuck)
       if(!clear(p,best.eye,solid,.2)||!clear(add(p,Y,1),best.eye,solid,.45)||!clear(add(p,Y,-1.22),best.eye,solid,.45)){
          window[slot]=min(24,max(3.65,distance*half*.91))
          return true
       }
       return false
    }
    open(i,a)
    const together=!!(best.contest&&j>=0&&projects(best,B))||close&&(covers(best,B)||gap<29&&projects(best,B)&&g.seat<0)
    if(together)open(j,b)
    last.set(role,{i,j,g,A,orbit,offset:sub(best.eye,A),f:best.f,far:best.far,ray:!!best.ray,veiled,room:room?{stuck:room.stuck,cool:room.cool,short:room.short}:null})
    return {...best,eye:add(best.eye,base),together,window}
 }
}

// Secondary fragments stay in the law. Empty the corridor from the lens to
// the duel. The same fragments can be seen from outside it on other cameras.
export function dustRoom(g,eye,at,lead,foe){
  if(!g?.show||g.many!==30||!good(eye?.eye))return null
  const origin=eye.eye,targets=[at[lead],at[foe],at[g.own]].filter(good)
  const rays=targets.map(p=>{const d=sub(p,origin);return [d,1/max(.001,dot(d,d))]})
  const margin=.15+.18*max(0,1-((g.s.loose?.n??0)+(g.s.slabs?.length??0)*50)/850)
  return (x,y,z,mode=0)=>{
     const u=x-origin[0],v=y-origin[1],w=z-origin[2],n=u*u+v*v+w*w
     if(n<14)return 0
     if(mode>1)return 1
     if(n>Math.pow(290,2))return 0
     for(let k=0;k<rays.length;k++){
       const [d,r]=rays[k],p=(u*d[0]+v*d[1]+w*d[2])*r
       const t=min(1,max(0,p)),a=u-t*d[0],b=v-t*d[1],c=w-t*d[2]
       if(a*a+b*b+c*c<14)return 0
     }
     return mode===1?.58:margin
  }
}

// The second camera always belongs to the other end of this exact exchange.
// Look across the action towards the left of the small frame. Never move a body.
import {onScreen} from '../camera.mjs'
import {here} from '../../say/crossing.mjs'
import {clear} from '../harbor/angles.mjs'
import {uniformFor} from '../harbor/foundry.mjs'
import {lensCast} from './lens-cast.mjs'
import {reverse_needed} from './reverse-check/laws.mjs'
const {hypot,tan,min,max}=Math
const point=p=>p?.length===3&&p.every(Number.isFinite)
const norm=(p,d=[0,0,-1])=>{const n=hypot(...p);return n>.001?p.map(x=>x/n):d}
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const up=[0,1,0],format=16/9
// Measure the lead and the opponent before lettering. A label, a streak of
// light and a cut off by the edge of the picture do not count as two pilots.
export function readMark(lens,p,role){
 const q=onScreen(lens,p,format)
 const x=.5+.5*q.x,y=.5-.5*q.y,h=1.3/(q.z*tan(lens.fov/2))
 const hud=x<.39&&y<.17||x<.425&&y>.75||x>.735&&y<.39||role!=='first-person'&&x>.755&&y>.40&&y<.81
 const size=q.on&&!hud&&x>.05&&x<.95&&y>.1&&y<.9&&Number.isFinite(h)?max(0,min(255,Math.floor(1000*h))):0
 return {x,y,h,size}
}
// Move the aim just far enough to clear the score. Keep the physical eye,
// the bearing around the action and the chosen focal length. No cut to a
// different subject and no interference with a clash, a portrait or a pilot.
export function protectLead(lens,a,role,aspect=format){
 if(!point(a)||!point(lens?.eye)||!point(lens.f)||!point(lens.r)||!lens.fov||
    lens.actor!=null||lens.ray&&lens.mode!=='water'||lens.contest||lens.portrait||lens.sky||lens.manual||Math.abs(aspect-format)>.02)return lens
 let q=readMark(lens,a,role)
 if(!Number.isFinite(q.x+q.y+q.h)||q.h<=0||q.h>.70)return lens
 if(q.h<.11&&!lens.ray){
   // Only the field of view changes. Do not disturb a protected impact
   // or move the eye through a wall to enlarge a retreating pilot.
   const fov=max(.66,2*Math.atan(tan(lens.fov/2)*q.h/.11))
   if(fov<lens.fov){lens={...lens,fov};q=readMark(lens,a,role)}
 }
 const margin=min(.13,.045+.23*q.h)
 const nearLeft=min(1,max(0,(.56-q.x)/.14)),nearRight=min(1,max(0,(q.x-.61)/.12))
 const top=.10+margin+.072*nearLeft+.245*nearRight
 const bottom=.91-margin-.183*nearLeft
 const right=.94-margin-(role!=='first-person'&&q.y>.39&&q.y<.82?.17:0)
 const need=max(0,(q.y-bottom)/max(.01,q.y-.5),(top-q.y)/max(.01,.5-q.y),
    (q.x-right)/max(.01,q.x-.5),(.06+margin-q.x)/max(.01,.5-q.x))
 if(need<.00001)return lens
 const toward=norm(minus(a,lens.eye)),f=norm(add(lens.f,minus(toward,lens.f),min(1,need)))
 const r=norm([-f[2],0,f[0]],lens.r)
 return {...lens,f,r}
}
// When a fall starts the ordinary touring camera has no living target.
// Follow the physical mark after the law advances. A detached plate can
// be a whole street ahead of its previous sample by the next draw.
export function landingEye(witness,g,i,a,look,solid,playing,directed){
 const f=g?.s?.f?.[i]
 if(playing||directed?.manual||!f?.out||!point(a)||!g.show||g.many!==30||!(g.seat<0)||
    g.flight||g.result||g.fieldGlass||g.travel?.active||Math.abs((look?.scale??1)-1)>.01)return null
 for(const axis of [look?.look,look?.drag,look?.turn])if(axis?.some(x=>Math.abs(x)>.01))return null
 let L=witness.look(i,a,f.v,[0,0,0],solid)
 // On the last sample before handoff the plate can cross the sea. Looking
 // down through the mirror loses it. Put the lens below the surface too.
 if(a[1]<-.28&&L?.eye){
   const eye=[L.eye[0],min(-.6,a[1]+1.2),L.eye[2]]
   if(!solid?.(eye)&&clear(a,eye,solid,.2)){
     const f=norm(minus(a,eye)),r=norm([-f[2],0,f[0]],[1,0,0])
     L={...L,eye,f,r}
   }
 }
 if(!L||!point(L.eye)||!point(L.f)||!point(L.r))return null
 return {...L,mode:'landing',far:hypot(...minus(a,L.eye)),whole:false,
    window:{[i]:6},aside:null}
}
export function eligibility(g,i,j,lens){
 if(!g?.show||g.many!==30||!(g.seat<0)||g.flight||g.result||g.travel?.active||g.bell||g.fieldGlass||
    !lens||lens.manual||lens.portrait||lens.actor!=null||i===j)return false
 const a=g.s?.f?.[i],b=g.s?.f?.[j]
 return !!(here(a)&&here(b)&&a.side!==b.side)
}
export function needsOther(lens,a,b,role,holding){
 const u=readMark(lens,a,role),v=readMark(lens,b,role)
 // The tile has its own place. Never put it across a face or use it in place of a reaction shot.
 if(u.h>.72||u.x+min(.12,.22*u.h)>.745&&u.y-min(.12,.4*u.h)<.37)return false
 const split=hypot((u.x-v.x)*format,u.y-v.y)
 return !!reverse_needed(holding?2:1,split>=.09?v.size:0)
}
export function reverseLens({a,b,base,solid,old=null,large=false,low=false}){
 if(![a,b,base].every(point))return null
 const center=add(b,up,low?-1:.06)
 const axis=minus(a,b),d=norm([axis[0],0,axis[2]],[1,0,0])
 const side=[d[2],0,-d[0]]
 const reach=large?9.1:6.1
 // Try the previous side first, then the other shoulder and a higher view.
 // Prefer one steady direction to jumping around an evasive rider.
 const options=[[.64,.78,.18],[.88,.47,.52],[.28,.96,-.23],[.72,-.69,.23],[.71,.71,1.7],[-.6,.8,.45],[-.6,-.8,.45],[-1,0,.35],[0,-1,.35],
   // A wall on either side plus a roof can block every raised return.
   // Keep the same range, using the open horizontal path under the roof.
   [-1,0,0],[-.64,.78,0],[-.64,-.78,0],[1,0,0]]
 if(old)options.unshift(null)
 // Only use a shorter lens if the entire arc at the usual distance is
 // blocked. The wider field keeps the helmet and feet in the small frame.
 for(const range of [reach,3.85])for(const pick of options){
   const v=pick?norm(add(add(up.map(n=>n*pick[2]),d,pick[0]),side,pick[1])):old
   const eye=add(center,v,range)
   if(solid?.(eye)||!clear(b,eye,solid,.12))continue
   const f=v.map(x=>-x),r=norm([-f[2],0,f[0]],[1,0,0])
   const fov=range===reach?(large?.84:.78):(large?1.17:1.04)
   return {eye:add(eye,base),f,r,fov,offset:v}
 }
 return null
}
const life=150
// The fall has already been copied to its own canvas when this turn begins.
// The shared 320 by 180 target can take one more angle without a new buffer.
export function returnLens({now,canvas}){
 const slates=new Map()
 let world=null,bout=-1,spent=-Infinity,cost=0,broken=false
 function clear(){
    for(const q of slates.values())q.c.width=q.c.height=1
    slates.clear();world=null;spent=-Infinity;cost=0;broken=false
 }
 function current(role,g,i,j,t){
    const p=slates.get(role)
    return !broken&&g===world&&g?.bout===bout&&p&&p.i===j&&p.actor===i&&
       p.tick<=g.s.tick&&g.s.tick-p.tick<=18&&t>=p.t&&t-p.t<life&&
       !g.result&&g.seat<0&&!g.flight&&here(g.s.f[i])&&here(g.s.f[j])?p:null
 }
 function offer(view,o,game,role,i,j,lens,t,enabled){
    const g=game.bout?.g
    if(g!==world||g?.bout!==bout){clear();world=g;bout=g?.bout}
    let p=slates.get(role)
    const forget=()=>{if(p){p.i=-1;p.offset=null;p.t=-Infinity}}
    if(!enabled||broken||!eligibility(g,i,j,lens)||!view?.picture||!view.dropSide||
       !point(o?.base)||o.door||!game.at||!view.gl?.canvas)return forget()
    const a=game.at(i),b=game.at(j),same=p&&p.i===j&&p.actor===i
    if(!same)forget()
    if(!point(a)||!point(b)||!needsOther(lens,a,b,role,!!same))return forget()
    if(t-spent<(cost>8?55:24)||same&&t-p.t<(cost>8?116:78))return
    const brush=view.brush,aside=view.flesh?.aside,src=view.gl.canvas
    let switched=false
    const start=now()
    try{
       const L=reverseLens({a,b,base:o.base,solid:game.solid,old:same?p.offset:null,
          large:!!uniformFor(g.people?.[j])||g.people?.[j]?.own,low:g.stats?.[j]?.morph?.car>.55})
       if(!L||src.width<320||src.height<180)return forget()
       if(!p){
          const c=canvas();c.width=320;c.height=180
          const ctx=c.getContext('2d',{alpha:false})
          if(!ctx)return
          p={c,ctx,t:-Infinity,i:-1};slates.set(role,p)
       }
       spent=t
       view.picture(3);switched=true;view.brush=null
       if(view.flesh)view.flesh.aside=null
       view.draw({...o,...L,harbor:lensCast(o.harbor,j,-1),folk:[b],clearFolk:[b],
         see:[{at:b,r:3.3,color:[.055,.11,.13]}],reel:null,wells:[],roll:0,cut:true,
         viewer:'side',blur:0,kick:0,beta:0,dim:1,crisp:true})
       const [w,h]=view.size
       p.ctx.globalCompositeOperation='copy'
       p.ctx.drawImage(src,0,src.height-h,w,h,0,0,320,180)
       Object.assign(p,{i:j,actor:i,t,tick:g.s.tick,offset:L.offset,distance:Math.round(hypot(...minus(b,a)))})
    }catch{
       broken=true;forget()
    }finally{
       if(switched){
         try{view.picture(0)}finally{view.brush=brush;if(view.flesh)view.flesh.aside=aside}
         cost=cost*.8+max(0,now()-start)*.2
       }
    }
 }
 return {clear,offer,current}
}

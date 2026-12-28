// Light and dust where two of them meet, for thirty at once. A blow is a round burst with a few rays; a fast one leaves a cone behind it.
//
// Rule: how big a burst is comes from the joules in the blow and from nothing else. At most three bright ones in a second, none in calm mode.
import {IVORY,inks} from './signs.mjs'
import {wheel} from './far.mjs'
import {contactSwell,drawSwells,SWELL_LIFE} from '../pour.light.mjs'
import {lots} from './dice.mjs'
const {sin,cos,min,max,hypot,PI,cbrt}=Math
const plus=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
export const MOST=26,BRIGHT=3 // bursts alive at once, and bright ones in a second
// m: a tap is a metre, the hardest ram about eleven. The size grows with the third root, like a burst in air does.
export const reach=J=>min(11,.8+cbrt(max(0,J)/1e6)*1.15)
const HEAVY=new Set(['hit','spring','burn','clash','dive','slam','bump','splash','collapse','blast']),SOFT=new Set(['soak','grab','will-push','pelt','arrive','sonic'])
export function makeSparks({calm=false,phone=false,seed=1}={}){
  const lot=lots(seed^0xf1a5),list=[],bright=[]
  return {get live(){return list.length},
    hear(s){for(const e of s.events){const heavy=HEAVY.has(e.type);if(!heavy&&!SOFT.has(e.type)||!e.at)continue;if(e.type==='pelt'&&lot.next()>.25)continue
      const R=e.type==='sonic'?7:e.type==='will-push'?9:heavy?reach(e.energy??3e6):1.4,axis=[lot.next()*2-1,lot.next()*2-1,lot.next()*2-1]
      while(bright.length&&s.time-bright[0]>1)bright.shift()
      const hot=heavy&&R>3&&!calm&&bright.length<BRIGHT;if(hot)bright.push(s.time)
      // Spend the same bright slot once. Small and crowded impacts keep their
      // normal soft rings. The original contact stays at its place in the world.
      const dir=e.type==='burn'&&hot?s.rayHits?.get(e):null
      const ray=dir?contactSwell(e,s.time,dir):null
      list.push({ray,at:[...e.at],R,axis,kind:e.type,by:e.by,age:0,long:.22+R*.045,hot,to:e.to});if(list.length>(phone?MOST/2:MOST))list.shift()}},
    draw(view,{eye,r},dt,body,pen=null,clock=0,shown=null){
      const {curve}=inks(view)
      for(const b of list){
        if(b.ray&&pen){
          b.age=max(0,clock-b.ray.born)
          const d=hypot(b.at[0]-eye[0],b.at[1]-eye[1],b.at[2]-eye[2])
          // A duel on another channel can be a kilometre from this camera.
          // Build its geometry once, for all the lenses the director selected.
          const featured=shown?.includes(b.to)||shown?.includes(b.by)
          if(d<135||featured){
            // Do not draw a second flash underneath the original impact.
            // Bound its size by both the hit itself and the nearest lens.
            drawSwells(pen,[b.ray],{hue:wheel,eye,time:clock,calm:calm||phone||d<6,limit:min(3*b.R,d*.22,featured?5.6:Infinity)})
            continue
          }
        }else b.age+=dt
        const u=b.age/b.long;if(u>=1)continue;const k=(1-u)*(1-u),c=b.by>=0?wheel(b.by):IVORY,R=b.R*(.25+.75*(1-Math.pow((1-u),3))),d=hypot(b.at[0]-eye[0],b.at[1]-eye[1],b.at[2]-eye[2]);if(d>420)continue
        view.glow(b.at,b.at,R*1.1,0,c[0]*k*.5,c[1]*k*.5,c[2]*k*.5)
        if(b.hot)view.glow(b.at,b.at,R*.55*(1-u),0,1.6*k,1.35*k,1*k)
        // Two rings across each other make a ball of it, whichever side you look from.
        const [x,y,z]=b.axis,l=hypot(x,y,z)||1,n=[x/l,y/l,z/l],a=Math.abs(n[1])<.8?[-n[2],0,n[0]]:[0,n[2],-n[1]],m=hypot(...a),p=a.map(v=>v/m),q=[n[1]*p[2]-n[2]*p[1],n[2]*p[0]-n[0]*p[2],n[0]*p[1]-n[1]*p[0]],seg=d<90?16:9
        curve(t=>plus(plus(b.at,p,R*cos(t*2*PI)),q,R*sin(t*2*PI)),seg,.10+.05*b.R*(1-u),c,1.5*k)
        if(b.R>3)curve(t=>plus(plus(b.at,p,R*.72*cos(t*2*PI)),n,R*.72*sin(t*2*PI)),seg,.08+.03*b.R*(1-u),IVORY,1.1*k)
        if(b.kind==='hit'||b.kind==='spring'||b.kind==='clash'){const rays=phone?3:6;for(let i=0;i<rays;i++){const g=i/rays*2*PI+x*9,v=plus(plus([0,0,0],p,cos(g)),q,sin(g)*(i%2?1:.6));view.glow(plus(b.at,v,R*.55),plus(b.at,v,R*(1+.5*u)),.09*(1-u)*Math.pow(b.R,.5),7,1.5*k,1.2*k,.8*k)}}
        // Dust: what was knocked loose stays in the air a little longer than the light.
        if(b.R>4&&d<200)for(let i=0;i<(phone?1:3);i++){const g=i*2.1+y*5;view.glow(plus(b.at,[cos(g)*R*.6,sin(g*1.7)*R*.4,sin(g)*R*.6]),plus(b.at,[cos(g)*R*.7,sin(g*1.7)*R*.4+.2,sin(g)*R*.7]),R*.7,2,.10*(1-u),.095*(1-u),.09*(1-u))}}
      for(let n=list.length-1;n>=0;n--)if(list[n].age>=(list[n].ray&&pen?SWELL_LIFE:list[n].long))list.splice(n,1)
    }}
}
// What speed looks like: a ribbon where somebody flew, as long and as wide as the momentum they carry, and a cone of air at the very fast.
// The same two numbers decide what a blow does (mass and speed), so what looks heavy is heavy.
// Where the two streaks of air pass one place of the way flown, and how hard the way bends there (0 straight, 1 a hard turn).
export function streaks(all,k,wide=.95){const a=all[max(0,k-2)],b=all[k],c=all[min(all.length-1,k+2)],one=b.map((x,i)=>x-a[i]),two=c.map((x,i)=>x-b[i]),l=hypot(...one),m=hypot(...two);if(!(l>1e-4))return null
  const w=one.map(x=>x/l),flat=hypot(w[0],w[2]),side=flat>.12?[-w[2]/flat,0,w[0]/flat]:[1,0,0],angle=m>1e-4?Math.acos(max(-1,min(1,(w[0]*two[0]+w[1]*two[1]+w[2]*two[2])/m))):0
  // A knock is not a turn: where the way breaks off sharply the air breaks off too.
  return angle>1?null:{at:[plus(b,side,wide),plus(b,side,-wide)],bend:min(1,angle/.3)}}
export function trail(view,f,hue,{d=0,calm=false,time=0}={}){
  const v=hypot(f.v[0],f.v[1],f.v[2]);if(v<40||!f.trail?.length)return
  const push=min(1,f.mass*v/1.5e5),all=f.trail,n=all.length,keep=min(n-1,calm?4:d>150?5:7+Math.floor(9*push)),skip=d>150?2:1
  for(let k=n-keep;k<n;k+=skip){if(k<1)continue;const u=(k-(n-keep))/keep;view.glow(all[max(0,k-skip)],all[k],(.16+.62*push)*u,5,hue[0]*u*(.35+.9*push),hue[1]*u*(.35+.9*push),hue[2]*u*(.35+.9*push))}
  // Fast air leaves the two sides of the body and stays on the way it really came, so it bends where the body bent and never points at anybody.
  const fast=min(1,max(0,(v-200)/160));if(fast<=0||calm||d>150||n<5)return
  let was=null;for(let k=max(1,n-17);k<n;k+=2){const s=streaks(all,k);if(!s){was=null;continue}const u=(k-(n-18))/18,on=fast*u*(1-max(0,u-.8)*3)*(.10+.9*s.bend)
    if(was)for(const e of [0,1])view.glow(was.at[e],s.at[e],.05+.05*u+.08*s.bend,5,(.35+hue[0]*.4)*on,(.4+hue[1]*.4)*on,(.48+hue[2]*.4)*on);was=s}
}

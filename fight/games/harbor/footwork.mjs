// Ask for a controllable path. Nothing here can move a body, award contact,
// add energy or read a future press. The arena still pays for every turn.
import {remember,guided} from '../../join-field/hands.mjs'
import {may_pursue} from './pursuit-rule/laws.mjs'
const {min,max,hypot,sin,cos}=Math
const len=a=>hypot(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const scale=(v,k)=>[v[0]*k,v[1]*k,v[2]*k]
const unit=(v,d=len(v))=>scale(v,1/max(d,1e-6))
export function leg(f,o,u,wing){
 const d=sub(o.x,f.x),gap=len(d),m=len(u.move)
 if(gap<=2||m<.04)return u.move
 const n=unit(d,gap),w=unit(u.move,m),commit=dot(w,n)
 if(commit<.28||gap>150)return u.move
 // Lead across the line. Following the opponent's radial speed as well
 // would aim behind us when two flyers meet head on.
 const along=dot(o.v,n),tangent=add(o.v,n,-along),speed=len(tangent)
 const lead=min(.17,gap/(u.boost?272:157),gap*.46/max(1,speed))
 const near=min(1,max(0,(gap-3.2)/8))
 const ahead=unit(add(d,tangent,lead*near))
 const head=add(w,sub(ahead,n),min(.85,commit))
 // Bend towards a shoulder before closing. The offset goes to zero at
 // striking distance. Never add vertical thrust for a vertical encounter.
 const taper=min(1,max(0,(gap-6)/9),max(0,(69-gap)/30))
 const flank=add(head,[n[2],0,-n[0]],wing*.2*taper*commit)
 // Preserve the move's magnitude, including deliberate half-speed input.
 return scale(unit(flank),min(m,1))
}
export function footwork(people,step){
 const rows=people.map((p,i)=>({when:-1,to:-1,wing:(i%3-1)*(i%2?1:-1),previous:null}))
 function run(s,i,o,u){
   const f=s.f[i],h=people[i]?.chassis,m=rows[i]
   const conflict=Number(!o||o.out||f.out||f.down>0||f.hold||f.heldBy.length||f.within>=0||o.within>=0||o.side===f.side?1:0)|
     (f.step||f.draw||f.act?.live||f.seam||(f.meet&&s.time-f.meet.at<1.15)||u?.stays?2:0)|
     (!u?.move||u.power||u.throw||u.pull||u.push||u.act||u.grab||u.guard?4:0)|
     (people[i]?.own||h&&h.kind!=='rush'||s.f.length!==30||!s.grid?.district||s.phase!=='fight'?8:0)|
     (f.x[1]<3||o?.x[1]<-1||u?.target!==undefined&&u.target!==o?.i?16:0)
   if(!may_pursue(i,conflict)){m.when=-1;return u}
   const gap=len(sub(f.x,o.x))
   const aim=gap>12&&!u.stroke?leg(f,o,u,m.wing):u.move
   // Use the last continuous heading for this rival. A transfer,
   // a block, a power, a grab or an absent tick drops that heading.
   const turn=m.when+1===s.tick&&m.to===o.i&&m.previous
   m.when=s.tick;m.to=o.i
   if(!turn){m.previous=aim.slice();return aim===u.move?u:{...u,move:aim}}
   // Follow an arc rather than cutting through zero at every reversal.
   // Preserve the original command if it was a brake or a neutral stick.
   const old=m.previous,r=len(aim),prior=len(old),a=unit(old,prior),b=unit(aim,r)
   const limit=step*(gap<7?16:gap<20?12:u.boost?10:8)
   let move=aim
   const along=dot(a,b)
   if(r>.07&&prior>.07&&along<cos(limit)){
     // If the pilot is requesting a hard stop, keep the stop.
     if(dot(aim,f.v)<-38*r&&gap<22){
       m.previous=aim.slice();return {...u,move:aim}
     }
     let out=add(b,a,-along)
     if(len(out)<.0001)out=Math.abs(a[1])<.93?[a[2],0,-a[0]]:[-a[1],a[0],0]
     move=scale(add(scale(a,cos(limit)),unit(out),sin(limit)),min(r,1))
   }
   m.previous=move.slice()
   return {...u,move}
 }
 return remember(run,rows)
}
// A chase and the edge of the ring can both override a swimmer's
// wish to surface. Let the dive play out, then use the ordinary stick.
// Never teleport a fighter, grant charge, or break a player's hold.
export function riseTogether(){
 const since=new Float64Array(30).fill(-1)
 function recover(s,input,player,walker){
   for(let i=3;i<30;i++){
     const f=s.f[i],u=input[i]
     if(walker?.(i)||guided(player,i)||f.out||f.x[1]>=-1||s.phase!=='fight'){
       since[i]=-1;continue
     }
     if(since[i]<0)since[i]=s.time
     const t=s.time-since[i]
     if(t<1.24||f.heldBy.length||f.hold||f.down>0||f.within>=0||f.draw||f.seam||!u?.move)continue
     const [x,,z]=u.move,drift=.46/max(1,hypot(x,z))
     // Release our intention to stay in the exchange before boosting.
     // 'hold' still decides whether the direction can break a bind.
     input[i]={...u,move:[x*drift,.88,z*drift],boost:true,stays:false,stroke:null,guard:false,power:null,grab:false,gather:false}
   }
 }
 return remember(recover,since)
}

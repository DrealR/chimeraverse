// Where the last fight was, and how everybody falls from there to the world of the next one. A picture only: it takes place before the first step of the law.
//
// Rule: nothing here draws and nothing here fights. The same stop of the tour gives the same answer.
import {worlds} from '../../voyage.mjs'
import {level,round,lean} from '../../layers.mjs'
const {min,max,hypot,cos,sin,tan,atan2,asin}=Math
const ON=[0,1,2,0] // the planet each stop of the tour lies on: Breakwater shares one with Spark City
export const SIGHT=2.2 // s a round begins later than it used to
export const DIVE=1.8,FALL=1.05 // s the new world hangs in the dark; s the lens takes from there down into the street. It arrives long before the first blow
export const TRACE=4.1 // s after which the last trace of their way here is gone

/** The stop before this one, when it was on another world. null: the last fight was on this same world. */
export function before(slot){
 const n=ON.length,was=(slot+n-1)%n
 return Number.isInteger(slot)&&slot>=0&&slot<n&&ON[was]!==ON[slot]?was:null
}
const even=u=>{u=min(1,max(0,u));return u*u*(3-2*u)}
export const lightOf=slot=>worlds[ON[slot]].glow
const unit=a=>{const l=hypot(...a);return a.map(v=>v/l)}

// ---- the lens. It hangs over the new world on the side the last fight was on, high enough to see the town from above, and sinks a little.
export const ASPECT=16/9
const HIGH=.84,FAR=3.2,SINK=.2 // rad over the edge of the world; how far off its middle, in its own radii, and how much of that the lens comes nearer
const ACROSS=.53,UNDER=.04 // how far the lens looks past the middle of the world, in halves of the picture: it stands right of the words, and its lower edge leaves the picture
const FOV=Object.freeze({kick:.78,x:.75,'first-person':.90})
/** Places are measured from the town, as everything in a round is. gone: s since the first look. */
export function lensOver(was,slot,gone,role='kick',calm=false){
 const w=worlds[ON[slot]],o=worlds[ON[was]],to=unit([o.at[0]-w.at[0],0,o.at[2]-w.at[2]]),u=calm?0:min(1,max(0,gone/DIVE)),R=w.R
 const e=[to[0]*cos(HIGH),sin(HIGH),to[2]*cos(HIGH)],far=(FAR-SINK*u*u)*R,fov=FOV[role]??FOV.kick,t=tan(fov/2)
 const r0=[e[2],0,-e[0]].map(v=>v/cos(HIGH)),u0=[-e[0]*e[1]/cos(HIGH),cos(HIGH),-e[2]*e[1]/cos(HIGH)] // right and up of a lens that looks straight at its middle
 const f=unit(e.map((v,k)=>-v-r0[k]*ACROSS*ASPECT*t+u0[k]*UNDER*t)),h=hypot(f[0],f[2])
 return {eye:e.map((v,k)=>v*far-(k===1?R:0)),f,r:[-f[2]/h,0,f[0]/h],fov}
}

// ---- the fall. The town down there is the real one, so nothing is cut: the lens drops onto it from above, turns the way the street lens looks, and is that lens.
const DEEP=.002,TURN=[.25,.6],TILT=[.5,.5],LEFT=.36 // how much of the height the last breath of the fall still has; when it turns, and when it looks up from the ground (start, length); when the painted world is the ground itself
export const diving=gone=>gone<DIVE?0:min(1,(gone-DIVE)/FALL)
/** How much of the painted world still hides the ground it is painted for, 1 to 0. */
export const hailOf=gone=>1-even(diving(gone)/LEFT)
/** from: the lens out there, measured straight. to: the lens in the street, measured as the town is. t: how far it has fallen, 0 to 1. The answer is measured as the town is. */
export function dive(from,to,R,t){
 const u=even(t),k=(Math.pow(DEEP,u)-DEEP)/(1-DEEP),wide=Math.pow(k,1.6),x=level(R,from.eye),{d,a}=round(R,x),f0=lean(from.f,d,-a),r0=lean(from.r,d,-a)
 const y0=atan2(r0[2],-r0[0]),y1=atan2(to.r[2],-to.r[0]),yaw=y0+atan2(sin(y1-y0),cos(y1-y0))*even((t-TURN[0])/TURN[1]),up=even((t-TILT[0])/TILT[1]),p=1.5+(asin(max(-1,min(1,-to.f[1])))-1.5)*up
 const w=even(t/.45),last=even((t-.85)/.15),mix=(a,b,n)=>a.map((v,j)=>v+(b[j]-v)*n)
 const f=unit(mix(mix(f0,[sin(yaw)*cos(p),-sin(p),cos(yaw)*cos(p)],w),to.f,last)),r=mix(mix(r0,[-cos(yaw),0,sin(yaw)],w),to.r,last),s=r.reduce((n,v,j)=>n+v*f[j],0)
 return {eye:x.map((v,j)=>to.eye[j]+(v-to.eye[j])*(j===1?k:wide)),f,r:unit(r.map((v,j)=>v-f[j]*s)),fov:from.fov+(to.fov-from.fov)*even(t/.7)}
}

// ---- the way of one light: in at the edge of the picture, all round it, and down into the one town
export const FLY=1.25,CLOSE=350 // s on the way; m in front of the lens where it comes in
export const TOWN=[0,40,0]
export const leavesAt=n=>-.45+.031*n
export const landsAt=n=>leavesAt(n)+FLY
const AROUND=1.8473 // rad from one to the next: two whose colours are close come in at least 60 degrees apart, so you can follow one of them down
const cube=(a,b,c,d,u)=>{const w=1-u;return a.map((v,k)=>w*w*w*v+3*w*w*u*b[k]+3*w*u*u*c[k]+u*u*u*d[k])}
/** n: its place in the line. */
export function wayOf(n,was,slot){
 const q=lensOver(was,slot,leavesAt(n)),R=worlds[ON[slot]].R,{f,r}=q,up=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],t=tan(q.fov/2),long=hypot(...q.eye.map((v,k)=>v-TOWN[k]))
 const a=n*AROUND+.9,on=(turn,x,y)=>f.map((v,k)=>r[k]*cos(a+turn)*x+up[k]*sin(a+turn)*y)
 const from=on(0,t*ASPECT*1.3*CLOSE,t*1.3*CLOSE).map((v,k)=>q.eye[k]+f[k]*CLOSE+v)
 const bend=on(.75,t*ASPECT*.30*long,t*.34*long).map((v,k)=>q.eye[k]+f[k]*long*.45+v)
 const over=on(1.1,.30*R,.12*R).map((v,k)=>TOWN[k]+v+(k===1?.46*R:0)) // the last of it comes down on the town from above
 return u=>{u=min(1,max(0,u));return cube(from,bend,over,TOWN,Math.pow(u,1.6))}
}
/** How far a light is on its way, 0 to 1. null: it has not left, or it is down. */
export function wayGone(n,gone){const u=(gone-leavesAt(n))/FLY;return u<=0||u>=1?null:u}
/** How much of them has landed, 0 to 1. It only grows, and never in a jump: the town lights up once and does not flicker. */
export function landed(gone,many=30){let s=0;for(let n=0;n<many;n++){const u=min(1,max(0,(gone-landsAt(n))/.25));s+=u*u*(3-2*u)}return s/many}
/** The glow over the town while they come down in it, 0 to 1: it rises once, goes out once, and is gone before the lens falls. What stays are the lit streets. */
export const glowOf=gone=>even((gone-.80)/.40)*(1-even((gone-1.30)/.50))
/** How far their town has lit up, 0 to 1. The other towns of the night go to half their light with it, so nobody asks which one it is. */
export const litOf=gone=>even(landed(gone)*3)

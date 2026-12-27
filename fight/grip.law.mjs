// The hand that holds things from far away: a spring with weight in it.
//
//   v=spring(x,v,to,mass,dt)    how fast it goes now, on its way to where you look
//   [t,w]=sways(t,w,a,mass,tall,dt)    how it leans while you swing it
//   comes(t)    how wide the lump is that comes loose after t seconds of digging. Infinity: all of it, at the foot
//
// Rule: it never stands where you look. It hangs from there. A push goes into its speed, and its speed goes into its place, so nothing
// ever jumps, it swings past and comes back, and whoever lets go in the middle of a swing has thrown it.
// Mass: kg, as the town has it. No page, no clock, no dice.
const {hypot,sqrt,min,max,exp,cos,PI}=Math
const fine=v=>Number.isFinite(v)?v:0
export const GRIP=Object.freeze({
  light:2e3,    // kg: from here down everything answers as fast as a hand can
  fast:9,       // 1/s: how hard the spring pulls at such a thing
  slow:2.1,     // 1/s: and at the heaviest there is
  falls:.22,    // how much of the haste is lost as it gets heavier
  damp:.42,     // 1 would creep there. This swings past by about a fifth, twice, and hangs still
  most:900,     // m/s²: no hand pulls harder
  top:150,      // m/s: nor moves it faster
  lean:.6,      // rad: the most it leans
  g:9.8*1.7,    // m/s²: how things fall in this town (arena.mjs, tip)
  field:60,     // J: what one joule of your light moves. Chosen, not derived: with 1 no body could lift a house
  whole:1.05,   // s of digging: then it breaks off at the foot
  gap:9,        // m of air between you and what you hold
  wind:.05,     // of its weight: how hard the air holds it back when you fly along with it
  comes:1.5,    // 1/s: how fast it comes near
  reach:150,    // m
  tug:cos(.12)  // the way you look has gone this far aside: that is a tug
})
export const quick=mass=>max(GRIP.slow,min(GRIP.fast,GRIP.fast*Math.pow((GRIP.light/max(1,mass)),GRIP.falls)))

export function spring(x,v,to,mass,dt){
  const w=quick(mass),a=[0,1,2].map(k=>w*w*fine(to[k]-x[k])-2*GRIP.damp*w*v[k]),l=hypot(...a),k=l>GRIP.most?GRIP.most/l:1
  const n=v.map((q,i)=>q+a[i]*k*dt),s=hypot(...n);return s>GRIP.top?n.map(q=>q*GRIP.top/s):n
}
// Its foot trails behind, so its head leans the way it is pulled. a: m/s², how the place it hangs from is pulled just now.
export function sways(t,w,a,mass,tall,dt){
  const k=quick(mass)*.8,L=4+max(4,tall)*.25,v=[0,1].map(i=>w[i]+(-k*k*t[i]-.5*k*w[i]+fine(a[i?2:0])/L*.7)*dt),n=[t[0]+v[0]*dt,t[1]+v[1]*dt],l=hypot(...n)
  if(l<=GRIP.lean)return [n,v]
  const u=[n[0]/l,n[1]/l],out=max(0,v[0]*u[0]+v[1]*u[1]),was=hypot(...t),far=max(GRIP.lean,min(l,was));return [[u[0]*far,u[1]*far],[v[0]-u[0]*out,v[1]-u[1]*out]] // what lay flat when you took it stands up by itself, without a jump
}
export function poseOf(t,way=[1,0,0]){const l=hypot(...t);return l<1e-9?{way,angle:0}:{way:[t[0]/l,0,t[1]/l],angle:l}}
export const tiltOf=(way,angle)=>[way[0]*angle,way[2]*angle]

export const costs=(mass,was,now,up)=>max(0,.5*mass*(Math.pow(now[0],2)+Math.pow(now[1],2)+Math.pow(now[2],2)-Math.pow(was[0],2)-Math.pow(was[1],2)-Math.pow(was[2],2))+mass*GRIP.g*up)/GRIP.field

// What the wind on it costs while you carry it through the air, in light.
export const drags=(mass,speed,dt)=>mass*GRIP.g*GRIP.wind*speed*dt/GRIP.field
// How fast it leaves along your look when it goes w faster than you, whoever you are at that moment. Nothing: that line cannot be reached, and it keeps your speed and gets only its own on top.
export function leaves(own,look,w){const a=own[0]*look[0]+own[1]*look[1]+own[2]*look[2],k=w*w-(Math.pow(own[0],2)+Math.pow(own[1],2)+Math.pow(own[2],2)-a*a),s=k<0?0:a+Math.sqrt(k);return s>0?s:0}
export const comes=t=>t<=0?0:t>=GRIP.whole?Infinity:2.9+4.6*Math.pow((t/GRIP.whole),1.5) // blocks of 2 m from where you look
export const tugs=(from,to)=>from[0]*to[0]+from[1]*to[1]+from[2]*to[2]<GRIP.tug
export const hangs=wide=>wide*1.7+GRIP.gap*.8 // far enough to see all of it
export const far0=(far,wide)=>max(far,hangs(wide)*.6)
export const wants=(far,wide,dt)=>far+(hangs(wide)-far)*(1-exp(-GRIP.comes*dt))

// down: the button. may: nothing stops you. found: something is there to take. loose: it hangs free already, no digging.
// ready: a tug, or you dug long enough. kept: you still have it.
export const STATES=Object.freeze({free:0,digs:1,holds:2,spent:3})
export function next(s,{down=false,may=false,found=false,loose=false,ready=false,kept=true}){
  if(!down)return STATES.free
  if(s===STATES.spent)return STATES.spent
  if(!may)return s===STATES.free?STATES.free:STATES.spent
  if(s===STATES.holds)return kept?STATES.holds:STATES.spent
  if(s===STATES.free)return !found?STATES.free:loose?STATES.holds:STATES.digs
  return ready?STATES.holds:found?STATES.digs:STATES.spent
}

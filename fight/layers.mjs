// Which layer of the world you are in. Only your height decides it, never how far you are to the side.
//
// Inside, the ground is level under everybody: the sea is at nought wherever you go, up is up, and the world curves away around YOU.
// So flying sideways never leaves. You go round, and come back to the town from the other side.
// Outside, in space, places are measured straight, as the planets really stand.
// You leave through the top and come in through the top, or from any side: coming in, the ruler is turned until the ground is level under you.
const {hypot,sin,cos,atan2,PI,max,min}=Math
export const LAYER=Object.freeze({out:1.6,in:1,near:900}) // times the height of the world's air. Between the two you stay in the layer you were in. near: metres; who is this close goes over with you
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
// Lean a direction by `a` toward the heading d=[x,z]: what was straight up comes to lean that way.
export const lean=(v,d,a)=>{if(!a)return [v[0],v[1],v[2]];const c=cos(a),s=sin(a),w=v[0]*d[0]+v[2]*d[1],y=v[1],k=w*c+y*s-w;return [v[0]+d[0]*k,y*c-w*s,v[2]+d[1]*k]}
// Where you are on the ball: which way from the town, and how far round.
export const round=(R,x)=>{const out=hypot(x[0],x[2]);return {out,d:out>1e-9?[x[0]/out,x[2]/out]:[1,0],a:out/R}}
// From the level sheet to the real place, both from the top of the town. And back.
export function place(R,x){const {d,a}=round(R,x),r=R+x[1],s=sin(a)*r;return [d[0]*s,cos(a)*r-R,d[1]*s]}
export function level(R,p){const out=hypot(p[0],p[2]),a=atan2(out,p[1]+R),d=out>1e-9?[p[0]/out,p[2]/out]:[1,0];return [d[0]*a*R,hypot(out,p[1]+R)-R,d[1]*a*R]}
export const high=(R,p)=>hypot(p[0],p[1]+R,p[2])-R
// Does somebody at x change layers now? Null, or how: their new place, and how every direction turns with it.
export function change({R,air},inside,x){
  if(inside){
    const {out,d,a}=round(R,x)
    if(x[1]>air*LAYER.out)return {how:'leave',inside:false,to:place(R,x),d,a}
    if(out>PI*R)return {how:'round',inside:true,to:[x[0]-2*PI*R*d[0],x[1],x[2]-2*PI*R*d[1]],d,a:0} // the far side of the world: one step on, and home is ahead of you
    return null
  }
  if(high(R,x)<air*LAYER.in){const {d}=round(R,x),out=hypot(x[0],x[2]);return {how:'enter',inside:true,to:level(R,x),d,a:-atan2(out,x[1]+R)}}
  return null
}
// The eye, for whoever draws the sky: where it really is, and the two ways to turn a direction.
export function seen(world,eye){
  const x=sub(eye,world.top),{d,a}=round(world.R,x)
  return {eye:add(world.top,place(world.R,x)),out:v=>lean(v,d,a),home:v=>lean(v,d,-a),mid:[x[0],x[2]],bend:1/(2*world.R)}
}
// The town is built level and stays stiff: from outside it is seen by a camera of its own, level at the edge of the town that is nearest. In the town the two cameras are one.
export function townSeen(world,eye,wide=150){
  const x=sub(eye,world.top),out=hypot(x[0],x[2]);if(!(out>wide))return null;const k=wide/out
  return seen({R:world.R,top:[world.top[0]+x[0]*k,world.top[1],world.top[2]+x[2]*k]},eye)
}
// The camera when the ruler turns: it keeps looking where it looked, and then rolls level. One for each body.
const LEVELS=1.8,ease=t=>t*t*(3-2*t)
export function makeRoll(n=2){
  const turns=Array.from({length:n},()=>null)
  return {
    hear(events){for(const e of events??[])if(e.type==='layer'&&e.a&&turns[e.by]!==undefined)turns[e.by]={d:e.d,a:e.a,t:0}},
    tick(dt){turns.forEach((q,i)=>{if(q&&(q.t+=dt)>=LEVELS)turns[i]=null})},
    left:i=>turns[i]?turns[i].a*(1-ease(min(1,max(0,turns[i].t/LEVELS)))):0,
    hold(i,{eye,f,r},hero){const a=this.left(i);if(!a)return {eye,f,r};const d=turns[i].d;return {eye:add(hero,lean(sub(eye,hero),d,a)),f:lean(f,d,a),r:lean(r,d,a)}}
  }
}

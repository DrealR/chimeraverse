// What flies loose never covers the two you came to see, and never covers the glass.
//
// Rule: a loose block near the lens is small, and it is gone right at the lens. A loose block between the lens and a fighter
//       is gone too: on the straight line to them there is a clear way, a body wide at the fighter and narrow at the lens.
//       It shrinks as it comes into the way and grows as it leaves it, so nothing blinks. Only the picture leaves it out. The law still has it.
const {hypot,max,min}=Math,soft=x=>{const k=min(1,max(0,x));return k*k*(3-2*k)}
export const NEAR=4,FULL=14 // metres from the lens: nothing nearer than NEAR, whole from FULL on
export const BODY=2.6,EDGE=1.7,FADE=2.6 // how wide the way is at the fighter, half a turned block, and how far beside the way a block is still growing
export const BEHIND=.9,COMES=1.1 // this close in front of them a block is part of the blow, and stays. It is gone this much further out: a block two metres before somebody eight metres from the lens hides all of them
export const WALL=.8 // the window through a wall reaches to this many metres before a fighter. The picture's shaders cut there (fight/light.mjs, matter/weave).
export const REACH=12,WIDE=14 // a wall this near the lens may not fill the glass: then the window opens this wide
// eye: the lens. folk: where the two of them are. Same metres for all.
export function clearing(eye,folk){
  const ways=folk.map(p=>{const v=[p[0]-eye[0],p[1]-eye[1],p[2]-eye[2]],l=hypot(...v);return {d:v.map(q=>q/max(l,1e-6)),l,b:BODY*(p.size??1)}}).filter(w=>w.l>BEHIND)
  return (x,y,z)=>{
    const a=x-eye[0],b=y-eye[1],c=z-eye[2],far=hypot(a,b,c);let k=soft((far-NEAR)/(FULL-NEAR));if(!k)return 0
    for(const {d,l,b:body} of ways){const s=a*d[0]+b*d[1]+c*d[2];if(s<=0||s>=l-BEHIND)continue
      const off=Math.sqrt(max(0,far*far-s*s)),wide=body*s/l+EDGE,open=soft((off-wide)/FADE);k=min(k,max(open,soft((s-(l-BEHIND-COMES))/COMES)))}
    return k
  }
}
// What flies faster than it is wide from one picture to the next is not seen as a block any more, it is a streak: every spot on its way goes on and off.
// Rule: how much of its size a loose block is drawn at, by its speed in m/s. Half of it at QUICK, the whole of it at rest, and it never jumps.
export const QUICK=60
export const swift=speed=>1/(1+Math.pow((speed/QUICK),2))
// The same way for what the card breaks into shards by itself (matter/weave/mesh.mjs): how much of its size it has, its middle p metres from the lens. uSee: the two, from the lens.
const f=v=>Number.isInteger(v)?v+'.':String(v)
export const way=`uniform vec4 uSee[2];uniform float uFlip;
float clearOf(vec3 p){float far=length(p),k=smoothstep(1.5,5.,far);if(uFlip>.5)return k;
 for(int i=0;i<2;i++){vec3 q=uSee[i].xyz;float l=length(q),s=dot(p,q)/max(l,.001);if(s<=0.||s>=l-${f(BEHIND)})continue;
  float off=sqrt(max(0.,far*far-s*s));k=min(k,max(smoothstep(0.,1.3,off-${f(BODY)}*s/l-.6),smoothstep(0.,${f(COMES)},s-l+${f(BEHIND+COMES)})));}
 return k;}
`
// How much of the glass is wall right before the lens, nearer than the nearest of them: a part between 0 and 1. cam: {f,r,tx,ty}. solid: is there a block here.
const SPOTS=[-.8,-.4,0,.4,.8]
// The floor is no wall: a block seen from above, with nothing on it, does not count.
export const TALL=2 // metres, one block of the city
export function crowd(eye,{f,r,tx,ty},folk,solid){
  const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],most=min(REACH,...folk.map(p=>hypot(p[0]-eye[0],p[1]-eye[1],p[2]-eye[2])-WALL));let n=0
  for(const a of SPOTS)for(const b of SPOTS){const d=f.map((v,k)=>v+r[k]*a*tx+u[k]*b*ty),l=hypot(...d);for(let s=.4;s<most;s+=.8){const p=eye.map((v,k)=>v+d[k]/l*s);if(solid(p)){if(d[1]>=0||solid([p[0],p[1]+TALL,p[2]]))n++;break}}}
  return n/Math.pow(SPOTS.length,2)
}
// The window opens for that from a fifth of the glass on, and is as wide as it gets at a third.
export const wider=share=>soft((share-.12)/.16)
// A gravity well bends the light around it and is black inside. Right at the lens that black would be the whole picture, so it looks no larger than this.
// size: its radius in metres. far: metres from the lens. ty: half the height of the glass one metre out. What comes back is the size to draw.
export const HOLE=.32 // of half the height of the glass
export const hole=(size,far,ty)=>min(size,HOLE*ty*max(far,.5))
// Whoever holds a well stands in front of it, all of them. What of them counts as in front: everything nearer than this. Sword and heels are up to that far behind their middle, however small the well is.
// (It went by the size of the well alone. A well that has just begun is small, and seen from afar only a few scraps of them were left.)
export const holds=(far,size)=>far+max(size,3.4)
// What the last pass is told of each well: how far off somebody has to stand to be hidden by it. More than nothing for a well that is held; the same number, less than nothing, for one that was thrown.
// A thrown well hides who is in it and who is behind it, and nobody who stands clear before it. Whoever holds a well is never hidden by another one they are in or before: they were a black cut-out in their own bright ring.
// wells: [{far, size, own}], far in metres before the lens.
export const fronts=wells=>wells.map(w=>w.own?holds(w.far,w.size):-wells.reduce((n,h)=>h.own&&w.far+w.size>h.far?max(n,holds(h.far,h.size)):n,max(.001,w.far-w.size)))
// And it never hides the two you came to see. A well before one of them is drawn only as large as fits beside them, its bright ring too. One behind them or right at them is left alone.
export const HALO=1.7 // how far its ring shines, for every metre of dark
export function aside(at,size,eye,folk){
  const v=[at[0]-eye[0],at[1]-eye[1],at[2]-eye[2]],far=hypot(...v);let k=size
  for(const p of folk){const q=[p[0]-eye[0],p[1]-eye[1],p[2]-eye[2]],l=hypot(...q);if(l<=BEHIND)continue;const s=(v[0]*q[0]+v[1]*q[1]+v[2]*q[2])/l;if(s<=0)continue
    const room=max(0,(Math.sqrt(max(0,far*far-s*s))-BODY*s/l)/HALO);if(room<size)k=min(k,room+(size-room)*soft((s-(l-BEHIND-3))/3))}
  return k
}

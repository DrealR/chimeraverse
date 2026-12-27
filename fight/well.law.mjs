// A well: a place that everything falls toward. One law for bodies, stones, light and clocks.
//
//   pullAt(wells,x,time)          how fast everything at x falls, m/s², whatever it weighs
//   turnAt(wells,x,d,step,time)   which way light goes after `step` metres that flew along d        ← beams ask this
//   caught(wells,x,time)          whether light at x can not come out again                          ← and this
//   clockAt(wells,x,time)         how fast a clock at x runs, 1 far away and never under .2         ← whoever keeps time asks this
//
// A well is {at:[x,y,z], born, life, m}. m is its weight: the light that was put in, in prices of one well.
// Pure: no page, no dice, no clock on the wall. The same numbers in, the same numbers out, on every machine.
const {min,max,hypot,sqrt,cbrt,abs,cos,atan2}=Math,ease=t=>{t=min(1,max(0,t));return t*t*(3-2*t)}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]

export const C=1200     // m/s: light is slow in this world (clash.mjs)
export const G=3e5      // m³/s²: how hard a well of weight 1 pulls. The game's own number (clash.mjs, laws.pull)
export const PRICE=11e6 // J: the least a well costs (arena.mjs, price.well)
export const FULL=4e7   // J: all the light a body holds
export const WELL=Object.freeze({
  soft:12,    // m: round the middle of a well of weight 1 the pull is shared by so much room that it sinks to nothing. A person is not torn, only turned.
  near:10,far:160,stick:46, // m, m, m/s: how close and how far out it can be put, and how fast the stick moves it
  rate:12e6,  // J/s: your light runs into it while you hold
  holds:7,    // s: then your arms open by themselves
  life:2.6,opens:.35,shuts:.25, // s
  still:.4,   // how much of your own flying is left while your hands hold it
  own:.25})   // how much of it the one who made it feels, and their friends

export const weightOf=J=>max(0,J)/PRICE
export const softOf=m=>WELL.soft*cbrt(m)             // the same stuff at more weight is that much wider
export const heartOf=m=>2*G*m/(C*C)                  // from here no light comes back (Schwarzschild, 1916)
export const PHOTON_RING=sqrt(27)/2                  // 3*sqrt(3)/2 = 2.598... (critical Schwarzschild impact parameter / R)
export const darkOf=m=>heartOf(m)*PHOTON_RING        // and so wide it looks, because it also takes the light that passes close
export const ringOf=(m,D)=>sqrt(2*heartOf(m)*max(0,D)) // the light of what lies behind comes round it in a ring this wide, seen from D metres (Einstein, 1936)
export const lives=m=>WELL.life*cbrt(max(1,m))       // s: a heavy one lasts longer
export const loads=(J,dt,charge)=>max(0,min(charge,J+WELL.rate*dt)) // joules in the hands. They stay yours until it opens.
export const openAt=(w,t)=>t<=0||t>=w.life?0:ease(t/WELL.opens)*ease((w.life-t)/WELL.shuts)

// The pull of weight m from r metres away (Plummer, 1911): one over r², and soft in the middle.
export const gAt=(m,r)=>{const a=softOf(m),q=r*r+a*a;return G*m*r/(q*sqrt(q))}
export const depthOf=(m,r)=>G*m/hypot(r,softOf(m))   // m²/s²: half the square of the speed it takes to get away
const felt=(w,r,time)=>openAt(w,time-w.born-r/C)     // a well is no faster than light: nobody feels it before they could see it
export function pullAt(wells,x,time){
  const out=[0,0,0];for(const w of wells){const d=sub(w.at,x),r=len(d);if(r<1e-6)continue;const k=felt(w,r,time);if(k<=0)continue;const g=gAt(w.m??1,r)*k/r;out[0]+=d[0]*g;out[1]+=d[1]*g;out[2]+=d[2]*g}
  return out
}
// Exact Schwarzschild null geodesic curvature: d(hat_d)/ds = -1.5 * R_s * k * |r x d|^2 / r^5 * r_perp.
// Weak field (b >> R_s) gives exact 4*G*m/(C^2*b); 2-stage RK2 midpoint keeps the capture separatrix at exact 2.598*R_s (2.58 R falls in, 2.60 R loops around).
function curve(wells,x,d,time){
  let t=[0,0,0]
  for(const w of wells){
    const rx=sub(x,w.at),r=len(rx);if(r<1e-6)continue
    const k=openAt(w,time-w.born);if(k<=0)continue
    const rs=heartOf(w.m??1),rr=max(r,rs*1.05)
    const L=cross(rx,d),L2=dot(L,L),rd=dot(rx,d)
    const perp=[rx[0]-d[0]*rd,rx[1]-d[1]*rd,rx[2]-d[2]*rd]
    const c=-1.5*rs*k*L2/(rr*rr*rr*rr*rr)
    t[0]+=perp[0]*c;t[1]+=perp[1]*c;t[2]+=perp[2]*c
  }
  return t
}
export function turnAt(wells,x,d,step,time){
  const t0=curve(wells,x,d,time),dm=unit(add(d,t0,step*.5))
  return unit(add(d,curve(wells,x,dm,time),step))
}
export const caught=(wells,x,time)=>wells.some(w=>openAt(w,time-w.born)>.5&&len(sub(w.at,x))<heartOf(w.m??1)*1.5) // photon sphere: light crossing 1.5*R_s cannot return
// Bright photon ring at 2.6*R_s around the dark middle, twice the light on the side turning toward the viewer.
export function photonRing(m,D,{axis=[0,1,0],eye=[0,0,0],at=[0,0,0],R=[1,0,0],U=[0,1,0]}={}){
  const edge=heartOf(m),ring=darkOf(m),ax=unit(axis),vd=unit(sub(at,eye)),tw=cross(ax,vd)
  const ru=unit(R),uu=unit(U),sx=dot(tw,ru),sy=dot(tw,uu),tilt=min(1,hypot(sx,sy))
  const angle=tilt>1e-6?atan2(sy,sx):0
  return {edge,ring,einstein:ringOf(m,max(8,D)),tilt,angle,spin:[sx,sy],gain:a=>1+tilt*(.5+.5*cos(a-angle))}
}
export function clockAt(wells,x,time){
  let v=1;for(const w of wells){const h=heartOf(w.m??1)*openAt(w,time-w.born);if(h>0)v*=sqrt(max(0,1-h/max(h,len(sub(w.at,x)))))}
  return max(.2,v)
}

// ---- where you put it
// The point on the line you look along that is `far` metres from your body. You look past your own shoulder, so the line and you start in two places.
export function onRay(eye,f,x,far){
  const o=sub(eye,x),b=dot(o,f),c=dot(o,o)-far*far,q=b*b-c;return add(eye,f,q>=0?max(0,-b+sqrt(q)):max(0,-b))
}
export function firstWall(x,d,solid,most=WELL.far){for(let r=2;r<most;r+=1)if(solid(add(x,d,r)))return r;return most}
// The stick: slow close by, where a metre counts, and quick far out.
export const move=(far,push,dt)=>min(WELL.far,max(WELL.near,far+max(-1,min(1,push))*WELL.stick*(.45+far/75)*dt))

// ---- the press
// free: nothing held. held: it hangs where you look, not open yet. spent: it went, and this same press can not begin another one.
export const STATES=Object.freeze({free:0,held:1,spent:2})
export function holds(state,{down=false,asked=false,may=false,late=false,struck=false}){
  if(state===1)return down&&!late&&!struck?1:2
  if(state===2)return down?2:0
  return asked&&may?1:0
}
export const begins=(was,now)=>was===0&&now===1

// ---- what the world does under it
// The sea stands as high as its own weight lets it: the depth of the well over the weight of water, and never up into the well.
const SEA=60 // m/s²: how heavy the sea is drawn. Heavier than here, or a well would lift all of it at once
export const tideAt=(w,r)=>{const h=max(1,w.at[1]),top=h*.6,up=max(0,(depthOf(w.m??1,hypot(h,r))-depthOf(w.m??1,hypot(h,240)))/(SEA*22));return top*(1-Math.exp(-up/top))}
// Whatever goes round it goes this way round, and this fast it stays there.
export function swirl(w,out){const r=len(out),t=cross(w.axis??[0,1,0],out),l=len(t);if(l<1e-6||r<1e-6)return [0,0,0];const v=sqrt(gAt(w.m??1,r)*r)/l;return [t[0]*v,t[1]*v,t[2]*v]}

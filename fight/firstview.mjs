// Where you stand when a world begins, and which way you look first.
//
// Rule: you begin where there is room: flat dry ground all round you. Where a town has no such place, whoever asks keeps the place they had.
// Rule: a first look is judged from the lens, across the whole width of the picture, never from the body. A wall beside the lens fills the picture though the body has a free way ahead.
// Rule: something near costs more than anything far can give back. After that the far end counts: a town to see is worth more than an empty sea, and sea more than a wall.
// view-rattle holds both rules, checked in every case.
// Mass: the distances, chosen for the eye.
import {view,begin} from './view-rattle/laws.mjs'
const {sin,cos,min,max,abs,floor,PI,hypot}=Math
export const VIEW=Object.freeze({wide:.75,rays:11,far:120,near:16,step:2,room:8}) // rad to the side and how many looks across; m; m: nearer than this is in the way; m between two looks; cells of ground round you that are counted (197 of them)
export const OTHER=30 // m to whoever you see first
export const across=Array.from({length:VIEW.rays},(_,k)=>(k/(VIEW.rays-1)*2-1)*VIEW.wide)
/** How far you see from the lens, m, for every part of the picture's width. solid(p): whether something stands at p. */
export const looks=(eye,a,solid)=>across.map(b=>{const x=sin(a+b),z=-cos(a+b);let t=VIEW.step;while(t<VIEW.far&&!solid([eye[0]+x*t,eye[1],eye[2]+z*t]))t+=VIEW.step;return t})
/** What one part of the picture is worth, from -5 to 1. edge: 0 for the middle, 5 for the outermost part (view-rattle, `view`). */
export const part=(t,edge=0)=>(view(max(0,min(255,floor(t))),edge)-125)/25
/** What the whole picture is worth. A long street in the very middle is the best end there is. */
export function worth(rays){const mid=(rays.length-1)/2;let v=0;rays.forEach((t,k)=>{v+=part(t,Math.round(abs(k-mid)/mid*5))});return v/rays.length*1.35+(rays[mid]>=VIEW.far?.35:0)}
/** The best way to look. shot(a): {eye,tilt} of the camera if it stood that way. like(a): what else speaks for that way. */
export function first({shot,solid,ways=32,level=-.24,like=null}){
  let best=null;for(let i=0;i<ways;i++){const a=i/ways*2*PI,q=shot(a),v=worth(looks(q.eye,a,solid))-3*max(0,level-q.tilt)+(like?.(a)??0);if(!best||v>best.v+1e-9)best={a,v}}
  return best
}
/** The camera behind a shoulder where nothing is in its way: good enough to choose a place by. */
export const behind=x=>a=>({eye:[x[0]-sin(a)*7,x[1]+2.4,x[2]+cos(a)*7],tilt:-.14})
/** The place with room and the best first look, with ground in the picture for somebody else to stand on. dry: flat ground, X cells wide, cell m each. put(i): the place in m. within(p): whether it may be there at all. Answers {i,a}, or null where nowhere has room, and where most of the picture is empty: a bare floor with a car on it is no town. */
export function place({dry,at,X,Z,cell=2,put,solid,within}){
  const R=VIEW.room,ring=[];for(let z=-R;z<=R;z++)for(let x=-R;x<=R;x++)if(x*x+z*z<=R*R)ring.push([x,z])
  const list=[];let most=0;for(let i=0;i<X*Z;i++){if(!dry[i])continue;const p=put(i);if(!within(p))continue;const x=i%X,z=(i-x)/X;let n=0;for(const [a,c] of ring){const u=x+a,v=z+c;if(u>=0&&v>=0&&u<X&&v<Z&&dry[u+v*X]&&abs(at[u+v*X]-at[i])<=1)n++}list.push({i,n,p});most=max(most,n)}
  const stands=(i,a)=>{const x=i%X,z=(i-x)/X;let n=0;for(const b of [-.36,.36]){const u=x+Math.round(sin(a+b)*OTHER/cell),v=z-Math.round(cos(a+b)*OTHER/cell);if(u>=0&&v>=0&&u<X&&v<Z&&dry[u+v*X])n++}return n}
  let best=null;for(const q of list){if(!begin(q.n,most))continue;const w=first({shot:behind(q.p),solid,ways:16,like:a=>.4*stands(q.i,a)});if(!best||w.v>best.v+1e-9)best={i:q.i,a:w.a,v:w.v,p:q.p}}
  return best&&looks(behind(best.p)(best.a).eye,best.a,solid).filter(t=>t<VIEW.far).length*2>VIEW.rays?best:null
}
/** For the camera that comes down later: the way that shows who stands there. */
export const showing=(from,p)=>{const t=Math.atan2(p[0]-from[0],-(p[2]-from[2]));return a=>abs(abs(Math.atan2(sin(t-a),cos(t-a)))-.33)<.3?.8:0}
/** Of all who could stand there, whom you see first: a little beside the middle of the picture, m away. */
export const beside=(from,a,p,far=OTHER,off=.36)=>{const x=p[0]-from[0],z=p[2]-from[2],l=hypot(x,z),t=Math.atan2(x,-z)-a,w=abs(Math.atan2(sin(t),cos(t)));return abs(l-far)+26*abs(w-off)}

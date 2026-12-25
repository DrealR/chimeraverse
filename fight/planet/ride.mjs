// Everything is relative: when a planet comes apart, you stay on the piece you stand on, and the piece takes its town, its water and you along. Pure numbers, no page and no clock.
//
// The whole game is measured from the town. So the piece under the town does not move for whoever is there: everything else does. Where that piece really goes, the eye goes too (ridden).
// Somebody above another piece is carried by that one, keeps the speed they had, and can land on it: a piece is solid from its skin to the hollow in the middle.
import {crack,gone,pieces,flown} from './crack.mjs'
import {BIG} from './planet.glsl.mjs'
import {place,round} from '../layers.mjs'
const {sin,cos,min,max,hypot}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const spin=(v,a,t)=>{const c=cos(t),s=sin(t),k=dot(a,v)*(1-c),x=cross(a,v);return [v[0]*c+x[0]*s+a[0]*k,v[1]*c+x[1]*s+a[1]*k,v[2]*c+x[2]*s+a[2]*k]}
export const HOLDS=1.25   // radii: so far up a piece still takes you along
export const HOLLOW=.40   // radii: the inside of a piece ends here (planet.glsl.mjs draws it so)
export const EASES=900    // m/s: stone that you did not fly into yourself brings you out this fast. Nobody is moved in one step
export const EDGE=.012    // rad past the edge of your piece before you are off it, and as much before you are back on
const DEEP=.72            // radii: the point a piece turns round (planet.glsl.mjs)
const UP=[0,1,0],cut=new Map
export const cuts=q=>{const k=[...q.hole,...q.out].join();let s=cut.get(k);if(!s){s=pieces(q.hole,q.out);if(cut.size>6)cut.clear();cut.set(k,s)}return s}
// How far a direction is inside the piece k, in radians or so: above 0 it belongs to it.
export function inside(P,n,k){let least=1e9;for(let j=0;j<P.length;j++){if(j===k)continue;const e=sub(P[k],P[j]);least=min(least,(dot(n,e)+BIG[k]-BIG[j])/max(.05,len(e)))}return least}
export function pieceAt(P,n){let k=0,best=-9;P.forEach((c,j)=>{const v=dot(c,n)+BIG[j];if(v>best){best=v;k=j}});return k}
export const topOf=q=>pieceAt(cuts(q),UP)
// Where a piece has gone, seen from the middle of the planet: how far along its way (radii) and how far round. The one with the town never turns.
export function gait(q,k,top=topOf(q),c=crack(q)){const f=flown(c,k,cuts(q)[k]);return {out:f.out,turn:k===top?0:f.turn,axis:f.axis,way:cuts(q)[k]}}
// The way of the town's piece in metres. The eye goes along with it, and far out in space it lets go of it bit by bit.
export function rides(q,R){if(!gone(q))return [0,0,0];const top=topOf(q),g=gait(q,top);return g.way.map(v=>v*g.out*R)}
export const lets=far=>{const t=max(0,min(1,(far-4)/3));return 1-t*t*(3-2*t)}
export function ridden(eye,list,worlds){
  if(!list)return eye;let at=eye
  for(let k=0;k<worlds.length;k++){const q=list[k];if(!q||!gone(q))continue;const W=worlds[k],far=lets(len(sub(eye,W.at))/W.R);if(far>0)at=add(at,rides(q,W.R),far)}
  return at
}
// Is somebody at n (from the middle, any length) still over the town's piece? was: whether they were a moment ago.
export function onTop(q,n,was=true){const l=len(n);if(!(l>0))return false;const P=cuts(q);return inside(P,n.map(v=>v/l),topOf(q))>(was?-EDGE:EDGE)}
// Seen from the town: a place on the piece k, and back. x is measured from the middle of the planet as the town knows it.
const there=(p,g,R,o)=>{const m=g.way.map(v=>v*R*DEEP);return sub(add(add(spin(sub(p,m),g.axis,g.turn),m),g.way,g.out*R),o)}
const back=(x,g,R,o)=>{const m=g.way.map(v=>v*R*DEEP);return add(spin(sub(sub(add(x,o),g.way.map(v=>v*g.out*R)),m),g.axis,-g.turn),m)}
// One step for somebody outside: which piece has them, where it takes them in dt, and how they come out of the stone. Null: no piece near.
// go: how far they went by themselves in this step. So much the stone gives back at once.
export function carried(q,x,R,dt,{skin=1.5,go=null}={}){
  if(!gone(q))return null
  const P=cuts(q),top=topOf(q),c0=crack({...q,age:q.age-dt,mend:q.mend==null?null:max(0,q.mend-dt)}),c1=crack(q),o=k=>k.way.map(v=>v*k.out*R),o0=o(gait(q,top,top,c0)),o1=o(gait(q,top,top,c1))
  for(let k=0;k<P.length;k++){
    const g0=gait(q,k,top,c0),p=back(x,g0,R,o0),l=len(p);if(l>R*HOLDS||l<R*.05)continue
    if(pieceAt(P,p.map(v=>v/R))!==k)continue // cut where the picture cuts it
    let to=p,n=null
    if(l<R+skin&&l>R*HOLLOW){ // in the stone: the shortest way out of it
      let least=R+skin-l;n=p.map(v=>v/l);let push=[...n];if(l-R*HOLLOW+skin<least){least=l-R*HOLLOW+skin;push=n.map(v=>-v)} // from below, the hollow is nearer
      for(let j=0;j<P.length;j++){if(j===k)continue;const e=sub(P[k],P[j]),m=len(e),d=(dot(p,e)+(BIG[k]-BIG[j])*R)/m+skin;if(d<least){least=d;push=e.map(v=>-v/m)}}
n=spin(push,g0.axis,g0.turn);const most=go?8+max(0,-dot(go,n)):least;if(least>most){to=add(p,push,min(least,EASES*dt));n=null}else to=add(p,push,least)
    }
    return {k,x:there(to,gait(q,k,top,c1),R,o1),n}
  }
  return null
}
// Off the edge of the town's piece: how somebody inside the world goes over into open space (the way layers.mjs says it), or null.
export function overEdge(q,R,x){
  if(!gone(q))return null;const to=place(R,x);if(onTop(q,add(to,[0,R,0]),true))return null
  const {d,a}=round(R,x);return {how:'leave',inside:false,to,d,a}
}

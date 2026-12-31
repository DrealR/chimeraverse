// Where somebody looks, the city wakes.
// Keeper: Mei. Picture only: it reads the camera and the walls and writes nothing back, so looking never helps a fighter.
// Four places can be awake at once. The one looked at rises in RISE seconds, the ones left behind go to sleep over STAY, so a look that sweeps leaves a trail.
// A place only ever moves house while it is dark, so no window jumps.
import {firstWall} from '../well.law.mjs'
import {CELL,X,Y,Z} from '../city.mjs'
export const SLOTS=4,RISE=.9,STAY=7,NEAR=13,WIDE=26,LIFT=.06,GLOW=2.2,FAR=190,DARK=.02,PULL=.35,PACE=10,FIRST=.04,LAST=.55,BAND=.4
export const fresh=()=>({t:null,here:new Float32Array(SLOTS*4)})
export const NOBODY=new Float32Array(SLOTS*4)
// A camera behind a body points a little at the floor. Eyes rest on the houses across the way. Only a steep look down is a look at the street.
export const eyes=f=>{const k=Math.max(0,Math.min(1,(f[1]+.8)/.35)),t=k*k*(3-2*k),d=[f[0],f[1]+(Math.max(f[1],LIFT)-f[1])*t,f[2]],l=Math.hypot(...d);return d.map(v=>v/l)}
// The first wall on the way, in the city's own metres, or null when the look ends in the sky or the sea.
export function spot(solid,from,dir,most=FAR){const r=firstWall(from,dir,solid,most);return r<most?from.map((x,k)=>x+dir[k]*r):null}
export const wallsOf=cells=>([x,y,z])=>{const i=Math.floor(x/CELL+X/2),h=Math.floor(y/CELL),j=Math.floor(z/CELL+Z/2);return i>=0&&i<X&&h<Y&&j>=0&&j<Z&&(h<0||cells[i+j*X+h*X*Z]>0)}
export function look(s,seen,time){
  const a=s.here,dt=s.t===null||time<s.t||time-s.t>1?0:time-s.t;s.t=time
  let held=-1,best=NEAR,dim=0
  for(let i=0;i<SLOTS;i++){const o=i*4;if(a[o+3]<a[dim*4+3])dim=i;if(!seen||a[o+3]<=DARK)continue
    const d=Math.hypot(a[o]-seen[0],a[o+1]-seen[1],a[o+2]-seen[2]);if(d<best){best=d;held=i}}
  if(seen&&held<0&&a[dim*4+3]<=DARK){a.set(seen,dim*4);held=dim}
  for(let i=0;i<SLOTS;i++){const o=i*4
    if(i===held){const far=Math.hypot(a[o]-seen[0],a[o+1]-seen[1],a[o+2]-seen[2]),k=Math.min(1-Math.exp(-dt/PULL),far?PACE*dt/far:0);for(let q=0;q<3;q++)a[o+q]+=(seen[q]-a[o+q])*k;a[o+3]=Math.min(1,a[o+3]+dt/RISE)}
    else a[o+3]=Math.max(0,a[o+3]-dt/(seen&&held<0&&i===dim?RISE:STAY))}
  return s
}
// One memory for each viewer, kept on the view itself. Both pictures of the city (fight/view.mjs and matter/weave.mjs) ask here, so the look goes on when one gives way to the other.
export function watch(view,viewer,time,cells,eye,f){
  const all=view.gazes??=new Map();let s=all.get(viewer);if(!s)all.set(viewer,s=fresh())
  if(s.t!==time&&Number.isFinite(time))look(s,cells?spot(wallsOf(cells),eye,eyes(f)):null,time)
  return s.here
}
export const field=(a,p)=>{let f=0;for(let i=0;i<SLOTS*4;i+=4)f+=a[i+3]*Math.exp(-(Math.pow((a[i]-p[0]),2)+Math.pow((a[i+1]-p[1]),2)+Math.pow((a[i+2]-p[2]),2))*2/Math.pow(WIDE,2));return Math.min(1,f)}
export const pane=(f,h)=>{const e=FIRST+LAST*h,k=Math.max(0,Math.min(1,(f-e)/BAND));return k*k*(3-2*k)}
export const FIELD=`uniform vec4 uGaze[${SLOTS}];
float gazed(vec3 p){float f=0.;for(int i=0;i<${SLOTS};i++){vec3 d=uGaze[i].xyz-p;f+=uGaze[i].w*exp(-dot(d,d)*${(2/Math.pow(WIDE,2)).toFixed(6)});}return min(1.,f);}
float paneOf(float f,float h){float e=${FIRST}+${LAST}*h;return smoothstep(e,e+${BAND},f);}
`

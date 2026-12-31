// How a machine that falls is seen: the last picture of it alive comes apart by law.mjs.
// Reads the arena, never writes to it. Light and smoke stay calm: three bright bursts a second over the whole field.
import {breakUp,poseInto,stateOf,wornOn,turn} from './law.mjs'
import {scatter} from '../first-light/iron.mjs'
import {put} from '../limbs/poses.mjs'
const {sin,cos,min,max,floor,hypot}=Math
const memo=new WeakMap(),local=new WeakMap(),BRIGHT=3,bursts=[]
export const NEAR=260,LATER=90,FRESH=14
/** The last machine that broke, for a camera that wants to look. */
export const latest={i:-1,time:-9,at:null,distance:0}
/** The middle of the metal of every part, in the part's own room. A part without metal has none. */
function middles(o){
 let c=local.get(o);if(c)return c
 const v=new DataView(o.verts.buffer,o.verts.byteOffset,o.verts.byteLength),n=o.verts.byteLength/18,k=o.matrix?256:4096,q=Array.from({length:o.joints},()=>[0,0,0,0])
 for(let i=0;i<n;i++){const j=v.getUint8(i*18+15);if(j>=o.joints)continue;for(let a=0;a<3;a++)q[j][a]+=v.getInt16(i*18+a*2,true)/k;q[j][3]++}
 c=q.map(p=>p[3]?[p[0]/p[3],p[1]/p[3],p[2]/p[3]]:null);local.set(o,c);return c
}
export function centresOf(o,[a=0,b=a,k=0]=[]){
 return middles(o).map((c,j)=>{if(!c)return null;const p=put(o,floor(a),j,c);if(!k||a===b)return p;const q=put(o,floor(b),j,c);return p.map((x,i)=>x+(q[i]-x)*k)})
}
/** The same three turns, in the same order, as the metal's own shader. */
export function swivel([pitch,yaw,roll],[x,y,z]){
 let s=sin(roll),c=cos(roll);[x,y]=[c*x-s*y,s*x+c*y];s=sin(pitch);c=cos(pitch);[y,z]=[c*y-s*z,s*y+c*z];s=sin(yaw);c=cos(yaw);[x,z]=[c*x+s*z,c*z-s*x]
 return [x,y,z]
}
/** What a falling piece lands on. Everything is measured from the place of the fall; outside the town it sinks in the sea. */
export function ground(grid,base){
 const c=grid?.cell??2,X=grid?.X??0,Y=grid?.Y??0,Z=grid?.Z??0,sea=-2.5-base[1],low=(grid?.district?-2.5:0)-base[1]
 return (x,y,z)=>{const i=floor((base[0]+x)/c)+X/2,k=floor((base[2]+z)/c)+Z/2;if(!(i>=0&&i<X&&k>=0&&k<Z))return sea
  for(let j=min(Y-1,floor((base[1]+y)/c));j>=0;j--)if(grid.get(i,j,k))return (j+1)*c-base[1]
  return low}
}
const recall=f=>{let m=memo.get(f);if(!m)memo.set(f,m={time:-9,last:null,wreck:null,plates:null});return m}
export const reach=(f,g)=>{const m=recall(f);return g.s.time-m.time<FRESH?NEAR:LATER}
/** Alive: remember. Fallen: true while there is something to show of the last picture alive. */
function keeps(f,g,entries,x){
 const m=recall(f),now=g.s.time
 if(!f.out){m.time=now;m.last=entries;m.x=[...x];m.wreck=m.plates=null;m.savedSuit=false;m.stampAt=null;return null}
 if(!m.last?.length||now<m.time-.02||!m.wreck&&!m.plates&&now-m.time>.5){m.last=null;return null}
 return m
}
const how=(f,m)=>{const v=hypot(...f.v),k=v>140?140/v:1;return {id:f.i*977+floor(m.time*120),v:f.v.map(x=>x*k),way:f.struck?.way??f.face??[0,0,1],hard:f.struck?.hard??.6}}
function bright(now,calm){while(bursts.length&&(now-bursts[0]>=1||bursts[0]>now))bursts.shift();if(calm||bursts.length>=BRIGHT)return false;bursts.push(now);return true}
/** Right after a machine's own entries went onto the list. */
export function fallen({f,g,list,from,hulls,view,distance=0,phone=false,x}){
 const m=keeps(f,g,f.out?null:list.slice(from),x);if(!m)return false
 const t=max(0,g.s.time-m.time)
 if(!m.wreck){
  const e=m.last[0],o=hulls[e.rig]?.source;if(!o){m.last=null;return false}
  m.base=[e.x[0],e.x[1]-e.pivot,e.x[2]]
  const own=centresOf(o,e.frame),at=own.map(c=>c&&swivel(e.angles,c).map(u=>u*e.scale)),w=m.wreck=breakUp({...how(f,m),own,at,floor:ground(g.s.grid,m.base)})
  m.parts=m.last.filter(q=>hulls[q.rig]?.source).map((q,n)=>{const of=n?wornOn(w,centresOf(hulls[q.rig].source,q.frame)):w.of;return {entry:q,of,data:new Float32Array(of.length*8),t:-1}})
  m.burst=bright(g.s.time,g.calm);m.big=w.pieces.reduce((a,b)=>b.n>a.n?b:a)
  Object.assign(latest,{i:f.i,time:m.time,at:m.base,distance})
 }
 list.length=from
 const middle=middleOf(m,t)
 for(const p of m.parts){
  if(p.t!==t&&!(p.t>m.wreck.still)){poseInto(m.wreck,t,p.of,p.data);p.t=t}
  list.push({...p.entry,heat:p.entry.heat*max(0,1-t/2.2),wreck:p,middle})
 }
 shine(view,m,t,distance,g.calm,phone);return true
}
/** A pilot keeps the frame; the painted armour comes off. The plates are known only when the armour is drawn, so this leaves a note for it. */
export function sheds({f,g,entry,view,distance=0,phone=false,x,shell=null}){
 const m=keeps(f,g,f.out?null:[1],x);if(!m)return false
 m.base??=null;if(!m.plates){m.base=[m.x[0],m.x[1]-2.05,m.x[2]];m.how=how(f,m);m.floor=ground(g.s.grid,m.base);m.burst=bright(g.s.time,g.calm);m.big=null}
 if(shell&&!m.plates){scatter(m,shell);Object.assign(latest,{i:f.i,time:m.time,at:m.base,distance})}
 const t=max(0,g.s.time-m.time);entry.shed={m,t,phone};if(m.wreck)shine(view,m,t,distance,g.calm,phone);return true
}
export const marks=bins=>{const o=new Map();for(const [k,b] of bins)o.set(k,b.n);return o}
export function shed(bins,before,{m,t}){
 const first=!m.plates,found=[]
 for(const [key,b] of bins){const from=before.get(key)??0;let n=from
  for(let i=from;i<b.n;i++){const at=i*16
   if(b.data[at+15]===0){if(first)found.push({key,row:b.data.slice(at,at+16)})}
   else{if(n!==i)b.data.copyWithin(n*16,at,at+16);n++}}
  b.n=n}
 if(first){m.plates=found;if(!found.length)return
  const own=found.map(({row})=>[row[3]-m.base[0],row[7]-m.base[1],row[11]-m.base[2]])
  m.wreck=breakUp({...m.how,own,at:own,floor:m.floor,lone:.66});m.data=new Float32Array(own.length*8);m.big=m.wreck.pieces.reduce((a,b)=>b.n>a.n?b:a)}
 if(!m.wreck)return
 poseInto(m.wreck,t,m.wreck.of,m.data)
 m.plates.forEach(({key,row},j)=>{const b=bins.get(key),k=b.n*16;if(k+16>b.data.length)return
  const e=j*8,q=m.data.subarray(e,e+4),d=b.data;d.set(row,k)
  for(const r of [0,4,8]){const v=turn(q,[row[r],row[r+1],row[r+2]]);d[k+r]=v[0];d[k+r+1]=v[1];d[k+r+2]=v[2]}
  const p=turn(q,[row[3]-m.base[0],row[7]-m.base[1],row[11]-m.base[2]]);d[k+3]=p[0]+m.data[e+4]+m.base[0];d[k+7]=p[1]+m.data[e+5]+m.base[1];d[k+11]=p[2]+m.data[e+6]+m.base[2]
  b.n++})
}
/** A short soft burst, sparks that ride on the plates, small fires on the big pieces, smoke left along the way of the trunk. */
export function shine(view,m,t,distance=0,calm=false,phone=false){
 if(t>6||!m.big)return 0
 let n=0;const w=m.wreck,at=(p,s)=>stateOf(p,max(0,s)).x.map((x,a)=>x+m.base[a]),glow=(...a)=>{n++;view.glow(...a)},far=distance>120
 if(t<.9){const u=t/.9,c=at(m.big,t),k=(m.burst?1:.3)*Math.pow((1-u),2),R=2.2+5.4*u
  glow(c,c,R,0,1.5*k,.82*k,.36*k);if(m.burst)glow(c,c,R*.36,0,1.5*k,1.35*k,1.05*k)}
 if(t<1.4&&!far){let left=phone||calm?4:12;for(const p of w.pieces){if(!p.alone||!left)continue;left--;const k=1-t/1.4;glow(at(p,t-.045),at(p,t),.085,9,1.9*k,.98*k,.34*k,.5*k)}}
 let heat=m.savedSuit?(calm||phone?3:7):Infinity
 if(t<3.2&&!far)for(const p of w.pieces)if(!p.alone&&heat>0){heat--;const c=at(p,t),k=min(1,t*4)*(1-t/3.2)*(.86+.14*sin(t*8+p.k*2));glow(c,[c[0],c[1]+.7,c[2]],.5,0,.95*k,.4*k,.11*k)}
 const puffs=phone||calm||far?3:7
 for(let i=0;i<puffs;i++){const born=i*(1.5/puffs),age=t-born;if(!(age>0&&age<2.8))continue
  const c=at(m.big,born),k=.13*min(1,age*5)*(1-age/2.8);c[1]+=.5+1.6*age;glow(c,[c[0],c[1]+.2,c[2]],1+1.5*age,2,k,.95*k,.9*k)}
 return n
}


// The render pose may be a different object from the pilot. A detached
// shell travels on its own trajectory. Sample that same trajectory without
// editing either the wreck or the body the simulation keeps underneath it.
export function shellInFlight(g,i){
 const s=g?.s,f=(s?.airPose??s)?.f?.[i]
 if(!f?.out||f.within>=0||!s.f[i]?.out)return null
 const m=memo.get(f),age=s.time-m?.time
 if(!m?.last||!m?.wreck||!m.big||!m.base||!(age>=0&&age<=FRESH))return null
 const at=stateOf(m.big,age).x.map((x,k)=>x+m.base[k])
 const last=m.big.legs.at(-1)
 if(!at.every(Number.isFinite))return null
 return {i,at,rest:last?.rest?age-last.t:-1}
}

// Check the same middle used by the lens. Live bodies take the fast
// path already in the renderer. Only detached metal needs a second test.
export function middleOf(m,t){
 if(!m?.big||!m.base)return null
 if(m.middleAt!==t||m.middleOf!==m.big){
   m.middleAt=t;m.middleOf=m.big
   m.middle=stateOf(m.big,t).x.map((x,k)=>x+m.base[k])
 }
 return m.middle
}
export function visibleMetal(at,VP,off,mirror){
 if(!at)return false
 const x=at[0]+off[0],y=(mirror?-.7-at[1]:at[1])+off[1],z=at[2]+off[2]
 if(mirror&&x*x+y*y+z*z>55*55)return false
 const w=x*VP[3]+y*VP[7]+z*VP[11]+VP[15]
 return w>=-5&&Math.abs(x*VP[0]+y*VP[4]+z*VP[8]+VP[12])<w+12&&Math.abs(x*VP[1]+y*VP[5]+z*VP[9]+VP[13])<w+12
}

// Include both positions. A departing limb can remain near the original
// fighter while the heaviest piece is already on the other side of a cut.
export function armorVisible(q,VP,off,mirror){
 if(!q.rush)return false
 if(visibleMetal(q.x,VP,off,mirror))return true
 return !!q.shed&&visibleMetal(middleOf(q.shed.m,q.shed.t),VP,off,mirror)
}

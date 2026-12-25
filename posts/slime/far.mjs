// The town across the water and its four landmarks, as slime. Runs on the thread, once for each world.
//
// Rule: skyline.mjs says what stands there. It is asked to draw itself from the middle of town, and what it would have put down as cubes is what we fill.
import {near,skyline,model,frameOf,landmarks,look} from '../../fight/skyline.mjs'
import {makeTown,skin,volumes,STRIDE} from './bodies.mjs'
const {round,min,max,floor,ceil,abs,hypot}=Math
const turn=(q,[x,y,z],s=1)=>{const a=q[0]*s,b=q[1]*s,c=q[2]*s,w=q[3],i=2*(b*z-c*y),j=2*(c*x-a*z),k=2*(a*y-b*x);return [x+w*i+b*k-c*j,y+w*j+c*i-a*k,z+w*k+a*j-b*i]}
export const matrix=q=>[...turn(q,[1,0,0]),...turn(q,[0,1,0]),...turn(q,[0,0,1])]
// Cells on a lattice: [{x,y,z,id}] whole numbers. A margin of two all round, so that the skin can close.
function fill(list,foot=false){const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const c of list)for(const [k,v] of [c.x,c.y,c.z].entries()){lo[k]=min(lo[k],v);hi[k]=max(hi[k],v)}const G=2,X=hi[0]-lo[0]+1+2*G,Z=hi[2]-lo[2]+1+2*G,low=foot?0:G,Y=hi[1]-lo[1]+1+low+G,cells=new Uint8Array(X*Y*Z);for(const c of list)cells[c.x-lo[0]+G+X*(c.z-lo[2]+G+Z*(c.y-lo[1]+low))]=c.id
  return {X,Y,Z,cells,from:[lo[0]-G,lo[1]-low,lo[2]-G]}}
const whole=W=>[0,0,0,W.X,W.Y,W.Z]
export function pieces(W,fine,side=16){const out=[];for(let y=0;y<W.Y;y+=side)for(let z=0;z<W.Z;z+=side)for(let x=0;x<W.X;x+=side){const m=skin(W,[x,y,z,min(W.X,x+side),min(W.Y,y+side),min(W.Z,z+side)],fine);if(m)out.push({mid:[x+side/2,y+side/2,z+side/2],r:side*.87+1,data:m.data,index:m.index})}return out}
// A landmark. Its own small town with its own light inside, so it can be looked at from close by. A wheel or a bell is a second one, that turns.
export function landmark(key,i){
  const F=frameOf(key,i),all=model(key,i,0),out=[];for(const part of [0,1]){const l=all.filter(c=>c.part===part);if(!l.length)continue;const s=l[0].s,mu=min(...l.map(c=>c.u)),mz=min(...l.map(c=>c.z)),b=fill(l.map(c=>({x:round((c.u-mu)/s),y:round(c.v/s-.5),z:round((c.z-mz)/s),id:c.id})),!part),W=makeTown(b.cells,b,look)
    out.push({name:landmarks[key][i].name??'',i,part,cell:s,X:b.X,Y:b.Y,Z:b.Z,foot:F.foot,q:F.q,corner:[mu+(b.from[0]-.5)*s,b.from[1]*s,mz+(b.from[2]-.5)*s],pin:part?[...l[0].at,0]:null,vol:volumes(W,whole(W)),fine:pieces(W,2,48),coarse:pieces(W,1,48)})}
  return out
}
export function lots(key,seed){
  const town=near(key,seed),sky=skyline(town,{calm:true});sky.work(1e9);const seen=new Map(),mine=[0,1,2,3].map(i=>frameOf(key,i).q),runs=[];let run=null
  for(let a=0;a<8;a++){const w=a*Math.PI/4;sky.draw({cube(x,y,z,s,a,b,c,d,id){if(mine.some(q=>q[0]===a&&q[1]===b&&q[2]===c&&q[3]===d))return;const k=x.toFixed(1)+','+y.toFixed(1)+','+z.toFixed(1);if(seen.has(k))return;seen.set(k,1);const q=[a,b,c,d];if(!run||run.q.some((v,j)=>abs(v-q[j])>1e-6)||hypot(run.last[0]-x,run.last[2]-z)>run.wide*9+60)runs.push(run={q,list:[],last:[x,y,z],wide:s});run.list.push({p:[x,y,z],s,id});run.last=[x,y,z];run.wide=max(run.wide,s)},glow(){}},{eye:[0,30,0],f:[Math.sin(w),0,Math.cos(w)],wide:.5,time:140,life:false,bodies:[]})}
  const parts=[];let blocks=0;for(const r of runs){const s=min(...r.list.map(c=>c.s)),p0=r.list[0].p,s0=r.list[0].s,l=[];for(const c of r.list){const e=turn(r.q,c.p.map((v,k)=>v-p0[k]),-1),n=max(1,round(c.s/s)),b=e.map(v=>round((v+s0/2-c.s/2)/s));blocks++;for(let y=0;y<n;y++)for(let z=0;z<n;z++)for(let x=0;x<n;x++)l.push({x:b[0]+x,y:b[1]+y,z:b[2]+z,id:c.id})}
    const b=fill(l);if(b.X*b.Y*b.Z>4e6)continue;const W=makeTown(b.cells,b,look),m=skin(W,whole(W),b.X*b.Y*b.Z<26000?2:1);if(!m)continue
    const f=new Float32Array(m.data),i8=new Int8Array(m.data);for(let v=0;v<m.count;v++){const j=v*STRIDE/4,e=turn(r.q,[f[j]+b.from[0],f[j+1]+b.from[1],f[j+2]+b.from[2]].map(x=>x*s-s0/2)),n=turn(r.q,[i8[j*4+12],i8[j*4+13],i8[j*4+14]]);for(let k=0;k<3;k++){f[j+k]=e[k]+p0[k];i8[j*4+12+k]=max(-127,min(127,n[k]))}}
    parts.push(m)}
  // One sheet for each side of the horizon, so what is behind the lens is not drawn.
  const side=Array.from({length:8},()=>[]);for(const m of parts){const f=new Float32Array(m.data);side[floor((Math.atan2(f[0],f[2])/Math.PI*.5+.5)*8)&7].push(m)}
  const out=[];for(const l of side){if(!l.length)continue;const n=l.reduce((a,m)=>a+m.count,0),t=l.reduce((a,m)=>a+m.index.length,0),data=new Uint8Array(n*STRIDE),index=new Uint32Array(t),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];let v=0,i=0;for(const m of l){data.set(new Uint8Array(m.data),v*STRIDE);for(let k=0;k<m.index.length;k++)index[i++]=m.index[k]+v;const f=new Float32Array(m.data);for(let j=0;j<m.count;j++)for(let k=0;k<3;k++){lo[k]=min(lo[k],f[j*6+k]);hi[k]=max(hi[k],f[j*6+k])}v+=m.count}
    out.push({mid:lo.map((a,k)=>(a+hi[k])/2),r:hypot(...lo.map((a,k)=>(hi[k]-a)/2)),data:data.buffer,index})}
  return {sheets:out,blocks,houses:parts.length}
}

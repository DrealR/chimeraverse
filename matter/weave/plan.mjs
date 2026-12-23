// Reads the blocks and finds the building they were cut from.
//
// Rule: a tower of blocks is a drawing of a tower. Where it stands, how wide, how
// far it turns and where it steps in are all still in the blocks, so they can be
// read back. The blocks stay the truth: when one goes, the wall there goes too.
import {whole} from '../little.mjs'
import {X,Y,Z,paints as P} from '../../fight/city.mjs'
const {floor,ceil,max,min,abs,sin,cos,round,hypot,atan2,PI}=Math
export const LOTS=11,PITCH=12,EDGE=6,KINDS=Object.freeze({none:0,glass:1,timber:2,stone:3,steel:4,quay:5})
export const lotOf=(x,z)=>{const i=floor((x-EDGE)/PITCH),j=floor((z-EDGE)/PITCH);return i<0||j<0||i>=LOTS||j>=LOTS?-1:i+LOTS*j}
// The same step-in as the city's own builder: four parts, each a little narrower.
export const wide=(p,y)=>max(1.4,p.w*(1-p.shrink*floor(max(2,y)/p.h*4)/4))
export const inTower=(p,dx,y,dz)=>{const a=p.twist*y/p.h,c=cos(a),s=sin(a);return max(abs(dx*c+dz*s),abs(dz*c-dx*s))<=wide(p,y-1)+.4}

// The landing that rings the open water: eight arcs, 30 degrees each, 15 apart. The city's own rule (../../fight/city.mjs), said once more.
export const onQuay=(x,z)=>{const d=hypot(x-X/2+.5,z-Z/2+.5);return d>13.2&&d<15&&floor(atan2(z-Z/2,x-X/2)/PI*12+24)%3!==0}

function fit(cells,p){ // how far it turns and narrows, by trying and counting what does not match
  const R=p.w+1,filled=[];for(let y=2;y<p.h;y++){const row=new Uint8Array(Math.pow((2*R+1),2));for(let z=-R;z<=R;z++)for(let x=-R;x<=R;x++)row[x+R+(2*R+1)*(z+R)]=cells[p.cx+x+X*(p.cz+z+Z*y)]?1:0;filled.push(row)}
  const miss=(twist,shrink,every)=>{let bad=0;const q={...p,twist,shrink};for(let y=2;y<p.h;y+=every){const a=twist*y/p.h,c=cos(a),s=sin(a),r=wide(q,y-1),row=filled[y-2];for(let z=-R,i=0;z<=R;z++)for(let x=-R;x<=R;x++,i++){const d=max(abs(x*c+z*s),abs(z*c-x*s));if(d<=r+.4?d>r-.62&&!row[i]:row[i])bad++}}return bad}
  let best=[0,0,miss(0,0,3)];const look=(t0,t1,dt,s0,s1,ds,every)=>{for(let t=t0;t<=t1+1e-9;t+=dt)for(let s=s0;s<=s1+1e-9;s+=ds){const m=miss(t,s,every);if(m<best[2])best=[t,s,m]}}
  if(p.kind===KINDS.glass)look(-.75,.75,.05,0,.45,.045,3);else best=[0,p.kind===KINDS.stone?.28:.2,0]
  if(p.kind===KINDS.glass){best[2]=miss(best[0],best[1],1);look(max(-.75,best[0]-.05),min(.75,best[0]+.05),.01,max(0,best[1]-.05),min(.45,best[1]+.05),.01,1)}
  let all=0;for(const r of filled)for(const v of r)all+=v
  p.twist=best[0];p.shrink=best[1];p.miss=miss(best[0],best[1],1)/max(1,all);return p
}

export const planOf=cells=>whole(growPlan(cells))
export function* growPlan(cells){ // one entry for each lot, or nothing where no building stands
  const out=new Array(LOTS*LOTS).fill(null),at=(x,y,z)=>cells[x+X*(z+Z*y)]
  for(let j=0;j<LOTS;j++)for(let i=0;i<LOTS;i++){
    yield;const x0=EDGE+i*PITCH,z0=EDGE+j*PITCH;let a=99,b=-1,c=99,d=-1,top=-1;const count=new Array(8).fill(0)
    for(let z=0;z<PITCH;z++)for(let x=0;x<PITCH;x++){if(at(x0+x,1,z0+z)===P.pier){a=min(a,x);b=max(b,x);c=min(c,z);d=max(d,z)}
      for(let y=Y-1;y>=2;y--){const id=at(x0+x,y,z0+z);if(id){count[id&7]++;top=max(top,y)}}}
    if(b<0||b-a!==d-c||(b-a)&1||top<4)continue
    const w=(b-a)/2,mat=count.indexOf(max(...count)),p={kind:0,cx:x0+(a+b)/2,cz:z0+(c+d)/2,w,h:0,twist:0,shrink:0,extra:0,top:top+1,miss:0}
    if(mat===1){p.kind=KINDS.glass;p.h=top+1}
    else if(mat===2||mat===3){p.kind=KINDS.timber;p.extra=(top-9)/7;p.h=2+7*p.extra;if(p.extra!==floor(p.extra)||p.extra<1)continue}
    else if(mat===4||mat===6){p.kind=KINDS.stone;const q=max(2,round(w*.75));p.h=top-q-3;p.extra=at(p.cx+q,p.h,p.cz)===P.patina?1:0}
    else{p.kind=KINDS.steel;p.h=top-8;for(let y=2;y<p.h&&!p.extra;y++)for(let z=-w-1;z<=w+1&&!p.extra;z++)for(let x=-w-1;x<=w+1;x++)if(at(p.cx+x,y,p.cz+z)===P.screen){p.extra=1;break}}
    if(p.h<5)continue
    if(p.kind!==KINDS.timber)fit(cells,p);if(p.miss>.06)continue
    out[i+LOTS*j]=p
  }
  return out
}

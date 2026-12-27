import {makeStore} from '../../city/join/bench.mjs'
import {KIN} from '../../city/skin/plan.mjs'
import {homes} from './law.mjs'

// The plan already knows the underside of each floor and the inside of
// each window. Pack those surfaces once. A new hole can look into the
// building while the worker is fitting the rim to its new neighbours.
export function linings(M,dress){
  const piles=new Map(),out=[]
  for(let f=0;f<M.g.F;f++)if(M.room[f]){
    const k=M.chunkOf(M.g.fcell[f])
    if(!piles.has(k))piles.set(k,[])
    piles.get(k).push(f)
  }
  for(const [k,list] of piles){
    const part={start:new Uint32Array(list.length),count:new Uint8Array(list.length)}
    const o=dress(list,{part})
    out.push({k,inside:true,homes:homes(list,M.g.fcell,part),data:o.data.slice(),
      index:o.points<65536?Uint16Array.from(o.index):o.index.slice()})
  }
  return out
}


// The large plan can still be travelling when a first blow arrives. Look
// only inside the builder's lots. Air that can walk through the boundary
// is outdoors, just as in the plan. Merge matching indoor surfaces across
// each storey. An entire floor can be as little as two triangles.
export function earlyRooms({grid:{X,Y,Z,cells},stood}){
  const s=makeStore(),ny=X*Z
  Object.assign(s.paint,{kin:KIN.room,rgb:[.39,.32,.245],lit:.4,sees:.56})
  for(const [cx,cz,w,h] of stood){
    const width=w*2+1,top=Math.min(Y,Math.max(24,h+7)),side=width+2,slab=side*side
    const base=[cx-w,0,cz-w],stride=[1,slab,side]
    const air=new Uint8Array(slab*(top+2)).fill(1),queue=new Uint16Array(air.length)
    let n=0
    for(let y=0;y<top;y++)for(let z=0;z<width;z++){
      let i=base[0]+X*(base[2]+z)+ny*y,j=1+(z+1)*side+(y+1)*slab
      for(let x=0;x<width;x++,i++,j++){
        if(cells[i])air[j]=2
        else if(x&&y&&z&&x<width-1&&y<top-1&&z<width-1)air[j]=0
        else queue[n++]=j
      }
    }
    const reach=j=>{if(!air[j]){air[j]=1;queue[n++]=j}}
    for(let i=0;i<n;i++){
      const j=queue[i]
      reach(j-1);reach(j+1);reach(j-side);reach(j+side);reach(j-slab);reach(j+slab)
    }
    // One bit for each direction, kept at the air side of the joint.
    const faces=new Uint8Array(air.length)
    n=0
    for(let j=slab;j<air.length-slab;j++)if(!air[j]){
      let f=0
      for(let d=0;d<3;d++){
        if(air[j-stride[d]]===2)f|=1<<(2*d)
        if(air[j+stride[d]]===2)f|=2<<(2*d)
      }
      if(f){faces[j]=f;queue[n++]=j}
    }
    const N=[0,0,0],P=[0,0,0]
    for(let i=0;i<n;i++){
      const j=queue[i]
      for(let k=0;k<6;k++){
        const bit=1<<k
        if(!(faces[j]&bit))continue
        const d=k>>1,a=(d+1)%3,b=(d+2)%3,u=stride[a],v=stride[b]
        let l=1,r=1
        while(faces[j+l*u]&bit)l++
        more:for(;;r++)for(let g=0;g<l;g++)if(!(faces[j+r*v+g*u]&bit))break more
        for(let t=0;t<r;t++)for(let g=0;g<l;g++)faces[j+t*v+g*u]&=~bit
        P[0]=base[0]+j%side-1;P[1]=Math.floor(j/slab)-1;P[2]=base[2]+Math.floor(j/side)%side-1
        P[d]+=k&1
        N[d]=k&1?-1:1
        const put=(x,y)=>s.put(2*P[0],2*P[1],2*P[2],N[0],N[1],N[2],x,2*l,y,2*r)
        const q=put(0,0)
        P[a]+=l;put(2*l,0);P[b]+=r;put(2*l,2*r);P[a]-=l;put(0,2*r)
        if(N[d]>0){s.tri(q,q+1,q+2);s.tri(q,q+2,q+3)}
        else{s.tri(q,q+2,q+1);s.tri(q,q+3,q+2)}
        N[d]=0
      }
    }
  }
  return {data:s.bytes(),index:s.n<65536?Uint16Array.from(s.index):Uint32Array.from(s.index)}
}

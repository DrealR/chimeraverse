// The street before the last rooms are cut, and when they are too small
// to see. Use the builder's own sites, pitches, setbacks and floor counts.
// Metres from the corner of the grid, just like the finished walls.
import {makeStore,makeTools} from '../../city/join/bench.mjs'
import {KIN} from '../../city/skin/plan.mjs'
import {colours} from '../../city/skin/dress.mjs'
import {landmarks} from '../skyline.mjs'
import {outlineCrossings,outlineTower} from '../avenue/outline.mjs'
const {abs,floor,min,max,hypot}=Math
const up=[0,1,0],square=[[0,0],[1,0],[1,1],[0,1]]
const ring=(x,z,r,h,k=.14,b=r)=>{
  const a=r*(1-k),c=b*(1-k)
  return [[x-a,h,z-b],[x+a,h,z-b],[x+r,h,z-c],[x+r,h,z+c],
    [x+a,h,z+b],[x-a,h,z+b],[x-r,h,z+c],[x-r,h,z-c]]
}

export function outline({grid,key,stood,avenue},look){
  const s=makeStore(),t=makeTools(s),C=colours(look),p=s.paint
  function paint(kind,rgb=C[kind],lit=0){
    p.kin=KIN[kind];p.rgb=rgb;p.lit=lit
  }
  function roof(a){t.face(a,up,a.map(q=>[q[0],q[2]]),288,288)}
  // Flats and their narrow returns share positions. Their addresses on
  // the face are measured in metres so the lit bays don't stretch.
  function join(a,b){
    for(let i=0;i<8;i++){
      const j=(i+1)%8,A=a[i],B=a[j],D=b[i],E=b[j]
      const x=B[0]-A[0],z=B[2]-A[2],w=hypot(x,z),h=D[1]-A[1]
      const rise=(x*(D[2]-A[2])-z*(D[0]-A[0]))/w,l=hypot(h,rise)
      if(l<.001)continue
      const nx=z*h/w/l,ny=rise/l,nz=-x*h/w/l
      const q=s.put(...A,nx,ny,nz,0,w,0,l)
      s.put(...B,nx,ny,nz,w,w,0,l);s.put(...E,nx,ny,nz,w,w,l,l);s.put(...D,nx,ny,nz,0,w,l,l)
      s.tri(q,q+2,q+1);s.tri(q,q+3,q+2)
    }
    return b
  }

  // One skin over the actual footprint of the quays. Keep each canal open.
  const {X,Z,cells}=grid
  paint('pier')
  for(let j=0;j<Z;j++){
    const z=2*j
    for(let i=0;i<X;){
      if(!cells[i+j*X]){i++;continue}
      const x=i*2
      while(i<X&&cells[i+j*X])i++
      const b=i*2
      t.face([[x,2,z],[x,2,z+2],[b,2,z+2],[b,2,z]],up,square)
      for(const [a,n] of [[x,-1],[b,1]])t.face([[a,2,z],[a,2,z+2],[a,-3,z+2],[a,-3,z]],[n,0,0],square)
    }
  }
  for(const side of [-1,1])for(let j=0;j<Z;j++){
    const z=2*j+(side>0?2:0),edge=i=>cells[i+j*X]&&!cells[i+(j+side)*X]
    for(let i=0;i<X;){
      if(!edge(i)){i++;continue}
      const x=i*2
      while(i<X&&edge(i))i++
      t.face([[x,2,z],[2*i,2,z],[2*i,-3,z],[x,-3,z]],[0,0,side],square)
    }
  }
  const aveLots=avenue?new Map(avenue.towers.map(q=>[q.cx+','+q.cz,q])):null
  for(const [li,{toward:[a,c],open}] of landmarks[key].entries()){
    if(key==='spark'&&li===0&&avenue){outlineCrossings(t,a,c,open,avenue);continue}
    for(const d of [38,58]){
      const end=v=>[144+2*(a*d-c*v),5,144+2*(c*d+a*v)]
      t.bar(end(-open),end(open),3.15,1)
      for(const v of [open-1,1-open]){
        const [x,,z]=end(v)
        t.bar([x,2,z],[x,4,z],1.65,2.4,[a,0,c])
      }
    }
  }
  for(const [i,j,w,h,row,n,m] of stood){
    const x=i*2+1,z=j*2+1,R=2*w+1,H=2*h
    p.own=floor(m*255)
    const band=(r,y,k,b)=>ring(x,z,r,y,k,b)
    const bronze=C[4],light=.26+.37*n
    if(key==='spark'){
      const aveTower=aveLots?.get(i+','+j)
      if(aveTower){outlineTower({t,C,paint,join,roof,band,ring},aveTower);continue}
      if(row){
        const e=2*(h-w)
        paint('stone',n<.5?C.stone:C.sand,light)
        const top=join(band(R,1.98),band(R,e))
        paint('roof')
        const ridge=n>.25?band(1,H,.18,R):band(R,H,.18,1)
        roof(join(top,ridge))
      }else{
        const kind=floor(n*4),cap=max(9,H-(kind===3?18:12)),cut=min(cap,2*Math.ceil(h*(.5+.3*m)))
        const k=kind===2?.48:kind===1?.35:.13
        paint('stone',C.stone,light)
        let a=join(band(R,1.98),band(R,7))
        paint('metal',bronze)
        a=join(a,band(R-2,8,k))
        paint('glass',C.glass,light)
        if(cut>8)a=join(a,band(R-2,cut,k))
        if(cut<cap){
          paint('metal',bronze)
          a=join(a,band(R-4,cut+.75,k))
          paint('glass',C.glass,light)
          a=join(a,band(R-4,cap,k))
        }
        paint('metal',kind===3?bronze:C.metal)
        if(kind===3){
          roof(a)
          for(const side of [-1,1]){
            const q=x+side*max(2,R-7)
            roof(join(ring(q,z,1.3,cap,.36,max(3,R-6)),ring(q,z,.7,H,.36,1.6)))
          }
        }else if(kind===0){
          paint('glass',C.glass,light)
          roof(join(a,ring(x-1,z-1,1.25,H,.35)))
        }else{
          roof(join(a,band(1,H-2,.5)))
          paint('beacon')
          t.lathe([x,H-2,z],[[1,0],[.9,1.3],[0,2]],{sides:6})
        }
      }
    }else if(key==='lantern'){
      const step=row?5:n>.55?7:6,tiers=row?(h>10?2:1):max(2,floor((h-5)/step))
      paint('metal',C.wood)
      for(let a of [-1,1])for(let b of [-1,1]){
        const u=x+a*(R-1),v=z+b*(R-1)
        t.bar([u,1.99,v],[u,5.25,v],.75,.75,[0,0,1])
      }
      roof(join(band(R+1,4),band(R+2,6)))
      for(let l=0;l<tiers;l++){
        const r=row?max(1,R-2-l*2):max(3,R-2-2*floor(l*(w-1)/(tiers+1)))
        const y=6+2*l*step,e=y+step*2
        paint('paper',C.paper,light)
        const a=join(band(r,y),band(r,e-2))
        paint('roof')
        const lip=band(r+4,e-1.72,.18)
        for(const q of lip)q[1]+=.5
        join(a,lip)
        const tip=l===tiers-1
        roof(join(lip,band(tip?1:r,tip?e+min(5,r):e+.6)))
      }
      if(!row){
        paint('roof')
        t.lathe([x,6+tiers*step*2,z],[[2,1],[1,6],[.8,12],[0,14]],{sides:6})
      }
    }else{
      const dome=row||n<.42,top=dome?2*(h-w-(row?1:3)):max(4,H-24)
      paint('stone',row?C.sand:C.stone,light)
      if(dome){
        const k=row?.18:.586
        const a=join(band(R,2,k),band(row?R:R-1,top,k))
        roof(a)
        paint('dome',(row?n:m)>.5?C[12]:bronze)
        const r=row?R:R-1
        t.lathe([x,top,z],[[r,0],[.92*r,.385*r],[.7*r,.71*r],[.38*r,.92*r],[0,r]],{sides:12,soft:true})
      }else if(n<.74){
        const r=max(5,R-4)
        roof(join(band(r,2),band(r,top)))
        for(let a of [-1,1])for(let b of [-1,1]){
          const u=x+a*(r-1),v=z+b*(r-1)
          t.bar([u,top,v],[u,top+14,v],1,1,[0,0,1])
        }
        paint('dome',bronze)
        t.lathe([x,top+4,z],[[3,0],[1.8,4],[.8,5],[.5,10]],{sides:8})
        paint('dome',C[12])
        roof(join(band(r+2,top+14),band(1,top+23)))
      }else{
        const d=max(2,floor(h*.62/4)*2)
        for(let l=0;l<4;l++){
          const r=max(1,R-l*2)
          paint('stone',C.sand,light)
          const a=join(band(r,max(1.99,l*d)),band(r,(l+1)*d-.5))
          paint('dome',C[12]);roof(join(a,band(r+.35,(l+1)*d)))
        }
      }
    }
  }
  return {districts:true,data:s.bytes(),index:s.n>65535?Uint32Array.from(s.index):Uint16Array.from(s.index)}
}

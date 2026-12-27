// The first horizon uses the same plots and all four real landmarks. It
// stays with us at altitude. The extra eaves and mouldings are made only
// in the worker, using the exact numbers the town gave us at the door.
import {farTown} from '../../city/skin/far.mjs'
import {colours} from '../../city/skin/dress.mjs'
import {KIN} from '../../city/skin/plan.mjs'
import {makeStore} from '../../city/join/bench.mjs'
const {max,min,sqrt,PI,atan2,floor,cos,sin}=Math
const square=[[-1,-1],[1,-1],[1,1],[-1,1]]
const round=Array.from({length:6},(_,i)=>[cos(i*PI/3),sin(i*PI/3)])
const ways=12
export function readShore({key,seed,phone,sites}){
  const lots=[]
  for(let i=0;i<sites.length;i+=9){
    lots.push({x:sites[i],z:sites[i+1],w:sites[i+2],h:sites[i+3],far:sites[i+4],
      kind:sites[i+5],tone:sites[i+6],dir:[sites[i+7],sites[i+8]]})
  }
  return {key,seed,phone,lots,bands:true}
}
export function coast(town,look,phone){
  const {key,seed}=town.near,{lots}=town.sky,C=colours(look)
  const far=farTown({key,seed,lots:[],look,phone})
  const piles=Array.from({length:ways*3},()=>[]),sites=new Float64Array(9*lots.length)
  for(let i=0;i<lots.length;i++){
    const L=lots[i],d=L.far
    sites.set([L.x,L.z,L.w,L.h,d,L.kind,L.tone,...L.dir],9*i)
    piles[floor((atan2(L.z,L.x)/(2*PI)+1)%1*ways)+ways*((d>510)+(d>930))].push(i)
  }
  const s=makeStore(),p=s.paint,R=far.globe[2]
  let X,Z,dx,dz,ring
  // A wall turns to face its canal. Lengths, including the window pitch,
  // are in metres all the way to the horizon.
  function row(kin,colour,r,y,t,h){
    p.kin=kin;p.rgb=colour
    for(let k=0;k<ring.length;k++){
      const u=ring[k],v=ring[(k+1)%ring.length]
      const a=-dz*u[0]-dx*u[1],b=dx*u[0]-dz*u[1],c=-dz*v[0]-dx*v[1],d=dx*v[0]-dz*v[1]
      const x=c-a,z=d-b,D=sqrt(x*x+z*z),w=D*r
      const H=h-y,g=(r-t)*(z*a-x*b)/D,l=sqrt(H*H+g*g)
      const nx=z*H/(D*l),nz=-x*H/(D*l),ny=g/l
      const j=s.put(X+r*a,y,Z+r*b,nx,ny,nz,0,w,0,l)
      s.put(X+r*c,y,Z+r*d,nx,ny,nz,w,w,0,l)
      s.put(X+t*c,h,Z+t*d,nx,ny,nz,w,w,l,l)
      s.tri(j,j+2,j+1)
      if(t){
        s.put(X+t*a,h,Z+t*b,nx,ny,nz,0,w,l,l)
        s.tri(j,j+3,j+2)
      }
    }
  }
  for(const group of piles)if(group.length){
    s.clear()
    const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]
    for(const i of group){
      const {w,h,x,z,dir,kind,tone,far:d}=lots[i]
      X=144+x;Z=144+z;dx=dir[0];dz=dir[1]
      const level=-d*d/(R+sqrt(max(1,R*R-d*d))),pad=w+6,over=pad+h*d/R
      box[0]=min(box[0],X-over);box[1]=min(box[1],level-pad);box[2]=min(box[2],Z-over)
      box[3]=max(box[3],X+over);box[4]=max(box[4],level+h+pad);box[5]=max(box[5],Z+over)
      p.own=255*tone;p.lit=.23+.32*tone;p.ends=1
      ring=key==='bell'&&kind!==1||key==='lantern'&&kind===3||key==='spark'&&kind===1?round:square
      const width=w*(kind?.42:.47),eave=max(5.8,h-min(h*.33,w*.38))
      row(KIN.pier,C.pier,w*.62,-4,width,2.6)
      if(key==='spark'){
        const tall=kind!==0,tip=tall?width*.64:width
        row(tall?KIN.glass:KIN.stone,tall?C.glass:tone<.35?C.sand:C.stone,width,2.6,tip,eave)
        row(tall?KIN.metal:KIN.roof,tall?C.metal:C.roof,tip,eave,0,h)
      }else if(key==='lantern'){
        if(kind===3){
          row(KIN.stone,C.grey,width,2.6,width*.8,eave*.7)
          row(KIN.roof,[.09,.2,.125],width*.8,eave*.7,0,h)
        }else{
          row(KIN.paper,C.paper,width,2.6,width*.81,eave)
          row(KIN.roof,C.roof,width*.81,eave,width*1.14,eave+.48)
          row(KIN.roof,C.roof,width*1.14,eave+.48,0,h)
        }
      }else{
        const bronze=tone>.5?C[12]:C[4]
        row(KIN.stone,tone>.4?C.stone:C.sand,width,2.6,width,eave)
        row(KIN.dome,bronze,width,eave,width*.7,eave+(h-eave)*.71)
        row(KIN.dome,bronze,width*.7,eave+(h-eave)*.71,0,h)
      }
    }
    const part={box,lots:group.length,data:s.bytes().slice(),index:s.n<65536?Uint16Array.from(s.index):Uint32Array.from(s.index)}
    far.triangles+=part.index.length/3
    far.parts.push(part)
  }
  far.request={key,seed,phone,sites}
  return far
}

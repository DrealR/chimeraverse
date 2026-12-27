// Orthonormal poses are shared by the illustrator and the salvage solver.
// Choosing the same angles matters: flying plates give their chassis recoil.
import {sharedMath} from './rush-arithmetic.mjs'
const {sqrt,max}=Math
export function at(g,x=0,y=0,z=0){
 return {x:g.x+g.xx*x+g.yx*y+g.zx*z,y:g.y+g.xy*x+g.yy*y+g.zy*z,z:g.z+g.xz*x+g.yz*y+g.zz*z}
}
export function shift(g,x=0,y=0,z=0){
 const p=at(g,x,y,z)
 return {...g,x:p.x,y:p.y,z:p.z}
}
function orientations({sin,cos,atan2}){
 function frame(x=0,y=0,z=0,yaw=0){
  const r=cos(yaw),f=sin(yaw)
  return {x,y,z,xx:r,xy:0,xz:-f,yx:0,yy:1,yz:0,zx:f,zy:0,zz:r}
 }
 function tilt(g,a=0,b=0,c=0){
  const p={...g}
  // Rotate the same basis rows in X, Y, Z order without building property names.
  if(a){
     const co=cos(a),si=sin(a),{yx,yy,yz,zx,zy,zz}=p
     p.yx=co*yx+si*zx;p.zx=co*zx-si*yx
     p.yy=co*yy+si*zy;p.zy=co*zy-si*yy
     p.yz=co*yz+si*zz;p.zz=co*zz-si*yz
  }
  if(b){
     const co=cos(b),si=sin(b),{zx,zy,zz,xx,xy,xz}=p
     p.zx=co*zx+si*xx;p.xx=co*xx-si*zx
     p.zy=co*zy+si*xy;p.xy=co*xy-si*zy
     p.zz=co*zz+si*xz;p.xz=co*xz-si*zz
  }
  if(c){
     const co=cos(c),si=sin(c),{xx,xy,xz,yx,yy,yz}=p
     p.xx=co*xx+si*yx;p.yx=co*yx-si*xx
     p.xy=co*xy+si*yy;p.yy=co*yy-si*xy
     p.xz=co*xz+si*yz;p.yz=co*yz-si*xz
  }
  return p
 }
 function aim(a,b,yaw=0,u=.5){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z
  const d=sqrt(dx*dx+dy*dy+dz*dz)||.00001
  const yx=dx/d,yy=dy/d,yz=dz/d
  const fx=sin(yaw),fz=cos(yaw)
  let xx=yy*fz,xy=yz*fx-yx*fz,xz=-yy*fx
  let r=sqrt(xx*xx+xy*xy+xz*xz)
  if(r<.001){xx=fz;xy=0;xz=-fx;r=1}
  xx/=r;xy/=r;xz/=r
  return {x:a.x+dx*u,y:a.y+dy*u,z:a.z+dz*u,xx,xy,xz,yx,yy,yz,zx:xy*yz-xz*yy,zy:xz*yx-xx*yz,zz:xx*yy-xy*yx,d}
 }
 // Keep the local X axis close to the hinge even when Z is parallel to a link.
 function link(a,b,yaw=0,u=.5){
  const g=aim(a,b,yaw,u),rx=cos(yaw),rz=-sin(yaw)
  const v=g.yx*rx+g.yz*rz
  const l=sqrt(max(1e-7,1-v*v))
  if(l<.12)return g
  g.xx=(rx-g.yx*v)/l;g.xy=-g.yy*v/l;g.xz=(rz-g.yz*v)/l
  g.zx=g.xy*g.yz-g.xz*g.yy;g.zy=g.xz*g.yx-g.xx*g.yz;g.zz=g.xx*g.yy-g.xy*g.yx
  return g
 }
 const here=(p,yaw)=>frame(p.x,p.y,p.z,yaw)
 return {frame,here,tilt,aim,link,sin,cos,atan2}
}
const native=orientations(Math),shared=orientations(sharedMath)
export const {frame,tilt,aim,link}=native
export const mountsFor=a=>a.arithmetic==='shared-1'?shared:native

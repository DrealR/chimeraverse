// Deji · two horizons from one bedside view. No object outside the 420 m
// flight boundary may cover a landing, cast a hit or supply free material.
import {paints,GRID_X,GRID_Z} from './reuse.mjs'
const {PI,cos,sin,abs,hypot,max,min,floor,atan2}=Math
const tau=2*PI
// Follow the lines in the flagstones to the actual centre and the slipway.
// Stone can change its paint here. The density, height, occupancy, mineable
// seams and the real material under a pilot's feet are all preserved.
export function compass(p){
 const {grid:g,index}=p,flame=index===1
 for(let z=0;z<GRID_Z;z++)for(let x=0;x<GRID_X;x++){
   const old=g.get(x,0,z)
   if(old!==paints.stone&&old!==paints.sand&&old!==paints.pier)continue
   const a=x+.5-GRID_X/2,b=z+.5-GRID_Z/2,r=hypot(a,b)
   const ray=index===3?7:index===4?9:index===2?5:flame?6:8,angle=atan2(b,a)
   const line=r*abs(sin(ray*.5*angle))<1.15
   const path=index>=3?b>0&&b<32&&abs(a)<1.4:index===2?b<0&&b>-20&&abs(a)<1:(flame?a<0:a>0)&&abs(b)<1&&abs(a)<23
   const border=r>10.3&&r<11.3||r>26.2&&r<26.9||r>32.2&&r<33.4
   const arc=r>15&&r<31&&abs(r-23-(flame?4:2.7)*cos(angle*ray))<.48
   const pane=path?paints.sand:arc||border?paints.slot:line&&r>5&&r<33?paints.pier:old
   if(pane!==old)g.set(x,0,z,pane)
 }
}
// The west sees the ribs of a tidal power station. The east sees the steps
// of a wind observatory. Both are built on the same low tide line.
export function silhouette(kind,phone=false){
 if(!Number.isInteger(kind)||kind<0||kind>4)throw RangeError('Choose a home')
 let roll=kind===4?419:kind===3?673:kind===2?24053:kind?5157:61057
 const rand=()=>((roll=Math.imul(1664525,roll)+1013904223>>>0)/4294967296)
 const dark=kind===3?[.154,.064,.039]:kind===4?[.022,.082,.087]:kind===2?[.086,.049,.099]:kind?[.28,.111,.063]:[.031,.089,.114]
 const mid=kind===3?[.695,.293,.107]:kind===4?[.074,.279,.232]:kind===2?[.45,.193,.118]:kind?[.66,.316,.13]:[.138,.283,.339]
 const light=kind===3?[1.1,.699,.348]:kind===4?[.351,.779,.467]:kind===2?[1.04,.705,.406]:kind?[.94,.64,.309]:[.63,.78,.783]
 const gold=kind===3?[1.19,.467,.095]:kind===4?[1.13,.645,.284]:kind===2?[1.01,.373,.135]:kind?[1.07,.423,.093]:[.941,.505,.19]
 const lit=kind===3?[.128,1,.94]:kind===4?[.69,1.2,.52]:kind===2?[.39,1,.94]:kind?[1,.632,.28]:[.225,.868,.987]
 const tone=(a,f)=>a.map(k=>f*k)
 const data=[],indexes=[]
 let offset=0
 const quad=(a,b,c,d,col,lit=0)=>{
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2]
   const vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2]
   const x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,s=1/(hypot(x,y,z)||1)
   for(const p of [a,b,c,d])data.push(...p,x*s,y*s,z*s,...col,lit)
   indexes.push(offset,offset+1,offset+2,offset,offset+2,offset+3);offset+=4
 }
 // A silhouette drawn in elevation is wrapped around the actual world.
 const wall=(theta,radius)=>{
   const c=cos(theta),s=sin(theta)
   const at=(x,y,z)=>[(radius+z)*s+x*c,y,(radius+z)*c-x*s]
   const face=(l,y,z,w,h,col,k=0)=>quad(at(l,y,z),at(l,y+h,z),at(l+w,y+h,z),at(l+w,y,z),col,k)
   const stack=(x,y,z,w,h,d,col,cap=col,lean=0)=>{
     const r=w*.5,t=d*.5,rr=(1-lean)*r,tt=(1-lean)*t
     const A=at(x-r,y,z-t),B=at(x+r,y,z-t),C=at(x+r,y,z+t),D=at(x-r,y,z+t)
     const E=at(x-rr,y+h,z-tt),F=at(x+rr,y+h,z-tt),G=at(x+rr,y+h,z+tt),H=at(x-rr,y+h,z+tt)
     quad(A,E,F,B,col);quad(B,F,G,C,tone(col,.87))
     quad(C,G,H,D,col);quad(D,H,E,A,tone(col,.78));quad(E,H,G,F,cap)
   }
   const ring=(x,y,z,r,w,key)=>{
     const n=phone?24:44
     for(let j=0;j<n;j++){
       const a=tau*j/n,b=tau*(j+1)/n
       const p=(u,s)=>at(x+cos(u)*s,y+sin(u)*s,z)
       quad(p(a,r),p(a,r+w),p(b,r+w),p(b,r),key,j%6===1?.67:.07)
       if(j%4===0)quad(p(a,r-1),p(a,r+2*w),p(a+.027,r+2*w),p(a+.027,r-1),lit,.48)
     }
   }
   return {at,face,stack,ring}
 }
 // Two continuous depth planes. The nearer skyline has strong individual
 // silhouettes. The valleys between them leave the approach to orbit open.
 for(let layer=0;layer<2;layer++){
   const count=phone?54:112
   const distance=layer?1280:1020
   const row=Array.from({length:count},(_,i)=>{
     const angle=tau*i/count,r=distance+(rand()-.5)*147
     const h=52+layer*50+84*(1+cos(5*angle+layer))*.5+39*sin(9*angle)+rand()*78
     return [[r*sin(angle),-45,r*cos(angle)],[(r+42)*sin(angle),h,(r+42)*cos(angle)],h]
   })
   for(let i=0;i<count;i++){
     const [p,q,h]=row[i],[r,s]=row[(i+1)%count]
     const c=tone(mid,.52+rand()*.24)
     quad(p,q,s,r,c)
     if(kind&&i%2===1&&h>110)wall(tau*i/count,distance-50).stack(0,-40,24,76+rnd(i)*40,h+40,89,tone(c,1.19),light,.3)
   }
 }
 function rnd(x){return .5+.5*sin(x*14.234)}
 const repeats=kind===4?10:kind===3?9:kind===2?10:kind?9:12
 for(let i=0;i<repeats;i++){
   const a=tau*(i+.33)/repeats,far=578+(i%3)*62
   const {at,stack,face,ring}=wall(a,far)
   const high=i%3===0,scale=high?1.18:.82+rand()*.26
    if(kind===3){
      // Saffron Wells. Split, wind-scoured bluffs support the remains of
      // a grand aqueduct. Water escapes at the broken keystone.
      for(const sign of [-1,1]){
        const x=sign*(99+rand()*30),bands=phone?4:8,summit=(high?191:119)*scale+rand()*40
        for(let j=0;j<bands;j++){
          const f=j/bands,cut=19*sin(9*f+i)+8*sin(5*f+i*.9)
          const t=-30+(summit+30)*f,dy=(summit+30)/bands
          const col=tone(mid,.69+.31*rnd(j)+f*.24)
          stack(x+cut*.5,t,28+4*sin(f*9),155-f*79+cut,dy+1,124-f*45,col,tone(light,.83),.11)
          if(!phone&&j%2===0)stack(x+cut*.5,t+dy-3,30,164-f*79+cut,3,128-f*45,tone(mid,1.34),light)
        }
        if(high){
          const tx=x+sign*9
          stack(tx,summit,28,28,34,30,tone(mid,.95),gold,.12)
          stack(tx,summit+33,28,15,46,15,light,gold,.71)
          face(tx-2,summit+12,11,4,18,lit,1.18)
        }
      }
      const spring=68*scale,r=64*scale,blocks=phone?15:29
      for(const sign of [-1,1]){
        stack(sign*(r+8),-18,-18,31,spring+19,28,dark,light,.21)
        stack(sign*(r+8),spring-6,-18,38,9,34,light,gold)
        face(sign*(r+8)-1.6,5,-33,3.2,spring-12,lit,.4)
      }
      for(let j=0;j<blocks;j++){
        const lo=PI*j/blocks,hi=PI*(j+.965)/blocks,tip=Math.abs(2*j+1-blocks)
        if(i%3===2&&tip<4)continue
        const arc=(u,d,z)=>at(cos(u)*d,spring+sin(u)*d,z)
        const a=r-(tip===0?6:0),b=r+(tip===0?29:17)
        quad(arc(lo,a,-36),arc(lo,b,-36),arc(hi,b,-36),arc(hi,a,-36),tip===0?gold:tone(light,.74+rand()*.22))
        quad(arc(lo,a,-36),arc(hi,a,-36),arc(hi,a,-5),arc(lo,a,-5),mid)
        quad(arc(lo,b,-36),arc(lo,b,-5),arc(hi,b,-5),arc(hi,b,-36),light)
        if(!phone)quad(arc(lo,a+4,-37),arc(lo,a+6,-37),arc(hi,a+6,-37),arc(hi,a+4,-37),lit,.6)
      }
      if(i%3!==2){
        const top=spring+r-5
        for(let k=-1;k<=1;k++)
          quad(at(k*12-6,-38,2),at(k*3-2,top,-9),at(k*3+1.5,top,-9),at(k*12+4,-38,2),tone(lit,1-.17*abs(k)),.4)
      }
      continue
    }
    if(kind===4){
      // Mothwake. Buttress roots arch away from the trunks like wings.
      // Long drops hanging by one thread are sleeping bells.
      const peak=(high?181:133)*scale+31*rand(),turn=i%2?1:-1
      const trunk=(t,r,z)=>at(turn*(t*t*34+sin(t*7+i)*12)+r,peak*t,z)
      const branches=phone?5:9
      for(let j=0;j<branches;j++){
        const l=j/branches,h=(j+1)/branches
        const a=38-31*l,b=38-31*h
        quad(trunk(l,-a,4),trunk(h,-b,4),trunk(h,b,-12),trunk(l,a,-12),tone(mid,.62+.19*rnd(j)))
        quad(trunk(l,a,-12),trunk(h,b,-12),trunk(h,b+12,31),trunk(l,a+12,31),dark)
        quad(trunk(l,a*.54,-14),trunk(h,b*.54,-14),trunk(h,b*.54+2,-14),trunk(l,a*.54+2,-14),gold,.34)
      }
      for(const d of [-1,1]){
        const steps=phone?5:10
        const root=(t,y,z)=>at(d*(14+124*t),peak*.55*(1-t*t)+y,z+17*sin(t*4))
        for(let j=0;j<steps;j++){
          const a=j/steps,b=(j+1)/steps
          quad(root(a,-18,-13),root(a,2,-13),root(b,2,-13),root(b,-18,-13),mid)
          quad(root(a,2,-13),root(a,3,8),root(b,3,8),root(b,2,-13),light)
        }
        const layers=phone?2:4
        for(let k=0;k<layers;k++){
          const x0=turn*(32-k*7),y0=peak*(1-k*.125),z=-6+k*4,w=82+rand()*89
          const y=y0+31+rand()*24,x=x0+d*w,pale=tone(light,.62+rand()*.37)
          const leaf=(t,h,z0)=>at(x0+d*w*t,y0+(y-y0)*t+sin(t*PI)*(28+h),z+z0*sin(t*PI))
          for(let j=0;j<steps;j++){
            const a=j/steps,b=(j+1)/steps
            quad(leaf(a,0,-27),leaf(a,13,2),leaf(b,13,2),leaf(b,0,-27),pale)
            quad(leaf(a,-13,6),leaf(a,0,-27),leaf(b,0,-27),leaf(b,-13,6),tone(mid,.91))
            if(!phone)quad(leaf(a,-2,-28),leaf(a,.3,-28),leaf(b,.3,-28),leaf(b,-2,-28),lit,.34)
          }
          const span=25+rand()*57,h=y-span
          face(x-.7,h,z,1.4,span,gold,.36)
          stack(x,h-12,z,15,12,15,gold,light,.67)
          face(x-2.2,h-18,z-2,4.4,6,lit,.95)
          if(!k&&high)ring(x,h-9,z,21,1.65,lit)
        }
      }
      continue
    }
    if(kind===2){
      // Glass desert. Each narrow cleft fractures into leaning basalt sheaves.
      // The long, broken dial is copper set into the ridge. Its lower teeth
      // line up with the five lines laid into the playable ground.
      for(let j=-3;j<=3;j++){
        const x=j*47+(rand()-.5)*21,z=18+rand()*58,h=44+rand()*54+(3-Math.abs(j))*14
        const n=phone?2:4
        for(let b=0;b<n;b++){
          const y=-28+b*(h+28)/n,w=70-6*b,shade=tone(mid,.63+rand()*.43)
          stack(x+6*sin(.8*b+i),y,z,w,(h+28)/n+1,w*1.42,shade,light,.15)
          if(!phone&&b!==0)stack(x-1,y+1,z,w*1.01,2,w*1.45,tone(gold,.53),mid,.14)
        }
      }
      if(i%2===0){
        const y=i%4===0?146:113
        for(const sign of [-1,1]){
          stack(68*sign,0,-8,37,y+29,57,dark,mid,.39)
          stack(68*sign,y+29,-8,21,13,33,gold,light,.72)
          face(68*sign-2,43,-35,4,y-39,lit,.85)
        }
        const n=phone?27:51
        for(let k=0;k<n;k++){
          const q=k/n
          if(q>.23&&q<.31||q>.61&&q<.67||q>.82&&q<.88)continue
          const lo=tau*q,hi=tau*(k+.966)/n
          const p=(a,r)=>at(cos(a)*r,y+sin(a)*r,-39)
          const band=(r,w,tint,e)=>quad(p(lo,r),p(hi,r),p(hi,r+w),p(lo,r+w),tint,e)
          band(58,8,k%4?gold:light,.19)
          band(52,1.65,lit,.91)
          if(k%3===0)band(66.4,2+rand()*11,mid,.09)
        }
        face(-2,y-44,-40,4,32,lit,.82)
        face(-6,y-9,-40,12,12,light,.78)
      }
      continue
    }
   if(kind){
     // Weather-carved strata. The tops step back unevenly. Porticoes and
     // the aperture of a sun dial give the mesas a human scale.
     for(let j=-2;j<=2;j++){
       const x=j*54+(rand()-.5)*13,z=32+rand()*37
       const h=(69+rand()*38-abs(j)*16)*scale
       let y=-23,w=87+rand()*25
       for(let k=0;k<(phone?3:6);k++){
         const step=(h+23)/(phone?3:6)
         stack(x+sin(k*1.2)*3,y,z,w,step+1,w*.86,tone(mid,.72+.24*rand()),light,.15)
         if(k%2===0)stack(x,y+step-3,z,w*.96,4,w*.81,tone(light,.71),light,.06)
         w*=.89;y+=step
       }
     }
     if(high){
       const h=111*scale
       stack(0,47,-15,134,h-47,62,dark,light,.24)
       for(const k of [-1,1]){
         stack(k*47,h-21,-18,20,90,29,mid,light,.41)
         stack(k*47,h+69,-18,9,22,12,gold,light,.85)
         face(k*47-1.25,h+3,-33.1,2.5,48,lit,1.2)
       }
       for(let u=-2;u<=2;u++)stack(u*16,70,-49,6,43,9,light,gold,.08)
       stack(0,h,-39,96,6,34,light,gold)
       ring(0,h+36,-45,30,6,gold);ring(0,h+36,-44,25,1.8,lit)
     }
   }else{
     // Breakwater, terraced piers and cantilevered turbine housings.
     stack(0,-22,40,339,33,110,dark,light,.06)
     const many=phone?4:7
     for(let j=0;j<many;j++){
       const x=(j-(many-1)/2)*170/many,z=22+rand()*41
       const w=19+rand()*19,h=28+rand()*73*scale,depth=28+rand()*19
       stack(x,8,z,w,h,depth,tone(mid,.58+.66*rand()),light)
       stack(x,8+h,z,w*.67,5,depth*.79,dark,gold)
       if(j%2===0)stack(x-4,13+h,z,1.6,15,1.6,gold)
       for(let y=17;y<h+2;y+=phone?15:8)face(x-w*.38,y,z-depth*.5-.3,w*(.31+rand()*.43),1.26,rand()<.65?lit:gold,.69)
     }
     if(high){
       const h=132*scale
       for(const k of [-1,1]){
         stack(k*38,0,-29,24,h,36,light,gold,.53)
         stack(k*38,h,-29,7,32,8,mid,light,.48)
         face(k*38-1.7,29,-48,3.4,h-40,lit,.61)
         const line=t=>at(k*(38+t*124),h-5-111*(2*t-t*t),-29)
         for(let j=0;j<13;j++){
           const p=line(j/13),q=line((j+1)/13)
           quad(p,q,[q[0],q[1]+2.3,q[2]],[p[0],p[1]+2.3,p[2]],light)
         }
       }
       stack(0,40,-26,105,5,42,mid,light)
       ring(0,85,-43,21,5,gold);ring(0,85,-43,19,1.1,lit)
       stack(0,12,-23,10,50,12,mid)
     }
   }
 }
 if(offset>=65536)throw RangeError('horizon exceeds the index buffer')
 return {vertices:Float32Array.from(data),indices:Uint16Array.from(indexes)}
}

// Flat planes keep the distant shape legible. Borrow the same sun vector,
// jitter and lens as the captain and let depth handle buildings behind rock.
const VS=`#version 300 es
precision highp float;
layout(location=0)in vec3 aAt;
layout(location=1)in vec3 aN;
layout(location=2)in vec4 aPaint;
uniform mat4 vp;
uniform vec3 shift;
uniform vec2 jitter;
uniform vec3 sun,zenith,haze,day;
out vec3 pigment;
void main(){
  vec3 e=aAt+shift;
  vec3 n=aN;
  float d=length(e);
  float k=dot(n,sun)*.5+.5;
  float low=smoothstep(-13.,140.,aAt.y);
  vec3 key=vec3(.14,.151,.152)+min(zenith,vec3(1.))*.38+min(day,vec3(2.2))*k*k*.51;
  vec3 c=aPaint.rgb*(key*(.70+.31*low)+aPaint.a);
  // Salt air near the water and diminishing contrast in the far ridges.
  float mist=.063+smoothstep(270.,1660.,d)*.51+.18*(1.-low);
  pigment=mix(c,min(haze,vec3(1.7)),mist);
  gl_Position=vp*vec4(e,1.);
  gl_Position.xy+=jitter*gl_Position.w;
}`
const FS=`#version 300 es
precision highp float;
in vec3 pigment;
out vec4 col;
void main(){col=vec4(pigment,1.);}`
const cache=new WeakMap(),zero=new Float32Array(2)
function landscape(gl){
 const program=gl.createProgram()
 for(const [type,code] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){
   const shader=gl.createShader(type)
   gl.shaderSource(shader,code);gl.compileShader(shader)
   if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){
     const error=gl.getShaderInfoLog(shader)
     gl.deleteShader(shader);gl.deleteProgram(program);throw Error(error)
   }
   gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   const error=gl.getProgramInfoLog(program);gl.deleteProgram(program);throw Error(error)
 }
 const uniforms=Object.fromEntries(['vp','shift','jitter','sun','zenith','haze','day'].map(k=>[k,gl.getUniformLocation(program,k)]))
 const card={program,uniforms,pieces:new Map()}
 cache.set(gl,card)
 gl.canvas?.addEventListener?.('webglcontextlost',()=>cache.delete(gl),{once:true})
 return card
}
function upload(gl,p,kind,phone){
 const {vertices,indices}=silhouette(kind,phone),vao=gl.createVertexArray()
 gl.bindVertexArray(vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW)
 for(let i=0;i<3;i++){
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,i===2?4:3,gl.FLOAT,false,40,12*i)
 }
 const piece={vao,size:indices.length}
 p.pieces.set(kind+(phone?8:0),piece)
 return piece
}
export function horizon(gl,planet,phone){
 if(!gl?.createVertexArray||!planet||planet.broken||planet.index>7)return null
 const kind=planet.index>4?(planet.spec?.ring?4:3):planet.index
 return ({off,VP,jit,sky})=>{
   if(!sky||gl.isContextLost())return
   const p=cache.get(gl)??landscape(gl),u=p.uniforms,culled=gl.isEnabled(gl.CULL_FACE)
   const piece=p.pieces.get(kind+(phone?8:0))??upload(gl,p,kind,phone)
   gl.useProgram(p.program);gl.bindVertexArray(piece.vao)
   gl.uniformMatrix4fv(u.vp,false,VP);gl.uniform3fv(u.shift,off)
   gl.uniform2fv(u.jitter,jit??zero)
   gl.uniform3fv(u.sun,sky.uSun);gl.uniform3fv(u.zenith,sky.uZen)
   gl.uniform3fv(u.haze,sky.uHorA);gl.uniform3fv(u.day,sky.uSunCol)
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL)
   gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND)
   gl.drawElements(gl.TRIANGLES,piece.size,gl.UNSIGNED_SHORT,0)
   gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
   if(culled)gl.enable(gl.CULL_FACE)
 }
}

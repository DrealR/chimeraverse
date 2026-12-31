import {shoreVS} from './shoreline.mjs'
// Chai · shop fronts. Every bracket belongs to a surviving wall face.
// All coordinates are metres in the local street grid. The same view and
// reflected view use one instanced buffer. These are trim, never new floors.
const SIDES=[[0,1],[1,0],[0,-1],[-1,0]]
export const STRIDE=16, LIMIT=2368
const brass=[.54,.299,.112], basalt=[.056,.081,.10], clay=[.37,.115,.062]
const cream=[.69,.57,.403], leaf=[.06,.215,.153], oxide=[.037,.193,.202]
const warm=[1,.52,.15], cold=[.26,.72,.88], mauve=[.211,.106,.215]
const colors={breakwater:[oxide,clay,basalt,cream],spark:[clay,basalt,oxide,brass],
 lantern:[mauve,leaf,clay,basalt],bell:[basalt,oxide,leaf,mauve]}
const family={breakwater:0,spark:3,lantern:5,bell:7}
export function openings(g,off,visit,vp=null,mirror=false){
 if(!g?.district||g.quarters!==1||g.cell!==8||-off[1]>167||off[1]>25)return 0
 const c=g.cell,hx=g.X/2,hz=g.Z/2,ex=-off[0],ez=-off[2]
 const ix=Math.floor(ex/c)+hx,iz=Math.floor(ez/c)+hz
 let seen=0
 for(let z=Math.max(1,iz-22);z<=Math.min(g.Z-2,iz+22);z++)
 for(let x=Math.max(1,ix-22);x<=Math.min(g.X-2,ix+22);x++){
   if(!g.get(x,1,z)||!g.get(x,0,z))continue
   const X=(x+.5-hx)*c,Z=(z+.5-hz)*c
   const fx=X-ex,fz=Z-ez,fy=off[1]+(mirror?-12.7:12)
   const rr=fx*fx+fz*fz+fy*fy
   if(rr>170*170)continue
   if(vp){
     // Conservative test of the whole bay, including protruding trim.
     const w=vp[3]*fx+vp[7]*fy+vp[11]*fz+vp[15]
     if(w < -11)continue
     const u=vp[0]*fx+vp[4]*fy+vp[8]*fz+vp[12],v=vp[1]*fx+vp[5]*fy+vp[9]*fz+vp[13]
     if(Math.abs(u)>w+11*(1+Math.hypot(vp[0],vp[4],vp[8]))||Math.abs(v)>w+11*(1+Math.hypot(vp[1],vp[5],vp[9])))continue
   }
   for(const [nx,nz] of SIDES){
     if(fx*nx+fz*nz> -2.6||g.get(x+nx,1,z+nz)||!g.get(x+nx,0,z+nz))continue
     const tx=Math.floor((x-hx+.5)/12+.5),tz=Math.floor((z-hz+.5)/12+.5)
     const kind=((tx+tz*3+(family[g.town]??0))%8+8)%8
     const number=((x*nz-z*nx+91+kind)%7+7)%7
     visit(X+4*nx,Z+4*nz,nx,nz,kind,number,rr,x,z)
     seen++
   }
 }
 return seen
}
export function fit(g,off,out,vp=null,mirror=false){
 let k=0
 const palette=colors[g.town]??colors.breakwater
 openings(g,off,(X,Z,nx,nz,t,n,d2)=>{
   // Keep a complete porch even at the cap. Along x up = face normal.
   if(k+STRIDE*38>out.length)return
   const box=(a,h,p,w,y,d,color,em=0,slope=0,lean=0)=>{
     const x=X+a*nz+p*nx,z=Z-a*nx+p*nz
     out[k++]=x;out[k++]=8+h;out[k++]=z
     out[k++]=nz*w;out[k++]=lean*w;out[k++]=-nx*w
     out[k++]=0;out[k++]=y;out[k++]=0
     out[k++]=nx*d;out[k++]=slope*d;out[k++]=nz*d
     out[k++]=color[0];out[k++]=color[1];out[k++]=color[2];out[k++]=em
   }
   const cloth=palette[(t+n)%4],stone=t%3===1?brass:t%3===2?basalt:cream
   const light=(n+t)%4===1?cold:warm
   const close=d2<90*90
   // A cut cornice, two edge piers and one lit sill tie each shop to its neighbours.
   box(0,7.7,.13,7.98,.24,.28,stone)
   box(0,4.44,.195,7.97,.135,.41,brass)
   for(const i of [-1,1])box(3.735*i,3.96,.075,.38,7.68,.17,stone)
   // Porch types are set per street corner. The stripes belong to the shop.
   if(t===0||t===3||t===5){
     const count=close?9:1
     for(let j=0;j<count;j++){
       const a=((j+.5)/count-.5)*6.94,b=6.94/count
       box(a,3.51,.58,b,.115,1.205,j%2===0?cloth:cream,0,-.336)
       if(close)box(a,3.225,1.144,b,.174,.072,j%2===0?cloth:cream)
     }
   }else if(t===2||t===7){
     // A spreading roof and a beam rising on the two flanks.
     for(const i of [-1,1]){
       box(1.735*i,3.55,.54,3.48,.18,1.107,cloth,0,-.15,-.157*i)
       box(1.735*i,3.465,1.063,3.48,.095,.09,brass,0,0,-.157*i)
     }
   }else{
     // Balcony rails stand forward of the upstairs windows.
     box(0,4.665,.47,6.4,.19,1.,cloth)
     box(0,5.45,.935,6.4,.084,.079,brass)
     const rails=close?8:3
     for(let j=0;j<=rails;j++)box((j/rails-.5)*6.27,5.05,.94,.072,.766,.07,stone)
   }
   // A pendant, its short brass neck, and a coloured blade sign.
   const a=n%2===0?2.62:-2.62
   box(a,3.055,.685,.29,.43,.29,light,1)
   if(!close)return
   box(a,3.485,.69,.077,.473,.077,brass)
   box(a,3.685,.343,.119,.112,.742,brass)
   box(a,3.3,.685,.427,.097,.405,basalt)
   box(a,2.82,.685,.334,.066,.348,brass)
   box(-a,5.93,.681,.115,.119,1.39,basalt)
   box(-a,5.38,.81,.117,.99,.854,cloth)
   box(-a,5.44,.81,.135,.116,.58,light,.49)
   box(-a,5.212,.81,.135,.076,.32,light,.49)
   box(0,.353,.088,6.97,.156,.198,basalt)
 },vp,mirror)
 return k/STRIDE
}

const banks=new WeakMap()
const vertex=`#version 300 es
precision highp float;
layout(location=0)in vec3 center;
layout(location=1)in vec3 across;
layout(location=2)in vec3 up;
layout(location=3)in vec3 outward;
layout(location=4)in vec4 finish;
${shoreVS}
uniform mat4 uVP;
uniform vec3 off,sun,zen,sunCol;
uniform float flip;
out vec3 rgb;
void main(){
 int f=gl_VertexID/6,i=gl_VertexID%6;
 float side=f%2==0?1.:-1.;
 int a=f/2,b=(a+1)%3,c=(a+2)%3;
 mat3 axes=mat3(across,up,outward);
 // Corners 00,10,11,00,11,01 in a right handed basis.
 float x=(i==1||i==2||i==4)?.5:-.5,y=(i==2||i==4||i==5)?.5:-.5;
 vec3 pos=center+axes[a]*(.5*side)+axes[b]*(side*x)+axes[c]*y;
 vec3 normal=normalize(cross(axes[b],axes[c]))*side;
 vec3 p=pos+off;
 if(flip>.5)p.y=2.*(off.y-.35)-p.y;
 p.y-=coastDrop(pos.xz);gl_Position=uVP*vec4(p,1.);
 float lambert=max(0.,dot(normal,sun));
 vec3 ambient=vec3(.21+.09*normal.y)+.25*clamp(zen,vec3(0.),vec3(1.));
 rgb=finish.rgb*(ambient+sunCol*(.09+.47*lambert)+vec3(1.43*finish.a));
 float mist=smoothstep(58.,202.,length(p))*.29;
 rgb=mix(rgb,.46*zen,mist);
}`
const fragment=`#version 300 es
precision highp float;
in vec3 rgb;
out vec4 oC;
void main(){oC=vec4(rgb,1.);}`
function openBank(gl){
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const s=gl.createShader(type)
   gl.shaderSource(s,src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('porch '+gl.getShaderInfoLog(s))
   gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('porch '+gl.getProgramInfoLog(program))
 const u={}
 for(const key of ['uHarbor','off','sun','zen','sunCol','uVP','flip'])u[key]=gl.getUniformLocation(program,key)
 const vao=gl.createVertexArray(),buf=gl.createBuffer()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 const data=new Float32Array(STRIDE*LIMIT)
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
 for(let j=0;j<5;j++){
   gl.enableVertexAttribArray(j)
   gl.vertexAttribPointer(j,j===4?4:3,gl.FLOAT,false,STRIDE*4,j*12)
   gl.vertexAttribDivisor(j,1)
 }
 gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
 const bank={program,u,vao,buf,data}
 banks.set(gl,bank)
 return bank
}
export function paintStreets(gl,g,vp,off,sky,mirror){
 if(!g?.district||g.quarters!==1||-off[1]>167||off[1]>25||Math.max(Math.abs(off[0]),Math.abs(off[2]))>750)return 0
 const old=banks.get(gl)
 const {program,u,vao,buf,data}=old&&gl.isProgram(old.program)?old:openBank(gl)
 const count=fit(g,off,data,vp,mirror)
 if(!count)return 0
 gl.useProgram(program)
 gl.uniform1f(u.uHarbor,sky.uHarbor??0);gl.uniformMatrix4fv(u.uVP,false,vp)
 gl.uniform3fv(u.off,off);gl.uniform1f(u.flip,mirror?1:0)
 gl.uniform3fv(u.sun,sky.uSun);gl.uniform3fv(u.zen,sky.uZen);gl.uniform3fv(u.sunCol,sky.uSunCol)
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
 gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*STRIDE)
 gl.drawArraysInstanced(gl.TRIANGLES,0,36,count)
 gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
 return count
}

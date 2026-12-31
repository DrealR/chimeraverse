// Shared by both eyes, the city in the river and the recording cameras.
import {aPort,survey,soundings,SIZE,shoreVS,harborSky,amendSky,finishSky,PORT} from './shoreline.mjs'
import {WIDTH,buildBank,fitBank} from './river-bank.mjs'

const vertex=`#version 300 es
precision highp float;
precision highp int;
layout(location=0)in vec3 centre;
layout(location=1)in vec3 extent;
layout(location=2)in vec4 turn;
layout(location=3)in vec4 finish;
uniform mat4 uVP;
uniform vec3 off,sun,sunCol,zen;
uniform float flip;
${shoreVS}
out vec3 colour,point,eyeRay;
flat out int stuff;
// A stone or a crown is a pair of offset, irregular four-sided rings.
// Twelve triangles close the volume. Its bottom cannot end in a spike.
vec3 ringPoint(int i,float angle,float key,bool leaf){
 float signY=i>=4?1.:-1.,a=angle+float(i%4)*1.57079633+signY*(leaf?.39269908:.233);
 float n=fract(sin(key+float(i%4)*.84)*687.84);
 float h=signY*((leaf?.322:.303)+(.16*n-.07));
 float w=(leaf?.494:.505)*(.80+.19*n)*(signY>0.&&!leaf?.74:1.);
 return vec3(w*cos(a)+.06*signY,h,w*sin(a));
}
void main(){
 int id=gl_VertexID;
 int mat=int(finish.a+.5);
 vec3 t=vec3(turn.y,0.,-turn.x),n=vec3(turn.x,0.,turn.y),y=vec3(0.,1.,0.);
 mat3 basis=mat3(turn.z*t+turn.w*y,turn.z*y-turn.w*t,n);
 vec3 normal,local;
 if(mat==2||mat==3){
   int k=id/3,j=id%3;
   const int ids[36]=int[36](4,5,0, 0,5,1, 5,6,1, 1,6,2, 6,7,2, 2,7,3, 7,4,3, 3,4,0,
     4,6,5, 4,7,6, 0,1,2, 0,2,3);
   float key=dot(centre,vec3(.45,.56,.39)),angle=.86*sin(key);
   vec3 a=ringPoint(ids[3*k],angle,key,mat==3);
   vec3 b=ringPoint(ids[3*k+1],angle,key,mat==3);
   vec3 c=ringPoint(ids[3*k+2],angle,key,mat==3);
   local=j==0?a:j==1?b:c;
   vec3 facet=normalize(basis*(cross(b-a,c-a)/extent));
   normal=mat==3?normalize(facet*.21+normalize(basis*local)):facet;
 }else{
   int face=id/6,i=id%6,ax=face/2;
   float s=face%2==0?1.:-1.;
   float h=i==1||i==2||i==4?.5:-.5,l=i==2||i==4||i==5?.5:-.5;
   local=vec3(0.);
   local[ax]=s*.5;local[(ax+1)%3]=s*h;local[(ax+2)%3]=l;
   normal=basis[ax]*s;
 }
 vec3 pos=centre+basis*(local*extent);
 vec3 p=pos+off;
 if(flip>.5)p.y=2.*(off.y-.35)-p.y;
 p.y-=coastDrop(pos.xz);
 gl_Position=uVP*vec4(p,1.);
 float direct=max(0.,dot(normal,sun));
 vec3 day=.26*clamp(zen,vec3(0.),vec3(1.))+.14+.096*normal.y;
 vec3 diff=day+sunCol*(.046+.365*direct);
 vec3 c=finish.rgb*diff;
 if(mat==4)c+=finish.rgb*.93;
 // Painted ladder uprights catch the open sky even on the shaded face.
 if(mat==6)c+=finish.rgb*(.27+.18*max(0.,normal.y));
 if(mat==3)c+=finish.rgb*(.17+.27*max(normal.y,0.)+.13*max(dot(-normal,sun),0.));
 vec3 dusk=min(.43*zen,vec3(.255,.32,.39));
 colour=mix(c,dusk,smoothstep(95.,1660.,length(p))*.47);
 point=pos;eyeRay=pos+off;stuff=mat;
}`
const fragment=`#version 300 es
precision highp float;
precision highp int;
in vec3 colour,point,eyeRay;
flat in int stuff;
uniform float flip,protect;
uniform vec4 pilots[2];
uniform highp sampler2D contour;
layout(location=0)out vec4 shade;
void main(){
 if(flip>.5&&point.y<-.30)discard;
 if(protect>.5){
   vec3 q=normalize(eyeRay);
   for(int i=0;i<2;i++){
     vec3 a=pilots[i].xyz;float r=pilots[i].w,d=dot(q,a);
     if(r>0.&&d>0.&&length(eyeRay)<length(a)&&length(a-q*d)<min(9.,r+1.5)
        &&texelFetch(contour,ivec2(gl_FragCoord.xy),0).a<.5)discard;
   }
 }
 vec3 c=colour;
 float v=point.x+point.z;
 float fw=max(fwidth(v),fwidth(point.y));
 float grain=sin(28.*v+2.3*sin(point.y*1.8))+sin(v*57.+point.y*5.7);
 if(stuff==1)c*=1.+.09*grain*(1.-smoothstep(.02,.125,fw));
 if(stuff==5){
   float seam=abs(fract(v*.59)*2.-1.);
   float board=1.-smoothstep(.015,.045+fw,abs(fract(point.y*4.)-.5));
   c*=1.-(.38*board+.24*smoothstep(.9,.99,seam))*(1.-smoothstep(.09,.46,fw));
 }
 if(stuff==3){
   vec3 a=floor(point*vec3(8.,14.,8.));
   float fleck=fract(52.982*fract(dot(a,vec3(.067,.005837,.0197))));
   c*=1.+(fleck-.48)*.42*(1.-smoothstep(.068,.26,fw));
 }
 float water=1.-smoothstep(.15,1.56,point.y+.22*sin(v*1.04)+.079*sin(v*2.88));
 c=mix(c,c*vec3(.36,.62,.53)+vec3(.005,.017,.011),water);
 shade=vec4(c,1.);
}`
const layouts=new WeakMap(),devices=new WeakMap()
// Only the state a river frontage can see. New paint on an intact column,
// damage on an upper floor or a duplicate notice cannot move its footing.
function markOf(g,k,n){
 if(!g.pier[k])return g.cells[k]?2:1
 if(!g.cells[k])return 3
 return 4+Number(g.cells[k]===13)+2*!!g.cells[n+k]+4*!!g.docks[k]
}
export function changedShore(g,dirty){
 const old=layouts.get(g)
 if(!old)return
 const n=g.X*g.Z
 for(const i of dirty){
   amendSky(old.sky,g,i)
   if(i<0||i>=2*n)continue
   const k=i%n
   if(!old.watch[k])continue
   const next=markOf(g,k,n)
   if(next!==old.watch[k]){old.watch[k]=next;old.dirty=true}
 }
}
function watchList(g){
 const n=g.X*g.Z,watch=new Uint8Array(n)
 // Missing supports also need to be watched, even when the very first
 // picture was already damaged. Never look across a row boundary.
 for(let k=0;k<n;k++)if(g.pier[k]){
   for(const j of [k-1,k+1,k-g.X,k+g.X]){
     if(j<0||j>=n||Math.abs(j%g.X-k%g.X)>1||g.pier[j])continue
     watch[k]=markOf(g,k,n);watch[j]=markOf(g,j,n)
   }
 }
 return watch
}
function layout(g){
 let old=layouts.get(g)
 if(old&&(old.town!==g.town||old.pier!==g.pier||old.cells!==g.cells||old.docks!==g.docks))old=null
 if(old)finishSky(old.sky)
 if(old&&!old.dirty)return old
 const bays=survey(g),watch=old?.watch??watchList(g)
 const result={...buildBank(g.town,bays,old),bays,depth:soundings(bays,old),watch,town:g.town,sky:old?.sky??harborSky(g),
               pier:g.pier,cells:g.cells,docks:g.docks,dirty:false}
 layouts.set(g,result)
 return result
}
function start(gl){
 const program=gl.createProgram()
 for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const s=gl.createShader(type)
   gl.shaderSource(s,src);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('waterfront '+gl.getShaderInfoLog(s))
   gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('waterfront '+gl.getProgramInfoLog(program))
 const u={}
 for(const key of ['uVP','uHarbor','off','sun','sunCol','zen','flip','protect','pilots[0]','contour'])u[key]=gl.getUniformLocation(program,key)
 function make(){
   const vao=gl.createVertexArray(),buf=gl.createBuffer()
   gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf)
   for(let j=0;j<4;j++){
     gl.enableVertexAttribArray(j)
     gl.vertexAttribPointer(j,j<2?3:4,gl.FLOAT,false,WIDTH*4,[0,12,24,40][j])
     gl.vertexAttribDivisor(j,1)
   }
   gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
   return {vao,buf}
 }
 const device={program,u,main:make(),detail:make(),map:gl.createTexture(),ridge:gl.createTexture(),near:new Float32Array(WIDTH*4608)}
 devices.set(gl,device)
 return device
}
export function bankOf(gl,g){
 if(!aPort(g))return null
 const prior=devices.get(gl),b=prior&&gl.isProgram(prior.program)?prior:start(gl),mass=layout(g)
 if(b.roofs!==mass.sky||b.version!==mass.sky.version){
   gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,b.ridge)
   if(b.roofs)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,PORT,PORT,gl.RG,gl.UNSIGNED_BYTE,mass.sky.bytes)
   else{
     gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,PORT,PORT,0,gl.RG,gl.UNSIGNED_BYTE,mass.sky.bytes)
     for(const [what,val] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,what,val)
   }
   b.roofs=mass.sky;b.version=mass.sky.version
 }
 if(b.mass!==mass){
   if(b.mass?.depth!==mass.depth){
     gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,b.map)
     if(b.mass)gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,SIZE,SIZE,gl.RED,gl.UNSIGNED_BYTE,mass.depth)
     else{
       gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,SIZE,SIZE,0,gl.RED,gl.UNSIGNED_BYTE,mass.depth)
       for(const [what,val] of [[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR]])gl.texParameteri(gl.TEXTURE_2D,what,val)
     }
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,b.main.buf);gl.bufferData(gl.ARRAY_BUFFER,mass.large,gl.STATIC_DRAW)
   if(!b.mass){
     gl.bindBuffer(gl.ARRAY_BUFFER,b.detail.buf);gl.bufferData(gl.ARRAY_BUFFER,b.near.byteLength,gl.DYNAMIC_DRAW)
   }
   gl.bindBuffer(gl.ARRAY_BUFFER,null)
   b.mass=mass
 }
 return b
}
export function drawBank(gl,b,vp,off,sky,mirror,curve,C){
 if(!b||!b.mass.large.length||Math.hypot(...off)>3100)return 0
 const {u,mass}=b
 gl.useProgram(b.program)
 gl.uniformMatrix4fv(u.uVP,false,vp);gl.uniform3fv(u.off,off)
 gl.uniform1f(u.uHarbor,sky.uHarbor);gl.uniform1f(u.flip,mirror?1:0)
 gl.uniform3fv(u.sun,sky.uSun);gl.uniform3fv(u.sunCol,sky.uSunCol);gl.uniform3fv(u.zen,sky.uZen)
 gl.uniform1f(u.protect,!mirror&&C.uProfile===1?1:0)
 gl.uniform4fv(u['pilots[0]'],C.uSee)
 gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,C.uContour);gl.uniform1i(u.contour,0)
 gl.bindVertexArray(b.main.vao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,mass.large.length/WIDTH)
 const close=Math.abs(off[1])<258&&Math.max(Math.abs(off[0]),Math.abs(off[2]))<830?fitBank(mass,off,vp,mirror,curve,b.near):0
 if(close){
   gl.bindVertexArray(b.detail.vao);gl.bindBuffer(gl.ARRAY_BUFFER,b.detail.buf)
   gl.bufferSubData(gl.ARRAY_BUFFER,0,b.near,0,close*WIDTH)
   gl.drawArraysInstanced(gl.TRIANGLES,0,36,close)
 }
 gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
 return mass.large.length/WIDTH+close
}

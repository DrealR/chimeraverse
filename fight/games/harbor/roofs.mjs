import {shoreVS} from './shoreline.mjs'
import {districtRoof,visible,CAP,STEP} from './rooftops.mjs'
import {forge,WIDTH} from './roof-shapes.mjs'

// One pattern in memory per graphics context, one small record per lot.
// The tiny pose buffer changes with the camera and the surviving supports.
const banks=new WeakMap()
// Keep the same uVP operand as faceVS. The world gate projects every
// vertex from eye space onto the curved world after reflection.
export const vertex=`#version 300 es
precision highp float;
layout(location=0) in vec3 local;
layout(location=1) in vec3 face;
layout(location=2) in vec4 finish;
layout(location=3) in vec4 anchor;
layout(location=4) in vec4 pose;
${shoreVS}
uniform mat4 uVP;
uniform vec3 off;
uniform float flip;
out vec3 surf;
out vec3 rel;
out vec4 patina;
void main(){
 mat2 turn=mat2(pose.x,pose.y,-pose.y,pose.x);
 vec3 shape=local;
 shape.xz=turn*shape.xz;
 shape.y*=pose.z;
 vec3 pos=anchor.xyz+anchor.w*shape;
 if(flip>.5)pos.y=-.7-pos.y;
 vec3 p=pos+off;
 rel=p;
 p.y-=coastDrop(pos.xz);gl_Position=uVP*vec4(p,1.);
 vec3 n=face;
 n.xz=turn*n.xz;
 n.y/=pose.z;
 surf=normalize(n);
 patina=vec4(finish.rgb*(.85+.15*fract(pose.w*.37)),finish.a);
}`
const fragment=`#version 300 es
precision highp float;
in vec3 surf;
in vec3 rel;
in vec4 patina;
uniform vec3 sun,zen,sunCol;
out vec4 oC;
void main(){
 vec3 n=gl_FrontFacing?surf:-surf;
 float lambert=max(0.,dot(n,sun));
 float rim=pow(1.-clamp(abs(dot(n,normalize(rel))),0.,1.),3.);
 vec3 air=clamp(zen,vec3(.035),vec3(1.));
 vec3 ambient=vec3(.265+.122*n.y)+.27*air;
 vec3 pigment=patina.rgb*(ambient+sunCol*(.12+.55*lambert)+vec3(1.17*patina.a));
 vec3 lit=pigment+rim*(.032+.055*air);
 float haze=.36*smoothstep(140.,1450.,length(rel));
 oC=vec4(mix(lit,.63*air,haze),1.);
}`

function create(gl){
 const program=gl.createProgram()
 for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const s=gl.createShader(type)
   gl.shaderSource(s,source);gl.compileShader(s)
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error('Roof '+gl.getShaderInfoLog(s))
   gl.attachShader(program,s);gl.deleteShader(s)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Roof '+gl.getProgramInfoLog(program))
 const u={}
 for(const key of ['uHarbor','uVP','off','flip','sun','sunCol','zen'])u[key]=gl.getUniformLocation(program,key)
 const vao=gl.createVertexArray(),shape=gl.createBuffer(),poses=gl.createBuffer(),data=new Float32Array(CAP*STEP)
 gl.bindVertexArray(vao)
 const at=(i,n,size,offset,step)=>{
   gl.enableVertexAttribArray(i)
   gl.vertexAttribPointer(i,n,gl.FLOAT,false,size*4,offset*4)
   gl.vertexAttribDivisor(i,step)
 }
 gl.bindBuffer(gl.ARRAY_BUFFER,shape)
 at(0,3,WIDTH,0,0);at(1,3,WIDTH,3,0);at(2,4,WIDTH,6,0)
 gl.bindBuffer(gl.ARRAY_BUFFER,poses)
 gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW)
 at(3,4,STEP,0,1);at(4,4,STEP,4,1)
 gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
 const b={program,u,vao,shape,poses,data,town:null,total:0}
 banks.set(gl,b)
 return b
}

export function drawRoofs(gl,g,vp,off,sky,mirror,riverView=gl.worldBend){
 if(!districtRoof(g)||Math.hypot(...off)>4500)return 0
 const old=banks.get(gl)
 const b=old&&gl.isProgram(old.program)?old:create(gl)
 const count=visible(g,off,vp,mirror,b.data,riverView)
 if(!count)return 0
 if(b.town!==g.town){
   const mesh=forge(g.town)
   gl.bindBuffer(gl.ARRAY_BUFFER,b.shape)
   gl.bufferData(gl.ARRAY_BUFFER,mesh,gl.STATIC_DRAW)
   b.total=mesh.length/WIDTH
   b.town=g.town
 }
 const {u}=b
 gl.useProgram(b.program)
 gl.uniform1f(u.uHarbor,sky.uHarbor??0);gl.uniformMatrix4fv(u.uVP,false,vp)
 gl.uniform3fv(u.off,off);gl.uniform1f(u.flip,mirror?1:0)
 gl.uniform3fv(u.sun,sky.uSun);gl.uniform3fv(u.sunCol,sky.uSunCol);gl.uniform3fv(u.zen,sky.uZen)
 gl.bindVertexArray(b.vao);gl.bindBuffer(gl.ARRAY_BUFFER,b.poses)
 gl.bufferSubData(gl.ARRAY_BUFFER,0,b.data,0,count*STEP)
 const cull=gl.isEnabled(gl.CULL_FACE)
 if(cull)gl.disable(gl.CULL_FACE)
 try{gl.drawArraysInstanced(gl.TRIANGLES,0,b.total,count)}
 finally{
   if(cull)gl.enable(gl.CULL_FACE)
   gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
 }
 return count
}

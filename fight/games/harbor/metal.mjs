// The same mesh, joint, perspective, depth and sunlight in all four views.
// The shader only transforms plates. It cannot move the fighter or the camera.
import {visibleMetal} from '../wreck/look.mjs'
import {paintArmor} from './rush-plates.mjs'
import {cast} from './casting.mjs'
const head='#version 300 es\nprecision highp float;\nprecision highp int;\n'
const vertex=head+`
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 pigment;
layout(location=3) in vec3 finish;
layout(location=4) in float part;
uniform highp sampler2D poses;
uniform bool plates;
uniform highp sampler2D wreck; // where each part of a fallen machine went
uniform bool torn;
uniform mat4 vp;
uniform vec2 jitter;
uniform vec3 at, angles, sampleAt;
uniform float scale, flip, sea;
out vec3 P,N,body,metal;
vec3 rotateBy(vec4 q, vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec3 swivel(vec3 v){
 vec3 s=sin(angles),c=cos(angles);
 v.xy=mat2(c.z,s.z,-s.z,c.z)*v.xy;
 v.yz=mat2(c.x,s.x,-s.x,c.x)*v.yz;
 v.xz=mat2(c.y,-s.y,s.y,c.y)*v.xz;
 return v;
}
void main(){
 vec3 local;
 if(plates){
   ivec2 a=ivec2(int(part)*3,int(sampleAt.x)), b=ivec2(a.x,int(sampleAt.y));
   vec4 p=vec4(pos/256.,1.); vec3 w; mat3 r;
   for(int j=0;j<3;j++){
     vec4 row=mix(texelFetch(poses,a+ivec2(j,0),0),texelFetch(poses,b+ivec2(j,0),0),sampleAt.z);
     w[j]=dot(row,p);r[j]=row.xyz;
   }
   local=swivel(w)*scale;
   vec3 n=norm*r; N=swivel(dot(n,n)>.0001?normalize(n):norm);
 }else{
 ivec2 a=ivec2(int(part)*2,int(sampleAt.x)),b=ivec2(a.x,int(sampleAt.y));
 vec4 offset=mix(texelFetch(poses,a,0),texelFetch(poses,b,0),sampleAt.z);
 vec4 qa=texelFetch(poses,a+ivec2(1,0),0), qb=texelFetch(poses,b+ivec2(1,0),0);
 vec4 q=normalize(mix(qa,dot(qa,qb)<0.?-qb:qb,sampleAt.z));
 local=swivel(offset.xyz+rotateBy(q,pos*offset.w/4096.))*scale;
 N=swivel(rotateBy(q,norm));
 }
 if(torn){int k=int(part)*2;vec4 q=texelFetch(wreck,ivec2(k,0),0);local=rotateBy(q,local)+texelFetch(wreck,ivec2(k+1,0),0).xyz;N=rotateBy(q,N);}
 P=at+local;
 body=pigment*pigment;metal=finish;
 if(flip>.5)P.y=sea*2.-P.y;
 gl_Position=vp*vec4(P,1.);gl_Position.xy+=gl_Position.w*jitter;
}`
const fragment=head+`
in vec3 P,N,body,metal;
uniform vec3 sun,sunCol,zen,hor,gnd,tint;
uniform float flip,day,heat;
uniform float sea;
out vec4 col;
void main(){
 vec3 v=normalize(-P),n=normalize(N);
 if(flip>.5)v.y=-v.y;
 float lit=max(dot(n,sun),0.),rim=pow(1.-clamp(dot(n,v),0.,1.),3.);
 float dye=smoothstep(.055,.23,max(body.b,body.r)-min(body.g,min(body.r,body.b)));
 vec3 lacquer=mix(body,tint*(.3+.66*max(body.r,body.b)),.56*dye);
 float rough=max(.035,metal.r),steel=metal.g;
 vec3 h=normalize(sun+v);
 vec3 spec=mix(vec3(.08),lacquer,steel)*pow(max(0.,dot(h,n)),mix(108.,5.,rough))*(2.1-.9*rough);
 vec3 sky=mix(gnd*.45+vec3(.07),zen*.45+hor*.28+.24,n.y*.5+.5);
 vec3 light=sky+lit*sunCol*.66+vec3(.16+.09*day);
 vec3 c=light*lacquer*(1.-.28*steel)+spec*(.45+sunCol*lit);
 c+=mix(hor,tint,.5)*rim*(.48+.36*steel)+5.*metal.z*mix(body,tint,.36);
 float sf_=smoothstep(-.25,.75,n.y)*.78+.22*smoothstep(-.2,.8,dot(n,sun));c+=max(zen*.85+hor*.35,vec3(.16,.22,.30))*pow(1.-clamp(dot(n,v),0.,1.),2.4)*sf_*.42;
 c+=tint*heat*(rim*.44+metal.z*.48);
 float wet=(1.-step(.5,flip))*smoothstep(1.,11.,sea-P.y)*(1.-smoothstep(19.,47.,length(P)));
 float lamp=.32+.68*smoothstep(-.34,.74,dot(n,normalize(v+vec3(-.6,.77,.5))));
 c+=wet*(min(c,vec3(1.55))*vec3(2.1,1.8,1.26)+lamp*(lacquer*1.65+vec3(.12,.24,.29))+rim*vec3(.32,1.46,1.75));
 c+=wet*metal.z*vec3(.44,.91,1.);
 float fog=smoothstep(55.,245.,length(P));
 col=vec4(mix(c,hor,.62*fog),flip>.5?1.:.86*fog);
}`
function shader(g,kind,source){
 const s=g.createShader(kind)
 g.shaderSource(s,source);g.compileShader(s)
 if(!g.getShaderParameter(s,g.COMPILE_STATUS)){const why=g.getShaderInfoLog(s);g.deleteShader(s);throw Error('Harbor shader '+why)}
 return s
}
function forge(g,all){
 const p=g.createProgram(),u={},hulls={}
 for(const [k,s] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
   const a=shader(g,k,s);g.attachShader(p,a);g.deleteShader(a)
 }
 g.linkProgram(p)
 if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error('Harbor light '+g.getProgramInfoLog(p))
 for(const name of 'vp jitter at angles sampleAt scale flip sea sun sunCol zen hor gnd tint day heat poses plates wreck torn'.split(' '))u[name]=g.getUniformLocation(p,name)
 const old=g.getParameter(g.VERTEX_ARRAY_BINDING),active=g.getParameter(g.ACTIVE_TEXTURE),buffer=g.getParameter(g.ARRAY_BUFFER_BINDING)
 g.activeTexture(g.TEXTURE0+5)
 const previous=g.getParameter(g.TEXTURE_BINDING_2D)
 try{
  for(const {key,verts,indices,rows,joints,matrix=false} of Object.values(all)){
    const vao=g.createVertexArray(),texture=g.createTexture()
    g.bindVertexArray(vao)
    for(const [type,data] of [[g.ARRAY_BUFFER,verts],[g.ELEMENT_ARRAY_BUFFER,indices]]){
      const b=g.createBuffer();g.bindBuffer(type,b);g.bufferData(type,data,g.STATIC_DRAW)
    }
    for(const [i,dim,type,normalized,off] of [[0,3,g.SHORT,false,0],[1,3,g.BYTE,true,6],[2,3,g.UNSIGNED_BYTE,true,9],[3,3,g.UNSIGNED_BYTE,true,12],[4,1,g.UNSIGNED_BYTE,false,15]]){
      g.enableVertexAttribArray(i);g.vertexAttribPointer(i,dim,type,normalized,18,off)
    }
    g.bindTexture(g.TEXTURE_2D,texture)
    for(const a of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,a,g.NEAREST)
    const oldFlip=g.getParameter(g.UNPACK_FLIP_Y_WEBGL)
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
    g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,joints*(matrix?3:2),rows.length/joints/(matrix?12:8),0,g.RGBA,g.FLOAT,rows)
    g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,oldFlip)
    hulls[key]={vao,texture,count:indices.length,matrix,poses:rows.length/joints/(matrix?12:8),source:{verts,rows,joints,matrix}}
  }
 }finally{
   g.bindTexture(g.TEXTURE_2D,previous);g.activeTexture(active);g.bindVertexArray(old);g.bindBuffer(g.ARRAY_BUFFER,buffer)
 }
 return {p,u,hulls}
}
const cache=new WeakMap()
export function metal(gl){
 if(!gl?.createVertexArray||!globalThis.DecompressionStream)return null
 let slot=cache.get(gl)
 if(!slot){
   slot={stage:null,draws:0}
   cache.set(gl,slot)
   cast().then(all=>{if(!gl.isContextLost())slot.stage=forge(gl,all)}).catch(e=>console.warn('Using distant Harbor silhouettes.',e.message))
   gl.canvas?.addEventListener?.('webglcontextrestored',()=>cache.delete(gl),{once:true})
 }
 return slot.stage
}
// One small picture per fallen machine: two texels a part, sent only while something still moves.
function scatter(g,entry,{i,rig,wreck}){
 const pool=entry.torn??=new Map(),key=i+':'+rig;let slot=pool.get(key)
 g.activeTexture(g.TEXTURE0+6)
 const before=g.getParameter(g.TEXTURE_BINDING_2D)
 if(!slot){slot={texture:g.createTexture(),wreck:null,t:-1,size:0};pool.set(key,slot);g.bindTexture(g.TEXTURE_2D,slot.texture);for(const a of [g.TEXTURE_MAG_FILTER,g.TEXTURE_MIN_FILTER])g.texParameteri(g.TEXTURE_2D,a,g.NEAREST)}
 else g.bindTexture(g.TEXTURE_2D,slot.texture)
 if(slot.wreck!==wreck||slot.t!==wreck.t){
  const flip=g.getParameter(g.UNPACK_FLIP_Y_WEBGL),wide=wreck.data.length/4;if(flip)g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
  if(slot.size!==wide)g.texImage2D(g.TEXTURE_2D,0,g.RGBA32F,wide,1,0,g.RGBA,g.FLOAT,wreck.data);else g.texSubImage2D(g.TEXTURE_2D,0,0,0,wide,1,g.RGBA,g.FLOAT,wreck.data)
  if(flip)g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,flip)
  slot.wreck=wreck;slot.t=wreck.t;slot.size=wide
 }
 entry.under??=before
 g.activeTexture(g.TEXTURE0+5)
}
export function paintFleet(g,list,VP,off,E,mirror,jit){
 if(!list?.length)return
 paintArmor(g,list,VP,off,E,mirror,jit)
 const entry=cache.get(g)
 if(!entry?.stage)return
 const {u,p,hulls}=entry.stage
 let started=false
 for(const body of list){
   if(body.rush||body.ware)continue
   const x=body.x[0]+off[0],y=body.x[1]+off[1],z=body.x[2]+off[2],d=x*x+y*y+z*z
   const inside=body.wreck&&visibleMetal(body.middle,VP,off,mirror)
   if(!inside&&(d<.98||mirror&&d>55*55))continue
   const Y=mirror?2*(off[1]-.35)-y:y,w=x*VP[3]+Y*VP[7]+z*VP[11]+VP[15]
   const room=body.wreck?70:0 // its pieces lie around
    if(!inside&&(w< -4-room||Math.abs(x*VP[0]+Y*VP[4]+z*VP[8]+VP[12])>w+8+room||Math.abs(x*VP[1]+Y*VP[5]+z*VP[9]+VP[13])>w+9+room))continue
   if(!started){
     g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);g.disable(g.BLEND);g.enable(g.CULL_FACE);g.cullFace(g.BACK)
     g.useProgram(p);g.uniform2f(u.jitter,jit?.[0]??0,jit?.[1]??0);g.uniformMatrix4fv(u.vp,false,VP)
     for(const [name,n] of [['sun','uSun'],['sunCol','uSunCol'],['zen','uZen'],['hor','uHorA'],['gnd','uGnd']])g.uniform3fv(u[name],E[n])
     g.uniform1f(u.day,E.uDay);g.uniform1f(u.flip,+mirror);g.uniform1f(u.sea,off[1]-.35)
     g.activeTexture(g.TEXTURE0+5);g.uniform1i(u.poses,5);g.uniform1i(u.wreck,6)
     started=true
   }
   const {texture,vao,count,matrix}=hulls[body.rig]
   g.uniform1i(u.plates,+matrix);g.uniform1i(u.torn,+!!(body.wreck||body.bent))
   if(body.wreck||body.bent)scatter(g,entry,body.wreck?body:{...body,wreck:body.bent}) // bent: a living body, every part at its own turn (own-bodies)
   g.uniform3f(u.at,x,y-body.pivot,z)
   g.uniform3fv(u.sampleAt,body.frame);g.uniform3fv(u.angles,body.angles);g.uniform3fv(u.tint,body.tint)
   g.uniform1f(u.heat,body.heat);g.uniform1f(u.scale,body.scale)
   g.bindTexture(g.TEXTURE_2D,texture);g.bindVertexArray(vao);g.drawElements(g.TRIANGLES,count,g.UNSIGNED_INT,0)
   entry.draws++
 }
 if(entry.under!==undefined){g.activeTexture(g.TEXTURE0+6);g.bindTexture(g.TEXTURE_2D,entry.under);entry.under=undefined;g.activeTexture(g.TEXTURE0+5)}
 if(started){g.bindVertexArray(null);g.bindTexture(g.TEXTURE_2D,null);g.activeTexture(g.TEXTURE0)}
}
export const draws=gl=>cache.get(gl)?.draws??0

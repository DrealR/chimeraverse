// Render the original local joint surfaces, with the same hands and blade
// stamps as the lighter rigs. An unloaded or distant body keeps its silhouette.
import {castOrder} from '../moving/lens-cast.mjs'
import {uniforms,unpack} from './foundry.mjs'
const cache=new WeakMap()
const pre='#version 300 es\nprecision highp float;\nprecision highp int;\n'
const vertex=pre+`
layout(location=0) in vec3 pt;
layout(location=1) in vec3 norm;
layout(location=2) in vec3 ink;
layout(location=3) in vec3 finish;
layout(location=4) in float joint;
uniform vec4 bone[219];
uniform mat4 vp;
uniform vec3 off;
uniform float mirror;
uniform vec2 jit;
out vec3 P, N, base, surface;
void main(){
 int j=int(joint)*3;
 vec4 x=bone[j], y=bone[j+1], z=bone[j+2];
 mat3 T=mat3(x.xyz,y.xyz,z.xyz);
 vec3 q=T*(pt*(1./8192.))+vec3(x.w,y.w,z.w);
 if(mirror>.5)q.y=-.7-q.y;
 P=q+off;
 vec3 d=max(vec3(.000001),vec3(dot(x.xyz,x.xyz),dot(y.xyz,y.xyz),dot(z.xyz,z.xyz)));
 N=normalize(T*(norm/d));
 base=ink*ink;
 surface=finish;
 gl_Position=vp*vec4(P,1.);
 gl_Position.xy+=gl_Position.w*jit;
}`
const fragment=pre+`
in vec3 P,N,base,surface;
uniform vec3 off;
uniform vec3 sun;
uniform float mirror,flash;
out vec4 col;
void main(){
 vec3 n=normalize(N), v=normalize(-P);
 if(mirror>.5)v.y=-v.y;
 float front=clamp(dot(n,v),0.,1.);
 float rim=1.-front;rim=rim*rim*rim;
 float light=clamp(.22+.78*dot(n,sun),0.,1.);
 float m=surface.y, smoothness=1.-surface.x;
 vec3 r=reflect(-v,n);
 vec3 copper=vec3(1.,.773,.522), sky=vec3(.54,.787,1.);
 float band=smoothstep(-.12,.12,r.y)*(1.-smoothstep(.12,.4,r.y));
 vec3 ambient=mix(copper*.18,sky*.47,n.y*.5+.5);
 float sparkle=pow(max(0.,dot(n,normalize(sun+v))),mix(8.,76.,smoothness));
 vec3 gloss=mix(vec3(.116),base,m*.87);
 vec3 c=base*(ambient+light*vec3(.88,.803,.736));
 c+=gloss*(.06+band*.49+m*.09)*smoothness;
 c+=vec3(1.,.943,.803)*sparkle*(.21+.77*m)*smoothness;
 c+=sky*rim*(.13+.21*m)+copper*flash*(.12+.38*rim);
 c+=base*surface.z*4.9;
 // A short-range suit light follows the surface normal. Fog and the bed still apply.
 float wet=(1.-step(.5,mirror))*smoothstep(1.,11.,off.y-P.y)*(1.-smoothstep(19.,47.,length(P)));
 float lamp=.32+.68*smoothstep(-.34,.74,dot(n,normalize(v+vec3(-.6,.77,.5))));
 c+=wet*(min(c,vec3(1.55))*vec3(2.1,1.8,1.26)+lamp*(base*1.65+vec3(.12,.24,.29))+rim*vec3(.32,1.46,1.75));
 c+=wet*(sky*band*.56*smoothness+min(surface.z,1.)*sky);
 col=vec4(c,0.);
}`
function program(g){
 const p=g.createProgram(),u={}
 try{
   for(const [type,s] of [[g.VERTEX_SHADER,vertex],[g.FRAGMENT_SHADER,fragment]]){
     const a=g.createShader(type)
     g.shaderSource(a,s);g.compileShader(a)
     if(!g.getShaderParameter(a,g.COMPILE_STATUS)){const msg=g.getShaderInfoLog(a);g.deleteShader(a);throw Error(msg)}
     g.attachShader(p,a);g.deleteShader(a)
   }
   g.linkProgram(p)
   if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p))
   for(const n of ['vp','jit','sun','mirror','off','flash'])u[n]=g.getUniformLocation(p,n)
   u.bone=g.getUniformLocation(p,'bone[0]')
   if(Object.values(u).includes(null))throw Error('Missing Foundry input')
   return {p,u}
 }catch(e){g.deleteProgram(p);throw e}
}
function upload(g,{vertices,indices}){
 const vao=g.createVertexArray(),v=g.createBuffer(),i=g.createBuffer()
 if(!vao||!v||!i)throw Error('No room for casting')
 const old=g.getParameter(g.VERTEX_ARRAY_BINDING),buf=g.getParameter(g.ARRAY_BUFFER_BINDING)
 try{
   g.bindVertexArray(vao)
   g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW)
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW)
   for(const [loc,size,type,normal,offset] of [[0,3,g.SHORT,false,0],[1,3,g.BYTE,true,6],[2,3,g.UNSIGNED_BYTE,true,9],[3,3,g.UNSIGNED_BYTE,true,12],[4,1,g.UNSIGNED_BYTE,false,15]]){
     g.enableVertexAttribArray(loc);g.vertexAttribPointer(loc,size,type,normal,16,offset)
   }
   return {vao,n:indices.length}
 }catch(e){g.deleteBuffer(i);g.deleteBuffer(v);g.deleteVertexArray(vao);throw e}
 finally{g.bindVertexArray(old);g.bindBuffer(g.ARRAY_BUFFER,buf)}
}
function prepare(g){
 if(cache.has(g))return cache.get(g)
 const c={pool:new Map(),queue:[],drawing:[],scratches:[],busy:false,bad:0,draws:0,lit:new Set(),ready:null}
 cache.set(g,c)
 g.canvas?.addEventListener?.('webglcontextrestored',()=>cache.delete(g),{once:true})
 return c
}
function failed(c,err){
 if(!c.bad++)console.warn('Foundry detail unavailable, keeping the flight rig.',err.message)
}
function schedule(g,c){
 if(c.busy||!c.queue.length||g.isContextLost())return
 c.busy=true
 const k=c.queue.shift()
 unpack(k).then(bytes=>{
   if(g.isContextLost()||cache.get(g)!==c)return
   if(!c.ready)c.ready=program(g)
   c.pool.set(k,upload(g,bytes))
 }).catch(e=>failed(c,e)).finally(()=>{
   c.busy=false
   // At most one upload on a turn. Never hold up joining the next fight.
   if(c.queue.length)setTimeout(()=>schedule(g,c),65)
 })
}
export function stats(gl){
 const c=cache.get(gl)
 return c?{loaded:[...c.pool].filter(a=>a[1]).map(a=>a[0].id),bad:c.bad,draws:c.draws,seen:[...c.lit]}:null
}
export function selectCast(g,list){
 if(!list.some(b=>b.rush?.kit&&!b.rush.legend)){const old=cache.get(g);if(old){old.last=list;old.drawing.length=0}return}
 const c=prepare(g)
 if(c.last===list)return
 c.last=list;c.drawing.length=0
 // Each body gets one set of poses for all cameras, including the mirror.
 const chosen=list.filter(b=>b.rush?.kit&&!b.rush.legend).sort(castOrder) // the visitors are people and keep their own figures
 for(const b of chosen){
   b.dense=false
   const a=b.rush,k=a.kit
   if(!c.pool.has(k)){c.pool.set(k,null);c.queue.push(k)}
   const mesh=c.pool.get(k)
   if(!mesh||b.lod>1||b.lod===1&&b.distance>32||c.drawing.length>=4)continue
   const j=c.drawing.length,pose=c.scratches[j]??=new Float32Array(73*12)
   let length=0
   try{length=uniforms(a,b.time,pose)}catch(e){failed(c,e);continue}
   if(!length)continue
   b.dense=true
   c.drawing.push({b,mesh,pose,length})
 }
 schedule(g,c)
}
export function castClose(g,list,vp,off,E,mirror,jit){
 const c=cache.get(g)
 if(!c||c.last!==list||!c.ready||!c.drawing.length)return
 const {p,u}=c.ready
 let started=false
 for(const {b,mesh,pose,length} of c.drawing){
   const x=b.x[0]+off[0],y=(mirror?-.7-b.x[1]:b.x[1])+off[1],z=b.x[2]+off[2]
   if(mirror&&x*x+y*y+z*z>55*55)continue
   const w=x*vp[3]+y*vp[7]+z*vp[11]+vp[15]
   if(w< -6||Math.abs(x*vp[0]+y*vp[4]+z*vp[8]+vp[12])>w+14||Math.abs(x*vp[1]+y*vp[5]+z*vp[9]+vp[13])>w+14)continue
   if(!started){
     g.useProgram(p);g.uniformMatrix4fv(u.vp,false,vp);g.uniform3fv(u.off,off);g.uniform3fv(u.sun,E.uSun)
     g.uniform1f(u.mirror,+mirror);g.uniform2f(u.jit,jit?.[0]??0,jit?.[1]??0)
     started=true
   }
   g.uniform4fv(u.bone,pose,0,length)
   g.uniform1f(u.flash,Math.max(0,Math.min(1,b.rush.flinch??0)))
   g.bindVertexArray(mesh.vao);g.drawElements(g.TRIANGLES,mesh.n,g.UNSIGNED_SHORT,0)
   if(!mirror){c.draws++;c.lit.add(b.rush.kit.id)}
 }
 if(started)g.bindVertexArray(null)
}

import {emblems} from '../books/emblems.mjs'
import {troupe} from '../books/troupe.mjs'
// Fitted Breakwater armor on the game's original articulated mount points.
// The three pictures reuse a single set of transforms. No combat inputs,
// targeting, timekeeping or damage are decided here.
import {selectCast,castClose} from './enamel.mjs'
import {drawPilot,suits} from './rush-body.mjs'
import {marks,shed,armorVisible,visibleMetal} from '../wreck/look.mjs'
import {wear,drawWare} from '../books/own-things.mjs'
import {extension} from '../blades/ignition.mjs'
import {forms} from './rush-dies.mjs'
import {aim} from './rush-frames.mjs'
const {max,min,hypot}=Math
const dye=c=>[(c>>>16&255)/255,(c>>>8&255)/255,(c&255)/255]
const pigments=new Map()
const paint=c=>{let v=pigments.get(c);if(!v){v=dye(c);pigments.set(c,v)}return v}
const finishes={enamel:0,fast:0,flex:1,skin:1.2,chrome:2,beacon:3,filament:4}
const COUNT=16
function bin(){
  return {data:new Float32Array(32*COUNT),n:0}
}
// The 16 floats per instance hold the three scaled joint axes, origin,
// pigment and surface. Large arrays remain local to the rendering context.
import {printSuit} from '../first-light/iron.mjs'
export function stamps(){
 const bins=new Map()
 function stamp(key,finish,color,g,w,h,d,x=0,y=0,z=0){
    if(!(w>0&&h>0&&d>0&&Number.isFinite(g.x+g.y+g.z+w+h+d+x+y+z)))return
    let b=bins.get(key)
    if(!b){
      if(!Object.hasOwn(forms,key))throw Error('Missing Rush die '+key)
      b=bin();bins.set(key,b)
    }
    const k=b.n*COUNT
    if(k>=b.data.length){
       if(b.n>=2048)return
       const more=new Float32Array(k*2);more.set(b.data);b.data=more
    }
    const m=b.data,c=paint(color)
    m[k]=g.xx*w; m[k+1]=g.xy*w; m[k+2]=g.xz*w; m[k+3]=g.x+g.xx*x+g.yx*y+g.zx*z
    m[k+4]=g.yx*h; m[k+5]=g.yy*h; m[k+6]=g.yz*h; m[k+7]=g.y+g.xy*x+g.yy*y+g.zy*z
    m[k+8]=g.zx*d; m[k+9]=g.zy*d; m[k+10]=g.zz*d; m[k+11]=g.z+g.xz*x+g.yz*y+g.zz*z
    m[k+12]=c[0];m[k+13]=c[1];m[k+14]=c[2];m[k+15]=finishes[finish]??0
    b.n++
 }
 function bar(a,b,w,color,finish='chrome',d=w,shape='pin'){
   const g=aim(a,b)
   stamp(shape,finish,color,g,w,g.d,d)
 }
 return {stamp,bar,bins,reset(){for(const block of bins.values())block.n=0}}
}
export function dress(h,a,time,lod=1,dense=false){
 const r=a.rig
 if(!dense)drawPilot(h,a,time,{lod,mid:true,empty:!!a.bare})
 if(!a.alive)return
 if(a.legend){emblems(h,a,time,lod);return} // they hold their own things, never a hilt
 if(a.ware){wear(h,a);return} // everybody but one holds a thing of their own
 const p=a.suit??suits[a.kind]
 for(const b of a.lone?r.beams.slice(0,1):r.beams){
   if(!b.lit)continue
   const axis=aim(b.base,b.tip,r.angle),w=(b.live?.044:.036)*r.scale
   if(!(axis.d>.001))continue
   const open=extension(b),long=axis.d*open
   if(open>.03)h.stamp('prism','beacon',0xfffbea,axis,w,long,w,0,(long-axis.d)*.5) // the white heart grows out of the hilt; off means the hilt alone
   // The hilt: a collar the blade leaves by, a ribbed grip in the hand, a cap at the end.
   const g=.106*r.scale,y=-axis.d*.5
   h.stamp('flange','chrome',0x5b6676,axis,g*2.1,.10*r.scale,g*2.1,0,y+.03*r.scale)
   if(open)h.stamp('seal','beacon',p.lit,axis,g*1.55,.035*r.scale,g*1.55,0,y+.09*r.scale)
   else h.stamp('seal','chrome',0x202b38,axis,g*1.5,.018*r.scale,g*1.5,0,y+.073*r.scale)
   if(lod<2){
     h.stamp('prism','chrome',0x1c232d,axis,g*1.25,.40*r.scale,g*1.25,0,y-.22*r.scale)
     for(let k=0;k<4;k++)h.stamp('flange','chrome',0x8a95a3,axis,g*1.5,.028*r.scale,g*1.5,0,y-(.10+.075*k)*r.scale)
     h.stamp('flange','chrome',0x3a4452,axis,g*1.7,.07*r.scale,g*1.7,0,y-.43*r.scale)
   }
 }
}
const prefix='#version 300 es\nprecision highp float;\nprecision highp int;\n'
const vertex=prefix+[
 'layout(location=0) in vec3 pt;',
 'layout(location=1) in vec3 normal;',
 'layout(location=2) in float bevel;',
 'layout(location=3) in vec4 x;',
 'layout(location=4) in vec4 y;',
 'layout(location=5) in vec4 z;',
 'layout(location=6) in vec4 ink;',
 'uniform mat4 vp;uniform vec3 off;uniform vec2 jit;uniform float mirror;',
 'out vec3 pos;out vec3 N;out vec3 hue;flat out float coat;',
 'void main(){',
 '  mat3 T=mat3(x.xyz,y.xyz,z.xyz);',
 '  vec3 q=T*pt+vec3(x.w,y.w,z.w);',
 '  if(mirror>0.)q.y=-.7-q.y;',
 '  pos=q+off;',
 '  vec3 l=max(vec3(.0000001),vec3(dot(x.xyz,x.xyz),dot(y.xyz,y.xyz),dot(z.xyz,z.xyz)));',
 '  N=normalize(T*(normal/l));',
 // Skin turns red where it is thin or in shade; cloth and metal only turn dark.
 '  hue=ink.rgb*ink.rgb*(abs(ink.w-1.2)<.05?pow(vec3(max(bevel,.001)),vec3(.62,1.3,1.42)):vec3(bevel));coat=ink.w;',
 '  gl_Position=vp*vec4(pos,1.);gl_Position.xy+=gl_Position.w*jit;',
 '}'
].join('\n')
// The same shader for a figure sewn into one mesh: each corner knows its piece and looks its frame up.
const sewn=vertex.replace(/ *layout\(location=[2-6]\)[^;]*;\n?/g,'').replace('uniform mat4 vp;','layout(location=2) in uint piece;layout(location=3) in float bevel;layout(std140) uniform Seats{vec4 seat[512];};\nuniform mat4 vp;')
 .replace('void main(){','void main(){\n  int k=int(piece)*4;vec4 x=seat[k],y=seat[k+1],z=seat[k+2],ink=seat[k+3];')
const fragment=prefix+[
 'in vec3 pos;in vec3 N;in vec3 hue;flat in float coat;',
 'uniform vec3 sun;uniform float mirror;',
 'uniform vec3 off;',
 'out vec4 col;',
 'void main(){',
 '  vec3 n=normalize(N),v=normalize(-pos);if(mirror>0.)v.y=-v.y;',
 '  float lit=max(0.,dot(n,sun));',
 '  float edge=1.-max(0.,dot(n,v));edge*=edge*edge;',
 '  float chrome=step(1.5,coat);float rigid=abs(coat-1.)>.4?1.:0.;',
 '  vec3 key=normalize(sun+v);',
 '  float glint=pow(max(dot(n,key),0.),mix(22.,54.,chrome))*rigid;',
 '  vec3 blue=vec3(.43,.73,1.);',
 '  vec3 tint=hue*(.45+lit*.85+.22*max(n.y,0.)) + blue*(.011+.072*chrome*(.6+n.y*.55));',
 '  tint+=edge*mix(vec3(.094,.16,.22),vec3(.42,.55,.67),chrome)*(.41+.59*rigid);',
 '  tint+=vec3(1.,.91,.71)*glint*(.35+.76*chrome);',
 '  if(coat>2.5)tint=coat>3.5?1.23*hue+vec3(.14,.075,.022):hue*1.95+.20;',
 '  float wet=(1.-step(.5,mirror))*smoothstep(1.,11.,off.y-pos.y)*(1.-smoothstep(19.,47.,length(pos)));',
 '  float lamp=.32+.68*smoothstep(-.34,.74,dot(n,normalize(v+vec3(-.6,.77,.5))));',
 '  tint+=wet*(min(tint,vec3(1.55))*vec3(2.1,1.8,1.26)+lamp*(hue*1.65+vec3(.12,.24,.29))+edge*vec3(.32,1.46,1.75));',
 '  if(coat>2.5)tint+=wet*(vec3(.45,1.26,1.46)+min(hue,vec3(1.))*1.5);',
 '  col=vec4(tint,0.);',
 '}'
].join('\n')
function makeShader(gl,p,kind,s){
 const o=gl.createShader(kind)
 gl.shaderSource(o,s);gl.compileShader(o)
 if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){const why=gl.getShaderInfoLog(o);gl.deleteShader(o);throw Error(why)}
 gl.attachShader(p,o);gl.deleteShader(o)
}
function forge(gl){
 const p=gl.createProgram(),u={}
 makeShader(gl,p,gl.VERTEX_SHADER,vertex)
 makeShader(gl,p,gl.FRAGMENT_SHADER,fragment)
 gl.linkProgram(p)
 if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
 for(const name of ['vp','off','sun','mirror','jit'])u[name]=gl.getUniformLocation(p,name)
 const geometries=new Map()
 function die(key){
    if(geometries.has(key))return geometries.get(key)
    const {vertices,indices}=forms[key](),vao=gl.createVertexArray()
    const load=(t,data)=>{
       const buf=gl.createBuffer();gl.bindBuffer(t,buf);if(data)gl.bufferData(t,data,gl.STATIC_DRAW);return buf
    }
    const attr=(i,count,stride,pos,step=0)=>{
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,count,gl.FLOAT,false,stride,pos);gl.vertexAttribDivisor(i,step)
    }
    gl.bindVertexArray(vao)
    load(gl.ARRAY_BUFFER,vertices)
    attr(0,3,28,0);attr(1,3,28,12);attr(2,1,28,24)
    load(gl.ELEMENT_ARRAY_BUFFER,indices)
    const dynamic=load(gl.ARRAY_BUFFER)
    for(let k=0;k<4;k++)attr(3+k,4,64,16*k,1)
    const row={vao,dynamic,n:indices.length,cap:0}
    geometries.set(key,row);return row
 }
 let visitors=null
 try{if(gl.uniformBlockBinding)visitors=troupe(gl,{vertex:sewn,fragment,make:makeShader,forms,stamps,dress})}catch(err){console.warn('The visitors are drawn piece by piece.',err)}
 return {p,u,die,visitors,stamp:stamps(),last:null,draws:0}
}
const cache=new WeakMap()
export function shop(gl){
 if(!gl?.createVertexArray||!gl.drawElementsInstanced)return null
 if(!cache.has(gl)){
    try{cache.set(gl,forge(gl))}
    catch(err){cache.set(gl,null);console.warn('Rush armor unavailable. Using the block silhouette.',err)}
 }
 return cache.get(gl)
}
export function paintArmor(gl,list,VP,off,E,mirror,jit){
 const state=cache.get(gl)
 if(!state||!list.some(q=>q.rush||q.ware))return
 const {p,u,stamp:h}=state
 // Reuse the exact poses across the cameras, including a water reflection.
 if(state.last!==list){
    h.reset();state.visitors?.reset()
    selectCast(gl,list)
    for(const body of list)if(body.rush){
      const one=state.visitors&&body.rush.legend,before=(body.shed||one)&&marks(h.bins)
      if(body.shed&&printSuit(h.bins,body.shed,body.distance>75||body.shed.t>7||body.shed.phone&&body.distance>32)){if(one)state.visitors.take(h.bins,before,body);continue}
      dress(h,body.rush,body.time,body.lod,body.dense);if(body.shed)shed(h.bins,before,body.shed);if(one)state.visitors.take(h.bins,before,body)}
    for(const body of list)if(body.ware)drawWare(h,body.ware)
    state.visitors?.send()
    for(const [key,b] of h.bins){
       if(!b.n)continue
       const g=state.die(key)
       gl.bindBuffer(gl.ARRAY_BUFFER,g.dynamic)
       if(g.cap<b.n){
         gl.bufferData(gl.ARRAY_BUFFER,b.data.byteLength,gl.DYNAMIC_DRAW)
         g.cap=b.data.length/COUNT
       }
       gl.bufferSubData(gl.ARRAY_BUFFER,0,b.data,0,b.n*COUNT)
    }
    gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null);state.last=list
 }
 if(!list.some(q=>armorVisible(q,VP,off,mirror)||q.ware&&visibleMetal(q.x,VP,off,mirror)))return
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND)
 gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);castClose(gl,list,VP,off,E,mirror,jit);gl.useProgram(p)
 gl.uniformMatrix4fv(u.vp,false,VP);gl.uniform3fv(u.off,off);gl.uniform3fv(u.sun,E.uSun)
 gl.uniform1f(u.mirror,+mirror);gl.uniform2f(u.jit,jit?.[0]??0,jit?.[1]??0)
 for(const [key,b] of h.bins)if(b.n){
   const {vao,n}=state.die(key)
   gl.bindVertexArray(vao);gl.drawElementsInstanced(gl.TRIANGLES,n,gl.UNSIGNED_SHORT,0,b.n);state.draws++
 }
 state.draws+=state.visitors?.draw(VP,off,E,mirror,jit)??0
 gl.bindVertexArray(null)
}

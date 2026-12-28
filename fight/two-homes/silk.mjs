// Mei · one hem, folded in the main colour pass. Every vertex is a knot in
// the collision solver. No spring, force or camera motion is added here.
const head='#version 300 es\nprecision highp float;\n'
const vertex=head+`
uniform mat4 uVP;
uniform vec3 uOff;
uniform vec2 uJit;
layout(location=0)in vec3 here;
layout(location=1)in vec2 thread;
out vec2 uv;
out vec3 eye;
void main(){
  uv=thread;
  eye=here+uOff;
  gl_Position=uVP*vec4(eye,1.);
  gl_Position.xy+=uJit*gl_Position.w;
}`
const fragment=head+`
uniform vec3 uSun,uZen,uSunCol;
in vec2 uv;
in vec3 eye;
out vec4 colour;
float edge(float d, float w){
  float px=max(fwidth(d),.0001);
  return 1.-smoothstep(w-px*.6,w+px*.6,abs(d));
}
void main(){
  vec3 normal=cross(dFdx(eye),dFdy(eye));
  normal*=inversesqrt(max(dot(normal,normal),1e-15));
  vec3 v=normalize(-eye);
  if(dot(normal,v)<0.)normal=-normal;
  float x=abs(uv.x-.5);
  float fold=.072*sin(uv.x*43.+uv.y*2.3)+.037*sin(uv.x*20.);
  float d=min(.5-x,1.-uv.y);
  float hem=max(edge(d-.036,.013),edge(d-.079,.005));
  // A rising sun over three cloud curls. The knot grid carries the crest
  // even as the wind takes the left and right corners in different ways.
  vec2 p=vec2(x,(uv.y-.485)*1.47);
  float arc=edge(length(p)-.181,.018)*(1.-smoothstep(.022,.047,p.y));
  float cloud=edge(p.y-.054+.051*cos(x*21.),.014)*(1.-smoothstep(.21,.25,x));
  float echo=edge(p.y-.163+.041*cos(x*21.),.012)*(1.-smoothstep(.13,.17,x));
  float gold=max(hem,max(arc,max(cloud,echo)));
  vec3 silk=mix(vec3(.37,.012,.013),vec3(.87,.080,.028),clamp(.86-uv.y*.53+fold,0.,1.));
  float rim=1.-clamp(dot(v,normal),0.,1.);
  vec3 thread=mix(silk,vec3(1.02,.54,.099),gold);
  vec3 light=vec3(.46,.38,.35)+min(uZen,vec3(1.3))*.25+min(vec3(3.),uSunCol)*(.084+.43*abs(dot(normal,uSun)));
  vec3 c=thread*light+vec3(.43,.16,.016)*gold+vec3(.7,.25,.085)*rim*rim*.34;
  colour=vec4(c,1.);
}`
const cards=new WeakMap()
function open(gl){
 const program=gl.createProgram()
 for(const [type,body] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
   const part=gl.createShader(type)
   gl.shaderSource(part,body);gl.compileShader(part)
   if(!gl.getShaderParameter(part,gl.COMPILE_STATUS)){
     const issue=gl.getShaderInfoLog(part)
     gl.deleteShader(part);gl.deleteProgram(program);throw Error(issue)
   }
   gl.attachShader(program,part);gl.deleteShader(part)
 }
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
   const issue=gl.getProgramInfoLog(program)
   gl.deleteProgram(program);throw Error(issue)
 }
 const vao=gl.createVertexArray(),vbo=gl.createBuffer(),ibo=gl.createBuffer()
 gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ibo)
 gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1)
 gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0)
 gl.vertexAttribPointer(1,2,gl.FLOAT,false,20,12)
 const uniforms=Object.fromEntries(['VP','Off','Jit','Sun','SunCol','Zen'].map(k=>[k,gl.getUniformLocation(program,'u'+k)]))
 const out={program,uniforms,vao,vbo,ibo,n:0}
 cards.set(gl,out)
 gl.canvas?.addEventListener?.('webglcontextlost',()=>cards.delete(gl),{once:true})
 return out
}
const still=new Float32Array(2)
function paint(gl,{off,VP,jit,sky},sheet,stats){
 if(!sheet||!sky||!gl||gl.isContextLost?.())return
 const culled=gl.isEnabled(gl.CULL_FACE),prior=gl.getParameter(gl.ARRAY_BUFFER_BINDING)
 const p=cards.get(gl)??open(gl)
 const u=p.uniforms
 gl.useProgram(p.program)
 gl.bindVertexArray(p.vao)
 gl.bindBuffer(gl.ARRAY_BUFFER,p.vbo)
 if(p.n!==sheet.cols){
   gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,sheet.indices,gl.STATIC_DRAW)
   gl.bufferData(gl.ARRAY_BUFFER,sheet.vertices.byteLength,gl.DYNAMIC_DRAW)
   p.n=sheet.cols
 }
 gl.bufferSubData(gl.ARRAY_BUFFER,0,sheet.vertices)
 gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform3fv(u.Off,off)
 gl.uniform2fv(u.Jit,jit??still)
 gl.uniform3fv(u.Sun,sky.uSun);gl.uniform3fv(u.SunCol,sky.uSunCol);gl.uniform3fv(u.Zen,sky.uZen)
 gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL)
 gl.disable(gl.CULL_FACE);gl.disable(gl.BLEND)
 gl.drawElements(gl.TRIANGLES,sheet.indices.length,gl.UNSIGNED_SHORT,0)
 gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,prior)
 if(culled)gl.enable(gl.CULL_FACE)
 stats.draws++;stats.triangles+=sheet.indices.length/3
}
export function weave(cols){
 if(![5,7,9].includes(cols))throw RangeError('cloth width')
 const vertices=new Float32Array(cols*9*5),indices=new Uint16Array(8*(cols-1)*6)
 for(let y=0,p=0;y<9;y++)for(let x=0;x<cols;x++){
   const i=y*cols+x
   vertices[i*5+3]=x/(cols-1);vertices[i*5+4]=y/8
   if(!x||!y)continue
   indices.set([i-1-cols,i-cols,i,i-1-cols,i,i-1],p);p+=6
 }
 const at=(i,v,base)=>{for(let k=0;k<3;k++)vertices[i*5+k]=v[k]+base[k]}
 return {cols,vertices,indices,fold(strands,base){
   if(strands.length!==8*cols)throw RangeError('cloth height')
   for(let i=0;i<strands.length;i++){
     const strand=strands[i]
     if(i<cols)at(i,strand[0],base)
     at(i+cols,strand[1],base)
   }
   return this
 }}
}
// The square hands these callbacks back when the camera goes home. Its
// billboards and its building preview must never follow us to another planet.
export function away(view,show,sheet,draw,backdrop=null,ownSky=false){
 const first=view.old??view,gl=view.gl??first.gl
 const borrowed=[]
 function replace(host,key,value){
   if(!host||!(key in host)&&!value)return
   const had=Object.hasOwn(host,key),old=host[key]
   borrowed.push(()=>{if(had)host[key]=old;else delete host[key]})
   host[key]=value
 }
 try{
   for(const host of new Set([first,view])){
     replace(host,'words',null);replace(host,'beams',null);replace(host,'yard',null)
   }
   replace(gl,'yard',backdrop)
   replace(show,'seen',sheet?b=>paint(gl,b,sheet,show.stats):null)
   // The closer city picture uses four fixed worlds. Only the underlying
   // renderer accepts the pilot's actual planets, including the fifth.
   if(ownSky&&view.old&&view.setLook&&(view.look_===1||view.look_===2)){
     const level=view.look_
     borrowed.push(()=>view.setLook(level))
     view.setLook(0)
   }
   return draw()
 }finally{
   for(let i=borrowed.length;i--;)borrowed[i]()
 }
}

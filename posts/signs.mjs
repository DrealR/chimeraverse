// The letters of a post as light on the card: every one stands on both sides of its sign, with a dark edge, so it can be read from the street against any wall.
//
// Rule: letters are drawn, never read. Whatever was pasted goes to a small canvas as dots and to nowhere else.
import {choose,ease} from './gaze.mjs'
const PX=96,PAD=14,WIDE=2048,FLOATS=17
const VS=`#version 300 es
precision highp float;layout(location=0)in vec4 aAt;layout(location=1)in vec4 aWay;layout(location=2)in vec4 aUv;layout(location=3)in vec4 aHue;layout(location=4)in float aAlong;
uniform mat4 uVP;uniform vec3 uOff;out vec2 vUv;out vec3 vHue;out float vFade;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1),p=(q-.5)*aWay.zw,n=aWay.xy;float c=cos(aHue.w),s=sin(aHue.w),ct=cos(aAt.w),st=sin(aAt.w);
 // Seen from behind, a sign turns its letters and their order about, so it reads the same from both ends of a street.
 bool back=dot(vec3(n.x,0.,n.y),aAt.xyz+uOff)>0.&&abs(aAt.w)<.2;vec3 r=vec3(n.y,0.,-n.x);if(back)r=-r;p=vec2(p.x*c-p.y*s,p.x*s+p.y*c);
 vec3 u=vec3(-n.x*st,ct,-n.y*st),w=aAt.xyz+r*p.x+u*p.y+uOff;if(back)w+=r*aAlong*2.;
 vUv=mix(aUv.xy,aUv.zw,vec2(q.x,1.-q.y));vHue=aHue.rgb;float d=length(w);vFade=smoothstep(2.5,6.,d)*(1.-smoothstep(700.,1200.,d));gl_Position=uVP*vec4(w,1.);}`
const FS=`#version 300 es
precision highp float;in vec2 vUv;in vec3 vHue;in float vFade;uniform sampler2D uInk;uniform float uGain;out vec4 o;
void main(){vec2 t=texture(uInk,vUv,-.6).rg;float a=max(t.r,t.g)*vFade;if(a<.01)discard;vec3 c=vHue*t.r*1.05/uGain;o=vec4(c*vFade,a);}`
const {min}=Math,out=e=>{e=min(1,Math.max(0,e));return 1-(1-e)*(1-e)*(1-e)}
export function makeSigns(gl,doc=document,calm=false){
  const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p)
  let at=null,bad=false,told=-1,n=0,list=null,data=null,signs=null,show=[],held=new Set,when=0,turned=false;const tex=gl.createTexture(),vao=gl.createVertexArray(),buf=gl.createBuffer(),far=new Map()
  gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);for(let i=0;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,FLOATS*4,i*16);gl.vertexAttribDivisor(i,1)}gl.enableVertexAttribArray(4);gl.vertexAttribPointer(4,1,gl.FLOAT,false,FLOATS*4,64);gl.vertexAttribDivisor(4,1);gl.bindVertexArray(null);gl.bindBuffer(gl.ARRAY_BUFFER,null)
  const ready=()=>{if(at||bad)return !!at;if(!gl.getProgramParameter(p,gl.LINK_STATUS)){bad=true;console.warn('The signs stay dark: '+gl.getProgramInfoLog(p));return false}at=Object.fromEntries(['uVP','uOff','uInk','uGain'].map(k=>[k,gl.getUniformLocation(p,k)]));return true}
  const FONT=`700 ${PX}px ui-rounded,"SF Pro Rounded","Arial Rounded MT Bold","Hiragino Maru Gothic ProN",system-ui,sans-serif`
  // Every letter that is needed, once, on one sheet. Red is the letter, green the dark round it.
  function set(L){
    list=null;n=0;told=-1;far.clear();const c=doc.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});g.font=FONT;const marks=[...new Set(L.all.map(a=>a.ch))],size=new Map();let x=0,y=0;const high=PX*1.3+PAD*2|0
    for(const ch of marks){const w=Math.min(WIDE,Math.ceil(g.measureText(ch).width)+PAD*2);if(x+w>WIDE){x=0;y+=high}size.set(ch,[x,y,w]);x+=w}
    c.width=WIDE;c.height=Math.min(4096,y+high);const layer=(draw)=>{g.clearRect(0,0,c.width,c.height);g.font=FONT;g.textBaseline='alphabetic';g.lineJoin='round';for(const ch of marks){const [a,b]=size.get(ch);draw(ch,a+PAD,b+PAD+PX*.98)}return g.getImageData(0,0,c.width,c.height).data}
    const ink=layer((ch,a,b)=>{g.fillStyle='#fff';g.fillText(ch,a,b)}),edge=layer((ch,a,b)=>{g.strokeStyle='#fff';g.fillStyle='#fff';g.lineWidth=15;g.strokeText(ch,a,b);g.fillText(ch,a,b)}),out=new Uint8Array(c.width*c.height*2);for(let i=0,j=0;i<ink.length;i+=4,j+=2){out[j]=ink[i+3];out[j+1]=edge[i+3]}
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,c.width,c.height,0,gl.RG,gl.UNSIGNED_BYTE,out);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);const A=gl.getExtension('EXT_texture_filter_anisotropic');if(A)gl.texParameterf(gl.TEXTURE_2D,A.TEXTURE_MAX_ANISOTROPY_EXT,8)
    for(const [ch,[a,b,w]] of size)far.set(ch,{uv:[a/c.width,b/c.height,(a+w)/c.width,(b+high)/c.height],w:w/PX,h:high/PX,natural:(w-PAD*2)/PX});data=new Float32Array(L.all.length*FLOATS);list=L;signs=L.signs??null;show=signs?new Float32Array(signs.length):[];held=new Set;when=0
  }
  function lay(){ // what stands where, only when something moved
    const L=list;let j=0;for(const a of L.all){const m=far.get(a.ch);if(!m)continue;const e=signs&&!a.state?out(show[a.sign]):1;if(e<=.004)continue;const from=signs?.[a.sign].heart,lift=(1-e)*(from?0:-1.2*a.size);const k=Math.min(1,a.wide*1.06/Math.max(.01,m.natural*a.size*1.32)),size=a.size*1.32*(k<1?k:1)*(signs?.2+.8*e:1)*(e<.2?e*5:1),drop=a.size*.02+lift,at_=from&&e<1?a.p.map((v,q)=>from[q]+(v-from[q])*e):a.p;data.set([at_[0],at_[1]+drop,at_[2],a.q[0],a.face[0],a.face[1],m.w*size,m.h*size,...m.uv,...(a.tint??[1,.985,.94]),a.q[1],a.state===0?a.along:0],j);j+=FLOATS}
    n=j/FLOATS;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.subarray(0,j),gl.DYNAMIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,null);told=L.version
  }
  return {set,get n(){return n},get shown(){return [...held]},get list(){return list},
    draw({VP,gain},off){if(!list||!ready())return false;const t=performance.now(),dt=min(.1,when?(t-when)/1000:.016);when=t
      if(signs){const now=choose(signs,VP,off,held,{wide:gl.canvas.clientWidth||1280,tall:gl.canvas.clientHeight||720});for(const i of now)if(!held.has(i)&&show[i]===0&&signs[i].heart)list.turn?.(i,[-off[0],-off[2]]);held=new Set(now);if(ease(show,now,dt,calm))told=-1}
      if(told!==list.version)lay();if(!n)return false
      gl.useProgram(p);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex);gl.uniform1i(at.uInk,0);gl.uniformMatrix4fv(at.uVP,false,VP);gl.uniform3fv(at.uOff,off);gl.uniform1f(at.uGain,Math.max(1e-4,gain));gl.disable(gl.CULL_FACE);gl.bindVertexArray(vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n);gl.bindVertexArray(null);return true},
    clear(){list=null;n=0},end(){gl.deleteTexture(tex);gl.deleteBuffer(buf);gl.deleteVertexArray(vao);gl.deleteProgram(p)}}
}

import {cutBag} from './look.mjs'
import {places as formPlaces} from './look.mjs'
// Draws two people with WebGL2: their own small shadow, the mirror of the water, and the picture. The city's shade is the daylight's to give.
// Rule: near enough to see a pore, a body has all its triangles; far away it has a few thousand. Mass: which ones are kept was chosen part by part in body.mjs.
import {plates} from '../figure.mjs'
import {grow,stand,slots,MAT,STRIDE} from './body.mjs'
import {joints,marks} from './sculpt.mjs'
import {BONE} from './rig.mjs'
import {baker} from './bake.mjs'
import {apart,worn} from './wraps/show.mjs'
import {KINDS,paintOf,PAINT,shadeVS,shadeFS,fleshVS,fleshFS,reads} from './look.mjs'
const {min,max,hypot,tan}=Math
const good=(v,or)=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:or
// Law: a body is split until a triangle is near the size of a pixel. pixelsPerRadian is how many pixels one radian of the view covers.
export function level(distance,pixelsPerRadian,tier='wide'){const px=good(pixelsPerRadian,772)/good(distance,1e3),l=px>170?0:px>26?1:2;return tier==='least'?(l?2:1):tier==='phone'?max(1,l):l}
const OWN={wide:1024,phone:512,least:0},HALF=2.75,MIDDLE=-.45
export const tiers=Object.freeze(['wide','phone','least'])
export const cost=Object.freeze(Object.fromEntries(tiers.map(t=>[t,Object.freeze({reads:reads(t),steps:0,shadow:OWN[t],shadowBytes:Math.pow(OWN[t],2)*4*2})])))
export const weightOf=b=>({triangles:b.index.length/3,points:b.count,bytes:b.count*STRIDE+b.index.byteLength})
// The triangles of a body in drawing order: closed skins first, then what is seen from both sides.
// What rides on the back comes last, so one who is inside another's body can show that alone.
export const ordered=b=>apart(b,inOrder)
function inOrder(b){const both=p=>p.shell||p.sheet||p.name.startsWith('plate')||p.name==='hair',back=p=>p.plate===7||p.plate===8,ls=[b.parts.filter(p=>!both(p)),b.parts.filter(p=>both(p)&&!back(p)),b.parts.filter(back)],index=new Uint32Array(b.index.length);let n=0;const cut=ls.map(l=>{for(const p of l){index.set(b.index.subarray(p.from,p.from+p.count),n);n+=p.count}return n});return {index,one:cut[0],worn:cut[1],all:cut[2]}}
export function interleave(b){const o=new ArrayBuffer(b.count*STRIDE),I=new Int16Array(o),U=new Uint32Array(o),C=new Int8Array(o),B=new Uint8Array(o);for(let v=0;v<b.count;v++){const s=v*STRIDE;I.set(b.pos.subarray(v*4,v*4+4),s/2);U[(s+8)/4]=b.nor[v];C.set(b.tan.subarray(v*4,v*4+4),s+12);B.set(b.bone.subarray(v*4,v*4+4),s+16);B.set(b.weight.subarray(v*4,v*4+4),s+20);B.set(b.tag.subarray(v*4,v*4+4),s+24)}return o}
// The bodies on the card, one set for every picture that shows people (the closer one, matter/weave.mjs, draws from the same).
// get: never empty. A finer one is made when it is first needed; until it is there the next coarser one stands in. near: whatever is there, or null.
export function makeBodies(gl,bake=baker()){
  const have=new Map(),asked=new Set()
  function load(kind,l,b){const vao=gl.createVertexArray(),v=gl.createBuffer(),i=gl.createBuffer(),o=ordered(b),half=b.count<65536;gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,v);gl.bufferData(gl.ARRAY_BUFFER,interleave(b),gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,i);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,half?Uint16Array.from(o.index):o.index,gl.STATIC_DRAW)
    for(let k=0;k<6;k++)gl.enableVertexAttribArray(k);gl.vertexAttribPointer(0,4,gl.SHORT,false,STRIDE,0);gl.vertexAttribPointer(1,4,gl.INT_2_10_10_10_REV,true,STRIDE,8);gl.vertexAttribPointer(2,4,gl.BYTE,true,STRIDE,12);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,STRIDE,16);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,STRIDE,20);gl.vertexAttribIPointer(5,4,gl.UNSIGNED_BYTE,STRIDE,24);gl.bindVertexArray(null)
    const m={vao,one:o.one,worn:o.worn,all:o.all,type:half?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,wide:half?2:4,triangles:o.all/3,wraps:o.wraps};have.set(kind+l,m);return m}
  const ask=(kind,l)=>{if(!bake||asked.has(kind+l))return;asked.add(kind+l);bake(kind,l).then(b=>{have.has(kind+l)||load(kind,l,b)},()=>{})}
  return {ask,get grown(){return [...have.keys()]},near(kind,l){for(const k of [l,l+1,l+2,l-1,l-2])if(have.has(kind+k))return have.get(kind+k);return null},
    get(kind,l){const m=have.get(kind+l);if(m)return m;if(!bake||l===2)return load(kind,l,grow(kind,l));ask(kind,l);for(let k=l+1;k<3;k++)if(have.has(kind+k))return have.get(kind+k);return load(kind,2,grow(kind,2))}}
}
// With `sliced:true` it hands back an iterator, like makeView in view.mjs: call it on the loading frames and what it returns last is the
// same thing, with the coarse bodies already on the card. `pending` means the card is still busy.
export function makeFlesh(gl,options={}){const made=setUp(gl,options);return options.sliced?made:made.next().value}
function* setUp(gl,{tier='wide',bake=baker(),sliced=false,kinds=['aster','oro']}){
  if(!tiers.includes(tier))throw new RangeError('wide, phone or least')
  const programs=[],make=(vs,fs,name)=>{const p=gl.createProgram(),parts=[[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]].map(([t,s])=>{const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);return h});gl.linkProgram(p);const o={p,name,parts,u:{}};programs.push(o);return o}
  const main=make(fleshVS,fleshFS(tier),'flesh'),dark=make(shadeVS,shadeFS,'flesh shade')
  if(sliced){gl.flush();yield 'compile';const says=gl.getExtension('KHR_parallel_shader_compile');if(says)while(!gl.isContextLost()&&programs.some(o=>!gl.getProgramParameter(o.p,says.COMPLETION_STATUS_KHR)))yield 'pending'}
  const learn=({p,name,parts,u})=>{if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(name+': '+gl.getProgramInfoLog(p)+'\n'+parts.map(h=>gl.getShaderInfoLog(h)).join('\n'))
    let unit=0;for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]={at:gl.getUniformLocation(p,a.name),type:a.type,unit:a.type===gl.SAMPLER_2D||a.type===gl.SAMPLER_2D_SHADOW?unit++:-1}}}
  for(const o of programs){if(sliced)yield 'uniforms';learn(o)}
  const put={[gl.FLOAT]:(l,v)=>typeof v==='number'?gl.uniform1f(l,v):gl.uniform1fv(l,v),[gl.FLOAT_VEC2]:(l,v)=>gl.uniform2fv(l,v),[gl.FLOAT_VEC3]:(l,v)=>gl.uniform3fv(l,v),[gl.FLOAT_VEC4]:(l,v)=>gl.uniform4fv(l,v),[gl.FLOAT_MAT4]:(l,v)=>gl.uniformMatrix4fv(l,false,v),[gl.INT]:(l,v)=>gl.uniform1i(l,v)}
  const use=(o,...bags)=>{gl.useProgram(o.p);for(const b of bags)for(const k in b){const u=o.u[k];if(!u)continue;if(u.unit>=0){gl.activeTexture(gl.TEXTURE0+u.unit);gl.bindTexture(gl.TEXTURE_2D,b[k]);gl.uniform1i(u.at,u.unit)}else put[u.type](u.at,b[k])}}
  const bodies=makeBodies(gl,bake),body=bodies.get;for(const l of {wide:[1,0],phone:[1],least:[]}[tier])for(const k of kinds)if(l||kinds.length<3)bodies.ask(k,l)
  // --- bones as a picture: two texels each, a row for each fighter
  const WIDE=max(...KINDS.map(slots))*2,ROWS=10,row=new Float32Array(WIDE*4),bonesTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,bonesTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,WIDE,ROWS,0,gl.RGBA,gl.FLOAT,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
  const SZ=OWN[tier]||1,own=Array.from({length:SZ>1?2:1},()=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,SZ,SZ,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE]])gl.texParameteri(gl.TEXTURE_2D,k,v)
    const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);return {t,f,vp:new Float32Array(16)}})
  const known=Object.fromEntries(KINDS.map((k,i)=>{const K=marks(k);return [k,{rest:stand(k),bag:{uPaint:paintOf(k),...cutBag(k),uHeadAt:joints(k).head,uHead:K.scale,uEye:K.eye,uHue:PAINT[k].light.slice(0,3),uAtom:formPlaces(joints(k))}}]})),list=[],stats={triangles:0,calls:0,levels:[]}
  const spin=(q,v)=>{const x=q[1]*v[2]-q[2]*v[1]+q[3]*v[0],y=q[2]*v[0]-q[0]*v[2]+q[3]*v[1],z=q[0]*v[1]-q[1]*v[0]+q[3]*v[2];return [v[0]+2*(q[1]*z-q[2]*y),v[1]+2*(q[2]*x-q[0]*z),v[2]+2*(q[0]*y-q[1]*x)]}
  const mesh=(m,both,bare,wrap)=>{const from=bare?m.worn:m.one;gl.bindVertexArray(m.vao);if(m.one&&!bare){gl.enable(gl.CULL_FACE);gl.drawElements(gl.TRIANGLES,m.one,m.type,0);stats.calls++}if(m.all>from){if(both)gl.disable(gl.CULL_FACE);gl.drawElements(gl.TRIANGLES,m.all-from,m.type,from*m.wide);stats.calls++;gl.enable(gl.CULL_FACE)}stats.triangles+=bare?(m.all-from)/3:m.triangles;if(!bare)stats.triangles+=worn(gl,m,wrap)}
  // The simpler skin for a machine that stays slow: the last tier's, on the same bodies. It is made when it is first asked for, and the fine one is drawn until the card has it.
  let now=tier,skin=main,easy=null,eased=false
  const turn=()=>{if(tier==='least'||eased===(now==='least'))return;if(!eased){now=tier;skin=main;return}
    if(!easy){easy=make(fleshVS,fleshFS('least'),'plain flesh');easy.new=true;gl.flush();return}
    if(easy.new){const says=gl.getExtension('KHR_parallel_shader_compile');if(says&&!gl.getProgramParameter(easy.p,says.COMPLETION_STATUS_KHR))return;easy.new=false;try{learn(easy);easy.good=true}catch(e){console.warn('The fine skin stays:',e.message)}}
    if(easy.good){now='least';skin=easy}}
  const flesh={get tier(){return now},stats,bodies,begin(){list.length=0;turn()},ease(on=true){eased=on===true},
    // One fighter for this picture. The bones become places in the picture the card reads.
    put(p){if(list.length>=ROWS||!known[p.kind])return;const n=list.length,rest=known[p.kind].rest,b=p.bones;for(let i=0;i<b.length/BONE;i++){const s=i*BONE,k=b[s+3],q=[b[s+4],b[s+5],b[s+6],b[s+7]],o=spin(q,[rest[i*3]*k,rest[i*3+1]*k,rest[i*3+2]*k]),d=i*8;row[d]=b[s]-o[0];row[d+1]=b[s+1]-o[1];row[d+2]=b[s+2]-o[2];row[d+3]=k;row[d+4]=q[0];row[d+5]=q[1];row[d+6]=q[2];row[d+7]=q[3]}
      gl.bindTexture(gl.TEXTURE_2D,bonesTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,n,b.length/BONE*2,1,gl.RGBA,gl.FLOAT,row)
      list.push({size:p.size??1,kind:p.kind,row:n,at:[...p.at],feel:Float32Array.from(p.rig.face.units),health:Float32Array.from(p.health),glow:min(1,max(0,p.glow||0)),wrap:p.wrap,charge:min(1,max(0,p.charge||0)),tone:p.slight===true?0:list.filter(q=>!q.slight).length%own.length,form:flesh.form?.[p.kind]??[0,0,0,0],bare:p.bare===true,slight:p.slight===true||list.filter(q=>!q.slight).length>=own.length})},
    get list(){return list},
    // Before the picture: each fighter seen from the star, close, so a nose has a shadow. Leaves the frame and the view for the caller to set.
    shade(E){stats.triangles=stats.calls=0;stats.levels.length=0;if(SZ<2||now==='least'||!list.length)return;const z=E.uSun,l=hypot(z[2],z[0])||1,x=[z[2]/l,0,-z[0]/l],y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]]
      gl.viewport(0,0,SZ,SZ);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearDepth(1);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,2)
      for(const f of list){if(f.slight)continue;const o=own[f.tone],k=1/HALF/f.size,e=1/5/f.size,c=[f.at[0],f.at[1]+MIDDLE*f.size,f.at[2]],d=v=>v[0]*c[0]+v[1]*c[1]+v[2]*c[2];o.vp.set([x[0]*k,y[0]*k,-z[0]*e,0,x[1]*k,y[1]*k,-z[1]*e,0,x[2]*k,y[2]*k,-z[2]*e,0,-d(x)*k,-d(y)*k,d(z)*e,1]);gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.clear(gl.DEPTH_BUFFER_BIT);use(dark,known[f.kind].bag,{uBones:bonesTex,uRow:f.row,uAt:f.at,uFeel:f.feel,uForm:f.form,uVP:o.vp,uOff:[0,0,0]});mesh(body(f.kind,tier==='wide'?1:2),true,f.bare,f.wrap)}
      gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindVertexArray(null)},
    // pass: 'mirror' for the water, 'main'. The bags are the view's own. `day(program,mirror)` in one of them sets the light of the place on the program that is about to draw.
    draw(pass,...bags){if(!list.length)return;const D=Object.assign({},...bags),mirror=pass==='mirror',H=gl.drawingBufferHeight,ppr=H*(D.uVP?hypot(D.uVP[1],D.uVP[5],D.uVP[9]):1)/2
      gl.useProgram(skin.p);D.day?.(skin.p,mirror)
      for(const f of list){if(!mirror&&flesh.aside&&hypot(f.at[0]-flesh.aside[0],f.at[2]-flesh.aside[2],f.at[1]-flesh.aside[1])<.6)continue;const bag={uBones:bonesTex,uRow:f.row,uAt:f.at,uFeel:f.feel,uForm:f.form},o=D.uOff,far=hypot(f.at[0]+o[0],f.at[1]+o[1],f.at[2]+o[2]),l=mirror?2:level(max(.2,far-.6*f.size)/f.size,ppr,now),O=own[f.tone];if(pass==='main')stats.levels.push(l);use(skin,D,known[f.kind].bag,bag,{uHealth:f.health,uGlow:f.glow,uCharge:f.charge,uOwn:O.t,uOwnVP:O.vp,uTexel:1.3/SZ,uFlip:mirror?1:0});mesh(body(f.kind,l),true,f.bare,f.wrap)}
      gl.bindVertexArray(null)}}
  if(sliced)for(const k of kinds){yield 'body';body(k,2)}
  return flesh
}
export {MAT,plates}

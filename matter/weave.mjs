import {heartTurned,sky as sky_} from '../fight/turnback.mjs'
import {watch} from '../fight/gaze/law.mjs'
import {paintFleet} from '../fight/games/harbor/metal.mjs'
import {paint as dragonPaint} from '../fight/dragon/draw.mjs'
// The same fight, seen closer. Same calls as makeView in ../fight/view.mjs, and a dial.
// At 0 it is that picture, untouched. Above 0 a ray walks into every block and asks what is really there.
// It draws what it is given and decides nothing.
//
// Rule: the daylight, the camera's gain, and the air are the first picture's own (../fight/outdoors.mjs).
// They are worked out once and by one law, so nothing changes its light when one picture gives way to the other.
// Rule: it gets ready behind the first picture, one small step after each look, and takes over when it is whole. Nobody waits for it.
import {makeView as firstView,inAir,look,AFAR,hues,facesOf,qmul,turnq,spin,unit,cross,sub,dot,wings,blackSun} from '../fight/view.mjs'
import {sunk} from '../fight/wet.mjs'
import {look as clearLook,through as clearThrough} from '../fight/clear.mjs'
import {quadVS as skyVS,skyFS,layFS,airVS,airFS,shellVS,shellFS,sheetVS,sheetFS,downFS,upFS,airAlong} from '../fight/light.mjs'
import {X,Y,Z,PAINTS} from '../fight/city.mjs'
import {worlds,heart,height,shadow4,cell24} from '../fight/voyage.mjs'
import {seen as layerSeen,townSeen} from '../fight/layers.mjs'
import {planetOf,alongWith,litSea} from '../fight/planet/planet.glsl.mjs'
import {leant} from '../fight/layers.gate.mjs'
import {dice} from '../fight/build.mjs'
import {fronts} from '../fight/clearing.mjs'
import {near as closeBy} from '../fight/size.view.mjs'
import {makeMaps,growMaps,growGlow,GX,GY,GZ} from './weave/maps.mjs'
import {makeJobs} from './little.mjs'
import {growPast} from './matter.past.mjs'
import {quadVS,nilFS,hullVS,hullFS,boxVS,cityFS,thingFS,lightFS,steadyFS,copyFS} from './weave/pass.mjs'
import {makePuppet,WORDS,BYTES} from './weave/body.mjs'
import {weights,TOP} from './weave/dial.mjs'
import {makeMeshes,folkVS,folkFS,brokeVS,brokeFS} from './weave/mesh.mjs'
import {FALL,fallVS,fallFS} from './weave/fall.mjs'
import {LOOSE,looseVS,looseFS} from './weave/loose.mjs'
import {rubble as makeRubble} from './shard.mjs'
import {make as makePast} from './matter.mjs'
import {makeSmoke} from './weave/breath.mjs'
export {inAir,look,AFAR,hues,facesOf,qmul,turnq,spin,unit,cross,sub,dot,wings,blackSun,makePuppet,TOP}
const {sin,cos,tan,hypot,sqrt,max,min,floor,PI,exp}=Math,CH=16,N=.35,THINGS=26000,AIRS=7000
const mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t),halton=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=floor(i/b)}return r}

// The light of the nearest world where the eye is, worked out as the first picture works it out.
function lightAt(eye,star=heart.at){
  const order=[0,1,2,3].sort((a,b)=>height(worlds[b],eye)-height(worlds[a],eye)),near=worlds[order[3]],hn=max(.6,height(near,eye)),hv=sub(star,eye),sun=unit(hv),upn=unit(sub(eye,near.at))
  const tilt=dot(sun,upn),sl=[sqrt(max(0,1-tilt*tilt)),tilt,0],ask=d=>airAlong(near,hn,d,sl),low=.05
  const zen=ask([0,1,0]),horA=ask([sqrt(1-low*low),low,0]),horB=ask([-sqrt(1-low*low),low,0]),gnd=near.sea.map((x,k)=>(x*1.4+zen[k]*.12)*max(.05,min(1,tilt*2+.4))),lit=max(0,min(1,(tilt+.1)/.32)),warm=max(0,min(1,(tilt-.05)/.7)),sunCol=mix(near.glow,[1,.94,.84],warm*warm*(3-2*warm)).map(x=>x*3.3*lit)
  return {order,near,hv,sun,tilt,zen,horA,horB,gnd,lit,sunCol,sky:zen.map((v,k)=>v*.7+horA[k]*.2+horB[k]*.2)}
}
// over: a first picture that is already up. spare: how many milliseconds after each look go into getting ready. light: whether the costly bounced light is wanted.
import {skinOf,drawSkin} from './weave/skin.mjs'
export function makeView(canvas,{phone=false,scale=1,rung=TOP,count=globalThis.weaveCount===true,over=null,spare=5,light:lights=true}={}){
  const old=over??firstView(canvas,{phone,scale}),gl=old.gl;let w=weights(0)
  gl.getExtension('EXT_color_buffer_float')
  // --- programs
  const make=(vs,fs,name)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,name,u:null}}
  const SAMP=new Set([gl.SAMPLER_2D,gl.SAMPLER_2D_SHADOW,gl.SAMPLER_3D,gl.UNSIGNED_INT_SAMPLER_2D,gl.UNSIGNED_INT_SAMPLER_3D]),D3=new Set([gl.SAMPLER_3D,gl.UNSIGNED_INT_SAMPLER_3D])
  // Rule: the card builds these on its own time. Until every one is done the first picture goes on being shown, so the fight never waits for its paint.
  const beside=gl.getExtension('KHR_parallel_shader_compile'),brewing=o=>!!beside&&!hurry&&!gl.getProgramParameter(o.p,beside.COMPLETION_STATUS_KHR);let S=null,hurry=false
  const TEXTS={sky:()=>[skyVS,skyFS,'sky'],lay:()=>[skyVS,layFS,'lay'],hull:()=>[hullVS,hullFS,'hull'],hullD:()=>[hullVS,nilFS,'hull shadow'],thingD:()=>[boxVS,nilFS,'thing shadow'],city:()=>[quadVS,cityFS({count}),'city'],thing:()=>[boxVS,thingFS,'thing'],fall:()=>[fallVS,fallFS,'fall'],fallD:()=>[fallVS,nilFS,'fall shadow'],loose:()=>[looseVS,looseFS({count}),'loose'],folk:()=>[folkVS,folkFS(phone),'folk'],folkD:()=>[folkVS,nilFS,'folk shadow'],broke:()=>[brokeVS,brokeFS,'broke'],brokeD:()=>[brokeVS,nilFS,'broke shadow'],light:()=>[quadVS,leant(lightFS({phone,count})),'light'],steady:()=>[quadVS,steadyFS,'steady'],copy:()=>[quadVS,copyFS,'copy'],air:()=>[airVS,airFS,'air'],shell:()=>[shellVS,shellFS,'shell'],sheet:()=>[sheetVS,sheetFS,'sheet'],down:()=>[skyVS,downFS,'down'],up:()=>[skyVS,upFS,'up'],last:()=>[skyVS,old.lens,'last']}
  function check(o){
    if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){const logs=gl.getAttachedShaders(o.p).map(s=>gl.getShaderInfoLog(s)).join('\n');throw new Error(o.name+': '+gl.getProgramInfoLog(o.p)+'\n'+logs)}
    o.u={};const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);let unit_=0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i);o.u[a.name.replace('[0]','')]={at:gl.getUniformLocation(o.p,a.name),type:a.type,unit:SAMP.has(a.type)?unit_++:-1}}
    // Every picture a program reads has its own place from the start, so one that is not there yet never sits on another's.
    gl.useProgram(o.p);for(const u of Object.values(o.u))if(u.unit>=0)gl.uniform1i(u.at,u.unit)}
  function* growPrograms(){const P={};for(const k in TEXTS){yield;P[k]=make(...TEXTS[k]())}while(Object.values(P).some(brewing))yield true;for(const o of Object.values(P)){yield;check(o)}return P}
  const set={[gl.FLOAT]:(l,v)=>typeof v==='number'?gl.uniform1f(l,v):gl.uniform1fv(l,v),[gl.FLOAT_VEC2]:(l,v)=>gl.uniform2fv(l,v),[gl.FLOAT_VEC3]:(l,v)=>gl.uniform3fv(l,v),[gl.FLOAT_VEC4]:(l,v)=>gl.uniform4fv(l,v),[gl.FLOAT_MAT4]:(l,v)=>gl.uniformMatrix4fv(l,false,v),[gl.INT]:(l,v)=>gl.uniform1i(l,v),[gl.INT_VEC4]:(l,v)=>gl.uniform4iv(l,v),[gl.UNSIGNED_INT_VEC4]:(l,v)=>gl.uniform4uiv(l,v)}
  const use=(o,...bags)=>{gl.useProgram(o.p);for(const b of bags)for(const k in b){const u=o.u[k];if(!u)continue;if(u.unit>=0){gl.activeTexture(gl.TEXTURE0+u.unit);gl.bindTexture(D3.has(u.type)?gl.TEXTURE_3D:gl.TEXTURE_2D,b[k]);gl.uniform1i(u.at,u.unit)}else set[u.type](u.at,b[k])}}
  const nothing=gl.createVertexArray(),quad=()=>{gl.bindVertexArray(nothing);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  // --- pictures
  const tex=(w,h,inside,format,type,data=null,filter=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,inside,w,h,0,format,type,data);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
  const box=(w,h,d,inside,filter,levels=1)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_3D,t);gl.texStorage3D(gl.TEXTURE_3D,levels,inside,w,h,d);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,levels>1?gl.LINEAR_MIPMAP_LINEAR:filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_3D,k,v);return t}
  const frameOf=(color,depth)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(color)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);if(depth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);return f}
  const SH=phone?1024:2048;let K=null // what stays: colours, noise, shadow, the city
  function* growKeep(){
    const mat=new Float32Array(PAINTS*2*4);for(const [id,v] of Object.entries(look)){mat.set(v.slice(0,4),id*4);mat.set(v.slice(4,8),(+id+PAINTS)*4)}
    const n=256,d=new Uint8Array(n*n*4),r=dice(77);for(let c=0;c<4;c++){const sum=new Float32Array(n*n);let a=.5,all=0;for(let f=c===2?16:c===1?6:4;f<=128;f*=2){yield;const g=Float32Array.from({length:f*f},r);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x*f/n,v=y*f/n,i=floor(u),j=floor(v),s=Math.pow((u-i),2)*(3-2*(u-i)),t=Math.pow((v-j),2)*(3-2*(v-j)),i1=(i+1)%f,j1=(j+1)%f,q=(g[i+j*f]*(1-s)+g[i1+j*f]*s)*(1-t)+(g[i+j1*f]*(1-s)+g[i1+j1*f]*s)*t;sum[x+y*n]+=a*(c===1?1-Math.abs(q*2-1):q)}all+=a;a*=.52}for(let i=0;i<n*n;i++)d[i*4+c]=max(0,min(255,((sum[i]/all-.5)*(c===2?1.35:1.7)+.5)*255))}
    const noise=tex(n,n,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,d,gl.LINEAR,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    const shade=tex(SH,SH,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);const shadeF=frameOf(null,shade);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)
    yield;return {mat:tex(PAINTS,2,gl.RGBA32F,gl.RGBA,gl.FLOAT,mat,gl.NEAREST),noise,shade,shadeF,near:box(X,Z,Y,gl.R32UI,gl.NEAREST),state:box(X,Z,Y,gl.R8UI,gl.NEAREST),glow:box(GX,GZ,GY,gl.RGBA16F,gl.LINEAR,5),lots:tex(12,33,gl.RGBA32F,gl.RGBA,gl.FLOAT,null,gl.NEAREST)}
  }
  // --- the size of the picture: the same sum as the first one, so the two are always the same picture
  let W=0,H=0,T=null,wide=old.scale
  function size(){
    const dpr=min(globalThis.devicePixelRatio||1,phone?1.6:2),cap=(phone?1.15e6:2.5e6)*part;let a=canvas.clientWidth*dpr*wide,b=canvas.clientHeight*dpr*wide;const k=min(1,sqrt(cap/max(1,a*b)));a=max(2,floor(a*k));b=max(2,floor(b*k));if(twin>1){const units=twin===3?20:Math.max(1,Math.floor(Math.min(60,canvas.width/16,canvas.height/9)));a=16*units;b=9*units}if(T&&a===W&&b===H&&(twin>1||canvas.width===a&&canvas.height===b))return
    drop();W=a;H=b;if(twin<2){if(canvas.width!==a)canvas.width=a;if(canvas.height!==b)canvas.height=b}
    const all=[],frames=[],T2=(w,h,kind)=>{const t=kind==='deep'?tex(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,gl.NEAREST):kind==='facts'?tex(w,h,gl.RGBA32UI,gl.RGBA_INTEGER,gl.UNSIGNED_INT,null,gl.NEAREST):kind==='bit'?tex(w,h,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,null,gl.NEAREST):tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT);all.push(t);return t},F=(a,b)=>{const f=frameOf(a,b);frames.push(f);return f}
    const set_=(w,h)=>{const side=T2(w,h,'bit'),start=T2(w,h,'deep'),deep=T2(w,h,'deep'),facts=T2(w,h,'facts'),flat=T2(w,h);return {w,h,side,start,deep,facts,flat,sideF:F(side,start),factsF:F(facts,deep),flatF:F(flat,deep),lightF:F(flat)}}
    const main=set_(a,b),mir=set_(max(1,a>>1),max(1,b>>1)),sky=T2(a,b),hist=[T2(a,b),T2(a,b)],bloom=[];for(let i=0,p=a>>1,q=b>>1;i<(phone?5:6);i++,p>>=1,q>>=1){const t=T2(max(1,p),max(1,q));bloom.push({t,f:F(t),w:max(1,p),h:max(1,q)})}
    T={all,frames,main,mir,sky,skyF:F(sky),hist,histF:hist.map(t=>F(t)),bloom};was=null
  }
  function drop(){if(!T)return;for(const t of T.all)gl.deleteTexture(t);for(const f of T.frames)gl.deleteFramebuffer(f);T=null}
  // --- cities: what the light needs to know, for each world, made once and mended as blocks break
  const maps=new Map(),wait=new Map(),glows=new Map();let shown=null,glowed=null
  const mapOf=grid=>{let m=maps.get(grid);if(!m){m=makeMaps(grid.cells);maps.set(grid,m);wait.set(grid,new Set())}return m}
  function send(t,data,format,type,b){gl.bindTexture(gl.TEXTURE_3D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);if(b){gl.pixelStorei(gl.UNPACK_ROW_LENGTH,b.sx);gl.pixelStorei(gl.UNPACK_IMAGE_HEIGHT,b.sz);gl.pixelStorei(gl.UNPACK_SKIP_PIXELS,b.x0);gl.pixelStorei(gl.UNPACK_SKIP_ROWS,b.z0);gl.pixelStorei(gl.UNPACK_SKIP_IMAGES,b.y0)
      gl.texSubImage3D(gl.TEXTURE_3D,0,b.x0,b.z0,b.y0,b.x1-b.x0+1,b.z1-b.z0+1,b.y1-b.y0+1,format,type,data);for(const k of [gl.UNPACK_ROW_LENGTH,gl.UNPACK_IMAGE_HEIGHT,gl.UNPACK_SKIP_PIXELS,gl.UNPACK_SKIP_ROWS,gl.UNPACK_SKIP_IMAGES])gl.pixelStorei(k,0)}}
  const whole={x0:0,x1:X-1,y0:0,y1:Y-1,z0:0,z1:Z-1,sx:X,sz:Z},sendLots=m=>{gl.bindTexture(gl.TEXTURE_2D,K.lots);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,12,33,gl.RGBA,gl.FLOAT,m.lots)}
  let glowAge=0
  function sendGlow(g,b){gl.activeTexture(gl.TEXTURE0);send(K.glow,g.data,gl.RGBA,gl.FLOAT,{...(b??{x0:0,x1:GX-1,y0:0,y1:GY-1,z0:0,z1:GZ-1}),sx:GX,sz:GZ});gl.generateMipmap(gl.TEXTURE_3D)}
  function city(grid,e){ // the pictures of the one city in view
    const m=mapOf(grid),list=wait.get(grid);let b=null;if(list?.size){b=m.change(list);list.clear()}gl.activeTexture(gl.TEXTURE0)
    if(shown!==grid){send(K.near,m.near,gl.RED_INTEGER,gl.UNSIGNED_INT,whole);send(K.state,m.out,gl.RED_INTEGER,gl.UNSIGNED_BYTE,whole);sendLots(m);shown=grid}
    else if(b){const c={...b,sx:X,sz:Z};send(K.near,m.near,gl.RED_INTEGER,gl.UNSIGNED_INT,c);send(K.state,m.out,gl.RED_INTEGER,gl.UNSIGNED_BYTE,c);sendLots(m)}
    const l=glows.get(grid),r=b&&l.g.change(b);if(glowed!==l){sendGlow(l.g);glowed=l;glowAge=0}else if(r)sendGlow(l.g,{x0:r[0],x1:r[1],y0:r[2],y1:r[3],z0:r[4],z1:r[5]})
    if(l.key!==keyOf(e)&&glowAge>240&&!jobs.has('glow',grid))askGlow(grid,e) // the star has moved on: the next one is made beside this one
    glowAge++;return m
  }
  // What rain, sun, hands and fire have done to each city, from the matter law. It is asked after every step, because a fight forgets its events at the next.
  let star=heart.at;const pasts=new Map(),still={events:[],tick:0};let rain=0,soaked=0,soak=0;function past(grid,seconds=0){let p=pasts.get(grid);if(!p)pasts.set(grid,p=makePast(gl,{phone}));gl.activeTexture(gl.TEXTURE0);const s=fight?.(),of=s?.grid===grid?s:{...still,grid};p.step(of,{rain,seconds});return p}
  const out=old.outdoors,smoke=makeSmoke() // the light that has bounced, the camera that opens for it, and what is between things
  // --- getting ready, one small step at a time. Each city's work starts from the stones as they stand and is told at the end what broke meanwhile.
  const jobs=makeJobs(),known=new Map(),keyOf=e=>[...e.sun,...e.sunCol].map(v=>v.toFixed(2)).join(),above=W=>[W.top[0],W.top[1]+60,W.top[2]]
  let level=lights?2:1,lightUp=0,up=false,place=null,failed=''
  const wantsLight=()=>level===2&&rung>3,whole_=grid=>!!S&&!!K&&(!grid||maps.has(grid)&&glows.has(grid)&&pasts.has(grid))
  const box_=list=>{let b=null;for(const i of list){const x=i%X,z=floor(i/X)%Z,y=floor(i/(X*Z));b??={x0:X,x1:0,y0:Y,y1:0,z0:Z,z1:0};b.x0=max(0,min(b.x0,x-1));b.x1=min(X-1,max(b.x1,x+1));b.y0=max(0,min(b.y0,y-1));b.y1=min(Y-1,max(b.y1,y+1));b.z0=max(0,min(b.z0,z-1));b.z1=min(Z-1,max(b.z1,z+1))}return b}
  const ask=(name,of,job,done)=>{if(!jobs.has(name,of))jobs.add(name,of,job(),done)}
  const askGlow=(grid,e)=>ask('glow',grid,()=>growGlow(grid.cells,look,e.sun,e.sunCol,e.sky),(g,heard)=>{const b=box_(heard);if(b)g.change(b);glows.set(grid,{g,key:keyOf(e)})})
  // What is still missing for this place. The light is not on this list: it is made for the first picture, on its own thread. eye: where it will be seen from.
  function want(grid,eye){
    if(!S)ask('programs',null,growPrograms,P=>{S=P});if(!K)ask('keep',null,growKeep,k=>{K=k})
    if(grid){const W=worlds[known.get(grid)];if(!maps.has(grid))ask('maps',grid,()=>growMaps(grid.cells),(m,heard)=>{maps.set(grid,m);wait.set(grid,heard)});if(!glows.has(grid))askGlow(grid,lightAt(eye??above(W)));if(!pasts.has(grid))ask('past',grid,()=>growPast({cells:grid.cells}),p=>{pasts.set(grid,makePast(gl,{phone,past:p}))})}
  }
  // Rule: no wall is shown in a poorer light than the first picture gives it, so this one waits for the light too.
  const done=grid=>whole_(grid)&&(!wantsLight()||!grid||out.lit(grid)),other=()=>[...known.keys()].find(g=>!whole_(g))
  // A card that cannot do this still shows the fight: the first picture carries on alone.
  const safely=f=>{try{f()}catch(e){jobs.drop();failed='weave '+e.message;rung=0;stand();console.error('weave stays at rung 0:',failed)}}
  const tend=(grid,eye)=>safely(()=>{want(grid,eye);if(whole_(grid)&&!jobs.length){const g=other();if(g)want(g)}if(jobs.length)jobs.spend(up?min(spare,2.5):spare,grid)})
  // --- people and broken things: triangles, from the flesh law and the shard law
  let aside=null // where somebody stands who is left out of the picture (the looking glass), but not out of its shadows
  const meshes=makeMeshes(gl,{phone,flesh:old.flesh}),one=new Uint8Array(1);let rubble=null,rubbled=null,fight=null
  const breaking=()=>w[6]>=.5&&!!fight?.()
  // Pieces are followed from the moment they break, at every rung, so a hand on the dial mid-fall finds them where they are.
  let worn_=false,hid=false;function follow({eye,fov,city:i,grid,time}){const s=fight?.();if(!s||s.grid!==grid||!worlds[i])return
    if(rubbled!==s){rubble=makeRubble(phone?{most:4000,quick:160}:{});rubbled=s}
    rubble.step(s,{eye:sub(eye,worlds[i].top),perRadian:(canvas.clientHeight||canvas.height||1)/2/tan(fov/2)*(phone?.6:1)})}
  // Hides whole blocks whose pieces lie there.
  function broken(grid){gl.activeTexture(gl.TEXTURE0);meshes.shards.update(rubble,grid);hide(grid,rubble.lying);hid=true}
  const none=new Map();function hide(grid,set){const m=mapOf(grid),t=m.lay(set);if(!t.length||shown!==grid)return;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_3D,K.state);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);for(const i of t){one[0]=m.out[i];gl.texSubImage3D(gl.TEXTURE_3D,0,i%X,floor(i/X)%Z,floor(i/(X*Z)),1,1,1,gl.RED_INTEGER,gl.UNSIGNED_BYTE,one)}sendLots(m)}
  // --- moving things
  const tb=new ArrayBuffer(THINGS*BYTES),tf=new Float32Array(tb),tu=new Uint32Array(tb),thingBuf=gl.createBuffer(),thingVao=gl.createVertexArray();let things=0
  gl.bindVertexArray(thingVao);gl.bindBuffer(gl.ARRAY_BUFFER,thingBuf);gl.bufferData(gl.ARRAY_BUFFER,tb.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);if(i<4)gl.vertexAttribPointer(i,4,gl.FLOAT,false,BYTES,i*16);else gl.vertexAttribIPointer(i,4,gl.UNSIGNED_BYTE,BYTES,64)}gl.bindVertexArray(null)
  function thing(x,y,z,sx,sy,sz,a,b,c,d,tx,tz,lean,id,heat,hash,flag,slab){if(things>=THINGS)return;const j=things++*WORDS;tf[j]=x;tf[j+1]=y;tf[j+2]=z;tf[j+3]=lean;tf[j+4]=a;tf[j+5]=b;tf[j+6]=c;tf[j+7]=d;tf[j+8]=sx;tf[j+9]=sy;tf[j+10]=sz;tf[j+11]=slab;tf[j+12]=tx;tf[j+13]=tz;tf[j+14]=0;tf[j+15]=0;tu[j+16]=id|min(255,max(0,heat|0))<<8|(hash&255)<<16|flag<<24}
  const af=new Float32Array(AIRS*12),airBuf=gl.createBuffer(),airVao=gl.createVertexArray();let airs=0,shells=[],sheets=[]
  gl.bindVertexArray(airVao);gl.bindBuffer(gl.ARRAY_BUFFER,airBuf);gl.bufferData(gl.ARRAY_BUFFER,af.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16)}gl.bindVertexArray(null)
  // pieces of buildings on their way down. The picture is told them one block at a time, in the law's own order, so each can be asked where it was built.
  const falls=new Float32Array(THINGS*FALL),fallBuf=gl.createBuffer(),fallVao=gl.createVertexArray();let fallen=0,told=null
  gl.bindVertexArray(fallVao);gl.bindBuffer(gl.ARRAY_BUFFER,fallBuf);gl.bufferData(gl.ARRAY_BUFFER,falls.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);gl.vertexAttribPointer(i,4,gl.FLOAT,false,FALL*4,i*16)}gl.bindVertexArray(null)
  // the blocks no plan explains, for the form law's shapes: where each one is, and its word
  const looseBuf=gl.createBuffer(),looseVao=gl.createVertexArray(),looseAt=new Uint32Array(LOOSE*2);let alone=0
  gl.bindVertexArray(looseVao);gl.bindBuffer(gl.ARRAY_BUFFER,looseBuf);gl.bufferData(gl.ARRAY_BUFFER,looseAt.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribDivisor(0,1);gl.vertexAttribIPointer(0,2,gl.UNSIGNED_INT,8,0);gl.bindVertexArray(null)
  function gather(m){alone=0;if(w[2]<.5||!m||m.loose.size>LOOSE)return;for(const i of m.loose)if(m.out[i]===3){looseAt[alone*2]=i;looseAt[alone++*2+1]=m.near[i]}if(alone){gl.bindBuffer(gl.ARRAY_BUFFER,looseBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,looseAt,0,alone*2)}}
  const near6=[1,-1,X*Z,-X*Z,X,-X];let mark=null,round_=0
  function tell(s){mark??=new Uint32Array(X*Y*Z);const list=[],edge=[],m=maps.get(s.grid);for(const q of s.slabs){round_++;for(const b of q.blocks)mark[b.home]=round_;for(const b of q.blocks){let e=0;if(m)for(let k=0;k<6;k++){const i=b.home+near6[k];if(m.was[i]&&mark[i]!==round_)e|=1<<k}list.push(b);edge.push(e)}}return {at:0,list,edge}}
  function falling(x,y,z,size,a,b,c,d,id,hash){const s=fight();told??=tell(s);const n=told.at++,e=told.list[n];if(!e||e.home>>3!==hash||fallen>=THINGS)return false;const m=maps.get(s.grid),j=fallen++*FALL;falls[j+10]=told.edge[n];falls[j+11]=size/2;falls[j]=x;falls[j+1]=y;falls[j+2]=z;falls[j+3]=e.home;falls[j+4]=a;falls[j+5]=b;falls[j+6]=c;falls[j+7]=d;falls[j+8]=id;falls[j+9]=m?.state[e.home]===2?1:0;return true}
  const mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
  // Two pictures of one moment, as in the first picture (fight/view.mjs).
  const twins=[null,null];let twin=0,part=1
  function lose(index=1-twin){const k=twins[index]?.T;twins[index]=null;if(!k)return;for(const t of k.all)gl.deleteTexture(t);for(const f of k.frames)gl.deleteFramebuffer(f)}
  function picture(n){old.picture?.(n);if(n===twin)return;twins[twin]={W,H,T,was,wasEye,wasAt,turn,first,project,light};const k=twins[twin=n];twins[n]=null
    if(k)({W,H,T,was,wasEye,wasAt,turn,first,project,light}=k);else{W=H=0;T=was=wasEye=wasAt=null;first=true}}
  function share(k){part=k;old.share?.(k);if(k===1){picture(0);lose()}}
  let was=null,wasEye=null,wasAt=null,turn=0,ready=0,last=null,project=null,light=null,stats={},first=true,held=0
  // The page opens on blocks. When the rest is built, the same fight climbs from there to where the dial stands.
  let lift=0,went=0,then=0;const CLIMB=2600,calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,clock=()=>globalThis.performance?.now()??0
  const turn_=next=>{if(!!next[0]!==!!w[0]){if(T){drop();W=H=0}lose();first=true}w=next;view.rungs=w},aim=()=>turn_(weights(max(1e-3,rung*lift),{light:lightUp}))
  // The first picture is the one on the screen.
  function stand(){up=false;went=then=lift=lightUp=0;if(!w[0])turn_(weights(0))}
  function rise(){up=true;const now=clock(),dt=then?min(50,now-then):0;then=now
    if(lift<1){went+=dt;const k=hurry||calm()?1:min(1,went/CLIMB);lift=k*k*(3-2*k)} // a slow frame does not skip any of it
    const to=wantsLight()?1:0;if(to!==lightUp){first=true;lightUp=to}aim()}
  const first_=()=>w[0]||!W // is the picture on the screen still the first one?
  // The city near enough to be seen from here, if there is one.
  function placeOf(o){const c=o.city??-1,W=c>=0?worlds[c]:null;if(!o.grid||!W||W.post)return null;if(known.get(o.grid)!==c){known.set(o.grid,c);glows.delete(o.grid)}return hypot(...sub(W.top,o.eye))<16000?o.grid:null}
  const view={gl,look,old,rungs:w,get smooth(){return old.smooth},set smooth(v){old.smooth=v},get avenue(){return old.avenue??null},set avenue(v){old.avenue=v},paint:old.paint,outdoors:out,passing:old.passing,lens:old.lens,
    // The flesh law's bodies are handed over here, once a look, to both pictures: either may be the one on the screen. ready() is false until the first of them has grown.
    // ease: the simpler skin, which only the first picture ever needs.
    flesh:{get aside(){return aside},set aside(v){if(old.flesh)old.flesh.aside=v;aside=v},set form(v){if(old.flesh)old.flesh.form=v;meshes.form=v},get tier(){return old.flesh?.tier},begin(){old.flesh?.begin()},ease(on){old.flesh?.ease(on)},put(p){old.flesh?.put(p);meshes.put(p)},ready:kind=>w[5]>=.5&&(meshes.ready(kind)||(meshes.ask(kind,2),false))},
    // Where the fight can be read (never written), so that what breaks can break the way its stuff breaks.
    watch(f){fight=f},
    cube(x,y,z,s,a,b,c,d,id,heat=0,hash=128,flag=0,piece=false){piece=piece===true||s===2;if(old.cube(x,y,z,s,a,b,c,d,id,heat,hash,flag)===true)return;const far=flag&AFAR;if(!far&&!(flag&12)&&breaking()&&(piece?falling(x,y,z,s,a,b,c,d,id,hash):s!==.23))return;thing(x,y,z,s,s,s,a,b,c,d,1,1,0,id,heat,hash,flag,far||piece&&!(flag&12)?1:0)},
    // One tapered plate of a fighter: middle, sides, turn, how far the top is drawn in, how far it leans.
    box(x,y,z,sx,sy,sz,a,b,c,d,tx,tz,lean,id,heat=0,hash=128,flag=0){thing(x,y,z,sx,sy,sz,a,b,c,d,tx,tz,lean,id,heat,hash,flag|8,0)},
    glow(a,b,q,kind,r,g,l,o=0){old.glow(a,b,q,kind,r,g,l,o);if(airs>=AIRS)return;if(kind===2&&w[4]>=.5&&out.airy){const s=fight?.();if(s&&smoke.mine(s.grid,a))return}const j=airs++*12;af[j]=a[0];af[j+1]=a[1];af[j+2]=a[2];af[j+3]=q;af[j+4]=b[0];af[j+5]=b[1];af[j+6]=b[2];af[j+7]=kind;af[j+8]=r;af[j+9]=g;af[j+10]=l;af[j+11]=o},
    shell(at,size,color,strength,cone=0,axis=[0,1,0]){old.shell(at,size,color,strength,cone,axis);if(shells.length<14)shells.push({at,size,color,strength,cone,axis})},
    sheet(q){old.sheet(q);if(sheets.length<6)sheets.push(q)}, // where two beams meet, as in the first picture
    begin(){old.begin();meshes.begin();things=0;fallen=0;told=null;airs=0;shells=[];sheets=[]},
    mark(grid,dirty){const s=wait.get(grid);if(s)for(const i of dirty)s.add(i);jobs.hear(grid,dirty);if(pasts.has(grid))past(grid);old.mark(grid,dirty)},
    // The light of a city, what its smoke is made of, and all of its light at once for a still: the first picture keeps them.
    dawn(grid,where){old.dawn(grid,where)},feed(grid,events,now){smoke.hear(grid,events,now);old.feed(grid,events,now)},airClouds(grid){return old.airClouds?.(grid)??[]},settle(grid){return old.settle(grid)},
    // where: which world this city stands on. Without a word it is the next one.
    work(grid,most,where){if(most>=1e9){known.set(grid,where??known.get(grid)??known.size);old.dawn(grid,known.get(grid))}return old.work(grid,most)},
    // The structure around the star: the first picture's own sum, handed to both pictures.
    crown(eye,origin,time,level_=null){const p=shadow4(time),k=heart.size/1.62,at=p.map(v=>level_?level_.home([0,1,2].map(i=>heart.at[i]+v[i]*k-level_.eye[i])).map((x,i)=>x+eye[i]-origin[i]):[0,1,2].map(i=>heart.at[i]-origin[i]+v[i]*k)),far=hypot(...sub(heart.at,eye))
      for(const [i,j] of cell24.edges){const w=(p[i][3]+p[j][3])*.5,t=(w+1)/2,near=1.1+.9*t,g=[1.5*t+.35,.62*t+.42,.30*t+1.35*(1-t)].map(x=>x*(.38+.75*t));view.glow(at[i],at[j],58*near,4,...g)}
      for(let i=0;i<24;i++){const t=(p[i][3]+1)/2;view.glow(at[i],at[i],210+190*t,0,2.6*t+.5,1.3*t+.6,.7*t+1.6*(1-t))}
      return far},
    // Weather for the picture only: millimetres an hour, and how many seconds it has already been falling. No law hears of it.
    // The same wall at another hour, for a still. The game's own star never moves, and null gives it back.
    setSun(way,at=0){if(way&&!(way.length===3&&way.every(Number.isFinite)&&hypot(...way)>1e-6))throw new RangeError('which way the sun is');star=way?worlds[at].top.map((v,k)=>v+unit(way)[k]*hypot(...sub(heart.at,worlds[at].top))):heart.at;first=true},
    get rain(){return rain},setRain(mm,already=0){if(!(mm>=0&&mm<=400&&already>=0&&already<=3600))throw new RangeError('rain in millimetres an hour, 0 to 400');rain=mm;soak=already;first=true},
    setScale(s){wide=s;old.setScale(s)},picture,share,dropBroadcast(){lose(2);old.dropBroadcast?.()},dropSide(){lose(3);old.dropSide?.()},get scale(){return wide},get size(){return first_()?old.size:[W,H]},get faces(){return old.faces},
    get project(){return first_()?old.project:project},get light(){return first_()?old.light:light},get stats(){return first_()?old.stats:stats},
    get peek(){return {K,T,S,maps,light:out.light,wait,shown,glow:glows.get(shown)?.g,W,H,last,meshes,rubble}}, // for the still camera and the tests
    // closer: is everything there for the place we look at? busy: is anything still being made? moving: is one picture turning into the other?
    get closer(){return rung>0&&!failed&&done(place)},get busy(){return jobs.length>0},get moving(){return up&&lift<1},
    // finish(): wait here for the programs, and from now on for everything. For stills and tests.
    finish(){hurry=true;safely(()=>{want(null);jobs.finish()});if(!failed&&rung){lift=1;lightUp=wantsLight()?1:0;aim()}return !!S&&!failed},
    // 0 the first picture, 1 the closer one with plain light, 2 with the light that has bounced. The page asks for what the machine can hold.
    get look_(){return level},setLook(k){if(k!==0&&k!==1&&k!==2)throw new RangeError('look: 0, 1 or 2');level=k;if(!k){stand();rubbled=null}},
    get failed(){return failed},get dial(){return rung},setDial(x){if(failed)x=0;weights(x);rung=x;first=true;if(!x)stand();else if(up||hurry&&S&&level)aim()},
    draw(o){last=o;if(o.grid?.district){stand();old.draw(o);return}place=placeOf(o);if(!rung||worlds[o.city]?.post){if(S&&level)follow(o);stand();old.draw(o);return}
      if(hurry)safely(()=>{want(place,o.eye);if(!whole_(place))jobs.finish()})
      if(S&&level)follow(o)
      if(level&&rung&&done(place)){rise();draw(o)}else{stand();old.draw(o)}
      if(!hurry&&rung)tend(place,o.eye)},
    // Look at the same moment n more times. A still picture gathers them all.
    again(n=8){if(!last)return;if(last.grid?.district){old.draw(last);return}if(!hurry||!up){view.finish();view.draw(last)}if(w[0]){old.draw(last);return}held=1;for(let i=0;i<n;i++){held=i+1;draw(last)}held=0}
  }
  function draw({harbor=null,eye,f,r,door=null,roll=0,fov,time,city:where=-1,grid=null,base=null,lamps=[],waves=[],wells=[],dust=[],go=[0,0,1],beta=0,blur=1,kick=0,dim=1,expo=1,cut=false,see=[],tints=hues,folk=see.map(v=>v.at),clearFolk=folk,air:wind=time,calm:gentle=false,crisp=false,inside=false}){
    size();const level_=inside&&where>=0&&worlds[where]?layerSeen(worlds[where],eye):null,eyeT=alongWith(level_?level_.eye:eye,worlds),home_=v=>level_?level_.home(v):v,out_=v=>level_?level_.out(v):v,bends=on=>gl.worldBend?.set?.(on&&level_?level_.bend:0,level_?.mid);bends(true)
    const asp=W/H,Pb=1/tan(fov/2),Pa=Pb/asp,u0=cross(r,f),c=cos(roll),s=sin(roll),R=r.map((x,k)=>x*c+u0[k]*s),U=u0.map((x,k)=>x*c-r[k]*s)
    const lens_=(R,U,f)=>mul([Pa,0,0,0,0,Pb,0,0,0,0,-1,-1,0,0,-2*N,0],[R[0],U[0],-f[0],0,R[1],U[1],-f[1],0,R[2],U[2],-f[2],0,0,0,0,1]),VP=lens_(R,U,f),pix=2/Pb/H
    // the near world's own air and light, worked out as the first picture works them out
    const e0=lightAt(eyeT,star),e=sky_.turn?lightAt(eyeT,heartTurned({at:star},eyeT,e0.near.at,sky_.turn).at):e0,{order,near,hv,tilt,zen,horA,horB,gnd,lit,sunCol}=e,sun=home_(e.sun)
    const E={uSun:sun,uSunCol:sunCol,uZen:zen,uHorA:horA,uHorB:horB,uGnd:gnd,uDay:lit}
    const Ww=where>=0?worlds[where]:null,off=Ww?sub(Ww.top,eye):[0,0,0],far=hypot(...off),show=!!grid&&!!Ww&&far<16000,apart=!!base&&!(Ww&&base.every((v,k)=>v===Ww.top[k])),offB=apart?sub(base,eye):off
    const town=level_?townSeen(Ww,eye):null,turn_=v=>town?town.out(v):v,offT=town?sub(Ww.top,town.eye):off,fT=turn_(f),RT=turn_(R),UT=turn_(U),VPT=town?lens_(RT,UT,fT):VP,sunT=turn_(sun)
    if(show){city(grid,e0);if(soak&&fight?.()?.grid===grid){past(grid,soak);soak=0}}
    const aged=show&&w[3]>0&&held<2?past(grid,held||soaked===0?0:max(0,min(.25,time-soaked))):pasts.get(grid),years=aged?{uMatterPast:aged.textures.uMatterPast.texture,...aged.uniforms()}:{uMatterPast:K.glow,uMatterOn:0,uMatterWet:0,uMatterSouth:[.5547,0,-.832],uMatterStep:phone?1:2}
    // The first picture's light: what it lets into the camera, what the walls keep, and whether the space between things is drawn.
    const at=off.map(v=>-v),sky={sun,sunColor:sunCol,zenith:zen,toward:horA,away:horB,ground:gnd},gain=expo*out.begin({grid,world:where,show,apart,eye:at,f,r,fov,aspect:asp,folk,cut,time,sky,from:Ww&&star!==heart.at?sub(star,Ww.top):null}),day=w[4]>0?out.light:null,airy=show&&near===Ww&&out.airy&&(inside||off[1]<=0)
    const smash=breaking()&&show&&fight().grid===grid&&!worn_;if(held<2){if(smash)broken(grid);else if(show&&hid){hide(grid,none);hid=false}meshes.ship(sub(eye,offB.map((v,k)=>v+eye[k])),2/Pb/H)}
    const crowd=meshes.people.length>0,flatOn=[0,0]
    const lampA=new Float32Array(32),lampC=new Float32Array(24);[...lamps].sort((a,b)=>b.power-a.power).slice(0,8).forEach((l,i)=>{lampA.set([...l.at,l.power],i*4);lampC.set(l.color,i*3)})
    const list=show?old.faces.get(grid)?.chunks.filter(c=>c.n)??[]:[],reach=30
    const seen=(flip,O=flip?off:offT,V=flip?VP:VPT)=>list.filter(k=>{const x=(k.x*CH+8-72)*2+O[0],y0=(k.y*CH+8)*2+O[1],z=(k.z*CH+8-72)*2+O[2],y=flip?2*(O[1]-.35)-y0:y0,q=V[3]*x+V[7]*y+V[11]*z+V[15],a=V[0]*x+V[4]*y+V[8]*z+V[12],b=V[1]*x+V[5]*y+V[9]*z+V[13];return q>-reach&&Math.abs(a)<max(q,0)+reach*(Pa+1)*1.05&&Math.abs(b)<max(q,0)+reach*(Pb+1)*1.05})
    gl.bindBuffer(gl.ARRAY_BUFFER,thingBuf);if(things)gl.bufferSubData(gl.ARRAY_BUFFER,0,tf,0,things*WORDS);if(fallen){gl.bindBuffer(gl.ARRAY_BUFFER,fallBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,falls,0,fallen*FALL)}gl.bindBuffer(gl.ARRAY_BUFFER,airBuf);if(airs)gl.bufferSubData(gl.ARRAY_BUFFER,0,af,0,airs*12)
    gather(show?maps.get(grid):null)
    const faces=ls=>{for(const k of ls){gl.bindVertexArray(k.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,k.n)}},pieces=()=>{if(things){gl.bindVertexArray(thingVao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,things)}},sections=()=>{gl.bindVertexArray(fallVao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,fallen)}
    gl.disable(gl.BLEND);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.frontFace(gl.CCW);gl.clearDepth(1);gl.depthMask(true)
    // shadow, from the star. The far side of every block throws it, so a front carved back stays lit.
    const sv=(()=>{const z=sunT,x=unit(cross([0,1,0],z)),y=cross(z,x),k=1/178,mid=[0,52,0],o=[-dot(x,mid),-dot(y,mid),-dot(z,mid)];return new Float32Array([x[0]*k,y[0]*k,-z[0]/300,0,x[1]*k,y[1]*k,-z[1]/300,0,x[2]*k,y[2]*k,-z[2]/300,0,o[0]*k,o[1]*k,-o[2]/300,1])})()
    if(show&&far<4000&&tilt>-.1&&held<2&&(ready++%(phone?3:2)===0||cut||first)){
      gl.bindFramebuffer(gl.FRAMEBUFFER,K.shadeF);gl.viewport(0,0,SH,SH);gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.1,2)
      bends(false);gl.cullFace(gl.FRONT);use(S.hullD,{uVP:sv,uOff:[0,0,0],uFlip:0,uGrow:0});faces(list);if(!apart){use(S.thingD,{uVP:sv,uOff:[0,0,0],uFlip:0});pieces()}if(fallen){use(S.fallD,{uVP:sv,uOff:[0,0,0],uFlip:0,uGrow:0});sections()}gl.disable(gl.CULL_FACE);if(crowd&&!apart)meshes.draw(use,S.folkD,{uVP:sv,uOff:[0,0,0],uFlip:0,uJit:flatOn});if(!apart)dragonPaint(gl,'cast',{VP:sv,off:[0,0,0]});if(smash){use(S.brokeD,meshes.shards.textures,{uVP:sv,uOff:[0,0,0],uFlip:0,uJit:flatOn});meshes.shards.draw()}gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.disable(gl.POLYGON_OFFSET_FILL);bends(true)}
    // What stands round the middle paints itself: the land (../fight/island) and the long avenue (../fight/avenue). This picture shakes by less than a dot each frame, so they shake with it.
    const landPaint=kind=>{const land=show&&grid.island,street=show&&old.avenue;if(!land?.draw&&!street)return;const V=new Float32Array(VP);if(kind==='main')for(let k=0;k<4;k++){V[k*4]+=jit[0]*VP[k*4+3];V[k*4+1]+=jit[1]*VP[k*4+3]}
      if(land?.draw)land.draw(kind,{VP:V,off,eye:at,sky:E,time,world:where,inside:!!level_,lamps:lampA,lampC,air:airy,calm:gentle,pa:Pa,pb:Pb})
      if(street){const by=sub(offB,off),near_=lampA.slice();for(let k=0;k<8;k++)for(let i=0;i<3;i++)near_[k*4+i]+=by[i];street(gl,kind,{VP:V,off,sky:E,time,city:where,grid,lamps:near_,lampC,rain,folk,waves})}}
    const seeA=new Float32Array(8),seeC=new Float32Array(6);see.slice(0,2).forEach((v,i)=>{seeA.set([v.at[0]+offB[0],v.at[1]+offB[1],v.at[2]+offB[2],v.r],i*4);seeC.set(v.color,i*3)})
    const eyeC=off.map(v=>-v),eyeB=offB.map(v=>-v),fw=f,Rs=R.map(x=>x/Pa),Us=U.map(x=>x/Pb),jit=[(halton(turn%16+1,2)-.5)*2/W,(halton(turn%16+1,3)-.5)*2/H];turn++
    const C={...E,...years,...(day?{...day.uniforms,uDayOn:1,uDayGain:gain,uDaylightCity:day.city,uDaylightKept:day.kept}:{uDayOn:0,uDaylightCity:K.near,uDaylightKept:K.noise}),uCity:K.near,uState:K.state,uLots:K.lots,uGlow:K.glow,uNoise:K.noise,uMat:K.mat,uShade:K.shade,uSunVP:sv,uW:w,uT:time,uLamp:lampA,uLampC:lampC,uBy:sub(eyeB,eyeC),uFog:0,uFogH:near.air*.2,uEmit:1,uTint:tints.slice(0,4).flat(),uSee:seeA,uSeeC:seeC,uN:N,uNil:0,uApart:apart?1:0,uSoft:(w[4]>0?1.5:.6)/SH,uTurn:(turn%16)*2.399963}
    const skin=skinOf(old.smooth,{grid:show?grid:null,world:where,eye:eyeC,VP,off,a:Pa,b:Pb,from:offB,mat:K.mat,tint:tints.slice(0,4).flat(),apart,lamps:lampA,lampC,see:seeA,seeC,gaze:E.uGaze=watch(old,0,time,show?grid.cells:null,eyeB,f),noise:K.noise,time,jit,pic:T.sky,size:[W,H],day:(program,flip,apart)=>out.bind(program,{apart,flip})});if(skin)old.smooth.prepare(skin.still)
    // One look at the city: where rays may start, what they meet, how it is lit.
    function look_(t,flip,cheap){const m=v=>flip?[v[0],-v[1],v[2]]:v,grow=w[2]>0?.8:.06,ls=seen(flip),e=flip?[eyeC[0],-eyeC[1]-.7,eyeC[2]]:eyeC,eB=flip?[eyeB[0],-eyeB[1]-.7,eyeB[2]]:eyeB
      const G={uEye:e,uEyeB:eB,uF:m(fw),uR:m(Rs),uU:m(Us),uRes:[t.w,t.h],uJit:flip?[0,0]:jit,uPx:2/Pb/t.h,uFlip:flip?1:0,uCheap:cheap?1:0,uHigh:eyeC[1]},stiff=town&&!flip,eT=offT.map(v=>-v),GT=stiff?{...G,uEye:eT,uLeant:1,uLean:[0,1,2].flatMap(k=>town.home([0,1,2].map(i=>i===k?1:0))),uF:fT,uR:RT.map(x=>x/Pa),uU:UT.map(x=>x/Pb),uSun:sunT}:{...G,uLeant:0},VT=stiff?VPT:VP,oT=stiff?offT:off;bends(false)
      gl.viewport(0,0,t.w,t.h);if(flip)gl.frontFace(gl.CW);let worn=false
      if(skin){bends(!flip);gl.bindFramebuffer(gl.FRAMEBUFFER,t.flatF);worn=drawSkin(gl,old.smooth,skin,flip);bends(false);if(!flip)worn_=worn}gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LESS)
      gl.bindFramebuffer(gl.FRAMEBUFFER,t.sideF);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);if(!worn){use(S.hull,{uVP:VT,uOff:oT,uFlip:flip?1:0,uGrow:grow});faces(ls)}
      gl.bindFramebuffer(gl.FRAMEBUFFER,t.factsF);gl.clearBufferuiv(gl.COLOR,0,[0,0,0,0]);if(flip&&!skin)gl.clear(gl.DEPTH_BUFFER_BIT);gl.depthFunc(gl.LEQUAL)
      if(show&&!worn){use(S.city,C,GT,{uStart:t.start,uSide:t.side,uMost:phone?(flip?40:72):flip?70:150,uLoose:alone?1:0,uClose:!flip&&closeBy(grid,GT.uEye,grow)?1:0});quad()}
      if(alone&&!worn){gl.enable(gl.CULL_FACE);use(S.loose,C,GT,{uVP:VT,uOff:oT});gl.bindVertexArray(looseVao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,alone);gl.disable(gl.CULL_FACE)}
      bends(!flip);if(things&&!(flip&&apart)){gl.enable(gl.CULL_FACE);use(S.thing,C,G,{uVP:VP,uOff:offB,uFlip:flip?1:0,uEye:eB});pieces();gl.disable(gl.CULL_FACE)}
      bends(false);if(fallen){gl.enable(gl.CULL_FACE);gl.cullFace(gl.FRONT);use(S.fall,C,GT,{uVP:VT,uOff:oT,uFlip:flip?1:0,uGrow:.8});sections();gl.cullFace(gl.BACK);gl.disable(gl.CULL_FACE)}
      bends(!flip);if(crowd&&!(flip&&apart)){meshes.aside=flip?null:aside;stats.folk=meshes.draw(use,S.folk,C,G,{uVP:VP,uOff:offB,uFlip:flip?1:0,uEye:eB});meshes.aside=null}
      bends(false);if(smash&&(!flip||!phone)){use(S.broke,C,GT,meshes.shards.textures,{uVP:VT,uOff:oT,uFlip:flip?1:0,uSmall:1});meshes.shards.draw()}
      gl.frontFace(gl.CCW);gl.bindFramebuffer(gl.FRAMEBUFFER,t.lightF);gl.disable(gl.DEPTH_TEST);if(flip&&!skin){gl.clear(gl.COLOR_BUFFER_BIT)}use(S.light,C,GT,{uG:t.facts});quad();bends(true);return ls.length}
    const refl=show&&far<900&&off[1]<0?max(0,1-(-off[1]-300)/500)*(level_?max(0,1-max(0,hypot(off[0],off[2])-150)/350):1):0;if(refl>0&&held<2)look_(T.mir,true,true);if(refl>0&&held<2&&!apart){gl.bindFramebuffer(gl.FRAMEBUFFER,T.mir.flatF);gl.viewport(0,0,T.mir.w,T.mir.h);gl.frontFace(gl.CW);landPaint('mirror');dragonPaint(gl,'mirror',{VP,off:offB,sky:E,pix});paintFleet(gl,harbor,VP,offB,E,true);gl.frontFace(gl.CCW);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)}
    // the universe
    const ws=order.map(i=>worlds[i]),cs=ws.map(w=>sub(w.at,eyeT)),ring=[.36,.90,.24],rl=hypot(...ring),wv=new Float32Array(16),wa=new Float32Array(4);waves.slice(-4).forEach((v,i)=>{wv.set([...v.at,v.r],i*4);wa[i]=v.a})
    gl.bindFramebuffer(gl.FRAMEBUFFER,T.skyF);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)
    use(S.sky,E,{uSun:e.sun,uF:out_(f),uR:out_(R).map(x=>x/Pa),uU:out_(U).map(x=>x/Pb),uC:cs.flat(),uW:ws.flatMap(w=>[w.R,max(.6,height(w,eyeT)),w.air,w.cloud]),uSky:ws.flatMap(w=>w.sky),uGl:ws.flatMap(w=>w.glow),uSea:ws.flatMap(w=>w.sea),uLand:ws.flatMap(w=>w.land),uSunAt:ws.flatMap(w=>unit(sub(star,hypot(...sub(eyeT,w.top))<w.R||level_&&w===Ww?eyeT:w.top))),uHeart:hv,uRingN:ring.map(x=>x/rl),uPole:new Array(12).fill(0),...planetOf(order,worlds,eye),uRingOn:ws.map(w=>w.ring?1:0),uFar:ws.map(w=>w===Ww&&show?max(0,min(1,(far-7000)/7000)):1),uT:time,uPix:pix,uRefl:refl,uStar:1,uNear:3,uRes:[W,H],uNoise:K.noise,uMirror:T.mir.flat,uWave:wv,uWaveA:wa});quad()
    const M=T.main;gl.bindFramebuffer(gl.FRAMEBUFFER,M.flatF);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.ALWAYS);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);use(S.lay,{uTex:T.sky,uN:airy&&off[1]>0?0:N,uSeaMark:airy?1:0,...sunk(meshes.people,offB,eyeC,fw,Rs,Us,airy)});quad()
    const chunks=look_(M,false,false);{gl.bindFramebuffer(gl.FRAMEBUFFER,M.flatF);gl.viewport(0,0,W,H);landPaint('main');dragonPaint(gl,'main',{VP,off:offB,sky:E,pix,jit});paintFleet(gl,harbor,VP,offB,E,false,jit);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)}
    const spent=count?tally(M,refl>0?T.mir:null):null
    // the air between the lens and all of that
    const step_=wasAt===null?0:time-wasAt,seen_=airy?out.breathe({mid:level_?.mid,T:M,W,H,near:N,cam:{f:fw,r:Rs,u:Us},eye:eyeC,pix,city:refl>0?T.mir.flat:null,rain,moving:cut||!was||!(step_>0)?[0,0,0]:sub(eye,wasEye).map(v=>v/step_),now:wind,folk:apart?[]:clearFolk,light:{...sky,sea:litSea(near.sea.map(v=>v*.7),order.at(-1),-off[1],zen.map((v,k)=>v+sunCol[k]*Math.max(0,tilt)))}}):M.flat
    if(airy&&refl>0){gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,T.mir.flat);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)} // it read smaller copies of the mirror picture. The sky, which reads it first next time, wants the new one.
    // hold still: gather this look with the ones before it
    const fresh=held?held===1:!was||cut||first,a=T.hist[turn&1],b=T.hist[1-(turn&1)],move=fresh?[0,0,0]:held?[0,0,0]:sub(eye,wasEye);gl.bindFramebuffer(gl.FRAMEBUFFER,T.histF[turn&1]);use(S.steady,{uTex:seen_,uWasT:b,uDepth:M.deep,uG:M.facts,uWas:fresh||held?VP:was,uF:f,uR:Rs,uU:Us,uMove:move,uRes:[W,H],uJit:jit,uN:N,uKeep:fresh?0:held?1-1/held:.88,uHeld:held?1:0});quad()
    // A wall that rushes past is seen as an eye would see it (../fight/passing.mjs). A still is made of one moment, so nothing rushes in it.
    if(held){gl.bindFramebuffer(gl.FRAMEBUFFER,M.lightF);use(S.copy,{uTex:a});quad()}else old.passing({pic:a,depth:M.deep,into:M.lightF,w:W,h:H,near:N,eye,f,r:Rs,u:Us,time,gain,cut:fresh,crisp:crisp&&!gentle,sight:clearLook({crisp,calm:gentle}),folk:folk.slice(0,2).map(v=>v.map((x,k)=>x+offB[k]))})
    // light you can see through
    gl.bindFramebuffer(gl.FRAMEBUFFER,M.flatF);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
    use(S.air,{uVP:VP,uOff:offB,uF:f,uPix:pix,uNoise:K.noise,uT:time});gl.bindVertexArray(airVao);if(airs)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,airs)
    for(const h of shells){use(S.shell,{uVP:VP,uOff:offB,uAt:h.at,uAxis:h.axis,uSize:h.size,uCone:h.cone,uCol:[...h.color,h.strength]});gl.bindVertexArray(nothing);gl.drawArrays(gl.TRIANGLES,0,36*18*6)}
    for(const q of sheets){use(S.sheet,{uVP:VP,uOff:offB,uAt:q.at,uAxis:q.axis,uSheet:[q.lean,q.wide,q.open,q.light],uFold:q.fold,uOne:q.one,uTwo:q.two,uT:time,uNoise:K.noise});gl.bindVertexArray(nothing);gl.drawArrays(gl.TRIANGLES,0,72*24*6)}
    old.beams?.({gl,into:M.flatF,flat:M.lightF,pic:M.flat,depth:M.deep,noise:K.noise,W,H,near:N,VP,off:offB,f,r:Rs,u:Us,pix,gain,sea:off[1],sky:E}) // another light for the beams, when a page asked for one
    old.skin?.({gl,into:M.flatF,W,H,VP,off:offB,f,r:Rs,u:Us,gain,sky:E}) // light close to a body (../fight/charge.look.mjs), when a page asked for some
    old.water?.({into:M.flatF,seen:a,depth:M.deep,noise:K.noise,W,H,VP,off:offB,pix,sea:off[1],sky:E}) // water that stands up (../fight/crest.mjs), when a page asked for some
    old.air?.({gl,into:M.flatF,seen:a,noise:K.noise,W,H,VP,off:offB,r:Rs,u:Us,foc:Pb,sky:E}) // air that bends the picture (../fight/will.show.mjs), when a page asked for some
    old.shield?.({gl,into:M.flatF,seen:a,gain,noise:K.noise,W,H,VP,off:offB,r:Rs,u:Us,foc:Pb,sky:E}) // fire and guard in both drawing programs
    old.verge?.({gl,into:M.flatF,W,H,VP,off:offB,gain}) // black lightning (../fight/verge.look.mjs), when a page asked for some
    old.clock?.({gl,into:M.flatF,pic:M.flat,depth:M.deep,noise:K.noise,W,H,near:N,VP,off:offB,f,r:Rs,u:Us,foc:Pb,gain,time}) // a place where time is slow (../fight/clocklight.mjs), when a page asked for one
    gl.disable(gl.BLEND);gl.depthMask(true);gl.disable(gl.DEPTH_TEST)
    // glare
    let src=M.flat,sw=W,sh=H;T.bloom.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);use(S.down,{uTex:src,uPx:[1/sw,1/sh],uCut:i?0:gain});quad();src=b.t;sw=b.w;sh=b.h})
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=T.bloom.length-1;i>0;i--){const a=T.bloom[i],b=T.bloom[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);use(S.up,{uTex:a.t,uPx:[1/a.w,1/a.h],uAmt:.78});quad()}gl.disable(gl.BLEND)
    // the lens
    project=p=>{const x=p[0]+offB[0],z=p[2]+offB[2],y=p[1]+offB[1]-(gl.worldBend?.drop?.(x,z)??0),w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];return {x:(VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/w,y:(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/w,w}}
    const wl=new Float32Array(8),wr=new Float32Array(2),wh=new Float32Array(2),wd=new Float32Array(2),wn=new Float32Array(4);const front=fronts(wells.slice(0,2).map(v=>({far:project(v.at).w,size:v.size,own:v.own})));wells.slice(0,2).forEach((v,i)=>{const p=project(v.at);if(p.w>1){wl.set([p.x,p.y,v.a,front[i]],i*4);wr[i]=min(.8,v.size*Pb/p.w);if(v.own)wh[i]=Pb/p.w;wd[i]=v.dark??0;wn.set([p.w,v.lean??0],i*2)}})
    const still=fresh||held>0
    const lens={...old.paint.ink(see.slice(0,2).map(v=>hypot(v.at[0]+offB[0],v.at[1]+offB[1],v.at[2]+offB[2]))),uTex:M.flat,uDepth:M.deep,uBloom:T.bloom[0].t,uNoise:K.noise,uWas:still?VP:was,uF:f,uR:Rs,uU:Us,uMove:still?[0,0,0]:sub(eye,wasEye),uGo:go,uRes:[W,H],uScale:[1,1],uN:N,uBeta:beta,uBlur:still?0:blur,uT:time,uKick:kick,uDim:dim,uExpo:gain,uSpread:(crisp?.72:1)/T.bloom.reduce((n,_,i)=>n+Math.pow(.78,i),0),uWell:wl,uWellR:wr,uHold:wh,uDark:wd,uLean:wn,...inAir(dust,offB,sunCol,zen),uSun:sun,uDoor:door?[door.front,door.draw,door.calm?door.veil:0,1+(door.ring??0)]:[0,0,0,0],uAir:[near.R,near.air,max(.6,height(near,eyeT))]}
    const inked=old.brush?{gl,W,H,project,deep:M.deep,brush:K.noise,who:M.flat,b:Pb}:null;gl.bindFramebuffer(gl.FRAMEBUFFER,inked?old.brush.begin(inked):null);gl.viewport(0,0,W,H);use(S.last,clearThrough(lens,clearLook({crisp,calm:gentle}),{first:still,aired:a,dots:W/max(1,canvas.clientWidth||W)}));quad();if(inked)old.brush.end(inked) // the greatest hit, in ink (../fight/greatest.look.mjs), when a page asked for it
    gl.bindVertexArray(null);soaked=time;was=VP;wasEye=[...eye];wasAt=time;first=false;light={sun,color:sunCol,zenith:zen,horizon:horA,gain};stats={W,H,chunks,skin:worn_,...(spent&&{spent}),faces:show?old.faces.get(grid)?.faces??0:0,cubes:things,fallen,airs,people:meshes.people.length,shards:smash?{...meshes.shards.stats}:null,wait:show?old.faces.get(grid)?.wait.size??0:0}
  }
  // For the ruler: how many pictures a pixel had to read, the city's walk and the light apart. Only when asked, and then the screen shows nothing useful.
  function tally(m,mir){const one=t=>{const n=t.w*t.h,g=new Uint32Array(n*4),px=new Float32Array(n*4),walk=[],steps=[],lit=[];gl.bindFramebuffer(gl.FRAMEBUFFER,t.factsF);gl.readPixels(0,0,t.w,t.h,gl.RGBA_INTEGER,gl.UNSIGNED_INT,g);gl.bindFramebuffer(gl.FRAMEBUFFER,t.lightF);gl.readPixels(0,0,t.w,t.h,gl.RGBA,gl.FLOAT,px)
      for(let i=0;i<n;i++){const k=g[i*4+2]>>>14&7;if(!k)continue;if(k===1){walk.push(g[i*4+1]);steps.push(g[i*4+2]&0x3fff)}lit.push(Math.round(px[i*4]*255))}return {n,walk,steps,lit}}
    const say=(a,n)=>{a.sort((x,y)=>x-y);const sum=a.reduce((x,y)=>x+y,0);return {each:+(sum/max(1,n)).toFixed(1),where:+(sum/max(1,a.length)).toFixed(1),worst:a[floor(a.length*.95)]??0}},A=one(m),B=mir?one(mir):null
    return {covered:+(A.lit.length/A.n).toFixed(2),walk:say(A.walk,A.n),steps:say(A.steps,A.n),light:say(A.lit,A.n),mirror:B?+((B.walk.reduce((x,y)=>x+y,0)+B.lit.reduce((x,y)=>x+y,0))/A.n).toFixed(1):0}}
  return view
}

import {widen,uniforms as skyUniforms} from './two-homes/firmament.mjs'
import {daylightPair,finishDaylight} from './games/moving/bank-focus/exposure.mjs'
import {coastRadius,skylineCurve} from './games/harbor/shoreline.mjs'
import {bankOf,drawBank,changedShore} from './games/harbor/waterfront.mjs'
import {drawRoofs} from './games/harbor/roofs.mjs'
import {paintStreets} from './games/harbor/stalls.mjs'
import {cityVS,cityFS,nearFS,shadeVS,shadeFS} from './light.mjs'
import {planOf,TOWNS} from './games/harbor/city-plan.mjs'
import {SHADE} from './games/harbor/city-skin.mjs'
import {wearsCity} from './games/harbor/city-wear.mjs'
import {districtLook} from './gaze/district.mjs'
import {sunk} from './wet.mjs'
import {lens as lensSpeed,keepAt} from './games/speed/law.mjs'
import {fromBelow} from './shine.mjs'
import {seaDepth} from './games/moving/depth.mjs'
import {heartTurned,sky as sky_} from './turnback.mjs'
import {paintFleet} from './games/harbor/metal.mjs'
import {paint as dragonPaint} from './dragon/draw.mjs'
import {paint as folkPaint,show as folkShow} from './people/body.mjs' // in the city only the people nobody else paints (games/stage.mjs says when)
// Draws the state it is given and decides nothing. If a block moves on screen,
// it moved in the law first.
import {planetOf as fourPlates,alongWith,litSea} from './planet/planet.glsl.mjs'
const planetOf=(order,worlds,eye)=>skyUniforms(fourPlates,order,worlds,eye)
import {quadVS,skyFS,layFS,faceVS,cubeVS,cellFS,airVS,airFS,shellVS,shellFS,sheetVS,sheetFS,downFS,longFS,passFS,upFS,lastFS,airAlong} from './light.mjs'
import {look as clearLook,through as clearThrough} from './clear.mjs'
import {makePassing} from './passing.mjs'
import {X,Y,Z,paints,coats,wears,PAINTS} from './city.mjs'
import {worlds,heart,height,shadow4,cell24} from './voyage.mjs'
const normalSkyWorlds=worlds
import {seen as layerSeen} from './layers.mjs'
import {gate} from './layers.gate.mjs'
import {dice} from './build.mjs'
import {makePaint,openEdges} from './paint.mjs'
import {growOutdoors,dawn,touch,feed,settle,airClouds} from './outdoors.mjs'
import {whole} from './little.mjs'
import {fronts} from './clearing.mjs'
const {sin,cos,tan,hypot,sqrt,max,min,floor,ceil,PI,exp,abs,atan2}=Math
const N=.35,CH=16,CX=X/CH,CY=Y/CH,CZ=Z/CH,{aster,oro,chai,mei,ra,wizard}=coats
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l]},sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mix=(a,b,t)=>a.map((x,k)=>x+(b[k]-x)*t)

// colour, shine / light it gives, kind of surface
export const look=(()=>{
  const m={},add=(id,c,shine,glow=[0,0,0],kind=0)=>{if(m[id])throw new Error('paint '+id+' is taken');m[id]=[...c,shine,...glow,kind]},P=paints
  add(P.glassDeep,[.035,.085,.12],.95,[0,0,0],1);add(P.glassEdge,[.30,.50,.55],.8,[.10,.42,.46],1);add(P.glassWarm,[.06,.06,.06],.9,[1.9,1.0,.40],1);add(P.glassRose,[.10,.03,.06],.9,[1.3,.26,.50],1)
  add(P.cedarDark,[.15,.080,.045],.12,[0,0,0],2);add(P.cedarRed,[.46,.085,.045],.35,[0,0,0],2);add(P.paperDim,[.60,.52,.40],.05,[.12,.075,.035],3);add(P.paperLit,[.62,.5,.34],.05,[1.75,1.02,.42],3);add(P.lantern,[.7,.2,.06],.1,[5.2,1.7,.42],0)
  add(P.bronze,[.52,.30,.12],.85,[0,0,0],4);add(P.patina,[.17,.40,.33],.55,[0,0,0],4);add(P.bell,[.85,.58,.22],.95,[0,0,0],4);add(P.stone,[.40,.37,.34],.08,[0,0,0],5);add(P.sand,[.60,.49,.36],.06,[0,0,0],5);add(P.slot,[.3,.2,.12],.1,[1.8,.95,.36],3);add(P.pier,[.17,.18,.20],.30,[0,0,0],5)
  add(P.steel,[.33,.36,.41],.85,[0,0,0],4);add(P.slab,[.15,.17,.21],.45,[0,0,0],4);add(P.screen,[.03,.03,.05],.8,[.55,1.5,2.4],6);add(P.beacon,[.4,.05,.03],.3,[9,.8,.4],7);add(P.strip,[.25,.3,.35],.5,[.85,1.35,1.9],1)
  // Reserved local form materials. Body flag 8 keeps the city wall
    // shader from reinterpreting their material indices as harbour blocks.
    add(72,[.39,.076,.015],.07,[.15,.017,.001])
    add(73,[.93,.34,.048],.08,[.46,.093,.007])
    add(74,[.84,.012,.008],.12,[.58,.004,.001])
    add(75,[.018,.34,.026],.08,[.01,.12,.002])
    add(76,[.98,.55,.064],.15,[.62,.28,.014])
    add(77,[1,.69,.17],.12,[.72,.41,.048])
    add(coats.eyes.plate,[.009,.011,.014],.2) // the plate the eyes sit on: soot
  add(aster.main,[.10,.42,.46],.8);add(aster.trim,[.86,.62,.22],.9);add(aster.light,[.02,.10,.12],.3,[.55,2.6,2.9]);add(aster.pale,[.92,.90,.84],.5) // Aster: teal, gold, light, white
  add(oro.main,[.46,.045,.075],.8);add(oro.trim,[.90,.58,.20],.9);add(oro.light,[.14,.03,.02],.3,[3.4,.95,.35]);add(oro.dark,[.16,.12,.14],.6) // Oro: crimson, gold, light, dark
  add(chai.main,[.23,.13,.40],.55);add(chai.trim,[.80,.72,.86],.85);add(chai.light,[.08,.03,.14],.3,[1.9,.75,3.3]);add(chai.deep,[.17,.16,.20],.25,[0,0,0],5) // Chai: violet, silver, light, stone
  add(mei.main,[.70,.86,.80],.6);add(mei.trim,[.16,.50,.36],.8);add(mei.light,[.03,.13,.08],.3,[.75,2.9,1.55]);add(mei.deep,[.10,.24,.20],.6) // Mei: pale jade, jade, light, deep
  add(ra.main,[.93,.86,.72],.5);add(ra.trim,[.92,.62,.16],.95);add(ra.light,[.16,.10,.02],.3,[3.5,2.2,.55]);add(ra.deep,[.42,.20,.07],.6) // Ra: ivory, gold, light, amber
  add(wizard.main,[.17,.035,.07],.5);add(wizard.trim,[.62,.48,.40],.9);add(wizard.light,[.14,.01,.02],.3,[3.5,.38,.55]);add(wizard.deep,[.05,.035,.06],.7) // The Wizard: wine, tarnish, light, night
  return m
})()
export const hues=Object.freeze([[.30,1.65,1.75],[2.2,.62,.22],[1.5,.55,2.6],[1,1,1]])

// A block of the town beyond the fight carries this mark, so no picture takes it for a piece the fight broke off.
export const AFAR=32

export function facesOf(cells,cx,cy,cz,out,edges=false){ // the faces of one chunk that touch the air
  const at=(x,y,z)=>x<0||z<0||x>=X||z>=Z||y>=Y?0:y<0?1:cells[x+X*(z+Z*y)],D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];let n=0
  for(let y=cy*CH;y<cy*CH+CH;y++)for(let z=cz*CH;z<cz*CH+CH;z++)for(let x=cx*CH,i=x+X*(z+Z*y);x<cx*CH+CH;x++,i++){
    const id=cells[i];if(!id)continue
    for(let f=0;f<6;f++){const d=D[f],a=x+d[0],b=y+d[1],c=z+d[2];if(b<0||at(a,b,c))continue
      let ao=0;for(let k=0;k<4;k++){const u=(k&1)*2-1,v=(k>>1)*2-1,s1=f<2?at(a,b,c+u):at(a+u,b,c),s2=f<2?at(a,b+v,c):f<4?at(a,b,c+v):at(a,b+v,c),q=f<2?at(a,b+v,c+u):f<4?at(a+u,b,c+v):at(a+u,b+v,c);ao|=(s1&&s2?0:3-!!s1-!!s2-!!q)<<k*2}
      let h=Math.imul(x>>0,374761393)+Math.imul(y,668265263)+Math.imul(z,1442695041)|0;h=Math.imul(h^h>>>13,1274126177)
      const o=edges?openEdges(at,x,y,z,f):0;out[n++]=x|y<<8|z<<16|f<<24|(o&15)<<27;out[n++]=id|ao<<8|(h>>>20&255)<<16|(o>>>4)<<24}
  }
  return n
}

// The view, made in one go. With `sliced:true` it hands back an iterator instead: call it on successive loading
// frames, before play begins, and what it returns last is the view. Same work in the same order, so the same view.
// Each piece says what comes next; `pending` means the card is still busy and there is nothing to do but wait.
export function makeView(canvas,options={}){const made=setUp(canvas,options);return options.sliced?made:whole(made)}
function* setUp(canvas,{phone=false,scale=1,sliced=false,paint:tier=phone?'phone':'full',dials={}}){
  const gl=canvas.getContext('webgl2',{antialias:false,alpha:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:false});if(!gl)throw new Error('This picture needs WebGL2.');const world_=gate(gl)
  if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw new Error('This device cannot hold bright light (no float colour).')
  gl.getExtension('OES_texture_float_linear');if(sliced)yield 'context'
  const programs=[],make=(vs,fs,name)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);const o={p,name,u:null};programs.push(o);return o}
  const paint=makePaint(gl,{tier,dials});if(sliced)yield 'paint';const W_=paint.weave({faceVS,cubeVS,cellFS,lastFS})
  const S={sky:make(quadVS,skyFS,'sky'),lay:make(quadVS,layFS,'lay'),face:make(W_.faceVS,W_.cellFS,'face'),cube:make(W_.cubeVS,W_.cellFS,'cube'),air:make(airVS,airFS,'air'),shell:make(shellVS,shellFS,'shell'),sheet:make(sheetVS,sheetFS,'sheet'),down:make(quadVS,downFS,'down'),up:make(quadVS,upFS,'up'),long:make(quadVS,longFS,'long'),pass:make(quadVS,passFS,'pass'),last:make(quadVS,W_.lastFS,'last')}
  // The first question about a link holds the page until the card has finished it, so ask first whether it has.
  const says=sliced?gl.getExtension('KHR_parallel_shader_compile'):null,here=()=>{if(sliced&&gl.isContextLost())throw new Error('The picture went away while it was being made. Reload the page.')},brewing=list=>{here();return !!says&&list.some(o=>!gl.getProgramParameter(o.p,says.COMPLETION_STATUS_KHR))}
  if(sliced){gl.flush();yield 'compile'}
  // The daylight, and the air between things. Its programmes brew beside ours.
  const out=yield* growOutdoors(gl,{phone,busy:brewing})
  if(sliced)while(brewing(programs))yield 'pending'
  const skies=new Map([[4,S.sky]])
  const learn=o=>{if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){const logs=gl.getAttachedShaders(o.p).map(s=>gl.getShaderInfoLog(s)).join('\n');throw new Error(o.name+': '+gl.getProgramInfoLog(o.p)+'\n'+logs)}
    o.u={};const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);let unit_=0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i),k=a.name.replace('[0]','');o.u[k]={at:gl.getUniformLocation(o.p,a.name),type:a.type,unit:[gl.SAMPLER_2D,gl.SAMPLER_2D_SHADOW].includes(a.type)?unit_++:-1}}}
  for(const o of programs){if(sliced)yield 'uniforms';learn(o)}
  const set={[gl.FLOAT]:(l,v)=>typeof v==='number'?gl.uniform1f(l,v):gl.uniform1fv(l,v),[gl.FLOAT_VEC2]:(l,v)=>gl.uniform2fv(l,v),[gl.FLOAT_VEC3]:(l,v)=>gl.uniform3fv(l,v),[gl.FLOAT_VEC4]:(l,v)=>gl.uniform4fv(l,v),[gl.FLOAT_MAT4]:(l,v)=>gl.uniformMatrix4fv(l,false,v)}
  let now=null,flat_=false,apart_=false;const use=(o,...bags)=>{if(now!==o){gl.useProgram(o.p);now=o}for(const b of bags)for(const k in b){const u=o.u[k];if(!u)continue;if(u.unit>=0){gl.activeTexture(gl.TEXTURE0+u.unit);gl.bindTexture(gl.TEXTURE_2D,b[k]);gl.uniform1i(u.at,u.unit)}else set[u.type](u.at,b[k])}if(o===S.face||o===S.cube||o===S.city||o===S.shade)out.bind(o.p,{apart:o===S.cube&&apart_,flip:flat_})}
  const nothing=gl.createVertexArray(),quad=()=>{gl.bindVertexArray(nothing);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
  // --- pictures the light needs
  const tex=(w,h,inside,format,type,data=null,filter=gl.LINEAR,wrap=gl.CLAMP_TO_EDGE)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,inside,w,h,0,format,type,data);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,filter],[gl.TEXTURE_MAG_FILTER,filter],[gl.TEXTURE_WRAP_S,wrap],[gl.TEXTURE_WRAP_T,wrap]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t}
  const matTex=(()=>{const d=new Float32Array(PAINTS*2*4);for(const [id,v] of Object.entries(look)){d.set(v.slice(0,4),id*4);d.set(v.slice(4,8),(+id+PAINTS)*4)}return tex(PAINTS,2,gl.RGBA32F,gl.RGBA,gl.FLOAT,d,gl.NEAREST)})()
  const noiseTex=yield* (function*(){const n=256,d=new Uint8Array(n*n*4),r=dice(77);for(let c=0;c<4;c++){if(sliced)yield 'noise';const sum=new Float32Array(n*n);let a=.5,all=0;for(let f=c===2?16:c===1?6:4;f<=128;f*=2){const g=Float32Array.from({length:f*f},r);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x*f/n,v=y*f/n,i=floor(u),j=floor(v),s=Math.pow((u-i),2)*(3-2*(u-i)),t=Math.pow((v-j),2)*(3-2*(v-j)),i1=(i+1)%f,j1=(j+1)%f;const q=(g[i+j*f]*(1-s)+g[i1+j*f]*s)*(1-t)+(g[i+j1*f]*(1-s)+g[i1+j1*f]*s)*t;sum[x+y*n]+=a*(c===1?1-abs(q*2-1):q)}all+=a;a*=.52}for(let i=0;i<n*n;i++)d[i*4+c]=max(0,min(255,((sum[i]/all-.5)*(c===2?1.35:1.7)+.5)*255))}
    const t=tex(n,n,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,d,gl.LINEAR,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameteri(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4);return t})()
  if(sliced)yield 'texture'
  const frameOf=(color,depth)=>{const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);if(color)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,color,0);if(depth)gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);return f}
  let W=0,H=0,T=null
  let spread=0;for(let k=0;k<(phone?5:6);k++)spread+=Math.pow(.78,k);spread=1/spread // the blur is several sizes added up. This makes it as bright as what went in
  // The city's skin (games/harbor/city-skin.mjs) has three programmes of its own. They are made when the first block of a district is laid, so a page without one never waits for them.
  // Rule: until the card has finished them, and if it cannot make them, everybody keeps the picture they had.
  let suit=0,soon=null;const wardrobe=()=>[S.near,S.city,S.shade]
  function dressing(){
    if(suit===1&&!(soon&&wardrobe().some(o=>!gl.getProgramParameter(o.p,soon.COMPLETION_STATUS_KHR))))try{wardrobe().forEach(learn);suit=2}catch(e){suit=3;console.error('The city keeps its old picture. '+e.message)}
    if(!suit){suit=1;soon=gl.getExtension('KHR_parallel_shader_compile');S.near=make(cityVS,nearFS,'near');S.city=make(cityVS,cityFS,'city');S.shade=make(shadeVS,shadeFS,'shade');gl.flush()}
    return suit===2
  }
  const plans=new Map(),planFor=grid=>{let t=plans.get(grid.town);if(!t){const p=planOf(grid.town);plans.set(grid.town,t=tex(X,p.length/X/4,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,p,gl.NEAREST))}return t} // what was built where in a town
  // The sun over a district, seen from the star. Drawn again when a block has changed, every sixth picture at most, or when the star stands elsewhere.
  let shade=null
  function shadeOver(grid,D){
    if(!shade){const n=phone?SHADE/2:SHADE,t=tex(n,n,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);shade={t,f:frameOf(null,t),n,key:'',age:0}}
    const s=sheet(grid),key=grid.town+' '+out.sunAt,turn=s.turn??0;shade.age++;if(shade.grid===grid&&shade.key===key&&(shade.turn===turn||shade.age<6))return shade.t
    shade.grid=grid;shade.key=key;shade.turn=turn;shade.age=0;view.shades=(view.shades??0)+1;gl.bindFramebuffer(gl.FRAMEBUFFER,shade.f);gl.viewport(0,0,shade.n,shade.n);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);if(out.sunLow)return shade.t
    gl.disable(gl.CULL_FACE);now=null;use(S.shade,D)
    for(const k of s.chunks)if(k.n){gl.bindVertexArray(k.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,k.n)}
    gl.enable(gl.CULL_FACE);return shade.t
  }
  let lastField=false
  function size(fieldView=false,sideUnits=50){
    const dpr=min(globalThis.devicePixelRatio||1,phone?1.6:2),cap=(fieldView?8.1e5:phone?1.15e6:2.5e6)*part;let w=canvas.clientWidth*dpr*scale,h=canvas.clientHeight*dpr*scale;const k=min(1,sqrt(cap/max(1,w*h)));w=max(2,floor(w*k));h=max(2,floor(h*k));if(twin>1){const units=twin===3?20:Math.max(1,Math.floor(Math.min(fieldView?(sideUnits===38?38:sideUnits===44?44:50):60,canvas.width/16,canvas.height/9)));w=16*units;h=9*units}if(T&&w===W&&h===H&&lastField===fieldView&&(twin>1||canvas.width===w&&canvas.height===h))return
    if(T){for(const t of T.all)gl.deleteTexture(t);for(const f of T.frames)gl.deleteFramebuffer(f);for(const b of T.boxes)gl.deleteRenderbuffer(b)}
    lastField=fieldView;W=w;H=h;if(twin<2){canvas.width=w;canvas.height=h}const all=[],frames=[],boxes=[],T2=(w,h,d)=>{const t=d?tex(w,h,gl.DEPTH_COMPONENT24,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null,gl.NEAREST):tex(w,h,gl.RGBA16F,gl.RGBA,gl.HALF_FLOAT);all.push(t);return t},F=(a,b)=>{const f=frameOf(a,b);frames.push(f);return f}
    const sky=T2(w,h),flat=T2(w,h),deep=T2(w,h,1),mw=w>>1,mh=h>>1,mir=T2(mw,mh),mirD=T2(mw,mh,1),bloom=[];for(let i=0,a=w>>1,b=h>>1;i<(phone?5:6);i++,a>>=1,b>>=1){const t=T2(max(1,a),max(1,b));bloom.push({t,f:F(t),w:max(1,a),h:max(1,b)})}
    const many=fieldView?0:min(phone?2:4,gl.getParameter(gl.MAX_SAMPLES)),mf=gl.createFramebuffer(),rc=gl.createRenderbuffer(),rd=gl.createRenderbuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,mf);gl.bindRenderbuffer(gl.RENDERBUFFER,rc);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,many,gl.RGBA16F,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,rc);gl.bindRenderbuffer(gl.RENDERBUFFER,rd);gl.renderbufferStorageMultisample(gl.RENDERBUFFER,many,gl.DEPTH_COMPONENT24,w,h);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,rd);frames.push(mf);boxes.push(rc,rd)
    T={all,frames,boxes,sky,skyF:F(sky),flat,deep,flatF:F(flat,deep),mir,mirF:F(mir,mirD),mw,mh,bloom,mf}
  }
  // --- cities: one set of chunks for each world, kept while you are away
  const sheets=new Map(),scratch=new Uint32Array(CH*CH*CH*6*2)
  const sheet=grid=>{let s=sheets.get(grid);if(!s){s={grid,chunks:Array.from({length:CX*CY*CZ},(_,i)=>({i,x:i%CX,z:floor(i/CX)%CZ,y:floor(i/(CX*CZ)),n:0,vao:null,buf:null})),wait:new Set(Array.from({length:CX*CY*CZ},(_,i)=>i)),faces:0};sheets.set(grid,s)}return s}
  function remesh(s,c){
    const n=facesOf(s.grid.cells,c.x,c.y,c.z,scratch,paint.pieces.edges);s.faces+=n/2-c.n;c.n=n/2;if(!n)return
    if(!c.vao){c.vao=gl.createVertexArray();c.buf=gl.createBuffer();c.room=0;gl.bindVertexArray(c.vao);gl.bindBuffer(gl.ARRAY_BUFFER,c.buf);gl.enableVertexAttribArray(0);gl.vertexAttribIPointer(0,2,gl.UNSIGNED_INT,8,0);gl.vertexAttribDivisor(0,1)}
    gl.bindBuffer(gl.ARRAY_BUFFER,c.buf);if(n>c.room){c.room=ceil(n*1.3);gl.bufferData(gl.ARRAY_BUFFER,c.room*4,gl.DYNAMIC_DRAW)}gl.bufferSubData(gl.ARRAY_BUFFER,0,scratch,0,n)
  }
  // Which chunks does a changed block touch? Its own, and the ones next door.
  function mark(grid,dirty){changedShore(grid,dirty);touch(grid,dirty);if(!grid.district)view.smooth?.hear(grid,dirty);const s=sheet(grid);for(const i of dirty){const x=i%X,z=floor(i/X)%Z,y=floor(i/(X*Z));for(let b=y-1;b<=y+1;b+=1)for(let c=z-1;c<=z+1;c++)for(let a=x-1;a<=x+1;a++)if(a>=0&&c>=0&&b>=0&&a<X&&b<Y&&c<Z){if((a>>4)===(x>>4)&&(b>>4)===(y>>4)&&(c>>4)===(z>>4)&&(a!==x||b!==y||c!==z))continue;s.wait.add((a>>4)+CX*((c>>4)+CZ*(b>>4)))}}dirty.clear()}
  function work(grid,most){const s=sheet(grid);if(!suit&&wearsCity(grid))dressing();let n=0;for(const i of s.wait){s.wait.delete(i);remesh(s,s.chunks[i]);s.turn=(s.turn??0)+1;if(++n>=most)break}return n}
  // --- moving things
  const CUBES=26000,cb=new ArrayBuffer(CUBES*36),cf=new Float32Array(cb),cu=new Uint32Array(cb),cubeBuf=gl.createBuffer(),cubeVao=gl.createVertexArray();let cubes=0
  gl.bindVertexArray(cubeVao);gl.bindBuffer(gl.ARRAY_BUFFER,cubeBuf);gl.bufferData(gl.ARRAY_BUFFER,cb.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.vertexAttribPointer(0,4,gl.FLOAT,false,36,0);gl.vertexAttribPointer(1,4,gl.FLOAT,false,36,16);gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,36,32)
  function cube(x,y,z,s,a,b,c,d,id,heat=0,hash=128,flag=0){if(cubes>=CUBES)return;const j=cubes++*9;cf[j]=x;cf[j+1]=y;cf[j+2]=z;cf[j+3]=s;cf[j+4]=a;cf[j+5]=b;cf[j+6]=c;cf[j+7]=d;cu[j+8]=id|min(255,heat|0)<<8|(hash&255)<<16|flag<<24}
  const AIRS=7000,af=new Float32Array(AIRS*12),airBuf=gl.createBuffer(),airVao=gl.createVertexArray();let airs=0
  gl.bindVertexArray(airVao);gl.bindBuffer(gl.ARRAY_BUFFER,airBuf);gl.bufferData(gl.ARRAY_BUFFER,af.byteLength,gl.DYNAMIC_DRAW);for(let i=0;i<3;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);gl.vertexAttribPointer(i,4,gl.FLOAT,false,48,i*16)}
  function glow(a,b,w,kind,r,g,l,o=0){if(airs>=AIRS)return;const j=airs++*12;af[j]=a[0];af[j+1]=a[1];af[j+2]=a[2];af[j+3]=w;af[j+4]=b[0];af[j+5]=b[1];af[j+6]=b[2];af[j+7]=kind;af[j+8]=r;af[j+9]=g;af[j+10]=l;af[j+11]=o}
  const shells=[],sheets_=[],perspective=(fov,asp)=>{const b=1/tan(fov/2),a=b/asp;return {a,b,m:[a,0,0,0,0,b,0,0,0,0,-1,-1,0,0,-2*N,0]}},mul=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o}
  let was=null,wasEye=null,wasAt=null,over=null
  // Two pictures of one moment (two.page.mjs): each has its own frames and its own last look. part: how much of the usual number of dots one of them may have.
  const twins=[null,null];let twin=0,part=1
  function lose(index=1-twin){const k=twins[index];twins[index]=null;if(!k)return;k.looks.drop();if(k.over&&k.over.f!==k.T?.flatF)gl.deleteFramebuffer(k.over.f);if(k.T){for(const t of k.T.all)gl.deleteTexture(t);for(const f of k.T.frames)gl.deleteFramebuffer(f);for(const b of k.T.boxes)gl.deleteRenderbuffer(b)}}
  function picture(n){if(n===twin)return;twins[twin]={W,H,T,was,wasEye,wasAt,over,looks,project:view.project,light:view.light};const k=twins[twin=n];twins[n]=null
    if(k){({W,H,T,was,wasEye,wasAt,over,looks}=k);view.project=k.project;view.light=k.light}else{W=H=0;T=was=wasEye=wasAt=over=null;looks=makePassing(gl,{long:S.long,pass:S.pass,tex,frameOf,use,quad})}}
  function share(k){part=k;if(k===1){picture(0);lose()}}
  // The walls that rush past. One long look for both pictures too.
  let looks=makePassing(gl,{long:S.long,pass:S.pass,tex,frameOf,use,quad}),passing=o=>{now=null;looks.draw(o);now=null}
  const view={gl,paint,outdoors:out,passing,lens:W_.lastFS,look,glow,cube,mark,work,dawn,feed,airClouds,settle:grid=>settle(grid,out.step),get size(){return [W,H]},get faces(){return sheets},project:null,light:null,stats:{},
    shell(at,size,color,strength,cone=0,axis=[0,1,0]){if(shells.length<14)shells.push({at,size,color,strength,cone,axis})},
    sheet(q){if(sheets_.length<6)sheets_.push(q)}, // where two beams meet: {at,axis,lean,wide,open,fold,light,one,two}, one and two the light of the two sides
    begin(){cubes=0;airs=0;shells.length=sheets_.length=0;view.flesh?.begin()},setScale(s){scale=s},picture,share,get cityReady(){return suit?dressing():null},dropBroadcast:()=>lose(2),dropSide:()=>lose(3),get scale(){return scale},
    // eye: metres in the universe. city: which world's blocks to draw, or -1. folk: where bodies are, from `base`. air: the clock the smoke and the waves keep.
    draw({dawnShot=null,worlds=normalSkyWorlds,inSpace=false,fieldView=false,sideUnits=50,harbor=null,eye,f,r,door=null,roll=0,fov,time,city=-1,grid=null,base=null,lamps=[],waves=[],wells=[],dust=[],go=[0,0,1],beta=0,blur=1,kick=0,dim=1,expo=1,cut=false,viewer=0,see=[],tints=hues,folk=see.map(v=>v.at),clearFolk=folk,air:clock=time,rain=0,calm=false,crisp=false,inside=false,hail=0,landed=0,passage=0}){
      size(fieldView,sideUnits);const level_=inside&&city>=0&&worlds[city]?layerSeen(worlds[city],eye):null,eyeT=alongWith(level_?level_.eye:eye,worlds);world_.set(level_?level_.bend:0,level_?.mid);now=null;const asp=W/H,P=perspective(fov,asp),u0=cross(r,f),c=cos(roll),s=sin(roll),R=r.map((x,k)=>x*c+u0[k]*s),U=u0.map((x,k)=>x*c-r[k]*s)
      const V=[R[0],U[0],-f[0],0,R[1],U[1],-f[1],0,R[2],U[2],-f[2],0,0,0,0,1],VP=mul(P.m,V),pix=2/P.b/H
      const order=worlds.map((w,i)=>i).sort((a,b)=>height(worlds[b],eyeT)-height(worlds[a],eyeT)),near=worlds[order[order.length-1]],hn=max(.6,height(near,eyeT)),heartT=sky_.heart=heartTurned(heart,eyeT,near.at,sky_.turn),hv=sub(heartT.at,eyeT),home_=v=>level_?level_.home(v):v,out_=v=>level_?level_.out(v):v,sun=home_(unit(hv)),air=exp(-hn/(near.air*.2)),upn=home_(unit(sub(eyeT,near.at)))
      // turn the light into the near world's own up, then ask its air
      const tilt=d=>{const y=dot(d,upn),h=sqrt(max(0,1-y*y));return [h,y,0]},sm=dot(sun,upn),sl=[sqrt(max(0,1-sm*sm)),sm,0],ask=d=>airAlong(near,hn,d,sl),low=.05
      const zen=ask([0,1,0]),horA=ask([sqrt(1-low*low),low,0]),horB=ask([-sqrt(1-low*low),low,0]),gnd=near.sea.map((x,k)=>(x*1.4+zen[k]*.12)*max(.05,min(1,sm*2+.4))),lit=max(0,min(1,(sm+.1)/.32)),warm=max(0,min(1,(sm-.05)/.7)),sunCol=mix(near.glow,[1,.94,.84],warm*warm*(3-2*warm)).map(x=>x*3.3*lit)
      const E={uSun:sun,uSunCol:sunCol,uZen:zen,uHorA:horA,uHorB:horB,uGnd:gnd,uDay:lit},shine=fromBelow(gnd,hn,near.air*.2,ask) // what lights a body from below, high up
      const Ww=city>=0?worlds[city]:null,off=Ww?sub(Ww.top,eye):[0,0,0],far=hypot(...off),show=!!grid&&Ww&&far<16000,apart=!!base&&!(Ww&&base.every((v,k)=>v===Ww.top[k])),offB=apart?sub(base,eye):off,D={uVP:VP,uOff:off,uFlip:0,uHarbor:show?coastRadius(grid,Ww.R,!!level_):0,uDistrictCell:grid?.district?grid.cell:2,uPorches:grid?.district&&grid.quarters===1?1:0,uTint:tints.slice(0,4).flat()}
      const lampA=new Float32Array(32),lampC=new Float32Array(24);const lampF=new Float32Array(32),by=apart?sub(offB,off):[0,0,0] // a light is where it is, for the fighters and for the walls, even when they are measured from two places
      ;[...lamps].sort((a,b)=>b.power-a.power).slice(0,8).forEach((l,i)=>{lampA.set([...l.at,l.power],i*4);lampF.set([l.at[0]+by[0],l.at[1]+by[1],l.at[2]+by[2],l.power],i*4);lampC.set(l.color,i*3)})
      // What the camera lets in, measured in the light that really falls there.
      const local=off.map(v=>-v),sky={sun,sunColor:sunCol,zenith:zen,toward:horA,away:horB,ground:shine};apart_=apart
      const gain=expo*out.begin({grid,world:city,show,apart,eye:local,f,r,fov,aspect:asp,folk,cut,time,sky,viewer}),airy=show&&near===Ww&&out.airy&&(inside||off[1]<=0);now=null // airy: the air will be drawn, and it needs to know which pixels are the drawn sea
      const SKIN={uEmit:1,day:(program,flip)=>out.bind(program,{apart,flip})} // a person's skin takes the light the walls take
      const list=show?sheet(grid).chunks.filter(c=>c.n):[]
      const quay=D.uHarbor!==0&&far<6600?bankOf(gl,grid):null,riverView=skylineCurve(world_,D.uHarbor,off)
      E.uHarbor=D.uHarbor;E.uEstuary=quay&&near===Ww?1:0;E.uTideMap=quay?.map??noiseTex;E.uRidge=quay?.ridge??noiseTex
      const seen=(m,flip)=>list.filter(k=>{const scale=D.uDistrictCell,x=(k.x*CH+8-72)*scale+off[0],y0=(k.y*CH+8)*scale+off[1],z=(k.z*CH+8-72)*scale+off[2],y=(flip?2*(off[1]-.35)-y0:y0)-riverView.drop(x,z),w=m[3]*x+m[7]*y+m[11]*z+m[15],a=m[0]*x+m[4]*y+m[8]*z+m[12],b=m[1]*x+m[5]*y+m[9]*z+m[13],e=14.5*scale;return w>-e&&abs(a)<max(w,0)+e*(P.a+1)*1.05&&abs(b)<max(w,0)+e*(P.b+1)*1.05})
      gl.bindBuffer(gl.ARRAY_BUFFER,cubeBuf);if(cubes)gl.bufferSubData(gl.ARRAY_BUFFER,0,cf,0,cubes*9);gl.bindBuffer(gl.ARRAY_BUFFER,airBuf);if(airs)gl.bufferSubData(gl.ARRAY_BUFFER,0,af,0,airs*12)
      const faces=ls=>{for(const k of ls){gl.bindVertexArray(k.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,k.n)}},streets=(ls,uFlip)=>{gl.colorMask(false,false,false,false);use(S.near,C,D,{uFlip});faces(ls);gl.colorMask(true,true,true,true);gl.depthFunc(gl.EQUAL);gl.depthMask(false);use(S.city,C,D,{uFlip});faces(ls);gl.depthFunc(gl.LEQUAL);gl.depthMask(true)},boxes=()=>{if(cubes){gl.bindVertexArray(cubeVao);gl.drawArraysInstanced(gl.TRIANGLES,0,36,cubes)}}
      gl.disable(gl.BLEND);gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);if(view.flesh){view.flesh.shade({...E,uGnd:shine});now=null} // the people (flesh.mjs), when a page has them
      const seeA=new Float32Array(8),seeC=new Float32Array(6);see.slice(0,2).forEach((v,i)=>{seeA.set([v.at[0]+offB[0],v.at[1]+offB[1],v.at[2]+offB[2],v.r],i*4);seeC.set(v.color,i*3)})
      E.uGaze=districtLook(view,viewer,time,show?grid:null,offB.map(v=>-v),f) // where the lens looks, the city wakes (gaze/law.mjs)
      const C={...E,...paint.cell(pix),uMat:matTex,uNoise:noiseTex,uLamp:lampF,uLampC:lampC,uT:time,uSee:seeA,uSeeC:seeC,uContour:T.flat,uProfile:0}
      const dressed=show&&wearsCity(grid)&&dressing();if(dressed){C.uPlan=planFor(grid);C.uTown=Math.max(0,TOWNS.indexOf(grid.town));C.uShade=shadeOver(grid,D);now=null} // the city in its skin of rooms (games/harbor/city-wear.mjs)
      const skin=!inSpace&&view.smooth&&!grid?.district?{grid:show?grid:null,world:city,eye:local,VP,off,a:P.a,b:P.b,bag:C,from:offB,mat:matTex,tint:D.uTint,apart,pic:T.sky,size:[W,H],day:(program,flip,apart)=>out.bind(program,{apart,flip})}:null;if(skin){view.smooth.prepare(skin);now=null} // ?city=smooth: the walls have a skin (../city/join)
      // the city, upside down, for the water
      const refl=!fieldView&&show&&far<900&&off[1]<0?max(0,1-(-off[1]-300)/500):0
      if(refl>0){gl.bindFramebuffer(gl.FRAMEBUFFER,T.mirF);gl.viewport(0,0,T.mw,T.mh);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.frontFace(gl.CW);flat_=true;const worn=skin&&view.smooth.draw('mirror',skin);if(skin)now=null;if(!worn){if(dressed)streets(seen(VP,true),1);else{use(S.face,C,D,{uFlip:1});faces(seen(VP,true))}}if(show&&grid?.quarters===1){paintStreets(gl,grid,VP,off,E,true);drawRoofs(gl,grid,VP,off,E,true,riverView);drawBank(gl,quay,VP,off,E,true,riverView,C);now=null}if(view.avenue){view.avenue(gl,'mirror',{VP,off,sky:E,time,city,grid,lamps:lampF,lampC,rain,folk,waves});now=null}if(!apart){use(S.cube,C,D,{uFlip:1});boxes();view.flesh?.draw('mirror',C,D,SKIN);now=null;dragonPaint(gl,'mirror',{VP,off:offB,sky:E,pix});paintFleet(gl,harbor,VP,offB,E,true);now=null}flat_=false;gl.frontFace(gl.CCW)}
      // the universe
      gl.bindFramebuffer(gl.FRAMEBUFFER,T.skyF);gl.viewport(0,0,W,H);gl.disable(gl.DEPTH_TEST);gl.disable(gl.CULL_FACE)
      const ws=order.map(i=>worlds[i]),cs=ws.map(w=>sub(w.at,eyeT));gl.activeTexture(gl.TEXTURE0)
      const ring=[.36,.90,.24],rl=hypot(...ring),wv=new Float32Array(16),wa=new Float32Array(4);waves.slice(-4).forEach((v,i)=>{wv.set([...v.at,v.r],i*4);wa[i]=v.a})
      if(!skies.has(ws.length)){
        const crossing=make(quadVS,widen(skyFS,ws.length),'crossing')
        learn(crossing)
        skies.set(ws.length,crossing)
      }
      S.sky=skies.get(ws.length)
      use(S.sky,E,{uSun:unit(hv),uF:out_(f),uR:out_(R).map(x=>x/P.a),uU:out_(U).map(x=>x/P.b),uC:cs.flat(),uW:ws.flatMap(w=>[w.R,max(.6,height(w,eyeT)),w.air,w.cloud]),uSky:ws.flatMap(w=>w.sky),uGl:ws.flatMap(w=>w.glow),uSea:ws.flatMap(w=>w.sea),uLand:ws.flatMap(w=>w.land),uSunAt:ws.flatMap(w=>unit(sub(heartT.at,hypot(...sub(eyeT,w.top))<w.R||level_&&w===Ww?eyeT:w.top))),uHeart:hv,uRingN:ring.map(x=>x/rl),uPole:new Array(3*ws.length).fill(0),...planetOf(order,worlds,eye),uRingOn:ws.map(w=>w.ring?1:0),uHail:hail,uLit:landed,uFar:ws.map(w=>w===Ww&&show?max(0,min(1,(far-7000)/7000)):1),uT:time,uPix:pix,uRefl:refl,uStar:1,uNear:ws.length-1,uRes:[W,H],uNoise:noiseTex,uMirror:T.mir,uWave:wv,uWaveA:wa});quad()
      // everything together
      gl.bindFramebuffer(gl.FRAMEBUFFER,T.mf);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.ALWAYS);gl.depthMask(true);gl.clear(gl.DEPTH_BUFFER_BIT);use(S.lay,E,{uQuayEye:local,uQuayF:f,uQuayR:R.map(x=>x/P.a),uQuayU:U.map(x=>x/P.b),uQuayRadius:level_?-near.R:near.R,uQuayTick:time,uQuayPix:pix,uQuayMirror:refl,uTex:T.sky,uN:seaDepth(N,off[1],airy,fieldView&&crisp,inside,show,apart),uSeaMark:airy?1:0,...sunk(folk.map(at=>({at})),off,local,f,R.map(x=>x/P.a),U.map(x=>x/P.b),airy)});quad();gl.depthFunc(gl.LEQUAL);gl.enable(gl.CULL_FACE)
      // Draw the same bodies once. Borrow the existing colour resolve
      // before scenery, then let it return to the usual air and depth pass.
      const portrait=show&&!skin&&!inSpace&&(seeA[3]>0||seeA[7]>0)
      const bodies=()=>{const B={uOff:offB,uLamp:lampA};use(S.cube,C,D,B);boxes();view.flesh?.draw('main',C,D,B,SKIN);now=null;if(!inSpace&&!grid?.district)dragonPaint(gl,'main',{VP,off:offB,sky:E,pix,own:true});else if(!inSpace&&folkShow.city===folkShow.frame)folkPaint(gl,'folk',{VP,off:offB,sky:E,pix,own:true});paintFleet(gl,harbor,VP,offB,E,false);now=null}
      if(portrait){
         bodies()
         gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.mf)
         gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.flatF)
         gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT,gl.NEAREST)
         gl.bindFramebuffer(gl.FRAMEBUFFER,T.mf)
         gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthMask(true);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.disable(gl.BLEND)
         C.uProfile=1;now=null
      }
      const worn=skin&&view.smooth.draw('main',skin);if(skin){view.smooth.moving(skin);now=null}if(!worn&&!dressed)use(S.face,C,D);const vis=seen(VP,false);if(dressed)streets(vis,0);else if(show&&!worn){paint.outline(true);faces(vis);paint.outline(false)}if(show&&grid?.quarters===1){paintStreets(gl,grid,VP,off,E,false);drawRoofs(gl,grid,VP,off,E,false,riverView);drawBank(gl,quay,VP,off,E,false,riverView,C);now=null}if(show&&view.avenue){view.avenue(gl,'main',{VP,off,sky:E,time,city,grid,lamps:lampF,lampC,rain,folk,waves});now=null}
      if(!portrait)bodies()
      gl.disable(gl.CULL_FACE)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER,T.mf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,T.flatF);gl.blitFramebuffer(0,0,W,H,0,0,W,H,gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT,gl.NEAREST)
      // the air between things, and the sea
      const step_=wasAt===null?0:time-wasAt,seen_=airy?out.breathe({tide:quay?.map,ridge:quay?.ridge,field:fieldView&&crisp,mid:level_?.mid,T,W,H,near:N,cam:{f,r:R.map(x=>x/P.a),u:U.map(x=>x/P.b)},eye:local,pix,city:refl>0?T.mir:null,rain,moving:cut||!was||!(step_>0)?[0,0,0]:sub(eye,wasEye).map(v=>v/step_),now:clock,folk:apart?[]:clearFolk,light:{...sky,sea:litSea(near.sea.map(v=>v*.7),order.at(-1),-off[1],zen.map((v,k)=>v+sunCol[k]*Math.max(0,sm)))}}):T.flat,pic=T.sky
      // A wall that rushes past is seen as an eye would see it (passing.mjs). It goes on the sheet the sky was on: nobody needs that any more.
      passing({pic:seen_,depth:T.deep,into:T.skyF,w:W,h:H,near:N,eye,f,r:R.map(x=>x/P.a),u:U.map(x=>x/P.b),time,gain,cut,folk:folk.slice(0,2).map(v=>v.map((x,k)=>x+offB[k])),crisp:crisp&&!calm,sight:clearLook({crisp,calm})})
      // What glows goes over the water and the air: the sea pass paints water where only the sky was drawn, and a beam over open sea has nothing solid behind it.
      if(over?.t!==pic||over.d!==T.deep){if(over&&over.f!==T.flatF)gl.deleteFramebuffer(over.f);over={t:pic,d:T.deep,f:pic===T.flat?T.flatF:frameOf(pic,T.deep)}}gl.bindFramebuffer(gl.FRAMEBUFFER,over.f);gl.viewport(0,0,W,H);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL)
      gl.depthMask(false);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE)
      use(S.air,{uVP:VP,uOff:offB,uF:f,uPix:pix,uNoise:noiseTex,uT:time},E);gl.bindVertexArray(airVao);if(airs)gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,airs)
      if(shells.length){for(const h of shells){use(S.shell,{uVP:VP,uOff:offB,uAt:h.at,uAxis:h.axis,uSize:h.size,uCone:h.cone,uCol:[...h.color,h.strength]});gl.bindVertexArray(nothing);gl.drawArrays(gl.TRIANGLES,0,36*18*6)}}
      for(const q of sheets_){use(S.sheet,{uVP:VP,uOff:offB,uAt:q.at,uAxis:q.axis,uSheet:[q.lean,q.wide,q.open,q.light],uFold:q.fold,uOne:q.one,uTwo:q.two,uT:time,uNoise:noiseTex});gl.bindVertexArray(nothing);gl.drawArrays(gl.TRIANGLES,0,72*24*6)}
      if(view.words&&!inSpace){view.words({VP,off:offB,gain});now=null} // the words of a post (posts/signs.mjs): a drawing place of their own, for the beams are set anew in every picture
      if(view.beams&&(!inSpace||fieldView)){view.beams({gl,into:over.f,flat:T.skyF,pic,depth:T.deep,noise:noiseTex,W,H,near:N,VP,off:offB,fieldView,f,r:R.map(x=>x/P.a),u:U.map(x=>x/P.b),pix,gain,sea:inSpace?1:off[1],sky:E});now=null} // another light for the beams, when a page asked for one
      if(view.skin){view.skin({gl,into:over.f,W,H,VP,off:offB,f,r:R.map(x=>x/P.a),u:U.map(x=>x/P.b),gain,sky:E});now=null} // light close to a body (charge.look.mjs), when a page asked for some
      if(view.water){view.water({into:over.f,seen:seen_,depth:T.deep,noise:noiseTex,W,H,VP,off:offB,pix,sea:off[1],sky:E});now=null} // water that stands up (crest.mjs), when a page asked for some
      if(view.air){view.air({gl,into:over.f,seen:seen_,noise:noiseTex,W,H,VP,off:offB,r:R.map(x=>x/P.a),u:U.map(x=>x/P.b),foc:P.b,sky:E});now=null} // air that bends the picture (will.show.mjs), when a page asked for some
      if(view.shield){view.shield({gl,into:over.f,seen:seen_,gain,noise:noiseTex,W,H,VP,off:offB,r:R.map(x=>x/P.a),u:U.map(x=>x/P.b),foc:P.b,sky:E});now=null} // a held guard as a body of force (games/shield), when a page asked for some
      if(view.verge){view.verge({gl,into:over.f,W,H,VP,off:offB,gain});now=null} // black lightning (verge.look.mjs), when a page asked for some
      if(view.clock){view.clock({gl,into:over.f,pic,depth:T.deep,noise:noiseTex,W,H,near:N,VP,off:offB,f,r:R.map(x=>x/P.a),u:U.map(x=>x/P.b),foc:P.b,gain,time});now=null} // a place where time is slow (clocklight.mjs), when a page asked for one
      gl.disable(gl.BLEND);gl.depthMask(true)
      // glare
      gl.disable(gl.DEPTH_TEST);let src=pic,sw=W,sh=H;T.bloom.forEach((b,i)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);use(S.down,{uTex:src,uPx:[1/sw,1/sh],uCut:i?0:gain});quad();src=b.t;sw=b.w;sh=b.h})
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=T.bloom.length-1;i>0;i--){const a=T.bloom[i],b=T.bloom[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);use(S.up,{uTex:a.t,uPx:[1/a.w,1/a.h],uAmt:.78});quad()}gl.disable(gl.BLEND)
      // the lens
      const project=p=>{const x=p[0]+offB[0],z=p[2]+offB[2],y=p[1]+offB[1]-world_.drop(x,z),w=VP[3]*x+VP[7]*y+VP[11]*z+VP[15];return {x:(VP[0]*x+VP[4]*y+VP[8]*z+VP[12])/w,y:(VP[1]*x+VP[5]*y+VP[9]*z+VP[13])/w,w}}
      view.project=project;const wl=new Float32Array(8),wr=new Float32Array(2),wh=new Float32Array(2),wd=new Float32Array(2),wn=new Float32Array(4),wsp=new Float32Array(4),ru=unit(R),uu=unit(U);const front=fronts(wells.slice(0,2).map(v=>({far:project(v.at).w,size:v.size,own:v.own})));wells.slice(0,2).forEach((v,i)=>{const p=project(v.at);if(p.w>1){wl.set([p.x,p.y,v.a,front[i]],i*4);wr[i]=min(.8,v.size*P.b/p.w);if(v.own)wh[i]=P.b/p.w;wd[i]=v.dark??0;wn.set([p.w,v.lean??0],i*2);if(v.dark>0){const tw=cross(unit(v.axis??[0,1,0]),unit([v.at[0]+offB[0],v.at[1]+offB[1],v.at[2]+offB[2]]));wsp.set([dot(tw,ru),dot(tw,uu)],i*2)}}})
      const prior=null
      const first=!was||cut,then=prior?.time??wasAt,from=prior?.eye??wasEye
      const swift=fieldView&&!first&&!calm&&time>then?lensSpeed(hypot(...sub(eye,from))/(time-then)):0
      const lens={...paint.ink(see.slice(0,2).map(v=>hypot(v.at[0]+offB[0],v.at[1]+offB[1],v.at[2]+offB[2]))),uTex:pic,uSpread:crisp?spread*.72:spread,uDepth:T.deep,uBloom:T.bloom[0].t,uNoise:noiseTex,uWas:first?VP:(prior?.VP??was),uF:f,uR:R.map(x=>x/P.a),uU:U.map(x=>x/P.b),uMove:first?[0,0,0]:sub(eye,from),uGo:go,uRes:[W,H],uScale:[1,1],uN:N,uBeta:beta,uBlur:first||crisp?0:blur,uKeepAt:keepAt(clearFolk,offB),uT:time,uKick:kick,uDim:dim,uExpo:gain,uPassage:calm?0:passage,uWell:wl,uWellR:wr,uHold:wh,uDark:wd,uLean:wn,uSpin:wsp,...inAir(dust,offB,sunCol,zen),uSun:sun,uDoor:door?[door.front,door.draw,door.calm?door.veil:0,1+(door.ring??0)]:[0,0,0,0],uAir:[near.R,near.air,max(.6,height(near,eyeT))]}
      const inked=view.brush?{gl,W,H,project,deep:T.deep,brush:noiseTex,who:pic,b:P.b}:null;
      const inkPlate=inked?view.brush.begin(inked):null
      const stock=dawnShot&&fieldView&&!inkPlate&&!calm&&!inSpace?
        daylightPair(gl,T,W,H,tex,frameOf,dawnShot):null
      lens.uDawnMode=stock?.mode??0;lens.uDawnPrior=stock?.previous??noiseTex
      gl.bindFramebuffer(gl.FRAMEBUFFER,inkPlate??stock?.target??null);gl.viewport(0,0,W,H);use(S.last,clearThrough(lens,clearLook({crisp,calm,swift}),{first:first||fieldView&&crisp&&!(swift>0),aired:seen_,dots:W/max(1,canvas.clientWidth||W)}));quad();if(stock)finishDaylight(gl,W,H,stock);if(inked){view.brush.end(inked);now=null} // the greatest hit, in ink (greatest.look.mjs), when a page asked for it
      was=VP;wasEye=[...eye];wasAt=time;view.light={sun,color:sunCol,zenith:zen,horizon:horA,gain};view.stats={W,H,chunks:vis.length,faces:show?sheet(grid).faces:0,cubes,airs,wait:show?sheet(grid).wait.size:0}
    },
    // The structure around the star, one dimension further out than ours.
    crown(eye,origin,time,level_=null){
      const p=shadow4(time),k=heart.size/1.62,at=p.map(v=>level_?level_.home([0,1,2].map(i=>(sky_.heart??heart).at[i]+v[i]*k-level_.eye[i])).map((x,i)=>x+eye[i]-origin[i]):[0,1,2].map(i=>(sky_.heart??heart).at[i]-origin[i]+v[i]*k)),far=hypot(...sub(heart.at,eye))
      for(const [i,j] of cell24.edges){const w=(p[i][3]+p[j][3])*.5,t=(w+1)/2,near=1.1+.9*t,g=[1.5*t+.35,.62*t+.42,.30*t+1.35*(1-t)].map(x=>x*(.38+.75*t));glow(at[i],at[j],58*near,4,...g)}
      for(let i=0;i<24;i++){const t=(p[i][3]+1)/2;glow(at[i],at[i],210+190*t,0,2.6*t+.5,1.3*t+.6,.7*t+1.6*(1-t))}
      return far
    }
  }
  return view
}

// --- a fighter made of blocks, posed by what it is doing
const qmul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],turnq=(ax,a)=>[ax[0]*sin(a/2),ax[1]*sin(a/2),ax[2]*sin(a/2),cos(a/2)],spin=(q,v)=>{const t=cross(q,v),w=cross(q,[t[0]+q[3]*v[0],t[1]+q[3]*v[1],t[2]+q[3]*v[2]]);return [v[0]+2*w[0],v[1]+2*w[1],v[2]+2*w[2]]}
const frame=(x,y,z)=>{const t=x[0]+y[1]+z[2];let q;if(t>0){const s=sqrt(t+1)*2;q=[(y[2]-z[1])/s,(z[0]-x[2])/s,(x[1]-y[0])/s,s/4]}else if(x[0]>y[1]&&x[0]>z[2]){const s=sqrt(1+x[0]-y[1]-z[2])*2;q=[s/4,(y[0]+x[1])/s,(z[0]+x[2])/s,(y[2]-z[1])/s]}else if(y[1]>z[2]){const s=sqrt(1+y[1]-x[0]-z[2])*2;q=[(y[0]+x[1])/s,s/4,(z[1]+y[2])/s,(z[0]-x[2])/s]}else{const s=sqrt(1+z[2]-x[0]-y[1])*2;q=[(z[0]+x[2])/s,(z[1]+y[2])/s,s/4,(x[1]-y[0])/s]}return q}
const slerp=(a,b,t)=>{const d=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3],s=d<0?-1:1,o=a.map((x,k)=>x+(b[k]*s-x)*t),l=hypot(...o);return o.map(x=>x/l)}
// Rule: a feather or a ray stands for a share of the armour. Mass: the blocks that make its curve.
const GROW=1.6 // the law hits from 4.6 m away, so bodies are drawn large enough to meet there
function wings(put,{share,open,time,glowing}){ // Aster: two ram's horns and a pair of wings
  for(const s of [-1,1]){
    for(let k=0;k<8;k++){const a=-.5+k*.62,R=.40-k*.028;put([s*(.40+R*cos(a)*.85),1.46+R*sin(a),-.10-k*.018],.17-k*.012,k%3===2?3:1)}
    const spread=max(0,open),shut=max(0,-open),beat=.10*sin(time*(2.2+7*spread));for(let j=0;j<6;j++){const n=6-(j>>1),left=share*1.35-.35-(j+(s>0?.5:0))/6.5;if(left<0)continue
      const up=.95-j*.30-spread*.50+beat*(1-j*.1)+shut*.3,len_=1.95-j*.17;for(let k=1;k<=n+1;k++){const t=k/(n+1),bend=up-t*t*(.55-.2*spread);put([s*(.24+cos(bend)*len_*t*(1-.45*spread)*(1-.62*shut)),.62+sin(bend)*len_*t*(1-.35*spread)-j*.05,-.42-.10*j*.3-t*(.25+1.25*spread)+shut*t*1.5],.215-.075*t,k>n?3:j<2&&k<3?0:k>n-2?1:0,k>n?glowing*60:0)}}}
}
function blackSun(put,{share,turned,cloak,glowing,alarm}){ // Oro: a black sun behind the shoulders, and a cloak
  const at=[0,1.02,-.55],N=14;for(let j=0;j<N;j++){const a=j/N*2*PI+turned,c=cos(a),d=sin(a);put([c*.92,at[1]+d*.92,at[2]],.20,1)
    if(j/N<share*1.35-.35)for(let k=1;k<=(j%2?2:4);k++)put([c*(.95+k*.19),at[1]+d*(.95+k*.19),at[2]-.02*k],.17-.028*k,2,24+glowing*110+alarm*40)}
  for(let j=0;j<4;j++){const a=j/4*PI;for(let k=-3;k<=3;k++)if(k||!j)put([cos(a)*k*.2,at[1]+sin(a)*k*.2,at[2]-.06],.21,3)}
  for(let j=-2;j<=2;j++)for(let k=0;k<8;k++){const t=k/7,sway=.10*sin(turned*3+j*.8+k*.6)*t;put([j*.19*(1+.35*t)-cloak[0]*t*1.6+sway,.55-(1.95*t)*(1-min(.75,hypot(...cloak)*.6))-cloak[1]*t*1.5,-.40-.42*t-max(-.2,cloak[2])*t*1.9],.20-.03*t,k>6?1:0)}
}
// dressed: paint is four look ids (main, trim, light, deep), dress lays what it wears. Left out, 0 is Aster and 1 is Oro.
// Reading: the colour of the dust a body's light raises. Rule: a grain catches the star on its disc and gives it back all round, a quarter of what a wall facing the star gives.
const DUST=[.80,.60,.43]
// The dust that light keeps in the air, as both pictures tell it to the card: the two thickest columns, from the eye.
export function inAir(dust,off,sunCol,zen){const at=new Float32Array(8),up=new Float32Array(4);[...dust].sort((a,b)=>b.thick*b.foot*b.tall-a.thick*a.foot*a.tall).slice(0,2).forEach((q,i)=>{at.set([...q.at.map((v,k)=>v+off[k]),q.foot],i*4);up.set([q.tall,q.thick],i*2)});return {uDust:at,uDustUp:up,uDustC:sunCol.map((v,k)=>DUST[k]*(v*.25+zen[k]))}}
export function makePuppet(i,full,{paint=wears[i?1:0],dress=i?blackSun:wings}={}){
  let q=null,tumble=0;let turned=0,open=0,cloak=[0,0,0];const pose=new Float64Array(9),hand=[0,0,0],tip=[0,0,0],head={at:[0,0,0],q:[0,0,0,1]};const CELLS=.2*GROW
  const parts=[];for(let y=0;y<13;y++)for(let z=0;z<4;z++)for(let x=0;x<7;x++)if(full.get(x,y,z)){const side=x-3,leg=y<5,head=y>10,arm=!leg&&!head&&abs(side)===3;parts.push({x,y,z,id:full.get(x,y,z),side,part:leg?(side<0?3:4):head?5:arm?(side<0?1:2):0})}
  const pivot=[[0,0,0],[-.52,.72,0],[.52,.72,0],[-.26,-.36,0],[.26,-.36,0],[0,.82,0]].map(p=>p.map(v=>v*GROW)),whole=parts.length
  return {hand,tip,head,paint,draw(view,f,x,{dt,time,glowing=0,alarm=0,bare=false}){ // bare: only what it wears, for one who is inside another
    const sp=hypot(...f.v),dir=sp>1?f.v.map(v=>v/sp):[0,0,0],lean=min(.88,max(0,sp-30)/230)*(f.guard>=0?.25:1),a=f.act
    let up=unit([dir[0]*lean,1-lean*.9+dir[1]*lean,dir[2]*lean]),fw=f.face;const k=fw[0]*up[0]+fw[1]*up[1]+fw[2]*up[2];let z=unit([fw[0]-up[0]*k,fw[1]-up[1]*k,fw[2]-up[2]*k]);const rx=cross(up,z);let goal=frame(rx,up,z)
    if(f.down>.12){tumble+=dt*(9+sp*.03);goal=qmul(goal,turnq(unit([1,.25,.4]),-tumble))}else tumble*=exp(-dt*8)
    q=q?slerp(q,goal,1-exp(-dt*(f.down>.12?30:12))):goal
    // arms: forward lift, spread. legs: forward lift. All of them lag a little.
    const want=f.down>.12?[1.9,.9,1.4,.8,.5,-.7,0,.3,0]:f.guard>=0?[-1.75,-.62,-1.75,-.62,.25,-.12,0,-.1,0]:a?(a.live?[.9,.35,-2.75,.05,.35,-.35,.5,0,0]:[-.7,.3,1.5,.55,.2,-.35,-.7,0,0]):glowing>0?[-1.6,-.2,-1.6,-.2,.15,-.2,0,0,0]:sp>120?[.75,.22,.75,.22,.12+.1*sin(time*9),.2-.1*sin(time*9),0,-.5*lean,0]:[.12+.1*sin(time*1.7+i),.32,.1-.1*sin(time*1.7+i),.32,.16+.08*sin(time*1.3),-.2,0,0,0]
    const e=1-exp(-dt*(a?.live?38:17));for(let j=0;j<9;j++)pose[j]+=(want[j]-pose[j])*e
    const twist=turnq([0,1,0],pose[6]),rot=[twist,qmul(twist,qmul(turnq([1,0,0],pose[0]),turnq([0,0,1],-pose[1]))),qmul(twist,qmul(turnq([1,0,0],pose[2]),turnq([0,0,1],pose[3]))),turnq([1,0,0],pose[4]),turnq([1,0,0],pose[5]),turnq([1,0,0],pose[7])],all=rot.map(r=>qmul(q,r))
    const pulse=9+6*sin(time*5+i*2)+alarm*26+glowing*80;let kept=0
    for(const p of parts){const pv=pivot[p.part],o=[p.side*CELLS-pv[0],(p.y-6)*CELLS-pv[1],(p.z-1.5)*CELLS-pv[2]],w=spin(rot[p.part],o),b=p.part===1||p.part===2?spin(twist,pv):pv,l=spin(q,[w[0]+b[0],w[1]+b[1],w[2]+b[2]]),r=all[p.part],id=f.armour.get(p.x,p.y,p.z)
      if(id)kept++;if(bare)continue;view.cube(x[0]+l[0],x[1]+l[1],x[2]+l[2],(id?.15:.165)*GROW,...r,paint[2],id?pulse:pulse+60,128,i|8)
      if(id)view.cube(x[0]+l[0],x[1]+l[1],x[2]+l[2],.214*GROW,...r,p.part===5&&p.y===12?paint[3]:id===5?paint[1]:p.id===1?paint[3]:paint[0],alarm*12,(p.x*31+p.y*17+p.z*7)&255,i|4|8)}
    head.q=all[5];spin(q,pivot[5]).forEach((v,k)=>{head.at[k]=x[k]+v})
    const w=spin(all[2],[0,-1.05*GROW,0]),e2=spin(all[2],[0,-3.3*GROW,.5]),b=spin(q,spin(twist,pivot[2]));for(let k=0;k<3;k++){hand[k]=x[k]+b[k]+w[k];tip[k]=x[k]+b[k]+e2[k]}
    // What it wears. Each piece stands for a share of the armour, so you can read a fighter's health from across the city.
    const rush=min(1,max(0,(sp-40)/200)),shut=f.guard>=0?1:0,k2=1-exp(-dt*7);open+=((shut?-1:rush)-open)*k2;turned+=dt*(.35+rush*2.6+glowing*7)
    const back=[-q[0],-q[1],-q[2],q[3]],wind=spin(back,f.v);for(let k=0;k<3;k++)cloak[k]+=(wind[k]/150-cloak[k])*(1-exp(-dt*5))
    dress((o,s,id,heat=0,r=all[0])=>{const l=spin(r,[o[0]*GROW,o[1]*GROW,o[2]*GROW]);view.cube(x[0]+l[0],x[1]+l[1],x[2]+l[2],s*GROW,...r,paint[id],heat,128,i|8)},{share:kept/whole,open,time,turned,cloak,glowing,alarm})
    return q
  }}
}
export {qmul,turnq,spin,unit,cross,sub,dot,wings,blackSun}

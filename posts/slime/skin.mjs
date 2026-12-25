// Puts the slime where the fight draws its city. The picture (fight/view.mjs) asks an object called `smooth` for its walls; this is one.
//
// Rule: the fight keeps its cells and decides everything. This hears which cells changed, has their thread let the slime flow there, and draws bodies and drops.
//       Nothing here is ever told back to the fight.
import {worlds} from '../../fight/voyage.mjs'
import {AFAR} from '../../fight/view.mjs'
import {STRIDE} from './bodies.mjs'
import {matrix} from './far.mjs'
import {tintOf} from './tints.mjs'
import {radius,splash,stretch,BEADS} from './law.mjs'
import {bodyVS,bodyFS,dropVS,dropFS,HITS} from './look.mjs'
const {hypot,sqrt,min,max,abs,floor,cos,sin,exp}=Math
const UNIT=11,CELL=2,SIDE=16,ONE=[1,0,0,0,1,0,0,0,1],FLOATS=24
const mulv=(m,v)=>[0,1,2].map(k=>m[k]*v[0]+m[3+k]*v[1]+m[6+k]*v[2]),mulm=(a,b)=>[0,1,2].flatMap(c=>mulv(a,b.slice(c*3,c*3+3)))
// How a falling piece stands, from where it was built (the same sum as city/join `pose`).
export function pose(q,back=0,o=[0,0,0]){const g=q.angle+q.spin*back,c=cos(g),d=sin(g),w=q.way,a=q.axis,put=p=>{const out=p[0]*w[0]+p[2]*w[2],side=p[0]*a[0]+p[2]*a[2],flat=out*c+p[1]*d;return [w[0]*flat+a[0]*side,p[1]*c-out*d,w[2]*flat+a[2]*side]};return {spin:[...put([1,0,0]),...put([0,1,0]),...put([0,0,1])],put,at:[0,1,2].map(k=>q.at[k]+o[k]+q.v[k]*back)}}
// Where a piece stood in the city: the place most of its blocks agree on.
export function rootOf(blocks,{X,Z}){const n=new Map();let best=null;for(let j=0;j<blocks.length;j+=1+floor(blocks.length/200)){const {home:h,o}=blocks[j],r=[h%X-o[0]/2,floor(h/(X*Z))-o[1]/2,floor(h/X)%Z-o[2]/2],k=r.map(v=>Math.round(v*8)).join(),e=n.get(k)??{r,n:0};e.n++;n.set(k,e);if(!best||e.n>best.n)best=e}return best.r}
const cellOf=(b,root,{X,Y,Z})=>{const [x,y,z]=[0,1,2].map(k=>Math.round(root[k]+b.o[k]/2));return x<0||y<0||z<0||x>=X||y>=Y||z>=Z?-1:x+X*(z+Z*y)}
// A ball of triangles.
export function ball(cut){let v=[[0,1,0],[0,-1,0],[1,0,0],[-1,0,0],[0,0,1],[0,0,-1]],t=[[0,4,2],[0,2,5],[0,5,3],[0,3,4],[1,2,4],[1,5,2],[1,3,5],[1,4,3]];for(let n=0;n<cut;n++){const mid=new Map(),half=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(!mid.has(k)){const m=v[a].map((x,i)=>x+v[b][i]),l=hypot(...m);mid.set(k,v.push(m.map(x=>x/l))-1)}return mid.get(k)};t=t.flatMap(([a,b,c])=>{const d=half(a,b),e=half(b,c),g=half(c,a);return [[a,d,g],[d,b,e],[g,e,c],[d,e,g]]})}return {data:new Float32Array(v.flat()),index:new Uint16Array(t.flat())}}
const WHOLE=new WeakMap(),wholeOf=g=>{let w=WHOLE.get(g);if(!w)WHOLE.set(g,w=g.cells.slice());return w}

export function makeSkin(gl,{phone=false,calm=false,look,grids=[],spawn=()=>new Worker(new URL('./thread.mjs',import.meta.url),{type:'module'})}={}){
  const make=(vs,fs,name)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,name,at:null}}
  const LIGHT='#define CHEAP',P={thin:make(bodyVS(LIGHT),bodyFS(LIGHT),'thin'),drip:make(dropVS(LIGHT),dropFS(LIGHT),'drip')};if(!phone){P.body=make(bodyVS(''),bodyFS(''),'body');P.drop=make(dropVS(''),dropFS(''),'drop')}
  const says=gl.getExtension('KHR_parallel_shader_compile'),T2=gl.TEXTURE_2D,T3=gl.TEXTURE_3D
  const brewed=()=>{if(brewed.done)return true;if(off)return false;if(says&&Object.values(P).some(o=>!gl.getProgramParameter(o.p,says.COMPLETION_STATUS_KHR)))return false
    for(const o of Object.values(P)){if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){stop('the card would not take '+o.name+': '+(gl.getAttachedShaders(o.p).map(s=>gl.getShaderInfoLog(s)).join('\n')||gl.getProgramInfoLog(o.p)));return false}
      o.at=new Map();const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i),k=a.name.replace('[0]','');if(!k.startsWith('uDaylight'))o.at.set(k,{l:gl.getUniformLocation(o.p,a.name),t:a.type})}}
    return brewed.done=true}
  const give=(o,bag)=>{for(const k in bag){const u=o.at.get(k);if(!u)continue;const v=bag[k];switch(u.t){case gl.FLOAT:typeof v==='number'?gl.uniform1f(u.l,v):gl.uniform1fv(u.l,v);break;case gl.INT:case gl.SAMPLER_2D:case gl.SAMPLER_3D:gl.uniform1i(u.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(u.l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(u.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(u.l,v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(u.l,false,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(u.l,false,v);break;default:throw new Error('no way to give '+k)}}}
  const hold=(k,t,x)=>{gl.activeTexture(gl.TEXTURE0+UNIT+k);gl.bindTexture(t,x)}
  let off='',frame=0,names=0,pieceNo=0,shown=false,clock=0;const cities=new Map(),byKey=new Map(),stats={chunks:0,triangles:0,drops:0,sent:0,flows:0,late:0}
  const stop=why=>{if(off)return;off=why;for(const c of cities.values()){c.work?.terminate();c.work=null}globalThis.console?.warn('The slime stepped back: '+why)}

  // --- bodies on the card
  function mesh(m){if(!m)return null;const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,m.data,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,m.index,gl.STATIC_DRAW)
    const a=(i,n,t,norm,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,norm,STRIDE,o)};a(0,3,gl.FLOAT,false,0);a(1,3,gl.BYTE,true,12);a(2,1,gl.UNSIGNED_BYTE,true,15);a(3,4,gl.UNSIGNED_BYTE,true,16);a(4,3,gl.UNSIGNED_BYTE,true,20);gl.bindVertexArray(null);stats.sent+=m.data.byteLength+m.index.byteLength
    return {vao,vb,ib,n:m.index.length,type:m.index.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT}}
  const free=m=>{if(m){gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib)}}
  // Colour and thickness, light, and where each slime has its middle: three small boxes of numbers. The card keeps x, z, y.
  function boxes(X,Y,Z,v,had=null){
    const list=had??[0,1,2].map(k=>{const t=gl.createTexture(),deep=k===2?1:phone?1:min(5,1+floor(Math.log2(max(X,Y,Z))));hold(k,T3,t);gl.texStorage3D(T3,deep,gl.RGBA8,X,Z,Y);const f=k===2?gl.NEAREST:gl.LINEAR;gl.texParameteri(T3,gl.TEXTURE_MIN_FILTER,k===2||deep===1?f:gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(T3,gl.TEXTURE_MAG_FILTER,f);for(const w of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(T3,w,gl.CLAMP_TO_EDGE);t.deep=deep;return t})
    const b=v.box,w=b[3]-b[0],h=b[4]-b[1],d=b[5]-b[2];gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER,null);[v.a,v.b,v.c].forEach((data,k)=>{hold(k,T3,list[k]);gl.texSubImage3D(T3,0,b[0],b[2],b[1],w,d,h,gl.RGBA,gl.UNSIGNED_BYTE,data);if(list[k].deep>1&&k===0)gl.generateMipmap(T3);stats.sent+=data.length});gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);return list
  }
  const place=(c,m)=>{let p=c.list.get(m.k);if(!p)c.list.set(m.k,p={k:m.k,mid:m.mid,r:14.5,fine:null,coarse:null});free(p.fine);p.fine=mesh(m.fine);if(m.more)return;free(p.coarse);p.coarse=mesh(m.coarse)}
  const V1deep=t=>{if(t[1].deep>1){hold(1,T3,t[1]);gl.generateMipmap(T3)}}

  // --- a city, and what its thread says
  function cityOf(grid,world=-1,near){
    let c=cities.get(grid);if(c||off)return c;const key=++names,first=wholeOf(grid);c={key,grid,world,ny:grid.X*grid.Z,has:Uint8Array.from(grid.cells,v=>v?1:0),list:new Map(),vol:null,inbox:[],work:null,dressed:false,far:null,marks:[],slabs:new Map(),used:frame};cities.set(grid,c);byKey.set(key,c)
    try{c.work=spawn();c.work.onmessage=e=>{if(e.data.bad)stop(e.data.bad);else c.inbox.push(e.data)};c.work.onerror=e=>{e.preventDefault?.();stop('its thread failed: '+(e.message??''))}}catch(bad){stop('no second thread here: '+bad.message);return c}
    c.work.postMessage({do:'town',key,X:grid.X,Y:grid.Y,Z:grid.Z,cells:first.slice(),now:grid.cells.slice(),look,phone,near});const w=worlds[world];if(w)c.work.postMessage({do:'far',key,name:w.key,seed:w.seed});return c
  }
  function forget(c){c.work?.terminate();for(const p of c.list.values()){free(p.fine);free(p.coarse)}for(const t of c.vol??[])gl.deleteTexture(t);for(const m of c.marks){for(const t of m.vol)gl.deleteTexture(t);for(const p of [...m.fine,...m.coarse])free(p.m)}for(const s of c.far??[])free(s.m);for(const s of c.slabs.values())dropSlab(s);cities.delete(c.grid);byKey.delete(c.key)}
  function take(c){
    let bytes=0;const most=c.dressed?5e6:phone?2e6:9e6;while(c.inbox.length&&bytes<most){const m=c.inbox.shift(),was=stats.sent
      if(m.vol){c.vol=boxes(c.grid.X,c.grid.Y,c.grid.Z,m.vol,c.vol);if(m.whole)V1deep(c.vol)}
      for(const k of m.chunks??[])place(c,k)
      if(m.flow){stats.flows++;c.work?.postMessage({do:'go',key:c.key})}
      if(m.done)c.dressed=true
      if(m.mark)for(const p of m.mark){const vol=boxes(p.X,p.Y,p.Z,p.vol);V1deep(vol);c.marks.push({...p,vol,spin:matrix(p.q),fine:p.fine.map(l=>({mid:l.mid,r:l.r,m:mesh(l)})),coarse:p.coarse.map(l=>({mid:l.mid,r:l.r,m:mesh(l)}))})}
      if(m.lots)c.far=m.lots.map(l=>({mid:l.mid,r:l.r,m:mesh(l)}))
      if(m.piece){const s=[...c.slabs.values()].find(v=>v.n===m.n);if(s){dropSlab(s);const p=m.piece;s.X=p.X;s.Y=p.Y;s.Z=p.Z;s.from=p.from;s.vol=boxes(p.X,p.Y,p.Z,p.vol);V1deep(s.vol);s.mesh=mesh(p.mesh);s.asked=false}}
      bytes+=stats.sent-was}
  }
  const whole=c=>c.dressed&&(worlds[c.world]?!!c.far:true)

  // --- what the fight says
  // A slow machine gets a cheaper slime, never a square one: first the fine skin only near by, then the light version of everything.
  let ease=0,slow=1/60,held=0;const weigh=raw=>{if(raw>.2)return;slow+=(raw-slow)*.03;held+=raw;if(held>3&&slow>1/38&&ease<2){ease++;held=0}}
  const hits=Array.from({length:HITS},()=>({at:[0,0,0],deep:0,t:99})),ghosts=[]
  function knock(at,deep){if(calm)deep*=.4;let h=hits[0];for(const q of hits){if(q.t<.35&&hypot(q.at[0]-at[0],q.at[1]-at[1],q.at[2]-at[2])<7){q.deep=max(q.deep,deep);return}if(q.t>h.t)h=q}h.at=[...at];h.deep=deep;h.t=0}
  function hear(grid,dirty){
    const c=cities.get(grid);if(!c||off)return;const at=[],to=[];let gone=0,x_=0,y_=0,z_=0,back=0
    for(const i of dirty){const v=grid.cells[i];if((v?1:0)===c.has[i])continue;c.has[i]=v?1:0;at.push(i);to.push(v);const x=(i%grid.X+.5-grid.X/2)*CELL,y=(floor(i/c.ny)+.5)*CELL,z=(floor(i/grid.X)%grid.Z+.5-grid.Z/2)*CELL;if(v){back++;if(ghosts.length<1500)ghosts.push({p:[x,y,z],id:v,t:0,h:i})}else{gone++;x_+=x;y_+=y;z_+=z}}
    if(!at.length)return;c.work?.postMessage({do:'tell',key:c.key,at,to});if(gone){const k=[x_/gone,y_/gone,z_/gone];knock(k,min(2.4,.7+gone*.10))}else if(back&&ghosts.length)knock(ghosts[ghosts.length-1].p,-.35)
  }

  // --- drops
  const MOST=phone?1800:5200,df=new Float32Array(MOST*FLOATS),balls=[ball(phone?1:2),ball(3)].map(b=>{const vb=gl.createBuffer(),ib=gl.createBuffer(),vao=gl.createVertexArray();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,b.data,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.index,gl.STATIC_DRAW);return {vao,vb,ib,n:b.index.length}}),dropBuf=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,dropBuf);gl.bufferData(gl.ARRAY_BUFFER,df.byteLength,gl.DYNAMIC_DRAW);for(const b of balls){gl.bindVertexArray(b.vao);gl.bindBuffer(gl.ARRAY_BUFFER,dropBuf);for(let i=1;i<7;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,FLOATS*4,(i-1)*16);gl.vertexAttribDivisor(i,1)}}gl.bindVertexArray(null)
  let drops=0,mains=0,sentDrops=false;const mainAt=new Int32Array(MOST),R1=radius(BEADS),R0=radius(1),up=[]
  function bead(x,y,z,r,ax,ay,az,s,id,heat,seed,tint=null){if(drops>=MOST)return -1;const j=drops*FLOATS,[c,g]=tint??tintOf(id,look);df[j]=x;df[j+1]=y;df[j+2]=z;df[j+3]=r;df[j+4]=ax;df[j+5]=ay;df[j+6]=az;df[j+7]=s;df[j+8]=df[j+9]=df[j+10]=df[j+11]=0;df[j+12]=c[0];df[j+13]=c[1];df[j+14]=c[2];df[j+15]=heat;df[j+16]=g[0];df[j+17]=g[1];df[j+18]=g[2];df[j+19]=seed;df[j+20]=c[0];df[j+21]=c[1];df[j+22]=c[2];df[j+23]=0;return drops++}
  const link=(a,b)=>{const i=a*FLOATS,j=b*FLOATS;for(let k=0;k<3;k++){df[i+8+k]=df[j+k]-df[i+k];df[i+20+k]=df[j+12+k]}df[i+11]=df[j+3]}
  // A loose block of the fight, with its speed: one drop, or a drop that trails beads. True: it is drawn here.
  function loose(L,n,x,y,z,near){
    if(off||!shown)return false;const j=n*3,vx=L.v[j],vy=L.v[j+1],vz=L.v[j+2],sp=hypot(vx,vy,vz),mode=L.mode[n],h=L.home[n],id=L.id[n],k=sp>1?1/sp:0,a=[vx*k,sp>1?vy*k:1,vz*k],s=sp>1?stretch(sp)[0]:1,seed=((h*37)%101)/101,heat=mode>1?.8:mode===1?.35:max(0,.7-L.age[n]*2),list=phone||drops>MOST*.6?null:splash(sp,h)
    if(!list||list.length===1){const m=bead(x,y,z,R1*near,a[0],a[1],a[2],s,id,heat,seed);if(m>=0)mainAt[mains++]=m;return true}
    let last=-1;const u=abs(a[1])<.9?[0,1,0]:[1,0,0],e=[a[1]*u[2]-a[2]*u[1],a[2]*u[0]-a[0]*u[2],a[0]*u[1]-a[1]*u[0]],el=1/(hypot(...e)||1),g=e.map(v=>v*el),w=[a[1]*g[2]-a[2]*g[1],a[2]*g[0]-a[0]*g[2],a[0]*g[1]-a[1]*g[0]]
    for(const [i,d] of list.entries()){const r=radius(d.beads)*near,b=-d.back*R1*s*.92*near,q=[0,1,2].map(k=>a[k]*b+(g[k]*d.side[0]+w[k]*d.side[1])*R1*near),m=bead(x+q[0],y+q[1],z+q[2],r,a[0],a[1],a[2],i?1.15:s,id,heat,seed+i*.13);if(m<0)break;if(i)link(m,last);if(i===1)link(last,m);last=m}
    return true
  }
  // Anything else the fight would draw as a cube. flag 12: a part of a body somebody lives in, and that is not ours.
  function lump(x,y,z,s,a,b,c,d,id,heat=0,hash=128,flag=0){if(off||!shown||flag&12)return false;if(s<.03)return true;const m=bead(x,y,z,s*.62,0,1,0,1,id,heat/60,hash/256);if(m>=0&&s>1&&!(flag&AFAR))mainAt[mains++]=m;return true}
  // Slow drops that lie close are one body. Each looks for the nearest other one.
  function meet(){const G=2.8,at=new Map();for(let i=0;i<mains;i++){const j=mainAt[i]*FLOATS,k=floor(df[j]/G)*73856093^floor(df[j+1]/G)*19349663^floor(df[j+2]/G)*83492791,l=at.get(k);if(l)l.push(mainAt[i]);else at.set(k,[mainAt[i]])}
    for(let i=0;i<mains;i++){const m=mainAt[i],j=m*FLOATS,x=floor(df[j]/G),y=floor(df[j+1]/G),z=floor(df[j+2]/G);let best=-1,bd=3.6*3.6;for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let c=-1;c<2;c++){const l=at.get((x+a)*73856093^(y+b)*19349663^(z+c)*83492791);if(l)for(const o of l){if(o===m)continue;const q=o*FLOATS,d=Math.pow((df[q]-df[j]),2)+Math.pow((df[q+1]-df[j+1]),2)+Math.pow((df[q+2]-df[j+2]),2);if(d<bd&&d>.09){bd=d;best=o}}}if(best>=0)link(m,best)}}

  // --- pieces that fall whole
  const dropSlab=s=>{free(s.mesh);s.mesh=null;for(const t of s.vol??[])gl.deleteTexture(t);s.vol=null}
  function slab(grid,q,back,o){const c=cities.get(grid);if(!c||off||!shown)return false;const n=q.blocks.length;if(!n)return true;let s=c.slabs.get(q)
    if(!s){const root=rootOf(q.blocks,grid);s={n:0,mesh:null,vol:null,asked:false,count:0,root,zero:[root[0]*2+1-grid.X,root[1]*2+1,root[2]*2+1-grid.Z],when:0};c.slabs.set(q,s)}
    if(!s.asked&&n!==s.count&&(!s.count||n<s.count*.96||frame-s.when>15)){s.asked=true;s.count=n;s.when=frame;s.n=++pieceNo;c.work?.postMessage({do:'piece',key:c.key,n:s.n,at:q.blocks.map(w=>cellOf(w,s.root,grid)).filter(i=>i>=0)})}
    const p=pose(q,back,o);s.spin=p.spin;s.pose=p;s.seen=frame;return true}

  // --- the picture
  const inFront=(m,p,r,a,b)=>{const w=m[3]*p[0]+m[7]*p[1]+m[11]*p[2]+m[15];return w>-r&&abs(m[0]*p[0]+m[4]*p[1]+m[8]*p[2]+m[12])<max(w,0)+r*(a+1)*1.05&&abs(m[1]*p[0]+m[5]*p[1]+m[9]*p[2]+m[13])<max(w,0)+r*(b+1)*1.05}
  function prepare({grid,world,bag}){frame++;shown=false;if(off||!grid)return false;const c=cityOf(grid,world);if(!c||off||!brewed())return false;c.used=frame;for(const v of cities.values())take(v);for(const [q,s] of c.slabs)if(s.seen<frame-2){dropSlab(s);c.slabs.delete(q)}
    if(frame%30===0&&!phone&&[...cities.values()].every(whole)){const k=grids.findIndex(g=>!cities.has(g));if(k>=0)cityOf(grids[k],k)}
    if(phone&&frame%60===0)for(const v of [...cities.values()])if(v!==c&&frame-v.used>600)forget(v)
    clock=calm?0:bag.uT;shown=whole(c);return shown}
  const common=o=>({uVP:o.VP,uTown:o.off,uSea:o.off[1],uTime:clock,uLamp:o.bag.uLamp,uLampC:o.bag.uLampC,uSee:o.bag.uSee,uSeeC:o.bag.uSeeC,uNoise:UNIT+4,uPic:UNIT+3,uRes:o.size??[1,1],uV0:UNIT,uV1:UNIT+1,uV2:UNIT+2,uSun:1})
  const start=(p,o,flip,apart=false)=>{gl.useProgram(p.p);o.day(p.p,flip,apart);hold(3,T2,flip?o.bag.uNoise:o.pic??o.bag.uNoise);hold(4,T2,o.bag.uNoise);give(p,{...common(o),uFlip:flip?1:0})}
  // One body: where it is, how it is turned, and its three boxes. Only the parts before the lens, the nearest first.
  function body(p,o,{vol,X,Y,Z,cell,spin,move,parts,flip,struck=false}){
    if(vol)vol.forEach((t,k)=>hold(k,T3,t));give(p,{uBox:[X,Y,Z],uCell:cell,uSpin:spin,uMove:move,uHit:struck?hits.flatMap(h=>[...h.at.map((v,k)=>v+(k===1?0:k?Z:X)*cell/2),h.t<3?h.deep:0]):new Float32Array(HITS*4),uHitT:hits.map(h=>h.t)});const show=[]
    for(const q of parts){const w=mulv(spin,q.mid.map(v=>v*cell)).map((v,k)=>v+move[k]);if(flip)w[1]=2*(o.off[1]-.35)-w[1];if(inFront(o.VP,w,q.r*cell+3,o.a,o.b))show.push([w[0]*w[0]+w[1]*w[1]+w[2]*w[2],q])}
    show.sort((a,b)=>a[0]-b[0]);let tris=0;for(const [d,q] of show){const m=q.m??(flip||phone||d>[260*260,110*110,60*60][ease]?q.coarse??q.fine:q.fine??q.coarse);if(!m)continue;gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,m.type,0);tris+=m.n/3}stats.chunks+=show.length;return tris}
  const cityMove=(c,at)=>[at[0]-c.grid.X*CELL/2,at[1],at[2]-c.grid.Z*CELL/2]
  function draw(kind,o){
    const c=cities.get(o.grid),flip=kind==='mirror';if(!shown||!c)return false;let tris=0;const p=flip||phone||ease>1?P.thin:P.body;if(!flip)stats.chunks=0
    start(p,o,flip);tris+=body(p,o,{vol:c.vol,X:c.grid.X,Y:c.grid.Y,Z:c.grid.Z,cell:CELL,spin:ONE,move:cityMove(c,o.off),parts:[...c.list.values()],flip,struck:true})
    for(const u of up){if(u.name!==worlds[c.world]?.key)continue;for(const m of c.marks){let spin=m.spin,local=m.corner;if(m.pin){const g=u.turn(m.i),z=[cos(g),sin(g),0,-sin(g),cos(g),0,0,0,1];spin=mulm(m.spin,z);const e=mulv(z,m.corner.map((v,k)=>v-m.pin[k]));local=e.map((v,k)=>v+m.pin[k]);tris+=body(p,o,{...m,spin,move:mulv(m.spin,local).map((v,k)=>v+m.foot[k]+u.at[k]+o.from[k]),parts:flip||phone?m.coarse:m.fine,flip})}else tris+=body(p,o,{...m,spin,move:mulv(spin,local).map((v,k)=>v+m.foot[k]+u.at[k]+o.from[k]),parts:flip||phone?m.coarse:m.fine,flip})}
      if(c.far){if(p!==P.thin)start(P.thin,o,flip);tris+=body(P.thin,o,{vol:null,X:1,Y:1,Z:1,cell:1,spin:ONE,move:u.at.map((v,k)=>v+o.from[k]),parts:c.far,flip})}}
    if(flip&&drops&&!o.apart)showDrops(o,true);gl.bindVertexArray(null);if(!flip)stats.triangles=tris;return true
  }
  function showDrops(o,flip){const c=cities.get(o.grid),p=flip||phone||ease>1?P.drip:P.drop;start(p,o,flip,o.apart&&!flip);hold(0,T3,c.vol[0]);give(p,{uMove:o.from,uBox:[c.grid.X,c.grid.Y,c.grid.Z],uCell:CELL,uShade:o.apart?0:1,uTown:o.apart?o.off:cityMove(c,o.off)});if(!sentDrops){meet();gl.bindBuffer(gl.ARRAY_BUFFER,dropBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,df,0,drops*FLOATS);sentDrops=true}
    const b=balls[flip||drops>1400?0:1];gl.bindVertexArray(b.vao);gl.drawElementsInstanced(gl.TRIANGLES,b.n,gl.UNSIGNED_SHORT,0,drops)}
  function moving(o){
    if(!shown)return false;const c=cities.get(o.grid);if(!c)return false;const falling=[...cities.values()].flatMap(v=>[...v.slabs.values()].filter(s=>s.seen>=frame-1&&s.mesh));if(falling.length){const p=phone||ease>1?P.thin:P.body;start(p,o,false,o.apart);for(const s of falling){const corner=s.from.map((v,k)=>v*CELL-(k===0?c.grid.X:k===2?c.grid.Z:0)-s.zero[k]),e=s.pose.put(corner);body(p,o,{vol:s.vol,X:s.X,Y:s.Y,Z:s.Z,cell:CELL,spin:s.spin,move:s.pose.at.map((v,k)=>v+e[k]+o.from[k]),parts:[{mid:[s.X/2,s.Y/2,s.Z/2],r:hypot(s.X,s.Y,s.Z)/2,m:s.mesh}]})}}
    for(const g of ghosts){const k=1-g.t/.34;if(k>0)bead(g.p[0],g.p[1],g.p[2],R1*k*(2-k),0,1,0,1,g.id,.3,(g.h*37%101)/101)}
    if(drops)showDrops(o,false);stats.drops=drops;gl.bindVertexArray(null);return true
  }
  const far=(name,at,turn)=>{if(off||!shown)return false;up.push({name,at,turn});return true}
  function step(raw){weigh(raw);const d=min(.05,max(0,raw));for(const h of hits)h.t+=d;for(let i=ghosts.length-1;i>=0;i--)if((ghosts[i].t+=d)>.34)ghosts.splice(i,1)}
  return {hear,blow(){},knock,prepare,draw,moving,slab,lump,loose,far,step,stats,hits,
    forget(grid){const c=cities.get(grid);if(c)forget(c)},
    begin(){drops=0;mains=0;sentDrops=false;up.length=0},
    ready(grid,world,most=12000,near){const c=cityOf(grid,world,near);if(off||!c)return Promise.resolve(false);return new Promise(go=>{const end=performance.now()+most,pump=()=>{if(off)return go(false);take(c);if(whole(c)&&brewed())return go(true);if(performance.now()>end)return go(false);setTimeout(pump,8)};pump()})},
    get off(){return off},get ease(){return ease},set ease(v){ease=v;held=-1e9},busy:grid=>{const c=cities.get(grid);return !c||!whole(c)||c.inbox.length>0},
    end(){off=off||'over';for(const c of [...cities.values()])forget(c);for(const o of Object.values(P))gl.deleteProgram(o.p);for(const b of balls){gl.deleteBuffer(b.vb);gl.deleteBuffer(b.ib);gl.deleteVertexArray(b.vao)}gl.deleteBuffer(dropBuf)}}
}
export function wear(view,{phone,calm,grids}){
  const skin=makeSkin(view.gl,{phone,calm,grids,look:view.look}),{cube,begin}=view;view.smooth=skin;view.begin=()=>{skin.begin();begin()}
  view.cube=(...a)=>{if(!skin.lump(...a))cube(...a)};return skin
}

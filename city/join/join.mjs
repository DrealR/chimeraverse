// The fight's city, drawn as one smooth thing. The page opens it with ?city=smooth; without that word nothing in this folder is ever loaded.
//
// Rule: the fight keeps its blocks and decides everything. This hears which blocks changed (`hear`), has the skin near them grown again beside the fight (thread.mjs),
//       and draws it where the blocks were drawn (`draw`). What it cannot do in time it leaves to the blocks: they are still there, ready, behind it.
// Mass: the skin (cloth.mjs), the light on it (light.mjs), the lumps a broken wall leaves (`lump`), and the towers that fall in one piece (`slab`).
import {worlds,heart} from '../../fight/voyage.mjs'
import {coat} from './rattle/laws.mjs'
import {NOBODY} from '../../fight/gaze/law.mjs'
import {AFAR} from '../../fight/view.mjs'
import {makeWares} from './wares.mjs'
import {paints} from '../../fight/city.mjs'
import {wallVS,wallFS,lumpVS,lumpFS,shadeVS,shadeFS} from './light.mjs'
import {STRIDE,SIDE} from './cloth.mjs'
import {workshop} from '../../fight/smooth-city/workshop.mjs'
const {hypot,sqrt,min,max,abs,floor,cos,sin,PI}=Math
const UNIT=11,PATCHES=[9,9,5],HALF=144,TALL=160 // the first card slot past daylight's two, and the size of a city in metres
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],unit=a=>{const l=hypot(...a)||1;return a.map(v=>v/l)},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const ONE=[1,0,0,0,1,0,0,0,1],MOST=2000,OUT=2700 // blocks in one mend, and how many pictures a blown window stays out: 45 seconds at 60 a second

// Where the sun stands to look at a whole city at once: every point of it lands on the sheet, and nothing outside is asked about.
export function sunCamera(way){
  const z=way.map(v=>-v),x=unit(cross(abs(z[1])>.9?[1,0,0]:[0,1,0],z)),y=cross(z,x),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9]
  for(let k=0;k<8;k++){const p=[k&1?HALF:-HALF,k&2?TALL:-4,k&4?HALF:-HALF];[x,y,z].forEach((a,i)=>{const v=dot(a,p);lo[i]=min(lo[i],v-1);hi[i]=max(hi[i],v+1)})}
  const o=new Float32Array(16);[x,y,z].forEach((a,i)=>{const s=2/(hi[i]-lo[i]);for(let c=0;c<3;c++)o[c*4+i]=a[c]*s;o[12+i]=-(hi[i]+lo[i])/(hi[i]-lo[i])});o[15]=1;return o
}
// How a falling piece stands, from where it was built: a turn and a move, in metres. at = spin * home + move.
export function pose(q,back=0,o=[0,0,0]){
  const g=q.angle+q.spin*back,c=cos(g),d=sin(g),w=q.way,a=q.axis,put=p=>{const out=p[0]*w[0]+p[2]*w[2],side=p[0]*a[0]+p[2]*a[2],flat=out*c+p[1]*d;return [w[0]*flat+a[0]*side,p[1]*c-out*d,w[2]*flat+a[2]*side]}
  const spin=[...put([1,0,0]),...put([0,1,0]),...put([0,0,1])];return {spin,put,at:[0,1,2].map(k=>q.at[k]+o[k]+q.v[k]*back)}
}
// The points of a stone, and of three small ones beside it: a ball of straight lines from the middle. How far out each goes is asked in the picture (light.mjs `STONE`), so one shape serves them all. x, y, z, and which stone.
export function lumpOf(cut=2){
  const out=[],put=(list,bit)=>{const [p,q,r]=list,n=cross(sub(q,p),sub(r,p)),m=[0,1,2].map(k=>p[k]+q[k]+r[k]);for(const v of dot(n,m)>=0?[p,q,r]:[p,r,q])out.push(...v,bit)}
  for(let a=0;a<3;a++)for(const s of [-1,1])for(let i=0;i<cut;i++)for(let j=0;j<cut;j++){const p=(u,v)=>{const o=[0,0,0];o[a]=s;o[(a+1)%3]=2*u/cut-1;o[(a+2)%3]=2*v/cut-1;return o},w=[p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],t=(i+j)%2;put(t?[w[0],w[1],w[2]]:[w[0],w[1],w[3]],0);put(t?[w[0],w[2],w[3]]:[w[1],w[2],w[3]],0)}
  const solid=out.length/4;for(let bit=1;bit<4;bit++)for(let k=0;k<8;k++){const x=k&1?1:-1,y=k&2?1:-1,z=k&4?1:-1;put([[x,0,0],[0,y,0],[0,0,z]],bit)}
  return {data:new Float32Array(out),solid,all:out.length/4}
}

// Where a piece stood in the city: the place that most of its blocks agree on. A block that had fallen onto it before does not know.
export function rootOf(blocks,{X,Z}){const n=new Map();let best=null;for(let j=0;j<blocks.length;j+=1+floor(blocks.length/200)){const {home:h,o}=blocks[j],r=[h%X-o[0]/2,floor(h/(X*Z))-o[1]/2,floor(h/X)%Z-o[2]/2],k=r.map(v=>Math.round(v*8)).join(),e=n.get(k)??{r,n:0};e.n++;n.set(k,e);if(!best||e.n>best.n)best=e}return best.r}
export const cellOf=(b,root,{X,Y,Z})=>{const [x,y,z]=[0,1,2].map(k=>Math.round(root[k]+b.o[k]/2));return x<0||y<0||z<0||x>=X||y>=Y||z>=Z?-1:x+X*(z+Z*y)}

// Which changed blocks go together: the one nearest the eye, and all that lie near it. A town that puts itself together again is taken a corner at a time.
export function nearest(wait,{X,Z},eye,most=MOST){
  let best=1e18,b=null;const at=i=>[i%X,floor(i/(X*Z)),floor(i/X)%Z];for(const i of wait.keys()){const p=at(i),d=Math.pow((p[0]*2+1-HALF-eye[0]),2)+Math.pow((p[1]*2+1-eye[1]),2)+Math.pow((p[2]*2+1-HALF-eye[2]),2);if(d<best){best=d;b=p}}
  if(!b)return [];let box=[...b,...b];for(let go=0;go<4;go++){const n=[...box];for(const i of wait.keys()){const p=at(i);if([0,1,2].every(k=>p[k]>=box[k]-7&&p[k]<=box[k+3]+7))for(let k=0;k<3;k++){n[k]=min(n[k],p[k]);n[k+3]=max(n[k+3],p[k])}}if((n[3]-n[0]+17)*(n[4]-n[1]+17)*(n[5]-n[2]+17)>9e4||n.every((v,k)=>v===box[k]))break;box=n}
  const out=[];for(const i of wait.keys()){const p=at(i);if([0,1,2].every(k=>p[k]>=box[k]&&p[k]<=box[k+3])){out.push(i);if(out.length>=most)break}}return out
}

const WHOLE=new WeakMap(),wholeOf=g=>{let w=WHOLE.get(g);if(!w)WHOLE.set(g,w=g.cells.slice());return w} // every city as it was built. A skin is planned from that, also when the card is lost in the middle of a fight
export function makeJoin(gl,{phone=false,calm=false,keeps=false,fronts,turn,look,sheet=phone?2048:3072,spawn=()=>new Worker(new URL('./thread.mjs',import.meta.url),{type:'module'}),grids=[],now=()=>performance.now()}={}){
  const program=(vs,fs,name)=>{const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h)}gl.linkProgram(p);return {p,name,at:null}}
  const P={wall:program(wallVS,wallFS,'wall'),lump:program(lumpVS,lumpFS,'lump'),shade:program(shadeVS,shadeFS,'shade')},says=gl.getExtension('KHR_parallel_shader_compile')
  const brewed=()=>{if(brewed.done)return true;if(says&&Object.values(P).some(o=>!gl.getProgramParameter(o.p,says.COMPLETION_STATUS_KHR)))return false
    for(const o of Object.values(P)){if(!gl.getProgramParameter(o.p,gl.LINK_STATUS)){const why=gl.getAttachedShaders(o.p).map(s=>gl.getShaderInfoLog(s)).join('\n')||gl.getProgramInfoLog(o.p);stop('the card would not take '+o.name+': '+why);return false}
      o.at=new Map();const n=gl.getProgramParameter(o.p,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(o.p,i),k=a.name.replace('[0]','');if(!k.startsWith('uDaylight'))o.at.set(k,{l:gl.getUniformLocation(o.p,a.name),t:a.type})}}
    return brewed.done=true}
  const give=(o,bag)=>{for(const k in bag){const u=o.at.get(k);if(!u)continue;const v=bag[k];switch(u.t){case gl.FLOAT:gl.uniform1f(u.l,v);break;case gl.INT:case gl.SAMPLER_2D:case gl.SAMPLER_3D:case gl.UNSIGNED_INT_SAMPLER_3D:case gl.SAMPLER_2D_SHADOW:gl.uniform1i(u.l,v);break;case gl.FLOAT_VEC2:gl.uniform2fv(u.l,v);break;case gl.FLOAT_VEC3:gl.uniform3fv(u.l,v);break;case gl.FLOAT_VEC4:gl.uniform4fv(u.l,v);break;case gl.FLOAT_MAT3:gl.uniformMatrix3fv(u.l,false,v);break;case gl.FLOAT_MAT4:gl.uniformMatrix4fv(u.l,false,v);break;default:throw new Error('no way to give '+k)}}}
  const hold=(k,target,t)=>{gl.activeTexture(gl.TEXTURE0+UNIT+k);gl.bindTexture(target,t)},T2=gl.TEXTURE_2D,T3=gl.TEXTURE_3D,plain=(t,f,w=gl.CLAMP_TO_EDGE)=>{gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,f);gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,f);gl.texParameteri(t,gl.TEXTURE_WRAP_S,w);gl.texParameteri(t,gl.TEXTURE_WRAP_T,w)}
  const grain=gl.createTexture();{const n=256,v=new Uint8Array(n*n),d=new Uint8Array(n*n*2);let s=12345;for(let i=0;i<n*n;i++){s=Math.imul(s,1103515245)+12345|0;v[i]=s>>>16&255}for(let y=0;y<n;y++)for(let x=0;x<n;x++){d[(x+n*y)*2]=v[(x+37)%n+n*((y+17)%n)];d[(x+n*y)*2+1]=v[x+n*y]}hold(2,T2,grain);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(T2,0,gl.RG8,n,n,0,gl.RG,gl.UNSIGNED_BYTE,d);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);plain(T2,gl.LINEAR,gl.REPEAT)}
  const shape=lumpOf(phone?2:3),shapeBuf=gl.createBuffer(),LUMPS=phone?2600:7000,lb=new ArrayBuffer(LUMPS*36),lf=new Float32Array(lb),lu=new Uint32Array(lb),lumpBuf=gl.createBuffer(),lumpVao=gl.createVertexArray();let lumps=0,sentLumps=false
  gl.bindVertexArray(lumpVao);gl.bindBuffer(gl.ARRAY_BUFFER,shapeBuf);gl.bufferData(gl.ARRAY_BUFFER,shape.data,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0)
  gl.bindBuffer(gl.ARRAY_BUFFER,lumpBuf);gl.bufferData(gl.ARRAY_BUFFER,lb.byteLength,gl.DYNAMIC_DRAW);for(let i=1;i<4;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.vertexAttribPointer(1,4,gl.FLOAT,false,36,0);gl.vertexAttribPointer(2,4,gl.FLOAT,false,36,16);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,36,32);gl.bindVertexArray(null)

  for(const g of grids)wholeOf(g)
  let off='',leaving='',fine=phone?1:2,slow=0,names=0,pieceNo=0,frame=0;const cities=new Map(),byKey=new Map(),stats={patches:0,triangles:0,lumps:0,sent:0,mends:0,late:0,worst:0,across:0}
  const stop=why=>{if(off)return;off=why;for(const c of cities.values()){c.tailor?.terminate();c.tailor=null}globalThis.console?.warn('The smooth city stepped back: '+why)}
  const free=m=>{if(--m.held>0)return;gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.vb);gl.deleteBuffer(m.ib);if(m.trim)gl.deleteBuffer(m.trim)}
  function mesh(data,index,reserve=false){
    const vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,reserve?data.byteLength:data,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,reserve?index.byteLength:index,gl.STATIC_DRAW)
    const a=(i,n,t,norm,o)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,t,norm,STRIDE,o)};a(0,3,gl.FLOAT,false,0);a(1,3,gl.BYTE,true,12);a(2,1,gl.UNSIGNED_BYTE,true,15);a(3,3,gl.UNSIGNED_BYTE,true,16);gl.enableVertexAttribArray(4);gl.vertexAttribIPointer(4,1,gl.UNSIGNED_BYTE,STRIDE,19);a(5,4,gl.UNSIGNED_BYTE,true,20);a(6,4,gl.UNSIGNED_SHORT,true,24);gl.bindVertexArray(null)
    if(!reserve)stats.sent+=data.byteLength+index.byteLength;return {vao,vb,ib,n:index.length,wide:index.BYTES_PER_ELEMENT,type:index.BYTES_PER_ELEMENT===2?gl.UNSIGNED_SHORT:gl.UNSIGNED_INT,held:1}
  }
  // Things with a shape of their own (wares.mjs), gathered while the fight tells what it draws. Ten floats less one each: where, how big, how turned, and a number to tell two apart.
  const MANY=480,wares=makeWares(paints,look),stock=keeps?[]:wares.kinds.map(k=>({m:mesh(k.data,k.index),size:k.size,still:k.still,n:0,list:[]})),wf=new Float32Array(MANY*9),wareBuf=gl.createBuffer();let things=0,sentWares=false;gl.bindBuffer(gl.ARRAY_BUFFER,wareBuf);gl.bufferData(gl.ARRAY_BUFFER,wf.byteLength,gl.DYNAMIC_DRAW)
  function showWares(o,from){
    if(!things)return 0;gl.bindBuffer(gl.ARRAY_BUFFER,wareBuf);if(!sentWares){let j=0;for(const k of stock)for(let i=0;i<k.n;i++){wf.set(k.list[i],j);j+=9}gl.bufferSubData(gl.ARRAY_BUFFER,0,wf,0,j);sentWares=true}
    give(o,{uWare:1,uLoose:1,uWait:0,uMove:from,uSpin:ONE,uShow:1});let at=0,tris=0;for(const k of stock){if(!k.n)continue;gl.bindVertexArray(k.m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,wareBuf);for(const [i,n,b] of [[7,4,0],[8,4,16],[9,1,32]]){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,at+b)}gl.drawElementsInstanced(gl.TRIANGLES,k.m.n,k.m.type,0,k.n);at+=k.n*36;tris+=k.m.n/3*k.n}
    give(o,{uWare:0,uLoose:0});return tris
  }
  // The town across the water, as the fight would put it down in cubes. True when it stands here in one skin. at: where the middle of that town is. turn: how far a wheel or a bell has swung.
  const up=[];let fading='';function far(name,at,turn){if(keep&&!off)return keep.far(name,at,turn,shown);if(off||!shown)return false;for(const c of cities.values())if(c.far?.name===name){up.push({f:c.far,at,turn});return wears(c)===2}return false}
  // 0 only the blocks, 1 the skin with the blocks behind it, 2 only the skin. One rule for the near walls and for the far town (rattle/src/lib.rt), so both leave and come back in the same picture.
  const wears=c=>c.front&&!off&&brewed()?2:coat((off?0:1)|(brewed()?2:0)|(c.dressed?4:0)|(whole(c)?8:0)|(fading?0:16),floor(max(0,min(1,c.show))*255))
  // Is any of this box in front of the lens? b: its corners, metres from the corner of the grid. at: where the middle of its town is. low: the height of the water when it is seen in it.
  const boxed=(m,b,at,low)=>{for(let e=0;e<5;e++){let out=true;for(let k=0;k<8&&out;k++){const x=b[k&1?3:0]-HALF+at[0],h=b[k&2?4:1]+at[1],y=low===null?h:2*low-h,z=b[k&4?5:2]-HALF+at[2],w=m[3]*x+m[7]*y+m[11]*z+m[15],p=m[0]*x+m[4]*y+m[8]*z+m[12],q=m[1]*x+m[5]*y+m[9]*z+m[13];out=!(e===0?p<=w:e===1?p>=-w:e===2?q<=w:e===3?q>=-w:w>0)}if(out)return false}return true}
  function showFar(o,VP,from,low){let tris=0;gl.worldBend?.laid?.(true);for(const {f,at,turn} of up){const move=at.map((v,k)=>v+from[k]);give(o,{uGlobe:f.globe,uLoose:1,uWait:0,uSpin:ONE,uMove:move});for(const p of f.parts){if(!gl.worldBend?.drop?.(300,300)&&!boxed(VP,p.box,move,low))continue;const a=p.pin?turn(p.i):0;give(o,{uPin:p.pin??[0,0,0],uTurn:[cos(a),sin(a),...(p.across??[1,0])]});gl.bindVertexArray(p.m.vao);gl.drawElements(gl.TRIANGLES,p.m.n,p.m.type,0);tris+=p.m.n/3}}gl.worldBend?.laid?.(false);
    if(up.length)give(o,{uGlobe:[0,0,0]});return tris}
  const ware=(k,x,y,z,s,a,b,c,d,hash)=>{if(keep){keep.goods.add(k,x,y,z,s,a,b,c,d,hash);things=keep.goods.count;return}const t=stock[k];if(things>=MANY)return;const v=t.list[t.n]??=new Float32Array(9);v[0]=x;v[1]=y;v[2]=z;v[3]=s/t.size;v[4]=a;v[5]=b;v[6]=c;v[7]=d;const u=t.still?x*.137+z*.071:hash/256;v[8]=u-floor(u);t.n++;things++}
  const where=k=>{const x=k%PATCHES[0],z=floor(k/PATCHES[0])%PATCHES[1],y=floor(k/(PATCHES[0]*PATCHES[1]));return [x,y,z]}
  // Every city has a tailor of its own, so dressing the next one never keeps a hole in this one waiting.
  function cityOf(grid,world=-1){
    let c=cities.get(grid);if(c||off)return c
    const key=++names,first=wholeOf(grid);c={key,grid,world,ny:grid.X*grid.Z,mine:new Uint8Array(first.length),list:new Map(),wait:new Map(),back:new Set(),out:0,sent:new Map(),flying:new Map(),far:null,inbox:[],tailor:null,dressed:false,show:0,holes:new Map(),slabs:new Map(),gone:null,first:null,mask:null,lost:new Set(),law:null,push:[0,0,0,0],pull:[0,0,0,0],panes:[],blown:0,blew:-1e9,dirtyMask:null,shade:null,used:frame};cities.set(grid,c);byKey.set(key,c)
    if(keep)return keep.start(c,first)
    try{c.tailor=spawn();c.tailor.onmessage=e=>hearBack(e.data);c.tailor.onerror=e=>{e.preventDefault?.();stop('its thread failed: '+(e.message??''))}}catch(bad){stop('no second thread here: '+bad.message);return c}
    const late=[];for(let i=0;i<first.length;i++){if(first[i])c.mine[i]=1;if(!first[i]!==!grid.cells[i])late.push(i)}
    c.tailor.postMessage({do:'city',key,X:grid.X,Y:grid.Y,Z:grid.Z,cells:first.slice(),look});if(late.length)hear(grid,late);return c
  }
  function forget(c){keep?.drop(c);c.tailor?.terminate();for(const s of c.slabs.values()){letGo(c,s);if(s.mesh)free(s.mesh)}for(const p of c.list.values())for(const m of [p.wall,p.torn])if(m)free(m);for(const p of c.far?.parts??[])free(p.m);for(const t of [c.gone,c.first])if(t)gl.deleteTexture(t);if(c.shade){shades.push(c.shade.t);gl.deleteFramebuffer(c.shade.f)}cities.delete(c.grid);byKey.delete(c.key)}
  function hearBack(m){if(off)return;if(m.bad)return stop(m.bad);const c=byKey.get(m.key);if(c)c.inbox.push(m)}
  // --- the hole a hit leaves, at once: one number a block, soft between blocks
  function dent(c,i,ch,on){
    if(keep)return c.mask.set(i,ch,on)
    if(!c.mask){if(!on)return;const {X,Y,Z}=c.grid;c.mask=new Uint8Array(X*Y*Z*4);c.gone=gl.createTexture();hold(1,T3,c.gone);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(T3,0,gl.RGBA8,X,Y,Z,0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);plain(T3,gl.LINEAR);gl.texParameteri(T3,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE);c.full=true}
    // The card's picture runs x, y, z like the skin's metres do.
    const {X,Y,Z}=c.grid,x=i%X,z=floor(i/X)%Z,y=floor(i/c.ny),j=(x+X*(y+Y*z))*4+ch,v=on?255:0;if(c.mask[j]===v)return;c.mask[j]=v
    const d=c.dirtyMask??=[x,y,z,x,y,z];d[0]=min(d[0],x);d[1]=min(d[1],y);d[2]=min(d[2],z);d[3]=max(d[3],x);d[4]=max(d[4],y);d[5]=max(d[5],z)
    if(!ch){const p=(x>>4)+PATCHES[0]*((z>>4)+PATCHES[1]*(y>>4));const n=(c.holes.get(p)??0)+(on?1:-1);if(n>0)c.holes.set(p,n);else c.holes.delete(p)}
  }
  // The city as it was built, one number a block. A window looks here for its colour once its wall has come down.
  function firstOf(c){if(!c.first){const {X,Y,Z}=c.grid;c.first=gl.createTexture();hold(3,T3,c.first);plain(T3,gl.NEAREST);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage3D(T3,0,gl.R8UI,X,Z,Y,0,gl.RED_INTEGER,gl.UNSIGNED_BYTE,wholeOf(c.grid));gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)}return c.first}
  function sendMask(c){
    if(keep)return keep.sendMask(c)
    if(!c.mask||!c.dirtyMask&&!c.full)return;const {X,Y,Z}=c.grid;hold(1,T3,c.gone);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
    if(c.full){gl.texSubImage3D(T3,0,0,0,0,X,Y,Z,gl.RGBA,gl.UNSIGNED_BYTE,c.mask);c.full=false}
    else{const [x,y,z,a,b,e]=c.dirtyMask,w=a-x+1,h=b-y+1,d=e-z+1,o=new Uint8Array(w*h*d*4);for(let k=0,q=0;k<d;k++)for(let j=0;j<h;j++,q+=w*4){const from=(x+X*(y+j+Y*(z+k)))*4;o.set(c.mask.subarray(from,from+w*4),q)}gl.texSubImage3D(T3,0,x,y,z,w,h,d,gl.RGBA,gl.UNSIGNED_BYTE,o)}
    c.dirtyMask=null;gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
  }
  // --- what the fight says. A block that is there and not yet in the skin (it came home, or it fell and lies still) is a lump until it is.
  function hear(grid,dirty){
    const c=cities.get(grid);if(off)return;if(!c)return keep?.away(grid,dirty)
    if(keep)return keep.hear(c,wholeOf(grid),dirty)
    const was=c.lost.size,first=wholeOf(grid);for(const i of dirty)if(first[i])grid.cells[i]?c.lost.delete(i):c.lost.add(i);if(was&&!c.lost.size)c.blew=-1e9 // the town is whole again, and so are its windows
    for(const i of dirty){const v=grid.cells[i]?1:0,w=c.mine[i],told=c.sent.get(i)??w;dent(c,i,0,!v&&w);if(v&&!w)c.back.add(i);else c.back.delete(i);if(v===told)c.wait.delete(i);else c.wait.set(i,v)}
  }
  // Two beams press, and glass goes where their law says so. The wall breaks its own panes there, one after another, and
  // they stay out until the town has put itself together, or for OUT pictures after the last of it. Then they come back one after another.
  function blow({grid,broke,s},gain=1){
    const c=cities.get(grid);if(!c||off)return;c.push=[...s.at,s.on?s.reach:0];c.pull=[s.up,s.since,s.on*s.up*min(1,s.energy/5e6+.3)/gain,0]
    if(c.law!==s||!c.blown){c.law=s;c.panes=s.panes.filter(p=>p.broke).map(p=>p.i)}else for(const i of s.fresh)if(broke(i))c.panes.push(i)
    c.blew=frame
  }
  function panes(c){
    if(frame-c.blew>2&&(c.push[3]||c.pull[0])){c.push=[0,0,0,0];c.pull=[0,0,0,0]}
    if(frame-c.blew<OUT){if(frame%4===0&&c.panes.length){for(const i of c.panes)dent(c,i,2,true);c.panes=[]}c.blown=min(1,c.blown+1/30)}
    else if(c.blown>0){c.blown=max(0,c.blown-1/200);if(!c.blown){if(keep)return c.mask.closePanes();for(let j=2;j<c.mask?.length;j+=4)c.mask[j]=0;c.full=!!c.mask;c.dirtyMask=null}}
  }
  // One breath of mending. The hole nearest the eye first, and never more than two on the way, so that a long beam cannot make a queue.
  function mend(c,eye){
    if(keep)return keep.mend(c,eye)
    if(!c.tailor||!c.dressed||c.out>=2||!c.wait.size)return
    const at=nearest(c.wait,c.grid,eye),to=at.map(i=>c.wait.get(i));for(let k=0;k<at.length;k++){c.wait.delete(at[k]);c.sent.set(at[k],to[k])}
    c.out++;stats.mends++;c.tailor.postMessage({do:'mend',key:c.key,n:++pieceNo,at,to});c.flying.set(pieceNo,{at,to,t:now()})
  }
  const place=(c,k)=>{let p=c.list.get(k);if(!p){const [x,y,z]=where(k);c.list.set(k,p={k,far:0,wall:null,torn:null,mid:[(x+.5)*SIDE*2-HALF,(y+.5)*SIDE*2,(z+.5)*SIDE*2-HALF]})}return p}
  function put(c,which,{k,data,index}){const p=place(c,k);if(p[which])free(p[which]);p[which]=index.length?mesh(data,index):null}
  // A break in a finished wall: the squares that went are written over with nothing, and written back when they return. The rest of it never moves.
  function cut(c,{k,at,index}){const m=c.list.get(k)?.wall;if(!m)return;gl.bindVertexArray(null);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,m.ib);gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,at*m.wide,index);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);stats.sent+=index.byteLength}
  function shadeBox(c,k){const s=c.shade;if(!s)return;const [x,y,z]=where(k),b=[1,1,-1,-1];for(let q=0;q<8;q++){const p=[(x+(q&1))*32-HALF+(q&1?1:-1),(y+(q>>1&1))*32+(q&2?1:-5),(z+(q>>2))*32-HALF+(q&4?1:-1)],m=s.cam;for(let a=0;a<2;a++){const v=m[a]*p[0]+m[4+a]*p[1]+m[8+a]*p[2]+m[12+a];b[a]=min(b[a],v);b[2+a]=max(b[2+a],v)}}s.dirty=s.dirty?[min(s.dirty[0],b[0]),min(s.dirty[1],b[1]),max(s.dirty[2],b[2]),max(s.dirty[3],b[3])]:b}
  // Answers from the tailor. A mend is taken whole or not at all, so no picture ever shows half of one.
  // The town across the water is asked for once the city stands. Until it is there, and where there is none, the cubes stay.
  function askFar(c){const w=worlds[c.world];if(c.tailor&&w&&!c.far){c.far={parts:null};c.tailor.postMessage({do:'far',key:c.key,name:w.key,look,phone})}}
  const whole=c=>c.dressed&&c.far?.parts!==null
  function take(c){
    if(keep)return keep.take(c)
    let bytes=0;while(c.inbox.length&&bytes<(c.dressed?6e6:phone?8e5:3e6)){const m=c.inbox.shift()
      if(m.piece){const s=[...c.slabs.values()].find(v=>v.n===m.n);if(s){if(s.mesh)free(s.mesh);s.mesh=mesh(m.piece.data,m.piece.index);bytes+=m.piece.data.length;s.asked=false;letGo(c,s)}continue}
      if(m.far){const {parts,turning,globe}=m.far;c.far={name:worlds[c.world].key,globe,parts:[...parts,...turning].map(({data,index,...p})=>({...p,m:mesh(data,index)}))};for(const p of [...parts,...turning])bytes+=p.data.length;continue}
      for(const which of ['walls','layers'])for(const p of m[which]){put(c,which==='walls'?'wall':'torn',p);bytes+=p.data.length;if(c.dressed)shadeBox(c,p.k)}
      for(const p of m.cuts){cut(c,p);bytes+=p.index.byteLength;shadeBox(c,p.k)}
      if(m.n){c.out--;const f=c.flying.get(m.n);c.flying.delete(m.n);const t=now()-f.t;stats.late=t;stats.worst=max(stats.worst,t);for(let k=0;k<f.at.length;k++){const i=f.at[k],v=c.grid.cells[i];if(c.sent.get(i)===f.to[k])c.sent.delete(i);c.mine[i]=f.to[k];dent(c,i,0,!!f.to[k]&&!v);if(v&&!f.to[k])c.back.add(i);else c.back.delete(i)}}
      else if(m.done){c.dressed=true;askFar(c);if(c.shade)c.shade.dirty=[-1,-1,1,1]}}
  }
  // --- towers that fall in one piece
  const letGo=(c,s)=>{for(const i of s.cells??[])dent(c,i,1,false);s.cells=null;for(const m of s.old??[])free(m);s.old=null}
  // The fight's piece, told once a picture. True when it is drawn here. Until its own skin is ready it wears the old wall's, cut along the break.
  function slab(grid,q,back,o){
    const c=cities.get(grid);if(!c?.tailor||!ready(c))return false
    let s=c.slabs.get(q);const {X,Y,Z}=c.grid,n=q.blocks.length;if(!n)return true
    if(!s){const root=rootOf(q.blocks,c.grid);s={n:0,mesh:null,asked:false,count:0,root,zero:[root[0]*2+1-HALF,root[1]*2+1,root[2]*2+1-HALF],seen:0};c.slabs.set(q,s)
      const cells=[],box=[1e9,1e9,1e9,-1,-1,-1],used=new Set();for(const w of q.blocks){const i=cellOf(w,s.root,c.grid);if(i<0||!c.mine[i])continue;const p=[i%X,floor(i/c.ny),floor(i/X)%Z];cells.push(i);for(let k=0;k<3;k++){box[k]=min(box[k],p[k]);box[k+3]=max(box[k+3],p[k]+1)}}
      for(let y=max(0,box[1]-1>>4);y<=min(4,box[4]>>4);y++)for(let z=max(0,box[2]-1>>4);z<=min(8,box[5]>>4);z++)for(let x=max(0,box[0]-1>>4);x<=min(8,box[3]>>4);x++){const p=c.list.get(x+9*(z+9*y));for(const m of [p?.wall,p?.torn])if(m){m.held++;used.add(m)}}
      s.cells=cells;s.old=[...used];s.from=box.slice(0,3).map(v=>v*2-1);s.to=box.slice(3).map(v=>v*2+1);for(const i of cells)dent(c,i,1,true)}
    if(!s.asked&&n!==s.count&&(s.count===0||n<s.count*.97||frame-s.when>20)){s.asked=true;s.count=n;s.when=frame;s.n=++pieceNo;c.tailor.postMessage({do:'piece',key:c.key,n:s.n,at:q.blocks.map(w=>cellOf(w,s.root,c.grid)).filter(i=>i>=0)})}
    const p=pose(q,back,o),z=p.put(s.zero);s.spin=p.spin;s.move=p.at.map((v,k)=>v-z[k]);s.seen=frame;return true
  }
  // A loose block, as the blocks' picture is told it. True when it is a lump here.
  function lump(x,y,z,s,a,b,c,d,id,heat=0,hash=128,flag=0){if(off||!shown)return false;if(!(flag&~AFAR)&&!heat){const k=wares.of(id,s);if(k>=0){ware(k,x,y,z,s,a,b,c,d,hash);return true}}if(s<.03||flag&44||s<.5&&flag!==3&&(flag!==1||s===.23))return false;if(lumps<LUMPS){const j=lumps++*9;lf[j]=x;lf[j+1]=y;lf[j+2]=z;lf[j+3]=s;lf[j+4]=a;lf[j+5]=b;lf[j+6]=c;lf[j+7]=d;lu[j+8]=id|min(255,heat|0)<<8|(hash&255)<<16|flag<<24}return true}
  let shown=false;const wet=new Set(),ready=c=>!off&&!!c?.dressed&&brewed()
  // --- shadows, thrown by the skin. The sun of a city never moves, so only what a hit changed is drawn again.
  function shadow(c){
    let s=c.shade;if(!s){for(const v of cities.values())if(v!==c&&v.shade){shades.push(v.shade.t);gl.deleteFramebuffer(v.shade.f);v.shade=null}const w=worlds[c.world],n=sheet,t=shades.pop()??gl.createTexture();s=c.shade={cam:sunCamera(unit(sub(heart.at,w.top))),dirty:[-1,-1,1,1],t,f:null};hold(0,T2,t);if(!t.sized){gl.texStorage2D(T2,1,gl.DEPTH_COMPONENT24,n,n);plain(T2,gl.LINEAR);gl.texParameteri(T2,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(T2,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);t.sized=true}s.f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,T2,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE)}
    if(!s.dirty)return false;const [a,b,d,e]=s.dirty,x=max(0,floor((a*.5+.5)*sheet)-3),y=max(0,floor((b*.5+.5)*sheet)-3),w=min(sheet,Math.ceil((d*.5+.5)*sheet)+3)-x,h=min(sheet,Math.ceil((e*.5+.5)*sheet)+3)-y;s.dirty=null;if(w<=0||h<=0)return false // what changed throws no shadow on this sheet
    gl.bindFramebuffer(gl.FRAMEBUFFER,s.f);gl.viewport(0,0,sheet,sheet);gl.enable(gl.SCISSOR_TEST);gl.scissor(x,y,w,h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.depthFunc(gl.LEQUAL);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2);gl.disable(gl.CULL_FACE);gl.useProgram(P.shade.p);give(P.shade,{uShadeCam:s.cam})
    if(c.front&&!c.dressed)both({wall:c.front})
    const m=s.cam;if(c.dressed)for(const k of c.list.values()){let lo=[9,9],hi=[-9,-9];for(let q=0;q<8;q++)for(let i=0;i<2;i++){const v=m[i]*(k.mid[0]+(q&1?17:-17))+m[4+i]*(k.mid[1]+(q&2?17:-21))+m[8+i]*(k.mid[2]+(q&4?17:-17))+m[12+i];lo[i]=min(lo[i],v);hi[i]=max(hi[i],v)}if(hi[0]<a||lo[0]>d||hi[1]<b||lo[1]>e)continue;both(k)}
    gl.enable(gl.CULL_FACE);gl.disable(gl.POLYGON_OFFSET_FILL);gl.disable(gl.SCISSOR_TEST);return true
  }
  const shades=[],both=p=>{let n=0;for(const m of [p.wall,p.torn])if(m){gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,m.type,0);n+=m.n/3;if(m.extra)n+=keep.extra(m)}if(p.inside?.extra)n+=keep.extra(p.inside);return n}
  // --- the picture. Before the first wall of a frame: takes what is ready and asks for what is not. True when the smooth city stands in for the blocks.
  function prepare({grid,world,eye}){
    frame++;shown=false;if(off||!grid)return false;const c=cityOf(grid,world);if(!c||off)return false;c.world=world;c.used=frame
    if(!brewed())return false;take(c);for(const [q,s] of c.slabs)if(s.seen<frame-2){letGo(c,s);if(s.mesh)free(s.mesh);c.slabs.delete(q)}
    if(!c.front&&!whole(c))return false;mend(c,eye);panes(c);sendMask(c);shadow(c);c.show=fading?c.show-1/45:min(1,c.show+1/45);if(c.show<=0&&fading){stop(fading);return false}
    wet.clear();for(const h of c.holes.keys()){const p=where(h);for(let y=max(0,p[1]-1);y<=min(4,p[1]+1);y++)for(let z=max(0,p[2]-1);z<=min(8,p[2]+1);z++)for(let x=max(0,p[0]-1);x<=min(8,p[0]+1);x++)wet.add(x+9*(z+9*y))}
    // The other cities are dressed while this one is quiet. A phone has no room for that: it dresses a city when it gets there, and folds the last one away.
    if(frame%30===0){if(phone){for(const v of [...cities.values()])if(v!==c&&!v.wake&&frame-v.used>600)forget(v)}else if(!c.out&&!c.wait.size&&[...cities.values()].every(v=>v.dressed)){const k=grids.findIndex(g=>!cities.has(g));if(k>=0)cityOf(grids[k],k)}}
    keep?.finish(c,whole(c))
    shown=true;return true
  }
  const inFront=(m,x,y,z,a,b,e)=>{const w=m[3]*x+m[7]*y+m[11]*z+m[15];return w>-e&&abs(m[0]*x+m[4]*y+m[8]*z+m[12])<max(w,0)+e*(a+1)*1.05&&abs(m[1]*x+m[5]*y+m[9]*z+m[13])<max(w,0)+e*(b+1)*1.05}
  // kind: 'main' or 'mirror'. o: {grid,VP,off,a,b,bag,mat,day,...}: where the city is, how wide the lens is, what the blocks' shader was told, and how to hand over the daylight.
  function draw(kind,{grid,VP,off:at,from,a,b,bag,day}){
    const c=cities.get(grid),flip=kind==='mirror';if(!shown||!c)return false;const o=P.wall;gl.useProgram(o.p);day(o.p,flip,false);hold(0,T2,c.shade.t);hold(1,T3,c.gone);hold(2,T2,grain);hold(3,T3,firstOf(c))
    give(o,{uFirst:UNIT+3,uVP:VP,uOff:at,uMove:at,uSpin:ONE,uFlip:flip?1:0,uLoose:0,uFine:flip?0:fine,uShade:UNIT,uGone:UNIT+1,uGrain:UNIT+2,uShadeCam:c.shade.cam,uShadeOn:1,uTime:calm?0:bag.uT,uLamp:bag.uLamp,uLampC:bag.uLampC,uSee:bag.uSee,uSeeC:bag.uSeeC,uShow:c.show,uBlown:c.blown,uPush:c.push,uPull:c.pull,uGaze:bag.uGaze??NOBODY,uWait:0,uWare:0,uFrom:[0,0,0],uTo:[0,0,0]})
    const roof=keep?.skyline(c,o,at,b,flip,fine,both)
    const list=[];if(roof?.share!==1||roof['local'])for(const m of c.list.values()){if(roof?.share===1&&!roof['local'].shows(m.k))continue;const x=m.mid[0]+at[0],y0=m.mid[1]+at[1],z=m.mid[2]+at[2],y=(flip?2*(at[1]-.35)-y0:y0)-(gl.worldBend?.drop?.(x,z)??0);if(inFront(VP,x,y,z,a,b,29)){m.far=x*x+y*y+z*z;list.push(m)}}
    list.sort((p,q)=>p.far-q.far);let tris=roof?.triangles??0;for(const m of list)if(!wet.has(m.k))tris+=both(m)
    const holes=list.filter(m=>wet.has(m.k));if(holes.length){give(o,{uWait:1});gl.disable(gl.CULL_FACE);for(const m of holes)tris+=both(m);gl.enable(gl.CULL_FACE);if(keep)tris+=keep.rooms(o,holes)}
    const low=flip?at[1]-.35:null,[across,wares]=keep?keep.across(o,VP,from,low,roof):[showFar(o,VP,from,low),showWares(o,from)];tris+=across+wares
    if(!flip){stats.blown=c.blown;stats.patches=list.length;stats.triangles=tris;stats.across=across}gl.bindVertexArray(null);return wears(c)===2
  }
  // What moves: lumps and falling pieces. from: where the picture is measured from, when that is not this city.
  function moving({grid,VP,off:at,from,bag,mat,tint,day,apart}){
    if(!shown)return false;const c=cities.get(grid);if(!c)return false
    const all=[...cities.values()].flatMap(v=>[...v.slabs.values()].filter(s=>s.seen>=frame-1).map(s=>({s,v})))
    if(all.length){const o=P.wall;gl.useProgram(o.p);day(o.p,false,apart);hold(0,T2,c.shade.t);hold(2,T2,grain);give(o,{uFirst:UNIT+3,uVP:VP,uOff:at,uFlip:0,uFine:fine,uShade:UNIT,uGone:UNIT+1,uGrain:UNIT+2,uShadeCam:c.shade.cam,uShadeOn:apart?0:1,uTime:calm?0:bag.uT,uLamp:bag.uLamp,uLampC:bag.uLampC,uSee:bag.uSee,uSeeC:bag.uSeeC,uShow:1,uWare:0,uPush:[0,0,0,0],uPull:[0,0,0,0],uGaze:NOBODY})
      for(const {s,v} of all){hold(3,T3,firstOf(v));hold(1,T3,v.gone);give(o,{uBlown:v.blown,uSpin:s.spin,uMove:s.move.map((p,k)=>p+from[k]),uLoose:s.mesh?1:0,uWait:s.mesh?0:2});if(s.mesh){gl.bindVertexArray(s.mesh.vao);gl.drawElements(gl.TRIANGLES,s.mesh.n,s.mesh.type,0)}else if(s.old){give(o,{uFrom:s.from,uTo:s.to});gl.disable(gl.CULL_FACE);for(const m of s.old){gl.bindVertexArray(m.vao);gl.drawElements(gl.TRIANGLES,m.n,m.type,0)}gl.enable(gl.CULL_FACE)}}}
    if(!sentLumps)for(const i of c.back){if(lumps>=LUMPS)break;const x=i%c.grid.X,z=floor(i/c.grid.X)%c.grid.Z,y=floor(i/c.ny),j=lumps++*9;lf.set([x*2+1-HALF,y*2+1,z*2+1-HALF,1.97,0,0,0,1],j);lu[j+8]=grid.cells[i]|(i>>3&255)<<16|3<<24}
    if(lumps){const o=P.lump,crumb=phone||fine<2?0:max(0,min(1,(1500-lumps)/900)); // where much is in the air already, small stones only make the air blink
      gl.useProgram(o.p);day(o.p,false,apart);hold(0,T2,c.shade.t);hold(2,T2,grain);hold(3,T2,mat);give(o,{uVP:VP,uOff:at,uMove:from,uFlip:0,uCrumb:crumb,uFine:min(1,fine),uShade:UNIT,uGrain:UNIT+2,uMat:UNIT+3,uShadeCam:c.shade.cam,uShadeOn:apart?0:1,uTime:0,uLamp:bag.uLamp,uLampC:bag.uLampC,uSee:bag.uSee,uSeeC:bag.uSeeC,uTint:tint})
      gl.bindVertexArray(lumpVao);if(!sentLumps){gl.bindBuffer(gl.ARRAY_BUFFER,lumpBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,lf,0,lumps*9);if(keep)stats.instances+=lumps*36;sentLumps=true}gl.drawArraysInstanced(gl.TRIANGLES,0,crumb>0?shape.all:shape.solid,lumps)}
    stats.lumps=lumps;stats.wares=things;gl.bindVertexArray(null);return true
  }
  // How long pictures take, in seconds. A machine that keeps falling behind loses the finer shadow, then the reflections, then the smooth city: the blocks come back.
  function step(raw){if(off||!shown||!(raw>0)||raw>.25)return;slow=raw>.030?slow+raw:max(0,slow-raw*2);if(slow<4)return;slow=0;if(fine>0)fine--;else if(!keeps)leaving='this machine is too slow for it'}
  const keep=!keeps?null:workshop(gl,{give,mesh,free,hold,plain,stats,now},
    {fronts,grids,cities,cityOf,wears,wares,spawn,look,stop,askFar,place,cut,shadeBox,letGo,phone,ticket:()=>++pieceNo})
  keep?.beforeFlight(firstOf)
  return {hear,blow,prepare,draw,moving,slab,lump,far,step,stats,
    begin(){keep?.begin();fading=leaving;lumps=0;sentLumps=false;things=0;sentWares=false;up.length=0;for(const k of stock)k.n=0},
    // The first city, dressed before the door opens. False when it took too long: then it fades in later.
    ready(grid,world,most=9000){const c=cityOf(grid,world);if(off||!c)return Promise.resolve(false);return new Promise(go=>{let over=false;const end=v=>{if(!over){over=true;clearTimeout(late);if(v){c.show=1;if(keep)shown=true}go(v)}},late=setTimeout(()=>end(false),most);const pump=()=>{if(over||off)return end(false);take(c);if((c.front||whole(c))&&brewed())return end(true);if(c.front&&turn)turn().then(pump);else setTimeout(pump,8)};pump()})},
    get off(){return off},get fine(){return fine},quality(n){fine=max(0,min(2,n|0))},busy:grid=>{const c=cities.get(grid);if(c?.quiet)return false;return !c||!whole(c)||c.detail<1||c.far?.rise<1||!!c.district?.healing||c.group>0||c.show<1||c.out>0||c.wait.size>0||c.inbox.length>0||[...c.slabs.values()].some(s=>s.asked)},
    end(){keep?.end();off=off||'over';for(const c of [...cities.values()])forget(c);for(const t of shades)gl.deleteTexture(t);for(const o of Object.values(P))gl.deleteProgram(o.p);gl.deleteTexture(grain);for(const b of [shapeBuf,lumpBuf,wareBuf])gl.deleteBuffer(b);for(const k of stock)free(k.m);gl.deleteVertexArray(lumpVao)}
  }
}

// Puts it on a picture that is already there. grids: the cells of every city, in the order of the worlds.
export function wear(view,{phone,calm,grids,keeps=false,fronts,turn}){
  const join=makeJoin(view.gl,{phone,calm,grids,keeps,fronts,turn,look:view.look}),{cube,begin}=view;view.smooth=join;view.begin=()=>{join.begin();begin()}
  view.cube=(x,y,z,s,a,b,c,d,id,heat,hash,flag)=>{if(join.lump(x,y,z,s,a,b,c,d,id,heat,hash,flag))return true;cube(x,y,z,s,a,b,c,d,id,heat,hash,flag)}
  return join
}

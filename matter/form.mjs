// Form: what a wall, a window, an eave or a beam really is inside its two metres.
//
// The law is in form.text.mjs, once. The shader runs that text and form.law.mjs is the same text as JavaScript, so what
// you see, what you can touch and what it weighs are one answer.
//
//   level(distance,pixelsPerRadian) -> how many times to split
//   form(cell,[x,y,z],level)        -> {d,part,id}: metres to the surface, which part, what it is made of
//                                      `also` tells what is too fine to draw there: which part, what of, what share of the face
//   bill(cell)                      -> every part and its weight in whole milligrams; they add up to the block
//   feel(grid,[x,y,z],level)        -> the same answer for a place in the city, across every block nearby
//   nooks(grid,[x,y,z],size)        -> places near here where a body that size fits and is mostly covered
//   glsl                            -> vec3 form(ivec3 c,uint cell,vec3 p,float px)
//
// Rule: a distance speaks for its own block only. A ray stops at the block's face and asks the next block there.
import {text,PARTS} from './form.text.mjs'
import {plan,shape,answer,distance,matterId,record,facts} from './form.law.mjs'
import {materialOf} from '../fight/law.mjs'
export const parts=Object.freeze(PARTS)
export const DEEPEST=12
const {abs,max,min,sqrt,floor,round}=Math,HALF=1
const number=(n,what,lo=-Infinity,hi=Infinity)=>{if(typeof n!=='number'||!Number.isFinite(n)||n<lo||n>hi)throw new RangeError(what);return n}
const point=(p,what='point')=>{if(!p||p.length!==3)throw new TypeError(what+' needs three numbers');for(let i=0;i<3;i++)number(p[i],what);return p}

// --- how fine
// The width of a grain after n splits. Between two whole splits it slides evenly, so detail can grow in without a jump.
export function grain(n){number(n,'level',0,DEEPEST);const k=floor(n);return 2/(1<<k)*(1-(n-k)/2)}
// Rule: split until a grain is no wider than a pixel, then stop.
export function level(distance,pixelsPerRadian){
  number(distance,'distance',0);if(!(number(pixelsPerRadian,'pixels per radian')>0))throw new RangeError('pixels per radian')
  let n=0;while(n<DEEPEST&&2/(1<<n)*pixelsPerRadian>distance)n++;return n
}

// --- a block and its neighbours
const around=[];for(let y=-1;y<2;y++)for(let z=-1;z<2;z++)for(let x=-1;x<2;x++)if(x||y||z)around.push([x,y,z])
export const neighbours=Object.freeze(around.map(Object.freeze))
export const cellFrom=(word,x,y,z)=>({x,y,z,id:word&63,near:word>>>6})
export const wordOf=cell=>(cell.id|nearOf(cell)<<6)>>>0
const nearOf=cell=>{const n=cell.near;if(Number.isInteger(n)&&n>=0&&n<67108864)return n;if(n?.length===26){let b=0;for(let i=0;i<26;i++)if(n[i])b|=1<<i;return b}throw new TypeError('near holds the 26 neighbours')}
export function cellOf(grid,x,y,z){let near=0;for(let i=0;i<26;i++){const d=around[i];if(grid.get(x+d[0],y+d[1],z+d[2]))near|=1<<i}return {x,y,z,id:grid.get(x,y,z),near}}
let last=null,lastId=-1,lastNear=-1
const ready=cell=>{
  if(cell===last&&cell.id===lastId&&cell.near===lastNear)return
  if(!cell||!Number.isInteger(cell.id)||cell.id<1||cell.id>63)throw new RangeError('a block needs an id from 1 to 63')
  for(const k of ['x','y','z'])if(!Number.isInteger(cell[k]))throw new RangeError('a block needs a whole place')
  plan(cell.x,cell.y,cell.z,cell.id,nearOf(cell));last=cell;lastId=cell.id;lastNear=cell.near
}
export function form(cell,p,lvl){const g=grain(lvl);point(p);ready(cell);shape(p[0],p[1],p[2],g);const a=answer();return {d:a.d,part:PARTS[a.part],id:a.id,also:{share:a.share,part:PARTS[a.also],id:a.alsoId}}}
export function about(cell){ready(cell);return facts()}

// --- what it weighs
// The fight has always counted a block as this much: its face times two centimetres.
export const weight=id=>round(materialOf(id&7).density*4*.02*1e6)
export function bill(cell){
  last=null;const list=record(()=>ready(cell)),W=weight(cell.id);let sum=0;for(const q of list)sum+=q[3]
  // Mass: shares are rounded on the running total, so no milligram is lost or made.
  let run=0,given=0;return list.map(([part,id,count,kg],i)=>{run+=kg;const upto=i===list.length-1?W:round(run/sum*W),mg=upto-given;given=upto;return {part:PARTS[part],id,count,mg}})
}
// How much matter is in a small box of the real shape, in kilograms. Only used to share a parent's weight between its children.
function matter(x,y,z,h,deep){
  shape(x,y,z,.0004);const d=distance(),r=h*1.7320509;if(d>=r)return 0
  const all=8*h*h*h*materialOf(matterId()&7).density;if(d<=-r)return all
  if(!deep)return all*max(0,min(1,.5-d/(2*h)))
  let s=0;const k=h/2;for(let i=0;i<8;i++)s+=matter(x+(i&1?k:-k),y+(i&2?k:-k),z+(i&4?k:-k),k,deep-1);return s
}
export function whole(cell){ready(cell);return {cell,x:0,y:0,z:0,half:HALF,mg:weight(cell.id)}}
// Rule: the eight children of a piece weigh exactly what the piece weighed. Each gets the share of matter that is really inside it.
export function split(node){
  const {cell,x,y,z,half,mg}=node;if(!Number.isSafeInteger(mg)||mg<0)throw new RangeError('weight');number(half,'half',Math.pow(2,-20),HALF);ready(cell)
  const k=half/2,share=[];let sum=0
  for(let i=0;i<8;i++){const q=[x+(i&1?k:-k),y+(i&2?k:-k),z+(i&4?k:-k)],m=mg?matter(q[0],q[1],q[2],k,3):0;share.push([q,m]);sum+=m}
  if(!(sum>0))share.forEach(s=>s[1]=1),sum=8
  let run=0,given=0,lastFull=0;share.forEach((s,i)=>{if(s[1]>0)lastFull=i})
  return share.map(([q,m],i)=>{run+=m;const upto=i>=lastFull?mg:round(run/sum*mg),w=upto-given;given=upto;return {cell,x:q[0],y:q[1],z:q[2],half:k,mg:w}})
}
// How deep detail stays true for a thing. Blocks of the city go all the way; what another law lists may stop sooner.
export const depth=(thing={})=>{const cap=thing.depth??DEEPEST;return number(cap,'depth',0,DEEPEST)}

// --- the whole city at once
const AIR=Object.freeze({part:'air',id:0})
export function feel(grid,p,lvl=DEEPEST){
  point(p);const g=grain(lvl),size=grid.cell??2,s=size/2,gx=p[0]/size+grid.X/2,gy=p[1]/size,gz=p[2]/size+grid.Z/2,cx=floor(gx),cy=floor(gy),cz=floor(gz)
  const fx=(gx-cx)*2-1,fy=(gy-cy)*2-1,fz=(gz-cz)*2-1
  let best=3-max(abs(fx),abs(fy),abs(fz)),part=0,id=0
  const look=(dx,dy,dz)=>{
    if(!grid.get(cx+dx,cy+dy,cz+dz))return
    const x=fx-2*dx,y=fy-2*dy,z=fz-2*dz,qx=max(-1,min(1,x)),qy=max(-1,min(1,y)),qz=max(-1,min(1,z)),away=sqrt(Math.pow((x-qx),2)+Math.pow((y-qy),2)+Math.pow((z-qz),2));if(away>=best)return
    ready(cellOf(grid,cx+dx,cy+dy,cz+dz));shape(qx,qy,qz,g);const a=answer(),d=away===0?a.d:a.d>0?sqrt(away*away+a.d*a.d):away
    if(d<best){best=d;part=a.part;id=a.id}
  }
  look(0,0,0);for(const [dx,dy,dz] of around)look(dx,dy,dz)
  return part?{d:best*s,part:PARTS[part],id}:{d:best*s,...AIR}
}
// Places to hide. `at` is a place in the city, `cover` how much of the sky around it is blocked, `behind` the part that hides you.
export function nooks(grid,p,size,{most=24,tries=700,reach=3}={}){
  point(p);if(!(number(size,'size')>0)||size>1)throw new RangeError('size')
  let h=mix(round(p[0]*64),round(p[1]*64),round(p[2]*64));const roll=()=>{h=Math.imul(h^h>>>15,2246822519)+1|0;h=Math.imul(h^h>>>13,3266489917)|0;return ((h^h>>>16)>>>0)/4294967296}
  const found=[]
  for(let i=0;i<tries;i++){
    const q=[p[0]+(roll()*2-1)*reach,max(size,p[1]+(roll()*2-1)*reach),p[2]+(roll()*2-1)*reach];let a=feel(grid,q),ok=false
    // Slide toward the nearest surface until the body just touches it.
    for(let k=0;k<10&&a.part!=='air'&&a.d>0;k++){
      if(abs(a.d-size*1.02)<size*.02){ok=true;break}
      const e=max(1e-4,size*.05),n=[0,1,2].map(j=>{const r=[...q];r[j]+=e;return feel(grid,r).d-a.d}),l=sqrt(Math.pow(n[0],2)+Math.pow(n[1],2)+Math.pow(n[2],2));if(!(l>0))break
      for(let j=0;j<3;j++)q[j]-=n[j]/l*(a.d-size*1.02);a=feel(grid,q)
    }
    if(!ok||a.d<size)continue
    let shut=0;for(const v of around){const l=sqrt(Math.pow(v[0],2)+Math.pow(v[1],2)+Math.pow(v[2],2));let t=a.d,hit=false;for(let k=0;k<9&&t<size*14;k++){const s=feel(grid,[q[0]+v[0]/l*t,q[1]+v[1]/l*t,q[2]+v[2]/l*t]).d;if(s<size*.08){hit=true;break}t+=s}if(hit)shut++}
    if(shut>=13&&!found.some(f=>Math.pow((f.at[0]-q[0]),2)+Math.pow((f.at[1]-q[1]),2)+Math.pow((f.at[2]-q[2]),2)<9*size*size))found.push({at:q,cover:shut/26,behind:a.part})
  }
  return found.sort((a,b)=>b.cover-a.cover||a.at[0]-b.at[0]||a.at[1]-b.at[1]||a.at[2]-b.at[2]).slice(0,most)
}
const mix=(a,b,c)=>{let h=Math.imul(a,374761393)+Math.imul(b,668265263)+Math.imul(c,1442695041)|0;h=Math.imul(h^h>>>13,1274126177);return h^h>>>16}

// One whole number for each block: the block itself, or for empty air how many blocks away the nearest solid one is.
export const FAR=15
export function bake(grid){
  const {X,Y,Z}=grid,w=new Uint32Array(X*Y*Z),far=new Uint8Array(X*Y*Z).fill(FAR),at=(x,y,z)=>x+X*(z+Z*y),C=grid.cells
  for(let i=0;i<w.length;i++)if(C[i])far[i]=0
  // Grow outward one layer of blocks at a time.
  let edge=[];for(let i=0;i<w.length;i++)if(C[i])edge.push(i)
  for(let r=1;r<FAR&&edge.length;r++){const next=[];for(const i of edge){const y=floor(i/(X*Z)),z=floor((i-y*X*Z)/X),x=i-X*(z+Z*y);for(const [a,b,c] of around){const nx=x+a,ny=y+b,nz=z+c;if(nx<0||ny<0||nz<0||nx>=X||ny>=Y||nz>=Z)continue;const j=at(nx,ny,nz);if(far[j]>r){far[j]=r;next.push(j)}}}edge=next}
  for(let y=0,i=0;y<Y;y++)for(let z=0;z<Z;z++)for(let x=0;x<X;x++,i++)w[i]=C[i]?wordOf(cellOf(grid,x,y,z)):far[i]<<6
  return w
}
// After a blow: only the blocks that changed and those beside them. An emptied place may stride short, never long.
export function patch(words,grid,dirty){
  const {X,Y,Z}=grid,touched=new Set()
  for(const i of dirty){const y=floor(i/(X*Z)),z=floor((i-y*X*Z)/X),x=i-X*(z+Z*y);if(!grid.cells[i])words[i]=1<<6;touched.add(i)
    for(const [a,b,c] of around){const nx=x+a,ny=y+b,nz=z+c;if(nx>=0&&ny>=0&&nz>=0&&nx<X&&ny<Y&&nz<Z)touched.add(nx+X*(nz+Z*ny))}
    if(grid.cells[i])for(let b=max(0,y-FAR);b<=min(Y-1,y+FAR);b++)for(let c=max(0,z-FAR);c<=min(Z-1,z+FAR);c++)for(let a=max(0,x-FAR);a<=min(X-1,x+FAR);a++){const j=a+X*(c+Z*b),r=max(abs(a-x),abs(b-y),abs(c-z));if(!grid.cells[j]&&(words[j]>>>6)>r)words[j]=max(1,r)<<6}}
  for(const i of touched)if(grid.cells[i]){const y=floor(i/(X*Z)),z=floor((i-y*X*Z)/X),x=i-X*(z+Z*y);words[i]=wordOf(cellOf(grid,x,y,z))}
  return touched
}

// --- the shader
// Every name in the text gets our own prefix, so it can sit in one shader beside the other laws.
const own=(()=>{const n=new Set();for(const m of text.matchAll(/^(?:float|int|void) (\w+)\(/gm))n.add(m[1]);for(const m of text.matchAll(/^(?:float|int) ([\w, ]+);$/gm))m[1].split(',').forEach(v=>n.add(v.trim()));return n})()
export const glsl=text.replace(/^\s*\/\/.*$/gm,'').replace(/\n{2,}/g,'\n').replace(/\b[A-Za-z]\w*\b/g,w=>own.has(w)?'form_'+w:w)+`
// Once for a block, then as often as the ray needs.
void form_in(ivec3 c,uint cell){form_plan(c.x,c.y,c.z,int(cell&63u),int(cell>>6));}
vec3 form_at(vec3 p,float px){form_shape(p.x,p.y,p.z,clamp(px,${(2/(1<<DEEPEST)).toFixed(8)},2.));return vec3(form_gD,float(form_gP),float(form_gI));}
vec3 form(ivec3 c,uint cell,vec3 p,float px){form_in(c,cell);return form_at(p,px);}
// After form or form_at: what was too fine to draw there. Share of the face, part, id.
vec3 form_also(){return vec3(form_gShare,float(form_gAlso),float(form_gAlsoId));}
`

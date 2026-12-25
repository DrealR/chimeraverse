// The slime's own thread: grows the skin, and lets it flow when the fight breaks or mends something. Never in the fight's way.
//
// Rule: a town is round before anybody sees it. First every wall in its light form, which says `done`, and then the fine form of each, nearest to where somebody stands.
//
// It is told: {do:'town',key,X,Y,Z,cells,now,look,phone}  a city as it was built, and as it is
//             {do:'tell',key,at,to}                      blocks that went (0) or came (their paint)
//             {do:'piece',key,n,at}                      what falls in one piece, with its own skin
//             {do:'far',key,name,seed}                   what stands across the water
//             {do:'go',key}                              the last picture is on the card, the next may come
import {makeTown,tell,flow,skin,volumes} from './bodies.mjs'
import {landmark,lots} from './far.mjs'
const SIDE=16,{min,max,floor}=Math
export function makeWork(say,{later=f=>setTimeout(f,0),now=()=>performance.now()}={}){
  const towns=new Map(),give=l=>l.flatMap(m=>m?[m.data,m.index.buffer]:[]),vols=v=>[v.a.buffer,v.b.buffer,v.c.buffer]
  const join=(a,b)=>a?[min(a[0],b[0]),min(a[1],b[1]),min(a[2],b[2]),max(a[3],b[3]),max(a[4],b[4]),max(a[5],b[5])]:[...b]
  const chunk=(T,x,y,z,which=3)=>{const W=T.W,b=[x,y,z,min(W.X,x+SIDE),min(W.Y,y+SIDE),min(W.Z,z+SIDE)],fine=T.phone||!(which&2)?null:skin(W,b,2),coarse=which&1?skin(W,b,1):null;return {...(which===2?{more:true}:null),k:x/SIDE+W.X/SIDE*(z/SIDE+W.Z/SIDE*(y/SIDE)),mid:[x+8,y+8,z+8],fine,coarse}}
  function beat(T){T.beating=false;if(!T.moving.length||T.busy)return;const W=T.W,t=now(),dt=min(.06,max(.012,(t-T.last)/1000));T.last=t;let box=null;const still=[];for(const b of T.moving){if(flow(W,b,dt))still.push(b);box=join(box,b)}T.moving=still
    const chunks=[],r=3;for(let y=max(0,floor((box[1]-r)/SIDE));y<=min(W.Y/SIDE-1,floor((box[4]+r-1)/SIDE));y++)for(let z=max(0,floor((box[2]-r)/SIDE));z<=min(W.Z/SIDE-1,floor((box[5]+r-1)/SIDE));z++)for(let x=max(0,floor((box[0]-r)/SIDE));x<=min(W.X/SIDE-1,floor((box[3]+r-1)/SIDE));x++){
      let near=false;for(const b of [...T.did,...still,...T.last_])if(b[0]-r<(x+1)*SIDE&&b[3]+r>x*SIDE&&b[1]-r<(y+1)*SIDE&&b[4]+r>y*SIDE&&b[2]-r<(z+1)*SIDE&&b[5]+r>z*SIDE){near=true;break}if(near)chunks.push(chunk(T,x*SIDE,y*SIDE,z*SIDE))}
    T.last_=still;T.did=[];const vb=[max(0,box[0]-1),max(0,box[1]-1),max(0,box[2]-1),min(W.X,box[3]+1),min(W.Y,box[4]+1),min(W.Z,box[5]+1)],vol=volumes(W,vb);T.busy=true;say({key:T.key,flow:true,still:!still.length,vol,chunks},[...vols(vol),...chunks.flatMap(c=>give([c.fine,c.coarse]))])}
  const wake=T=>{if(!T.beating&&!T.busy&&T.moving.length){T.beating=true;later(()=>beat(T))}}
  return m=>{
    if(m.do==='town'){
      const W=makeTown(m.cells,m,m.look),T={key:m.key,W,phone:m.phone,moving:[],did:[],last_:[],last:now(),busy:false,beating:false};towns.set(m.key,T);const at=[],to=[];for(let i=0;i<W.N;i++)if(m.now&&m.now[i]!==m.cells[i]&&(!m.now[i]!==!m.cells[i])){at.push(i);to.push(m.now[i])}if(at.length){tell(W,at,to);W.now.set(W.to)}
      const vol=volumes(W,[0,0,0,W.X,W.Y,W.Z]);say({key:m.key,whole:true,vol},vols(vol));let list=[],n=0;const list_=[],send=done=>{say({key:m.key,chunks:list,done},list.flatMap(c=>give([c.fine,c.coarse])));list=[];n=0}
      for(let y=0;y<W.Y;y+=SIDE)for(let z=0;z<W.Z;z+=SIDE)for(let x=0;x<W.X;x+=SIDE){const c=chunk(T,x,y,z,1);if(!c.coarse)continue;list.push(c);list_.push([x,y,z]);n+=c.coarse.data.byteLength;if(n>1.2e6)send(false)}
      const [nx,nz]=m.near??[W.X/2,W.Z/2],left=T.phone?[]:list_.map(k=>[Math.pow((k[0]+8-nx),2)+Math.pow((k[2]+8-nz),2)+Math.pow(((k[1]-8)*1.5),2),k]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]);send(true)
      const finer=()=>{if(towns.get(m.key)!==T||!left.length)return;const t=now();while(left.length&&n<1.2e6&&now()-t<40){const c=chunk(T,...left.shift(),2);if(!c.fine)continue;list.push(c);n+=c.fine.data.byteLength}if(list.length)send(false);later(finer)};if(left.length)later(finer);return}
    if(m.do==='far'){for(const i of [0,1,2,3]){const parts=landmark(m.name,i);say({key:m.key,mark:parts},parts.flatMap(p=>[...vols(p.vol),...give([...p.fine,...p.coarse])]))}const l=lots(m.name,m.seed);say({key:m.key,lots:l.sheets,houses:l.houses},give(l.sheets));return}
    const T=towns.get(m.key);if(!T)throw new Error('no town by that name');const W=T.W
    if(m.do==='go'){T.busy=false;wake(T);return}
    if(m.do==='tell'){const b=tell(W,m.at,m.to);if(b){if(!T.moving.length)T.last=now();T.moving.push(b);T.did.push(b);if(T.moving.length>12){T.moving=[T.moving.reduce(join,null)]}wake(T)}return}
    if(m.do==='piece'){ // The same slimes as in the wall it came from, so its colours and its lobes go with it. The jelly near its walls comes along.
      const {X,Z}=W,p=i=>{const y=floor(i/(X*Z)),r=i-y*X*Z,z=floor(r/X);return [r-z*X,y,z]},set=new Set(m.at);let edge=[...m.at];for(let s=0;s<3;s++){const next=[];for(const i of edge)for(const d of [1,-1,X,-X,X*Z,-X*Z]){const j=i+d;if(j>=0&&j<W.N&&W.core[j]&&!set.has(j)){set.add(j);next.push(j)}}edge=next}
      const lo=[1e9,1e9,1e9],hi=[-1,-1,-1];for(const i of set)p(i).forEach((v,k)=>{lo[k]=min(lo[k],v);hi[k]=max(hi[k],v)});const G=2,o=lo.map(v=>v-G),w=hi[0]-o[0]+1+G,h=hi[1]-o[1]+1+G,d=hi[2]-o[2]+1+G,n=w*h*d,own=new Int32Array(n).fill(-1),full=new Float32Array(n),to=new Uint8Array(n),cells=new Uint8Array(n);for(const i of set){const [x,y,z]=p(i),j=x-o[0]+w*(z-o[2]+d*(y-o[1]));own[j]=W.own[i];cells[j]=W.first[i];full[j]=to[j]=1}
      const S=[];for(const j of new Set(own))if(j>=0)S[j]={...W.S[j],x:W.S[j].x-o[0],y:W.S[j].y-o[1],z:W.S[j].z-o[2]};const Q={X:w,Y:h,Z:d,N:n,own,now:full,to,S,cells,look:W.look},b=[0,0,0,w,h,d],vol=volumes(Q,b),mesh=skin(Q,b,T.phone?1:2);say({key:m.key,n:m.n,piece:{X:w,Y:h,Z:d,from:o,vol,mesh}},[...vols(vol),...give([mesh])]);return}
    throw new Error('the slime does not know how to '+m.do)
  }
}
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope){const work=makeWork((m,g)=>postMessage(m,g));onmessage=e=>{try{work(e.data)}catch(bad){postMessage({key:e.data?.key,bad:String(bad?.stack??bad)})}}}

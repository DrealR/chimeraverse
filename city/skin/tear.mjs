// What a break adds. The finished wall is never touched: the squares that broke are taken off it, and the torn edge, the thickness
// of the wall and the rooms behind are a new layer on top. Only the cells that changed, their corners and the rooms they opened
// are looked at.
import {GROUP,CORNER,DIRS,TUBE} from './law.mjs'
import {nearest,kinOf} from './plan.mjs'
const {floor,min,max,hypot}=Math,CH=4
export function openTears(M){ // once, after the plan
  const {X,Y,Z,g}=M,n=Math.ceil(X/16)*Math.ceil(Y/16)*Math.ceil(Z/16);M.cur=M.body.slice();M.seen=new Uint8Array(M.body.length);M.knots=new Map();M.byCorner=new Map();M.torn=new Map();M.eased=new Map();M.under=new Set();M.air=Array.from({length:n},()=>new Set());M.moved=Array.from({length:n},()=>new Set());M.extra=Array.from({length:n},()=>new Set());M.isRod=new Set(M.rods);M.within=new Uint8Array(g.V).fill(1);for(let f=0;f<g.F;f++)if(!M.room[f])for(let k=0;k<4;k++)M.within[g.face[f*4+k]]=0;M.second=new Set();for(const l of M.twins.values())for(const v of l)if(v>=0){M.within[v]=0;M.second.add(v)}M.kinds=i=>kinOf[M.body[i]]??3
  M.chunkOf=i=>(i%X>>CH)+Math.ceil(X/16)*((floor(i/X)%Z>>CH)+Math.ceil(Z/16)*(floor(i/(X*Z))>>CH))
  M.turnOf=f=>{for(let k=0;k<4;k++){const v=g.face[f*4+k];for(let e=g.first[v];e<g.first[v+1];e++){const t=M.turn[g.fan[e]];if(t&&t!==255)return t}}return 0}
}
const VX=M=>M.X+1
// The air around a corner of the grid, as a number for each of its groups. The knot of a cut face's corner is found by it.
const mask=(M,x,y,z)=>{const {X,Y,Z,cur,ny}=M;let m=0;for(let q=0;q<8;q++){const a=x-1+(q&1),b=y-1+(q>>1&1),c=z-1+(q>>2);if(b<0||a>=0&&c>=0&&a<X&&c<Z&&b<Y&&cur[a+X*c+ny*b])m|=1<<q}return m}
export function knotAt(M,i,d,k){const {X,Z,ny}=M,x=i%X,z=floor(i/X)%Z,y=floor(i/ny),C=CORNER[d][k],D=DIRS[d],a=x+C[0],b=y+C[1],c=z+C[2],q=(x+D[0]-a+1)|(y+D[1]-b+1)<<1|(z+D[2]-c+1)<<2;return M.knots.get((a+VX(M)*(c+(Z+1)*b))*4+GROUP[mask(M,a,b,c)*8+q])}
export function tear(M,list){
  const {X,Y,Z,ny,g,was,body,out,cur,seen,step}=M,{p,face,first,fan,fcell,fdir,N}=g,now=M.grid.cells,hit=new Set(),gone=[],flood=[],inside=(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z
  const changed=[];M.lost??=new Set()
  for(const i of list){if(was[i]&&!body[i]){if(!now[i]!==M.lost.has(i)){now[i]?M.lost.delete(i):M.lost.add(i);hit.add(M.chunkOf(i));if(M.isRod.has(i))for(let q=0;q<27;q++){const j=i+q%3-1+(floor(q/3)%3-1)*X+(floor(q/9)-1)*ny;if(M.isRod.has(j))hit.add(M.chunkOf(j))}const b=M.bells.get(i);if(b)for(let q=0;q<18;q++){const j=i-b.dx-b.dz*X-b.level*ny+q%3-1+(floor(q/3)%3-1)*X+floor(q/9)*ny;if(M.bells.has(j))hit.add(M.chunkOf(j))}
      for(const j of M.caps.get(i)??[]){const stands=M.plugs.get(j).every(k=>now[k]);if(!cur[j]===stands){cur[j]=stands?body[j]:0;changed.push(j)}}}continue}
    if(!!cur[i]===!!now[i])continue;if(!was[i])now[i]?M.extra[M.chunkOf(i)].add(i):M.extra[M.chunkOf(i)].delete(i);cur[i]=now[i];changed.push(i)}
  if(!changed.length)return {hit,hide:[]}
  // 1. the air that can now be seen: what broke, and the rooms it opened
  for(const i of changed){if(cur[i]){hit.add(M.chunkOf(i));if(seen[i]){seen[i]=0;M.air[M.chunkOf(i)].delete(i)}continue}const x=i%X,z=floor(i/X)%Z,y=floor(i/ny)
    for(const D of DIRS){const a=x+D[0],b=y+D[1],c=z+D[2];if(b<0)continue;if(!inside(a,b,c)){flood.push(i);break}const j=a+X*c+ny*b;if(!cur[j]&&(out[j]||seen[j])){flood.push(i);break}}}
  while(flood.length){const i=flood.pop();if(cur[i]||seen[i]||out[i])continue;seen[i]=1;const h=M.chunkOf(i);M.air[h].add(i);hit.add(h);const x=i%X,z=floor(i/X)%Z,y=floor(i/ny);for(const D of DIRS){const a=x+D[0],b=y+D[1],c=z+D[2];if(inside(a,b,c))flood.push(a+X*c+ny*b)}}
  // 2. tie the corners again around what changed
  const corners=new Set(),dirty=[];for(const i of changed){const x=i%X,z=floor(i/X)%Z,y=floor(i/ny);for(let q=0;q<8;q++)corners.add(x+(q&1)+VX(M)*(z+(q>>2)+(Z+1)*(y+(q>>1&1))));
    // where a point is drawn depends on the cells up to two away from it, so every chunk within that reach is drawn again
    for(let q=0;q<8;q++)hit.add(M.chunkOf(max(0,min(X-1,x+(q&1?2:-2)))+X*max(0,min(Z-1,z+(q>>2?2:-2)))+ny*max(0,min(Y-1,y+(q>>1&1?2:-2)))))}
  for(const c of corners){const old=M.byCorner.get(c);if(old)for(const k of old){for(const v of k.st)if(M.torn.get(v)===k)M.torn.delete(v);M.knots.delete(k.key)}M.byCorner.delete(c)
    const x=c%VX(M),z=floor(c/VX(M))%(Z+1),y=floor(c/VX(M)/(Z+1)),m=mask(M,x,y,z),made=[]
    for(let q=0;q<8;q++){if(!(m>>q&1))continue;const sx=x-1+(q&1),sy=y-1+(q>>1&1),sz=z-1+(q>>2);if(!inside(sx,sy,sz))continue;const i=sx+X*sz+ny*sy
      for(let a=0;a<3;a++){const o=q^(1<<a);if(m>>o&1)continue;const side=q>>a&1,d=a===0?side?1:0:a===1?side?3:2:side?5:4,ax=x-1+(o&1),ay=y-1+(o>>1&1),az=z-1+(o>>2),gr=GROUP[m*8+o];if(ay<0)continue;let k=made[gr];if(!k)k=made[gr]={key:c*4+gr,hx:x,hy:y,hz:z,x,y,z,st:[],n:[],m:[],cuts:[],w:null,deep:1,sky:undefined}
        const j=inside(ax,ay,az)?ax+X*az+ny*ay:-1;if(j>=0&&body[j]||!body[i]){k.cuts.push(i,d);continue}
        const f=M.slot(i,d);if(f<0)continue;const Q=CORNER[d];for(let e=0;e<4;e++)if(sx+Q[e][0]===x&&sy+Q[e][1]===y&&sz+Q[e][2]===z){const v=face[f*4+e];if(!k.st.includes(v))k.st.push(v);const n=[N[f*3],N[f*3+1],N[f*3+2]];if(M.turn[f]&&M.set[v]){n[0]=M.way[v*3];n[1]=M.way[v*3+1];n[2]=M.way[v*3+2]}if(M.turn[f]!==255){const L=M.room[f]?k.m:k.n;if(!L.some(w=>w[0]*n[0]+w[1]*n[1]+w[2]*n[2]>.95))L.push(n);if(d!==2&&d!==3){if(!M.room[f]||k.deep===1){k.w=n;k.deep=M.room[f]?2:0}}else if(!k.w)k.w=n}}}}
    const keep=[];for(const k of made)if(k&&(k.cuts.length||k.st.filter(v=>!M.second.has(v)).length>1)){if(k.st.length){ // where a thin wall broke its two sides meet: the outside keeps its line and the inside comes to it
      k.st.sort((v,w)=>M.within[v]-M.within[w]);const L=k.st.filter(v=>M.within[v]===M.within[k.st[0]]);if(M.within[k.st[0]])k.n=k.m;let a=0,b=0,e=0;for(const v of L){a+=p[v*3];b+=p[v*3+1];e+=p[v*3+2]}k.x=a/L.length;k.y=b/L.length;k.z=e/L.length}k.px=k.x;k.py=k.y;k.pz=k.z;M.knots.set(k.key,k);for(const v of k.st)M.torn.set(v,k);keep.push(k);dirty.push(k)}
    if(keep.length)M.byCorner.set(c,keep)}
  // 3. the broken edge is pulled off the grid. A point of it may slide along the wall it belongs to and no other way.
  const to=[0,0,0],solid=n=>cur[n],air=n=>!cur[n],T=TUBE/M.S*.8,rnd=(a,b)=>{let h=Math.imul(a^b*0x9e3779b9,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;return (h>>>0)/4294967296-.5}
  const O=[];for(let r=0;r<6;r++)for(const k of dirty){let x=0,y=0,z=0,n=0;for(let e=0;e<k.cuts.length;e+=2)for(let j=0;j<4;j++){const o=knotAt(M,k.cuts[e],k.cuts[e+1],j);if(!o)continue;x+=o.x;y+=o.y;z+=o.z;n++}
    if(!n){if(r)continue;n=1;x=k.px;y=k.py;z=k.pz} // the outside of a wall and its inside meet here with no broken face between them
    x=(x/n-k.px)*.9;y=(y/n-k.py)*.9;z=(z/n-k.pz)*.9;if(r===5){x+=rnd(k.key,1)*.16;y+=rnd(k.key,2)*.16;z+=rnd(k.key,3)*.16}
    if(k.n.length>2)x=y=z=0;else for(let s=0;s<3;s++)for(const w of k.n){const d=x*w[0]+y*w[1]+z*w[2];x-=w[0]*d;y-=w[1]*d;z-=w[2]*d}
    if(k.hy===0)y=0;let X_=k.px+x,Y_=k.py+y,Z_=k.pz+z;const v=k.st[0],tw=v===undefined||!M.set[v]?0:M.of[v];if(tw){M.lay(M.towers[tw-1],Y_,X_,Z_,M.cls[v]===2,O);X_=O[0]+M.rest[v*3];Z_=O[1]+M.rest[v*3+2]}const d=nearest(M,X_,Y_,Z_,solid,air,to);if(d>T){const s=T/d;X_=to[0]+(X_-to[0])*s;Y_=to[1]+(Y_-to[1])*s;Z_=to[2]+(Z_-to[2])*s}k.x=X_;k.y=Y_;k.z=Z_;k.sky=undefined}
  // 4. squares of the finished wall that are gone, or that touch the torn edge and are drawn with it from now on
  const hide=[];for(const i of changed)if(!body[i]&&!was[i])for(let d=0;d<6;d++){ // what a fallen block rests on is out of sight until it goes
    const D=DIRS[d],x=i%X+D[0],z=floor(i/X)%Z+D[2],y=floor(i/ny)+D[1];if(!inside(x,y,z))continue;const j=x+X*z+ny*y,f=M.slot(j,d^1);if(f<0||M.room[f])continue;if(cur[i]){M.under.add(f);M.moved[M.chunkOf(j)].delete(f);hide.push(f)}else if(M.under.delete(f)&&cur[j])M.moved[M.chunkOf(j)].add(f);hit.add(M.chunkOf(j))}
  for(const i of changed){for(let d=0;d<6;d++){const f=M.slot(i,d);if(f>=0&&!M.room[f]){if(cur[i]){M.moved[M.chunkOf(i)].add(f);continue} // it came back: its squares are drawn with the torn layer from now on
      hide.push(f);M.moved[M.chunkOf(i)].delete(f)}}}
  for(const k of dirty)for(const v of k.st)for(let e=first[v];e<first[v+1];e++){const f=fan[e];if(M.room[f]||!cur[fcell[f]]||M.under.has(f))continue;const h=M.chunkOf(fcell[f]);if(!M.moved[h].has(f)){M.moved[h].add(f);hide.push(f)}hit.add(h)}
  // 5. a point whose nearest wall broke, though it is not a corner of the break, comes in to the wall that is left: half a metre holds here too
  const ask=new Set(M.eased.keys()),asks=f=>{for(let j=0;j<4;j++)ask.add(face[f*4+j]);const t=M.twins.get(f);if(t)for(const v of t)if(v>=0)ask.add(v)},show=v=>{for(let e=first[v];e<first[v+1];e++){const f=fan[e];if(!cur[fcell[f]]||M.under.has(f))continue;const h=M.chunkOf(fcell[f]);hit.add(h);if(M.room[f]){const i=fcell[f],D=DIRS[fdir[f]];hit.add(M.chunkOf(i+D[0]+X*D[2]+ny*D[1]));continue}if(!M.moved[h].has(f)){M.moved[h].add(f);hide.push(f);asks(f)}}}
  for(const h of [...hit]){for(const f of M.moved[h])asks(f);for(const a of M.air[h])for(let d=0;d<6;d++){const D=DIRS[d],x=a%X-D[0],z=floor(a/X)%Z-D[2],y=floor(a/ny)-D[1];if(!inside(x,y,z))continue;const i=x+X*z+ny*y,f=cur[i]&&body[i]&&!body[a]?M.slot(i,d):-1;if(f>=0)asks(f)}}
  for(const v of ask){const o=v*3,was_=M.eased.get(v),K=M.torn.get(v);if(K&&K!==was_){M.eased.delete(v);continue}const d=nearest(M,p[o],p[o+1],p[o+2],solid,air,to),t=TUBE/M.S*.996
    if(d<=TUBE/M.S*1.001||d>9){if(was_){M.torn.delete(v);M.eased.delete(v);show(v)}continue}
    const x=to[0]+(p[o]-to[0])*t/d,y=to[1]+(p[o+1]-to[1])*t/d,z=to[2]+(p[o+2]-to[2])*t/d;if(was_&&was_.x===x&&was_.y===y&&was_.z===z)continue
    const k={key:-1-v,hy:g.home[o+1],x,y,z,st:[v],n:[],m:[],cuts:[],w:M.set[v]?[M.way[o],0,M.way[o+2]]:null,deep:0,sky:undefined};M.eased.set(v,k);M.torn.set(v,k);show(v)}
  return {hit,hide}
}
// Everything the torn layer holds in one chunk, ready to be dressed.
export function pieces(M,h){const {X,Y,Z,ny,cur,body}=M,l=[];for(const a of M.air[h]){const x=a%X,z=floor(a/X)%Z,y=floor(a/ny);for(let d=0;d<6;d++){const D=DIRS[d],b=x-D[0],c=y-D[1],e=z-D[2];if(b<0||c<0||e<0||b>=X||c>=Y||e>=Z)continue;const i=b+X*e+ny*c;if(!cur[i]||!body[i])continue;if(body[a])l.push([i,d]);else{const f=M.slot(i,d);if(f>=0)l.push(f)}}}
  // a block that came to rest where nothing stood before is rubble, broken on every side
  for(const i of M.extra[h]){const x=i%X,z=floor(i/X)%Z,y=floor(i/ny);for(let d=0;d<6;d++){const D=DIRS[d],b=x+D[0],c=y+D[1],e=z+D[2];if(c<0)continue;if(b>=0&&e>=0&&b<X&&c<Y&&e<Z&&cur[b+X*e+ny*c])continue;l.push([i,d])}}
  for(const f of M.moved[h])if(cur[fcell_(M,f)])l.push(f);return l}
const fcell_=(M,f)=>M.g.fcell[f]

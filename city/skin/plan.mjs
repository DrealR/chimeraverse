// Reads the whole city once and works out what was built, before anything breaks: which air is outdoors, which cells are one
// wall and where on that wall each of them is, which towers turn as they rise, where a roof has an eave.
//
// Of every edge it asks: did an architect put it there, or did the grid? A corner, a ledge and a cornice stay sharp. The stair
// that a turning wall leaves in the cells was the grid's, so the turning wall itself is found and drawn.
import {grow,DIRS,CORNER,TUBE} from './law.mjs'
const {floor,abs,min,max,sqrt,hypot,sin,cos,PI,atan2,round}=Math
export const KIN={glass:1,paper:2,stone:3,metal:4,roof:5,lantern:6,pier:7,dome:8,beacon:9,cut:10,room:11,screen:12,slope:13,strip:14}
export const kinOf=[];for(const [k,ids] of [[1,[1,9,17,25]],[2,[2,3,11]],[5,[10]],[6,[19]],[3,[6,14,22,38]],[7,[30]],[8,[4,12,20]],[4,[5,13,37]],[12,[21]],[9,[29]]])for(const i of ids)kinOf[i]=k
// Along a wall, seen from outside: the way its address runs.
export const ALONG=[[0,0,1],[0,0,-1],null,null,[-1,0,0],[1,0,0]]

export function plan(grid){
  const {X,Y,Z}=grid,S=grid.cell,ny=X*Z,was=grid.cells.slice(),body=was.slice(),step=[1,-1,ny,-ny,X,-X]
  // Lamps and the knobs on the corners of a roof are things of their own, not part of the wall they hang on.
  const flat=[1,-1,X,-X],reds=i=>{let n=0;for(const s of flat)if(was[i+s]===10)n++;return n},small=i=>was[i-ny]===10&&!was[i+ny]&&reds(i)<2&&flat.every(s=>was[i+s]!==10||reds(i+s)<2)
  const knobs=[];for(let i=ny;i<was.length-ny;i++){const id=was[i];if(id!==19&&id!==29&&id!==10)continue;let n=0;for(const s of step)if(was[i+s])n++;if(id!==10||n===1||small(i))knobs.push(i)}
  // So are the goods that stand by themselves on the quay, one or two high, and the bronze posts along a bridge.
  const had=new Set(knobs),alone=i=>flat.every(s=>!was[i+s]),add=i=>{if(!had.has(i)){had.add(i);knobs.push(i)}}
  for(let i=ny;i<2*ny;i++)if(was[i]&&was[i-ny]&&alone(i)){if(!was[i+ny])add(i);else if(alone(i+ny)&&!was[i+2*ny]){add(i);add(i+ny)}}
  const rail=i=>(was[i]===4||was[i]===12||was[i]===20)&&!was[i+ny]&&was[i-ny]
  for(let i=2*ny;i<4*ny;i++){if(had.has(i)||!rail(i)||flat.filter(s=>was[i-ny+s]).length<2)continue;const l=[i];let ok=true;for(let k=0;k<l.length&&ok;k++)for(const s of flat){const j=l[k]+s;if(!was[j]||l.includes(j))continue;if(!rail(j)||l.length>3){ok=false;break}l.push(j)}if(ok)l.forEach(add)}
  // A bell in a belfry: a plate three by three, a ring of eight under it, and what it hangs by. level: 0 the ring, 1 the plate, 2 and up the hanger.
  const bells=new Map(),B=20;for(let i=2*ny;i<was.length-4*ny;i++){if(was[i]!==B||was[i-ny]||was[i+ny]!==B||flat.some(s=>was[i+2*s]||was[i+ny+s]))continue;const ring=[-1,0,1].flatMap(a=>[-1,0,1].map(b=>[a,b]));if(!ring.every(([a,b])=>was[i+a+b*X]===B&&(!a&&!b||was[i-ny+a+b*X]===B)))continue
    for(const [dx,dz] of ring){bells.set(i+dx+dz*X,{dx,dz,level:1});if(dx||dz)bells.set(i-ny+dx+dz*X,{dx,dz,level:0})}for(let k=1;was[i+k*ny]===B&&flat.every(s=>!was[i+k*ny+s]);k++)bells.set(i+k*ny,{dx:0,dz:0,level:1+k})}
  for(const i of bells.keys())add(i)
  for(const i of knobs)body[i]=0
  const oct=eights(was,X,Y,Z),rods=thin(was,body,X,Z,Y,oct.own);for(const i of rods)body[i]=0
  // A mast under a red light: a spike one cell wide, a cross it stands on, and four legs. part says which of the three a cell is.
  const masts=new Map(),rod=new Set(rods),four=[[1,0],[0,1],[-1,0],[0,-1]];for(const top of rods){if(was[top]!==5||was[top+ny]!==29)continue;const legs=i=>four.filter(([a,b])=>rod.has(i+a+b*X)).length;let i=top,n=0;while(rod.has(i)&&!legs(i)){n++;i-=ny}
    if(!n||rod.has(i)&&legs(i)<4)continue;for(let k=0;k<n;k++)masts.set(top-k*ny,{part:'spike',top,k:n-1-k,n,dx:0,dz:0});// a steel shaft of the same cross under the legs is more of the mast
    const shaft=i=>four.every(([a,b])=>was[i+a+b*X]===5&&!was[i+2*a+2*b*X]&&!was[i+a-b+(a+b)*X]);for(let first=true;legs(i)===4||!first&&shaft(i);i-=ny,first=false){for(const j of [i,...four.map(([a,b])=>i+a+b*X)])if(was[j]&&!rod.has(j)){rod.add(j);rods.push(j);body[j]=0}
      if(was[i])masts.set(i,{part:'core',top,dx:0,dz:0});for(const [dx,dz] of four)masts.set(i+dx+dz*X,{part:'leg',top,dx,dz,last:first})}}
  // Under a mast the roof has a hole that nobody can fly into: the mast's own cells close it, one on top or four around. A lattice covers nothing, so the roof is drawn closed for as long as all of those cells stand.
  const plugs=new Map(),caps=new Map();for(const m of masts.keys())for(const s of [0,...flat]){const i=m+s,j=i-ny;if(was[j]||masts.has(j)||plugs.has(j)||!flat.every(s=>body[j+s]))continue;const by=masts.has(i)?[i]:flat.map(s=>i+s);if(was[i]&&!masts.has(i)||!by.every(k=>masts.has(k)))continue;plugs.set(j,by)}
  for(const [j,by] of plugs){body[j]=4;for(const k of by){if(!caps.has(k))caps.set(k,[]);caps.get(k).push(j)}}
  // Outdoors is all the air that can be reached from the sky. The rest is rooms.
  const out=new Uint8Array(was.length),q=new Int32Array(was.length);let n=0;const go=i=>{if(!body[i]&&!out[i]){out[i]=1;q[n++]=i}}
  for(let k=0;k<ny;k++)go(k+ny*(Y-1));while(n){const i=q[--n],x=i%X,z=floor(i/X)%Z,y=floor(i/ny);if(x)go(i-1);if(x<X-1)go(i+1);if(z)go(i-X);if(z<Z-1)go(i+X);if(y)go(i-ny);if(y<Y-1)go(i+ny)}
  const hard=i=>kinOf[body[i]]===1||kinOf[body[i]]===4,slim=i=>body[i]&&(!body[i+1]&&!body[i-1]||!body[i+X]&&!body[i-X]) // slim: an arm one cell wide. A shaft of those is a drum, up to its roof
  const round=b=>b===4||b===12||b===20||b===10,g=part(oct,step,ny,grow({X,Y,Z,cell:S,cells:body},null,{soft:i=>round(body[i])&&(!body[i+ny]||round(body[i+ny])),hard,laid:(i,d)=>i>=ny&&!body[i+ny]&&(kinOf[body[i]]===1||kinOf[body[i]]===8&&hard(i-ny))&&(d===2||!(slim(i)&&slim(i-ny)))})),{F,V,face,fcell,fdir,p,home,N,first,fan}=g
  const at=new Int32Array(was.length);for(let f=F-1;f>=0;f--)at[fcell[f]]=f+1
  const slot=(i,d)=>{let f=at[i]-1;if(f<0)return -1;for(;f<F&&fcell[f]===i;f++)if(fdir[f]===d)return f;return -1}
  const room=new Uint8Array(F),kin=new Uint8Array(F);for(let f=0;f<F;f++){const i=fcell[f],d=fdir[f],x=i%X,z=floor(i/X)%Z,y=floor(i/ny)
    const edge=d===0&&x===X-1||d===1&&!x||d===4&&z===Z-1||d===5&&!z||d===2&&y===Y-1;room[f]=edge||out[i+step[d]]?0:1
    let k=kinOf[body[i]]??3;if(body[i]===4&&kinOf[body[i+ny]]===3)k=3;kin[f]=k}
  // ---- an address for every wall: how far along it and up it, and how long and tall it is
  const au=new Uint8Array(F),aw=new Uint8Array(F),av=new Uint8Array(F),ah=new Uint8Array(F)
  // Steel is measured in plates: where a belt crosses a corner post, the belt keeps its own height and the post its own.
  const run=(s,A,W)=>{for(let f=0;f<F;f++){const d=fdir[f];if(d===2||d===3)continue;const B=s||ALONG[d][0]+ALONG[d][2]*X,plate=s&&kin[f]===4,same=i=>{const h=slot(i,d);return h>=0&&kin[h]===kin[f]&&room[h]===room[f]&&(!plate||aw[h]===aw[f]&&au[h]===au[f])?h:-1};if(same(fcell[f]-B)>=0)continue
    const l=[];for(let i=fcell[f],h=f;h>=0;i+=B,h=same(i))l.push(h);l.forEach((h,k)=>{A[h]=k;W[h]=l.length})}}
  // ---- each building: how many of its windows are lit, how warm its stone is
  const house=new Uint16Array(was.length),homes=[null];for(let i=2*ny;i<was.length;i++){if(!body[i]||house[i])continue;const id=homes.length,c=[0,0,0,0,0,0,0,0];homes.push(null);n=0;q[n++]=i;house[i]=id
    while(n){const j=q[--n],b=body[j];if(b===17||b===11||b===22||b===37)c[0]++;if(b===1||b===3||b===38)c[1]++;if(b===6||b===14||b===5||b===13)c[5]++;if(b===38)c[6]++;if(b===25)c[2]++;if(b===14)c[3]++;if(b===6)c[4]++;for(const s of step){const k=j+s;if(k>=2*ny&&k<was.length&&body[k]&&!house[k]){house[k]=id;q[n++]=k}}}
    if(!c[6])c[1]+=c[5];homes[id]={lit:c[0]/(c[0]+c[1]||1),rose:c[2]>8?1:0,sand:c[3]/(c[3]+c[4]||1)}}
  // Its lowest corner is bronze in the cells. On the finished tower it is what the wall beside it is: glass, or the belt that runs into it.
  const cuts=slants(body,X,Y,Z);for(const c of cuts)for(const i of c.tips){if(kinOf[body[i]]===1)continue;for(let d=0;d<6;d++){const f=slot(i,d);if(f<0||room[f])continue;const q=d===2||d===3?-1:max(slot(i+(d<2?X:1),d),slot(i-(d<2?X:1),d));kin[f]=q>=0&&kin[q]===4?4:1}}
  // A lit screen is one clean sheet: the columns that every one of its rows has. What sticks out of it is wall.
  const sheets=new Map();for(let f=0;f<F;f++){const d=fdir[f];if(kin[f]!==12)continue;if(d===2||d===3){kin[f]=4;continue}const i=fcell[f],k=house[i]*8+d,c=ALONG[d][0]?i%X:floor(i/X)%Z,y=floor(i/ny);if(!sheets.has(k))sheets.set(k,{l:[],rows:new Map()});const s=sheets.get(k),r=s.rows.get(y)??[1e9,-1];r[0]=min(r[0],c);r[1]=max(r[1],c);s.rows.set(y,r);s.l.push([f,c])}
  for(const s of sheets.values()){let a=0,b=1e9;for(const r of s.rows.values()){a=max(a,r[0]);b=min(b,r[1])}for(const [f,c] of s.l)if(c<a||c>b||b<=a)kin[f]=4}
  // The corners of a square tower that stand out from under its dome are covered by the dome's own metal.
  const metal=new Uint8Array(F);for(let f=0;f<F;f++){if(fdir[f]!==2||kin[f]!==3||room[f])continue;for(let k=0;k<4&&!metal[f];k++){const v=face[f*4+k];for(let e=first[v];e<first[v+1];e++)if(kin[fan[e]]===8&&!metal[fan[e]]&&!room[fan[e]]){metal[f]=body[fcell[fan[e]]];break}}}for(let f=0;f<F;f++)if(metal[f])kin[f]=8
  // A steel belt one storey high goes all the way round a glass tower, corners too. So does one at the foot of a storey, with a ledge below it.
  const belt=[];for(let f=0;f<F;f++){const d=fdir[f],i=fcell[f];if(d===2||d===3||kin[f]!==4||room[f])continue;const a=slot(i+ny,d),b=slot(i-ny,d);if((a<0||kin[a]===1)&&(b<0||kin[b]===1)&&a+b>-2)belt.push(i)}
  const ring=new Set(belt);while(belt.length){const i=belt.pop();for(const s of [1,-1,X,-X,1+X,1-X,X-1,-1-X]){const j=i+s;if(ring.has(j)||house[j]!==house[i]||!house[j])continue;let wall=false;for(const d of [0,1,4,5]){const f=slot(j,d);if(f>=0&&!room[f]&&(kin[f]===1||kin[f]===4))wall=true}if(wall&&kinOf[body[j]]===1){ring.add(j);belt.push(j)}}}
  for(const i of ring)for(const d of [0,1,4,5]){const f=slot(i,d);if(f>=0&&!room[f]&&kin[f]===1)kin[f]=4}
  for(const f of oct.tops){kin[f]=KIN.strip;metal[f]=4} // every ledge and roof of an eight-sided tower is bronze
  run(0,au,aw);run(ny,av,ah)
  // Where a wall has real openings in it, no window is painted on the same storey: not beside them and not above them. Nor on timber at the waterline.
  const near3=i=>{for(let a=-2;a<3;a++)for(let b=-2;b<3;b++)if(body[i+ny+a+b*X])return true;return false} // is there a house on this deck?
  const bare=new Uint8Array(F);for(let f=0;f<F;f++){const d=fdir[f],i=fcell[f];if(d===2||d===3)continue;if(kin[f]===2){const y=floor(i/ny);if(y<2||y===2&&!near3(i))bare[f]=1;continue}
    if(kin[f]!==3||room[f]||bare[f]||i<2*ny||body[i-ny])continue;let deep=1;while(deep<4&&!body[i-ny*(deep+1)])deep++;if(deep>3)continue
    const B=ALONG[d][0]+ALONG[d][2]*X,down=j=>{for(let k=0,c=j;k<=deep&&c>=ny;k++,c-=ny){const h=slot(c,d);if(h>=0)bare[h]=1}};for(const s of [B,-B])for(let j=i;;j+=s){const h=slot(j,d);if(h<0||kin[h]!==3)break;down(j)}}
  // Stones that lie loose in the water, with nothing built on them.
  const loose=new Uint8Array(2*ny).fill(1);n=0;for(let i=ny;i<3*ny;i++)if(body[i]&&body[i]!==30){const j=i%ny;if(loose[j]){loose[j]=0;q[n++]=j}}
  while(n){const j=q[--n];for(const s of [1,-1,X,-X]){const k=j+s;if(k>=0&&k<ny&&loose[k]&&(body[k]||body[k+ny])){loose[k]=0;q[n++]=k}}}for(let i=0;i<ny;i++)loose[i+ny]=loose[i]
  const M={twins:oct.twins,plugs,caps,metal,loose,bare,grid,X,Y,Z,S,ny,step,was,body,out,g,at,slot,room,kin,au,aw,av,ah,house,homes,knobs,bells,masts,set:new Uint8Array(V),rods,way:new Float32Array(V*3),along:new Float32Array(V),turn:new Uint8Array(F),wrap:new Float32Array(F),up:new Float32Array(V),towers:[],
    sheets:new Map(),of:new Uint8Array(V),cls:new Uint8Array(V),foot:new Uint8Array(V),bend:new Uint8Array(V),rest:new Float32Array(V*3),skirt:new Float32Array(F)} // these stay empty where no tower turns
  turning(M);eaves(M);crowns(M);eightSides(M,oct);for(const c of cuts)slope(M,c);return M
}
// Masts and lattices: cells one thick in two directions, and the rings that tie them together. They are drawn as rods.
// own: the cells of eight-sided towers. The steel posts on their slanted sides are wall.
function thin(was,body,X,Z,Y,own){const ny=X*Z,rod=new Set(),mast=id=>id===5||id===2;for(let i=2*ny;i<was.length-ny;i++){if(!mast(body[i])||own[i]||kinOf[was[i-ny]]===1&&kinOf[was[i+ny]]===1)continue;const x=!was[i-1]&&!was[i+1],z=!was[i-X]&&!was[i+X];if(x&&z)rod.add(i)}
  // so is every post three high or more with nothing beside it, whatever it is painted: a crane's, a column's, the point of a roof
  const free=i=>!was[i-1-X]&&!was[i+1-X]&&!was[i-1+X]&&!was[i+1+X] // the wall of a round tower has cells that touch only at their corners: those are no posts
  for(let j=0;j<ny;j++)for(let i=j+ny,l=[];i<was.length;i+=ny){const k=kinOf[body[i]],on=body[i]&&!own[i]&&(k===3||k===5&&(i<2*ny||l.length)||k===8||mast(body[i]))&&!was[i-1]&&!was[i+1]&&!was[i-X]&&!was[i+X];if(on)l.push(i);else{if(l.filter(free).length>2)for(const e of l)rod.add(e);l=[]}}
  // a mast stands on something and has nothing over it but more mast
  const l=[...rod];for(const i of l)for(const s of [ny,-ny]){const c=i+s;if(!mast(body[c])||rod.has(c))continue;const ring=[],q=[c],in_=new Set(q);let ok=true;while(q.length&&ok){const j=q.pop();ring.push(j);if(ring.length>9)ok=false;for(const e of [1,-1,X,-X]){const k=j+e;if(body[k]&&!in_.has(k)){if(!mast(body[k])){ok=false;break}in_.add(k);q.push(k)}}}if(ok)for(const j of ring)if(!was[j+ny]||rod.has(j+ny)||was[j+ny]===29||was[j+ny]===19)rod.add(j);else ok=false}
  return [...rod].sort((a,b)=>a-b)}
// How far from the nearest real wall is a point, and where is that wall? kindOf says which air counts.
export function nearest(M,x,y,z,solid,air,to){
  const {X,Y,Z}=M,a=floor(x),b=floor(y),c=floor(z);let best=1e9
  for(let j=max(0,b-1);j<=min(Y-1,b+1);j++)for(let k=max(0,c-1);k<=min(Z-1,c+1);k++)for(let i=max(0,a-1);i<=min(X-1,a+1);i++){const n=i+X*(k+Z*j);if(!solid(n))continue
    for(let d=0;d<6;d++){const D=DIRS[d],e=i+D[0],f=j+D[1],h=k+D[2];if(f<0)continue;if(e>=0&&h>=0&&e<X&&h<Z&&f<Y&&!air(e+X*(h+Z*f)))continue
      let lx=i,hx=i+1,ly=j,hy=j+1,lz=k,hz=k+1;if(d===0)lx=hx;else if(d===1)hx=lx;else if(d===2)ly=hy;else if(d===3)hy=ly;else if(d===4)lz=hz;else hz=lz
      const X_=x<lx?lx:x>hx?hx:x,Y_=y<ly?ly:y>hy?hy:y,Z_=z<lz?lz:z>hz?hz:z,g=Math.pow((x-X_),2)+Math.pow((y-Y_),2)+Math.pow((z-Z_),2);if(g<best){best=g;to[0]=X_;to[1]=Y_;to[2]=Z_}}}
  return sqrt(best)}

// ---- towers that turn. Every floor of a tower is a square with soft corners. Its middle, its size and its angle are read from its cells.
const FITS=.03 // the miss allowed for each floor. Of 36 towers that turn the worst misses by .006; of 17 that do not, the best by .14
function turning(M){
  const {X,Y,Z,ny,body,out,g}=M,{F,V,face,fcell,fdir,p,home,N}=g,mark=new Uint8Array(ny),live=[],stacks=[]
  for(let y=2;y<Y;y++){mark.fill(0);for(let k=0;k<ny;k++){if(mark[k]||!body[k+ny*y]&&out[k+ny*y])continue;const L=[k];mark[k]=1
    for(let h=0;h<L.length;h++){const a=L[h],x=a%X;for(const [ok,b] of [[x>0,a-1],[x<X-1,a+1],[a>=X,a-X],[a<ny-X,a+X]])if(ok&&!mark[b]&&(body[b+ny*y]||!out[b+ny*y])){mark[b]=1;L.push(b)}}
    if(L.length<12||L.length>140)continue;let cx=0,cz=0;for(const a of L){cx+=a%X+.5;cz+=floor(a/X)+.5}cx/=L.length;cz/=L.length;let re=0,im=0;for(const a of L){const u=a%X+.5-cx,v=floor(a/X)+.5-cz,r=u*u-v*v,s=2*u*v;re+=r*r-s*s;im+=2*r*s}
    const c={y,cells:L,cx,cz,tilt:abs(im)/(Math.pow(L.length,3)/64)},s=live.find(s=>{const e=s[s.length-1];return e.y===y-1&&hypot(e.cx-cx,e.cz-cz)<.3});if(s)s.push(c);else{const s=[c];live.push(s);stacks.push(s)}}}
  const own=new Uint8Array(body.length)
  for(const s of stacks){
    // a tower of glass whose floors are not all plain squares has been turned
    let glass=0,all=0,odd=0;for(const c of s){let w=1;for(const a of c.cells){const id=body[a+ny*c.y];if(id){all++;if(kinOf[id]===1)glass++}}const n=c.cells.length;w=round(sqrt(n));if(w*w!==n||c.tilt>.05)odd++}
    if(s.length<8||odd<2||glass<all*.8)continue
    // It stands square on the ground and turns evenly as it rises; at each quarter of its height it may step in. Which turn, and which
    // four widths, put every cell that is there inside the square and every cell that is not outside it?
    const cx=s[0].cx,cz=s[0].cz,y0=s[0].y,h=y0+s.length,R=1.3,part=s.map(c=>floor(max(2,c.y-1)/h*4)),wide=[0,0,0,0],num=[0,0,0,0]
    s.forEach((c,i)=>{wide[part[i]]+=sqrt((c.cells.length+.858*R*R)/4);num[part[i]]++});for(let k=0;k<4;k++)wide[k]=num[k]?wide[k]/num[k]:wide[k-1]
    const ring=s.map((c,i)=>{const has=new Set(c.cells),l=[],H=wide[part[i]];for(let z=-8;z<=8;z++)for(let x=-8;x<=8;x++){const a=floor(cx)+x,b=floor(cz)+z;if(hypot(x,z)<H-1.2||max(abs(x),abs(z))>H*1.4+1)continue;l.push(x,z,has.has(a+X*b)?1:0)}return l})
    const cost=(B,W)=>{let e=0;for(let i=0;i<s.length;i++){const a=B*(i+y0),c=cos(a),n=sin(a),h=W[part[i]],l=ring[i];for(let k=0;k<l.length;k+=3){const u=abs(l[k]*c+l[k+1]*n),v=abs(l[k+1]*c-l[k]*n),o=max(u,v)-h;if(l[k+2]?o>0:o<0)e+=o*o}}return e+Math.pow((B*h),2)*.5}
    let B=0,best=1e9,W=wide.slice();for(let j=-40;j<=40;j++){const b=j*.02/h,e=cost(b,W);if(e<best){best=e;B=b}}
    for(let v=.01/h,w=.12;w>.01;v/=1.6,w/=1.6)for(let r=0;r<2;r++){for(const j of [-1,1]){const e=cost(B+j*v,W);if(e<best){best=e;B+=j*v}}for(let k=0;k<4;k++)for(const j of [-1,1]){const U=W.slice();U[k]+=j*w;const e=cost(B,U);if(e<best){best=e;W=U}}}
    // A tower that turns is explained by this square almost to the cell. A cross, an eight-sided shaft or a slanted crown is not: those stand still.
    if(best/s.length>FITS)continue
    for(let k=1;k<4;k++)if(W[k]>W[k-1]-.12)W[k]=W[k-1]
    const T={id:M.towers.length+1,cx,cz,y0,n:s.length,B,size:part.map(k=>W[k]),R,round:0};let P=0;for(const h of T.size)P+=8*(h-R)+2*PI*R;T.round=max(8,round(P/s.length*M.S/1.5))*1.5
    M.towers.push(T);for(const c of s)for(const a of c.cells)own[a+ny*c.y]=T.id
  }
  if(!M.towers.length)return
  // Put the points of those walls on the turning square, then hold each inside the half metre.
  const {cls,of,foot}=M,O=[0,0,0,0,0,0,0,0]
  for(let f=0;f<F;f++){const t=own[fcell[f]],d=fdir[f];if(!t||d===2||d===3)continue;M.turn[f]=t;for(let k=0;k<4;k++){const v=face[f*4+k];cls[v]=1+M.room[f];of[v]=t;if(home[v*3+1]>floor(fcell[f]/ny))foot[v]=1}}
  const lay=M.lay=(T,y,x,z,inn,o,keep=null,upper=0,yy=y)=>{ // the place on the square nearest to x,z at this height
    const h0=T.size[max(0,min(T.n-1,floor(yy-T.y0-.01)+upper))],a=T.B*(y-.5),c=cos(a),n=sin(a),H=inn?h0-1.02:h0,R=inn?.7:T.R,L=H-R,arc=R*PI/4,side=L+arc
    let k,t;if(keep){k=keep[0];t=keep[1]*side}else{const dx=x-T.cx,dz=z-T.cz,u=dx*c+dz*n,v=dz*c-dx*n;k=abs(u)>=abs(v)?u>0?0:2:v>0?1:3;const r=k===0?[u,v]:k===1?[v,-u]:k===2?[-u,-v]:[-v,u];t=abs(r[1])<=L||r[0]<=L?max(-L,min(L,r[1])):(L+R*Math.atan((abs(r[1])-L)/(r[0]-L)))*(r[1]<0?-1:1);t=max(-side,min(side,t))}
    let a_=H,b_=t,na=1,nb=0;if(abs(t)>L){const f=(abs(t)-L)/R,s=t<0?-1:1;na=cos(f);nb=sin(f)*s;a_=L+R*na;b_=(L+R*sin(f))*s}
    const ro=(u,v)=>k===0?[u,v]:k===1?[-v,u]:k===2?[-u,-v]:[v,-u],[u,v]=ro(a_,b_),[nu,nv]=ro(na,nb)
    o[0]=T.cx+u*c-v*n;o[1]=T.cz+u*n+v*c;o[2]=nu*c-nv*n;o[3]=nu*n+nv*c;o[4]=k;o[5]=t/side;o[6]=(k+.5+t/side*.5)/4;o[7]=abs(t)>L-.01?1:0;return o}
  const solid=n=>body[n],airs=[n=>!body[n]&&out[n],n=>!body[n]&&!out[n]],to=[0,0,0],U=[],D=[],base=new Float32Array(V*3)
  const hold=(v,T)=>{const o=v*3,d=nearest(M,p[o],p[o+1],p[o+2],solid,airs[cls[v]-1],to);if(d>T){const k=T/d;for(let j=0;j<3;j++)p[o+j]=to[j]+(p[o+j]-to[j])*k}}
  const list=[];for(let v=0;v<V;v++){const t=of[v];if(!t)continue;const T=M.towers[t-1],o=v*3,y=home[o+1],j=y-T.y0,step=j>0&&j<T.n?T.size[j-1]-T.size[j]:0,up=!foot[v]&&step>.75?1:0;foot[v]=up;list.push(v);lay(T,y,home[o],home[o+2],cls[v]===2,O,null,up);const keep=[O[4],O[5]];lay(T,y+.3,0,0,cls[v]===2,U,keep,up,y);lay(T,y-.3,0,0,cls[v]===2,D,keep,up,y)
    p[o]=base[o]=O[0];p[o+1]=base[o+1]=y;p[o+2]=base[o+2]=O[1];M.along[v]=O[6]*T.round;M.set[v]=1
    const tx=U[0]-D[0],tz=U[1]-D[1],m=(tx*O[2]+tz*O[3])/.6,l=1/sqrt(1+m*m),s=cls[v]===2?-1:1;M.way[o]=O[2]*l*s;M.way[o+1]=-m*l*s;M.way[o+2]=O[3]*l*s;hold(v,TUBE/M.S)}
  // What the half metre took away is shared with the neighbours, so it shows as one slow swell and not as dents.
  const off=new Float32Array(V*3),sum=new Float32Array(V*3),cnt=new Uint8Array(V),mine=[];for(let f=0;f<F;f++)if(M.turn[f])mine.push(f)
  for(let r=0;r<8;r++){for(const v of list){const o=v*3;for(let j=0;j<3;j++){off[o+j]=p[o+j]-base[o+j];sum[o+j]=off[o+j];}cnt[v]=1}
    for(const f of mine)for(let k=0;k<4;k++){const v=face[f*4+k],w=face[f*4+(k+1&3)];for(let j=0;j<3;j++){sum[v*3+j]+=off[w*3+j];sum[w*3+j]+=off[v*3+j]}cnt[v]++;cnt[w]++}
    for(const v of list){const o=v*3,w=1/cnt[v];for(let j=0;j<3;j++)p[o+j]=base[o+j]+sum[o+j]*w;p[o+1]=home[o+1];hold(v,TUBE/M.S);p[o+1]=home[o+1]}}
  // The address is read where the wall really is, so what is painted on it stays straight.
  for(const v of list){const T=M.towers[of[v]-1],o=v*3;lay(T,home[o+1],p[o],p[o+2],cls[v]===2,O,null,foot[v]);M.along[v]=O[6]*T.round;M.rest[o]=p[o]-O[0];M.rest[o+2]=p[o+2]-O[1];M.bend[v]=O[7]}
  for(const f of mine){let a=0,b=0,c=0,lo=1e9,hi=-1e9;for(let k=0;k<4;k++){const v=face[f*4+k],o=v*3;a+=M.way[o];b+=M.way[o+1];c+=M.way[o+2];lo=min(lo,M.along[v]);hi=max(hi,M.along[v])}const l=1/hypot(a,b,c);N[f*3]=a*l;N[f*3+1]=b*l;N[f*3+2]=c*l;g.flat[f]=0;const T=M.towers[M.turn[f]-1],j=floor(fcell[f]/ny)-T.y0,d=j>0&&j<T.n?T.size[j-1]-T.size[j]:0;if(d>.05&&d<=.75)M.skirt[f]=d;if(hi-lo>T.round/2)M.wrap[f]=T.round}
  // The treads left between two floors have closed up to nothing. A roof or a real ledge has not. Points of a roof never stick out past its edge.
  for(let f=0;f<F;f++){const d=fdir[f],t=own[fcell[f]];if(!t||d!==2&&d!==3)continue;let n=0;for(let k=0;k<4;k++)if(cls[face[f*4+k]])n++;if(n===4)M.turn[f]=255
    else for(let k=0;k<4;k++){const v=face[f*4+k];if(cls[v])continue;const T=M.towers[t-1],o=v*3;lay(T,home[o+1],home[o],home[o+2],M.room[f],O);const s=(home[o]-O[0])*O[2]+(home[o+2]-O[1])*O[3];if(s>-.35){p[o]=O[0]-O[2]*.35;p[o+2]=O[1]-O[3]*.35}}}
}
// ---- a roof plate one cell thick thins towards its edge and lifts at its corners
function eaves(M){
  const {X,Z,ny,body,out,g,S}=M,{F,V,face,fcell,fdir,p,home,N}=g,red=(x,y,z)=>body[x+X*(z+Z*y)]===10
  const true_=(x,y,z)=>{const u=red(x,y,z)||red(x,y,z-1)?1:-1,w=red(x,y,z)||red(x-1,y,z)?1:-1,a=k=>u>0?x+k:x-1-k,b=k=>w>0?z+k:z-1-k,na=u>0?x-1:x,nb=w>0?z-1:z;for(let k=0;k<4;k++)if(!red(a(k),y,b(0))||red(a(k),y,nb)||!red(a(0),y,b(k))||red(na,y,b(k)))return false;return true}
  const seen=new Uint8Array(V),to=[0,0,0],solid=n=>body[n],air=n=>!body[n],most=TUBE/S*.996
  for(let f=0;f<F;f++){const i=fcell[f],d=fdir[f];if(body[i]!==10||d!==2&&d!==3||M.room[f])continue;const y=floor(i/ny);if(body[i+ny]===10||body[i-ny]===10)continue
    for(let k=0;k<4;k++){const v=face[f*4+k];if(seen[v])continue;seen[v]=1;const o=v*3,x=home[o],z=home[o+2];let e=9,c=9
      for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){const m=(red(x+a-1,y,z+b-1)?1:0)+(red(x+a,y,z+b-1)?1:0)+(red(x+a-1,y,z+b)?1:0)+(red(x+a,y,z+b)?1:0);if(m===4)continue;if(m)e=min(e,max(abs(a),abs(b)));if(m===1&&true_(x+a,y,z+b))c=min(c,hypot(a,b))}
      const t=max(0,1-e/2),lift=Math.pow(max(0,1-c/3.2),2);p[o+1]=home[o+1]+(d===2?-.44*t*(1-lift)+.16*lift:.40*t+.06*lift)/S
      const l=nearest(M,p[o],p[o+1],p[o+2],solid,air,to);if(l>most)for(let j=0;j<3;j++)p[o+j]=to[j]+(p[o+j]-to[j])*most/l}
    g.flat[f]=2}
  for(let f=0;f<F;f++){if(g.flat[f]===2){facing(p,face,N,f);g.flat[f]=0}}
}
// ---- an eight-sided tower. In the cells a slanted side is a stair, one across for every one along. What was drawn there was a straight wall.
// A floor of it is every cell no more than a from the middle each way, and no more than one and a half a both ways together. It only ever steps in as it rises.
const EDGE=a=>({P:a===1?1.25:a+.5,L:floor(a*1.5)+.5}) // the flat sides stand P from the middle, on the slanted ones the two ways together make L
function eights(was,X,Y,Z){
  const ny=X*Z,own=new Uint8Array(was.length),list=[],inn=(a,u,v)=>abs(u)<=a&&abs(v)<=a&&abs(u)+abs(v)<=floor(a*1.5),plan_=[]
  for(let a=1;a<6;a++){const full=[],bare=[];for(let v=-a-1;v<=a+1;v++)for(let u=-a-1;u<=a+1;u++)if(!inn(a,u,v))bare.push(u+X*v);else if(!inn(a,abs(u)+1,v)||!inn(a,u,abs(v)+1))full.push(u+X*v);plan_[a]={full,bare}}
  const fits=(i,a)=>plan_[a].full.every(s=>was[i+s])&&plan_[a].bare.every(s=>!was[i+s])
  for(let z=6;z<Z-6;z++)for(let x=6;x<X-6;x++){const c=x+X*z,base=[5,4,3].find(a=>fits(c+ny,a));if(!base)continue;const wide=[0];let glass=0,all=0,top=0
    for(let y=1,a=base;y<Y-1;y++){while(a&&!fits(c+ny*y,a))a--;if(!a)break;wide[y]=a;for(const s of plan_[a].full){const k=kinOf[was[c+ny*y+s]];if(y>3){all++;if(k===1||k===4)glass++}}if(a>1||plan_[a].full.some(s=>was[c+ny*y+s]!==5))top=y} // the foot of its mast is no floor
    if(top<11||glass<all*.8)continue;wide.length=top+1;const t={id:list.length+1,x:x+.5,z:z+.5,wide};list.push(t);for(let y=1;y<=top;y++)for(let v=-5;v<6;v++)for(let u=-5;u<6;u++)if(inn(wide[y],u,v))own[c+ny*y+u+X*v]=t.id}
  return {list,own,twins:new Map(),tops:[],walls:[]}}
// Where such a tower steps in by one cell the wall above and the wall below touch at the corners of the stair, and one point would have to be on both.
// There the wall above gets a point of its own, and the ledge has both: twins tells for each of its squares the second point at each corner, or -1.
function part(oct,step,ny,g){
  if(!oct.list.length)return g;const {own,list,twins,tops,walls}=oct,{F,V,face,fcell,fdir,home,p}=g,low=new Uint8Array(V),high=new Uint8Array(V)
  for(let f=0;f<F;f++){const i=fcell[f],t=own[i],d=fdir[f];if(!t||d===3||own[i+step[d]]===t)continue;if(d===2){tops.push(f);continue}walls.push(f);const y=floor(i/ny),w=list[t-1].wide;for(let k=0;k<4;k++){const v=face[f*4+k],up=home[v*3+1]>y;if(w[y+(up?1:-1)]!==w[y])(up?low:high)[v]=1}}
  const from=[],twin=new Map();for(let v=0;v<V;v++)if(low[v]&&high[v]){twin.set(v,V+from.length);from.push(v)}
  const V2=V+from.length,p2=new Float32Array(V2*3),h2=new Float32Array(V2*3);p2.set(p);h2.set(home.subarray(0,V*3));from.forEach((v,k)=>{for(let j=0;j<3;j++){p2[(V+k)*3+j]=p[v*3+j];h2[(V+k)*3+j]=home[v*3+j]}})
  for(const f of walls)for(let k=0;k<4;k++){const v=face[f*4+k];if(twin.has(v)&&home[v*3+1]===floor(fcell[f]/ny))face[f*4+k]=twin.get(v)}
  const more=[];for(const f of tops){const l=[-1,-1,-1,-1];let any=false;for(let k=0;k<4;k++){const w=twin.get(face[f*4+k]);if(w!==undefined){l[k]=w;any=true;more.push(w,f)}}if(any)twins.set(f,l)}
  const first=new Int32Array(V2+1),fan=new Int32Array(F*4+more.length/2);for(let i=0;i<F*4;i++)first[face[i]+1]++;for(let i=0;i<more.length;i+=2)first[more[i]+1]++;for(let v=0;v<V2;v++)first[v+1]+=first[v];const at=first.slice(0,V2)
  for(let f=0;f<F;f++)for(let k=0;k<4;k++)fan[at[face[f*4+k]]++]=f;for(let i=0;i<more.length;i+=2)fan[at[more[i]]++]=more[i+1]
  return {...g,V:V2,p:p2,home:h2,first,fan}}
function eightSides(M,oct){
  const {ny,g,S,kin,av,ah,X}=M,{face,fcell,fdir,p,home,N}=g,sides=new Map(),R=Math.SQRT1_2
  for(const f of [...oct.tops,...oct.walls])for(let k=0;k<4;k++)for(const v of [face[f*4+k],M.twins.get(f)?.[k]??-1])if(v>=0)for(let j=0;j<3;j++)p[v*3+j]=home[v*3+j]
  for(const f of oct.walls){const i=fcell[f],t=oct.list[oct.own[i]-1],y=floor(i/ny),a=t.wide[y],{P,L}=EDGE(a),e=floor(a*1.5)-a+.5,D=DIRS[fdir[f]];let mu=0,mv=0
    for(let k=0;k<4;k++){const o=face[f*4+k]*3,u=home[o]-t.x,v=home[o+2]-t.z,b=abs(u),c=abs(v),m=(b+c-L)/2,q=b===a+.5?[P,min(c,L-P)]:c===a+.5?[min(b,L-P),P]:[b-m,c-m];mu+=u;mv+=v;p[o]=t.x+q[0]*(u<0?-1:1);p[o+2]=t.z+q[1]*(v<0?-1:1)}
    const flat=abs(D[0]*mu+D[2]*mv)/4>a+.4,n=flat?[D[0],D[2]]:[mu<0?-R:R,mv<0?-R:R];N[f*3]=n[0];N[f*3+1]=0;N[f*3+2]=n[1];g.flat[f]=1
    const s=(oct.own[i]*4096+y)*8+(flat?fdir[f]>3?fdir[f]-2:fdir[f]:4+(mu<0?1:0)+(mv<0?2:0));if(!sides.has(s))sides.set(s,{t,y,ex:-n[1],ez:n[0],l:[]});const E=sides.get(s);let lo=1e9,hi=-1e9;for(let k=0;k<4;k++){const o=face[f*4+k]*3,w=(p[o]-t.x)*E.ex+(p[o+2]-t.z)*E.ez;lo=min(lo,w);hi=max(hi,w)}E.l.push({f,lo,hi})}
  // Every side of every floor is one wall with one address, as long as it is made of one thing.
  for(const {t,y,ex,ez,l} of sides.values()){l.sort((a,b)=>a.lo-b.lo);for(let a=0;a<l.length;){const f=l[a].f;let b=a+1;while(b<l.length&&kin[l[b].f]===kin[f]&&av[l[b].f]===av[f]&&ah[l[b].f]===ah[f])b++
      const mark={W:(l[b-1].hi-l[a].lo)*S,H:ah[f]*S,u:[ex,0,ez,-ex*t.x-ez*t.z-l[a].lo],v:[[0,1,0,av[f]-y]]};for(;a<b;a++)M.sheets.set(l[a].f,mark)}}
  // A ledge is told where it is from the middle of the tower, and how far off its outer edge runs: the paint finds the nearest side from that. 50 cells keep it above nothing.
  const marks=new Map();for(const f of oct.tops){const i=fcell[f],t=oct.list[oct.own[i]-1],a=t.wide[floor(i/ny)],k=t.id*8+a,{P,L}=EDGE(a);if(!marks.has(k))marks.set(k,{strip:true,W:P*S,H:L*S,u:[1,0,0,50-t.x],v:[[0,0,1,50-t.z]]});M.sheets.set(f,marks.get(k));N[f*3]=N[f*3+2]=0;N[f*3+1]=1;g.flat[f]=1}
}
// ---- the top of a stone wall is a ledge somebody laid: it stays level and straight under the dome that stands on it
function crowns(M){
  const {F,V,face,fdir,p,home,N,first,fan}=M.g,near=new Set();for(let f=0;f<F;f++){if(M.kin[f]!==8||M.room[f])continue;for(let k=0;k<4;k++){const v=face[f*4+k];let wall=false;for(let e=first[v];e<first[v+1];e++){const h=fan[e];if(M.kin[h]===3&&!M.room[h]&&fdir[h]!==2&&fdir[h]!==3)wall=true}if(!wall)continue;for(let j=0;j<3;j++)p[v*3+j]=home[v*3+j];for(let e=first[v];e<first[v+1];e++)near.add(fan[e])}}
  for(const f of near)facing(p,face,N,f)
}
// ---- a glass crown cut on the slant. In the cells it is a stair in two directions at once, one down for every one across; what was drawn there was one
// sheet of glass from the high corner to the low one. A tip is a cell with three open sides, and all the tips of one cut lie on one level x+y+z.
// Everything is told in the cut's own x and z, which grow towards its low corner: sx and sz say which way that is.
function slants(body,X,Y,Z){
  const ny=X*Z,out=[],glass=i=>kinOf[body[i]]===1
  for(const [sx,sz] of [[1,1],[-1,1],[1,-1],[-1,-1]]){const a=sx,b=sz*X,tip=i=>body[i]&&!body[i+a]&&!body[i+b]&&!body[i+ny],seen=new Set()
    for(let i=2*ny;i<body.length-ny;i++){if(!glass(i)||!tip(i)||seen.has(i))continue;const tips=[i];seen.add(i);for(let k=0;k<tips.length;k++)for(const s of [a-ny,ny-a,b-ny,ny-b,a-b,b-a]){const j=tips[k]+s;if(!seen.has(j)&&tip(j)){seen.add(j);tips.push(j)}}
      if(tips.length<9||tips.filter(glass).length<tips.length-1)continue
      const at=tips.map(j=>[j%X*sx-(sx<0?1:0),floor(j/ny),(floor(j/X)%Z)*sz-(sz<0?1:0)]);let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,top=0;for(const [x,y,z] of at){x0=min(x0,x);x1=max(x1,x+1);z0=min(z0,z);z1=max(z1,z+1);top=max(top,y+1)}
      const n=x1-x0,K=at[0][0]+at[0][1]+at[0][2],cell=(x,y,z)=>(sx>0?x:-x-1)+X*((sz>0?z:-z-1)+Z*y);if(n<3||z1-z0!==n)continue
      let ok=true;for(let z=z0;z<z1&&ok;z++)for(let x=x0;x<x1&&ok;x++){const j=cell(x,min(top-1,K-x-z),z);ok=body[j]&&!body[j+ny]};if(!ok)continue
      out.push({sx,sz,x0,x1,z0,z1,n,K,top,tips,at,cell,flat:K-x0-z0>top-1,ledge:!tip(cell(x1-1,K-x1-z1+2,z1-1))})}}
  return out}
function slope(M,c){
  const {ny,g,S}=M,{V,face,fcell,fdir,p,home,N,first,fan}=g,{sx,sz,x0,x1,z0,z1,n,K,top,flat,ledge,cell}=c,DX=sx>0?0:1,DZ=sz>0?4:5,sheet=[],mine=new Set(),near=new Set(),walls=[]
  c.at.forEach(([x,y,z],k)=>{const i=c.tips[k];if(!(flat&&y===top-1))sheet.push(M.slot(i,2));if(x<x1-1)sheet.push(M.slot(i,DX));if(z<z1-1)sheet.push(M.slot(i,DZ))});for(const f of sheet)mine.add(f)
  // The four walls it is cut from are flat up to the cut, and their windows run straight on from the wall below. d: which side it is; the cut's edge on it is y = K+T-(across), T = lo+k*(how far along).
  const back=flat?0:.25/n,edge=[{d:DX,x:x1,lo:1.5,k:ledge?.5/(n-1):.75/n},{d:DZ,z:z1,lo:1.5,k:ledge?.5/(n-1):.75/n},{d:DX^1,x:x0,lo:flat?1.5:1.25,k:back},{d:DZ^1,z:z0,lo:flat?1.5:1.25,k:back}]
  const still=v=>{for(let j=0;j<3;j++)p[v*3+j]=home[v*3+j];for(let e=first[v];e<first[v+1];e++)near.add(fan[e])}
  for(const e of edge){const on=e.x!==undefined,s0=on?z0:x0;for(let q=0;q<n;q++){const a=on?(e.x===x0?x0:x1-1):x0+q,b=on?z0+q:e.z===z0?z0:z1-1;for(let y=min(top-1,K-a-b);y>1;y--){const f=M.slot(cell(a,y,b),e.d);if(f<0||M.room[f])break;walls.push([f,e,q,y]);for(let k=0;k<4;k++)still(face[f*4+k])}}}
  // 1. Each point goes to the level the cut has there, along the ways that are free to it. In the open it is the middle of the stair, and no
  // further from it than keeps the point within half a metre of its cell: a ripple of 29 cm that is never seen, because all of it faces one way.
  const OUT=2.252,IN=1.748,seen=new Set()
  for(const f of sheet)for(let k=0;k<4;k++){const v=face[f*4+k],o=v*3;if(seen.has(v))continue;seen.add(v);still(v);const x=home[o]*sx,y=home[o+1],z=home[o+2]*sz,L=x+y+z-K,bx=x===x0,bz=z===z0,fx=x===x1,fz=z===z1,wx=bx||fx,wz=bz||fz,rim=flat&&y===top,sill=ledge&&y===K-x1-z1+3
    let t=0,free=(wx?0:1)+(wz?0:1)+(rim||sill?0:1);if(!free)continue
    if(rim)t=(1.5-L)/free;else if(sill)t=(2-L)/free
    else if(!wx&&!wz)t=((L>2?OUT:L<2?IN:2)-L)/3
    else{const w=fx?0:fz?1:bx?2:3,e=edge[w],q=w%2?x-x0:z-z0;t=wx&&wz?e.lo+e.k*q-L:(e.lo+e.k*q-L)/(2-e.k)}
    p[o]=home[o]+(wx?0:t*sx);p[o+1]=y+(rim||sill?0:t);p[o+2]=home[o+2]+(wz?0:t*sz)}
  // 2. which way everything here faces
  for(const f of near){if(mine.has(f)){N[f*3]=sx/sqrt(3);N[f*3+1]=1/sqrt(3);N[f*3+2]=sz/sqrt(3);continue}facing(p,face,N,f)}
  for(const [f] of walls){const D=DIRS[fdir[f]];for(let j=0;j<3;j++)N[f*3+j]=D[j]}
  // 3. One address over the whole sheet: metres across it in x and in z. How high the sheet would stand over its high corner tells the paint how far a point is from it.
  const high=K+2-x0-z0,mark={slope:true,W:n*S,H:high*S,u:[sx,0,0,-x0],v:[[0,0,sz,-z0]],rim:flat?high-top:0,sill:ledge?high-(K-x1-z1+3):0};for(const f of sheet){M.kin[f]=KIN.slope;M.sheets.set(f,mark);g.flat[f]=0}
  // A wall under the cut has its cap along the cut (and along the flat top, where there is one): its height is told down from that edge. FAR keeps it clear of the wall's foot. Steel gets windows where a wall of it is tall, and told this way a belt would pass for one: it is marked bare.
  const FAR=100
  for(const [f,e,q,y] of walls){const on=e.x!==undefined,s=on?sz:sx,h=on?2:0,from=on?z0:x0,at=on?e.x:e.z,front=at===(on?x1:z1),up=ALONG[e.d][h]===s;if(y>K-(on?e.x===x0?x0:x1-1:e.z===z0?z0:z1-1)-(on?z1:x1)+1){M.au[f]=up?q:n-1-q;M.aw[f]=n} // where the cut takes part of a row away. A whole row below it keeps its own: a post of steel there is no wide wall
    const end=from+n-(ledge&&front?1:0);if(y+1<K+e.lo+e.k*(end-from)-at-end-.5)continue // too far down to meet the cap
    if(M.kin[f]===4)M.bare[f]=1
    const u=[0,0,0,up?-from:from+n],cap=[0,1,0,at-K-e.lo+e.k*from];u[h]=up?s:-s;cap[h]=s*(1-e.k);M.sheets.set(f,{W:n*S,H:FAR,from:FAR,u,v:flat&&!front?[cap,[0,1,0,-top]]:[cap]})}
}
// The way a square faces, from where its corners are. One that has closed up to nothing keeps what it had.
function facing(p,face,N,f){const a=face[f*4]*3,b=face[f*4+1]*3,c=face[f*4+2]*3,d=face[f*4+3]*3,ux=p[c]-p[a],uy=p[c+1]-p[a+1],uz=p[c+2]-p[a+2],vx=p[d]-p[b],vy=p[d+1]-p[b+1],vz=p[d+2]-p[b+2],x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,l=hypot(x,y,z);if(l>1e-6){N[f*3]=x/l;N[f*3+1]=y/l;N[f*3+2]=z/l}}

// The city's skin, kept up to date with the city. Pure numbers: it runs in the thread (thread.mjs) and in the tests, and never sees a screen.
//
// Rule: the skin's plan reads the whole city once and says what was built. A break takes squares off the finished wall and adds a torn layer
//       (../skin/tear.mjs). What this adds: the fight mends its city, so a wall whose blocks are back is the finished wall again, to the last byte.
// Mass: a tower that comes down in one piece. It keeps its own windows, floors and torn edge while it falls.
import {homes} from '../../fight/smooth-city/law.mjs'
import {linings} from '../../fight/smooth-city/rooms.mjs'
import {plan} from '../skin/plan.mjs'
import {openTears,tear,pieces} from '../skin/tear.mjs'
import {makeDress,STRIDE} from '../skin/dress.mjs'
import {quay} from './quay.mjs'
import {makeMason} from './mason.mjs'
import {findCranes} from './crane.mjs'
export {STRIDE}
export const SIDE=16 // cells across one patch
const {floor}=Math,STONE=6,ROUND=[];for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(let x=-1;x<=1;x++)ROUND.push([x,y,z])
const small=(index,points)=>points<65536?Uint16Array.from(index):index.slice() // small numbers where they fit: a phone reads them faster

// A hand on a wall is where the eye sees it, to half a metre. Whatever the skin made of a corner, one that went further is brought back along its way until it holds.
const HOLD=.49
function near(M){
  const {p,home,V}=M.g,cells=M.body.map((v,i)=>M.was[i]?v:0),W={X:M.X,Y:M.Y,Z:M.Z,cells},far=HOLD/2;let n=0
  for(let v=0;v<V;v++){const k=v*3,a=p[k]-home[k],b=p[k+1]-home[k+1],c=p[k+2]-home[k+2];if(a*a+b*b+c*c<=far*far)continue
    let lo=0,hi=1;if(wallNear(W,p[k]*2,p[k+1]*2,p[k+2]*2)<=HOLD+.01)continue
    for(let t=0;t<7;t++){const m=(lo+hi)/2;if(wallNear(W,(home[k]+a*m)*2,(home[k+1]+b*m)*2,(home[k+2]+c*m)*2)<=HOLD)lo=m;else hi=m}
    p[k]=home[k]+a*lo;p[k+1]=home[k+1]+b*lo;p[k+2]=home[k+2]+c*lo;n++}
  M.held=n;return M
}

export function makeCloth({X,Y,Z,cells,look}){
  const grid={X,Y,Z,cell:2,cells:cells.slice()},list=findCranes(grid),iron=list.flatMap(c=>[...c.post,...c.arm.map(e=>e.i)]);for(const i of iron)grid.cells[i]=0 // the cranes are drawn by the smith, so the skin is cut as if they were not there
  const M=near(quay(plan(grid))),{F,face,fcell}=M.g,ny=X*Z;for(const i of iron)grid.cells[i]=M.was[i]=cells[i];M.cranes=list
  openTears(M);const dress=makeDress(M,look),mason=makeMason(M,look),{cranes}=mason,n=M.air.length,start=new Uint32Array(F),count=new Uint8Array(F),bare=new Uint8Array(F),whole=Array.from({length:n},()=>null),live=Array.from({length:n},()=>null),knobs=Array.from({length:n},()=>[]),rods=Array.from({length:n},()=>[]),worn=new Uint8Array(n),fronts=[];for(let f=0;f<F;f++)if(!M.room[f])fronts.push(f)
  for(const i of M.knobs)knobs[M.chunkOf(i)].push(i);for(const i of M.rods)rods[M.chunkOf(i)].push(i)
  const here=i=>grid.cells[i]!==0,torn=f=>{for(let k=0;k<4;k++)if(M.torn.has(face[f*4+k]))return true;return false}
  let broken=0
  // The roof under a mast is drawn shut over a hole in the blocks (../skin/plan.mjs `plugs`): by the mast while it stands, and by a stone while one lies in it.
  const feet=new Map(M.plugs),lost=M.lost??=new Set(),change=list=>tear(M,list.map(i=>{const by=feet.get(i);if(!by)return i;M.plugs.set(i,here(i)?[]:by)
    const f=by[0];if(!here(f)===lost.has(f))lost.has(f)?lost.delete(f):lost.add(f);return f})) // a roof is looked at only when something about its mast is news, so its foot is made news
  function layer(k){const o=mason.things(dress(pieces(M,k),{knobs:knobs[k].filter(here),rods:rods[k].filter(here)}),cranes.standing(k));worn[k]=o.index.length?1:0;return {k,data:o.data.slice(),index:small(o.index,o.points)}}
  // The workshop for falling pieces: the same plan, with cells of its own. A square is lit as it was on the wall, so nothing on it changes when it breaks off.
  let shop=null;const open=()=>{if(shop)return shop;const own=M.body.slice(),mine=new Uint8Array(own.length),L=Object.assign(Object.create(M),{grid:{...grid,cells:mine},cur:own,seen:new Uint8Array(own.length).fill(1),knots:new Map(),byCorner:new Map(),torn:new Map(),eased:new Map(),under:new Set(),lost:new Set(),air:M.air.map(()=>new Set()),moved:M.moved.map(()=>new Set()),extra:M.extra.map(()=>new Set())}),cut=makeDress(L,look);cut(fronts);own.fill(0);return shop={L,own,mine,cut}}
  return {
    plan:M,grid,open,shown:f=>!bare[f],get broken(){return broken},
    // The whole city: the finished walls, and the lamps and masts that stand on them.
    all(remember=false){
      const of=Array.from({length:n},()=>[]),walls=[],layers=[];for(const f of fronts)of[M.chunkOf(fcell[f])].push(f)
      for(let k=0;k<n;k++){const l=of[k];if(l.length){const part={start:new Uint32Array(l.length),count:new Uint8Array(l.length)},o=mason.wall(dress(l,{part}),l,part),index=small(o.index,o.points);l.forEach((f,j)=>{start[f]=part.start[j];count[f]=part.count[j]});whole[k]=index;live[k]=index.slice();walls.push({k,data:o.data.slice(),index:index.slice(),...(remember?{homes:homes(l,fcell,part)}:{})})}
        if(knobs[k].length||rods[k].length||cranes.standing(k).length)layers.push(layer(k))}
      if(remember)layers.push(...linings(M,dress))
      return {walls,layers}
    },
    // Blocks that went (0), came back, or came to rest where nothing stood (1). Says which part of each finished wall to write again, and which torn layers are new.
    mend(at,to){
      const list=[];for(let j=0;j<at.length;j++){const i=at[j];if(here(i)===!!to[j])continue;grid.cells[i]=to[j]?M.was[i]||STONE:0;list.push(i);if(M.was[i]&&(M.body[i]||M.caps.has(i)))broken+=to[j]?-1:1}
      if(!list.length)return {cuts:[],layers:[]}
      const {hit,hide}=change(list),span=new Map(),turn=(f,off)=>{if(bare[f]===off)return;bare[f]=off;const k=M.chunkOf(fcell[f]),a=start[f],b=a+count[f];if(off)live[k].fill(0,a,b);else live[k].set(whole[k].subarray(a,b),a);const s=span.get(k);if(s){s[0]=Math.min(s[0],a);s[1]=Math.max(s[1],b)}else span.set(k,[a,b])}
      for(const i of list)for(const q of cranes.touched(i))hit.add(M.chunkOf(q))
      for(const i of list)for(const d of M.step){const j=i+d;if(M.isRod.has(j)||M.was[j]&&!M.body[j])hit.add(M.chunkOf(j))} // a mast is capped where it broke, also when the rest of it is in the next patch
      for(const f of hide)turn(f,1)
      // A square that stands, with no torn corner and nothing leaning on it, is a square of the finished wall again.
      for(const k of hit)for(const f of M.moved[k])if(M.cur[fcell[f]]&&!M.under.has(f)&&!torn(f)){M.moved[k].delete(f);turn(f,0)}
      // Once nothing is broken no room can be seen into, so the rooms are put away.
      if(!broken)M.air.forEach((air,k)=>{if(!air.size)return;for(const i of air)M.seen[i]=0;air.clear();hit.add(k)})
      const layers=[];for(const k of hit){const had=worn[k],l=layer(k);if(had||l.index.length)layers.push(l)}
      return {cuts:[...span].map(([k,[a,b]])=>({k,at:a,index:live[k].slice(a,b)})),layers}
    },
    // A piece that came off in one lump. at: where its blocks stood in the city, as numbers into its cells. Its points stay in the city's metres,
    // so what is painted on it does not move when it does.
    piece(at){
      const {L,own,mine,cut}=open(),has=[],rest=[],bits=[],ring=new Set();for(const t of [L.knots,L.byCorner,L.torn,L.eased,L.under,L.lost,...L.moved,...L.extra])t.clear()
      for(const i of at){if(mine[i])continue;mine[i]=M.was[i]||STONE;if(M.body[i]){own[i]=M.body[i];has.push(i)}else(M.was[i]?bits:rest).push(i)}
      const lids=[];for(const i of bits)for(const j of M.caps.get(i)??[])if(!mine[j]&&feet.get(j).every(k=>mine[k])){mine[j]=own[j]=M.body[j];has.push(j);lids.push(j)} // the roof comes down with the mast, and shut
      for(const i of has){const x=i%X,z=floor(i/X)%Z,y=floor(i/ny);for(const [a,b,c] of ROUND){const u=x+a,v=y+b,w=z+c;if(u<0||v<0||w<0||u>=X||v>=Y||w>=Z)continue;const q=u+X*w+ny*v;if(M.body[q]&&!mine[q])ring.add(q)}}
      for(const i of ring)own[i]=M.body[i];tear(L,[...ring,...rest]);for(const k of L.knots.values())k.sky=.7
      const list=[];for(const i of [...has,...rest]){const x=i%X,z=floor(i/X)%Z,y=floor(i/ny);for(let d=0;d<6;d++){const a=x+(d===0?1:d===1?-1:0),b=y+(d===2?1:d===3?-1:0),c=z+(d===4?1:d===5?-1:0),inside=a>=0&&b>=0&&c>=0&&a<X&&b<Y&&c<Z,j=i+M.step[d];if(inside&&own[j])continue;const f=M.body[i]&&!(inside&&M.body[j])?M.slot(i,d):-1;list.push(f>=0?f:[i,d])}}
      const o=mason.things(cut(list,{knobs:bits.filter(i=>!M.isRod.has(i)&&!cranes.has(i)),rods:bits.filter(i=>M.isRod.has(i))}),cranes.among(bits)),out={data:o.data.slice(),index:small(o.index,o.points)};for(const i of [...at,...lids])own[i]=mine[i]=0;for(const i of ring)own[i]=0
      return out
    }
  }
}

// The nearest place on a wall the fight can hit, and how far it is. Everything in metres from the corner of the grid.
export function wallNear({X,Y,Z,cells},x,y,z){
  const ny=X*Z,a=x/2,b=y/2,c=z/2,i0=floor(a),j0=floor(b),k0=floor(c),solid=(i,j,k)=>i>=0&&j>=0&&k>=0&&i<X&&j<Y&&k<Z&&cells[i+X*k+ny*j]!==0,D=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];let best=1e9
  for(let j=j0-1;j<=j0+1;j++)for(let k=k0-1;k<=k0+1;k++)for(let i=i0-1;i<=i0+1;i++){if(!solid(i,j,k))continue
    for(let d=0;d<6;d++){if(j+D[d][1]<0||solid(i+D[d][0],j+D[d][1],k+D[d][2]))continue
      const q=d>>1,s=d&1?0:1,p=q===0?i+s:Math.max(i,Math.min(i+1,a)),u=q===1?j+s:Math.max(j,Math.min(j+1,b)),v=q===2?k+s:Math.max(k,Math.min(k+1,c)),l=(a-p)*(a-p)+(b-u)*(b-u)+(c-v)*(c-v);if(l<best)best=l}}
  return Math.sqrt(best)*2
}

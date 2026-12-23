// The skin while the fight goes on: what a hit takes off, what a mended wall gets back, and what a falling piece keeps.
import test from 'node:test'
import assert from 'node:assert/strict'
import {near as town} from '../../fight/skyline.mjs'
import {worlds} from '../../fight/voyage.mjs'
import {look} from '../../fight/view.mjs'
import '../../fight/town.mjs'
import {makeCloth,wallNear,STRIDE} from './cloth.mjs'
import {COPE,DRUM,IRON,WOOD} from './bench.mjs'
import {makeDress} from '../skin/dress.mjs'
const {hypot,floor,max}=Math
const city=k=>{const g=town(worlds[k].key,worlds[k].seed).grid;return {X:g.X,Y:g.Y,Z:g.Z,cells:g.cells.slice(),look}}
const spot=(g,i)=>[i%g.X,floor(i/(g.X*g.Z)),floor(i/g.X)%g.Z]
const ball=(g,at,r)=>{const out=[],c=spot(g,at);for(let i=0;i<g.cells.length;i++)if(g.cells[i]){const p=spot(g,i);if(hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2])<r)out.push(i)}return out}
const high=g=>{let best=-1;for(let i=0;i<g.cells.length;i++)if(g.cells[i]&&floor(i/(g.X*g.Z))===24&&!g.cells[i+1]&&i%g.X>40&&i%g.X<100)best=i;return best} // the outside of some tower, 48 metres up
const same=(a,b)=>a.byteLength===b.byteLength&&Buffer.compare(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.from(b.buffer,b.byteOffset,b.byteLength))===0
const points=(p,go)=>{const f=new Float32Array(p.data.buffer,p.data.byteOffset,p.data.byteLength>>2);for(let v=0;v<p.data.length/STRIDE;v++)go(f[v*8],f[v*8+1],f[v*8+2],p.data[v*STRIDE+19],p.data[v*STRIDE+21],v)}
const inside=(g,i)=>{for(const s of [1,-1,g.X,-g.X,g.X*g.Z,-g.X*g.Z])if(!g.cells[i+s])return false;return true}
const G=city(0),C=makeCloth(G),first=C.all(),wall=new Map(first.walls.map(p=>[p.k,p.index.slice()])),layer=new Map(first.layers.map(p=>[p.k,p])),walls=new Map(first.walls.map(p=>[p.k,p.data]))
// What the card would hold after these answers.
const card=()=>({wall:new Map([...wall].map(([k,v])=>[k,v.slice()])),layer:new Map(layer)}),lay=(c,o)=>{for(const u of o.cuts)c.wall.get(u.k).set(u.index,u.at);for(const p of o.layers)c.layer.set(p.k,p)}
const now=card()
const LAID=new Set([COPE,DRUM,IRON,WOOD]) // a coping stone lies on its wall and a crane stands on its quay (mason.mjs, crane.mjs): what is under them is what has to be shut
const FOOT=100 // the lowest 20 cm hang down into the sea (light.mjs), whatever a hit did to them
// Every edge must be walked once each way, or something gapes. Bent bars stick out on purpose, and the foot of the city stands in the water and is open.
const gaps=c=>{const seen=new Map();for(const [map,k] of [[c.wall,1],[c.layer,0]])for(const [i,u] of map){const d=k?walls.get(i):u.data,ix=k?u:u.index,f=new Float32Array(d.buffer,d.byteOffset,d.byteLength>>2),at=v=>Math.round(f[v*8]*500)+','+Math.round(f[v*8+1]*500)+','+Math.round(f[v*8+2]*500);for(let t=0;t<ix.length;t+=3){const a=ix[t];if(a===ix[t+1]||LAID.has(d[a*STRIDE+19])||d[a*STRIDE+19]===10&&d[a*STRIDE+21]>0)continue;const q=[at(a),at(ix[t+1]),at(ix[t+2])];if(q[0]===q[1]||q[1]===q[2]||q[0]===q[2])continue
  for(let e=0;e<3;e++){const x=q[e],y=q[(e+1)%3],r=seen.get(y+'|'+x);if(r)r>1?seen.set(y+'|'+x,r-1):seen.delete(y+'|'+x);else seen.set(x+'|'+y,(seen.get(x+'|'+y)??0)+1)}}}
  let n=0;for(const [k,v] of seen){const [a,b]=k.split('|');if(+a.split(',')[1]<FOOT&&+b.split(',')[1]<FOOT)continue;n+=v}return n}
// The ends of a mast are open where it stands on a wall, so what the lamps and masts leave open by themselves is taken off.
const gape=c=>{const there=i=>C.grid.cells[i],M=C.plan,o=makeDress(M,look)([],{knobs:M.knobs.filter(there),rods:M.rods.filter(there)});return gaps(c)-gaps({wall:new Map(),layer:new Map([[0,o]])})}
// Lamps and masts are thinner than their block, so the measure is taken to the walls.
// The walls alone, without what stands loose (casks, posts, lamps), so that no wall is excused by a cask beside it. A loose thing is slimmer than its block and must lie wholly inside it.
const ownBlock=M=>{const k=new Set(M.knobs.filter(i=>C.grid.cells[i])),e=.01;return (x,y,z)=>{for(const a of [-e,e])for(const b of [-e,e])for(const c of [-e,e])if(k.has(floor((x+a)/2)+M.X*(floor((z+c)/2)+M.Z*floor((y+b)/2))))return true;return false}}
const walled=(g,M)=>({...g,cells:g.cells.map((v,i)=>M.body[i]||!M.was[i]?v:0)})
const measured=(kin,rose)=>!(kin===6||kin===9||kin===10&&rose||kin===4||kin===5||kin>=COPE) // lamps, lights, bars and masts are thinner than the block they stand for

test('all three cities can be dressed, and no point of a wall is further than half a metre from where it stands',()=>{
  for(const k of [0,1,2]){const g=k?city(k):G,c=k?makeCloth(g):C,o=k?c.all():first,w=walled(g,c.plan);let far=0,n=0;for(const p of o.walls){assert.ok(p.index.length%3===0);points(p,(x,y,z)=>{n++;far=max(far,wallNear(w,x,y,z))})}assert.ok(n>1e5,worlds[k].key+' has walls');assert.ok(far<=.505,worlds[k].key+' '+far)}
})
test('a hit writes again only the corner of the city it landed in',()=>{
  const at=ball(G,high(G),3.2),t=performance.now(),o=C.mend(at,at.map(()=>0)),ms=performance.now()-t;lay(now,o)
  assert.ok(at.length>25);assert.ok(o.layers.length&&o.layers.length<=12,'layers '+o.layers.length);assert.ok(o.cuts.length&&o.cuts.length<=8,'walls '+o.cuts.length)
  let bytes=0;for(const p of o.layers)bytes+=p.data.length+p.index.byteLength;for(const u of o.cuts)bytes+=u.index.byteLength;assert.ok(bytes<2e6,'bytes '+bytes);assert.ok(!process.env.SPEED||ms<400,'ms '+ms)
  let bars=0,seen=0;for(const p of o.layers)points(p,(x,y,z,kin,rose)=>{if(kin===10&&!rose)seen++;if(kin===10&&rose)bars++});assert.ok(seen>40&&bars>10,'broken wall and bent bars')
})
test('what a hole shows stands within half a metre of what is left',()=>{
  const g=walled({...G,cells:C.grid.cells},C.plan),own=ownBlock(C.plan);let far=0,n=0;for(const p of now.layer.values())points(p,(x,y,z,kin,rose)=>{if(!measured(kin,rose)||own(x,y,z))return;n++;far=max(far,wallNear(g,x,y,z))});assert.ok(n>200);assert.ok(far<=.51,'furthest '+far);assert.equal(gape(now),0)
})
test('no square of a finished wall is left hanging where its block is gone',()=>{
  const M=C.plan;let n=0;for(let f=0;f<M.g.F;f++){const i=M.g.fcell[f];if(M.room[f]||C.grid.cells[i]||M.plugs.get(i)?.every(k=>C.grid.cells[k]))continue;assert.equal(C.shown(f),false);n++}assert.ok(n>5) // the roof under a mast is drawn shut while the mast stands
})
test('a wall that is mended is the finished wall again, to the last byte, and the rooms are shut',()=>{
  const back=[];for(let i=0;i<G.cells.length;i++)if(G.cells[i]&&!C.grid.cells[i])back.push(i);const half=back.filter((_,k)=>k%2);lay(now,C.mend(half,half.map(()=>1)));assert.ok(C.broken>0)
  const rest=back.filter((_,k)=>!(k%2));lay(now,C.mend(rest,rest.map(()=>1)));assert.equal(C.broken,0)
  for(const [k,v] of wall)assert.ok(same(now.wall.get(k),v),'wall '+k);for(const [k,p] of now.layer){const was=layer.get(k);if(was)assert.ok(same(p.data,was.data)&&same(p.index,was.index),'layer '+k);else assert.equal(p.index.length,0)}
  assert.equal(C.plan.torn.size,0);assert.equal(C.plan.knots.size,0);assert.ok(C.plan.moved.every(s=>!s.size)&&C.plan.air.every(s=>!s.size))
})
test('a hundred hits and mends in any order end in the same city',()=>{
  const all=[];for(let i=2*G.X*G.Z;i<G.cells.length;i++)if(G.cells[i])all.push(i);let r=7;const dice=()=>(r=Math.imul(r,1103515245)+12345&0x7fffffff)/0x7fffffff
  for(let k=0;k<50;k++){const at=ball({...G,cells:C.grid.cells},all[floor(dice()*all.length)],1.5+2*dice());lay(now,C.mend(at,at.map(()=>0)));if(k%2){const out=[];for(const i of all)if(!C.grid.cells[i]&&dice()<.4)out.push(i);lay(now,C.mend(out,out.map(()=>1)))}}
  const out=[];for(let i=0;i<G.cells.length;i++)if(G.cells[i]&&!C.grid.cells[i])out.push(i);assert.ok(out.length>20,'still broken '+out.length);assert.equal(gape(now),0);lay(now,C.mend(out,out.map(()=>1)));for(const [k,v] of wall)assert.ok(same(now.wall.get(k),v),'wall '+k);assert.equal(C.broken,0)
})
test('a block that comes to rest where nothing stood is drawn, stands where it is drawn, and goes without a trace',()=>{
  const ny=G.X*G.Z,put=[];for(let i=ny;i<G.cells.length&&put.length<3;i++)if(!G.cells[i]&&C.plan.out[i]&&G.cells[i-ny]&&(!put.length||i-put.at(-1)>40000))put.push(i);assert.equal(put.length,3)
  const o=C.mend(put,[1,1,1]);lay(now,o);let n=0,far=0;const g=walled({...G,cells:C.grid.cells},C.plan),own=ownBlock(C.plan);for(const p of o.layers)points(p,(x,y,z,kin,rose)=>{if(kin===10&&!rose)n++;if(measured(kin,rose)&&!own(x,y,z))far=max(far,wallNear(g,x,y,z))});assert.ok(n>30);assert.ok(far<=.51,'furthest '+far);assert.equal(gape(now),0);assert.equal(C.broken,0)
  lay(now,C.mend(put,[0,0,0]));for(const [k,v] of wall)assert.ok(same(now.wall.get(k),v),'wall '+k);for(const [k,p] of now.layer){const was=layer.get(k);if(was)assert.ok(same(p.data,was.data));else assert.equal(p.index.length,0)}
})
test('a lamp goes with its block and comes back with it',()=>{
  const i=C.plan.knobs[0],k=C.plan.chunkOf(i),was=now.layer.get(k).data.length;lay(now,C.mend([i],[0]));assert.ok(now.layer.get(k).data.length<was);lay(now,C.mend([i],[1]));assert.ok(same(now.layer.get(k).data,layer.get(k).data))
})
test('a falling piece keeps the windows it had, is closed all round, and leaves the city alone',()=>{
  const c=spot(G,high(G)),at=[];for(let i=0;i<G.cells.length;i++)if(G.cells[i]){const p=spot(G,i);if(Math.abs(p[0]-c[0])<8&&Math.abs(p[2]-c[2])<8&&p[1]>=22&&p[1]<30)at.push(i)}
  const before=C.grid.cells.slice(),tied=C.plan.knots.size;C.open();const t=performance.now(),p=C.piece(at),ms=performance.now()-t,again=C.piece(at);assert.ok(p.index.length>300);assert.ok(!process.env.SPEED||ms<900,'ms '+ms);assert.ok(same(p.data,again.data),'made the same twice');assert.deepEqual(C.grid.cells,before);assert.equal(C.plan.knots.size,tied)
  const key=(d,v)=>Buffer.from(d.buffer,d.byteOffset+v*STRIDE,STRIDE).toString('hex'),old=new Set();for(const w of first.walls)for(let v=0;v<w.data.length/STRIDE;v++)old.add(key(w.data,v))
  let kept=0,all=0,cut=0;points(p,(x,y,z,kin,rose,v)=>{if(kin===10)cut++;else if(kin!==11){all++;if(old.has(key(p.data,v)))kept++}});assert.ok(kept/all>.5,'kept '+kept+' of '+all);assert.ok(cut>20,'its broken side is there')
  const g={...G,cells:new Uint8Array(G.cells.length)};for(const i of at)if(C.plan.body[i])g.cells[i]=1;let far=0;points(p,(x,y,z,kin,rose)=>{if(measured(kin,rose))far=max(far,wallNear(g,x,y,z))});assert.ok(far<=.51,'furthest '+far);assert.equal(gaps({wall:new Map(),layer:new Map([[0,p]])}),0,'closed all round');console.log('kept',kept,'of',all,'ms',ms.toFixed(0))
  const with_=[...at,...at.slice(0,1)],bare=at[0];let j=bare;while(G.cells[j])j+=G.X*G.Z;assert.ok(C.piece([...with_,j]).data.length>0,'a lump that carries rubble')
})

test('the edge of the canal is laid in straight lines, level, with a coping that goes with its wall and comes back with it',()=>{
  const M=C.plan,{p,home,face,fdir}=M.g;assert.ok(M.quay.bridges===8&&M.quay.walls>50,JSON.stringify(M.quay))
  // The canal that the street camera looks along. In blocks its edge turns at every step; laid, it bends less than once in eight metres.
  let long=null;for(const t of M.towers)if(t.quay&&(!long||t.round>long.round))long=t;let turns=0,stairs=0;for(let i=1;i<long.x.length-1;i++){const a=long.x[i]-long.x[i-1],b=long.z[i]-long.z[i-1],c=long.x[i+1]-long.x[i],d=long.z[i+1]-long.z[i],q=(a*c+b*d)/(hypot(a,b)*hypot(c,d)||1);if(q<.99)turns++}
  for(let f=0,was=-1;f<M.g.F;f++)if(M.turn[f]===long.id){if(was>=0&&fdir[f]!==was)stairs++;was=fdir[f]}assert.ok(long.round/turns>4,long.round/turns+' m a bend')
  for(let f=0;f<M.g.F;f++)if(M.kin[f]===7&&fdir[f]===2&&!M.room[f]&&home[face[f*4]*3+1]===1)for(let k=0;k<4;k++)assert.equal(p[face[f*4+k]*3+1],1,'the pavement is level')
  const f=[...M.coping.keys()].find(f=>M.turn[f]===long.id),i=M.g.fcell[f],k=M.chunkOf(i),stones=c=>{const d=walls.get(k),ix=c.wall.get(k);let n=0;for(let t=0;t<ix.length;t+=3)if(ix[t]!==ix[t+1]&&d[ix[t]*STRIDE+19]===COPE)n++;return n}
  const all=stones(now);assert.ok(all>20);lay(now,C.mend([i],[0]));assert.ok(stones(now)<all);lay(now,C.mend([i],[1]));assert.equal(stones(now),all)
})
test('the roof under a mast is shut while the mast stands, opens when its foot is gone, and what falls into the hole counts for nothing',()=>{
  const c=makeCloth(G),M=c.plan,o=c.all(),kept=new Map(o.layers.map(p=>[p.k,p])),live=new Map(o.walls.map(p=>[p.k,p.index.slice()])),was=new Map(o.walls.map(p=>[p.k,p.index.slice()])),take=a=>{for(const u of a.cuts)live.get(u.k).set(u.index,u.at);for(const p of a.layers)kept.set(p.k,p)}
  assert.ok(M.plugs.size>10);const [j,by]=[...M.plugs][0];assert.equal(G.cells[j],0);assert.ok(M.held<200,'few corners had to be brought back: '+M.held);const lid=M.slot(j,2);assert.ok(lid>=0);
  take(c.mend([j],[1]));assert.equal(c.broken,0,'a stone that rolls in breaks nothing');take(c.mend([j],[0]));assert.equal(c.broken,0,'and mends nothing')
  take(c.mend([j,by[0]],[1,0]));assert.equal(c.shown(lid),true,'a stone fills it');take(c.mend([j],[0]));assert.equal(c.shown(lid),false,'and is gone again');take(c.mend([by[0]],[1]));assert.equal(c.shown(lid),true,'shut again');
  take(c.mend([by[0]],[0]));assert.ok(c.broken>0);assert.equal(c.shown(lid),false,'the hole is there');take(c.mend([by[0]],[1]));assert.equal(c.broken,0);assert.equal(c.shown(lid),true);for(const [k,v] of was)assert.ok(same(live.get(k),v),'wall '+k)
})
test('a roof that falls with its mast on it has no hole either',()=>{
  const c=makeCloth(G),M=c.plan,[j,by]=[...M.plugs][0],X=G.X,ny=X*G.Z,at=[];for(let y=-3;y<3;y++)for(let z=-4;z<=4;z++)for(let x=-4;x<=4;x++){const i=j+x+X*z+ny*y;if(G.cells[i])at.push(i)}assert.ok(by.every(k=>at.includes(k)))
  const lid=o=>{const f=new Float32Array(o.data.buffer,o.data.byteOffset,o.data.byteLength>>2),x=(j%X+.5)*2,z=(floor(j/X)%G.Z+.5)*2,y=(floor(j/ny)+1)*2;let n=0;for(let t=0;t<o.index.length;t+=3){const q=[0,1,2].map(e=>o.index[t+e]*8),u=q.reduce((s,k)=>s+f[k],0)/3,w=q.reduce((s,k)=>s+f[k+2],0)/3;if([8,14].includes(o.data[q[0]*4+19])&&q.every(k=>Math.abs(f[k+1]-y)<.3)&&Math.abs(u-x)<1&&Math.abs(w-z)<1)n++}return n}
  assert.ok(lid(c.piece(at))>0);assert.equal(lid(c.piece(at.filter(i=>i!==by[0]))),0,'without its foot the hole shows');assert.deepEqual([...c.piece(at).index],[...c.piece(at).index],'and nothing is left lying about in the workshop')
})

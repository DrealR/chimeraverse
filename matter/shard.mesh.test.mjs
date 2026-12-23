// The shard law: what the graphics card is given, and how much of it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from '../fight/arena.mjs'
import {crack,solid,mesh,shelves,rubble,levelFor,VERTEX,TEXELS,NONE} from './shard.mjs'
import {makeShards} from './shard.gl.mjs'
const all=[1,2,3,4,5,6,7],sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.sqrt(dot(a,a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const blow=(mat,o={})=>crack({mat,at:[.2,-.1,-1],push:[0,0,60],seed:7,...o})
const read=m=>{const v=new DataView(m.data),out=[];for(let i=0;i<m.vertices;i++){const o=i*VERTEX,s=k=>v.getInt16(o+k,true)/8192;out.push({r:[s(0),s(2),s(4)],rim:v.getUint16(o+6,true),n:[0,1,2].map(k=>v.getInt8(o+8+k)/127),part:v.getUint8(o+11),piece:v.getUint32(o+12,true)})}return out}

test('close up, the triangles close round exactly the stuff each piece is made of',()=>{
  for(const mat of all)for(const level of [3,4]){const b=blow(mat,{level}),m=mesh(b),vs=read(m),vol=new Float64Array(b.pieces.length);assert.ok(m.vertices>0&&m.vertices%3===0);assert.equal(m.data.byteLength,m.vertices*VERTEX)
    for(let i=0;i<vs.length;i+=3){const [p,q,r]=[vs[i],vs[i+1],vs[i+2]];assert.ok(p.piece===q.piece&&q.piece===r.piece);const n=cross(sub(q.r,p.r),sub(r.r,p.r)),l=len(n);vol[p.piece]+=dot(p.r,cross(q.r,r.r))/6;if(l>1e-5)assert.ok(dot(n,p.n)/l>.98,`material ${mat}: a face looks the wrong way`)}
    b.pieces.forEach((p,i)=>assert.ok(Math.abs(vol[i]-p.volume)<p.volume*.02+2e-6,`material ${mat} ${p.kind}: ${vol[i]} m3 drawn for ${p.volume}`))}
})
test('a crack line is drawn where a piece was torn, and nowhere else',()=>{
  const b=blow(1),vs=read(mesh(b));let lines=0,plain=0
  for(let i=0;i<vs.length;i+=3){const t=vs.slice(i,i+3),p=b.pieces[t[0].piece];if(t[0].part!==0)continue;const c=t.find(v=>v.rim&&v.rim!==NONE);if(!c){assert.ok(t.every(v=>v.rim===NONE));plain++;continue}lines++
    const [a,d]=t.filter(v=>v!==c);assert.equal(a.rim,0);assert.equal(d.rim,0);const e=sub(d.r,a.r),h=len(cross(e,sub(c.r,a.r)))/len(e);assert.ok(Math.abs(h-c.rim/8192)<1e-3)
    const at=q=>p.outline.findIndex(o=>len(sub(sub(o,p.centre).map((x,k)=>k===p.face?0:x),q.map((x,k)=>k===p.face?0:x)))<1e-3),i0=at(a.r),i1=at(d.r),n=p.outline.length;assert.ok(p.torn[(i0+1)%n===i1?i0:i1])}
  assert.ok(lines>100&&plain>5)
})
test('one row for each piece holds all the motion there is',()=>{
  for(const mat of all){const b=blow(mat),m=mesh(b);assert.equal(m.rows.length,b.pieces.length*TEXELS*4);b.pieces.forEach((p,i)=>{const o=i*TEXELS*4;for(let k=0;k<3;k++){assert.equal(m.rows[o+k],Math.fround(p.centre[k]));assert.equal(m.rows[o+4+k],Math.fround(p.v[k]))}assert.equal(m.rows[o+3],Math.fround(p.theta))})}
})
test('further away costs less, and a far block costs next to nothing',()=>{
  for(const mat of all){const n=[0,1,2,3,4].map(level=>mesh(blow(mat,{level})).vertices/3);for(let l=1;l<5;l++)assert.ok(n[l]>=n[l-1],`material ${mat}: ${n}`);assert.ok(n[0]>1&&n[0]<=90&&n[1]<=260,`material ${mat}: ${n}`)}
})
test('the shelves never give the same room twice, and give it all back',()=>{
  const S=shelves(1000),have=new Map();let h=9;const r=()=>(h=Math.imul(h,48271)>>>0)/4294967296
  for(let i=0;i<4000;i++){if(r()<.55){const n=1+Math.floor(r()*40),at=S.take(n);if(at<0){assert.ok(S.free()<n||S.free()<400);continue}assert.ok(at+n<=1000);for(const [a,m] of have)assert.ok(at>=a+m||at+n<=a,'given twice');have.set(at,n)}else if(have.size){const [a,n]=[...have][Math.floor(r()*have.size)];S.give(a,n);have.delete(a)}
    let sum=0;for(const [a,n] of S.used()){sum+=n;for(const [b,m] of have)assert.ok(b+m<=a||b>=a+n||b>=a&&b+m<=a+n)}assert.equal(sum,[...have.values()].reduce((x,y)=>x+y,0));assert.equal(S.free(),1000-sum)}
  for(const [a,n] of have)S.give(a,n);assert.deepEqual(S.used(),[]);assert.equal(S.take(1000),0);assert.equal(S.take(1),-1)
})
test('a great blast is cut over several frames, coarse first, and never freezes one',()=>{
  const A=arena({seed:3,city:'wall',minds:[false,false]}),R=rubble({most:1e6,quick:1200}),o={eye:[0,15,20],perRadian:1100};for(let x=60;x<84;x++)for(let y=2;y<12;y++)for(let z=66;z<78;z++)A.pull(x,y,z)
  let worst=0,frames=0,n=0;for(;frames<40;frames++){A.step();R.step(A.s,o);worst=Math.max(worst,R.cut);if(!frames)n=R.list.size;if(!R.waiting)break}
  assert.ok(n>100);assert.ok(worst<=1200+400+n*3,`one frame cut ${worst} pieces`);assert.ok(frames>1&&frames<30,`${frames} frames`)
  let full=0;for(const e of R.list.values()){assert.ok(e.b.level<=e.want);if(e.b.level===e.want)full++}assert.ok(full>.9*R.list.size,`${full} of ${R.list.size}`)
})
test('cutting finer later gives the same block as cutting it fine at once',()=>{
  const A=arena({seed:2,city:'wall',minds:[false,false]}),B=arena({seed:2,city:'wall',minds:[false,false]}),slow=rubble({quick:60}),fast=rubble({quick:1e6}),o={eye:[0,15,20],perRadian:1100};for(const a of [A,B])for(let x=68;x<74;x++)a.pull(x,8,71)
  for(let i=0;i<12;i++){A.step();B.step();slow.step(A.s,o);fast.step(B.s,o)}assert.ok(fast.list.size>2);for(const [h,e] of fast.list){const q=slow.list.get(h);assert.deepEqual(q.b,e.b);assert.equal(q.c,e.c)}
})
test('room in a buffer is given back once, and only what was taken',()=>{
  for(const [what,wrong] of Object.entries({twice:S=>{S.give(0,10);S.give(0,10)},'half of it again':S=>{S.give(0,10);S.give(5,10)},'from under a gap':S=>{S.give(10,10);S.give(5,10)},'past the end':S=>S.give(95,10),'before the start':S=>S.give(-5,10),'never taken':S=>S.give(40,10),nothing:S=>S.give(0,0),half:S=>S.give(.5,1)})){
    const S=shelves(100);S.take(10);S.take(10);S.take(10);assert.throws(()=>wrong(S),RangeError,what);assert.ok(S.free()<=80,what)
  }
})
// The card here only swallows what it is sent. What is tested is who gets room on it.
const deaf=()=>new Proxy({},{get:(_,k)=>/^[A-Z0-9_]+$/.test(String(k))?1:()=>({})})
test('a great break close by never leaves a hole on the card, whatever the wall is made of',()=>{
  for(const thrown of [true,false])for(const mat of all){
    const A=arena({seed:3,city:'wall',minds:[false,false]}),R=rubble(),S=makeShards(deaf()),g=A.s.grid;for(let i=0;i<g.cells.length;i++)if(g.cells[i])g.cells[i]=mat
    if(thrown){A.s.f[1].x=[0,20,200];A.s.f[0].x=[-1,21,-30];A.throw(0,[0,0,300])}else for(let x=60;x<84;x++)for(let y=2;y<12;y++)for(let z=66;z<78;z++)A.pull(x,y,z)
    let gone=0,blocks=0;for(let i=0;i<(thrown?60:16);i++){A.step();R.step(A.s,{eye:[0,18,20],perRadian:1100});S.update(R,g);gone=Math.max(gone,S.stats.missing);blocks=Math.max(blocks,R.list.size)}
    assert.ok(blocks>(thrown?4:500),`material ${mat}: ${blocks} blocks`);assert.equal(gone,0,`material ${mat}: ${gone} of ${blocks} blocks had no room`);assert.equal(S.stats.pieces,R.pieces)
  }
})
test('when the card is full, thick blocks give up their backs and edges so that every block is drawn',()=>{
  const S=makeShards(deaf(),{vertices:40000}),grid={X:144,Y:80,Z:144},list=new Map(),seen=[]
  for(let h=0;h<60;h++){list.set(h,{b:blow(5,{seed:h+1,level:3}),x:[0,0,0],c:1,floor:0,id:5,steps:null,drop:0});S.update({list},grid);assert.equal(S.stats.missing,0,`block ${h}`);seen.push(S.stats.triangles*3)}
  assert.ok(seen[3]>12000,'with room to spare they are thick');assert.ok(Math.max(...seen)<=40000)
  for(const [h,e] of list){const s=S.where(h);assert.equal(s.nv,mesh(e.b,s.near).vertices)}
  const used=[...list.keys()].map(h=>S.where(h)).sort((a,b)=>a.v-b.v);for(let i=1;i<used.length;i++)assert.ok(used[i].v>=used[i-1].v+used[i-1].nv,'no two share room')
})

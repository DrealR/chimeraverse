// The things that are made: cranes on the quay, and what hangs, stands and is carried.
import test from 'node:test'
import assert from 'node:assert/strict'
import {near as town} from '../../fight/skyline.mjs'
import {worlds} from '../../fight/voyage.mjs'
import {paints} from '../../fight/city.mjs'
import {look} from '../../fight/view.mjs'
import '../../fight/town.mjs'
import {makeCloth,wallNear,STRIDE} from './cloth.mjs'
import {findCranes} from './crane.mjs'
import {makeWares} from './wares.mjs'
import {DRUM,WOOD} from './bench.mjs'
const {hypot,floor}=Math
const city=k=>{const g=town(worlds[k].key,worlds[k].seed).grid;return {X:g.X,Y:g.Y,Z:g.Z,cells:g.cells.slice(),look}}
const each=(p,go)=>{const f=new Float32Array(p.data.buffer,p.data.byteOffset,p.data.byteLength>>2),n=new Int8Array(p.data.buffer,p.data.byteOffset,p.data.byteLength),at=v=>[f[v*8],f[v*8+1],f[v*8+2]],way=v=>[n[v*STRIDE+12],n[v*STRIDE+13],n[v*STRIDE+14]];for(let t=0;t<p.index.length;t+=3){const [a,b,c]=p.index.slice(t,t+3);go(at(a),at(b),at(c),way(a),p.data[a*STRIDE+19])}}
const turned=(a,b,c,n)=>{const u=[0,1,2].map(k=>b[k]-a[k]),v=[0,1,2].map(k=>c[k]-a[k]),x=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=hypot(...x);return l<1e-7?1:(x[0]*n[0]+x[1]*n[1]+x[2]*n[2])/l/127}
const same=(a,b)=>a.byteLength===b.byteLength&&Buffer.compare(Buffer.from(a.buffer,a.byteOffset,a.byteLength),Buffer.from(b.buffer,b.byteOffset,b.byteLength))===0

test('every crane of the three cities is found, and stands where its blocks stand',()=>{
  for(const [k,n] of [[0,2],[1,2],[2,2]]){const g=city(k),list=findCranes(g);assert.equal(list.length,n,worlds[k].key);const C=makeCloth(g),o=C.all();assert.deepEqual([...C.grid.cells],[...g.cells],'its blocks are still in the city')
    let stone=0,deck=0;for(const p of o.layers)each(p,(a,b,c,w,kin)=>{if(kin<DRUM||kin>WOOD)return;assert.ok(turned(a,b,c,w)>.2,'it is not inside out');for(const q of [a,b,c]){const d=wallNear(g,...q),i=floor(q[0]/2)+g.X*(floor(q[2]/2)+g.Z*floor(q[1]/2));if(kin===DRUM&&!g.cells[i]){stone++;assert.ok(d<=.505,'stone '+d+' '+q)}if(kin===WOOD&&q[1]>21.8){deck++;assert.ok(g.cells[i]||d<.75,'deck '+d)}}});assert.ok(deck>50,'a deck to stand on '+deck)
    for(const c of list){const top=(floor(c.post[0]/(g.X*g.Z))+9)*2+2;assert.equal(top,22)}}
})
test('a crane that is hit loses that length, one that is mended has it back, and the rest of the city hears nothing',()=>{
  const g=city(0),C=makeCloth(g),o=C.all(),kept=new Map(o.layers.map(p=>[p.k,p])),[c]=findCranes(g),count=p=>{let n=0;each(p,(a,b,d,w,kin)=>{if(kin>=DRUM&&kin<=WOOD)n++});return n},all=[...kept.values()].reduce((s,p)=>s+count(p),0),now=new Map(kept),lay=o=>{for(const p of o.layers)now.set(p.k,p);return o},sum=()=>[...now.values()].reduce((s,p)=>s+count(p),0)
  const i=c.post[4],j=c.arm.at(-1).i;const a=lay(C.mend([i],[0]));assert.equal(a.cuts.length,0);const less=sum();assert.ok(less<all);lay(C.mend([j],[0]));assert.ok(sum()<less);lay(C.mend([i,j],[1,1]));assert.equal(sum(),all);for(const [k,p] of now){const w=kept.get(k);if(w)assert.ok(same(p.data,w.data)&&same(p.index,w.index),'layer '+k);else assert.equal(p.index.length,0)}
  const p=C.piece([...c.post.slice(3),...c.arm.map(e=>e.i)]);assert.ok(count(p)>1500,'the falling piece is the crane, not lumps')
})
test('size and paint say what a thing is, and everything else stays as it was',()=>{
  const w=makeWares(paints,look),name=(id,s)=>w.kinds[w.of(id,s)]?.name
  assert.equal(name(paints.lantern,1.25),'lantern');assert.equal(name(paints.lantern,.95),'lantern');assert.equal(name(paints.bell,1.25),'bell');assert.equal(name(paints.bell,1.9),'bell');assert.equal(name(paints.strip,1.25),'cool');assert.equal(name(paints.cedarRed,1.9),'crate');assert.equal(name(paints.cedarDark,1.25),'hook');assert.equal(name(paints.bronze,1.25),'hook');assert.equal(name(paints.paperLit,1.9),'bale')
  for(const id of Object.values(paints))for(const s of [1.97,2,.5,.23,.1])assert.ok(w.of(id,s)<0||id===paints.lantern||id===paints.bell,id+' '+s);assert.equal(w.of(paints.lantern,.36),-1)
  let tris=0;for(const k of w.kinds){tris=Math.max(tris,k.index.length/3);let far=0;each(k,(a,b,c,n)=>{assert.ok(turned(a,b,c,n)>0,k.name+' is inside out');far=Math.max(far,...a.map(Math.abs))});assert.ok(far<=k.size*.75,k.name+' '+far)}assert.ok(tris<1500,'triangles '+tris)
})
test('every point of every city faces somewhere: one that faces nowhere has no light, and the water spreads that over the whole canal',()=>{
  for(const k of [0,1,2]){const o=makeCloth(city(k)).all();let n=0,lost=[];for(const p of [...o.walls,...o.layers]){const f=new Float32Array(p.data.buffer,p.data.byteOffset,p.data.byteLength>>2),w=new Int8Array(p.data.buffer,p.data.byteOffset,p.data.byteLength)
    for(let v=0;v<w.length/STRIDE;v++){n++;if(hypot(w[v*STRIDE+12],w[v*STRIDE+13],w[v*STRIDE+14])<100)lost.push([p.data[v*STRIDE+19],f[v*8],f[v*8+1],f[v*8+2]])}}
    assert.ok(n>1e5);assert.deepEqual(lost,[],worlds[k].key)}
})

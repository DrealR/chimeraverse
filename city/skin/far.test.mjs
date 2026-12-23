// The town across the water: no hole, nothing inside out, nothing bigger than the town keeps for it, and small enough for a phone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {near,skyline,landmarks,look as farLook} from '../../fight/skyline.mjs'
import {look as nearLook} from '../../fight/view.mjs'
import {worlds} from '../../fight/voyage.mjs'
import {budget} from '../../fight/skyline.mjs'
import {farTown} from './far.mjs'
const look={...nearLook,...farLook},lots=new Map(worlds.map(w=>[w.key,skyline(near(w.key,w.seed)).lots])),make=(w,o={})=>farTown({key:w.key,lots:lots.get(w.key),look,seed:w.seed,...o})
const read=p=>({n:p.data.length/32,F:new Float32Array(p.data.buffer),I:new Int8Array(p.data.buffer),U:p.data,ix:p.index})
// Pieces that hang together, by the places of their points. For each: how much it holds (negative when it is inside out, nothing when it is only a lid).
function piecesOf(p){const {n,F,ix}=read(p),name=new Map(),id=new Uint32Array(n);for(let i=0;i<n;i++){const k=[0,1,2].map(c=>Math.round(F[i*8+c]*50)).join();if(!name.has(k))name.set(k,name.size);id[i]=name.get(k)}
  const up=Uint32Array.from({length:name.size},(_,i)=>i),top=a=>{while(up[a]!==a)a=up[a]=up[up[a]];return a};for(let t=0;t<ix.length;t+=3){const a=top(id[ix[t]]);up[top(id[ix[t+1]])]=a;up[top(id[ix[t+2]])]=a}
  const out=new Map();for(let t=0;t<ix.length;t+=3){const k=top(id[ix[t]]);let o=out.get(k);if(!o)out.set(k,o={volume:0,tris:[],mid:[0,0,0]});o.tris.push(t);for(let c=0;c<3;c++)for(let e=0;e<3;e++)o.mid[c]+=F[ix[t+e]*8+c]}
  for(const o of out.values()){o.mid=o.mid.map(v=>v/o.tris.length/3);for(const t of o.tris){const [a,b,c]=[0,1,2].map(e=>[0,1,2].map(k=>F[ix[t+e]*8+k]-o.mid[k]));o.volume+=(a[0]*(b[1]*c[2]-b[2]*c[1])+a[1]*(b[2]*c[0]-b[0]*c[2])+a[2]*(b[0]*c[1]-b[1]*c[0]))/6}}return [...out.values()]}
for(const w of worlds)for(const phone of [false,true])test(`${w.key}, ${phone?'phone':'wide'}: sound, right side out, and light enough`,()=>{
  const t=performance.now(),f=make(w,{phone}),ms=performance.now()-t,all=[...f.parts,...f.turning];let bad=0,inside=[],flip=0,seen=0
  for(const p of all){const {n,F,I,ix}=read(p);for(let i=0;i<n;i++){for(let k=0;k<3;k++)if(!Number.isFinite(F[i*8+k]))bad++;const l=Math.hypot(I[i*32+12],I[i*32+13],I[i*32+14]);if(l<120||l>130)bad++}for(const i of ix)if(i>=n)bad++
    for(const o of piecesOf(p))if(o.volume<-.05)inside.push([...o.mid.map(v=>Math.round(v)),Math.round(o.volume)].join())
    for(let k=0;k<ix.length;k+=3){const [a,b,c]=[0,1,2].map(e=>[0,1,2].map(q=>F[ix[k+e]*8+q])),u=b.map((v,q)=>v-a[q]),v=c.map((e,q)=>e-a[q]),N=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],l=Math.hypot(...N);if(l<.02)continue;seen++;let d=0;for(let e=0;e<3;e++)for(let q=0;q<3;q++)d+=N[q]*I[ix[k+e]*32+12+q]/127/l/3;if(d<.2)flip++}}
  console.log(`${w.key} ${phone?'phone':'wide'}: ${f.triangles} triangles in ${all.length} heaps, ${ms.toFixed(0)} ms, ${flip} of ${seen} faces lit from behind`)
  assert.equal(bad,0);assert.deepEqual(inside.slice(0,8),[]);assert.ok(flip<seen*.002,`${flip} faces are lit from behind`);assert.ok(f.triangles<(phone?150e3:210e3),`${f.triangles} triangles`);
  // What one look sees: three twelfths of the way round on a phone held upright, five on a wide screen. Today's far town may draw this many cubes, of twelve triangles each.
  const way=p=>{const [a,,b,c,,d]=p.box;return Math.floor((Math.atan2((b+d)/2,(a+c)/2)/Math.PI/2+1)%1*12)},heap=new Float64Array(12);for(const p of all)heap[way(p)]+=p.index.length/3
  let most=0;for(let i=0;i<12;i++){let n=0;for(let k=0;k<(phone?3:5);k++)n+=heap[(i+k)%12];most=Math.max(most,n)}const today=(phone?budget.phone:budget.desktop).cubes*12;console.log(`  in one look ${most}, today ${today}`);assert.ok(most<today,`${most} triangles in one look, and today's town may draw ${today}`);assert.ok(!process.env.SPEED||ms<600)
})
test('every house stays in the place and under the height the town keeps for it',()=>{
  for(const w of worlds)for(const L of lots.get(w.key).filter((L,i)=>i%9===0&&landmarks[w.key].every(m=>Math.hypot(m.toward[0]*m.far-L.x,m.toward[1]*m.far-L.z)>200))){const f=farTown({key:w.key,lots:[L],look,seed:w.seed}),near_=[144+L.x,144+L.z];let wide=0,tall=0
    for(const p of f.parts){const {n,F}=read(p);for(let i=0;i<n;i++){const d=Math.hypot(F[i*8]-near_[0],F[i*8+2]-near_[1]);if(d<L.w*1.4){wide=Math.max(wide,d);tall=Math.max(tall,F[i*8+1])}}}
    assert.ok(wide<=L.w*.5*1.3*Math.SQRT2+.6,`${w.key} ${L.kind}: ${wide} m out of ${L.w}`);assert.ok(tall>=L.h*.9&&tall<=L.h*1.2+13,`${w.key} ${L.kind}: ${tall} m for ${L.h}`)}
})
test('what turns turns about its own middle, and there is one for each that the town turns',()=>{for(const w of worlds){const f=make(w);assert.equal(f.turning.length,w.key==='lantern'?0:1);for(const p of f.turning){const {n,F}=read(p);let r=0;for(let i=0;i<n;i++)r=Math.max(r,Math.hypot(F[i*8]-p.pin[0],F[i*8+1]-p.pin[1],F[i*8+2]-p.pin[2]));assert.ok(r<140,`${r} m from its pin`);assert.ok(Math.abs(Math.hypot(...p.across)-1)<1e-9)}}})

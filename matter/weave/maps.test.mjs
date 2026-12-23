import test from 'node:test'
import assert from 'node:assert/strict'
import {city,X,Y,Z} from '../../fight/city.mjs'
import {look} from '../../fight/view.mjs'
import {dice} from '../../fight/build.mjs'
import {planOf,inTower,wide,KINDS,onQuay} from './plan.mjs'
import {makeMaps,makeGlow,bitOf,N,GX,GZ} from './maps.mjs'
const slow=(cells,i)=>{const x=i%X,z=Math.floor(i/X)%Z,y=Math.floor(i/(X*Z));let w=cells[i];for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy&&!dz)continue;const a=x+dx,b=y+dy,c=z+dz;if(a>=0&&b>=0&&c>=0&&a<X&&b<Y&&c<Z&&cells[a+X*(c+Z*b)])w|=1<<bitOf(dx,dy,dz)}return w>>>0}

test('every tower in five cities is read back from its blocks, close to block for block',()=>{
  for(const seed of [1,2,5,9,11]){const g=city(seed),plan=planOf(g.cells).filter(Boolean);assert.ok(plan.length>60,`${plan.length} buildings`)
    for(const p of plan)if(p.kind===KINDS.glass){assert.ok(p.miss<.03,`${p.miss} of the blocks do not fit`);assert.ok(wide(p,p.h)<=wide(p,2));assert.ok(inTower(p,0,5,0))}}
})
test('the word for a block says what it is and who stands beside it',()=>{const g=city(5),m=makeMaps(g.cells),r=dice(3);for(let k=0;k<4000;k++){const i=Math.floor(r()*N);assert.equal(m.near[i],slow(g.cells,i))}})
test('blocks that break change the words in the same way a fresh look would',()=>{
  const g=city(5),m=makeMaps(g.cells),r=dice(8),gone=[],solid=[];for(let i=0;i<N;i++)if(g.cells[i])solid.push(i)
  for(let k=0;k<500;k++){const i=solid[Math.floor(r()*solid.length)];g.cells[i]=0;gone.push(i)}const air=[];for(let k=0;k<200;k++){const i=Math.floor(r()*N);if(!g.cells[i]&&!m.near[i]){g.cells[i]=6;air.push(i)}}
  const box=m.change(new Set([...gone,...air]));assert.ok(box);const fresh=makeMaps(g.cells);for(let i=0;i<N;i++)if(m.near[i]!==fresh.near[i])assert.fail(`block ${i} differs`)
  for(const i of gone)assert.ok(m.state[i]===2||m.state[i]===0);assert.ok(gone.filter(i=>m.state[i]===2).length>400);for(const i of air)assert.equal(m.state[i],3);assert.equal(m.change([gone[0]]),null)
})
test('light that is worked out again after a hit is the light a fresh start gives',()=>{
  const g=city(2),sun=[.5,.62,.6],a=makeGlow(g.cells,look,sun,[3,2.4,1.6],[.2,.3,.5]);assert.ok(a.data.some(v=>v>.2));const x=95,z=49,box={x0:x-3,x1:x+3,y0:10,y1:16,z0:z-3,z1:z+3};for(let y=11;y<=15;y++)for(let c=z-2;c<=z+2;c++)for(let b=x-2;b<=x+2;b++)g.cells[b+X*(c+Z*y)]=0
  const r=a.change(box),b=makeGlow(g.cells,look,sun,[3,2.4,1.6],[.2,.3,.5]);for(let y=r[2];y<=r[3];y++)for(let c=r[4];c<=r[5];c++)for(let q=r[0];q<=r[1];q++){const j=(q+GX*(c+GZ*y))*4;for(let k=0;k<4;k++)assert.equal(a.data[j+k],b.data[j+k])}
})
test('the landing round the open water is one plan, and next to nothing in a city is left without one',()=>{
  for(const seed of [1,2,5,9]){const g=city(seed),m=makeMaps(g.cells);let stones=0,loose=0
    for(let z=0;z<Z;z++)for(let x=0;x<X;x++){const i=x+X*z,here=onQuay(x,z);if(g.cells[i]&&here){stones++;if(m.state[i]!==1)loose++}else if(here)assert.fail('the city left a stone out')}
    assert.ok(stones>90,`${stones} stones`);assert.equal(loose,0,`${loose} stones of the landing no plan explains in city ${seed}`)
    // What is left is a roof edge where three neighbours lean into one lot. Those take the form law's shapes.
    let odd=0;for(let i=0;i<N;i++)if(m.state[i]===3)odd++;assert.ok(odd<=48,`${odd} blocks no plan explains in city ${seed}`)
    const i=[...g.cells.keys()].find(i=>i<X*Z&&onQuay(i%X,Math.floor(i/X))&&g.cells[i]===30),id=g.cells[i];g.cells[i]=0;m.change([i]);assert.equal(m.state[i],2);g.cells[i]=id;m.change([i]);assert.equal(m.state[i],1)}
})
// What lotAt (shape.mjs) reads for a place past the last lots: the height of the blocks in that strip, out of the spare column.
const past=(m,x,z)=>{const a=Math.floor((x-6)/12),b=Math.floor((z-6)/12),p=a<0||a>10,q=b<0||b>10;return p||q?m.lots[(11+12*(p&&q?1:3*(p?b:a)))*4+(p&&q?(a<0?0:1)+(b<0?0:2):p?a<0?0:1:b<0?2:3)]:null}
test('a town that is built out to its edge is drawn out to its edge, and falls from there too',async()=>{
  const {near}=await import('../../fight/skyline.mjs'),{worlds}=await import('../../fight/voyage.mjs')
  for(const w of worlds){const {cells}=near(w.key,w.seed).grid,m=makeMaps(cells),out=[];for(let i=0;i<N;i++)if(cells[i]){const x=i%X,z=Math.floor(i/X)%Z,h=past(m,x,z);if(h!==null)out.push([i,Math.floor(i/(X*Z)),h])}
    assert.ok(out.length>300,`${w.name} has ${out.length} blocks out there`);for(const [i,y,h] of out)assert.ok(h>=y*2+2,`block ${i} of ${w.name} stands ${y*2+2} m high where the picture stops looking at ${h}`)
    const top=out.reduce((a,b)=>b[1]>a[1]?b:a),x=top[0]%X,z=Math.floor(top[0]/X)%Z,row=[];for(const [i,y] of out)if(y===top[1]){cells[i]=0;row.push(i)}m.change(row);const fresh=makeMaps(cells);assert.equal(past(m,x,z),past(fresh,x,z));assert.ok(past(m,x,z)<top[2]);assert.deepEqual([...m.lots].filter((_,j)=>Math.floor(j/4)%12===11),[...fresh.lots].filter((_,j)=>Math.floor(j/4)%12===11))}
})

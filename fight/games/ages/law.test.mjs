import test from 'node:test'
import assert from 'node:assert/strict'
import {near} from '../../skyline.mjs'
import {worlds} from '../../voyage.mjs'
import {earlier,later,wounds,buildings} from './law.mjs'
const count=g=>g.cells.reduce((n,v)=>n+(v?1:0),0),copy=g=>({...g,cells:new Uint8Array(g.cells)}),now=near(worlds[0].key,worlds[0].seed).grid,was=new Uint8Array(now.cells),then=earlier(now,{seed:4}),{low,all}=buildings(now)
const tall=all.reduce((a,b)=>b.top-low>a.top-low&&b.columns.length<900?b:a,{top:low,columns:[]})
const height=(g,b)=>Math.max(...b.columns.map(k=>{const x=k%g.X,z=(k-x)/g.X;for(let y=g.Y-1;y>=0;y--)if(g.cells[g.at(x,y,z)])return y;return 0}))
// Cut right through a building, two blocks high, just over the street.
const cut=(g,b)=>{const c=copy(g);for(const k of b.columns){const x=k%g.X,z=(k-x)/g.X;for(const y of [low+1,low+2])c.cells[g.at(x,y,z)]=0}return c}
test('the earlier town is the same town with fewer blocks: same streets, lower houses, nothing new and nothing in the air',()=>{
  let extra=0;for(let i=0;i<was.length;i++)if(then.cells[i]&&then.cells[i]!==was[i])extra++;assert.equal(extra,0);assert.ok(all.length>5,`${all.length} buildings`)
  assert.ok(count(then)<count(now)*.95);for(const b of all)if(b.top-low>8)assert.ok(height(then,b)<b.top,'a high house was lower then')
  for(let z=0;z<now.Z;z++)for(let x=0;x<now.X;x++)for(let y=0;y<=low;y++)assert.equal(then.cells[now.at(x,y,z)],was[now.at(x,y,z)]);assert.deepEqual(now.cells,was)})
test('nothing broken then, nothing different now, block for block',()=>{const l=later(now,wounds(then,then));assert.deepEqual(l.grid.cells,was);assert.equal(l.fallen,0)})
test('a tower cut through then never stood later: it lies in the street, and no block is made or lost',()=>{const hurt=wounds(then,cut(then,tall)),l=later(now,hurt)
  assert.ok(hurt.length>10);assert.ok(l.fallen>50,`${l.fallen} fell`);assert.equal(count(l.grid),count(now)-hurt.length);assert.equal(l.floating,0);assert.ok(height(l.grid,tall)<low+(tall.top-low)*.6,`${height(l.grid,tall)-low} of ${tall.top-low} high`);assert.deepEqual(now.cells,was)})
test('a house on the other side of town does not notice',()=>{const l=later(now,wounds(then,cut(then,tall))),at=k=>[k%now.X,Math.floor(k/now.X)],mid=at(tall.columns[tall.columns.length>>1]);let far=0
  for(const b of all){if(!b.columns.every(k=>{const [x,z]=at(k);return Math.hypot(x-mid[0],z-mid[1])>45}))continue;far++;for(const k of b.columns){const [x,z]=at(k);for(let y=0;y<now.Y;y++)assert.equal(l.grid.cells[now.at(x,y,z)],was[now.at(x,y,z)])}}assert.ok(far>0,'somebody lives on the other side')})
test('a small hole is a hole and not a ruin',()=>{const c=copy(then),k=tall.columns.find(k=>{const x=k%now.X,z=(k-x)/now.X;return c.cells[now.at(x,low+1,z)]}),x=k%now.X,z=(k-x)/now.X;c.cells[now.at(x,low+1,z)]=0;const l=later(now,wounds(then,c));assert.equal(l.missing,1);assert.equal(height(l.grid,tall),tall.top)})
test('two wounds are the same two wounds in either order, and the same day comes out twice the same',()=>{const other=all.find(b=>b!==tall&&b.top-low>8),a=wounds(then,cut(then,tall)),b=wounds(then,cut(then,other));assert.deepEqual(later(now,[...a,...b]).grid.cells,later(now,[...b,...a]).grid.cells);assert.deepEqual(earlier(now,{seed:4}).cells,then.cells)})
test('it is worked out while a door swings open',()=>{const hurt=wounds(then,cut(then,tall)),t=performance.now();later(now,hurt);const ms=performance.now()-t;console.log(`# later ${ms.toFixed(0)} ms, ${all.length} buildings, tallest ${tall.top-low} blocks on ${tall.columns.length} columns`);assert.ok(ms<900,`${ms} ms`)})

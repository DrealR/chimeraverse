// The town the fight is in: the near blocks that break, the streets beyond, and whose lamps are on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP} from './arena.mjs'
import {near,state,look as far} from './skyline.mjs'
import {worlds} from './voyage.mjs'
import {seats} from './train.mjs'
import {look} from './view.mjs'
import {CELL,X,Z,GRID,paints} from './city.mjs'
import {makeTown,ROUND} from './town.mjs'
const count=g=>g.cells.reduce((n,c)=>n+(c>0),0)
const pen=()=>{const out={cubes:[],glows:[]};return {out,cube:(...v)=>out.cubes.push(v),glow:(...v)=>out.glows.push(v)}}

test('an arena fights in the town it is handed, and still builds the old one by name',()=>{
  const t=near('bell',21),a=arena({seed:21,minds:[true,true],city:t.grid});assert.equal(a.s.grid,t.grid)
  assert.equal(count(arena({seed:4}).s.grid),count(arena({seed:4,city:'four'}).s.grid))
})
test('each world has its own town, and everyone starts in the open',()=>{
  const sizes=new Set
  for(const w of worlds.filter(w=>!w.post)){const t=makeTown(w);sizes.add(count(t.grid))
    for(const fighters of [undefined,seats()]){const a=arena({seed:w.seed,whole:true,city:t.grid,...(fighters?{fighters}:{minds:[true,true]})})
      for(const f of a.s.f)for(let x=-6;x<=6;x+=2)for(let y=-6;y<=6;y+=2)for(let z=-6;z<=6;z+=2){const p=[f.x[0]+x,f.x[1]+y,f.x[2]+z];if(p[1]<0)continue
        assert.equal(t.grid.get(Math.floor(p[0]/CELL+X/2),Math.floor(p[1]/CELL),Math.floor(p[2]/CELL+Z/2)),0,`${w.key}: ${f.name} starts inside a wall at ${p}`)}}}
  assert.equal(sizes.size,3)
})
test('the picture knows every colour the towns are painted with, and no older paint moved',()=>{
  const old=new Set(Object.values(paints))
  for(const [id,v] of Object.entries(far)){assert.ok(+id<GRID,'a wall paint must fit in a cell: '+id);assert.ok(!old.has(+id),'taken by the old city: '+id);assert.deepEqual(look[id],[...v])}
  for(const w of worlds.filter(w=>!w.post))for(const id of new Set(makeTown(w).grid.cells))if(id)assert.ok(look[id],`${w.key} uses paint ${id}, which has no colour`)
})
test('a lamp is on because someone is home, one round after the clock says so',()=>{
  const t=makeTown(worlds[0]),s={grid:t.grid,tick:0,time:0,dirty:new Set()};let changed=0
  for(let i=1;i<=ROUND*40;i++){s.tick=i;s.time=i*STEP;t.tick(s);changed+=s.dirty.size;for(const c of s.dirty)assert.ok(s.grid.cells[c]);s.dirty.clear()}
  assert.ok(changed>50,'in forty seconds some lamps change: '+changed)
  let wrong=0;const settled=h=>state(h.who,s.time)===state(h.who,s.time-ROUND*STEP);for(const h of t.near.homes)if(settled(h))for(const c of h.cells)wrong+=s.grid.cells[c]!==(state(h.who,s.time)==='home'?h.on:h.off)
  assert.equal(wrong,0)
})
test('a broken window stays broken, however long the evening',()=>{
  const t=makeTown(worlds[1]),h=t.near.homes[3];for(const c of h.cells)t.grid.cells[c]=0
  const s={grid:t.grid,tick:0,time:0,dirty:new Set()};for(let i=0;i<ROUND*500;i+=1){s.tick=i;s.time=i*STEP;t.tick(s)}
  for(const c of h.cells)assert.equal(t.grid.cells[c],0)
})
test('two towns told the same ticks are the same town',()=>{
  const run=()=>{const t=makeTown(worlds[2]),s={grid:t.grid,tick:0,time:0,dirty:new Set()};for(let i=1;i<3000;i++){s.tick=i;s.time=i*STEP;t.tick(s)}return Buffer.from(t.grid.cells.buffer).toString('base64')};assert.equal(run(),run())
})
test('in a fight only light pieces are built, and the big ones wait for a quiet moment',()=>{
  const t=makeTown(worlds[0]),all=t.left;t.build(false);assert.equal(t.left,all,'a landmark is too heavy for a fight');for(let i=0;i<4;i++){t.build(true);assert.equal(t.left,all-i-1,'one landmark at a time')}
  t.build(false);assert.ok(all-t.left>5&&all-t.left<=12);let n=0;while(t.left&&n++<2000)t.build(false);assert.equal(t.left,0)
})
test('the streets beyond are drawn for this eye, with people at work, and never past the limit',()=>{
  for(const phone of [false,true])for(const w of worlds.filter(w=>!w.post)){const t=makeTown(w,{phone}),v=pen();while(t.left)t.build(true)
    t.draw(v,{eye:[30,12,30],f:[-.6,.05,-.8],fov:1.1,aspect:1.7,time:20,bodies:[]});assert.ok(v.out.cubes.length>100);assert.ok(v.out.cubes.length<=(phone?4500:9000));assert.ok(v.out.glows.length<=(phone?700:1600))
    for(const c of v.out.cubes)assert.ok(look[c[8]],'no colour for '+c[8])}
})
test('someone near a fighter goes indoors',()=>{
  const t=makeTown(worlds[0]);while(t.left)t.build(true);const at=t.sky.hands(20)[0].at,seen=b=>{const v=pen();return t.draw(v,{eye:[at[0]+12,8,at[2]+12],f:null,fov:1.1,aspect:1.7,time:20,bodies:b}).life};assert.ok(seen([])>seen([[at[0],at[1]+3,at[2]]]))
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {near,landmarks} from './skyline.mjs'
import {worlds} from './voyage.mjs'
import {CELL,X,Y,Z} from './city.mjs'
import {groundOf} from './climb.mjs'
import {SQUARE,paving} from './square.mjs'
import {furnish} from './things.mjs'
const keys=['spark','lantern','bell'],seedOf=k=>worlds.find(w=>w.key===k).seed,towns=keys.flatMap(k=>[seedOf(k),7,2026].map(seed=>({k,seed,g:near(k,seed).grid}))),mid=(x,z)=>Math.hypot(x+.5-X/2,z+.5-Z/2)
test('the square is whole: floor from the water in the middle to the rim, and nothing stands on it',()=>{
  for(const {k,seed,g} of towns)for(let z=0;z<Z;z++)for(let x=0;x<X;x++){const d=mid(x,z);if(d>=20)continue;if(d<SQUARE.pool)assert.equal(g.get(x,0,z),0,`${k} ${seed}: water in the middle`);else if(d<SQUARE.out)assert.ok(g.get(x,0,z),`${k} ${seed}: a hole at ${x},${z}`);for(let y=1;y<Y;y++)assert.equal(g.get(x,y,z),0)}
})
test('from the square you walk to all four landmarks: every quay reaches it',()=>{
  for(const {k,seed,g} of towns){const land=groundOf(g,{X,Y,Z}),from=Math.floor(X/2)+9+Math.floor(Z/2)*X,f=land.flood(from);assert.ok(land.dry[from])
    for(const m of landmarks[k]){const [a,c]=m.toward;let least=1e9;for(let i=0;i<X*Z;i++)if(f.d[i]>=0){const u=i%X+.5-X/2,v=(i/X|0)+.5-Z/2,s=u*a+v*c,o=Math.abs(u*c-v*a);if(s>30&&s<36&&o<m.open+3)least=Math.min(least,f.d[i])}assert.ok(least<90,`${k} ${seed} ${m.key}: ${least} steps`)}}
})
test('a row of single lights leads to every street',()=>{
  for(const k of keys){const g=near(k,seedOf(k)).grid,m0=landmarks[k][0].toward,light=paving(k,m0[0]*SQUARE.lights[0],m0[1]*SQUARE.lights[0],landmarks[k]),lit=[]
    for(let z=0;z<Z;z++)for(let x=0;x<X;x++)if(mid(x,z)<SQUARE.out-1&&g.get(x,0,z)===light)lit.push([x+.5-X/2,z+.5-Z/2]);assert.equal(lit.length,landmarks[k].length*SQUARE.lights.length,`${k}: ${lit.length} lights`)
    for(const m of landmarks[k]){const [a,c]=m.toward;assert.equal(lit.filter(([u,v])=>u*a+v*c>0&&Math.abs(u*c-v*a)<.8).length,SQUARE.lights.length,`${k} ${m.key}`)}
    for(const p of lit)for(const q of lit)if(p!==q)assert.ok(Math.abs(p[0]-q[0])>1||Math.abs(p[1]-q[1])>1,`${k}: two lights touch`)}
  assert.equal(paving('nowhere',9,0,[]),0)
})
test('the same town every time',()=>{for(const {k,seed,g} of towns.slice(0,2)){const b=near(k,seed).grid;assert.ok(g.cells.every((v,i)=>v===b.cells[i]))}})
test('nothing is parked in the middle of the square, and every bus, car and cart still stands somewhere near',()=>{
  for(const {k,seed} of towns){const g=near(k,seed).grid,list=furnish(g,seed);const of=q=>list.filter(t=>t.kind===q).length;assert.deepEqual([of('bus'),of('car'),of('cart')],[5,14,8],`${k} ${seed}`);for(const t of list)for(const c of t.cells){const x=c.i%X,z=Math.floor(c.i/X)%Z;assert.ok(mid(x,z)>=SQUARE.free-1,`${k} ${seed}: a ${t.kind} at ${x},${z}`)}
    assert.ok(list.some(t=>Math.hypot(t.at[0],t.at[2])<60),`${k} ${seed}: something to throw close by`)}
})

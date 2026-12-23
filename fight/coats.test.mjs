// One table of paint for everything on screen: the walls, the far town, the cast. A number belongs to one thing.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as C from './city.mjs'
import {look,makeView,makePuppet} from './view.mjs'
import {look as more,landmarks,model,near} from './skyline.mjs'
import {cast} from './train.mjs'
import * as F from './figure.mjs'
import {arena,wear} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {fakeGL} from './fakepage.mjs'

const book=()=>{const owner=new Map();return {owner,claim(id,who){const had=owner.get(id);assert.ok(had===undefined||had===who,`paint ${id} is ${had} and ${who} at once`);owner.set(id,who)}}}
const worn=(puppet,view={})=>{const ids=new Set(),f=arena({seed:1}).s.f[0];for(const guard of [-1,.1])for(let k=0;k<20;k++)puppet.draw({...view,cube:(...a)=>ids.add(a[8]),glow(){},shell(){}},{...f,guard},f.x,{dt:1/60,time:k/60,glowing:.5,alarm:.5});return ids}
const figures=[0,1].map(i=>[['Aster','Oro'][i],F.makePuppet(i,wear())]),cities=Object.fromEntries(['spark','lantern','bell'].map(k=>[k,near(k,worlds.find(w=>w.key===k).seed).grid]))
// Every number as it is really used: by a wall, by the town beyond, by a body.
function census(){
  const {owner,claim}=book();for(const [n,id] of Object.entries(C.paints))claim(id,'the city’s '+n)
  for(const id of Object.keys(more))claim(+id,'far paint '+id)
  for(const c of cast)for(const id of new Set([...c.paint,...worn(makePuppet(0,wear(),c))]))claim(id,c.name)
  for(const i of [0,1])for(const id of [...makePuppet(i,wear()).paint,...worn(makePuppet(i,wear()))])claim(id,['Aster','Oro'][i])
  for(const [who,p] of figures)for(const id of worn(p,{look:new Proxy({},{get:()=>true})}))claim(id,who)
  claim(C.coats.eyes.plate,'everybody’s eyes');return owner} // play.mjs lays one dark plate behind the eyes of whoever is wearing the body

test('no number is two paints, whoever uses it: the walls, the far town and everyone in the cast',()=>{
  const owner=census(),all={...look,...more};for(const id of Object.keys(all))assert.ok(owner.has(+id),`paint ${id} is nobody’s`)
  for(const c of cast)assert.equal(new Set(c.paint).size,c.paint.length,c.name)
  for(const [key,g] of Object.entries(cities))for(const id of new Set(g.cells))if(id)assert.ok(all[id]&&owner.has(id),`${key} has a wall of ${id}`)
  for(const [key,l] of Object.entries(landmarks))l.forEach((m,i)=>{for(const c of model(key,i,0))assert.ok(all[c.id]&&owner.has(c.id),`${m.key} is drawn in ${c.id}`)})
  const text=readFileSync(new URL('./skyline.mjs',import.meta.url),'utf8'),table=text.slice(text.indexOf('export const look='),text.indexOf('// --- landmarks'));assert.equal([...table.matchAll(/[\w\]]:\[/g)].length,Object.keys(more).length,'a far paint is written twice')
})
test('walls end where a cell’s number ends, bodies begin there, and the picture’s table has room for all of them',()=>{
  const {GRID,PAINTS,coats}=C;for(const id of [...Object.values(C.paints),...Object.keys(more).map(Number)])assert.ok(id>0&&id<GRID,`wall ${id}`)
  for(const g of Object.values(cities))assert.ok(g.cells.every(id=>id<GRID));const mine=Object.values(coats).flatMap(c=>Object.values(c));assert.equal(new Set(mine).size,mine.length);for(const id of mine)assert.ok(id>=GRID&&id<PAINTS,`coat ${id}`)
  for(const [id,who] of census())if(mine.includes(id))assert.ok(!/^(the city|far)/.test(who),`${who} wears ${id}`);else assert.ok(id<GRID,`${who} wears ${id}, which is in no coat`)
})
test('the picture’s table says of every number exactly what the list of looks says',()=>{
  const {PAINTS}=C,sent=[],{gl}=fakeGL();gl.texImage2D=(...a)=>{if(a[8] instanceof Float32Array&&a[3]===PAINTS)sent.push(a)};makeView({getContext:()=>gl,clientWidth:640,clientHeight:360,width:640,height:360})
  assert.equal(sent.length,1);const [,,,w,h,,,,d]=sent[0];assert.deepEqual([w,h,d.length],[PAINTS,2,PAINTS*8]);for(let id=0;id<PAINTS;id++)for(const row of [0,1])assert.deepEqual([...d.slice((id+row*PAINTS)*4,(id+row*PAINTS)*4+4)],[...new Float32Array(look[id]?.slice(row*4,row*4+4)??4)],`paint ${id}, row ${row}`)
})

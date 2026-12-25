import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {CITY,LATE,placeOf,makeDoor,fresh} from './enter.mjs'
const games=JSON.parse(readFileSync(new URL('./games.json',import.meta.url),'utf8')),city={name:'Chimeraverse',how:'fight',at:CITY},at=u=>placeOf('http://127.0.0.1:8080/'+u,games,city)
test('a press before the city is there is kept, and goes through once',()=>{
  const d=makeDoor();assert.equal(d.tick({ready:true}),null);d.press(2);d.press(0);assert.equal(d.by,2)
  assert.equal(d.tick({ready:false,dt:.1}),null);assert.equal(d.tick({ready:true}),'down');assert.equal(d.tick({ready:true}),null)
  assert.equal(d.tick({done:true}),'in');assert.equal(d.phase,'in');d.press();assert.equal(d.tick({ready:true}),null);d.up();assert.equal(d.wants,false)
})
test('a city that never comes does not keep anybody at the door',()=>{const d=makeDoor();d.press();let t=0;while(!d.tick({ready:false,dt:.1})&&t<999)t+=.1;assert.ok(Math.abs(t-LATE)<1,`${t}`)})
test('every place is known by its address, and what stands in the city is the city',()=>{
  for(const u of ['fight/index.html?enter','fight/','fight/index.html?you=deji&rival=wizard'])assert.equal(at(u),city,u)
  assert.equal(at('fight/index.html?family=side&you=deji').name,'Side by side');assert.equal(at('fight/who.html?you=deji').name,'Choose who you are');assert.equal(at('two/').name,'Two players');assert.equal(at('settle/index.html?type&near=48').how,'crowd')
  for(const u of ['fight/index.html?crowd=10&each','fight/index.html?pad=check']){const g=at(u);assert.notEqual(g,city,u);assert.equal(g.how,'fight')}
  assert.equal(at('world/index.html'),null)
})
test('a button is a press once, on any controller, and not when it was down before',()=>{
  const was=new Map(),pad=(index,...down)=>({connected:true,index,buttons:Array.from({length:18},(_,i)=>({pressed:down.includes(i)}))})
  assert.deepEqual(fresh(was,[pad(0,8,9)]).map(n=>n.button),[8,9]);assert.deepEqual(fresh(was,[pad(0,8,9)]),[]);assert.deepEqual(fresh(was,[pad(0),null,pad(2,17)]),[{pad:2,button:17,way:false}])
  assert.equal(fresh(was,[pad(0,13),null,pad(2,17)])[0].way,true);fresh(was,[null]);assert.equal(fresh(was,[pad(0,13)]).length,1)
})

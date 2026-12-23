// The slider from blocks to real, on the live page in a pretend browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../../fight/fakepage.mjs'
import {makeDial} from './turn.mjs'
import {TOP} from './dial.mjs'
const on=async(o,f)=>{const page=openPage();try{const told=[],view={setDial:x=>told.push(x),setRain:mm=>told.push('rain '+mm)};let now=view;await f({page,told,dial:makeDial({view:()=>now,...o}),lose:()=>{now={}},back:()=>{now=view}})}finally{page.close()}}
const move=(s,v)=>{s.value=String(v);s.dispatchEvent(new Event('input'))}
const key=(page,k,more={})=>{const e=new Event('keydown');Object.assign(e,{key:k,...more});Object.defineProperty(e,'target',{value:more.on??page.doc.body});page.world.dispatchEvent(e)}

test('it stands on the page with its name, at the top unless the address says where',()=>on({rung:null},({page,dial,told})=>{
  assert.equal(dial.box.parentNode,page.get('stage'));assert.equal(+dial.slide.value,TOP);assert.equal(dial.name.textContent,'Seamless');dial.meet();assert.deepEqual(told,[TOP,'rain 0'])
}))
test('moving it turns the picture and says the rung aloud',()=>on({rung:2.2,rain:true},({dial,told})=>{
  dial.meet();assert.deepEqual(told.splice(0),[2.2,'rain 25']);move(dial.slide,3);assert.deepEqual(told,[3]);assert.equal(dial.name.textContent,'Matter');assert.equal(dial.slide.attrs['aria-valuetext'],'Matter')
}))
test('[ and ] step to the next whole rung and stop at both ends, but not while somebody types',()=>on({rung:.5},({page,dial,told})=>{
  key(page,']');key(page,'[');key(page,'[');assert.deepEqual(told,[1,0,0]);told.length=0;for(let i=0;i<9;i++)key(page,']');assert.equal(told.at(-1),TOP)
  told.length=0;key(page,'[',{ctrlKey:true});key(page,'[',{on:{closest:()=>({})}});assert.deepEqual(told,[])
}))
test('while the card is away it says nothing, and tells the new picture everything',()=>on({rung:4},({dial,told,lose,back})=>{
  lose();move(dial.slide,5);dial.wet.checked=true;dial.wet.dispatchEvent(new Event('change'));assert.deepEqual(told,[]);back();dial.meet();assert.deepEqual(told,[5,'rain 25'])
}))

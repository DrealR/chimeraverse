// The chair nobody took. A pretend page and a pretend clock: when does the computer sit down, and when does it get up again?
import test from 'node:test'
import assert from 'node:assert/strict'
let t=0,real=[];const page={chairs:[null,null],state:'menu',match:null,demo:false}
Object.defineProperty(globalThis,'navigator',{configurable:true,value:{getGamepads:()=>real}})
Object.defineProperty(performance,'now',{configurable:true,value:()=>t*1000})
globalThis.CHIMERA_TWO=page
await import('./seat.mjs')
const look=()=>navigator.getGamepads()[7],pressed=g=>g.buttons.some(b=>b?.pressed||b?.value>.35)
const start=()=>{t+=100;page.chairs=[null,null];page.state='menu';page.match=null;real=[];look()}
test('it waits five seconds beside one person, and never sits in an empty room',()=>{
  start();t+=60;assert.equal(look(),null,'nobody is here, so it stays away')
  page.chairs=['keys:left',null];assert.equal(look(),null);t+=4.9;assert.equal(look(),null,'not yet');t+=.2;assert.ok(look()?.connected,'now it comes')
  let press=false;for(let k=0;k<10;k++){t+=.2;press||=pressed(look())}assert.ok(press,'and presses a button, which is how anybody sits down')
})
test('once it sits, it keeps its hands still until the fight has begun',()=>{
  start();page.chairs=['keys:left','pad:7'];for(const state of ['menu','pause','over']){page.state=state;for(let k=0;k<20;k++){t+=.1;const g=look();assert.ok(g?.connected);assert.ok(!pressed(g),state)}}
})
test('a second person has the chair, by controller or by keyboard',()=>{
  start();page.chairs=['keys:left','pad:7'];assert.ok(look());page.chairs=['keys:left','keys:right'];assert.equal(look(),null,'the chair is taken')
  start();page.chairs=['pad:0','pad:7'];real=[{connected:true,index:0},{connected:true,index:1}];assert.equal(look(),null,'two controllers are here')
})
test('a real controller in that place is left alone',()=>{const mine={connected:true,index:7};real=[null,null,null,null,null,null,null,mine];assert.equal(look(),mine)})
test('the wait starts again when a second real controller leaves',()=>{
  start();page.chairs=['pad:0',null];real=[{connected:true,index:0}]
  assert.equal(look(),null);t+=4.9
  real.push({connected:true,index:1});assert.equal(look(),null)
  t+=1;real.pop();assert.equal(look(),null)
  t+=4.9;assert.equal(look(),null);t+=.2;assert.ok(look()?.connected)
})
test('a real controller in seat seven cannot trigger the computer player',()=>{
  start();const mine={connected:true,index:7}
  real=Array(7).fill(null).concat(mine)
  page.chairs=['keys:left','pad:7'];page.state='fight'
  page.match={phase:'fight',get s(){throw Error('The real player owns this seat')}}
  assert.equal(look(),mine)
  real=[];page.chairs=['keys:left',null]
  assert.equal(look(),null)
})

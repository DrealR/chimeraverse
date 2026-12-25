// The real page with a fight in it where somebody is close to waking: the bolts are drawn, and the fight goes on.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
const rest=()=>new Promise(setImmediate)
async function until(page,over,most=9000){for(let n=0;n<most;n++){if(over())return n;page.turn();if(n%8===0)await rest()}assert.fail('it never came')}
test('somebody close to waking: black bolts in the picture, and nothing asked of it when they are gone',async()=>{
  const page=openPage({float:true,byHand:true});let there=false;import('./play.mjs?verge').then(()=>there=true);while(!there){page.turn();await rest()}
  chimera.hold(true);assert.equal(await chimera.finish(),true)
  const s=chimera.arena.s;assert.ok(s.verge,'the law is on in the page')
  const say=type=>s.events.push({type,tick:s.tick,at:[...s.f[0].x],by:0,to:1,seed:4711,close:180,pushed:[1],energy:0,hops:3})
  const draw=()=>(chimera.view.old??chimera.view).verge
  let seen=0;for(let i=0;i<240&&!seen;i++){for(const q of s.verge.f)Object.assign(q,{poured:90,rises:6,whole:(q.whole||100)*4});chimera.run(1/30);chimera.one(1/60);if(typeof draw()==='function')seen++}
  assert.ok(seen,'no bolt in eight seconds of somebody close to waking')
})

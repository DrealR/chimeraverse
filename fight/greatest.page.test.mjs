// The real page: a hit that decides, drawn in ink, and gone again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {greatest} from './greatest.mjs'
const rest=()=>new Promise(setImmediate)
test('the greatest hit goes through the page: ink, then colour, then nothing left of it',async()=>{
  const page=openPage({float:true,byHand:true});let there=false;import('./play.mjs?ink').then(()=>there=true);while(!there){page.turn();await rest()}
  chimera.hold(true);assert.equal(await chimera.finish(),true);const s=chimera.arena.s,hook=()=>(chimera.view.old??chimera.view).brush;assert.ok(s.ink,'the law is on in the page')
  for(let i=0;i<6;i++)chimera.one(1/60)
  let seen=0;const mine=s.f[0],wait=()=>{for(let i=0;i<60*60&&!seen;i++){s.ink.last=-1e6;chimera.run(1/30);chimera.one(1/60);if(hook())seen++}};wait();assert.ok(seen,'no hit that decides in two minutes of fighting')
  for(let i=0;i<90;i++){s.ink.last=s.ink.tick;chimera.one(1/60)}assert.equal(hook()??null,null);page.close();assert.ok(mine&&greatest)
})

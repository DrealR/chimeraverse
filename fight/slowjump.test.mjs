import test from 'node:test'
import assert from 'node:assert/strict'
import {makePad} from './pad.mjs'
import {AT,COUNT} from './padmap.mjs'
const pad=(down=[],axes=[0,0,0,0])=>({connected:true,index:0,timestamp:0,mapping:'standard',id:'',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:down.includes(i),value:+down.includes(i)}))})
// On the ground, where ✕ is a jump. The first press only wakes the controller. How long one short tap after it pushes, in seconds of the fight, when the fight goes at this pace.
function push(button,pace,of){const p=makePad(),dt=1/60;p.pace=pace;p.over(false,false,0);for(let i=0;i<40;i++)p.read([pad(i<4?[AT.square]:[])],true,dt);let t=0;for(let i=0;i<240;i++){const g=p.read([pad(i<4?[button]:[])],true,dt);if(of(g))t+=dt*pace}return t}
test('a tap on jump and a tap on dodge push for as long in a slow fight as in a quick one',()=>{
  for(const [button,of] of [[AT.cross,g=>g.rise>0],[AT.circle,g=>Math.hypot(g.x,g.y)>0]]){const full=push(button,1,of);assert.ok(full>.08,`${full}`);for(const pace of [.25,.45,.8])assert.ok(Math.abs(push(button,pace,of)-full)<=1/60+1e-9,`at ${pace}: ${push(button,pace,of).toFixed(3)} for ${full.toFixed(3)}`)}
})

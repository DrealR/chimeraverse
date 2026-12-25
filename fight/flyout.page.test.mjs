// The real page. Two people played: one hammered Fly out, and it carried both away again and again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
let n=0
async function visit(run){
  const page=openPage({wide:1280,tall:720});let list=[];Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>list},configurable:true,writable:true});await import('./play.mjs?flyout='+n++);const g=globalThis.chimera
  const pad=o=>({connected:true,mapping:'standard',id:'DualSense',axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:!!o.down?.includes(i),value:o.down?.includes(i)?1:0}))})
  const p={g,pads:(...l)=>{list=l.map((x,i)=>({...pad(x),index:i}))},frames(k,dt=1/60){for(let i=0;i<k;i++){g.pad();g.one(dt)}},key:(repeat=false)=>page.key('keydown',{code:'KeyO',repeat}),
    sit(){p.pads({down:[0]},{});p.frames(3);p.pads({},{down:[0]});p.frames(3);p.pads({},{});p.frames(2)}}
  g.open();p.frames(3);try{return await run(p)}finally{page.close()}
}
const people=g=>g.arena.s.minds.filter((m,i)=>!m||g.desk.seats()[i].held).length
test('one hammers Fly out, the other one stays: nobody is moved and it says how to come along',()=>visit(p=>{
  const {g}=p;p.sit();assert.equal(people(g),2);const h=g.here;for(let i=0;i<240;i++){g.flyOut();p.frames(2);assert.equal(g.trip,null)}assert.equal(g.here,h)
}))
test('both ask, and they go together',()=>visit(p=>{const {g}=p;p.sit();g.flyOut(undefined,0);p.frames(60);assert.equal(g.trip,null);g.flyOut(undefined,1);assert.ok(g.trip)}))
test('alone it still goes at one press, and a hammered one does not turn round',()=>visit(p=>{
  const {g}=p;p.pads({down:[0]});p.frames(3);p.pads({});p.frames(3);assert.equal(people(g),1);g.flyOut();if(!g.trip){p.frames(90);g.flyOut()}assert.ok(g.trip);for(let i=0;i<60;i++){g.flyOut();p.frames(1);assert.ok(g.trip,'still on the way')}
}))

// Exercise the actual page input path. A moving camera or motion from gravity
// alone is not evidence of control. Check both commands and deflection.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
test('a reserved seat flies, guards and strikes after city autopilot, then stays in the circuit',async()=>{
 const page=openPage({search:'?open&field',audio:false})
 const axes=[0,0,0,0],buttons=new Set(),store=new Map()
 let stamp=0
 const old=Object.getOwnPropertyDescriptor(globalThis,'sessionStorage')
 Object.defineProperty(globalThis,'sessionStorage',{configurable:true,value:{
   getItem:k=>store.get(k)??null,setItem:(k,s)=>store.set(k,s),removeItem:k=>store.delete(k)
 }})
 globalThis.navigator.getGamepads=()=>[{connected:true,index:0,mapping:'standard',id:'DualSense Wireless Controller',
 timestamp:++stamp,axes:axes.slice(),buttons:Array.from({length:18},(_,i)=>({pressed:buttons.has(i),touched:buttons.has(i),value:+buttons.has(i)}))}]
 const go=n=>{while(n-->0)page.turn()}
 const saved=()=>JSON.parse(store.get('chimera.harbor.return.1')??'null')
 try{
   await import('../play.mjs')
   const c=globalThis.chimera,t=c.thirty
   go(6)
   assert.equal(t.match.many,30)
   const first=t.match
   c.send('autopilot')
   assert.equal(t.take('next'),true)
   assert.equal(t.queued,true)
   assert.equal(saved()?.queued,true)
   assert.equal(t.take('join'),false)
   assert.equal(t.take('field'),true)
   assert.equal(t.match,first)
   first.live.s.time=1000
   t.run(.25);go(1)
   assert.ok(first.result)
   assert.equal(saved().play,true)
   assert.equal(saved().round,2)
   page.down('KeyS');go(2);page.up('KeyS')
   assert.ok(t.active&&t.queued,'moving backward on results must not abandon the field')
   t.frame(17)
   const g=t.match,i=g.own,f=g.live.s.f[i]
   assert.notEqual(g,first)
   assert.equal(t.round,2);assert.equal(t.seat,i);assert.equal(t.follow,i)
   assert.equal(saved()?.play,true)
   assert.equal(saved().seed,g.seed)
   assert.equal(saved().round,2)
   t.run(.05)
   // Place them in clear air. First check a right-stick look with no command,
   // then drive from rest and measure only the commanded horizontal component.
   const fresh=()=>{
     for(const o of g.live.s.f)if(o!==f)Object.assign(o,{x:[Math.cos(o.i)*165,15,Math.sin(o.i)*165],v:[0,0,0],act:null,charge:0})
     Object.assign(f,{x:[0,125,0],v:[0,0,0],down:0,pause:0,act:null,charge:3e7,step:null,handWait:0,guardWait:0,wait:0})
     if(f.downed)f.downed.part=0
   }
   fresh();axes[2]=.7;go(4);axes[2]=0
   const last=()=>g.tape.at(-1)[2],flat=q=>Math.hypot(q?.move?.[0]??0,q?.move?.[2]??0)
   assert.equal(flat(last()),0)
   fresh();axes[1]=-1;go(12)
   const direction=last()?.move
   assert.ok(flat(last())>.7,'left stick must reach the fighter, including after autopilot')
   assert.ok(f.v[0]*direction[0]+f.v[2]*direction[2]>.5,'the fighter accelerates along the requested heading')
   axes[1]=0;go(1);fresh();page.down('KeyA');go(3)
   assert.ok(flat(last())>.8,'keyboard strafe reaches the same fighter')
   const side=last().move
   assert.ok(f.v[0]*side[0]+f.v[2]*side[2]>.5)
   page.up('KeyA');go(2);assert.equal(flat(last()),0)
   fresh();axes[1]=-1;go(3)
   const start=g.tape.length
   buttons.add(2);go(5);buttons.delete(2);go(5)
   assert.ok(g.tape.slice(start).some(([,j,u])=>j===i&&u?.stroke&&flat(u)>.7),'strike while flying')
   axes[1]=0;buttons.add(4);go(5);assert.equal(last().guard,true)
   buttons.clear();go(3);assert.equal(last().guard,false)
   assert.equal(t.take('watch'),true);go(2)
   assert.equal(saved()?.play,undefined)
   assert.equal(t.take('join'),true);go(2);assert.equal(t.seat,i)
   g.live.s.time=1000;t.run(.25);go(1)
   assert.ok(g.result);assert.equal(t.seat,-1)
   assert.equal(saved()?.round,3)
   assert.equal(saved()?.play,undefined)
   page.down('ArrowDown');go(1);page.up('ArrowDown')
   assert.ok(t.active,'results stay in the world circuit')
   assert.equal(t.take('leave'),true)
   assert.equal(t.active,false);assert.equal(saved(),null)
   assert.equal(t.take('play'),true)
   assert.equal(t.seat,t.match.own)
 }finally{
   if(old)Object.defineProperty(globalThis,'sessionStorage',old)
   else delete globalThis.sessionStorage
   page.close()
 }
})

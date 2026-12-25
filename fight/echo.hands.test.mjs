// The button of Again, on the real page and the real controller table: a tap is what it was, holding it lets your echo out.
import assert from 'node:assert/strict';import test,{after} from 'node:test'
import {makePad} from './pad.mjs'
import {LAYOUT,SETS,MOVES,holding,AT,N} from './padmap.mjs'
import {GRAIN,sum} from './seconds.mjs'
import {openPage} from './fakepage.mjs'
const g=(axes=[0,0,0,0],...down)=>({connected:true,axes,buttons:Array.from({length:18},(_,i)=>({pressed:down.includes(i)}))})
test('on a controller: L2 and Cross in the third three say Again once, and late for as long as Cross is down',()=>{
  const p=makePad();p.layout=holding(LAYOUT,SETS[2]);p.read([g()],true);for(let n=0;n<20;n++)assert.ok(!p.read([g([0,0,0,0],AT.l2)],true).late)
  const l=Array.from({length:40},()=>p.read([g([0,0,0,0],AT.l2,AT.cross)],true));assert.equal(l.filter(o=>o.power==='again').length,1);assert.ok(l.every(o=>o.late===true));assert.ok(!p.read([g([0,0,0,0],AT.l2)],true).late)
  const q=makePad();q.read([g()],true);assert.ok(!q.read([g([0,0,0,0],AT.l2,AT.cross)],true).late,'in another three it is another power');assert.match(MOVES[N.again].does,/[Hh]old/,'the list of moves says so');assert.ok(MOVES[N.again].does.length<76)
})
// One page for all of it: opening one costs more than the whole fight on it.
let page=null,C=null;const said=[],key=(type,code='KeyL',repeat=false)=>{const e=new Event(type,{cancelable:true});Object.assign(e,{code,key:code.slice(3).toLowerCase(),repeat});Object.defineProperty(e,'target',{value:page.doc.body});page.world.dispatchEvent(e)}
// One step of the law in each picture, because `events` holds only the last step's. The other one is kept where nobody is struck.
const frames=k=>{for(let i=0;i<k;i++){C.pad();C.one(1/120);const s=C.arena.s,f=s.f[C.me],o=s.f[1-C.me];o.x=[f.x[0],f.x[1]+20,f.x[2]+48];o.v=[0,0,0];o.p=[0,0,0];for(const e of s.events)if(e.type==='again')said.push({...e})}}
async function fresh({seconds=8,light=4e7}={}){
  if(!page){page=openPage({wide:1280,tall:720});Object.defineProperty(globalThis,'navigator',{value:{getGamepads:()=>[]},configurable:true,writable:true});await import('./play.mjs?echo');await new Promise(f=>setTimeout(f,30));C=globalThis.chimera;C.open();for(let i=0;i<900&&C.arena.s.phase!=='fight';i++)frames(1);key('keydown','KeyD')}
  const s=C.arena.s,i=C.me,b=s.tempo.secs,q=s.tempo.st[i];key('keyup');frames(480);if(q.late)C.arena.clock().clear?.();s.f[i].charge=light;for(let k=0;k<s.f.length*(s.f.length+1);k++)b.lent[k]=0;b.hand.fill(0);b.own.fill(0);b.loose=b.wall=0;if(seconds){b.hand[i]=seconds*GRAIN;b.lent[(1-i)*s.f.length+i]=seconds*GRAIN;b.own[1-i]=-seconds*GRAIN}
  q.again=0;q.a=0;q.echo=null;said.length=0;return {s,i,q,b}
}
after(()=>page?.close())
test('on the keys: with no light in you your echo still steps out, because it stands on seconds, and nothing waits to go off later',async()=>{
  const {s,i,q,b}=await fresh({light:0});const whole=sum(b);key('keydown');key('keydown','KeyL',true);frames(40);assert.ok(q.late,'it is out');key('keyup');frames(8);s.f[i].charge=4e7;frames(80);assert.equal(q.again,0,'you did not go anywhere');assert.ok(said.some(e=>e.part==='late'));assert.equal(sum(b),whole)
})
test('hold L for half a second and it runs three seconds late; tap L and you are where it is',async()=>{
  const {q,b}=await fresh();const whole=sum(b);key('keydown');frames(72);assert.equal(q.late?.d,3);key('keyup');frames(60);assert.ok(q.late);assert.equal(q.again,0)
  key('keydown');frames(6);key('keyup');frames(30);assert.equal(q.late,null);const e=said.find(e=>e.part==='back');assert.ok(e,'back to where it was: '+said.map(e=>e.part));assert.ok(Math.abs(e.long-3)<.1);assert.equal(sum(b),whole)
})
test('with no seconds in your hand L is what it was: at once, three seconds',async()=>{const {q}=await fresh({seconds:0});key('keydown');frames(6);const e=said.find(e=>e.part==='back');assert.ok(e,'said: '+said.map(e=>e.part));assert.ok(Math.abs(e.long-3)<.1);frames(60);key('keyup');assert.equal(q.late,null)})

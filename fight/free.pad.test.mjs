// The open world played with a controller and nothing else, button by button.   node --test free.pad.test.mjs
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {openPage} from './fakepage.mjs'
const here=existsSync(new URL('./padroom.mjs',import.meta.url)),skip=here?false:'the controller block is not here'
const X=0,O=1,SQUARE=2,TRIANGLE=3,L1=4,L3=10,DOWN=13,RIGHT=15
let axes=[0,0,0,0],on=new Set,C,s,W
if(here){
  const page=openPage({search:'?open',touch:false,wide:1280,tall:720})
  globalThis.navigator.getGamepads=()=>[{connected:true,mapping:'standard',index:0,id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes,buttons:Array.from({length:18},(_,i)=>({pressed:on.has(i),value:on.has(i)?1:0}))}]
  await import('./play.mjs');C=globalThis.chimera;s=()=>C.arena.s;W=()=>s().climb
}
const me=()=>s().f[0],foe=()=>s().f[1],len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,i)=>v-b[i]),seen=[]
let heard=null
const listen=()=>{const A=C.arena;if(A===heard)return;heard=A;const law=A.step;A.step=x=>{const r=law(x);for(const e of A.s.events)seen.push({...e});return r}} // the law may take more than one step in a frame
const frames=(n,f)=>{for(let i=0;i<n;i++){listen();f?.(i);C.pad();C.one(1/60)}}
const hold=(buttons,n,stick=[0,0],f)=>{buttons.forEach(b=>on.add(b));axes=[...stick,0,0];frames(n,f);buttons.forEach(b=>on.delete(b));axes=[0,0,0,0];frames(1)}
const tap=(b,stick)=>hold([b],4,stick)
test('it opens standing, and the left stick walks',{skip},()=>{
  frames(5);assert.equal(W().mood,'calm');assert.equal(W().mode[0],'ground');assert.ok(len(me().v)<.5);const x=[...me().x];hold([],20,[0,-1]);assert.ok(len(sub(me().x,x))>2,`${len(sub(me().x,x))} m in a third of a second`);frames(30);assert.ok(len(me().v)<.5,'and stops')
})
test('cross jumps at once and you land where you meant to',{skip},()=>{seen.length=0;const y=me().x[1];let top=0;hold([X],4,[0,0],()=>{top=Math.max(top,me().x[1])});frames(60,()=>{top=Math.max(top,me().x[1])});assert.equal(seen.filter(e=>e.type==='leap').length,1);assert.ok(top>y+1.2,`${top-y} m`);assert.equal(W().mode[0],'ground')})
test('square is a chain of three, and it does not come twice from one press',{skip},()=>{
  const f=me();foe().x=[f.x[0]+f.face[0]*2.6,f.x[1],f.x[2]+f.face[2]*2.6];foe().p=[0,0,0];seen.length=0
  tap(SQUARE);frames(6);tap(SQUARE);frames(6);tap(SQUARE);frames(30);const mine=seen.filter(e=>e.type==='fist'&&e.by===0).map(e=>e.fist);assert.equal(mine.length,3,String(mine));assert.equal(W().mood,'fight','a blow that lands starts it')
})
test('the arrow to the right ends the fight, the one down gives you everything',{skip},()=>{hold([RIGHT],40);assert.equal(W().mood,'calm');hold([DOWN],60);assert.equal(W().atoms[0],12);assert.ok(W().wings[0]);assert.equal(W().mood,'calm')})
test('hold cross and you rise, above the town and into the thin air. Let go up there and you fall, to where your wings hold you; cross takes you up again',{skip},()=>{
  frames(30);for(let i=0;i<60&&W().high<520;i++)hold([X],20);assert.equal(W().mode[0],'air');assert.ok(W().high>500,`${W().high} m up`);frames(700);const at=[...me().x],h=W().high;assert.ok(h<415&&h>150,h+' m up, where the wings hold');frames(600);assert.ok(len(sub(me().x,at))<2,`drifted ${len(sub(me().x,at))} m in ten seconds`);assert.ok(Math.abs(W().high-h)<2);for(let i=0;i<60&&W().high<520;i++)hold([X],20);assert.ok(W().high>500,'and up again');assert.equal(C.trip,null);assert.equal(C.here,0)
})
test('fight up there and stay up there',{skip},()=>{
  const h=W().high;hold([RIGHT],40);assert.equal(W().mood,'fight');assert.ok(len(sub(foe().x,me().x))<200,'they came up');seen.length=0
  for(let i=0;i<40;i++){tap(i%4===3?TRIANGLE:SQUARE);frames(20)}
  assert.ok(seen.some(e=>['hit','clash','soak','spring'].includes(e.type)),'blows met');assert.ok(W().high>h*.5,`from ${h} to ${W().high} m`);assert.equal(C.trip,null);assert.equal(C.here,0)
  if(W().mood==='fight')hold([RIGHT],40);frames(60);assert.equal(W().mood,'calm')
})
test('fly any way you lean, faster with cross, and stop where you let go',{skip},()=>{
  C.arena.s.minds[1-C.me]=false // flying alone: a rival who holds you slows you down, as it should, and this is not about that
  for(let i=0;i<60&&W().high<450;i++)hold([X],20);const x=[...me().x];hold([X],120,[0,-1]);const v=len(me().v);assert.ok(v>80,`${v} m/s`);assert.ok(len(sub(me().x,x))>90);frames(900);assert.ok(W().high<415);assert.ok(len(me().v)<3,`still ${len(me().v)} m/s`);assert.equal(C.trip,null)
})
test('hold circle and you come back down, all the way to your feet',{skip},()=>{
  let n=0;on.add(O);while(n++<60*90&&W().mode[0]==='air')frames(1);on.delete(O);frames(30);assert.notEqual(W().mode[0],'air',`still ${W().high} m up after ${n/60} s`);assert.equal(C.here,0);assert.equal(C.trip,null)
})
test('one press is one blow, and nothing tells you that you are busy',{skip},()=>{
  hold([DOWN],60);if(W().atoms[0]<12)hold([DOWN],60);const said=new Set,read=()=>said.add(document.getElementById('caption').textContent)
  hold([RIGHT],40,[0,0],read);for(let i=0;i<24;i++){tap(i%3===2?TRIANGLE:SQUARE);frames(i%3===2?26:9,read)}frames(90,read)
  assert.ok(![...said].some(t=>/first\.$/.test(t)),[...said].join(' | '));if(W().mood==='fight')hold([RIGHT],40)
})

// The page that tests a controller (?pad=check): every button belongs to the test. Nobody in the street may take one.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
const page=openPage({search:'?pad=check&open',wide:1280,tall:720}),held=new Set
Object.defineProperty(globalThis.navigator,'getGamepads',{configurable:true,writable:true,value:()=>[{connected:true,mapping:'standard',index:0,id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:held.has(i),value:held.has(i)?1:0,touched:held.has(i)})),timestamp:performance.now()}]})
await import('../play.mjs')
const g=globalThis.chimera,S=()=>g.folks.life.S,frames=n=>{for(let i=0;i<n;i++){g.pad?.();g.one(1/60)}},press=(b,n=4)=>{held.add(b);frames(n);held.delete(b);frames(4)}
g.open();frames(20)
const beside=()=>{const p=S().people.find(p=>!p.inside&&!p.small&&!p.old&&p.mood!==3);assert.ok(p,'somebody is out there');p.path=[];p.fear=0;p.mood=0;const f=g.arena.s.f[0];f.x=[p.x+2,p.y+2.08,p.z];f.v=[0,0,0];frames(8)}
test('it is the open world, somebody stands beside you, and the test of the controller is on',()=>{assert.equal(g.padroom.checking,true);beside();assert.ok(g.folks.life.ask.near(0,6.5),'near enough to talk to')})
test('the touchpad opens the ordinary chat, as the list of the test asks, and nobody answers',()=>{beside();const was=page.doc.body.classList.contains('talk');press(17);assert.ok(!S().chats?.[0],'no talk with a person');assert.notEqual(page.doc.body.classList.contains('talk'),was,'the chat itself')
  if(page.doc.body.classList.contains('talk'))press(17)})
test('square, triangle, cross and circle start nothing with anybody',()=>{beside();press(17);press(17);for(const b of [2,3,0,1]){beside();press(b)}assert.ok(!S().chats?.[0]);assert.ok(!S().spar);assert.ok(!g.arena.s.lift)})
test.after(()=>page.close())

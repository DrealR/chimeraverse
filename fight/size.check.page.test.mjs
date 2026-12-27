// The page that tests a controller (?pad=check), with the fourth three under L2: square small, triangle big, cross back to yourself.
// It runs in the fight's own folder, against the real page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {AT,buttonsOf} from './padmap.mjs'
const page=openPage({search:'?pad=check&open',wide:1280,tall:720}),held=new Set
Object.defineProperty(globalThis.navigator,'getGamepads',{configurable:true,writable:true,value:()=>[{connected:true,mapping:'standard',index:0,id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:held.has(i),value:held.has(i)?1:0,touched:held.has(i)})),timestamp:performance.now()}]})
await import('./play.mjs')
const g=globalThis.chimera,L2=6,X=0,SQUARE=2,TRIANGLE=3,LEFT=14,RIGHT=15,frames=n=>{for(let i=0;i<n;i++){g.pad?.();g.one(1/60)}},press=(l,n=4)=>{for(const b of l)held.add(b);frames(n);for(const b of l)held.delete(b);frames(4)}
const f=()=>g.arena.s.f[0],size=()=>f().bulk?.at??1,S=()=>g.folks.life.S,quiet=()=>{assert.ok(!S().chats?.[0],'nobody answers');assert.ok(!S().spar,'nobody wants to practise');assert.ok(!g.arena.s.lift)}
const beside=()=>{const p=S().people.find(p=>!p.inside&&!p.small&&!p.old&&p.mood!==3);assert.ok(p,'somebody is out there');p.path=[];p.fear=0;p.mood=0;const b=f();b.x=[p.x+2,p.y+2.08,p.z];b.v=[0,0,0];b.charge=4e7;frames(8)}
g.open();frames(20)
test('L2 and the arrows turn to the fourth three, and its three buttons are the ones that were promised',()=>{
  assert.equal(g.padroom.checking,true);for(let i=0;i<3;i++)press([L2,RIGHT]);assert.deepEqual(['small','big','myself'].map(id=>buttonsOf(id)),[[L2,SQUARE],[L2,TRIANGLE],[L2,X]]);press([L2,RIGHT]);assert.deepEqual(buttonsOf('hurl'),[L2,SQUARE],'and round to the first');press([L2,LEFT]);assert.deepEqual(buttonsOf('small'),[L2,SQUARE])
})
test('beside somebody in the street the three change your size, and nobody there takes a button',()=>{
  beside();press([L2,SQUARE],40);assert.ok(size()<.8,'small: '+size());quiet();const low=size();frames(20);assert.ok(Math.abs(size()-low)<.12,'let go and you stay: '+low+' '+size())
  beside();press([L2,X],6);frames(60);assert.ok(Math.abs(size()-1)<.05,'yourself: '+size());quiet()
  beside();press([L2,TRIANGLE],40);assert.ok(size()>1.2,'big: '+size());quiet();beside();press([L2,X],6);frames(90);assert.ok(Math.abs(size()-1)<.05,'yourself: '+size());quiet()
})
test.after(()=>page.close())

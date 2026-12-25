// Once around the world with a controller and nothing else: every power by holding the arrow down, up with Cross, forward, two clicks of L3, and the thumb stays.
// The real page with pretend controllers. A real thumb is not straight and not still, so two of the three trips are flown like that, one of them by the second player.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT,COUNT} from './padmap.mjs'
const fitted=['./twohands.mjs','./laps.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),{visit}=fitted?await import('./twohands.mjs'):{}
const flat=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
test('once around the world and home again, straight, with a thumb eleven degrees off that trembles, and for the second player',{skip:!fitted&&'it needs the trip round the world beside it'},()=>visit('?open',p=>{
  const {g}=p,s=()=>g.arena.s,said=new Set();let k=7;const roll=()=>(k=(k*48271)%2147483647)/2147483647
  // One picture after the other: what is down and where the thumb is. who: 0 or 1, which controller.
  const go=(who,n,{down=[],thumb=()=>[0,0]}={},each)=>{for(let i=0;i<n;i++){const [x,y]=thumb(),pad=(on,index)=>({connected:true,index,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',axes:on?[x,y,0,0]:[0,0,0,0],buttons:Array.from({length:COUNT},(_,b)=>({pressed:on&&down.includes(b),value:+(on&&down.includes(b))}))});globalThis.navigator.getGamepads=()=>[pad(who===0,0),pad(who===1,1)];g.pad();g.one(1/60);const c=globalThis.document.getElementById('caption')?.textContent;if(c)said.add(c);if(each?.()===false)return}}
  const thumb=(deg,shake,push=1)=>{let slow=0;return ()=>{slow=(slow+(roll()-.5)*shake*.8)*.9;const a=(deg+slow+(roll()-.5)*shake)*Math.PI/180,l=push*(1-.05*roll());return [Math.sin(a)*l,-Math.cos(a)*l]}}
  const trip=(who,body,hand)=>{
    const f=()=>s().f[body];f().charge=4e7;go(who,110,{down:[AT.cross]});go(who,40);const from=[...f().x];assert.ok(from[1]>30,'up in the air');said.clear()
    go(who,4,{thumb:hand});go(who,4,{down:[AT.l3],thumb:hand});go(who,14,{thumb:hand});go(who,4,{down:[AT.l3],thumb:hand}) // the second click may be too early. It never costs anything
    let most=0,laps=0,far=0;go(who,60*13,{thumb:hand},()=>{const C=s().climb;most=Math.max(most,C.way[body]);far=Math.max(far,flat(f().x,from));laps=C.laps[body];return !laps})
    const home=flat(f().x,from);assert.equal(laps,1,`no trip: carried at ${most.toFixed(0)} m/s at most`);assert.ok(far>8000,'out over the sea');if(!who)assert.ok(said.has('Once around the world'),[...said].join());go(who,120);assert.equal(s().climb.way[body],0,'the thumb goes back, and the way lets go');return home
  }
  go(0,5,{down:[AT.cross]});go(0,8);const me=g.me;go(0,60,{down:[AT.down]});go(0,20);assert.equal(s().climb.wings[me],true,'the arrow down, held: every power, and wings')
  const straight=trip(0,me,()=>[0,-1]),off=trip(0,me,thumb(11,8));go(1,5,{down:[AT.cross]});go(1,8);assert.equal(p.body(2),1-me);go(1,60,{down:[AT.down]});go(1,20);s().climb.wings[1-me]=true;const second=trip(1,1-me,thumb(-12,8,.9))
  assert.ok(straight<500,`straight: ${straight.toFixed(0)} m from where you began`);assert.ok(off<900,`11 degrees off: ${off.toFixed(0)} m from where you began`);assert.ok(second<900,`the second player: ${second.toFixed(0)} m`)
}))

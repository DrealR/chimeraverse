// The real page, the pretend controllers: L2 and R2 tapped, the thumb on the stick the whole time. The blade goes and comes, nobody slows down, and kept down it is the long hand.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT} from './padmap.mjs'
const fitted=['./twohands.mjs','./drops.mjs','./climb.mjs'].every(n=>existsSync(new URL(n,import.meta.url))),{visit}=fitted?await import('./twohands.mjs'):{}
const {l2:L2,r2:R2}=AT,GO='stick',len=a=>Math.hypot(...a)
test('a tap lets the blade go and brings it back while you run and fly, kept down it takes who is near or fetches the blade, and the second player has it all',{skip:!fitted&&'it needs the fight around it'},()=>visit('?open',p=>{
  const {g}=p,s=()=>g.arena.s,arms=()=>g.arena.arms(),me=g.me,seen=[],said=new Set()
  // one controller at a time: who 0 or 1, pictures, what is down
  const go=(who,n,down=[],each)=>{for(let i=0;i<n;i++){p.hold(1,...who?[[],down]:[down]);for(const e of s().events)seen.push(e.type+':'+(e.by??e.i??''));const c=globalThis.document.getElementById('caption')?.textContent;if(c)said.add(c);each?.()}}
  const place=(b,x,o)=>{const f=s().f[b],r=s().f[1-b];for(const [q,at] of [[f,x],[r,o]]){q.x=[...at];q.v=[0,0,0];q.p=[0,0,0];q.down=0;q.charge=3e7;q.hold=null}}
  const all=(who,b)=>{
    const f=()=>s().f[b],armed=()=>arms().armed(f()),own=()=>arms().things[b],tap=(...more)=>{go(who,5,[L2,R2,...more]);go(who,6,[...more])}
    assert.ok(armed(),'every power, and the blade');place(b,[0,160,0],[900,160,0]);go(who,40,[GO])
    // away
    seen.length=0;tap(GO);assert.equal(armed(),false,'one tap lets it go');assert.ok(!seen.some(e=>e.startsWith('push')||e.startsWith('pull')),seen.join())
    // it lies a way off, and you fly on. The same way without a call, to compare.
    const way=call=>{place(b,[0,160,0],[900,160,0]);own().x=[60,160,60];own().v=[0,0,0];own().free=0;let fast=0,back=0,n=0;const each=()=>{n++;fast=Math.max(fast,len(f().v));if(!back&&armed())back=n};if(call){go(who,5,[GO,L2,R2],each);go(who,115,[GO],each)}else go(who,120,[GO],each);return {fast,back}}
    const none=way(false);assert.equal(none.back,0,'nobody called it');const called=way(true);assert.ok(called.back>0&&called.back<110,'in the hand after '+called.back+' pictures');assert.ok(called.fast>none.fast*.97,`${called.fast.toFixed(1)} m/s with the call, ${none.fast.toFixed(1)} without`)
    // L2 kept down and the thumb forward: as fast as without
    const run=down=>{place(b,[0,160,0],[900,160,0]);go(who,90,down);return len(f().v)};const free=run([GO]),full=run([GO,L2]);assert.ok(full>free*.97,`${full.toFixed(1)} m/s with L2, ${free.toFixed(1)} without`);go(who,8)
    // kept down with nobody in reach and an empty hand: it fetches the blade, and letting go pushes nobody
    tap();assert.equal(armed(),false);place(b,[0,160,0],[900,160,0]);own().x=[50,160,40];own().v=[0,0,0];own().free=0;seen.length=0;go(who,70,[L2,R2]);assert.ok(armed(),'the long hand fetched it');go(who,20);assert.ok(armed());assert.ok(!seen.some(e=>/^(push|pull)/.test(e)),seen.filter(e=>/^(push|pull)/.test(e)).join())
  }
  go(0,5,[AT.cross]);go(0,8);go(0,60,[AT.down]);go(0,20);all(0,me)
  // somebody in reach: the same press takes them, and the blade that lies there waits
  const f=s().f[me],o=s().f[1-me];go(0,5,[L2,R2]);go(0,8);place(me,[0,160,0],[60,160,0]);arms().things[me].x=[0,160,120];arms().things[me].free=0;const before=60;go(0,40,[L2,R2]);assert.ok(len(o.x.map((v,i)=>v-f.x[i]))<before-5,'they come to you: '+len(o.x.map((v,i)=>v-f.x[i])).toFixed(0)+' m');go(0,30)
  go(1,5,[AT.cross]);go(1,8);assert.equal(p.body(2),1-me);go(1,60,[AT.down]);go(1,20);all(1,1-me)
}))

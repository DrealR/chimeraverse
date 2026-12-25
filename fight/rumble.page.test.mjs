// The four in the real game, with pretend controllers that write down what they are asked to do. Nothing is told to the hands here: the fight does it all, except the ink hit, which needs a last blow.
import './first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {AT,COUNT} from './padmap.mjs'
const fitted=existsSync(new URL('./twohands.mjs',import.meta.url)),{visit}=fitted?await import('./twohands.mjs'):{}
test('filled up, a hit on arrival, the ink hit and once around the world: each reaches the hands it belongs to',{skip:!fitted&&'it needs the page around it'},()=>visit('?open',p=>{
  const {g}=p,s=()=>g.arena.s,said=[[],[]],heard=[];let now=0;Object.defineProperty(globalThis.performance,'now',{value:()=>now,configurable:true})
  const motor=[0,1].map(k=>({type:'dual-rumble',playEffect(_,o){said[k].push({at:now,strong:o.strongMagnitude,weak:o.weakMagnitude,ms:o.duration});return Promise.resolve('complete')},reset(){return Promise.resolve()}}))
  const go=(n,down=[],stick=0,each)=>{for(let i=0;i<n;i++){globalThis.navigator.getGamepads=()=>[0,1].map(k=>({connected:true,index:k,timestamp:0,mapping:'standard',id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',vibrationActuator:motor[k],axes:[0,k?0:stick,0,0],buttons:Array.from({length:COUNT},(_,b)=>({pressed:!k&&down.includes(b),value:+(!k&&down.includes(b))}))}));now+=1000/60;g.pad();g.one(1/60);for(const e of s().events)heard.push(e.type);if(each?.()===false)return}}
  const since=()=>{const n=said.map(l=>l.length);return ()=>said.map((l,k)=>l.slice(n[k]))},two=l=>l.some((q,i)=>i&&q.ms===l[i-1].ms&&q.weak===l[i-1].weak&&Math.abs(q.at-l[i-1].at-q.ms-70)<40)
  go(5,[AT.cross]);go(8);const me=g.me;go(60,[AT.down]);go(20)
  // full: L2 until there is no more
  s().f[me].charge=3e7;let had=since();go(180,[AT.l2]);go(6);let mine=had()[0].filter(q=>q.weak>=.65);assert.ok(mine.length>=2&&two(mine),'full: two knocks, '+JSON.stringify(mine));assert.equal(had()[1].length,0)
  // round the world
  go(110,[AT.cross]);go(40);had=since();go(4,[],-1);go(4,[AT.l3],-1);go(14,[],-1);go(4,[AT.l3],-1);go(60*13,[],-1,()=>!s().climb.laps[me]);const from=now;go(30,[],-1);if(s().climb.laps){assert.equal(s().climb.laps[me],1);mine=had()[0].filter(q=>q.at>=from-20&&q.weak===.65);assert.equal(mine.length,2,'once around the world: two');assert.equal(had()[1].length,0)}
  go(120)
  // a blow asked for on the way, and it lands when you are there
  go(4,[AT.right]);go(60,[AT.right]);go(30);const f=s().f[me],o=s().f[1-me];s().minds[1-me]=false;f.x=[900,60,0];o.x=[1300,60,0];for(const q of [f,o]){q.down=0;q.v=[0,0,0];q.p=[0,0,0]}f.v=[600,0,0];f.p=[600*f.mass/Math.sqrt(1-.25),0,0];had=since()
  const at=heard.length;go(3,[AT.square]);go(40);const kinds=heard.slice(at);assert.ok(kinds.some(k=>['hit','soak','slam'].includes(k)),'it landed: '+[...new Set(kinds)]);mine=had()[0];assert.ok(Math.max(...mine.map(q=>q.strong))>.6,'whoever brings it feels it: '+JSON.stringify(mine.slice(0,4)))
  // the ink hit, said inside the law's own step as greatest.mjs says it
  go(60);const A=g.arena,W=g.paths.worlds[g.here],was=W.step;had=since();W.step=(...u)=>{const r=was(...u);W.step=was;A.s.events.push({type:'ink',tick:A.s.tick,at:[...f.x],by:me,to:1-me,dir:[1,0,0],of:'win',seed:1,energy:0,strength:1});return r};go(30);mine=had()[0].filter(q=>q.ms===150);assert.equal(mine.length,2,'the ink hit: two beats');assert.ok(mine[1].at-mine[0].at>150)
}))

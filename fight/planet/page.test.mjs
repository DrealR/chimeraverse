// What is drawn and said, through a whole breaking and mending, with a pen that only counts.   node fight/planet/page.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {game,all,place,still,worlds,N} from './rig.mjs'
import {makeLast} from './last.page.mjs'

test('every stroke is a number, never too many of them, and the words come in order',()=>{
  const g=game();place(g,[0,120,0],[70,130,60]);const s=g.s,words=[];let most=0,now=0,lamps=0,flashes=0,white=0,dark=1
  const veil={style:{},setAttribute(){}},stage={ownerDocument:{createElement:()=>veil},querySelector:()=>null,append(){}}
  const page=makeLast({worlds,tint:i=>i?[1,.5,.3]:[.4,.8,1.6],caption:t=>words.push(t),hint:()=>{},stage})
  const pen={glow(a,b,w,kind,...c){now++;for(const v of [...a,...b,w,...c])if(!Number.isFinite(v))throw new Error('a stroke that is no number, kind '+kind+' at '+s.time);if(!(w>0&&w<9000))throw new Error('width '+w)},lamp(at,p,c){lamps++;if(![...at,p,...c].every(Number.isFinite))throw new Error('a lamp that is no number')}}
  const look=()=>{for(const e of s.events)page.hear(e,s,{me:0,mine:true,here:0});if(s.tick%4)return;now=0;page.draw(pen,s,{at:i=>s.f[i].x,eye:[s.f[0].x[0],s.f[0].x[1]+3,s.f[0].x[2]-9],time:s.time,here:0});most=Math.max(most,now);dark=Math.min(dark,page.dim(s,0));const v=+(veil.style.opacity||0);if(v>.5&&white<=.5)flashes++;white=v}
  const step=g.step;g.step=u=>{const r=step(u);look();return r}
  all(g,[0,-1,0],{after:3});while(!(g.broken[0]?.age>13))g.step([still,still]);assert.ok(page.bare(0));s.f[1].charge=3e7;let n=0;while(g.broken[0]&&n++<120*20)g.step([still,g.broken[0].mend==null?{move:N,act:'give'}:still])
  assert.equal(g.broken[0],null);assert.ok(most>60&&most<900,'strokes in one picture: '+most);assert.ok(lamps>0);assert.ok(dark<.35,'it gets dark '+dark);assert.equal(flashes,1,'one white, not a flicker')
  const at=w=>words.findIndex(t=>t.includes(w));assert.ok(at('Everything of yours')>=0&&at('Everything of yours')<at('through the planet. Ten')&&at('Ten seconds')<at('It broke')&&at('It broke')<at('coming home')&&at('coming home')<at('whole again'),words.join(' | '));console.log('most strokes in one picture',most)
})

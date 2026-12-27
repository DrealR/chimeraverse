// What is drawn and said when a planet breaks, with a pen that only counts.   node fight/planet/toll.page.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeTollPage,saying} from './toll.page.mjs'
import {WHITE} from './crack.mjs'
const worlds=[{at:[0,-6000,0],R:6000,name:'a'}],f=()=>({x:[0,120,0],out:false})
const rig=(o={})=>{const words=[],felt=[],page=makeTollPage({tint:()=>[1,.5,.3],caption:t=>words.push(t),feel:(...a)=>felt.push(a),...o});let n=0
  const pen={glow(a,b,w,kind,...c){n++;for(const v of [...a,...b,w,...c])assert.ok(Number.isFinite(v));assert.ok(w>0&&w<9000,'width '+w)},lamp(at,p,c){assert.ok([...at,p,...c].every(Number.isFinite))}}
  const s={time:0,f:[f(),f()]};return {words,felt,page,s,draw(q){n=0;page.draw(pen,s,{at:i=>s.f[i].x,eye:[0,123,-9],here:0,worlds,zero:[0,0,0],broken:[q]});return n}}}
const hit=(to,life,o={})=>({type:'world-hits',at:[0,120,0],by:0,to,energy:life*9.4e6,life,dir:[0,1,0],...o})
test('one line says who lost how much, you first, and the usual way to mend it stays in it',()=>{
  const r=rig(),me={me:0,mine:true,here:0};r.page.hear({type:'world-breaks',here:true},r.s,me);r.s.time=.9;r.page.hear(hit(1,.25),r.s,me);r.draw(null);assert.equal(r.words.length,0,'it waits for the others');r.page.hear(hit(0,.57),r.s,me);r.draw(null)
  assert.deepEqual(r.words,['It broke, and it took 57 from you, 25 from them. Hold V, or up on the controller, and your light puts it together.']);assert.ok(r.felt.length===1&&r.felt[0][0]>.8);r.draw(null);assert.equal(r.words.length,1)
  assert.equal(saying([{you:true,part:.001}]),null,'nothing taken, nothing said')
})
test('the front and the hits are drawn, few strokes, and then it is over',()=>{
  const r=rig(),q={age:WHITE+1.2,wave:{}};r.page.hear(hit(0,.5),r.s,{me:0,mine:true});let most=0;for(let i=0;i<240;i++){r.s.time=i/60;q.age=WHITE+.8+i/60;most=Math.max(most,r.draw(q))}assert.ok(most>60&&most<330,'strokes '+most);assert.equal(r.draw(q),0)
})
test('a guest world that holds says its name to whoever shot',()=>{const r=rig(),e={type:'world-holds',by:0,name:'Guest',at:[0,3000,0],centre:[0,0,0],R:2400,dir:[0,-1,0]};r.page.hear(e,r.s,{me:0,mine:true});assert.match(r.words[0],/^Guest holds\./);assert.ok(r.draw(null)>40);const o=rig();o.page.hear(e,o.s,{me:1,mine:true});assert.equal(o.words.length,0)})

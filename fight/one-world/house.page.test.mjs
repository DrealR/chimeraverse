// Two real pages, each in a window that knows nothing of the other, play one world through the host over 127.0.0.1.   node fight/one-world/house.page.test.mjs
// With a number it plays on until a round is won, that many seconds at most. Both begin it with little armour left, because these hands fight badly:   node fight/one-world/house.page.test.mjs 150
import test from 'node:test'
import assert from 'node:assert/strict'
import {stage} from './window.rig.mjs'
import {openHost} from './host.mjs'
const MOST=Number(process.argv[2])||0
test('two pages, one link: in, a fight with the same sums, the Wi-Fi breaks, and the host shuts the door',async t=>{
  const h=await openHost({port:0});t.after(()=>h.close());const {go,views,until,say,wrong,compared,scores,enter}=stage(t),a=await enter('here',71),b=await enter('there',72);say('two')
  if(MOST)await a.ask('worn',{share:.37})
  await a.ask('link',{text:h.link});assert.ok(await until(([x])=>x.on&&x.sheet==='first'));await b.ask('link',{text:h.link});assert.ok(await until(([x,y])=>x.sheet==='on'&&y.sheet==='on',10));let [x,y]=await views();assert.equal(x.opened+y.opened,0,'the channel between windows stays shut');assert.deepEqual([x.state,x.me,y.state,y.me],['keeper',0,'in',1]);say('one world',x.said,'|',y.said)
  await go(12);[x,y]=await views();assert.deepEqual(wrong,[]);assert.ok(compared()>15,'compared '+compared());assert.ok(Math.abs(x.view.n-y.view.n)<30);say('steps',x.view.n,y.view.n,'compared',compared(),'copies taken again',y.view.mended)
  if(MOST){for(const w of [a,b])await w.ask('hands',{on:true,at:true});say('armour',x.shell,'apart',Math.round(x.far));for(let i=0;i<MOST/5&&!x.wins.some(Boolean);i++){await go(5);[x,y]=await views()}say('armour',x.shell,'apart',Math.round(x.far),x.phase);await go(4);[x,y]=await views();assert.deepEqual(wrong,[]);const won=scores.filter(([,p])=>/[1-9]/.test(p));assert.ok(won.length,'somebody won');for(const [n,p,q] of won)assert.equal(p,q,'the score at step '+n);say('a round is won. At step',won[0][0],'both screens say',won[0][1],'| '+won[0][2]+', compared',compared(),'copies taken again',y.view.mended)}
  await b.ask('cut');await go(3,{slow:true});[x,y]=await views();assert.equal(y.sheet,'on');assert.equal(x.view.line.length,2);assert.deepEqual(wrong,[]);assert.ok(Math.abs(x.view.n-y.view.n)<60);say('after the break',x.view.n,y.view.n)
  await h.close();assert.ok(await until(([x,y])=>!x.on&&!y.on));[x,y]=await views();assert.match(y.told,/shut the door/);assert.deepEqual([x.me,y.me,x.guest,y.guest],[0,0,false,false]);assert.deepEqual([...x.errors,...y.errors],[]);say('home again')
})

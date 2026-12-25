// Everything in a small web keeps its own diary, and any moment of it comes back in the very same things.   node diary.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {keep} from './kept.mjs'
import {makeDiary,unlike} from './diary.mjs'
const die=n=>{let x=n;return keep(()=>x=x*48271%2147483647,()=>({set:[x],held:[]}),v=>{[x]=v})}
// A fight as small as it can be, with all that a real one has: people who hold each other, lists that are swapped every step, a town, numbers behind a rule.
function world(){
  const roll=die(9),rule=Object.freeze({n:1,at:Object.freeze([1,2])}),town=new Uint8Array(5000).fill(3,0,900),dust=new Float64Array(3000),a={x:[0,0,0],foe:null,rule,out:false},b={x:[1,0,0],foe:a,rule,out:false};a.foe=b
  const s={tick:0,f:[a,b],town,dust,bolts:[],by:new Map([[a,1]]),some:new Set([b]),zero:0,odd:[1,,3]};let deep=0
  const step=keep(()=>{const r=roll();deep+=r%3;s.tick++;const f=s.f[r%2];f.x=[f.x[0]+r/2147483647,f.x[1],-f.x[2]];if(r%7===0)f.x[1]=r%5;if(r%11===0)town[r%5000]=r%2?0:r%6;if(r%5===0)dust[r%3000]=r%2?-0:r;if(r%4===0)s.bolts.push({at:[r%9,0],by:f});if(s.bolts.length>4)s.bolts.shift()
    if(r%13===0)s.by.set('n'+r%4,{r});if(r%17===0)s.some.has(a)?s.some.delete(a):s.some.add(a);if(r%19===0)delete f.out;else if(r%23===0)f.out=r;s.zero=r%2?-0:0;if(r%29===0)s.f.reverse()},()=>({set:[deep],held:[s,roll]}),v=>{[deep]=v})
  return {s,step,roots:[step]}
}
const say=w=>{const ids=new Map(),go=v=>{if(Object.is(v,-0))return '-0';if(v===null||typeof v!=='object')return typeof v==='function'?'rule':String(v);if(ids.has(v))return '@'+ids.get(v);ids.set(v,ids.size);if(ArrayBuffer.isView(v))return [...v].map((x,i)=>x||Object.is(x,-0)?i+':'+go(x):'').join('');if(v instanceof Map)return '{'+[...v].map(([a,b])=>go(a)+'>'+go(b))+'}';if(v instanceof Set)return '<'+[...v].map(go)+'>';return Object.keys(v).map(k=>k+'='+go(v[k])).join('|')};return go(w.s)}
test('any moment comes back whole, in any order, in the same things',()=>{
  const w=world(),d=makeDiary(),was=new Map(),who=w.s.f[0],town=w.s.town;for(let t=0;t<3000;t++){if(t%50===0){d.note(w.roots,t);was.set(t,say(w))}w.step()}
  for(const t of [2950,0,1500,50,2000,1450,2950]){d.back(t);assert.equal(say(w),was.get(t),'moment '+t)}assert.ok(w.s.f.includes(who));assert.equal(w.s.town,town)
})
test('it looks between two moments too: from one of them, the same steps lead to the next',()=>{const w=world(),d=makeDiary();for(let t=0;t<400;t++){if(t%100===0)d.note(w.roots,t);w.step()}const end=say(w);for(const t of [300,0,200]){d.back(t);while(w.s.tick<400)w.step();assert.equal(say(w),end)}})
test('what came after a moment can be dropped, and another way be written down from there',()=>{
  const w=world(),d=makeDiary(),was=new Map(),note=t=>{d.note(w.roots,t);was.set(t,say(w))};for(let t=0;t<2000;t++){if(t%50===0)note(t);w.step()}
  for(const turn of [1500,900,850]){d.back(turn);d.drop(turn);for(const t of [...was.keys()])if(t>turn)was.delete(t);w.s.f[0].x=[turn,0,0];for(let t=turn;t<turn+600;t++){if(t%50===0&&t>turn)note(t);if(t===turn)note(t);w.step()}}
  for(const [t,x] of [...was].reverse()){d.back(t);assert.equal(say(w),x,'moment '+t)}
})
test('old moments are let go, and nothing is kept for them',()=>{
  const w=world(),d=makeDiary(),was=new Map();let most=0,early=0;for(let t=0;t<30000;t++){if(t%50===0){d.note(w.roots,t,{oldest:t-1000});was.set(t,say(w));if(t>2000){most=Math.max(most,d.size);if(t<=10000)early=most}}w.step()}assert.ok(most<=early*1.15,early+' things after a while, '+most+' after a long time');for(let t=29950;t>=29000;t-=50){d.back(t);assert.equal(say(w),was.get(t))}
})
test('what is not part of it is left alone',()=>{const w=world(),d=makeDiary(),b=w.s.by;d.note(w.roots,0,{skip:new Set([b])});b.set('later',1);w.s.zero=7;d.back(0);assert.equal(b.get('later'),1);assert.equal(w.s.zero,0)})
test('an empty page costs nothing, and minus nothing is something',()=>{
  const s={big:new Uint8Array(1e6),fine:new Float64Array(4096)},d=makeDiary();d.note([s],0);assert.ok(d.weight<20000,d.weight+' bytes');s.fine[4000]=-0;s.big[999999]=1;d.note([s],1);s.big[5]=9;d.back(0);assert.ok(Object.is(s.fine[4000],0));assert.equal(s.big[999999]+s.big[5],0);d.back(1);assert.ok(Object.is(s.fine[4000],-0));assert.equal(s.big[999999],1);assert.equal(s.big[5],0)
})
test('where two lists differ',()=>{const a=new Uint8Array(1003),b=a.slice();assert.deepEqual(unlike(a,b),[]);for(const i of [0,63,64,700,1002])b[i]=1;assert.deepEqual(unlike(a,b),[0,63,64,700,1002])})

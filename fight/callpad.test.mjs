// The rule of the two arrows alone: short, kept down, pressed again, a blow, a hit, the stick, and two controllers at once.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arrows,KEEP,STAYS} from './callpad.mjs'
const H=1/120
// One person: `keys(t)` says what is down. A small law beside it: the call is up while it is asked for, unless struck.
function live(keys,{all=false,seconds=6}={}){
  let q=null,time=0,calling=false;const out=[];for(let i=0;i<seconds/H;i++){time=i*H;const k=keys(time),r=arrows(q,{arrow:null,busy:false,push:false,all,...k,time,calling});q=r.memory;if(r.press==='all')all=true;calling=r.act==='ask'&&!k.struck&&!k.busy;out.push({time,act:r.act,press:r.press,calling})}return out}
const asked=o=>o.filter(x=>x.act==='ask').length*H,pressed=o=>o.map(x=>x.press).filter(Boolean),down=(a,b,arrow='ask')=>t=>({arrow:t>=a&&t<b?arrow:null})
test('down: short is the call and nothing else, kept is all your powers and no call',()=>{
  for(const n of [.02,.1,.3,.6,.69]){const o=live(down(.5,.5+n));assert.ok(Math.abs(asked(o)-STAYS)<.03,`${n} s: called for ${asked(o)} s`);assert.deepEqual(pressed(o),[]);assert.ok(o.every(x=>x.act!=='ask'||x.time>=.5+n-1e-9),'not before it is let go')}
  for(const n of [.72,1,3]){const o=live(down(.5,.5+n));assert.equal(asked(o),0,`${n} s`);assert.deepEqual(pressed(o),['all'])}
})
test('with every power, kept down is the call from the first step to the last',()=>{const o=live(down(.5,2.5),{all:true});assert.ok(Math.abs(asked(o.filter(x=>x.time<2.5))-2)<.02);assert.equal(o.find(x=>x.act==='ask').time.toFixed(2),'0.50');assert.equal(asked(o.filter(x=>x.time>2.5)),0);assert.deepEqual(pressed(o),[])})
test('a second press, a blow, a hit or the stick sends it, and it does not come back',()=>{
  const first=t=>t>=.5&&t<.6,after=k=>{const o=live(t=>({arrow:first(t)?'ask':null,...(t>=1.5&&t<1.6?k:null)}));assert.ok(asked(o.filter(x=>x.time<1.5))>.85);return asked(o.filter(x=>x.time>1.52))}
  for(const k of [{arrow:'ask'},{busy:true},{struck:true},{push:true}])assert.ok(after(k)<.02,JSON.stringify(k)+' '+after(k))
  const flying=live(t=>({arrow:first(t)?'ask':null,push:t<2}));assert.ok(Math.abs(asked(flying)-STAYS)<.03,'a stick that was pushed already does not end it')
  assert.ok(asked(live(t=>({arrow:first(t)?'ask':null,struck:true})))<.45,'and somebody who cannot call does not go on trying')
})
test('right: short is the one deed, kept is the fight, never both',()=>{const a=live(down(.5,.6,'join')),b=live(down(.5,1.2,'join'));assert.ok(a.some(x=>x.act==='join'));assert.ok(a.filter(x=>x.act==='join').length*H<.12);assert.deepEqual(pressed(a),[]);assert.ok(b.every(x=>x.act===null));assert.deepEqual(pressed(b),['fight'])})
test('the same hands give the same answer, and what came in is not changed',()=>{const k=t=>({arrow:Math.sin(t*7)>.2?'ask':Math.sin(t*3)>.9?'join':null,push:Math.sin(t*2)>.8});assert.deepEqual(live(k),live(k));const q=Object.freeze(arrows(null,{arrow:'ask',time:1}).memory);arrows(q,{arrow:null,time:1.1});assert.equal(q.arrow,'ask');assert.equal(KEEP.ask,.7)})

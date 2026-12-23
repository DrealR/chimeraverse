import test from 'node:test'
import assert from 'node:assert/strict'
import {Same,LOOSE} from './same.mjs'
const spread=(a,b,n=4001)=>Array.from({length:n},(_,i)=>a+(b-a)*i/(n-1)+1e-7*i)
const close=(name,xs,tol,...more)=>{let worst=0,at;for(const x of xs){const p=Same[name](x,...more),q=Math[name](x,...more),e=Math.abs(p-q)/Math.max(1e-3,Math.abs(q));if(!(e<=worst)){worst=e;at=x}}assert.ok(worst<tol,`${name} is ${worst} off at ${at}`)}
test('each one agrees with the browser to about fourteen digits',()=>{
  for(const n of ['sin','cos'])close(n,spread(-500,500),1e-11);close('exp',spread(-40,40),1e-13);close('log',spread(1e-6,1e6),1e-12);close('atan',spread(-60,60),1e-13);for(const n of ['asin','acos'])close(n,spread(-.9999,.999),1e-11)
  for(const y of [.5,1.5,3,-2,.33,2.7])close('pow',spread(.001,900),1e-12,y);for(const y of [-3,-.1,.2,5])close('atan2',spread(-20,20),1e-12,y);for(const n of ['tanh','sinh','cosh'])close(n,spread(-9,9),1e-11);close('cbrt',spread(-50,50),1e-11);close('hypot',spread(-50,50),1e-14,3,4)
})
test('the edges behave: nothing, everything, below zero and not a number',()=>{
  const cases=[['exp',0],['exp',-800],['exp',800],['exp',-Infinity],['log',0],['log',1],['log',-1],['pow',0,0],['pow',0,2.5],['pow',-2,3],['pow',-2,.5],['pow',2,-1],['sin',0],['cos',0],['atan2',0,-1],['atan2',0,1],['atan2',-1,0],['atan2',1,0],['asin',1],['asin',-1],['asin',2],['acos',1],['hypot'],['hypot',0,0],['hypot',3,4],['tanh',50],['tanh',-50],['sin',NaN],['exp',NaN],['atan',Infinity]]
  for(const [n,...v] of cases){const a=Same[n](...v),b=Math[n](...v);assert.ok(Object.is(a,b)||Math.abs(a-b)<1e-15,`${n}(${v}) ${a} ${b}`)}
})
test('none of them leans on the browser: only sums, sqrt and rounding inside',async()=>{
  const {readFileSync}=await import('node:fs'),s=readFileSync(new URL('./same.mjs',import.meta.url),'utf8').replace(/\/\/.*$/gm,'');assert.match(s,/\{abs,sqrt,floor,round,min,PI\}=M/)
  assert.ok(!/\*\*/.test(s));assert.ok(!/M\.(?!k)/.test(s.replace('M[k]','')));for(const k of LOOSE)assert.notEqual(Same[k],Math[k])
})

// Down and up at speed, with the hands a pad and the keys hand over. SAY=1 prints what was measured.
import test from 'node:test'
import assert from 'node:assert/strict'
import {DIVE,tipOf,rate,levels,bend} from './tip.mjs'
import {tipWord,tipText} from './tip.word.mjs'
import {makePad} from './pad.mjs'
import {AT,COUNT,AIR,N,wear,LAYOUT} from './padmap.mjs'
const {hypot,PI,abs}=Math,len=v=>hypot(...v),SAY=process.env.SAY,say=(...a)=>SAY&&console.log(...a)
// ------------------------------------------------------------- the law
test('the path tips as far as straight down and no further, and nothing of the speed is lost in the turn',()=>{
  for(const speed of [60,220,1000]){let q={v:[speed,0,0],ahead:[1,0,0]},t=0;const was=[];for(let i=0;i<240;i++){t+=1/120;q=bend({v:q.v,n:[0,1,0],to:-PI/2,turn:rate(t,speed),way:[1,0,0],ahead:q.ahead,dt:1/120});was.push(q.e);assert.ok(abs(len(q.v)-speed)<1e-6*speed);assert.ok(q.e>=-PI/2-1e-9)}
    for(let i=1;i<was.length;i++)assert.ok(was[i]<=was[i-1]+1e-9,'only ever steeper');assert.ok(abs(q.v[1]+speed)<1e-3*speed,'straight down')
    for(let i=0;i<240;i++)q=bend({v:q.v,n:[0,1,0],to:0,turn:DIVE.levels,way:[1,0,0],ahead:q.ahead,dt:1/120});assert.ok(q.v[0]>speed*.999,'and out of it the way you went in')}
})
test('up is the mirror of down, and close over the ground it levels sooner',()=>{
  const f=(to)=>{let q={v:[220,0,0],ahead:[1,0,0]};for(let i=0;i<40;i++)q=bend({v:q.v,n:[0,1,0],to,turn:rate(i/120,220),way:null,ahead:q.ahead,dt:1/120});return q.v[1]};assert.ok(abs(f(1)+f(-1))<1e-9)
  assert.ok(levels(-1,220,30)>levels(-1,220,900)*1.5);assert.equal(tipOf(['boost','drop']),-1);assert.equal(tipOf(['rise']),1);assert.equal(tipOf(['boost']),0);assert.equal(tipOf(null),0)
})
// ------------------------------------------------------------- the button
const press=(...on)=>({connected:true,id:'DualSense',index:0,mapping:'standard',axes:[on.includes('lean')?1:0,0,0,0],buttons:Array.from({length:COUNT},(_,i)=>({pressed:on.some(n=>AT[n]===i),value:on.some(n=>AT[n]===i)?1:0}))})
function hold(secs,...on){const p=makePad();p.read([press()],true);p.over(false,false,AIR);p.read([press(...on.filter(n=>n==='l2'||n==='lean'))],true);const out=[];for(let i=0;i<secs*60;i++)out.push(p.read([press(...on)],true));out.push(p.read([press(...on.filter(n=>n==='l2'||n==='lean'))],true));return out}
const asked=l=>l.flatMap(o=>o.asked)
test('circle short is a dodge, kept down it is the way down, leaning or not and with L2 as well',()=>{
  assert.deepEqual(asked(hold(.1,'lean','circle')),['dodge']);assert.deepEqual(asked(hold(.5,'lean','circle')),['dodge','drop']);assert.ok(hold(.5,'lean','circle').at(-2).on.includes('drop'))
  assert.deepEqual(asked(hold(.1,'l2','lean','circle')),['dodge']);assert.deepEqual(asked(hold(.5,'l2','lean','circle')),['dodge','drop'])
})
test('with L2 cross is the step behind at once, and kept down it goes up',()=>{
  assert.deepEqual(asked(hold(.1,'l2','lean','cross')),['step']);assert.deepEqual(asked(hold(.5,'l2','lean','cross')),['step','rise']);assert.deepEqual(asked(hold(.5,'lean','cross')),['jump','rise'])
})
test('one word, once: after a short dodge at speed, and never to whoever knows it',()=>{
  const run=(l,button='Circle')=>{const said=[],later=[],w=tipWord({say:t=>said.push(t),later:f=>later.push(f)});for(const e of l){if(e==='wait')later.splice(0).forEach(f=>f());else w.hear({type:e.type??e},{mine:true,flies:true,speed:220,button:()=>button,...e})}later.forEach(f=>f());return said}
  assert.deepEqual(run(['dodge','wait','dodge','wait']),[tipText('Circle')]);assert.deepEqual(run(['dodge','tip','wait','dodge']),[],'it was the dive already');assert.deepEqual(run([{type:'dodge',speed:60}]),[]);assert.deepEqual(run([{type:'dodge',mine:false}]),[]);assert.deepEqual(run(['dodge'],'C'),['Hold C to dive.'])
})

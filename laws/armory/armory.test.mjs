import test from 'node:test'
import A from 'node:assert/strict'
import {STUFF,BITE,make,swing,snap} from './armory.mjs'
const near=(a,b,t=1e-9)=>A.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(a),Math.abs(b)),`${a} is not ${b}`)
const rod=(l=2,w=.2)=>[[0,0],[l,0],[l,w],[0,w]],hammer=[[0,.4],[1.5,.4],[1.5,0],[2,0],[2,1],[1.5,1],[1.5,.6],[0,.6]]
const neck=w=>[[0,0],[.9,0],[1,.2-w/2],[1.1,.2-w/2],[1.2,0],[2,0],[2,.4],[1.2,.4],[1.1,.2+w/2],[1,.2+w/2],[.9,.4],[0,.4]]
const dice=s=>()=>((s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9|0)>>>0)/2**32
test('a straight rod weighs and turns as the textbook says',()=>{const w=make(rod(),{stuff:'metal',long:Math.hypot(2,.2),thick:.05,hand:[0,.1]});near(w.mass,7850*2*.2*.05);near(w.turn,w.mass*(4/3+.04/12))})
test('the way you draw it does not matter: other way round, moved, turned or any size on the page',()=>{
  const a=make(hammer,{stuff:'wood',long:2}),c=Math.cos(1.1),s=Math.sin(1.1)
  for(const d of [[...hammer].reverse(),hammer.map(([x,y])=>[x+90,y-7]),hammer.map(([x,y])=>[x*c-y*s,x*s+y*c]),hammer.map(([x,y])=>[x*310,y*310])]){const b=make(d,{stuff:'wood',long:2});near(a.mass,b.mass,1e-6);near(a.turn,b.turn,1e-6);near(a.reach,b.reach,1e-6)}
})
test('you hold a hammer by the handle without being asked',()=>{A.ok(make(hammer,{stuff:'metal',long:2}).hand[0]<.6)})
test('no weapon makes energy: the arm gives one bite, and the arm and the weapon share it',()=>{for(const stuff of Object.keys(STUFF))for(const d of [rod(),hammer,neck(.2)])for(const long of [.5,2,9]){const s=swing(make(d,{stuff,long}));near(s.blow+s.arm,BITE);A.ok(s.blow>0&&s.arm>0)}})
test('big arrives late and carries more of the blow, small arrives first',()=>{const a=swing(make(hammer,{stuff:'metal',long:1})),b=swing(make(hammer,{stuff:'metal',long:3}));A.ok(b.time>a.time);A.ok(b.blow>a.blow)})
test('it snaps where it is drawn too thin, and a better drawing holds',()=>{const bad=snap(make(neck(.03),{stuff:'wood',long:2.04,thick:.3})),good=snap(make(neck(.36),{stuff:'wood',long:2.04,thick:.3}));A.ok(!bad.holds);A.ok(Math.abs(bad.at-.8)<.12,`snapped at ${bad.at}`);A.ok(good.load<bad.load/20)})
test('everything in it was taken from the world, and the pieces of a broken one still weigh the same',()=>{const w=make(neck(.03),{stuff:'stone',long:2}),b=snap(w);A.deepEqual(w.takes,{stuff:'stone',mass:w.mass});A.equal(b.pieces.length,2);near(b.pieces[0].mass+b.pieces[1].mass,w.mass);A.ok(w.costs>0)})
test('a scribble is a weapon or a plain sentence, never a crash',()=>{
  const r=dice(7);let made=0,told=0;for(let i=0;i<3000;i++){const d=Array.from({length:Math.floor(r()*14)},()=>[r()*400,r()*400]);try{const w=make(d,{stuff:'metal',long:.3+r()*5}),b=snap(w),s=swing(w);for(const v of [w.mass,w.turn,w.reach,b.load,b.at,s.time,s.tip])A.ok(Number.isFinite(v)&&v>=0);made++}catch(e){A.ok(e instanceof RangeError,e.stack);told++}}
  A.ok(made>100&&told>100,`${made} ${told}`)
})
test('bad input is refused',()=>{for(const [d,o] of [[[[0,0],[1,1],[1,0],[0,1]],{}],[[[0,0],[1,0]],{}],[[[0,0],[NaN,0],[1,1]],{}],[Array(900).fill([0,0]),{}],[rod(),{stuff:'gold bars'}],[rod(),{long:-1}],[rod(),{long:99}],[rod(),{hand:[50,50]}]])A.throws(()=>make(d,{stuff:'metal',long:2,...o}),RangeError)})

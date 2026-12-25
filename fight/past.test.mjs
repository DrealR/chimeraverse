// Going back. First the ground it stands on: the same seed and the same hands are the same fight, to the last bit.
import test from 'node:test'
import assert from 'node:assert/strict'
import {fight,hands,numbers,apart} from './past.rig.mjs'
import {makePast,FIVE,RATE} from './past.mjs'
import {copy,back} from './kept.mjs'
const run=(f,n,h=hands)=>{for(let i=0;i<n;i++)f.step(h(f.now()))}
const all=f=>numbers([f.P])

test('the same seed and the same hands give the same fight, every number of it',()=>{
  for(const seed of [7,23]){const a=fight({seed}),b=fight({seed});let blows=0
    for(let k=0;k<4;k++){for(let i=0;i<450;i++){a.step(hands(a.now()));b.step(hands(b.now()));blows+=a.s.events.filter(e=>e.type==='hit').length}
      assert.deepEqual(apart(all(a),all(b)),[],`seed ${seed}, step ${a.now()}`)}
    assert.ok(all(a).length>20000&&a.s.total.block>50&&blows>0,`something has to happen in it: ${blows} blows, ${a.s.total.block} blocks`)}
})
test('one other press makes another fight, so the check above can fail',()=>{
  const a=fight({seed:7}),b=fight({seed:7});run(a,600);run(b,600,t=>{const u=hands(t);if(t===300)u[0].stroke=[[0,0,0],[0,1,.12]];return u});assert.ok(apart(all(a),all(b)).length>0)
})
const film=(f,n,h=hands)=>{const past=makePast(f),marks=new Map();for(let i=0;i<n;i++){const t=f.now();if(t%300===0)marks.set(t,all(f));const u=h(t);past.note(u);f.step(u)}marks.set(f.now(),all(f));return {past,marks}}
for(const [what,make,h] of [['your hands against a machine',()=>fight({seed:7}),hands],['two machines',()=>fight({seed:11,solo:true}),()=>[null,null]],['another town, another fight',()=>fight({seed:42}),t=>hands(t*3+1)]])
test(`going back is that very moment again: ${what}`,()=>{
  const f=make(),{past,marks}=film(f,2700,h),end=f.now()
  for(const t of [2400,2100,900,1500,300]){assert.equal(past.to(t),t);assert.equal(f.now(),t);assert.deepEqual(apart(marks.get(t),all(f)),[],'back at step '+t)}
  // and on from there with the same hands: every moment after it comes out the same too
  for(const t of [600,900,1200,1500,1800,2100,2400,2700]){past.live(t);assert.deepEqual(apart(marks.get(t),all(f)),[],'played again up to step '+t)}
  assert.equal(f.now(),end)
})
test('five seconds back, and five more',()=>{
  const f=fight({seed:7}),{past}=film(f,2000);past.to(f.now()-FIVE);assert.equal(f.now(),1400);past.to(f.now()-FIVE);assert.equal(f.now(),800);past.to(f.now()-FIVE);past.to(f.now()-FIVE);assert.equal(f.now(),0,'the first moment is as far as it goes')
})
test('playing on from there is a fight like any other, and it can be gone back into as well',()=>{
  const f=fight({seed:7}),{past}=film(f,2400);past.to(1500);const gone=past.cut();assert.equal(gone.from,1500);assert.equal(gone.asked.length,900);assert.equal(past.newest,1500)
  const other=t=>hands(t+77),marks=new Map();for(let i=0;i<1500;i++){const t=f.now();if(t%300===0)marks.set(t,all(f));const u=other(t);past.note(u);f.step(u)
    for(const q of f.s.f){assert.ok([...q.x,...q.v,q.charge].every(Number.isFinite),'every number is a number');assert.ok(Math.abs(q.x[0])<2000&&q.x[1]>-60&&q.x[1]<2000,'nobody is thrown out of the world')}}
  assert.equal(f.now(),3000);past.to(1800);assert.deepEqual(apart(marks.get(1800),all(f)),[]);past.to(900);assert.equal(f.now(),900,'the time before the turn is still there')
})
test('a minute is kept and no more',()=>{
  const f=fight({seed:23}),past=makePast({...f,step:f.step,long:1200});for(let i=0;i<3000;i++){const u=hands(f.now());past.note(u);f.step(u)}
  assert.ok(f.now()-past.oldest>=1200&&f.now()-past.oldest<=1200+240,`${f.now()-past.oldest} steps are kept`);assert.ok(past.copies<=7);past.to(0);assert.equal(f.now(),past.oldest)
})

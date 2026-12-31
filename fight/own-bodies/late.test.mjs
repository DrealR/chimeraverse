// The body is a chain, and a blow goes through it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {RULES} from './first.mjs'
import {play} from './fixture.mjs'
RULES.upto=9
const far=(m,n)=>Math.hypot(m[n*3],m[n*3+1],m[n*3+2]),SCALE=[1.023,.989]
const peak=(o,n,from)=>o.filter(q=>q.tick>=from).reduce((a,q)=>far(q.m,n)>far(a.m,n)?q:a),settled=(o,from,e=.06)=>{let t=from;for(const q of o)if(q.tick>=from&&[0,1,2,3,4,5].some(n=>far(q.m,n)>e))t=q.tick;return (t-from)/120}
test('when the hips stop, arms and legs go on, swing back past their place and come to rest',()=>{const stop=260,o=play({way:k=>k<60?[0,0,0]:k<stop?[58,0,0]:[0,0,0],steps:520}),q=o.filter(q=>q.tick>stop)
  for(const n of [2,3,4,5]){const x=q.map(p=>p.m[n*3]),most=Math.max(...x),after=x.slice(x.indexOf(most));assert.ok(most>.16,'limb '+n+' goes on '+most);assert.ok(Math.min(...after)<-.04,'limb '+n+' swings past '+Math.min(...after))}
  const t=settled(o,stop+24);assert.ok(t>.25&&t<2.2,'at rest after '+t)})
test('the chest comes before the hands and the hands before the feet',()=>{const o=play({way:k=>k<100?[0,0,0]:[58,0,0],pull:760}),t=n=>peak(o,n,100).tick;assert.ok(t(0)<=Math.min(t(2),t(3)));assert.ok(Math.min(t(2),t(3))<=Math.min(t(4),t(5)))})
test('a blow starts in one part, runs out along the body, and takes everybody their own time',()=>{const times=[];for(let i=8;i<14;i++){const blow=170,o=play({way:()=>[0,0,0],blow,steps:520,kind:i%4,i}),a=o.filter(q=>q.tick>=blow&&q.tick<=blow+3).at(-1),order=[0,1,2,3,4,5].map(n=>[peak(o,n,blow).tick,n]).sort((x,y)=>x[0]-y[0])
    assert.ok(order.at(-1)[0]-order[0][0]>=6,'all parts at once');const t=settled(o,blow);assert.ok(t>.5&&t<3,'fighter '+i+' is over it after '+t);times.push(t);assert.ok([0,1,2,3,4,5].some(n=>far(a.m,n)>.05),'nothing moved at the blow')}
  assert.ok(new Set(times.map(t=>t.toFixed(2))).size>=4,'all the same '+times)})
test('the touched part goes first and by itself: more than the same throw without a touch',()=>{for(const kind of [0,1,2,3]){const at=o=>o.filter(q=>q.tick>=170&&q.tick<=176).at(-1).m,o={way:()=>[0,0,0],blow:170,steps:200,kind},a=at(play(o)),b=at(play({...o,told:false})),d=[0,1,2,3,4,5].map(n=>Math.hypot(a[n*3]-b[n*3],a[n*3+1]-b[n*3+1],a[n*3+2]-b[n*3+2])).sort((x,y)=>y-x);assert.ok(d[0]>.12&&d[0]>d[1]*1.5,'kind '+kind+': '+d.map(x=>x.toFixed(2)))}})
test('straight flight breathes, everybody their own way and never in a loop',()=>{const go=i=>play({way:()=>[58,0,0],steps:1400,i,kind:0}).filter(q=>q.tick>400),a=go(8),b=go(12),line=(o,k)=>o.map(q=>q.foot[0][k]),span=x=>Math.max(...x)-Math.min(...x),y=line(a,1),z=line(b,1);assert.ok(span(y)>.05&&span(y)<.6,'legs move '+span(y))
  const like=(p,q)=>{const n=Math.min(p.length,q.length),mp=p.reduce((s,v)=>s+v,0)/n,mq=q.reduce((s,v)=>s+v,0)/n;let c=0,x=0,w=0;for(let i=0;i<n;i++){c+=(p[i]-mp)*(q[i]-mq);x+=(p[i]-mp)**2;w+=(q[i]-mq)**2}return c/Math.sqrt(x*w)}
  assert.ok(Math.abs(like(y,z))<.8,'two fighters move alike '+like(y,z))})
test('every bone keeps its length and no hand lets go of what it holds',()=>{for(const kind of [0,1,2,3]){const o=play({way:k=>k<100?[0,0,0]:k<150?[58,0,0]:k<200?[-40,20,30]:[0,-50,0],kind,blow:230,steps:400}),bare=play({way:k=>k<100?[0,0,0]:k<150?[58,0,0]:k<200?[-40,20,30]:[0,-50,0],kind,blow:230,steps:400,copy:false}),give=o[20].grip.map((_,i)=>Math.max(...bare.map(q=>Math.abs((q.grip[i]??0)-(o[20].grip[i])))));for(const q of o){q.legs.forEach((l,i)=>assert.ok(Math.abs(l-SCALE[i%2])<.012,'leg '+l));for(const [u,d] of q.arms)assert.ok(Math.abs(u-1)<.02&&Math.abs(d-1)<.02,'arm '+u+' '+d);q.grip.forEach((l,i)=>assert.ok(Math.abs(l-o[20].grip[i])<give[i]+.12,'grip '+l+' in its own pose '+give[i]))}}})
test('no part jumps',()=>{const o=play({way:k=>k<100?[0,0,0]:k<150?[58,0,0]:[-58,0,0],pull:760,steps:320});for(let n=30;n<o.length;n++)for(const w of ['hand','foot'])o[n][w].forEach((p,i)=>{const d=Math.hypot(...p.map((v,k)=>v-o[n-1][w][i][k]));assert.ok(d<.5,w+' jumps '+d+' at '+o[n].tick)})})

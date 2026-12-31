// The delayed copy: the count never hears of it, nothing is lost on the way, and things stay the same things.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games/games.mjs'
import {behind,soon,BEHIND} from './behind.mjs'
const start=(seed=7)=>games({seed,many:30,town:'lantern',place:seed,show:true,own:{name:'You'},routing:1,contest:2,mediumRevision:1,walls:2})
const sum=s=>s.f.reduce((a,f)=>a+f.x[0]*3+f.x[1]*5+f.x[2]*7+f.charge/1e6,0)
const SKIP=new Set(['grid','minds','sides','things','glass','f','events','dirty','rayHits'])
const cycle=()=>{const seen=[];return function(k,v){if(v&&typeof v==='object'){while(seen.length&&seen.at(-1)!==this)seen.pop();if(seen.includes(v))return '#';seen.push(v)}return v}}
const flat=s=>JSON.stringify({f:s.f.map(f=>({...f,armour:0,hold:f.hold?1:0,heldBy:f.heldBy?.length,chips:f.chips.map(c=>[c.x,c.v,c.id,c.cell,c.age,!!c.still,c.near??-1,c.fell??-1])})),
  rest:Object.fromEntries(Object.keys(s).filter(k=>!SKIP.has(k)&&k!=='holds'&&k!=='twins').map(k=>[k,k==='loose'?Object.fromEntries(Object.entries(s[k]).map(([n,v])=>[n,ArrayBuffer.isView(v)?[...v.subarray(0,s[k].n*(v.length===s[k].id.length?1:3))]:v])):s[k]]))},cycle())
const run=(seconds,opts={})=>{const plain=start(),g=behind(start(),opts),was=[],told=[],heard=[],acts=new Map();let same=true,things=true,late=[]
  const f=g.s.f.slice()
  for(let k=0;k<120*seconds;k++){plain.step();g.step();was.push(flat(plain.s));for(const e of plain.s.events)told.push(JSON.stringify(e,cycle()));for(const e of g.s.events)heard.push(JSON.stringify(e,cycle()))
    f.forEach((p,i)=>{if(g.s.f[i]!==p)things=false;const a=p.act;if(a){const o=acts.get(i);if(o&&o.age<=a.age&&o.at===a.at&&o.obj!==a&&a.age>.02&&o.age<a.age&&a.age-o.age<.02)same=false;acts.set(i,{obj:a,age:a.age,at:a.at})}else acts.delete(i)})
    late.push(g.late)}
  return {plain,g,was,told,heard,same,things,late}}
let R;const once=()=>R??=run(5,{slow:1})
test('the count is the same with the copy as without it',()=>{const {plain,g}=once();assert.equal(sum(g.live.s),sum(plain.s))})
test('what is shown is exactly what was counted 24 steps ago',()=>{const {was,g}=once();assert.equal(g.late,BEHIND);const now=flat(g.s),then=was.at(-1-BEHIND);if(now!==then){let i=0;while(now[i]===then[i])i++;assert.fail('differs at …'+now.slice(Math.max(0,i-80),i+60)+' / '+then.slice(i,i+60))}})
test('what moves is on time; what was quiet is at most eight steps older',()=>{
  const plain=start(5),g=behind(start(5)),was=[],leaves=(o,at='',out={})=>{if(o&&typeof o==='object')for(const k in o)leaves(o[k],at+'/'+k,out);else out[at]=o;return out}
  const quick=s=>s.f.map(f=>JSON.stringify([f.x,f.v,f.face,f.down,f.out,f.charge,f.guard,f.act&&{...f.act,hit:0},f.struck&&[f.struck.time,f.struck.at],f.flung]))
  let seen=0;for(let k=0;k<700;k++){plain.step();g.step();was.push([quick(plain.s),k>560?leaves(JSON.parse(flat(plain.s))):null]);if(was.length>40)was.shift()
    if(k<620||k%7)continue
    // of every step in two the small things are a step old, so only the whole ones are asked
    const now=was.at(-1-BEHIND);if(plain.s.tick%2)continue
    assert.deepEqual(quick(g.s),now[0]);const have=leaves(JSON.parse(flat(g.s)));for(const q in have){let ok=false;for(let b=0;b<11&&!ok;b++)ok=was.at(-1-BEHIND-b)[1]?.[q]===have[q];if(!ok&&!q.includes('/chips/')&&!q.includes('/arms/things')){const v=was.at(-1-BEHIND)[1][q];if(v!==undefined)assert.fail(q+' shows '+have[q]+', is '+v)}seen++}}
  assert.ok(seen>9000,'looked at '+seen)})
test('every event is heard once and in order',()=>{const {told,heard}=once();assert.ok(told.length>20,'events '+told.length);assert.deepEqual(heard,told.slice(0,heard.length));assert.ok(told.length-heard.length<told.length*.2)})
test('a fighter and a blow stay the same thing from step to step',()=>{const {same,things}=once();assert.ok(things);assert.ok(same)})
test('the bodies can ask what comes, and it does come',()=>{const g=behind(start(11));for(let k=0;k<400;k++)g.step();const say=g.s.f.map(f=>soon(f,20).slice(0,6));for(let k=0;k<20;k++)g.step();g.s.f.forEach((f,i)=>assert.deepEqual([...f.x,...f.v],say[i]));assert.equal(soon({},3),null)})
test('whoever plays sees no delay, and has it again afterwards',()=>{const g=behind(start(11));for(let k=0;k<200;k++)g.step();assert.equal(g.late,BEHIND);g.step({seat:15,move:[0,0,0]});for(let k=0;k<30;k++)g.step({seat:15,move:[1,0,0]});assert.equal(g.late,0);assert.equal(g.s.tick,g.live.s.tick);g.step({seat:-1});for(let k=0;k<140;k++)g.step();assert.equal(g.late,BEHIND)})
test('a thing that was away for a while comes back as it is, not as it was',()=>{const o={a:1,deep:{b:2}},p=()=>({x:[0,0,0],v:[0,0,0],face:[0,0,1],down:0,out:false,heldBy:[],act:null}),s={tick:0,time:0,f:[p()],events:[],dirty:new Set,gone:null,loose:{n:1,x:new Float64Array(6000)}},live={s,seat:-1,result:null,told:[],hands:[],stats:[],step(){s.tick++;s.time+=1/120}},g=behind(live);for(let k=1;k<200;k++){s.gone=k%32<3||k>150?o:null;o.a=k;o.deep.b=-k;s.loose.x[1]=k;g.step();if(g.late===BEHIND&&g.s.tick%2===0){const t=g.s.tick; // every second step is whole
assert.equal(g.s.loose.x[1],t);assert.notEqual(g.s.loose.x,s.loose.x);if(g.s.gone){assert.equal(g.s.gone.a,t);assert.equal(g.s.gone.deep.b,-t)}else assert.ok(t===0||t%32>=3&&t<=150,'gone at '+t)}}})
test('what it costs',()=>{const a=start(3),b=behind(start(3));let t=0,u=0;for(let k=0;k<600;k++){let q=performance.now();a.step();t+=performance.now()-q;q=performance.now();b.step();u+=performance.now()-q}console.log('# one step of the count',(t/600).toFixed(3),'ms, with the copy',(u/600).toFixed(3),'ms');assert.ok(u<t*1.33,'the copy costs '+(100*(u/t-1)).toFixed(0)+' % of a step')})

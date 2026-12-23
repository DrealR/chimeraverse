// The rival reads the room. Expected answers worked out by hand from the ladder in room.mjs and BRACE in arena.mjs.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP,BRACE} from './arena.mjs'
import {mind,TOP,styles,draw} from './minds.mjs'
import {room,REST,START,SEEN,LONELY,ARM} from './room.mjs'
import {LULL,HOLD} from './ease.mjs'
import {BEAM} from './room.mjs'
const cut=[[0,0,0],[0,1,.12]],still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null}
// A mind that asks for everything on every look, so whatever is missing was held back.
const eager=()=>{const f=()=>({move:[1,0,0],boost:true,stroke:cut,guard:true,power:'beam'});f.who='wizard';return f}
const scene=(o={})=>({time:10,tick:1200,phase:'fight',wins:[0,0],minds:[false,true],f:[{i:0,side:0,x:[0,60,0],v:[0,0,0],braced:0,armour:{cells:[1,1,1,1]},...o},{i:1,side:1,x:[50,60,0],v:[0,0,0],armour:{cells:[1,1,1,1]}}]})
const rival=o=>room('wizard',{side:1,seed:3,make:eager,...o})

test('after a blow that staggers you it waits out your brace and then its own rest, and not a moment more',()=>{
  const t=rival(),until=9.5+REST[START],s=scene({braced:9.5}) // staggered at 8.6: braced to 9.5
  assert.ok(REST[START]>.5,'control: at the start it does give time');s.time=until-.01;let u=t(s,1);assert.equal(u.stroke,null);assert.equal(u.power,null)
  s.time=until+.01;u=t(s,1);assert.deepEqual(u.stroke,cut);assert.equal(u.power,'beam')
})
test('what it does send is what it meant: no softer blow, no missed one, and its feet and guard are its own',()=>{
  const t=rival(),s=scene({braced:9.9}),u=t(s,1);assert.deepEqual(u.move,[1,0,0]);assert.equal(u.guard,true);assert.equal(u.boost,true)
  s.time=12.5;const {kept,light,...sent}=t(s,1);assert.deepEqual(sent,eager()(),'the two notes to the arena are not moves')
})
test('one step down each round it takes, one step up each round you take, and it stops at both ends',()=>{
  const t=rival(),s=scene(),go=(a,b)=>{s.wins=[a,b];t(s,1);return t.level}
  assert.equal(go(0,0),START);assert.equal(go(0,1),START-1);assert.equal(go(1,1),START);assert.equal(go(2,1),START+1)
  for(let n=2;n<12;n++)go(2,n);assert.equal(t.level,0);for(let n=3;n<12;n++)go(n,11);assert.equal(t.level,TOP);assert.equal(REST[TOP],0,'at the top it gives no time at all')
})
test('it plays its whole best against another machine, and only learns from rounds with a person in them',()=>{
  const t=rival(),s=scene({braced:9.9});s.minds[0]=true;assert.deepEqual(t(s,1).stroke,cut);assert.equal(t.wisdom,TOP);s.wins=[0,3];t(s,1);assert.equal(t.level,START)
  s.minds[0]=false;t(s,1);assert.equal(t.level,START);assert.equal(t.wisdom,START)
})
test('a long way ahead it gives half as much time again, and behind it gives half',()=>{
  const wait=(mine,theirs)=>{const t=rival(),s=scene({braced:9.5,armour:{cells:theirs}});s.f[1].armour.cells=mine;t(s,1);for(let k=0;k<2000;k++){s.time=9.5+k*.01;if(t(s,1).stroke)return k*.01}}
  const whole=Array(10).fill(1),torn=[...Array(4).fill(1),...Array(6).fill(0)]
  const near=(a,b)=>assert.ok(Math.abs(a-b)<.011,`${a} for ${b}`);near(wait(whole,whole),REST[START]);near(wait(whole,torn),REST[START]*1.5);near(wait(torn,whole),REST[START]*.5)
})
test('it fights where you can see it: from too far off it comes to you, and it does not fire until it is there',()=>{
  const t=rival(),s=scene();s.time=60;assert.equal(t(s,1).power,'beam','control: near you it fires');assert.deepEqual(t(s,1).move,[1,0,0],'control: near you its feet are its own')
  s.f[1].x=[0,60,SEEN+1];const u=t(s,1);assert.equal(u.power,null);assert.deepEqual(u.move,[0,0,-1]);assert.equal(u.boost,true);assert.equal(u.guard,true)
  s.minds[0]=true;assert.equal(t(s,1).power,'beam','against a machine it may fire from anywhere')
})
test('the same fight twice gives the same fight, and the moment on your feet is always at least the brace',()=>{
  const go=()=>{const a=arena({seed:11,minds:[false,room('hero',{side:1,seed:11})],whole:true}),print=[];let last=-9,gaps=[];for(let i=0;i<120*25;i++){const s=a.step([still,null]);for(const e of s.events)if((e.type==='hit'||e.type==='burn')&&e.by===1){gaps.push(s.time-last);last=s.time}if(i%600===0)print.push(s.f.map(f=>f.x.join()).join())}return {print,gaps:gaps.slice(1)}}
  const a=go(),b=go();assert.deepEqual(a,b);assert.ok(a.gaps.length>3,'control: it does fight, '+a.gaps.length);assert.ok(Math.min(...a.gaps)>=BRACE-2*STEP,Math.min(...a.gaps)+' s')
})
test('one of the five holds a beam with its own hands once beams can hold each other',()=>{
  // Count encounters too. A long cooling beam can outlast the hands that had the light to hold it.
  let held=0,leant=0
  for(const seed of [4,1,2,3]){
    const a=arena({seed,minds:[mind('ra',{side:0,seed}),mind('ra',{side:1,seed})],whole:true})
    const encounters=new Set(),gripped=new Set()
    for(let i=0;i<120*90;i++){
      const s=a.step(),q=s.seams.find(q=>!q.gone)
      if(!q)continue
      held++;encounters.add(q)
      if(q.it.s.lean.some(l=>l.on&&s.f[l.id].seam===q)){leant++;gripped.add(q)}
    }
    assert.ok(encounters.size>0&&gripped.size>encounters.size*.5,'a fighter holds most meetings in fight '+seed)
  }
  assert.ok(held>120,'control: their beams meet, '+held)
  assert.ok(leant>held*.3,'time leaning on beams: '+leant+' of '+held)
})
test('it is one rival all the way: it takes up another way of fighting, and what it learned about you stays',()=>{
  const t=rival({make:name=>{const f=()=>({...still,said:name});f.who=name;return f}}),s=scene();s.time=60;t(s,1);s.wins=[0,2];t(s,1);assert.equal(t.level,START-1)
  assert.equal(t(s,1).said,'wizard');t.as('ra');assert.equal(t(s,1).said,'ra');assert.equal(t.who,'ra');assert.equal(t.level,START-1);s.wins=[0,2];t(s,1);assert.equal(t.level,START-1,'the same round is not counted twice')
  const real=rival({make:mind});assert.throws(()=>real.as('nobody'),TypeError);assert.equal(real.who,'wizard')
})
// One person who hangs in the air, always whole, and the rival. What it does, and when.
const MOVES=['swing','draw','well','hurl','step','gather','ask'] // the last two stand still, and you can see and stop both
function hang(name,seed,easy,seconds=90,start=TOP){
  const foe=room(name,{side:1,seed,start}),a=arena({seed,minds:[false,foe],whole:true}),s=a.s,W=s.f.map(f=>f.armour.cells.slice()),out={beams:[],still:0,moves:0};let last=0,lit=-99
  for(let n=0;n<seconds*120;n++){s.f.forEach((f,i)=>{f.armour.cells.set(W[i]);f.chips=[];f.sore=0});s.easy=easy;a.step([still,null])
    for(const e of s.events)if(e.by===1&&MOVES.includes(e.type)){out.moves++;out.still=Math.max(out.still,s.time-last);last=s.time;if(e.type==='draw'){if(lit>0)out.beams.push(s.time-lit);lit=s.time}}}
  out.still=Math.max(out.still,s.time-last);return out
}
test('after it has beaten a person it puts its beam away for a while, by the same number the machine rival uses',()=>{
  const t=rival({start:TOP}),s=scene();s.easy=1;assert.equal(t(s,1).power,'beam');s.time=10+LULL-.1;assert.equal(t(s,1).power,null);assert.deepEqual(t(s,1).stroke,cut,'it still comes with a blade');s.time=10+LULL+.1;assert.equal(t(s,1).power,'beam')
  s.time+=.1;s.easy=0;assert.equal(t(s,1).power,'beam','a person won a round: nothing is put away')
  const one=[1,2,3].flatMap(k=>hang('wizard',k,0).beams),two=[1,2,3].flatMap(k=>hang('wizard',k,1).beams)
  assert.ok(Math.min(...one)<8,'control: at full strength one beam follows another, '+Math.min(...one).toFixed(1)+' s apart');assert.ok(two.length>0,'it does come back to it');assert.ok(Math.min(...two)>=LULL-1,Math.min(...two).toFixed(1)+' s apart')
})
test('with somebody new it rests its beam as long, and that rest gets shorter each time you take a round',()=>{
  assert.deepEqual(BEAM,[20,20,10,5,0,0]);const between=start=>{const t=rival({start}),s=scene();assert.equal(t(s,1).power,'beam','its first is never kept back');for(let k=1;k<400;k++){s.time=10+k/10;if(t(s,1).power==='beam')return k/10}}
  for(let level=0;level<=TOP;level++)assert.ok(Math.abs(between(level)-Math.max(.1,BEAM[level]))<.11,level+': '+between(level))
  const t=rival({start:0}),s=scene();s.minds[0]=true;t(s,1);s.time+=.1;assert.equal(t(s,1).power,'beam','against a machine it rests nothing')
  const real=[1,2,3].flatMap(k=>hang('wizard',k,0,90,START).beams);assert.ok(real.length>0,'it does come back to it');assert.ok(Math.min(...real)>=LULL-1,Math.min(...real).toFixed(1)+' s apart')
})
test('a mind that lives by its beam comes in with its own quick cut while the beam is put away',()=>{
  const t=rival({make:()=>()=>({...still,power:'beam'})}),s=scene();s.easy=1;t.as('ra');assert.equal(t(s,1).stroke,null,'control: the first one is a beam');s.time=15;const u=t(s,1);assert.equal(u.power,null);assert.deepEqual(u.stroke,draw(styles.ra.draws.flick,95))
})
test('while it eases it never comes for you sooner than the machine rival does after a fall',()=>{
  const t=rival({start:TOP}),s=scene({braced:9.9});assert.equal(REST[TOP],0,'control: at the top it gives no time');assert.deepEqual(t(s,1).stroke,cut);s.easy=1;assert.equal(t(s,1).stroke,null);s.time=9.9+HOLD+.01;assert.deepEqual(t(s,1).stroke,cut)
})
test('when nothing has landed on anyone for a few seconds it comes to you, and it slows down so it does not fly past',()=>{
  const own={...still,move:[0,1,0]},t=rival({make:()=>()=>own}),s=scene(),at=(sec,o={},v=[0,0,0])=>{s.time=sec;Object.assign(s.f[0],{x:[0,60,0],v:[0,0,0],down:0,...o});Object.assign(s.f[1],{x:[50,60,0],down:0,v});return t(s,1)}
  assert.deepEqual(at(10).move,own.move);assert.deepEqual(at(10+LONELY-.1).move,own.move,'its own feet until then')
  let u=at(10+LONELY+.1);assert.ok(u.move[0]<-.99&&u.boost,'straight at you: '+u.move)
  u=at(13.5,{},[-300,0,0]);assert.ok(u.move[0]>.5,'closing at 300 m/s from 50 m it brakes: '+u.move)
  u=at(13.6,{v:[-200,0,0]},[-200,0,0]);assert.ok(u.move[0]<-.99,'you fly away and it keeps up')
  assert.deepEqual(at(13.7,{x:[50+ARM-1,60,0]}).move,own.move,'arm’s length is close enough')
  at(14,{down:.5});assert.deepEqual(at(14+LONELY-.1).move,own.move,'something landed, so it waits again');assert.ok(at(14.1+LONELY).move[0]<-.99)
  s.f[0].armour.cells[0]=0;assert.deepEqual(at(20).move,own.move,'a broken plate is something too')
  s.minds[0]=true;assert.deepEqual(at(40).move,own.move,'against a machine its feet are its own')
})
test('it never leaves a person waiting for long, and standing still to ask for light is something you can see',()=>{
  for(const name of ['wizard','chai','mei','ra','hero'])for(const seed of [1,2]){const h=hang(name,seed,1);assert.ok(h.still<15,`${name} ${seed}: ${h.still.toFixed(1)} s without a move`)}
})

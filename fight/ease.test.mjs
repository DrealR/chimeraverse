// The kind rival. A machine that has just beaten a person eases off until a person wins a round.
// It still tries: it waits longer, shows its moves longer and leaves an opening alone for a moment.
// It never misses on purpose.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still,STEP} from './arena.mjs'
import * as E from './ease.mjs'
import {room,START} from './room.mjs'
import {TOP} from './minds.mjs'
const {ease,mild,PACE,TELL,HOLD,LULL}=E

const MOVES=['swing','draw','well','hurl','step']
// One person who hangs in the air and one machine. `until` lets the test end the round the way it wants.
function fight({seed=1,minds=[false,true],might=false}={}){
  const a=arena({seed,minds,whole:true,might}),s=a.s,whole=s.f.map(f=>f.armour.cells.slice())
  const heal=()=>s.f.forEach((f,i)=>{f.armour.cells.set(whole[i]);f.chips=[];f.sore=0})
  const run=(seconds,each,hold=true)=>{for(let n=seconds*120;n>0;n--){if(hold)heal();a.step([s.minds[0]?null:still,null]);each?.(s)}}
  const lose=i=>{for(let n=0;n<120*60&&s.phase!=='fight';n++)a.step([s.minds[0]?null:still,null]);heal();s.f[i].armour.cells.fill(0);a.step([s.minds[0]?null:still,null]);assert.equal(s.phase,'slow','control: the round ended');assert.equal(s.winner,1-i)
    for(let n=0;n<120*60&&s.phase!=='fight';n++)a.step([s.minds[0]?null:still,null]);assert.equal(s.phase,'fight','control: the next one began')}
  return {a,s,run,lose}
}
// What the machine does in `seconds` against a person who is always whole.
function watch(F,seconds=100){ // a beam rests for 20 s, so a minute holds two at most
  const out={moves:0,longest:0,tells:[],draws:[],hits:0,misses:0,pressed:0,lulls:[]};let last=F.s.time,swing=null,draw=null,lit=null,up=F.s.time
  F.run(seconds,s=>{const me=s.f[0],t=s.time;if(me.down>0)up=t
    for(const e of s.events){if(e.by!==1)continue
      if(MOVES.includes(e.type)||e.type==='gather'||e.type==='ask'){out.longest=Math.max(out.longest,t-last);last=t} // it stands still for the last two, and you can see and stop both
      if(MOVES.includes(e.type)){out.moves++;if(t-up<.3)out.pressed++}
      if(e.type==='swing')swing={t,tip:e.tip};if(e.type==='rush'&&swing){out.tells.push((t-swing.t)/swing.tip);swing=null}
      if(e.type==='draw'){if(lit!==null)out.lulls.push(t-lit);draw=lit=t}if(e.type==='beam'&&draw!==null){out.draws.push(t-draw);draw=null}
      if(e.type==='hit')out.hits++;if(e.type==='miss')out.misses++}})
  return out
}
const mean=a=>a.reduce((n,x)=>n+x,0)/a.length,seeds=[1,2,3]
// The same second round twice, from the same lost first one: once with the easing taken away, once as it is.
const after=(seed,easy)=>{const F=fight({seed});F.lose(0);if(!easy)F.s.easy=0;return watch(F)}
const full=seeds.map(seed=>after(seed,false)),kind=seeds.map(seed=>after(seed,true))
const sum=(list,k)=>list.reduce((n,x)=>n+x[k],0),all=(list,k)=>list.flatMap(x=>x[k])

test('the rule: it eases when a person loses, comes back when a person wins, and nothing else changes it',()=>{
  for(const was of [0,1]){assert.equal(ease(was,0),was);assert.equal(ease(was,1),0);assert.equal(ease(was,2),1);assert.equal(ease(was,3),0)}
  for(const end of [4,9,255,-1,.5,NaN,undefined])assert.equal(ease(1,end),0,'what it does not know leaves it at full strength')
})
test('after it beats you it waits longer between moves, and it still comes for you',()=>{
  assert.ok(sum(full,'moves')>120,'control: at full strength it never lets up, '+sum(full,'moves'))
  assert.ok(sum(kind,'moves')<sum(full,'moves')/2,`${sum(kind,'moves')} moves against ${sum(full,'moves')}`)
  assert.ok(sum(kind,'moves')>=36,'a move every five seconds at least, on average: '+sum(kind,'moves'));for(const k of kind)assert.ok(k.longest<12,'never still for long: '+k.longest.toFixed(1))
})
test('its tells are longer, for a blade and for a beam',()=>{
  assert.ok(all(full,'tells').length>9&&all(kind,'tells').length>9&&all(full,'draws').length>2&&all(kind,'draws').length>2,'control: it swung and it drew')
  const cut=mean(all(kind,'tells'))/mean(all(full,'tells')),beam=mean(all(kind,'draws'))/mean(all(full,'draws'))
  assert.ok(cut>=1.5,'blade '+cut.toFixed(2));assert.ok(beam>=1.5,'beam '+beam.toFixed(2))
})
test('it puts its beam away for a while after each one, and it does come back to it',()=>{
  assert.ok(Math.min(...all(full,'lulls'))<8,'control: at full strength one beam follows another, '+Math.min(...all(full,'lulls')).toFixed(1)+' s apart')
  assert.ok(all(kind,'lulls').length>=2,'it still uses it: '+all(kind,'lulls').length);assert.ok(Math.min(...all(kind,'lulls'))>=15,'two beams '+Math.min(...all(kind,'lulls')).toFixed(1)+' s apart')
})
// A person who stays close and swings again and again. How many of those swings make it raise its guard.
function guards(seed,easy){
  const F=fight({seed}),s=F.s,W=s.f.map(f=>f.armour.cells.slice());s.easy=easy;let swings=0,raised=0,was=-1
  for(let n=0;n<60*120;n++){s.f.forEach((f,i)=>{f.armour.cells.set(W[i]);f.chips=[];f.sore=f.down=0});const d=s.f[1].x.map((v,i)=>v-s.f[0].x[i]),l=Math.hypot(...d)||1
    F.a.step([{...still,move:l>9?d.map(v=>v/l):[0,0,0],stroke:n%84===0?[[0,1,0],[0,0,.12]]:null},null]);swings+=s.events.filter(e=>e.type==='swing'&&e.by===0).length;if(s.f[1].guard>=0&&was<0)raised++;was=s.f[1].guard}
  return [raised,swings]
}
test('it is slower to raise its guard, and it still raises it',()=>{
  const add=easy=>[1,2,3,4,5,6,7,8].map(s=>guards(s,easy)).reduce((a,b)=>[a[0]+b[0],a[1]+b[1]]),[fr,fs]=add(0),[kr,ks]=add(1)
  assert.ok(fs>90&&ks>90,`control: you swing, ${fs} and ${ks}`);assert.ok(fr/fs>.3,`control: at full strength it guards ${fr} of ${fs}`);assert.ok(kr/ks>.03,`it still guards, ${kr} of ${ks}`);assert.ok(kr/ks<fr/fs/2,`it guards ${kr} of ${ks} swings, against ${fr} of ${fs}`)
})
test('it leaves you a moment when you are down',()=>{
  assert.ok(sum(full,'pressed')>9,'control: at full strength it follows you to the floor, '+sum(full,'pressed'));assert.ok(sum(kind,'pressed')/sum(kind,'moves')<sum(full,'pressed')/sum(full,'moves')/3,`${sum(kind,'pressed')} of ${sum(kind,'moves')} against ${sum(full,'pressed')} of ${sum(full,'moves')}`)
})
// Bearing holds you down for longer, and a hardened blow goes through your guard. Both would take back what easing off gives you.
test('while it eases it does not bear on you or harden a blow, and at full strength it does both',()=>{
  const go=easy=>{const n={bear:0,packed:0};for(const seed of seeds){const F=fight({seed,might:true});F.lose(0);F.s.easy=easy;let was=0;F.run(60,s=>{const f=s.f[1];if(f.bear)n.bear++;if(f.fist>0&&!was)n.packed++;was=f.fist})}return n}
  const hard=go(0),soft=go(1);assert.ok(hard.bear>60&&hard.packed>5,'control: '+JSON.stringify(hard));assert.deepEqual(soft,{bear:0,packed:0})
})
test('with somebody new it keeps both to itself as well, and uses them once that person has taken a few rounds',()=>{
  const go=start=>{const n={bear:0,packed:0};for(const seed of seeds){const F=fight({seed,might:true,minds:[false,room('wizard',{side:1,seed,start})]});let was=0;F.run(60,s=>{const f=s.f[1];if(f.bear)n.bear++;if(f.fist>0&&!was)n.packed++;was=f.fist})}return n}
  const best=go(TOP);assert.ok(best.bear>10&&best.packed>0,'control: '+JSON.stringify(best));for(const level of [0,START,2])assert.deepEqual(go(level),{bear:0,packed:0},'level '+level)
})
test('it never misses on purpose: its blades land as often as they did',()=>{
  // Eight fights each, because three gave only a few dozen blades and one miss moved the answer.
  const more=[4,5,6,7,8],full_=[...full,...more.map(s=>after(s,false))],kind_=[...kind,...more.map(s=>after(s,true))]
  const lands=l=>sum(l,'hits')/(sum(l,'hits')+sum(l,'misses'));assert.ok(lands(kind_)>=lands(full_)-.05,`${lands(kind_).toFixed(3)} against ${lands(full_).toFixed(3)}`)
})
test('win a round and it is back at full strength',()=>{
  const n=seeds.map(seed=>{const F=fight({seed});F.lose(0);assert.equal(mild(F.s,1),true);F.lose(1);assert.equal(mild(F.s,1),false);return watch(F).moves}).reduce((a,b)=>a+b,0)
  assert.ok(n>sum(full,'moves')*.75,`${n} moves against ${sum(full,'moves')}`)
})
test('two machines, or a machine sitting in for you, never ease',()=>{
  const F=fight({minds:[true,true]});F.lose(0);assert.equal(mild(F.s,0)||mild(F.s,1),false)
  const G=fight();G.lose(0);G.s.minds[0]=true;assert.equal(mild(G.s,1),false,'nobody is there to ease for')
  G.s.minds[0]=false;assert.equal(mild(G.s,1),true,'and it remembers when you take over again')
})
// A friend can fly a body that keeps its machine: their hands come in with the step, and the machine has it back when none do.
// `i` is the body the machine minds. The other one is a person who just hangs there. Seconds from the ask to the blade, and to the beam.
const cut=[[0,0,0],[0,1,.12]]
function visited(i,easy){
  const minds=[false,false];let ask=still;minds[i]=()=>ask
  const a=arena({seed:3,minds,whole:true}),s=a.s,f=s.f[i];s.easy=easy
  const go=friend=>{const u=[still,still];u[i]=friend?ask:null;a.step(u)}
  return {s,tells(friend,late=0){const n=()=>late-->0?false:friend // `late` steps of the machine's own first
    f.act=f.draw=null;f.wait=0;f.charge=4e7;ask={...still,stroke:cut};go(n());const blade=f.act.ready;ask=still
    f.act=null;f.wait=0;ask={...still,power:'beam'};let t=1;go(n());assert.ok(f.draw,'control: the light gathers');ask=still;while(f.draw&&t<200){go(n());t++}
    s.beams.length=0;return {blade,beam:t*STEP}}}
}
test('a friend who flies a body with a machine in it is never slowed, whichever body it is',()=>{
  for(const i of [0,1]){const full=visited(i,0).tells(true),machine=visited(i,1).tells(false),friend=visited(i,1).tells(true)
    assert.ok(Math.abs(machine.blade/full.blade-TELL)<1e-9&&machine.beam/full.beam>TELL-.1,`control: the machine in body ${i} eases, ${JSON.stringify(machine)} against ${JSON.stringify(full)}`)
    assert.deepEqual(friend,full,'body '+i)}
})
test('a friend who comes in while it eases has quick hands at once, and when they go the machine eases as it did',()=>{
  for(const i of [0,1]){const full=visited(i,0).tells(true),slow=visited(i,1).tells(false),v=visited(i,1),same=(a,b,why)=>{assert.ok(Math.abs(a.blade-b.blade)<1e-9&&Math.abs(a.beam-b.beam)<STEP*1.5,`${why}, body ${i}: ${JSON.stringify(a)} against ${JSON.stringify(b)}`)}
    same(v.tells(false),slow,'before');assert.equal(mild(v.s,i),true);same(v.tells(true),full,'they came in');assert.equal(mild(v.s,i),false);same(v.tells(false),slow,'they left');assert.equal(mild(v.s,i),true);assert.equal(v.s.easy,1)
    const half=v.tells(true,11);assert.ok(half.beam>full.beam&&half.beam<slow.beam-.2,'they came in while it gathered, and the rest of it is quick: '+half.beam)}
})
test('the numbers are gentle and still a fight',()=>{assert.ok(PACE>1&&PACE<=5);assert.ok(TELL>=1.5&&TELL<=3);assert.ok(HOLD>0&&HOLD<=2);assert.ok(LULL>=15&&LULL<=30)})
test('it never hangs in the sky gathering light for ever',()=>{
  for(const seed of [6,17,22,23]){const a=arena({seed,minds:[false,true],whole:true}),s=a.s,W=s.f.map(f=>f.armour.cells.slice());let since=0,worst=0
    for(let n=0;n<60*120;n++){s.f.forEach((f,i)=>{f.armour.cells.set(W[i]);f.chips=[]});a.step([{...still,move:[0,1,0]},null]);since=s.f[1].gather?since+1:0;worst=Math.max(worst,since)}
    assert.ok(worst<120*8,`seed ${seed}: ${(worst/120).toFixed(0)} s of gathering without a break`)}
})

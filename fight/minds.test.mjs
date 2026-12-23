import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {arena,still,powers} from './arena.mjs'
import {read} from './stroke.mjs'
import {check,mind,names,styles,rows,genes,moves,SIGHT,HAND,PRESS,TOP} from './minds.mjs'
import {tables} from './minds.tables.mjs'
const pair=(seed,left,right,wisdom=TOP)=>[mind(left,{side:0,seed,wisdom}),mind(right,{side:1,seed,wisdom})]
const run=(a,m,ticks,each)=>{for(let i=0;i<ticks;i++){const u=m.map(f=>f(a.s));each?.(u,i,a.s);a.step(u)}return a}
const hall=o=>{const a=arena({minds:[false,false],...o});a.s.cracks.push=()=>0;return a} // the practice room: towers stay up, so a fight costs less

test('five minds, each with a name, a line of plain words and its own powers',()=>{
  assert.deepEqual([...names].sort(),['chai','hero','mei','ra','wizard'])
  for(const n of names){const q=styles[n];assert.ok(q.says.length>20,n);assert.ok(q.moves.every(m=>moves.includes(m)),n)}
  const own=n=>styles[n].moves.filter(m=>powers.includes(m)).sort().join()
  assert.equal(own('wizard'),'beam,hurl,well');assert.ok(own('chai').includes('well')&&!own('chai').includes('beam'));assert.ok(own('ra').includes('beam')&&!own('ra').includes('well'));assert.ok(own('mei').includes('hurl')&&!own('mei').includes('beam'))
  assert.equal(new Set(names.map(own)).size,5,'nobody carries another one’s set')
})
test('every order is one the arena can use, and a power is always the mind’s own',()=>{
  for(const [l,r] of [['wizard','chai'],['mei','ra'],['hero','wizard']]){let pressed=0
    run(hall({seed:3}),pair(3,l,r),2400,u=>u.forEach((o,i)=>{const own=styles[[l,r][i]].moves
      assert.ok(o.move.length===3&&o.move.every(Number.isFinite)&&Math.sqrt(o.move.reduce((n,v)=>n+v*v,0))<=1+1e-9);assert.equal(typeof o.boost,'boolean');assert.equal(typeof o.guard,'boolean')
      if(o.stroke){read(o.stroke);pressed++}if(o.power){assert.ok(own.includes(o.power),o.power);pressed++}}))
    assert.ok(pressed>8,`${l} and ${r} do something: ${pressed}`)}
})
test('a mind cannot see the present: its own body and the other’s both reach it late, and its hands take time',()=>{
  assert.ok(SIGHT>=24);assert.ok(SIGHT+HAND>=30)
  for(const n of names){const orders=trick=>{const a=hall({seed:8}),m=pair(8,n,'hero'),out=[];run(a,m,700,(u,i,s)=>{out.push(JSON.stringify(u[0]));if(trick&&i===400){const [f,o]=s.f;o.x=[f.x[0]+9,f.x[1],f.x[2]];o.p=[0,0,0];o.v=[0,0,0];o.down=.6;o.charge=0;f.x=[f.x[0],f.x[1]+40,f.x[2]]}});return out}
    const plain=orders(false),odd=orders(true),first=plain.findIndex((o,i)=>o!==odd[i])
    assert.ok(first>=400+SIGHT+HAND,`${n} answered after ${first-400} ticks`);assert.ok(first<400+SIGHT+HAND+60,`${n} never noticed`)}
})
test('no mind presses faster than a hand can, at any level of wisdom',()=>{
  assert.ok(PRESS>=24)
  for(let w=0;w<=TOP;w++)for(const [l,r] of [['wizard','mei'],['ra','hero'],['chai','hero']]){const last=[-999,-999],up=[false,false]
    run(hall({seed:21+w}),pair(21+w,l,r,w),1500,(u,i)=>u.forEach((o,k)=>{const press=!!o.stroke||!!o.power||o.guard&&!up[k];up[k]=o.guard;if(press){assert.ok(i-last[k]>=PRESS,`${[l,r][k]} level ${w}: ${i-last[k]} ticks`);last[k]=i}}))}
})
test('not even a flickering foe, a bar that never empties and the fastest temper can hurry the hands',()=>{
  const full=arena({seed:1,minds:[false,false]}).s.f[0].armour
  for(const n of names){const q=styles[n],body=tables[n][0].body.map((v,i)=>genes[i]==='tempo'||genes[i]==='hold'?q.walls[genes[i]][0]:genes[i]==='lead'?q.walls.lead[1]:v)
    for(const only of [q.moves,q.moves.filter(m=>powers.includes(m)),['guard'],['guard',...q.moves.filter(m=>powers.includes(m))]]){const odds=rows.map(()=>q.moves.map(m=>only.includes(m)?100:0)),m=mind(n,{side:0,seed:3,table:{body,odds}});let last=-999,up=false,count=0
      for(let i=1;i<6000;i++){const k=(i/6|0)%4,me={x:[0,70,0],v:[0,0,0],charge:9e7,guard:-1,down:0,act:null,armour:full},foe={...me,x:[60,70,0],down:k===1?.3:0,guard:k===2?.1:-1,act:k===3?{live:true}:null}
        const o=m({tick:i,phase:'fight',round:1,f:[me,foe],wells:[],grid:null}),press=!!o.stroke||!!o.power||o.guard&&!up;up=o.guard;if(press){assert.ok(i-last>=PRESS,`${n} pressed after ${i-last} ticks, with ${only}`);last=i;count++}}
      assert.ok(count>30,`${n} pressed ${count} times with ${only}`)}}
})
test('a mind reads only what the screen shows',()=>{
  const world=new Set(['tick','phase','round','f','wells','beams','grid']),body=new Set(['x','v','charge','guard','down','act','armour','target','home']),shut=(o,ok,what)=>new Proxy(o,{get(t,k){if(typeof k==='string'&&!ok.has(k))throw new Error(`looked at ${what}.${k}`);return t[k]},set(){throw new Error('wrote to the world')}})
  for(const n of names){const a=hall({seed:5}),m=mind(n,{side:0,seed:5}),o=mind('hero',{side:1,seed:5})
    for(let i=0;i<1500;i++){const s=a.s,f=s.f.map(q=>shut({...q,act:q.act&&shut({live:q.act.live},new Set(['live']),'act')},body,'fighter')),w=s.wells.map(q=>shut({at:q.at,by:q.by},new Set(['at','by']),'well'));a.step([m(shut({tick:s.tick,phase:s.phase,round:s.round,f,wells:w,beams:s.beams.map(q=>shut({by:q.by},new Set(['by']),'beam')),grid:s.grid},world,'world')),o(s)])}}
})
test('looking changes nothing in the world',()=>{
  const play=look=>{const a=hall({seed:4}),m=pair(4,'mei','wizard'),spare=pair(4,'ra','chai');run(a,m,900,(u,i,s)=>{if(look)for(const f of spare)f(s)});return a.print()}
  assert.equal(play(true),play(false))
})
test('the same seed gives the same choices, another seed gives others',()=>{
  const log=seed=>{const a=hall({seed:6}),out=[];run(a,pair(seed,'wizard','hero'),900,u=>out.push(JSON.stringify(u)));return out.join()}
  assert.equal(log(1),log(1));assert.notEqual(log(1),log(2))
})
test('no clock, no loose dice, and no maths that differs from one chip to the next',()=>{
  const text=readFileSync(new URL('./minds.mjs',import.meta.url),'utf8').replace(/\/\/.*$/gm,'')
  assert.doesNotMatch(text,/Date|performance|Math\.random|setTimeout|fetch/);assert.doesNotMatch(text,/\b(hypot|sin|cos|tan|exp|log|pow|atan2?|acos|asin|cosh|cbrt)\b|\*\*/)
})
test('a bad request is refused and a strange world gets stillness',()=>{
  for(const bad of ['nobody','__proto__','constructor','',null,7])assert.throws(()=>mind(bad),/mind/)
  for(const o of [{seed:NaN},{seed:.5},{side:40},{side:-1},{side:.5},{wisdom:TOP+1},{wisdom:-1},{wisdom:NaN}])assert.throws(()=>mind('ra',o))
  const m=mind('ra');for(const bad of [null,undefined,7,{},{tick:NaN},{tick:1,f:[]},{tick:2,f:[null,null]}])assert.deepEqual(m(bad),{...still,move:[0,0,0]})
})
test('after a round it stops pressing, goes back to its corner, and fights again when the next one starts',()=>{
  const a=arena({seed:9,minds:[false,false]}),m=pair(9,'hero','chai');let over=0,again=0,quiet=0
  for(let i=0;i<30000&&again<240;i++){const u=m.map(f=>f(a.s));if(a.s.phase==='fight'&&over)again++;if(a.s.phase!=='fight'){over++;if(over>SIGHT+HAND+12){assert.ok(u.every(o=>!o.stroke&&!o.power),'pressed after the end');quiet++}}a.step(u)}
  assert.ok(quiet>60&&again===240,`${quiet} quiet, ${again} after`)
})
test('a mind sits straight in a seat of the arena, and fights the same fight as when it is asked by hand',()=>{
  const sat=arena({seed:12,minds:[mind('hero',{side:0,seed:12}),mind('mei',{side:1,seed:12})]}),hand=arena({seed:12,minds:[false,false]}),m=pair(12,'hero','mei')
  for(const a of [sat,hand])a.s.cracks.push=()=>0
  for(let i=0;i<900;i++){sat.step();hand.step(m.map(f=>f(hand.s)))}
  assert.equal(sat.print(),hand.print());assert.ok(sat.s.total.hit+sat.s.total.clash+sat.s.total.soak>0,'they met')
})
test('in a crowd each mind keeps its own seat and goes for the one it faces',()=>{
  const all=['wizard','chai','mei','ra','hero','mei'],crew=all.map((n,i)=>mind(n,{side:i,seed:31})),a=arena({seed:31,fighters:all.map((n,i)=>({name:n+i,side:i<3?'sea':'sky',mind:crew[i]}))});a.s.cracks.push=()=>0
  for(let i=0;i<1200;i++)a.step()
  for(const [i,f] of crew.entries())assert.ok(f.choice.count>3,all[i]+' chose '+f.choice.count);assert.ok(a.s.total.hit+a.s.total.clash+a.s.total.soak>0)
  const lone=mind('ra',{side:0,seed:1}),b=arena({seed:1,fighters:[{side:'one',mind:lone},{side:'one',mind:false}]});for(let i=0;i<200;i++)b.step();assert.equal(lone.choice.count,0,'nobody to fight, nothing pressed')
})
test('a mind knows when its dearest power is ready, from its own bar and as late as any player',()=>{
  for(const n of names){const saw=charge=>{const a=hall({seed:14}),m=pair(14,n,'chai'),out=new Set();for(let i=0;i<1500;i++){a.s.f[0].charge=charge;const was=m[0].choice.count,u=m.map(f=>f(a.s));if(m[0].choice.count>was)out.add(m[0].choice.saw);a.step(u)}return [...out]}
    const full=saw(9e7),empty=saw(0);assert.ok(full.length&&empty.length,n);assert.ok(full.every(w=>/power ready$/.test(w)),n+': '+full);assert.ok(empty.every(w=>!/ready/.test(w)),n+': '+empty)}
})
test('Ra never has the one move that carries her past the other fighter',()=>{assert.ok(!styles.ra.moves.includes('step'))})
test('it can say in plain words what it saw and what it chose',()=>{
  const m=pair(2,'chai','ra');run(hall({seed:2}),m,900);for(const f of m){assert.ok(rows.includes(f.choice.saw),f.choice.saw);assert.ok(moves.includes(f.choice.did));assert.ok(f.choice.count>3)}
})
test('a table that leaves its style, or is not a table, is refused',()=>{
  const good=tables.mei[0],bent=f=>{const t=structuredClone(good);f(t);return t}
  assert.doesNotThrow(()=>mind('mei',{table:good}));assert.throws(()=>mind('ra',{table:good}),/not Ra/)
  for(const f of [t=>{t.body[0]=500},t=>{t.body[1]=NaN},t=>{t.body[2]='1'},t=>{t.body.push(1)},t=>{t.odds.pop()},t=>{t.odds[3][1]=-1},t=>{t.odds[3][1]=.5},t=>{t.odds[3]=[]},t=>{t.odds[3]=t.odds[3].map(()=>0)},t=>{t.odds[3][0]=1e9},t=>{t.odds=null}])assert.throws(()=>mind('mei',{table:bent(f)}),RangeError,String(f))
})
test('nobody can answer light, so a mind that has been shot at watches the other’s bar',()=>{
  assert.equal(rows.filter(w=>/light/.test(w)).length,4,'a rare moment is one lesson, not fifty')
  const full=arena({seed:1,minds:[false,false]}).s.f[0].armour,warned=/their light is nearly ready$/
  const seen=(name,{shot=true,bar=13e6,by=1,until=900,down=0}={})=>{const m=mind(name,{side:0,seed:5}),out=[];let count=0
    for(let i=1;i<until;i++){const me={x:[0,70,0],v:[0,0,0],charge:0,guard:-1,down:0,act:null,armour:full},foe={...me,x:[60,70,0],charge:bar,down};m({tick:i,phase:'fight',round:i<700?1:2,f:[me,foe],wells:[],beams:shot&&i>=300&&i<360?[{by}]:[],grid:null});if(m.choice.count>count){count=m.choice.count;out.push([i,m.choice.saw])}}return out}
  for(const n of names){const log=seen(n),first=log.find(([,w])=>warned.test(w));assert.ok(first&&first[0]>=300+SIGHT,`${n} knew at ${first}`);assert.ok(log.filter(([i])=>i>440).every(([,w])=>warned.test(w)),n+' forgot, or forgot after the round')
    for(const o of [{shot:false},{bar:12e6},{by:0},{down:.4}])assert.ok(seen(n,o).every(([,w])=>!warned.test(w)),n+JSON.stringify(o))}
})

test('a table with a hole in it is refused, wherever the hole is',()=>{
  const good=tables.wizard[0],body=[...good.body],odds=good.odds.map(r=>[...r]),row=odds.map(r=>[...r]),cell=odds.map(r=>[...r]);delete body[3];delete row[5];delete cell[2][1]
  assert.equal(check('wizard',good),good);for(const [says,t] of [['the body',{body,odds}],['a row',{body:good.body,odds:row}],['a chance in a row',{body:good.body,odds:cell}]])assert.throws(()=>check('wizard',t),RangeError,says)
})

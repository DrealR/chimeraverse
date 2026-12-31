// feat-line@1: the law, with no picture and no page.
import test from 'node:test'
import assert from 'node:assert/strict'
import {ID,FLOOR,MIN_TIME,JUMP,BEAT,GAP,SHOW,SEEN,begin,feed,end,lineOf,cardOf,agrees,shownOf,sayPlaces,STEP_MAX} from './law.mjs'

const DT=1/120
test('a shared step keeps four independent lenses and never borrows the mutable position',()=>{
  const state=[begin(),begin(),begin(),begin()]
  const b={i:7,x:[0,45,0],here:true,own:true,seen:true}
  const on=new Set([7]),off=new Set()
  for(let k=0;k<=162;k++){
    b.x[0]=2*Math.min(k,155)
    const frame={t:k/120,clash:k===156,bodies:[b]}
    const modes=[on,null,k<=110?off:on,undefined]
    for(let j=0;j<state.length;j++)state[j]=feed(state[j],frame,undefined,modes[j]).state
    assert.deepEqual(state[0],state[3])
    if(k===156){assert(state[0].hold);assert.equal(state[0].card,null)}
  }
  b.x.fill(-123)
  assert.deepEqual(state.map(s=>s.fastBy),[7,7,7,7])
  assert.deepEqual(state.map(s=>s.card?.big??null),['240 m/s',null,null,'240 m/s'])
  for(const s of state){
    assert.deepEqual(s.top.from,[0,45,0])
    assert.deepEqual(s.top.to,[310,45,0])
  }
})
test('a stale lens cannot revive a record that waited for a clash',()=>{
  let state=begin()
  const seen=new Set([3])
  for(let k=0;k<=162;k++){
    const b={i:3,x:[Math.min(155,k)*2,0,0],own:true,seen:true}
    state=feed(state,{t:k/120,bodies:[b],clash:k<=158},undefined,k===157?null:seen).state
    if(k===156)assert(state.hold)
  }
  assert.equal(state.hold,null)
  assert.equal(state.card,null)
  assert.equal(state.top.big,'240 m/s')
})
// One body flying straight along `dir` at v m/s for `seconds`, one sample a step. `lead` samples at 1 m/s come first (a body that was standing).
// With lead 0 the first sample is already the start of the flight. Returns frames.
const fly=({i=0,v,seconds,t0=0,x0=[0,50,0],dir=[1,0,0],own=true,lead=6})=>{
  const out=[],n=Math.round(seconds/DT),at=(k,x)=>({t:t0+k*DT,clash:false,bodies:[{i,x:[...x],own,here:true,jumped:false}]})
  let p=[...x0],k=0
  if(lead===0)out.push(at(0,p))
  for(;k<lead;k++){out.push(at(k,p));if(k<lead-1)p=p.map((c,a)=>c+dir[a]*DT)}
  const base=Math.max(lead,1)-1
  for(let j=1;j<=n;j++){p=p.map((c,a)=>c+dir[a]*v*DT);out.push(at(base+j,p))}
  return out
}
const run=(frames,places=()=>null,state=begin())=>{
  let s=state;const cards=[],flights=[]
  for(const f0 of frames){const f={...f0,bodies:f0.bodies.map(b=>({seen:true,...b}))},r=feed(s,f,places);s=r.state;flights.push(...r.flights);if(r.card)cards.push(r.card)}
  return {s,cards,flights}
}
// then slow down for a moment, so the flight ends: two seconds of crawling
const rest=(from,t0,i=0)=>{const out=[];for(let k=1;k<=12;k++)out.push({t:t0+k*DT,clash:false,bodies:[{i,x:[from[0]+k*DT,from[1],from[2]],own:true,here:true,jumped:false}]});return out}
const last=fr=>fr.at(-1)
const endOf=(fr)=>({t:last(fr).t,x:last(fr).bodies[0].x})
const V=FLOOR*2

test('the law has a name and the numbers it was built on',()=>{
  assert.equal(ID,'feat-line@1')
  assert.ok(FLOOR>0&&MIN_TIME>0&&BEAT===1.05&&GAP===12&&SHOW===2.5&&SEEN===.6&&JUMP>FLOOR&&STEP_MAX>DT)
})

test('one unbroken stretch above the floor is one flight, speed = the way flown over the time',()=>{
  const a=fly({v:V,seconds:2}),e=endOf(a),r=run([...a,...rest(e.x,e.t)])
  assert.equal(r.flights.length,1)
  const f=r.flights[0]
  assert.ok(Math.abs(f.speed-V)<1e-6,String(f.speed))
  assert.ok(Math.abs(f.time-2)<1e-9&&Math.abs(f.way-2*V)<1e-6)
  assert.equal(r.cards.length,1)
  const c=r.cards[0]
  assert.equal(c.big,`${Math.round(V)} m/s`)
  assert.match(c.small,new RegExp(`${Math.round(2*V)} m in 2\\.0 s$`))
  assert.equal(c.by,0)
  assert.ok(Math.abs(c.until-c.t-SHOW)<1e-9)
})

test('the way is the way actually travelled, not the straight line',()=>{
  // out and back: the body ends where it began, yet it flew 3 * V m
  const out=fly({v:V,seconds:1.5}),end0=last(out),back=fly({v:V,seconds:1.5,lead:0,t0:end0.t,x0:end0.bodies[0].x,dir:[-1,0,0]}).slice(1),all=[...out,...back],e=endOf(all)
  const r=run([...all,...rest(e.x,e.t)])
  assert.equal(r.flights.length,1)
  assert.ok(r.flights[0].way>2.9*V,String(r.flights[0].way))
  assert.ok(Math.abs(r.flights[0].speed-V)<V*.02)
})

test('under the floor, or too short, is no flight',()=>{
  const slow=fly({v:FLOOR*.97,seconds:6}),e=endOf(slow)
  assert.equal(run([...slow,...rest(e.x,e.t)]).flights.length,0)
  const brief=fly({v:V,seconds:MIN_TIME*.7}),b=endOf(brief),r=run([...brief,...rest(b.x,b.t)])
  assert.equal(r.flights.length,0);assert.equal(r.cards.length,0)
})

test('somebody throwing or knocking them is not their speed',()=>{
  // thrown from the start: the whole stretch is not theirs
  const thrown=fly({v:V,seconds:3,own:false}),e=endOf(thrown)
  assert.equal(run([...thrown,...rest(e.x,e.t)]).flights.length,0)
  // their own flight ends the moment they are hit; what the blow gives does not make the flight longer
  const own=fly({v:V,seconds:1.5}),hit=fly({v:V*3,seconds:2,lead:0,t0:last(own).t,x0:last(own).bodies[0].x,own:false}).slice(1),h=endOf(hit)
  const r=run([...own,...hit,...rest(h.x,h.t)])
  assert.equal(r.flights.length,1)
  assert.ok(Math.abs(r.flights[0].time-1.5)<4*DT,String(r.flights[0].time))
  assert.ok(Math.abs(r.flights[0].speed-V)<V*.03)
})

test('speed carried out of a throw is not a flight until the body has been slow once',()=>{
  const thrown=fly({v:V,seconds:1,own:false,lead:0}),then=fly({v:V,seconds:2,lead:0,t0:last(thrown).t,x0:last(thrown).bodies[0].x}).slice(1),e=endOf(then)
  const r=run([...thrown,...then,...rest(e.x,e.t)])
  assert.equal(r.flights.length,0,'still carried by the throw')
  // slow down once (a crawl), then fly: now it counts
  const crawl=rest(e.x,e.t),c=endOf(crawl),again=fly({v:V,seconds:2,lead:0,t0:c.t,x0:c.x}).slice(1),g=endOf(again)
  const r2=run([...thrown,...then,...crawl,...again,...rest(g.x,g.t)])
  assert.equal(r2.flights.length,1)
})

test('a jump of position is never a flight, and does not arm one',()=>{
  const frames=[],big=[...Array(30)].map((_,k)=>({t:k*DT,clash:false,bodies:[{i:0,x:[k*DT*0,50,0],own:true,here:true,jumped:false}]}))
  frames.push(...big)
  // respawn 900 m away in one step, then still
  const t=30*DT,after=[...Array(240)].map((_,k)=>({t:t+k*DT,clash:false,bodies:[{i:0,x:[900,50,0],own:true,here:true,jumped:k===0}]}))
  const r=run([...frames,...after])
  assert.equal(r.flights.length,0)
  // a jump flagged by the game, however short the hop, and then a speed above the floor right after: not a flight either
  const a=fly({v:V,seconds:2,x0:[900,50,0],t0:t+240*DT});a[0].bodies[0].jumped=true
  const ae=endOf(a),r2=run([...frames,...after,...a,...rest(ae.x,ae.t)])
  assert.equal(r2.flights.length,1,'the jump flag only breaks the first step; the stretch after it is theirs')
  // a displacement beyond any body's speed is a jump even without the flag
  const huge=[{t:0,clash:false,bodies:[{i:0,x:[0,0,0],own:true,here:true,jumped:false}]},{t:DT,clash:false,bodies:[{i:0,x:[JUMP*DT*3,0,0],own:true,here:true,jumped:false}]}]
  const r3=run(huge);assert.equal(r3.flights.length,0)
})

test('a body that is gone from the picture (out, fused, between worlds) is not flying',()=>{
  const a=fly({v:V,seconds:2}).map((f,k)=>k>60&&k<90?{...f,bodies:[{...f.bodies[0],here:false}]}:f),e=endOf(a)
  const r=run([...a,...rest(e.x,e.t)])
  assert.equal(r.flights.length,0,'the first 0.5 s is too short; what it did while gone is nobody\'s flight, and it is not armed until it has been slow once')
  const slow=rest(e.x,e.t),s=endOf(slow),again=fly({v:V,seconds:2,lead:0,t0:s.t,x0:s.x}).slice(1),g=endOf(again)
  assert.equal(run([...a,...slow,...again,...rest(g.x,g.t)]).flights.length,1)
})

test('only a flight 5 % faster than the best so far is shown',()=>{
  const first=fly({v:V,seconds:2}),e1=endOf(first)
  const slower=fly({v:V*1.04,seconds:2,t0:e1.t+14,x0:[0,50,0]}),e2=endOf(slower)
  const beats=fly({v:V*1.1,seconds:2,t0:e2.t+14,x0:[0,50,0]}),e3=endOf(beats)
  const r=run([...first,...rest(e1.x,e1.t),...slower,...rest(e2.x,e2.t),...beats,...rest(e3.x,e3.t)])
  assert.equal(r.flights.length,3)
  assert.equal(r.cards.length,2,'the first, and the one 10 % up on the 4 % one; not the 4 %')
  assert.ok(r.cards[1].speed>r.cards[0].speed*BEAT)
  assert.equal(r.s.best,r.flights[2].speed)
  assert.equal(r.s.n,3,'every counted flight is counted')
})

test('a slower flight never shows; a record that came too soon waits for the gap and is still the best',()=>{
  const first=fly({v:V,seconds:2}),e1=endOf(first)
  const quick=fly({v:V*1.5,seconds:2,t0:e1.t+3,x0:[0,50,0]}),e2=endOf(quick)
  // the quick one ends 3 s after the first line: it is held for the gap, and the body stays on the glass, so it comes 12 s after the first
  const wait=[...Array(14*120)].map((_,k)=>({t:e2.t+(k+13)*DT,clash:false,bodies:[{i:0,x:[e2.x[0]+(k+13)*DT,e2.x[1],e2.x[2]],own:true,here:true,jumped:false}]}))
  const r=run([...first,...rest(e1.x,e1.t),...quick,...rest(e2.x,e2.t),...wait])
  assert.equal(r.cards.length,2)
  assert.ok(r.cards[1].t-r.cards[0].t>=12-DT&&r.cards[1].t-r.cards[0].t<12+3*DT,String(r.cards[1].t-r.cards[0].t))
  assert.ok(Math.abs(r.s.best-V*1.5)<1,String(r.s.best))
  // a flight at 1.52 V does not beat it by 5 %
  const third=fly({v:V*1.52,seconds:2,t0:e2.t+14*120*DT+20,x0:[0,50,0]}),e3=endOf(third)
  const r2=run([...first,...rest(e1.x,e1.t),...quick,...rest(e2.x,e2.t),...wait,...third,...rest(e3.x,e3.t)])
  assert.equal(r2.cards.length,2)
})

test('never during a beam clash',()=>{
  const a=fly({v:V,seconds:2}).map(f=>({...f,clash:true})),e=endOf(a),tail=rest(e.x,e.t).map(f=>({...f,clash:true}))
  const r=run([...a,...tail])
  assert.equal(r.flights.length,1);assert.equal(r.cards.length,0)
  assert.equal(r.s.best,r.flights[0].speed,'the flight still counts for what was seen')
})

test('a line that came in a clash waits for the clash to end, for as long as its body stays on the glass',()=>{
  const a=fly({v:V,seconds:2}),e=endOf(a)
  const mk=(k,clash,seen=true)=>({t:e.t+(k+1)*DT,clash,bodies:[{i:0,x:[e.x[0]+(k+1)*DT,e.x[1],e.x[2]],own:true,here:true,jumped:false,seen}]})
  // a clash that lasts 10 s, far longer than any fixed wait: the line comes when it ends, standing from that moment
  const long=[...Array(1500)].map((_,k)=>mk(k,k<1200))
  const r=run([...a.map(f=>({...f,clash:true})),...long])
  assert.equal(r.cards.length,1)
  assert.ok(r.cards[0].t>=e.t+10-DT&&r.cards[0].t<=e.t+10+2*DT,String(r.cards[0].t-e.t))
  assert.ok(Math.abs(r.cards[0].until-r.cards[0].t-SHOW)<1e-9)
  // the body leaves the glass during the clash: the line is dropped for good, and nothing comes when the clash ends
  const gone=[...Array(1500)].map((_,k)=>mk(k,k<1200,k<600))
  const r2=run([...a.map(f=>({...f,clash:true})),...gone])
  assert.equal(r2.cards.length,0)
  assert.equal(r2.s.hold,null)
  // back on the glass after the clash does not bring it back
  const back=[...Array(1500)].map((_,k)=>mk(k,k<1200,k<600||k>1300))
  assert.equal(run([...a.map(f=>({...f,clash:true})),...back]).cards.length,0)
})

test('a card that is already up leaves at once when a clash begins, and does not come back after it',()=>{
  const a=fly({v:V,seconds:2}),e=endOf(a),r0=run([...a,...rest(e.x,e.t)])
  assert.equal(r0.cards.length,1)
  const up=r0.s.card;assert.ok(up)
  // the same frames, but a clash begins 0.5 s after the card went up and lasts 0.4 s
  const tail=[...Array(300)].map((_,k)=>({t:up.t+(k+1)*DT,clash:(k+1)*DT>=.5&&(k+1)*DT<.9,bodies:[{i:0,x:[e.x[0]+(k+1)*DT,e.x[1],e.x[2]],own:true,here:true,jumped:false}]}))
  let s=r0.s;const seen=[]
  for(const f of tail){s=feed(s,{...f,bodies:f.bodies.map(b=>({seen:true,...b}))},()=>null).state;seen.push({t:f.t,clash:f.clash,card:s.card})}
  for(const o of seen){
    if(o.clash)assert.equal(o.card,null,'no card in a clash, not even one that was already up: t='+(o.t-up.t))
    else if(o.t-up.t<.5)assert.ok(o.card,'still up before the clash')
    else assert.equal(o.card,null,'and it does not come back after it')
  }
  assert.equal(seen.filter(o=>o.card).length>0,true)
})

test('a held line is dropped when something faster has flown meanwhile',()=>{
  // body 0 flies at V for 2 s (it ends at 2 s), body 1 flies 3 % faster for 1.2 s ending 0.6 s later; a clash holds the screen until 2.9 s
  const pos=(t,from,to,v,x0)=>{const d=t<from?0:Math.min(t,to)-from;return [x0+(d>0?v*d:0)+(t>to?0:0),50,x0===0?0:300]}
  const all=[]
  for(let k=0;k<=Math.round(5/DT);k++){const t=k*DT
    all.push({t,clash:t<2.9,bodies:[{i:0,x:[Math.min(t,2)<.05?t:Math.min(t,2)>=.05?(.05*1+(Math.min(t,2)-.05)*V):0,50,0],own:true,here:true,jumped:false},
      {i:1,x:[t<1.4?0:(Math.min(t,2.6)-1.4)*V*1.03,50,300],own:true,here:true,jumped:false}]})}
  const r=run(all)
  assert.equal(r.flights.length,2)
  assert.ok(r.flights[1].speed>r.flights[0].speed)
  assert.equal(r.cards.length,0,'the first one is held, then it is not the fastest any more; the second did not beat it by 5 %')
})

// A body flying at v along x for `secs`, on the glass for the last `share` of its way (so it is on the glass when the flight ends), then resting there.
const seenFly=({i=0,v=V,secs=2,share=1,t0=0,x0=[0,50,0]})=>{
  const fr=fly({i,v,seconds:secs,t0,x0}),e=endOf(fr),total=fr.length,from=6+Math.round((total-6)*(1-share))
  const marked=fr.map((f,k)=>({...f,bodies:[{...f.bodies[0],seen:share>0&&k>=from}]}))
  return [...marked,...rest(e.x,e.t,i).map(f=>({...f,bodies:[{...f.bodies[0],seen:share>0}]}))]
}

test('a record nobody saw shows nothing, and raises nothing a camera has seen',()=>{
  const r=run(seenFly({v:V*2,share:0}))
  assert.equal(r.flights.length,1);assert.equal(r.cards.length,0)
  assert.equal(r.s.best,0,'the best seen stays at nothing')
  assert.ok(Math.abs(r.s.fast-V*2)<1,'the round still knows its true fastest')
  assert.equal(r.flights[0].seen,0)
})

test('the next seen flight that beats the best seen shows, even if the unseen record was faster; its numbers are its own',()=>{
  const first=seenFly({v:V*2,share:0}),e1=endOf(first)
  const second=seenFly({i:1,v:V,t0:e1.t+14,x0:[0,50,300]}),e2=endOf(second)
  const r=run([...first,...second.slice(0)].map(f=>({...f,bodies:f.bodies})))
  assert.equal(r.flights.length,2)
  assert.equal(r.cards.length,1)
  const c=r.cards[0],f=r.flights[1]
  assert.equal(c.by,1);assert.equal(c.speed,f.speed)
  assert.equal(c.big,`${Math.round(f.speed)} m/s`)
  assert.match(c.small,new RegExp(`^${Math.round(f.way)} m in ${(Math.round(f.time*10)/10).toFixed(1)} s$`))
  assert.notEqual(c.big,`${Math.round(V*2)} m/s`,'nothing of the unseen flight leaks into the line')
  assert.ok(Math.abs(r.s.best-V)<1&&Math.abs(r.s.fast-V*2)<1)
  // and a third seen flight must beat the seen one, not the unseen one: 10 % up on the second shows although far under the first
  const third=seenFly({i:2,v:V*1.1,t0:e2.t+14,x0:[0,50,600]}),r2=run([...first,...second,...third])
  assert.equal(r2.cards.length,2)
})

test('seen means on the glass for at least 60 % of the way flown',()=>{
  assert.equal(run(seenFly({share:.5})).cards.length,0,'half seen is not seen')
  assert.equal(run(seenFly({share:.7})).cards.length,1)
  const r=run(seenFly({share:.7}));assert.ok(r.flights[0].seen>=SEEN&&r.flights[0].seen<.8,String(r.flights[0].seen))
  // seen by the way, not by the clock: a body seen for the slow start and not for the fast end has not been seen
  const fr=fly({v:V,seconds:2}),e=endOf(fr)
  const bytime=fr.map((f,k)=>({...f,bodies:[{...f.bodies[0],seen:k<fr.length*.7}]}))
  assert.equal(run([...bytime,...rest(e.x,e.t)]).flights[0].seen>=SEEN,true,'uniform speed: 70 % of the time is 70 % of the way')
})

test('two cameras can disagree: the same flights, different glass, different lines',()=>{
  const a=fly({i:0,v:V,seconds:2}),b=fly({i:1,v:V*1.2,seconds:2,x0:[0,50,300],t0:20}),ea=endOf(a),eb=endOf(b)
  const frames=[...a,...rest(ea.x,ea.t,0),...b,...rest(eb.x,eb.t,1)].map(f=>f)
  const as=(who)=>frames.map(f=>({...f,bodies:f.bodies.map(q=>({...q,seen:q.i===who}))}))
  // camera one sees body 0 only, camera two body 1 only: each shows the flight it saw
  const one=run(as(0)),two=run(as(1))
  assert.deepEqual(one.cards.map(c=>c.by),[0]);assert.deepEqual(two.cards.map(c=>c.by),[1])
  assert.ok(Math.abs(one.s.fast-two.s.fast)<1e-9,'the true fastest is the same for both')
  assert.equal(lineOf(one.s,{name:i=>'F'+i}),lineOf(two.s,{name:i=>'F'+i}),'and so is the line at the end of the round')
  assert.match(lineOf(one.s,{name:i=>'F'+i}),/^Fastest flight: F1,/)
  // camera three sees both: the second beats the first by 20 %
  const both=run(frames.map(f=>({...f,bodies:f.bodies.map(q=>({...q,seen:true}))})))
  assert.deepEqual(both.cards.map(c=>c.by),[0,1])
})

test('never two at once: of two flights ending in the same step the faster is shown',()=>{
  const a=fly({i:0,v:V,seconds:2}),b=fly({i:1,v:V*1.2,seconds:2,x0:[0,50,200]})
  const both=a.map((f,k)=>({...f,bodies:[f.bodies[0],b[k].bodies[0]]}))
  const e=endOf(a),tail=rest(e.x,e.t).map((f,k)=>({...f,bodies:[f.bodies[0],{i:1,x:[V*1.2*2+k*DT,50,200],own:true,here:true,jumped:false}]}))
  const r=run([...both,...tail])
  assert.equal(r.flights.length,2)
  assert.equal(r.cards.length,1)
  assert.equal(r.cards[0].by,1)
})

test('place names come only from what the game knows; no name, no place',()=>{
  const places=x=>x[0]<50?'the pier':x[0]>300?'The Harbor Light':null
  const a=fly({v:V,seconds:2,x0:[0,50,0]}),e=endOf(a),r=run([...a,...rest(e.x,e.t)],places)
  assert.match(r.cards[0].small,/^The pier to The Harbor Light, \d+ m in 2\.0 s$/)
  const none=run([...a,...rest(e.x,e.t)],()=>null).cards[0]
  assert.match(none.small,/^\d+ m in 2\.0 s$/)
  assert.doesNotMatch(none.small,/undefined|null|NaN/)
  const onlyEnd=run([...a,...rest(e.x,e.t)],x=>x[0]>300?'The Harbor Light':null).cards[0]
  assert.match(onlyEnd.small,/^To The Harbor Light, \d+ m in 2\.0 s$/)
  const onlyStart=run([...a,...rest(e.x,e.t)],x=>x[0]<50?'the pier':null).cards[0]
  assert.match(onlyStart.small,/^From the pier, \d+ m in 2\.0 s$/)
  const same=run([...a,...rest(e.x,e.t)],()=>'the pier').cards[0]
  assert.match(same.small,/^Around the pier, \d+ m in 2\.0 s$/)
  // a place function that throws or gives nonsense is no place
  assert.match(run([...a,...rest(e.x,e.t)],()=>{throw new Error('x')}).cards[0].small,/^\d+ m in 2\.0 s$/)
  assert.match(run([...a,...rest(e.x,e.t)],()=>({name:'x'})).cards[0].small,/^\d+ m in 2\.0 s$/)
})

test('place words are plain: names are cleaned, a long one is cut',()=>{
  assert.equal(sayPlaces('the pier','The Harbor Light'),'The pier to The Harbor Light')
  assert.equal(sayPlaces(null,null),'')
  assert.equal(sayPlaces('x'.repeat(80),null).length<=45,true)
  assert.equal(sayPlaces('a\nb\u0000<c>',null),'From ab c')
})

test('the shown number and the shown way and time must agree to rounding, or nothing is shown',()=>{
  const ok={way:310.4,time:1.64,speed:310.4/1.64}
  assert.deepEqual(shownOf(ok),{speed:189,way:310,time:1.6})
  assert.ok(agrees(shownOf(ok)))
  assert.ok(cardOf({...ok,i:0,t:5,t0:3.36,from:[0,0,0],to:[1,1,1]},()=>null))
  // a number that does not fit its own way and time
  assert.equal(agrees({speed:214,way:310,time:1.6}),false)
  assert.equal(cardOf({way:310,time:1.6,speed:214,i:0,t:5,t0:3.4,from:[0,0,0],to:[1,1,1]},()=>null),null)
  // the way read as 0, the time as 0, or not a number
  for(const bad of [{speed:1,way:0,time:1},{speed:1,way:1,time:0},{speed:NaN,way:1,time:1},{speed:1,way:Infinity,time:1}])assert.equal(agrees(bad),false)
  // rounding alone never makes a real flight disagree: sweep many real ones
  for(let k=0;k<5000;k++){const time=MIN_TIME+(k*7919%4000)/1000,way=FLOOR*time+(k*104729%90000)/100,f={way,time,speed:way/time};assert.ok(agrees(shownOf(f)),JSON.stringify(f))}
})

test('the law is total: nonsense in, no throw, nothing out',()=>{
  const junk=[null,undefined,{},{t:NaN},{t:1},{t:1,bodies:'x'},{t:'a',bodies:[]},{t:1,bodies:[null,{},{i:'x'},{i:-1,x:[0,0,0]},{i:99,x:[0,0,0],own:true},{i:0,x:[NaN,0,0],own:true},{i:0,x:'abc'}]},{t:-5,bodies:[{i:0,x:[0,0,0],own:true}]},[],5,'str']
  let s=begin()
  for(const j of junk){const r=feed(s,j,()=>{throw new Error('no')});assert.ok(r&&r.state&&Array.isArray(r.flights));assert.equal(r.card,null);s=r.state}
  assert.doesNotThrow(()=>feed(null,junk[6],()=>null))
  assert.equal(feed(null,{t:1,bodies:[]},()=>null).card,null)
  assert.equal(end(null,{name:'x'}).line,null)
  assert.equal(end(begin(),{name:'x'}).line,null)
})

test('time that goes back or jumps forward breaks the stretch, it does not make a flight',()=>{
  const a=fly({v:V,seconds:1.5}),back=[{t:.2,clash:false,bodies:[{i:0,x:[0,50,0],own:true,here:true,jumped:false}]}]
  const gap=fly({v:V,seconds:1.5,t0:3+STEP_MAX*3,x0:[V,50,0]})
  const ge=endOf(gap),r=run([...a,...back,...gap,...rest(ge.x,ge.t)])
  assert.equal(r.flights.length,2,'each side of the break is its own flight')
  assert.ok(r.flights.every(f=>f.time<1.6),'none reaches across it')
})

test('feed does not change its input, and the same frames give the same lines',()=>{
  const frames=fly({v:V,seconds:2}),e=endOf(frames),all=[...frames,...rest(e.x,e.t)]
  const s0=begin();const deep=o=>{if(o&&typeof o==='object'){Object.freeze(o);for(const v of Object.values(o))deep(v)}return o};deep(s0)
  let s=s0;for(const f of all){deep(f);s=feed(s,f,()=>null).state}
  const a=run(all),b=run(all)
  assert.deepEqual(a.cards,b.cards);assert.deepEqual(a.s,b.s)
  assert.notEqual(s,s0)
})

test('at the end the round names its fastest flight once, with the fighter',()=>{
  const a=fly({i:2,v:V,seconds:2}),e=endOf(a),r=run([...a,...rest(e.x,e.t,2)],x=>null)
  const done=end(r.s,{name:i=>'Kestrel '+i})
  assert.match(done.line,/^Fastest flight: Kestrel 2, \d+ m\/s, \d+ m in 2\.0 s$/)
  assert.equal(done.state.named,true)
  assert.equal(lineOf(done.state,{name:i=>'Kestrel '+i}),done.line,'asking again, without saying it, gives the same words')
  assert.equal(lineOf(null,{name:()=>'x'}),null);assert.equal(lineOf(begin(),{name:()=>'x'}),null)
  assert.equal(end(done.state,{name:i=>'Kestrel '+i}).line,null,'once')
  assert.equal(end(done.state,{name:i=>'Kestrel '+i}).state,done.state)
  // a flight hidden by a clash or by the gap is still the round's fastest
  const b=fly({v:V,seconds:2}).map(f=>({...f,clash:true})),e2=endOf(b),hid=run([...b,...rest(e2.x,e2.t).map(f=>({...f,clash:true}))])
  assert.equal(hid.cards.length,0)
  assert.match(end(hid.s,{name:()=>'Ra'}).line,/Ra/)
  // the name function may fail: then nothing is said, never a made-up name
  assert.equal(end(r.s,{name:()=>{throw new Error('no')}}).line,null)
  assert.equal(end(r.s,{name:()=>''}).line,null)
})

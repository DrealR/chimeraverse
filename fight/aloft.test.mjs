// The fight between worlds. The expected numbers here come from the physics, worked out by
// hand first. The books of each blow are checked from outside: a twin fight, the same to the
// last bit, misses that one blow, so what they had just before it is known exactly.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,MASS,STEP,FULL} from './arena.mjs'
import {C,AIR,laws,energyOf,velocity} from './clash.mjs'
import {seen,carry,cause,clear,roam,whole8,ways,MIDDLE,BOUND,LEAST,LONG,OUT} from './aloft.mjs'
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),len=a=>Math.hypot(...a),times=(a,k)=>a.map(v=>v*k)
const near=(a,b,tol,what)=>assert.ok(Math.abs(a-b)<=tol,`${what}: ${a} and ${b} are ${Math.abs(a-b)} apart`)
const full=f=>Math.hypot(f.mass*C,len(f.p))*C // all of a body's energy, the part for being there too
const pair=s=>{const E=full(s.f[0])+full(s.f[1]),P=len(add(s.f[0].p,s.f[1].p))*C;return Math.sqrt((E-P)*(E+P))} // the same number from every frame
const plates=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
const sky=(seed=77,minds=[true,true])=>arena({seed,minds,city:'sky',whole:true})
const run=(a,seconds,look)=>{for(let i=0;i<seconds*120;i++){a.step();look?.(a.s,i)}return a}

test('momentum seen from a moving frame, by hand',()=>{
  // Half the speed of light: 1/sqrt(1-1/4) = 1.1547005383792515. A body at rest falls behind at that, 400 kg and 600 m/s.
  const still=seen({mass:400,p:[0,0,0]},[0,600,0]);near(still[1],-277128.1292110204,1e-6,'left behind');assert.equal(still[0],0)
  // One that flies along with the frame stands still in it.
  const along=seen({mass:400,p:[0,277128.1292110204,0]},[0,600,0]);near(along[1],0,1e-6,'flying along')
  // What is across the way does not change, and there and back is the same place.
  const p=[31000,-54000,120000],there=seen({mass:400,p},[0,310,0]),back=seen({mass:400,p:there},[0,-310,0]);near(there[0],p[0],0,'across');near(there[2],p[2],0,'across')
  p.forEach((v,k)=>near(back[k],v,1e-7,'there and back'))
  assert.throws(()=>seen({mass:400,p},[0,1200,0]),RangeError,'no frame rides with light')
})
test('in the open sky nothing falls and nobody drifts away',()=>{
  const a=sky(1,[false,false]);assert.equal(a.blocks(),0,'not one block')
  assert.deepEqual(a.s.aloft,{at:[...MIDDLE],reach:BOUND});assert.equal(arena({seed:1}).s.aloft,null,'a city keeps its ground')
  const [f,g]=a.s.f;f.x=[-5,70,0];g.x=[5,70,0];f.down=1;a.step();near(f.p[1],0,1e-9,'no fall');run(a,.9);near(f.x[1],70,1e-9,'still at its height')
  const b=arena({seed:1,minds:[false,false]});b.s.f[0].down=1;run(b,.9);assert.ok(b.s.f[0].x[1]<66,'over a city it does fall')
  a.throw(0,[-300,0,0]);let far=0;run(a,8,s=>{far=Math.max(far,len(sub(s.f[0].x,MIDDLE)))});assert.ok(far>BOUND&&far<BOUND+300/Math.sqrt(22),'far '+far)
  assert.ok(len(sub(a.s.f[0].x,MIDDLE))<BOUND+300/22+.1,'it comes back until a body that only hovers can hold its place against the wind')
  a.s.f[1].x=[0,-900,0];a.step();assert.ok(a.s.f[1].x[1]<-800,'there is no floor to be lifted to')
})
test('there is nothing to hurl up there, so it costs nothing',()=>{const a=sky(1,[false,false]);a.s.f[0].charge=FULL;a.step([{move:[0,0,0],power:'hurl'}]);assert.ok(a.s.f[0].charge>FULL*.99,String(a.s.f[0].charge))})
test('charging in the sky lifts no stones, because there is no street under it',()=>{
  const a=sky(3,[false,false]);a.s.f.forEach(f=>f.x[1]=6);let stones=0;for(let i=0;i<240;i++){a.step([{move:[0,0,0],gather:true}]);stones=Math.max(stones,a.feel().stones?.length??0)}
  assert.ok(a.s.f[0].charge>2e7);assert.equal(stones,0)
})

// A real leaving: they fight over a city, both are lifted, and the fight is handed to the sky.
const leaving=(seed,air=77)=>{
  const from=arena({seed,minds:[true,true],whole:true}),to=sky(air);run(from,6);from.s.lift=true;let n=0
  while(!clear(from.s)&&n++<1080)from.step()
  const mid=times(add(from.s.f[0].x,from.s.f[1].x),.5);return {from,to,mid,climb:n/120}
}
const flight=seed=>{const {from,to,mid}=leaving(seed);carry(from,to,{by:sub(MIDDLE,mid),frame:[0,180,0]});return to}
test('a lift takes both of them over the roofs, still fighting',()=>{for(const seed of [4,9,21]){const {from,climb}=leaving(seed);assert.ok(climb<9,`seed ${seed} took ${climb}`);for(const f of from.s.f)assert.ok(f.x[1]>OUT)}})
test('the handover keeps everything they had, and leaves nothing behind',()=>{
  for(const seed of [4,9,21]){
    const {from,to,mid}=leaving(seed),s=from.s;s.wins=[2,1];s.round=4;s.f[0].armour.cells.set(s.f[0].armour.cells.map((c,i)=>i%9?c:0));s.f[1].down=.4;s.f[0].combo=3;s.minds=[false,true]
    const was=s.f.map(f=>({n:plates(f),charge:f.charge,down:f.down,combo:f.combo,x:[...f.x],act:f.act&&{...f.act},guard:f.guard,sore:f.sore,chips:f.chips.length})),whole_=pair(s),held=s.f[0].charge+s.f[1].charge,frame=[0,231,0]
    carry(from,to,{by:sub(MIDDLE,mid),frame})
    const t=to.s;near(pair(t),whole_,whole_*1e-12,'the energy both frames agree on')
    t.f.forEach((f,i)=>{const w=was[i];assert.equal(plates(f),w.n);assert.equal(f.charge,w.charge);assert.equal(f.down,w.down);assert.equal(f.combo,w.combo);assert.deepEqual(f.act,w.act);assert.equal(f.guard,w.guard);assert.equal(f.sore,w.sore);assert.equal(f.chips.length,w.chips);add(w.x,sub(MIDDLE,mid)).forEach((v,k)=>near(f.x[k],v,1e-9,'place'));velocity(f).forEach((v,k)=>assert.equal(f.v[k],v))})
    assert.deepEqual([...t.wins],[2,1]);assert.equal(t.round,4);assert.deepEqual(t.minds,[false,true])
    assert.equal(s.f[0].charge+s.f[1].charge,0,'no light is counted twice');assert.equal(t.f[0].charge+t.f[1].charge,held);assert.ok(!s.lift&&!s.beams.length&&!s.wells.length&&s.f.every(f=>!f.chips.length))
    // The armour is a copy. A plate lost in the sky is not lost twice.
    const n=plates(s.f[1]);t.f[1].armour.cells.fill(0);assert.equal(plates(s.f[1]),n)
  }
})
test('a beam, a well and a finished round go with them, on the new clock',()=>{
  const from=arena({seed:9,minds:[false,false],whole:true}),to=sky();run(from,3);run(to,1.25);const s=from.s;s.wells.push({by:0,at:[3,90,4],born:s.time-1,life:2.6});s.beams.push({by:1,from:[0,80,0],dir:[0,1,0],born:s.time,head:4,energy:3e7,done:0,hit:false});s.phase='mend';s.phaseAt=s.time-.5;s.f[0].flung={by:1,until:s.time+.7};s.f[1].braced=s.time+.6;s.beams[0].payer=0
  carry(from,to,{by:[0,-20,0],frame:[0,100,0]});const t=to.s
  assert.deepEqual(t.wells[0].at,[3,70,4]);near(t.time-t.wells[0].born,1,1e-12,'the well is as old');assert.deepEqual(t.beams[0].from,[0,60,0]);assert.equal(t.phase,'mend');near(t.time-t.phaseAt,.5,1e-12,'the mend is as old');near(t.f[0].flung.until-t.time,.7,1e-12,'still thrown');near(t.f[1].braced-t.time,.6,1e-12,'and still braced');assert.equal(t.f[0].braced,undefined);assert.equal(s.f[1].braced,undefined,'who left has nothing left to brace');assert.equal(t.beams[0].payer,0)
  run(to,3);assert.equal(t.phase,'fight','the round is mended on the way')
})
test('blows land all the way across',()=>{
  for(const seed of [4,9,21]){const a=flight(seed),at=[];run(a,32,(s,i)=>{if(s.events.some(e=>['hit','clash','spring','soak'].includes(e.type)))at.push(i/120)});assert.ok(at.length>=8,`seed ${seed} had ${at.length}`)
    let gap=0,last=0;for(const t of [...at,32]){gap=Math.max(gap,t-last);last=t}assert.ok(gap<12,`seed ${seed} went ${gap} s without one`)}
})

// ------------------------------------------------------------- the books
const kinds=['hit','clash','spring','soak'],muddy=new Set(['burn','mirror','collapse','beam','slam','pelt','seam-open','seam-join','seam-reached','seam-burst','seam-away','release','pair','win'])
// What one blow should have let go, from the two bodies just before it and just after.
function owed(e,was,now){
  const [a,b]=was
  if(e.type==='clash'){const n=times(sub(b.x,a.x),1/len(sub(b.x,a.x))),k=MASS*e.tip*.6 // both blades push, then they meet
    return energyOf({...a,p:add(a.p,n,k)})+energyOf({...b,p:add(b.p,n,-k)})-energyOf(now[0])-energyOf(now[1])+1e6}
  const f=was[e.by],o=was[1-e.by],F=now[e.by],O=now[1-e.by],m=laws.brace(o.guard),push=sub(O.p,o.p),P=len(push),n=times(push,1/P) // the struck one is pushed along the line of the blow
  const swung=add(f.p,n,MASS*e.tip*.75);sub(add(swung,n,-P*m),F.p).forEach((v,k)=>near(v,0,1e-6,'both get the same push, axis '+k))
  return energyOf({mass:f.mass,p:swung})+energyOf({mass:o.mass*m,p:times(o.p,m)})-energyOf(F)-energyOf({mass:o.mass*m,p:times(O.p,m)})
}
const copy=s=>s.f.map(f=>({mass:f.mass,p:[...f.p],x:[...f.x],guard:f.guard}))
function books(seed){
  const list=[];{const a=flight(seed);run(a,32,(s,i)=>{const e=s.events.filter(e=>kinds.includes(e.type));if(e.length===1&&!s.events.some(e=>muddy.has(e.type))&&!s.seams.length)list.push({i,e:e[0],now:copy(s)})})}
  // One twin runs beside the fight up to each blow, misses it, and is thrown away.
  return list.filter((_,k)=>k%3===0).map(({i,e,now})=>{const t=flight(seed);for(let k=0;k<i;k++)t.step();for(const f of t.s.f)if(f.act)f.act.at=-1;t.step();assert.ok(!t.s.events.some(e=>kinds.includes(e.type)),'the twin misses');return {e,was:copy(t.s),now}})
}
const all=[4,9,21].flatMap(books)
test('every joule of a blow in flight is accounted for',()=>{
  assert.ok(all.length>=9,'checked '+all.length);assert.ok(new Set(all.map(b=>b.e.type)).size>=2)
  for(const b of all)near(owed(b.e,b.was,b.now),b.e.energy,1e-4,b.e.type)
})
test('one joule that should not be there is caught',()=>{for(const b of all)assert.throws(()=>near(owed(b.e,b.was,b.now),b.e.energy+1,1e-4,b.e.type),/apart/)})
test('the same blow over a city and in the sky is the same blow',()=>{
  const go=a=>{const [f,g]=a.s.f;f.x=[-12,170,0];g.x=[12,170,0];if(a.s.aloft)for(const q of [f,g])q.x[1]=70;for(let i=0;i<300;i++){a.step([i<2?{move:[0,0,0],stroke:[[0,0,0],[1,0,.12]]}:null]);const e=a.s.events.find(e=>e.type==='hit');if(e)return [i,e.energy,...f.p,...g.p]}}
  const down=go(arena({seed:4,minds:[false,false],whole:true})),up=go(sky(4,[false,false]));assert.ok(up);assert.equal(up[0],down[0]);up.forEach((v,k)=>near(v,down[k],Math.abs(down[k])*1e-9+1e-6,'number '+k))
})

test('when to go: a throw faster than sound, a new round, or time',()=>{
  assert.equal(LEAST,15);assert.equal(LONG,45);assert.deepEqual([...ways],['stay','throw','round','time'])
  assert.equal(roam(14,1),0);assert.equal(roam(15,1),1);assert.equal(roam(15,2),2);assert.equal(roam(44,0),0);assert.equal(roam(45,0),3);assert.equal(roam(255,4),0,'told to stay')
  assert.equal(whole8(14.999),14);assert.equal(whole8(1e6),255);assert.equal(whole8(-1),0);assert.throws(()=>whole8(NaN),RangeError)
  const s={f:[{v:[0,0,0]},{v:[AIR+1,0,0]}]};assert.equal(cause([{type:'hit',by:0}],s),1);assert.equal(cause([{type:'hit',by:1}],s),0,'the one who struck was the fast one');assert.equal(cause([{type:'spring',by:1}],s),1,'a spring throws the striker')
  assert.equal(cause([{type:'soak',by:0}],s),0);assert.equal(cause([{type:'ready'}],s),2);assert.equal(cause([{type:'hit',by:0},{type:'ready'}],s),3);assert.equal(cause([],s),0)
})
test('a pair that leaves far apart is brought together gently, never yanked',()=>{
  // The ring starts out where the farther one is and closes at 30 m/s. A spring that is towed at 30 m/s from
  // rest swings between 0 and twice that: 60 m/s. They hover against it with 300 m/s2 and answer one step late,
  // 300/120 = 2.5 m/s more. A ring that was small at once would pull with sqrt(22)*76 = 356 m/s, faster than sound.
  const from=arena({seed:5,minds:[false,false],whole:true}),to=sky(77,[false,false]);from.s.f[0].x=[-90,200,0];from.s.f[1].x=[90,200,0]
  carry(from,to,{by:[0,-130,0]});near(to.s.aloft.reach,90,1e-9,'the ring begins where they are')
  let quick=0;run(to,2,s=>{quick=Math.max(quick,len(s.f[0].v))});near(to.s.aloft.reach,30,1e-6,'two seconds on, 60 m closer')
  assert.ok(quick>20&&quick<=62.5,'quick '+quick);run(to,3);assert.equal(to.s.aloft.reach,BOUND);assert.ok(len(sub(to.s.f[0].x,to.s.f[1].x))<BOUND*2+20)
  // The next pair, close together, gets the small ring at once.
  const next=arena({seed:5,minds:[false,false],whole:true}),again=sky(77,[false,false]);next.s.f[0].x=[-5,200,0];next.s.f[1].x=[5,200,0];carry(next,again,{by:[0,-130,0]});assert.equal(again.s.aloft.reach,BOUND)
  // The case that must fail: the same wide pair with the small ring at once.
  const yank=sky(77,[false,false]);yank.s.f[0].x=[-90,70,0];yank.s.f[1].x=[90,70,0];let worst=0;run(yank,2,s=>{worst=Math.max(worst,len(s.f[0].v))});assert.ok(worst>250,'worst '+worst)
})

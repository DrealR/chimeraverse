import test from 'node:test'
import assert from 'node:assert/strict'
import {C,laws as world} from './clash.mjs'
import {dice} from './build.mjs'
import {seam,beam,thrust,inside,steer,swing,widen,split,join,voice,mirror,meet,path,beats,seamLaws,seamSays,RATED,HARD,HANDS,CROWD} from './seam.mjs'
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(a),Math.abs(b)),`${a} and ${b}`)
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((x,k)=>x-b[k]),dot=(a,b)=>a.reduce((s,x,k)=>s+x*b[k],0)

// ---- players for the tests. Each one reads only what a person could see.
const steady=u=>()=>u,timed=l=>l.cue>.7?2:.15,off=l=>l.cue<.3?2:.15,none=()=>0
// Waits out the storm, then pours it in on the beat while the others cool their hands.
const patient=(l,s)=>{const foes=s.lean.filter(o=>o.side!==l.side),room=l.heat<.75*HANDS;return foes.every(o=>o.burnt)?(l.cue>.6&&room?2:.5):(l.cue>.75&&room?1.6:.1)}
const D4=146.83
function duel({teams,D=25,y=70,T=14,charge=4e7,notes=[],bond=.5,each,wells,seat}={}){
  const c=seam({at:[0,y,0],sides:teams.length}),at={},tank={},mind={},log=[]
  const spot=seat??((i,k,n)=>[i?D:-D,y,(k-(n-1)/2)*4])
  teams.forEach((team,i)=>team.forEach((m,k)=>{const id=i*10+k;at[id]=spot(i,k,team.length);tank[id]=charge;mind[id]=m;c.lean({id,side:i,from:at[id],hz:notes[i]?.[k]??D4,bond})}))
  let worst=0,n=0
  const api={c,at,tank,mind,log}
  while(!c.s.over&&c.s.time<T){
    each?.(api,n++);const hands={}
    for(const l of c.s.lean)if(mind[l.id]){const m=mind[l.id](l,c.s);hands[l.id]={from:at[l.id],charge:tank[l.id],...(typeof m==='object'?m:{push:m})}}
    c.step(hands,1/120,wells?.(api)??[]);for(const l of c.s.lean)tank[l.id]-=l.spent
    log.push(...c.s.events);const q=c.ledger();worst=Math.max(worst,q.part)
  }
  return {...api,s:c.s,over:c.s.over,worst,book:c.ledger()}
}
const sound=(d,what)=>{assert.ok(d.worst<1e-9,`${what}: energy off by ${d.worst} of what was drawn`);assert.ok(d.book.push<1e-6*Math.max(1,d.book.drawn/C),`${what}: push off by ${d.book.push}`)}

test('a beam has power, a push and light in flight, and refuses nonsense',()=>{
  const b=beam({power:12e6,aim:[3,0,4]});near(len(b.aim),1);near(len(thrust(b)),12e6/C);near(inside(b,60),12e6*60/C)
  for(const bad of [{power:NaN},{power:-1},{power:Infinity},{aim:[0,0,0]},{aim:[NaN,0,1]},{from:[1e9,0,0]},{from:'x'},{width:0},{width:99},{hz:0},{hz:NaN},{phase:Infinity}])assert.throws(()=>beam(bad),RangeError,JSON.stringify(bad))
  assert.equal(widen(b,3).width,3);assert.equal(widen(b,999).width,12);assert.equal(widen(b,NaN).width,1);assert.equal(widen(b,3).power,b.power)
})
test('a strong long beam is harder to swing, and it settles without overshooting',()=>{
  assert.ok(swing(1e8,100)<swing(1e7,100));assert.ok(swing(1e7,200)<swing(1e7,50))
  const turn=(power,far)=>{let b=beam({power,aim:[1,0,0]}),t=0,past=0;while(t<6&&dot(b.aim,[0,0,1])<.9999){b=steer(b,[0,0,1],1/120,far);t+=1/120;past=Math.max(past,-b.aim[0]);near(len(b.aim),1)};return {t,past}}
  const light=turn(1e7,20),heavy=turn(1e8,120);assert.ok(heavy.t>light.t*2,`${heavy.t} and ${light.t}`);assert.ok(light.past<.02&&heavy.past<.02);assert.ok(heavy.t<6)
  let back=beam({aim:[1,0,0]});for(let i=0;i<360;i++)back=steer(back,[-1,0,0],1/120);assert.ok(back.aim[0]<-.999,'it can turn right round')
})
test('a well bends a beam toward it, twice what Newton says, and never speeds it up',()=>{
  const b=beam({aim:[1,0,0]}),well={at:[100,-40,0],strength:1},p=path(b,[well],200,1);assert.ok(p.at(-1)[1]<-.5,'fell toward the well: '+p.at(-1)[1])
  let fall=0;for(let x=.5;x<200;x++){const g=[100-x,-40],l=Math.hypot(...g);fall+=world.pull(1,l)*g[1]/l/C/C}
  const end=sub(p.at(-1),p.at(-2));const bent=end[1]/end[0]/fall;assert.ok(Math.abs(bent-2)<.1,'twice the fall, not '+bent);for(let i=1;i<p.length;i++)near(len(sub(p[i],p[i-1])),1)
  assert.deepEqual(path(b,[],100,10).at(-1),[100,0,0]);assert.ok(path(b,[{...well,strength:-1}],200,1).at(-1)[1]>.5,'a push bends it away')
})
test('splitting and joining keep every joule and every push',()=>{
  const b=beam({power:9e6,aim:[0,0,1]}),{beams,push}=split(b,[{share:.5,aim:[1,0,1]},{share:.3},{share:.2,aim:[-1,0,1]}])
  near(beams.reduce((s,x)=>s+x.power,0),9e6);const sum=beams.reduce((s,x)=>s.map((v,k)=>v+thrust(x)[k]),[0,0,0]);sum.forEach((v,k)=>near(v+push[k],thrust(b)[k]))
  const j=join(beams);near(j.beam.power+j.lost,9e6);assert.ok(j.lost>0);thrust(j.beam).forEach((v,k)=>near(v,sum[k]))
  const flat=join([beam({power:5e6}),beam({power:4e6})]);near(flat.beam.power,9e6);near(flat.lost,0,1e-3);assert.ok(flat.beam.width<1,'in tune it comes out tighter')
  near(join([beam({power:5e6}),beam({power:5e6,phase:Math.PI})]).beam.width,1,1e-9)
  assert.throws(()=>split(b,[]));assert.throws(()=>split(b,[{share:NaN}]));assert.throws(()=>join([]))
})
test('a mirror sends it back, takes the push twice, and pays for giving way',()=>{
  const b=beam({power:6e6,aim:[1,0,0]}),m=mirror(b,[-1,0,0],{keep:1});near(m.beam.aim[0],-1);near(m.push[0],2*6e6/C);near(m.work,0)
  const lossy=mirror(b,[-1,0,0],{keep:.8,speed:120});near(lossy.beam.power+lossy.work+lossy.heat,6e6);assert.ok(lossy.work>0);assert.ok(mirror(b,[-1,0,0],{speed:-120}).work<0,'a mirror swung at the beam gives it energy')
  const side=mirror(b,[-1,1,0],{keep:1});near(side.beam.aim[1],1);near(m.push[0],seamLaws.press(6e6,1,C));near(thrust(b)[0],seamLaws.press(6e6,0,C));assert.throws(()=>mirror(b,[0,0,0]));assert.throws(()=>mirror(b,[1,0,0],{speed:C}))
})
test('two beams only meet head on, within their own width and their own reach',()=>{
  const a=beam({from:[-20,5,0],aim:[1,0,0]}),b=beam({from:[20,5,0],aim:[-1,0,0]});near(meet(a,b).at[0],0);near(meet(a,b,300,100).at[0],10);assert.equal(meet(a,b,15,15),null,'the fronts have not met yet')
  assert.ok(meet(a,beam({from:[20,5,1],aim:[-1,0,.01]})));assert.equal(meet(a,beam({from:[20,5,9],aim:[-1,0,0]})),null);assert.equal(meet(a,beam({from:[20,5,0],aim:[1,0,0]})),null)
  assert.equal(meet(a,beam({from:[-60,5,0],aim:[-1,0,0]})),null,'back to back');assert.equal(meet(a,beam({from:[600,5,8],aim:[-1,0,-.013]}),50,50),null,'out of reach')
})
test('simple ratios hold together and near misses beat',()=>{
  for(const k of [1,5/4,4/3,3/2,5/3,2,3,1/2])near(beats(200*k,200),0,1e-9)
  assert.ok(Math.abs(beats(200*2**(1/12),200))>8);assert.ok(Math.abs(beats(201,200)-1)<.02)
})
test('the joining law: the sum plus the cross terms times r, and harmony beats a bigger crowd',()=>{
  const choir=(n,spread)=>voice(Array.from({length:n},(_,i)=>({power:1,phase:i*spread}))),lands=v=>v.sum*seamLaws.caught(v.gain,.4)
  const two=choir(2,0),three=choir(3,2*Math.PI/3);near(two.sum+two.r*two.cross,4);near(two.gain,2);near(three.r,0);near(three.gain,1)
  assert.ok(lands(two)>lands(three),'two in tune land more than three who are not');assert.ok(lands(choir(3,0))>5*lands(choir(1,0)));assert.ok(lands(choir(40,0))<=40)
  for(let n=1;n<12;n++)for(let k=0;k<7;k++){const v=choir(n,k*.4);assert.ok(v.r>=0&&v.r<=1&&v.gain>=1&&v.gain<=n+1e-9);assert.ok(lands(v)<=v.sum)}
  for(const small of [.001,.1,.5])for(const ph of [0,1,3]){const v=voice([{power:1,phase:0},{power:small,phase:ph}]);assert.ok(lands(v)>lands(choir(1,0)),'a small helper never hurts')}
})
test('one against one: an equal push stands still, and nothing goes missing',()=>{
  const d=duel({teams:[[steady(1)],[steady(1)]],T:5,charge:1e9});assert.equal(d.over,null);assert.ok(Math.abs(d.s.at[0])<1e-6,'moved '+d.s.at[0]);assert.ok(d.s.energy>5e6);sound(d,'1v1')
  const [a,b]=d.s.lean;a.recoil.forEach((v,k)=>near(v,-b.recoil[k]))
})
test('the harder push drives it into the other side, and whoever it reaches takes the burst',()=>{
  const d=duel({teams:[[steady(1.5)],[steady(.7)]],charge:1e9});assert.equal(d.over.how,'reached');assert.equal(d.over.side,1);sound(d,'1v1 driven')
  const [win,lose]=[0,1].map(i=>d.over.shares.find(x=>x.side===i));assert.ok(lose.energy>=.5*d.over.energy-1);assert.ok(win.energy<.02*d.over.energy);assert.ok(lose.push[0]>0)
  near(d.over.shares.reduce((s,x)=>s+x.energy,0)+d.over.city+d.over.sky,d.over.energy)
})
test('two against one and three against three keep every joule and every push',()=>{
  const two=duel({teams:[[steady(1)],[steady(1),steady(1)]]});assert.equal(two.over.how,'reached');assert.equal(two.over.side,0);sound(two,'2v1')
  const three=duel({teams:[0,1].map(()=>[steady(1),timed,steady(1.4)]),notes:[[D4,D4*1.25,D4*1.5],[D4,D4*1.25,D4*1.5]]});assert.ok(three.over);sound(three,'3v3')
  const even=duel({teams:[0,1].map(()=>[steady(1),steady(1),steady(1)]),T:5,charge:1e9});assert.ok(len(sub(even.s.at,[0,70,0]))<1e-6);sound(even,'3v3 even')
})
test('the same difference in push moves a full seam less than a young one',()=>{
  const moved=wait=>{const d=duel({teams:[[steady(1)],[steady(1)]],T:wait+.4,charge:1e9,each:(q,n)=>{if(n===Math.round(wait*120))q.mind[0]=steady(1.4)}});return d.s.at[0]}
  near(seamLaws.heavy(40,5*C*C,C),45);const kg=wait=>duel({teams:[[steady(1)],[steady(1)]],T:wait,charge:1e9}).c.look().weight;assert.ok(kg(5)>4*kg(.2),'it gains weight as it fills')
  const young=moved(.2),old=moved(5);assert.ok(old>0&&young>1.4*old,`${young} and ${old}`)
})
test('a late friend turns a losing clash, and one who leaves lets it fall back',()=>{
  const alone=duel({teams:[[steady(1)],[steady(1.4)]],charge:1e9}),helped=duel({teams:[[steady(1)],[steady(1.4)]],charge:1e9,each:(q,n)=>{if(n===150){q.at[1]=[-25,70,5];q.tank[1]=1e9;q.mind[1]=steady(1);q.c.lean({id:1,side:0,from:q.at[1],hz:D4*1.5})}}})
  assert.equal(alone.over.side,0);assert.equal(helped.over.side,1);sound(helped,'late join');assert.deepEqual(helped.log.filter(e=>e.type==='join').map(e=>e.by),[0,10,1])
  const left=duel({teams:[[steady(1),steady(1)],[steady(1),steady(1)]],charge:1e9,each:(q,n)=>{if(n===240)q.c.leave(1);if(n>240)assert.equal(q.c.s.lean.find(l=>l.id===1).push,0,'a hand that left does not push')}});assert.equal(left.over.side,0);sound(left,'leave');assert.ok(left.log.some(e=>e.type==='leave'))
})
test('a new voice needs a moment to settle, and a stronger bond settles faster',()=>{
  const settle=(bond,hz)=>{let at=null;duel({teams:[[steady(1)],[steady(1)]],T:4,charge:1e9,bond,each:(q,n)=>{if(n===60){q.at[1]=[-25,70,5];q.tank[1]=1e9;q.mind[1]=steady(1);q.c.lean({id:1,side:0,from:q.at[1],hz,bond})}if(n>70&&at===null&&q.c.s.side[0].r>.9)at=(n-60)/120}});return at}
  const weak=settle(.2,D4),strong=settle(1,D4);assert.ok(strong!==null&&weak>strong&&strong>.1,`${strong} and ${weak}`);assert.ok(settle(.6,D4*1.5)<1.5,'a fifth fits');assert.equal(settle(1,D4*1.06),null,'a half step never settles')
})
test('switching sides only counts once you stand on the other side',()=>{
  const d=duel({teams:[[steady(1),steady(1)],[steady(1)]],charge:1e9,each:(q,n)=>{if(n===60)q.c.turn(1,1);if(n===61)assert.equal(q.c.s.lean.find(l=>l.id===1).push,0,'no push from the wrong end');if(n===90)q.at[1]=[25,70,6];if(n===93)assert.ok(q.c.s.lean.find(l=>l.id===1).push>0)}})
  sound(d,'switch');assert.equal(d.over.side,0,'the side that was left behind');assert.throws(()=>seam().turn('nobody',1))
})
test('the same joules pushed on the beat beat the same joules pushed evenly, and off the beat they lose',()=>{
  const mean=d=>4e7-d.tank[0]
  const on=duel({teams:[[timed],[steady(1)]],T:3}),bad=duel({teams:[[off],[steady(1)]],T:3});assert.ok(on.s.at[0]>7,'on the beat: '+on.s.at[0]);assert.ok(bad.s.at[0]<-5,'off the beat: '+bad.s.at[0]);assert.ok(mean(on)<=1.1*(4e7-on.tank[10]),`${mean(on)}`)
  assert.ok(on.s.swell>.45,'pushing on the beat makes it breathe deeper');assert.ok(bad.s.swell<on.s.swell);sound(on,'timed')
})
test('pushing too hard burns the hands, and they come back',()=>{
  const d=duel({teams:[[steady(2)],[steady(2)]],T:5,charge:1e9}),hot=d.log.filter(e=>e.type==='overheat'&&e.by===0),cool=d.log.filter(e=>e.type==='cool'&&e.by===0);assert.ok(hot[0].time>.6&&hot[0].time<1.5);assert.ok(cool.length?cool[0].time-hot[0].time>1.5:d.over);sound(d,'overheat')
  assert.ok(!duel({teams:[[steady(1)],[steady(1)]],T:12,charge:1e9}).log.some(e=>e.type==='overheat'),'a steady lean never burns')
})
test('a small side on the beat can beat a careless crowd, but a careful crowd beats it every time',()=>{
  const semi=[[D4],[D4,D4*2**(1/12)]];let wins=0,all=0
  for(const D of [20,25,30,35]){
    const rash=duel({teams:[[patient],[steady(2),steady(2)]],notes:semi,D});sound(rash,'patient');assert.equal(rash.over.side,1,`at ${D} the crowd burns its hands and takes it`)
    for(const crowd of [[steady(1),steady(1)],[timed,timed],[steady(1.2),steady(1)],[steady(1.4),steady(1.4)]])for(const n of [[],semi])for(const solo of [patient,timed,steady(1)]){all++;const d=duel({teams:[[solo],crowd],notes:n,D});if(d.over.side===1)wins++}
  }
  assert.ok(wins/all<.1,`${wins} of ${all}`)
})
test('two in tune hold three who are not',()=>{
  const d=duel({teams:[[steady(1),steady(1)],[steady(1),steady(1),steady(1)]],notes:[[D4,D4*1.5],[D4,D4*1.06,D4*1.13]],T:5,charge:1e9});assert.ok(d.s.at[0]>0,'moved '+d.s.at[0]);assert.ok(d.s.side[0].r>.95&&d.s.side[1].r<.3)
})
test('a seam that holds too much tears, and everyone feels it first',()=>{
  for(const teams of [[[steady(1),steady(1),steady(1)],[steady(1),steady(1),steady(1)]],[[steady(1)],[steady(1)]],[[steady(1),steady(1)],[steady(2),steady(2)]]]){
    const trail=[],d=duel({teams,T:40,charge:1e9,each:q=>trail.push(q.c.look().warning)});assert.ok(d.over,'it ends');if(d.over.how!=='burst')continue
    const warned=d.log.findLast(e=>e.type==='warning');assert.ok(d.over.time-warned.time>.5,'warned '+(d.over.time-warned.time));for(let i=1;i<trail.length;i++)assert.ok(trail[i]-trail[i-1]<.02,'it never jumps')
  }
})
test('let go alone and it runs back to you',()=>{
  const d=duel({teams:[[steady(1)],[steady(1)]],charge:1e9,each:(q,n)=>{if(n===240)q.mind[0]=none}});assert.equal(d.over.side,0);assert.ok(d.over.shares.find(x=>x.side===0).energy>.4*d.over.energy);sound(d,'let go')
})
// Two sides that trust each other tip their light under it and send it up.
const lift=(high=60)=>(l,s)=>s.time<2?1:s.at[1]<35+high?{push:1.5,tilt:[0,1,0]}:0
test('bending it away together is the best ending for the city, and doing it alone is the worst for you',()=>{
  const go=(a,b,n=1)=>duel({teams:[Array(n).fill(a),Array(n).fill(b)],y:35,charge:1e9,T:30,each:q=>{for(const i in q.at)q.at[i][1]=35}})
  const drop=(l,s)=>s.time<2?1:0
  for(const n of [1,3]){
    const high=n>1?150:60,away=go(lift(high),lift(high),n);assert.equal(away.over.how,'away');assert.equal(away.over.harm,0);assert.equal(away.over.side,null);sound(away,'away');assert.ok(away.log.some(e=>e.type==='together'))
    const cost=d=>d.over.city,others={drop:go(drop,drop,n),hold:go(steady(1),steady(1),n),driven:go(steady(1.4),steady(1),n),alone:go(steady(1),drop,n)}
    for(const [name,d] of Object.entries(others)){assert.ok(d.over,name);assert.ok(cost(d)>1.5*cost(away),`${n}v${n} ${name} ${cost(d)} and ${cost(away)}`);assert.ok(d.over.harm>=away.over.harm)}
    assert.ok(others.hold.over.harm>1000,'holding on to the end is the worst for the windows');if(n>1)assert.ok(others.drop.over.harm>1000)
    assert.ok(away.over.shares.reduce((s,x)=>s+x.energy,0)<.01*others.alone.over.energy,'and nobody is hurt')
  }
  // Even after a long clash that would have broken every window under it.
  const long=(l,s)=>s.time<8?1:{push:1.5,tilt:[0,1,0]},late=go(long,long,3),let8=go(...[0,1].map(()=>(l,s)=>s.time<8?1:0),3);assert.equal(late.over.how,'away');assert.ok(late.over.harm<.02*let8.over.harm,`${late.over.harm} and ${let8.over.harm}`);sound(late,'long away')
  let vent=0;const fooled=duel({teams:[[(l,s)=>s.time<2?1:{push:1,tilt:[0,1,0]}],[steady(1)]],y:35,charge:1e9,T:30,each:q=>vent=Math.max(vent,q.c.s.vent)});assert.equal(fooled.over.side,0,'the one who tips it alone gets it');assert.equal(vent,0);assert.equal(fooled.over.how,'reached')
  vent=0;duel({teams:[[(l,s)=>s.time<2?1:{push:1,tilt:[0,1,0]}],[drop]],y:35,charge:1e9,T:6,each:q=>vent=Math.max(vent,q.c.s.vent)});assert.equal(vent,0,'nobody left to agree with')
})
test('three sides can lean at once',()=>{
  const seat=i=>[25*Math.cos(i*2*Math.PI/3),70,25*Math.sin(i*2*Math.PI/3)],d=duel({teams:[[steady(1)],[steady(1)],[steady(1)]],seat,T:3,charge:1e9});assert.ok(len(sub(d.s.at,[0,70,0]))<.05);sound(d,'three sides')
  const weak=duel({teams:[[steady(1)],[steady(1)],[steady(.4)]],seat,charge:1e9});assert.equal(weak.over.side,2);sound(weak,'three sides, one weak')
})
test('a well throws the beams off, drags the seam, and still every joule is found',()=>{
  const pull=duel({teams:[[steady(1)],[steady(1)]],T:4,charge:1e9,wells:q=>q.c.s.time>2?[{at:[0,40,0],strength:1}]:[]});assert.ok(pull.s.at[1]<69.8,'fell '+pull.s.at[1]);assert.ok(pull.book.wells>0);sound(pull,'well')
  const aside=duel({teams:[[steady(1)],[steady(1)]],D:60,T:3,charge:1e9,wells:q=>q.c.s.time>1?[{at:[-30,62,0],strength:2}]:[]});assert.ok(aside.s.at[0]<-1,'the bent beam loses ground: '+aside.s.at[0]);sound(aside,'bent beam')
})
test('any mess of hands keeps the books, and the same mess gives the same clash',()=>{
  const mess=seed=>{
    const r=dice(seed),c=seam({at:[0,50,0],sides:2+Math.floor(r()*2)}),n=c.s.side.length;let worst=0,push=0
    for(let i=0;i<1500;i++){
      if(r()<.02&&c.s.lean.length<12){const k=c.s.lean.length,side=Math.floor(r()*n),a=side/n*2*Math.PI;c.lean({id:'p'+k,side,from:[30*Math.cos(a)+8*r(),50+8*r(),30*Math.sin(a)+8*r()],hz:100+300*r(),bond:r(),width:.4+2*r()})}
      const any=c.s.lean[Math.floor(r()*c.s.lean.length)];if(any&&r()<.01)c.leave(any.id);if(any&&r()<.01)c.turn(any.id,Math.floor(r()*n))
      const h={};for(const l of c.s.lean)if(r()<.97)h[l.id]={from:l.from.map(v=>v+(r()-.5)*.6),push:r()*3-.3,charge:r()<.05?0:r()*1e6,tilt:r()<.2?[r()-.5,r(),r()-.5]:null,aim:r()<.02?[r()-.5,r()-.5,r()-.5]:null,width:r()<.02?r()*20:undefined}
      c.step(h,r()<.1?.0004:1/120,r()<.3?[{at:[r()*60-30,50+r()*20,r()*60-30],strength:r()*4-2}]:[]);const q=c.ledger();worst=Math.max(worst,q.part);push=Math.max(push,q.push/Math.max(1,q.drawn/C))
      const o=c.look();for(const v of [...o.at,...o.speed,o.width,o.glow,o.heat,o.kelvin,o.warp,o.pitch,o.beat,o.vent,...o.way,o.warning,o.sparks,...o.share,...o.tune])assert.ok(Number.isFinite(v));for(const v of [o.glow,o.heat,o.warp,o.breath,o.warning])assert.ok(v>=0&&v<=1);assert.ok(c.s.energy>=0&&len(o.speed)<C)
      if(c.s.over)break
    }
    return {worst,push,print:c.print(),time:c.s.time}
  }
  for(let seed=1;seed<=40;seed++){const a=mess(seed);assert.ok(a.worst<1e-9,`seed ${seed}: ${a.worst}`);assert.ok(a.push<1e-6,`seed ${seed}: push ${a.push}`);if(seed<6)assert.deepEqual(mess(seed),a)}
})
test('bad hands do nothing, and the seam refuses what cannot be',()=>{
  const c=seam();c.lean({id:0,side:0,from:[-20,60,0]});c.lean({id:'a',side:1,from:[20,60,0]})
  for(const bad of [null,'x',7,[],{0:null},{0:{push:NaN,from:[NaN,0,0]}},{0:{push:Infinity,charge:NaN,tilt:'up',aim:[0,0,0],width:NaN,hz:-1}},JSON.parse('{"__proto__":{"push":2}}'),{0:{from:[1e99,0,0],push:1}}])c.step(bad)
  assert.ok(c.s.at.every(Number.isFinite)&&c.ledger().part<1e-9);assert.deepEqual(c.s.lean[0].from,[-20,60,0])
  for(const id of ['__proto__','',-1,1.5,NaN,{},'x'.repeat(41)])assert.throws(()=>c.lean({id,side:0,from:[0,0,0]}),RangeError)
  for(const bad of [{side:2},{side:-1},{from:[0,NaN,0]},{hz:1e9},{width:0},{bond:2}])assert.throws(()=>c.lean({id:5,side:0,from:[0,0,9],...bad}),RangeError)
  for(const dt of [0,-1,NaN,1])assert.throws(()=>c.step({},dt),RangeError);assert.throws(()=>seam({sides:9}));assert.throws(()=>seam({at:[Infinity,0,0]}))
  for(let i=1;i<CROWD-1;i++)c.lean({id:i,side:i%2,from:[i%2?20:-20,60,i]});assert.throws(()=>c.lean({id:99,side:0,from:[0,0,0]}),RangeError);assert.ok(HARD===2&&RATED>0)
})
test('slow motion and normal time tell the same story',()=>{
  const run=dt=>{const c=seam({at:[0,70,0]});c.lean({id:0,side:0,from:[-25,70,0]});c.lean({id:1,side:1,from:[25,70,0]});while(c.s.time<2)c.step({0:{push:1.2},1:{push:1}},dt);assert.ok(c.ledger().part<1e-9);return c.s}
  const a=run(1/120),b=run(1/1800);assert.ok(Math.abs(a.at[0]-b.at[0])<.12*Math.abs(b.at[0])+.1,`${a.at[0]} and ${b.at[0]}`);near(a.energy,b.energy,.03)
})
test('the picture gets a line from every hand to the seam, and the hum falls as it grows',()=>{
  const d=duel({teams:[[steady(1),steady(1)],[steady(1)]],T:.5,charge:1e9}),o=d.c.look();assert.equal(o.lines.length,3)
  for(const l of o.lines){assert.deepEqual(l.points[0],d.at[l.id]);assert.deepEqual(l.points.at(-1),o.at);assert.ok(l.points.length<=33&&l.cue>=0&&l.cue<=1)}
  const small=duel({teams:[[steady(1)],[steady(1)]],T:.2,charge:1e9}).c.look(),big=duel({teams:[[steady(1)],[steady(1)]],T:5,charge:1e9}).c.look();assert.ok(big.pitch<small.pitch&&big.width>small.width&&big.warp>small.warp&&big.weight>small.weight)
})
test('every law of the seam has a plain sentence and gives a finite number',()=>{
  const tries={spread:[1,40],chorus:[3,6,.5],caught:[2,.4],press:[1e6,.5,C],heavy:[40,1e7,C],size:[1e7],hum:[3,1e7],beat:[30],waste:[1.5],hot:[147,.5],holds:[1e6],strain:[1e7,2e7],facing:[5,1],back:[.5],breaks:[1e7],bends:[1e3,C],vents:[.8]}
  assert.deepEqual(Object.keys(tries).sort(),Object.keys(seamLaws).sort());assert.deepEqual(Object.keys(seamSays).sort(),Object.keys(seamLaws).sort())
  for(const k in tries){assert.ok(Number.isFinite(seamLaws[k](...tries[k])),k);assert.ok(seamSays[k].length>10);const again=new Function(`return (${seamLaws[k].toString()})(...${JSON.stringify(tries[k])})`)();assert.equal(again,seamLaws[k](...tries[k]))}
})
test('forty hands on one seam stay cheap',()=>{
  const c=seam({at:[0,70,0]});for(let i=0;i<40;i++)c.lean({id:i,side:i%2,from:[i%2?60:-60,60+i/2,i-20],hz:D4});const h={};for(let i=0;i<40;i++)h[i]={push:1}
  const t=process.cpuUsage();let n=0;while(n<240&&!c.s.over){c.step(h);n++}const ms=(process.cpuUsage(t).user/1e3)/n;assert.ok(!process.env.SPEED||ms<2,`${ms} ms a step`)
})

// ---- found by trying to break it
test('a charge that is not a number buys no push at all',()=>{
  for(const charge of [NaN,Infinity,-Infinity,'9',null,{},-5]){const c=seam({at:[0,60,0]});c.lean({id:0,side:0,from:[-20,60,0]});c.lean({id:1,side:1,from:[20,60,0]});for(let i=0;i<30;i++)c.step({0:{push:1,charge}});assert.equal(c.ledger().drawn,0,String(charge));assert.equal(c.s.lean[0].spent,0)}
  const c=seam();c.lean({id:0,side:0,from:[-20,60,0]});c.step({0:{push:1}});assert.ok(c.s.lean[0].spent>0,'a hand with no purse named is paid for by the caller')
})
test('no name can pass for a fighter number and spend his charge twice',()=>{
  const c=seam({at:[0,60,0]});c.lean({id:0,side:0,from:[-20,60,0]});for(const id of ['0','7','0012'])assert.throws(()=>c.lean({id,side:0,from:[-20,60,2]}),undefined,id)
  c.lean({id:'0live',side:1,from:[20,60,0]});c.step({0:{push:1,charge:1e3}});assert.equal(c.s.lean.reduce((n,l)=>n+l.spent,0),1e3)
})
test('a crowd can come and go all night, and nothing is lost when a place is passed on',()=>{
  const c=seam({at:[0,60,0]}),stay={0:{push:.04},1:{push:.04}};c.lean({id:0,side:0,from:[-30,60,0]});c.lean({id:1,side:1,from:[30,60,0]})
  for(let n=0;n<130;n++){const id='v'+n,side=n%2;c.lean({id,side,from:[side?30:-30,60,3]});for(let i=0;i<4;i++)c.step({...stay,[id]:{push:.04,charge:1e5}});c.leave(id);for(let i=0;i<4;i++)c.step(stay);assert.equal(c.s.over,null);assert.ok(c.s.lean.length<=CROWD);const q=c.ledger();assert.ok(q.part<1e-9&&q.push<1e-6*Math.max(1,q.drawn/C),`${n} ${q.part} ${q.push}`)}
  assert.ok(c.s.lean.some(l=>l.id===0)&&c.s.lean.some(l=>l.id===1),'whoever is still leaning keeps their place')
  const full=seam();for(let i=0;i<CROWD;i++)full.lean({id:i,side:i%2,from:[i%2?20:-20,60,i/4]});assert.throws(()=>full.lean({id:99,side:0,from:[-20,60,0]}))
  full.leave(3);full.s.lean[3].heat=HANDS;full.s.lean[3].burnt=true;assert.throws(()=>full.lean({id:99,side:0,from:[-20,60,0]}),undefined,'hot hands cannot be dropped at the door')
})
test('what a mirror is given as work is its push times its speed, and the rest is heat',()=>{
  for(const keep of [0,.3,.8,1])for(const speed of [-600,-120,0,120,600])for(const n of [[-1,0,0],[-1,1,0],[-1,.2,.4]]){const b=beam({power:6e6,aim:[1,0,0]}),m=mirror(b,n,{keep,speed}),way=n.map(x=>-x/len(n));near(m.beam.power+m.work+m.heat,6e6);near(m.work,dot(m.push,way)*speed);assert.ok(m.heat>=0)}
})
test('once it is over nobody goes on paying',()=>{
  const c=seam({at:[0,60,0]});c.lean({id:0,side:0,from:[-20,60,0]});c.lean({id:1,side:1,from:[20,60,0]});let n=0;while(!c.s.over&&n++<4e3)c.step({0:{push:1.5},1:{push:.5}});assert.ok(c.s.over)
  c.step({0:{push:1.5},1:{push:.5}});for(const l of c.s.lean){assert.equal(l.spent,0);assert.equal(len(l.recoil),0)}
})
test('it never moves with more energy than it holds, however little it caught',()=>{
  // Both beams are aimed wide. Almost nothing is caught, and the light flying past still draws the seam to its line.
  for(const dt of [1/1000,1/120,.05])for(const up of [2,8,20]){const c=seam({at:[0,60,0]});c.lean({id:0,side:0,from:[-25,60+up,0]});c.lean({id:1,side:1,from:[25,60+up,0]});let most=0
    for(let k=0;k*dt<1.5&&!c.s.over;k++){const go={push:2,charge:1e9};c.step({0:{...go,aim:[1,.3,0]},1:{...go,aim:[-1,.3,0]}},dt);const s=c.s,moving=dot(s.p,s.p)/(2*c.look().weight);most=Math.max(most,moving);assert.ok(s.energy>=0&&moving<=s.energy*(1+1e-9)+1e-6,`${dt} ${up}: moves with ${moving} J and holds ${s.energy} J`)}
    assert.ok(most>10,'it was moved');assert.ok(c.ledger().part<1e-9)}
})
test('when it is over it is still, and it tells nothing more',()=>{
  const c=seam();c.lean({id:'a',side:0,from:[-30,60,0]});c.lean({id:'b',side:1,from:[30,60,0]});const hands={a:{push:2,from:[-30,60,0]},b:{push:.3,from:[30,60,0]}}
  for(let i=0;i<120*60&&!c.s.over;i++)c.step(hands,1/120)
  assert.ok(c.s.over);assert.ok(c.s.events.some(e=>e.type===c.s.over.how),'the end itself is told');assert.deepEqual(c.s.v,[0,0,0])
  const at=[...c.s.at];c.lean({id:'late',side:0,from:[-30,60,0]});c.leave('a');for(let i=0;i<3;i++){c.step(hands,1/120);assert.deepEqual(c.s.events,[])}assert.deepEqual(c.s.at,at)
})
test('a note needs another note to beat against',()=>{for(const [hz,root] of [[146,0],[0,146],[-1,146],[146,-1],[NaN,146],[146,Infinity]])assert.equal(beats(hz,root),0,hz+' on '+root)})

import test from 'node:test'
import assert from 'node:assert/strict'
import * as B from './beat.mjs'
const {min}=Math

// ---------------------------------------------------------------- how long a pose is held
test('a learner holds 15 steps, the middle 10, a master 5',()=>{
  for(const kind of ['fly','act','guard']){
    assert.equal(B.hold({mastery:0,speed:80,kind}),15,kind)
    assert.equal(B.hold({mastery:.5,speed:80,kind}),10,kind)
    assert.equal(B.hold({mastery:1,speed:80,kind}),5,kind)
  }
})
test('a slow, quiet body moves every step, and so does a thrown one',()=>{
  for(const mastery of [0,.5,1]){
    assert.equal(B.hold({mastery,speed:3,kind:'fly'}),0)
    assert.equal(B.hold({mastery,speed:300,kind:'thrown'}),0)
  }
})
test('a wind-up is held by skill even when the body stands still',()=>assert.equal(B.hold({mastery:0,speed:0,kind:'act'}),15))
test('the hold refuses what is not a bounded number or a known moment',()=>{
  const ok={mastery:.5,speed:80,kind:'fly'}
  for(const bad of [{mastery:NaN},{mastery:-.01},{mastery:1.01},{mastery:'1'},{speed:Infinity},{speed:-1},{speed:NaN},{kind:'__proto__'},{kind:'dance'},{kind:undefined}])
    assert.throws(()=>B.hold({...ok,...bad}),RangeError,JSON.stringify(bad))
})

// ---------------------------------------------------------------- when the clock restarts
const NOW={mastery:0,speed:80,kind:'fly'}
// Run a clock over some steps. `at` maps a step to what is different on it. Returns the steps that got a new pose.
function run(at={},steps=60,base=NOW,c=B.clock()){const out=[];for(let tick=c.tick<0?0:c.tick+1,end=tick+steps;tick<end;tick++)if(B.beat(c,{tick,...base,...at[tick]}))out.push(tick);out.clock=c;return out}
const span=(a,b)=>Array.from({length:b-a+1},(_,k)=>a+k)

test('left alone, a clock gives a new pose every 15, 10 or 5 steps',()=>{
  assert.deepEqual([...run()],[0,15,30,45])
  assert.deepEqual([...run({},30,{...NOW,mastery:.5})],[0,10,20])
  assert.deepEqual([...run({},20,{...NOW,mastery:1})],[0,5,10,15])
})
test('a body at rest gets a new pose every step, and picks up its count when it flies',()=>{
  const still={...NOW,speed:2},at=Object.fromEntries(span(10,59).map(t=>[t,{speed:80}]))
  assert.deepEqual([...run(at,41,still)],[...span(0,10),25,40])
})
test('a contact gives a new pose on its own step and the count starts there',()=>assert.deepEqual([...run({22:{contact:true}},60)],[0,15,22,37,52]))
test('an order gives a new pose on its own step, then every step for five, then the hold',()=>{
  assert.deepEqual([...run({22:{order:true}},60)],[0,15,...span(22,27),37,52])
})
test('a master answers an order the same way',()=>assert.deepEqual([...run({22:{order:true}},40,{...NOW,mastery:1})],[0,5,10,15,20,...span(22,27),32,37]))
test('a change of moment is an order: guard up, wind-up, let go',()=>{
  const at={};for(const t of span(20,39))at[t]={kind:'guard'}
  const got=run(at,60);assert(got.includes(20));assert(got.includes(40));assert.equal(got.clock.why,'count')
})
test('a contact that changes the moment is held as a contact, not opened as an order',()=>{
  const at={};for(const t of span(0,19))at[t]={kind:'act'};at[20]={contact:true}
  assert.deepEqual([...run(at,50)],[...span(0,0),15,20,35])
})
test('a contact just after an order does not hide the answer to it',()=>{
  assert.deepEqual([...run({22:{order:true},24:{contact:true}},60)],[0,15,...span(22,27),39,54])
  assert.deepEqual([...run({22:{order:true,contact:true}},60)],[0,15,...span(22,27),37,52])
})
test('thrown: every step is new until the body has itself back',()=>{
  const at={};for(const t of span(20,29))at[t]={kind:'thrown'};at[20].contact=true
  assert.deepEqual([...run(at,60)],[0,15,...span(20,29),...span(30,35),45])
})
test('the stick turning past half of itself is an order; a tremble is not',()=>{
  const ask=(x,y,z,boost=false)=>({ask:[x,y,z],boost}),held=(from,to,a)=>Object.fromEntries(span(from,to).map(t=>[t,a]))
  assert.deepEqual([...run({...held(0,21,ask(1,0,0)),...held(22,59,ask(0,0,1))},40)],[0,15,...span(22,27),37])
  assert.deepEqual([...run({...held(0,21,ask(1,0,0)),...held(22,59,ask(.95,.1,.2))},40)],[0,15,30])
  assert.deepEqual([...run({...held(0,21,ask(1,0,0)),...held(22,59,ask(1,0,0,true))},40)],[0,15,...span(22,27),37])
})
test('a slow turn of the stick is caught once it has added up',()=>{
  const at={};for(const t of span(0,59))at[t]={ask:[Math.cos(t*.02),0,Math.sin(t*.02)]}
  const c=B.clock();let known=null,worst=0
  for(const t of span(0,59)){if(B.beat(c,{tick:t,...NOW,...at[t]}))known=at[t].ask;worst=Math.max(worst,Math.hypot(...at[t].ask.map((v,k)=>v-known[k])))}
  assert(worst<=.5,`the drawn pose was ${worst.toFixed(2)} behind the stick`)
})
test('a body that whips round gets a new pose before it has turned a sixth of a circle',()=>{
  const turn=(a,n)=>[Math.sin(a/2)*n[0],Math.sin(a/2)*n[1],Math.sin(a/2)*n[2],Math.cos(a/2)],spin=(per,n)=>Object.fromEntries(span(0,59).map(t=>[t,{turn:turn(t*per,n)}]))
  for(const n of [[0,1,0],[1,0,0],[0,.6,.8]])for(const per of [.01,.1,.2,.4]){const at=spin(per,n),c=B.clock();let drawn=0;for(const t of span(0,59)){if(B.beat(c,{tick:t,...NOW,...at[t]}))drawn=t;assert((t-drawn)*per<=Math.PI/3+1e-9,`${per} a step: ${((t-drawn)*per).toFixed(2)} behind`)}}
  const up=[0,1,0];assert.deepEqual([...run(spin(.01,up),40)],[0,15,30],'a slow turn does not break the pose');assert.deepEqual([...run(spin(.1,up),40)],[0,11,22,33])
  assert.deepEqual([...run(Object.fromEntries(span(0,59).map(t=>[t,{turn:turn(.1,up).map(v=>t%2?v:-v)}])),40)],[0,15,30],'the same turn written with the other sign is the same turn')
})
test('asked twice about one step it changes nothing; a rewound fight starts it again',()=>{
  const c=run({},20).clock,before=JSON.stringify(c)
  assert.equal(B.beat(c,{tick:19,...NOW,order:true}),false);assert.equal(JSON.stringify(c),before)
  assert.equal(B.beat(c,{tick:3,...NOW}),true);assert.equal(c.next,18)
})
test('a clock is plain data and refuses a broken moment without changing',()=>{
  const c=run({},20).clock,before=JSON.stringify(c)
  assert.deepEqual(JSON.parse(before),c)
  for(const bad of [{tick:NaN},{tick:1.5},{tick:-1},{tick:Infinity},{mastery:2},{speed:NaN},{kind:'constructor'},{ask:[NaN,0,0]},{ask:[1,0]},{ask:Array(9).fill(0)},{ask:'abc'},{turn:[0,NaN,1,0]},{turn:[0,0,1]}])
    assert.throws(()=>B.beat(c,{tick:20,...NOW,...bad}),RangeError,JSON.stringify(bad))
  assert.equal(JSON.stringify(c),before)
})
test('a flying body that slows down finishes the pose it is in',()=>assert.deepEqual([...run(Object.fromEntries(span(22,59).map(t=>[t,{speed:2}])),34)],[0,15,30,31,32,33]))

// ---------------------------------------------------------------- what is drawn
const film=(at={},steps=60,base=NOW,calm=false)=>{const c=B.clock();return span(0,steps-1).map(tick=>{B.beat(c,{tick,...base,...at[tick]});return {tick,...B.look(c,calm)}})}
test('the pose drawn is the last new one, never one from the future',()=>{
  const f=film();assert.equal(f[14].pose,0);assert.equal(f[15].pose,15);assert.equal(f[29].pose,15);assert(f.every(x=>x.pose<=x.tick&&x.tick-x.pose<15))
})
test('for five steps after a new pose the smear covers the true steps in between, and fades',()=>{
  const f=film();assert.deepEqual(f[15].smear,{from:0,to:15,ink:1});assert.deepEqual([f[16].smear.from,f[16].smear.to],[0,15])
  const ink=span(15,20).map(t=>f[t].smear?.ink??0);assert(ink.every((v,k)=>!k||v<ink[k-1]),ink+'');assert.equal(f[20].smear,null);assert.equal(f[10].smear,null)
})
test('a pose that changes every step is blurred over that one step only',()=>{
  const f=film({},30,{...NOW,speed:1});for(const x of f.slice(1))assert.deepEqual(x.smear,{from:x.tick-1,to:x.tick,ink:1})
})
test('a smear never crosses a contact and never covers one',()=>{
  const f=film({22:{contact:true},24:{order:true}})
  assert.deepEqual(f[22].smear,{from:15,to:21,ink:1},'it stops one step short of the contact')
  assert.deepEqual(f[24].smear,{from:22,to:24,ink:1},'the next one starts at the contact')
  const g=film({22:{contact:true}},60,{...NOW,speed:1});assert.equal(g[22].smear,null)
})
test('every screen from 24 frames a second up shows every contact, wherever its frames fall',()=>{
  for(const fps of [24,25,30,50,60,120,144])for(let tenth=0;tenth<10;tenth++)for(const when of span(30,41)){
    const f=film({[when]:{contact:true},[when+1]:{order:true}});let seen=false
    for(let k=0;;k++){const tick=Math.floor((10*k+tenth)*12/fps);if(tick>=60)break;if(f[tick].contact===when)seen=true}
    assert(seen,`${fps} frames a second, phase .${tenth}, contact on ${when}`)
  }
})
test('calm drawing moves the pose every step, has no smear, still shows contacts and leaves the clock alone',()=>{
  const at={22:{contact:true}},calm=film(at,60,NOW,true);assert(calm.every(x=>x.pose===x.tick&&x.smear===null));assert.equal(calm[24].contact,22)
})

// ---------------------------------------------------------------- the smear runs along the true path
test('a ribbon remembers where a hand and a blade truly were, and says so for any stretch of steps',()=>{
  const r=B.ribbon();for(let t=0;t<100;t++)r.put(t,[t,0,0],[t,Math.sin(t/4),0])
  const got=r.along(84,99);assert.equal(got.length,16);assert.deepEqual(got[3],{tick:87,hand:[87,0,0],tip:[87,Math.sin(87/4),0]})
  assert.deepEqual(r.along(10,20),[],'too old to know')
  assert.deepEqual(r.along(95,130).map(p=>p.tick),span(95,99),'never past now')
})
test('the ribbon copies what it is given, starts again when a fight is rewound, and refuses a broken point',()=>{
  const r=B.ribbon(),hand=[1,2,3];r.put(0,hand,[0,0,0]);hand[0]=9;assert.equal(r.along(0,0)[0].hand[0],1)
  r.put(50,[0,0,0],[0,0,0]);r.put(4,[4,4,4],[0,0,0]);assert.deepEqual(r.along(0,60).map(p=>p.tick),[4])
  for(const bad of [[NaN,0,0],[1,2],null,[Infinity,0,0]])assert.throws(()=>r.put(5,bad,[0,0,0]),RangeError)
  for(const bad of [NaN,-1,1.5])assert.throws(()=>r.along(bad,5),RangeError)
})
const arc=(n,r=3.4,a=.35)=>span(0,n-1).map(k=>[r*Math.cos(k*a),r*Math.sin(k*a),k*.05]),off=(p,path)=>{let best=1e9;for(let k=1;k<path.length;k++){const a=path[k-1],d=path[k].map((v,j)=>v-a[j]),l=d.reduce((t,v)=>t+v*v,0),u=l?Math.max(0,min(1,p.reduce((t,v,j)=>t+(v-a[j])*d[j],0)/l)):0;best=min(best,Math.hypot(...p.map((v,j)=>v-a[j]-d[j]*u)))}return best}
const far=(a,b)=>Math.hypot(...a.map((v,j)=>v-b[j]))
test('pieces of a smear stop short of each other, so no joint shines twice',()=>{
  const path=arc(12),wide=.24
  for(const short of [.3,.8]){const out=B.stitch(path,wide,short);assert.equal(out.length,11)
    assert.deepEqual(out[0].a,path[0]);assert.deepEqual(out.at(-1).b,path.at(-1))
    for(let k=1;k<out.length;k++){const d=far(out[k-1].b,out[k].a);assert(d>1.8*short*wide&&d<=2*short*wide+1e-9,`joint ${k}: ${d}`)}}
  const out=B.stitch(path,wide,.8);assert.equal(out.at(-1).k,1);for(let k=1;k<out.length;k++)assert(out[k].k>out[k-1].k&&out[k-1].k>0,'it brightens towards the blade')
})
test('a stitched smear stays on the true path, and a slow blade costs few pieces',()=>{
  for(const [n,r,a] of [[21,3.4,.35],[21,3.4,.02],[16,.5,.4],[21,2,1.5]]){const path=arc(n,r,a),wide=.24,out=B.stitch(path,wide,.8);assert(out.length&&out.length<n)
    for(const {a:p,b:q} of out)for(const e of [p,q])assert(off(e,path)<wide,`${n} ${r} ${a}: ${off(e,path)}`)}
  const round=arc(20,1.9,.2),bend=B.stitch(round,.6,.3);for(const p of round.slice(0,-1))assert(Math.min(...bend.map(({a,b})=>off(p,[a,b])))<.2,'a soft band is as round as the way the hand went')
  assert(B.stitch(arc(21,3.4,.02),.24,.8).length<=2);assert.equal(B.stitch(arc(21,3.4,0).map(()=>[1,2,3]),.24,.8).length,0)
})
test('stitching takes any path the ribbon gives, changes none of it, and refuses a broken one',()=>{
  assert.deepEqual(B.stitch([],.24,.8),[]);assert.deepEqual(B.stitch([[0,0,0]],.24,.8),[]);const short=B.stitch([[0,0,0],[.1,0,0]],.24,.8);assert.deepEqual([short.length,short[0].a,short[0].b],[1,[0,0,0],[.1,0,0]])
  const path=arc(9),was=JSON.stringify(path);B.stitch(path,.24,.8);assert.equal(JSON.stringify(path),was)
  for(const bad of [null,'x',{},[[0,0]],[[0,0,NaN],[1,1,1]],new Array(99).fill([0,0,0])])assert.throws(()=>B.stitch(bad,.24,.8),RangeError);for(const w of [0,-1,NaN,Infinity,'1'])assert.throws(()=>B.stitch(path,w,.8),RangeError);for(const c of [-1,2,NaN])assert.throws(()=>B.stitch(path,.24,c),RangeError)
})
test('no smear is ever longer than twenty steps, however fast the orders come',()=>{
  for(const every of [1,2,3,4,5,6,9])for(const mastery of [0,.5,1]){const f=film(Object.fromEntries(span(1,99).filter(t=>t%every===0).map(t=>[t,{order:true}])),100,{...NOW,mastery});for(const x of f)if(x.smear)assert(x.smear.to-x.smear.from<=20,`an order every ${every}: ${x.smear.to-x.smear.from}`)}
  for(const mastery of [0,.5,1])for(const x of film({7:{order:true},31:{contact:true}},90,{...NOW,mastery}))if(x.smear)assert(x.smear.to-x.smear.from<=20)
})

// ---------------------------------------------------------------- a bond is made of work, on both sides
test('a bond grows only as far as the smaller of the two gifts of work',()=>{
  const b=B.bond();assert.equal(B.we(b),0)
  B.work(b,0,4e7);assert.equal(B.we(b),0,'one side alone makes no bond')
  B.work(b,1,1e7);assert.equal(B.we(b),.5);B.work(b,1,3e7);assert.equal(B.we(b),.8)
  const c=B.bond();for(let k=0;k<40;k++){B.work(c,0,1e6);B.work(c,1,1e6)}assert.equal(B.we(c),.8,'many small gifts count the same as a few large ones')
})
test('energy that only changed hands is not work',()=>{
  const b=B.bond();for(let k=0;k<50;k++){B.work(b,0,4e7,4e7);B.work(b,1,4e7,4e7)}assert.equal(B.we(b),0)
  B.work(b,0,4e7,1e7);B.work(b,1,4e7,1e7);assert.equal(B.we(b),.75)
})
test('a blow between the two undoes the work, and practice does not',()=>{
  const b=B.bond();B.work(b,0,4e7);B.work(b,1,4e7);B.hurt(b,3e7);assert.equal(B.we(b),.5);B.hurt(b,9e9);assert.equal(B.we(b),0)
  B.work(b,0,1e7);assert.equal(B.we(b),0,'what was undone is not waiting to be claimed again')
})
test('a bond refuses what is not a bounded, honest number',()=>{
  const b=B.bond(),before=JSON.stringify(b)
  for(const bad of [[2,1],[-1,1],['0',1],[0,NaN],[0,-5],[0,Infinity],[0,5,6],[0,5,NaN]])assert.throws(()=>B.work(b,...bad),RangeError,JSON.stringify(bad))
  for(const bad of [NaN,-1,Infinity])assert.throws(()=>B.hurt(b,bad),RangeError);assert.equal(JSON.stringify(b),before)
})

// ---------------------------------------------------------------- two clocks pull each other into step
// Two bodies side by side. `on` maps a step to what is different for [a, b]. Returns the clocks and every new pose.
function pair({skill=[0,0],w=0,steps=1200,on={},from=[0,0],speed=80}={}){
  const c=[B.clock(),B.clock()],news=[[],[]],lengths=[[],[]];let last=[0,0]
  for(let tick=0;tick<steps;tick++){
    const we=typeof w==='function'?w(tick):w
    for(const i of [0,1])if(tick>=from[i]&&B.beat(c[i],{tick,mastery:skill[i],speed,kind:'fly',...on[tick]?.[i]})){news[i].push(tick);if(c[i].why==='count')lengths[i].push(tick-last[i]);last[i]=tick}
    B.pull(c[0],c[1],we)
  }
  return {c,news,lengths,together:B.together(c[0],c[1])}
}
const SKILLS=[0,.5,1],offsets=[0,1,2,3,4,5,6,7,8,9,11,13,14]
test('strangers never fall into step, whatever their skill and whenever they began',()=>{
  for(const a of SKILLS)for(const b of SKILLS)for(const late of offsets)assert.equal(pair({skill:[a,b],from:[0,late]}).together,0,`${a} ${b} ${late}`)
})
test('a whole bond brings any two clocks into step',()=>{
  for(const a of SKILLS)for(const b of SKILLS)for(const late of offsets)assert.equal(pair({skill:[a,b],w:1,from:[0,late]}).together,1,`${a} ${b} ${late}`)
})
test('step is read apart from rate',()=>{
  const learners=pair({skill:[0,0],w:1}),masters=pair({skill:[1,1],w:0}),both=pair({skill:[0,1],w:1}),rate=p=>p.c.map(B.rate)
  assert.deepEqual([rate(learners),learners.together],[[8,8],1],'two learners in step')
  assert.deepEqual([rate(masters),masters.together],[[24,24],0],'two masters out of step')
  assert.deepEqual([rate(both),both.together],[[8,24],1],'a learner in step with a master keeps the learner’s rate')
})
test('the gap closes evenly as the bond grows, and never opens',()=>{
  for(const skill of [[0,0],[.5,.5],[1,1],[0,1],[.5,1]]){
    const got=[0,.1,.2,.3,.4,.5,.6,.7,.8,.9,.95,1].map(w=>pair({skill,w,steps:2400}).together)
    assert(got.every((v,k)=>!k||v>=got[k-1]-1e-12),`${skill}: ${got}`);assert.equal(got[0],0);assert.equal(got.at(-1),1);assert(new Set(got).size>2,`${skill}: ${got}`)
  }
})
test('a pull only ever shortens a pose, and never below half of it',()=>{
  for(const a of SKILLS)for(const b of SKILLS)for(const w of [0,.3,.6,1])for(const late of offsets){
    const p=pair({skill:[a,b],w,from:[0,late],steps:300});[a,b].forEach((m,i)=>{const h=B.hold({mastery:m,speed:80,kind:'fly'});for(const n of p.lengths[i])assert(n<=h&&n>=Math.ceil(h/2),`${n} of ${h}`)})
  }
})

// ---------------------------------------------------------------- step rises only by working together
import {dice} from './build.mjs'
// A rough minute: blows, orders, throws and rests, at random. `same` gives both bodies the same ones on the same steps.
function rough(seed,{same=true,w=0,steps=3600,watch=()=>{}}={}){
  const r=dice(seed),c=[B.clock(),B.clock()],skill=[r(),r()],until=[0,0],what=[null,null]
  for(let tick=0;tick<steps;tick++){
    const shared=r()<.02,kinds=['fly','act','guard','thrown'];let twin=null
    for(const i of [0,1]){
      const roll=twin??{hit:r()<.012,order:r()<.02,turn:r()<.01?kinds[Math.floor(r()*4)]:null,long:Math.floor(r()*50)};if(same)twin=roll
      if(roll.turn){what[i]=roll.turn;until[i]=tick+roll.long}
      B.beat(c[i],{tick,mastery:skill[i],speed:60,kind:tick<until[i]?what[i]:'fly',contact:shared||roll.hit,order:roll.order})
    }
    B.pull(c[0],c[1],w);watch(tick,c)
  }
  return c
}
test('rivals who trade blows and press the same keys on the same steps never read as together',()=>{
  for(let seed=1;seed<=40;seed++)rough(seed,{same:seed%2===0,watch:(tick,c)=>{if(tick%40===0)assert.equal(B.together(...c),0,`seed ${seed}, step ${tick}`)}})
})
test('friends in the same rough minute do read as together',()=>{
  const got=span(1,40).map(seed=>{let sum=0,n=0;rough(seed,{same:seed%2===0,w:1,watch:(tick,c)=>{if(tick>600&&tick%40===0){sum+=B.together(...c);n++}}});return sum/n})
  assert(got.reduce((a,b)=>a+b)/40>.9,got.map(v=>v.toFixed(2))+'');assert(Math.min(...got)>.6,Math.min(...got)+'')
})
test('time, nearness, one-sided giving, swapping the same energy and blows do not bring two into step; shared work does',()=>{
  const story=act=>{const b=B.bond(),c=[B.clock(),B.clock()],seen=[];for(let tick=0;tick<120*60;tick++){act(tick,b);for(const i of [0,1])B.beat(c[i],{tick,mastery:0,speed:80,kind:'fly'});B.pull(c[0],c[1],B.we(b));if(tick%120===119)seen.push(B.together(...c))}return seen}
  const never={
    'only time':()=>{},
    'one side gives':(t,b)=>{if(t%60===0)B.work(b,0,4e6)},
    'the same energy goes back and forth':(t,b)=>{if(t%60===0){B.work(b,0,4e6,4e6);B.work(b,1,4e6,4e6)}},
    'they fight':(t,b)=>{if(t%60===0)B.hurt(b,4e6)},
    'every gift is answered with a bigger blow':(t,b)=>{if(t%60===0){B.work(b,0,4e6);B.work(b,1,4e6);B.hurt(b,8e6)}}
  }
  for(const [name,act] of Object.entries(never))assert.deepEqual(new Set(story(act)),new Set([0]),name)
  const both=story((t,b)=>{if(t%60===0)B.work(b,t/60%2,4e6)})
  assert(both.every((v,k)=>!k||v>=both[k-1]-1e-6),both+'');assert.equal(both.at(-1),1);assert.equal(both[0],0)
})
test('two or three beats together could be luck, so they say little',()=>{
  const got=[20,40,60,120].map(steps=>pair({w:1,steps}).together);assert(got[0]<.5&&got[1]<.8&&got[0]<got[1]&&got[3]===1,got+'')
})
test('while a body answers an order the smear keeps its whole way from the pose it was held in',()=>{
  for(const mastery of [0,.5,1])for(let at=6;at<40;at++){const c=B.clock();let was=0
    for(let tick=0;tick<at+B.OPEN+6;tick++){B.beat(c,{tick,mastery,speed:80,kind:'fly',order:tick===at});const l=B.look(c)
      if(tick<at){was=l.pose;continue}
      if(tick>at+B.OPEN&&l.pose!==at+B.OPEN)break
      if(tick<at+B.OPEN+5)assert.deepEqual([l.smear.from,l.smear.to],[was,min(tick,at+B.OPEN)],`order at ${at}, step ${tick}`)}}
  // A blow in the middle of the answer still cuts the smear, and what follows starts from the blow.
  const c=B.clock(),seen=[];for(let tick=0;tick<30;tick++){B.beat(c,{tick,mastery:0,speed:80,kind:'fly',order:tick===20,contact:tick===22});seen[tick]=B.look(c)}
  assert.deepEqual([seen[21].smear.from,seen[21].smear.to],[15,21]);assert.equal(seen[22].pose,22);assert(!seen[22].smear||seen[22].smear.to<22);for(const t of [23,24,25])assert.deepEqual([seen[t].smear.from,seen[t].smear.to],[22,t])
})
test('a beat from before a restart is never matched with one from after it',()=>{
  // Two learners. The second always beats two steps after the first, so nothing here is in step. Then one of
  // them is hit, and its last beat before the blow would sit on a whole beat of the other one's next.
  const play=hits=>{const c=[B.clock(),B.clock()];for(let tick=0;tick<60;tick++)for(const i of [0,1])if(tick>=2*i)B.beat(c[i],{tick,mastery:1,speed:80,kind:'fly',contact:hits[i]===tick});return c}
  assert.equal(B.together(...play([-1,-1])),0)
  for(const i of [0,1])for(let at=6;at<56;at++){const hits=[-1,-1];hits[i]=at;const c=play(hits),[A,Q]=c.map(q=>q.own.map(b=>b[0]));
    const gap=t=>((t%5)+5)%5,now=gap(c[1].own.at(-1)[0]-c[0].own.at(-1)[0]);if(now!==2&&now!==3)continue // the blow itself put them in step from here on
    assert.equal(B.together(...c),0,`hit ${i} at ${at}: ${A} and ${Q}`)}
  // And one alone: first beats at 15 and 30, second is hit at 32 and only ever beat at 25.
  const one=[{tick:40,own:[[15,15,0],[30,15,0]]},{tick:40,own:[[25,5,20,27]]}].map(c=>({...B.clock(),...c}));assert.equal(B.together(...one),0)
  // A master hit on the very step a learner beats, whose first beat after it falls five steps on.
  const hit=[{tick:22,own:[[15,15,0,0]]},{tick:22,own:[[20,5,15,0]]}].map(c=>({...B.clock(),...c}));assert.equal(B.together(...hit),0);hit[1].own[0][2]=10;assert(B.together(...hit)>0)
})
test('a beat too far away to be the nearest one says nothing',()=>{
  // The second went quiet after 20. The first one's beat at 25 falls ten steps after its last, and proves nothing.
  const c=[B.clock(),B.clock()];for(let tick=0;tick<41;tick++){B.beat(c[0],{tick,mastery:0,speed:80,kind:'fly',order:tick===10});if(tick<21)B.beat(c[1],{tick,mastery:.5,speed:80,kind:'fly',order:tick===5})}
  assert.deepEqual(c.map(q=>q.own.map(b=>b[0])),[[25,40],[15]]);assert.equal(B.together(...c),0)
})
test('blows undo the step two friends had found',()=>{
  const b=B.bond(),c=[B.clock(),B.clock()];B.work(b,0,4e8);B.work(b,1,4e8);const got=[]
  for(let tick=0;tick<4800;tick++){if(tick===1200)B.hurt(b,4e8);for(const i of [0,1])B.beat(c[i],{tick,mastery:0,speed:80,kind:'fly'});B.pull(c[0],c[1],B.we(b));if(tick===1199||tick===4799)got.push(B.together(...c))}
  assert.deepEqual(got,[1,0])
})
test('it reads the same whichever of the two is named first',()=>{for(let seed=1;seed<9;seed++){const c=rough(seed,{same:false,w:.8});assert.equal(B.together(c[0],c[1]),B.together(c[1],c[0]))}})
test('two clocks nobody holds apart read near nothing by chance, not half',()=>{
  const got=span(0,14).map(late=>{const c=[B.clock(),B.clock()];for(let tick=0;tick<600;tick++)for(const i of [0,1])if(tick>=i*late)B.beat(c[i],{tick,mastery:0,speed:80,kind:'fly'});return B.together(...c)})
  assert(got.reduce((a,b)=>a+b)/15<.34,got+'')
})
test('a whole company falls into one step when every two of them have worked together, and a chain of six does too',()=>{
  const company=(n,linked)=>{const c=span(1,n).map(()=>B.clock());for(let tick=0;tick<3600;tick++){c.forEach((k,i)=>{if(tick>=i*2)B.beat(k,{tick,mastery:0,speed:80,kind:'fly'})});for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(linked(i,j))B.pull(c[i],c[j],1)}
    let low=1;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)low=Math.min(low,B.together(c[i],c[j]));return low}
  for(const n of [3,5,8,40])assert(company(n,()=>true)>.99,`${n} friends`);assert(company(6,(i,j)=>j-i===1)>.99,'a chain of six')
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still,joint,toss,GRASP,ARM,GRIP,SNAP,FLING,TOSS,CROWD} from './arena.mjs'
import {C,body,velocity,energyOf} from './clash.mjs'
import {dice} from './build.mjs'
import {trace} from './arena.same.test.mjs'

const crew=(...n)=>n.flatMap((k,s)=>Array.from({length:k},(_,i)=>({name:`${'ABCDEFGHIJ'[s%10]}${s}-${i}`,side:'side '+s})))
const alone=n=>Array.from({length:n},(_,i)=>({name:'Lone '+i}))
const hands=list=>list.map(f=>({...f,mind:false}))
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((x,k)=>x-b[k]),apart=(a,b)=>len(sub(a.x,b.x))
const place=(a,i,x,v=[0,0,0])=>{const f=a.s.f[i];f.x=[...x];f.p=body({mass:f.mass,v}).p;f.v=[...v]}
const plates=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
const cut=[[0,0,0],[1,0,.12]]
// Run until an event of this type, or fail. Inputs are a function of the step.
const until=(a,type,inputs,max=600)=>{for(let i=0;i<max;i++){a.step(inputs(i));const e=a.s.events.find(e=>e.type===type);if(e)return {e,i}}return assert.fail(`no ${type} in ${max} steps`)}
const rest=n=>Array.from({length:n},()=>still)

test('two default fighters fight the same fight through either door, bit for bit',()=>{
  for(const seed of [5,9])assert.equal(trace(arena({seed,fighters:[{name:'One'},{name:'Two'}]}),2400),trace(arena({seed,minds:[true,true]}),2400))
})
test('a crowd is the same crowd every time, and another seed is another crowd',()=>{
  const run=seed=>trace(arena({seed,fighters:crew(7,5,3)}),900)
  assert.equal(run(3),run(3));assert.notEqual(run(3),run(4))
})
test('everyone starts in open air, apart from everyone else, facing the middle',()=>{
  for(const list of [crew(1,3),crew(2,2),crew(20,20),alone(40),crew(7,5,3),alone(3),crew(40)]){
    const a=arena({seed:1,fighters:hands(list)}),F=a.s.f
    for(const f of F){assert.equal(a.s.grid.get(Math.floor(f.x[0]/2+72),Math.floor(f.x[1]/2),Math.floor(f.x[2]/2+72)),0);assert.ok(Math.abs(len(f.face)-1)<1e-9)
      for(const o of F)if(o!==f)assert.ok(apart(f,o)>4,`${f.name} and ${o.name} start ${apart(f,o)} m apart`)}
  }
})
for(const [name,list,steps] of [['one against three',crew(1,3),4200],['two against two',crew(2,2),4800],['ten alone',alone(10),4200],['twenty against twenty',crew(20,20),3000],['forty alone',alone(40),2400]])
  test('nothing is lost and nobody leaves: '+name,()=>{
    const a=arena({seed:9,fighters:list}),n=a.blocks(),m=a.s.f.map(a.shell);let holds=0
    for(let i=0;i<steps;i++){a.step();holds=Math.max(holds,a.s.holds.length)
      for(const f of a.s.f){assert.ok(f.x.every(Number.isFinite)&&f.p.every(Number.isFinite)&&Number.isFinite(f.charge)&&f.charge>=0,'numbers');assert.ok(len(f.v)<C);assert.ok(f.x[1]>0&&Math.hypot(f.x[0],f.x[2])<320,'at '+f.x)
        if(f.hold)assert.ok(a.s.holds.includes(f.hold));for(const h of f.heldBy)assert.equal(a.s.f[h].hold?.to,f.i)}
      if(i%300===0){assert.equal(a.blocks(),n);assert.deepEqual(a.s.f.map(a.shell),m)}}
    assert.equal(a.blocks(),n);assert.deepEqual(a.s.f.map(a.shell),m);assert.ok(a.s.total.hit>5);assert.ok(holds>0,'somebody holds somebody')
  })
test('each one faces the nearest standing foe, never a friend, and does not flicker between two',()=>{
  const a=arena({seed:1,fighters:hands([{side:'x'},{side:'x'},{side:'y'},{side:'y'}])});place(a,0,[0,90,0]);place(a,1,[4,90,0]);place(a,2,[30,90,0]);place(a,3,[-60,90,0]);a.step(rest(4))
  assert.equal(a.s.f[0].target,2);place(a,3,[-28,90,0]);a.step(rest(4));assert.equal(a.s.f[0].target,2,'a little closer is not enough');place(a,3,[-15,90,0]);a.step(rest(4));assert.equal(a.s.f[0].target,3)
  a.s.f[3].out=true;a.step(rest(4));assert.equal(a.s.f[0].target,2,'one who is out is left in peace')
  a.step([{...still,target:1},still,still,still]);assert.equal(a.s.f[0].target,1,'a named target wins, friend or foe')
})
test('a blade lands on the one it was drawn for, and passes a friend by',()=>{
  const a=arena({seed:1,fighters:hands([{side:'x'},{side:'x'},{side:'y'},{side:'y'}])});place(a,0,[0,90,0]);place(a,1,[0,92.5,12]);place(a,2,[0,90,30]);place(a,3,[0,90,-90])
  const {e}=until(a,'hit',i=>[{...still,stroke:i?null:cut},still,still,still]);assert.equal(e.by,0);assert.equal(e.to,2);assert.ok(a.s.f[2].v[2]>90);assert.equal(plates(a.s.f[1]),plates(a.s.f[3]),'the friend is whole')
})
test('two on one: both blows land, and only the two who met feel the clock stop',()=>{
  const a=arena({seed:1,fighters:hands([{side:'x'},{side:'x'},{side:'y'}])});place(a,0,[-16,90,0]);place(a,1,[16,90,0]);place(a,2,[0,90,0]);const by=new Set();let paused=0
  for(let i=0;i<240;i++){a.step([{...still,stroke:i?null:cut},{...still,stroke:i===50?cut:null},still]);for(const e of a.s.events)if(e.type==='hit'){by.add(e.by);assert.ok(a.s.f[e.by].pause>0&&a.s.f[e.to].pause>0);paused=Math.max(paused,a.s.f.filter(f=>f.pause>0).length)}assert.equal(a.s.hold,0)}
  assert.deepEqual([...by].sort(),[0,1]);assert.equal(paused,2)
})
test('light has no side: the nearest body on the line takes the beam',()=>{
  const shot=friendInWay=>{const a=arena({seed:1,city:'wall',fighters:hands([{side:'x'},{side:'x'},{side:'y'}])});place(a,0,[0,120,-90]);place(a,1,friendInWay?[0,120,-70]:[30,120,-70]);place(a,2,[0,120,-40]);a.s.f[0].charge=4e7
    return until(a,'burn',i=>[{...still,power:i?null:'beam'},still,still],60).e}
  assert.equal(shot(false).to,2);assert.equal(shot(true).to,1)
})
test('a mirrored beam goes home to the one who fired it, not to the nearest',()=>{
  const a=arena({seed:1,city:'wall',fighters:hands([{side:'x'},{side:'x'},{side:'y'}])});place(a,0,[0,120,-90]);place(a,1,[25,120,-45]);place(a,2,[0,120,-40]);a.s.f[0].charge=4e7
  const say=[];for(let i=0;i<60;i++){a.step([{...still,power:i===3?'beam':null},still,{...still,guard:true}]);for(const e of a.s.events)if(['mirror','burn'].includes(e.type))say.push([e.type,e.by,e.to])}
  assert.deepEqual(say,[['mirror',2,0],['burn',2,0]])
})

test('the hold law: one push, both feel it, and a hand alone never makes energy',()=>{
  const r=dice(7),v=k=>[(r()-.5)*k,(r()-.5)*k,(r()-.5)*k];let torn=0,firm=0
  for(let n=0;n<4000;n++){
    const k=n%4?25:600,a=body({mass:40+r()*4000,v:v(k)}),b=body({mass:40+r()*(n%3?4000:4e5),v:v(k)}),gap=n%2?[0,0,0]:v(8),j=joint(a,b,gap,1/120,1+n%2)
    if(j.torn){torn++;assert.deepEqual([j.a,j.b],[a.p,b.p]);continue}firm++
    const all=len(a.p)+len(b.p)+1;for(let k=0;k<3;k++)assert.ok(Math.abs(a.p[k]+b.p[k]-j.a[k]-j.b[k])<all*1e-12,'momentum is kept')
    assert.ok(j.push<=GRIP*(1+n%2)/120*(1+1e-9));if(n%2)assert.ok(energyOf({...a,p:j.a})+energyOf({...b,p:j.b})<=(energyOf(a)+energyOf(b))*(1+1e-12)+1e-6)
  }
  assert.ok(torn>300&&firm>300,`${torn} torn, ${firm} firm`)
  const soft=joint(body({mass:400}),body({mass:400,v:[100,0,0]}),[0,0,0],1/120),hard=joint(body({mass:400}),body({mass:400,v:[SNAP/200+4,0,0]}),[0,0,0],1/120);assert.equal(soft.torn,false);assert.equal(hard.torn,true)
})
test('the throw law: the bill covers the arm and every joule the two real bodies gained, and never passes what was there to spend',()=>{
  const r=dice(11),lean=14
  for(let n=0;n<2000;n++){
    const a=body({mass:40+r()*4000,v:[r()*200-100,r()*100,0]}),b=body({mass:40+r()*(n%2?4000:6e4),v:[r()*200-100,r()*100,0]}),w=[r()-.5,r()-.5,r()-.5],l=len(w)||1,way=w.map(x=>x/l),spend=r()*FLING,t=toss(a,b,way,spend)
    assert.ok(t.paid<=spend*(1+1e-6)+1e-3,`${t.paid} of ${spend}`);assert.ok(t.push>=0)
    const air=p=>({mass:a.mass*lean,p:p.map(x=>x*lean)}),arm=energyOf(air(t.a))+energyOf({...b,p:t.b})-energyOf(air(a.p))-energyOf(b),gain=energyOf({...a,p:t.a})+energyOf({...b,p:t.b})-energyOf(a)-energyOf(b);assert.ok(Math.abs(Math.max(0,arm,gain)-t.paid)<1+spend*1e-6);assert.ok(gain<=t.paid+1,'free motion '+(gain-t.paid));assert.ok(Math.abs(t.paid-gain-t.heat)<1+spend*1e-6)
    const away=sub(velocity({...b,p:t.b}),velocity({...a,p:t.a})).reduce((s,x,k)=>s+x*way[k],0),before=sub(velocity(b),velocity(a)).reduce((s,x,k)=>s+x*way[k],0);assert.ok(away<=Math.max(before,TOSS)*1.02+1)
  }
  assert.equal(toss(body({mass:400}),body({mass:400}),[1,0,0],0).push,0,'nothing to spend, nothing thrown')
})
const pair=(more={},x1=[0,120,-75])=>{const a=arena({seed:2,city:'wall',fighters:hands([{side:'x',...more},{side:'y'}])});place(a,0,[0,120,-90]);place(a,1,x1);return a}
test('hands that reach for each other close, and never chase each other out of the city',()=>{
  for(const mass of [[400,400],[40,40],[100,40],[400,40]])for(const gap of [40,90,200])for(const v of [[0,0,0],[0,0,120],[0,200,0]]){
    const a=arena({seed:2,city:'wall',fighters:hands([{side:'x',mass:mass[0]},{side:'y',mass:mass[1]}])}),F=a.s.f;place(a,0,[-gap/2,120,-80]);place(a,1,[gap/2,120,-80],v);let met=false,top=0
    for(let i=0;i<200&&!met;i++){a.step([{...still,grab:true,target:1},{...still,grab:true,target:0}]);met=a.s.events.some(e=>e.type==='grab');top=Math.max(top,...F.map(f=>len(f.v)))}
    assert.ok(met,`${mass} from ${gap} never met`);assert.ok(top<460,`${mass} from ${gap} at ${v}: ${top}`)
  }
  const ring=arena({seed:9,city:'wall',fighters:hands([100,40,60].map((mass,i)=>({side:'s'+i,mass})))}),F=ring.s.f;[[-40,150,0],[40,150,0],[0,150,70]].forEach((x,i)=>place(ring,i,x,[[0,0,300],[0,300,0],[300,0,0]][i]))
  for(let i=0;i<360;i++){ring.step(F.map((_,k)=>({...still,grab:true,target:(k+1)%3})));for(const f of F)assert.ok(len(f.v)<700&&f.x[1]<330,`${f.i} at ${f.x} ${len(f.v)}`)}
})
test('a throw along the way you already fly is paid for in full',()=>{
  const v=300,a=body({mass:400,v:[v,0,0]}),b=body({mass:400,v:[v,0,0]});for(const spend of [0,1e6,6e6,FLING]){const t=toss(a,b,[1,0,0],spend),gain=energyOf({...a,p:t.a})+energyOf({...b,p:t.b})-energyOf(a)-energyOf(b);assert.ok(gain<=t.paid+1&&t.paid<=spend+1,`${spend}: ${gain} for ${t.paid}`)}
  const s=pair({},[4,120,-90]),[f,o]=s.s.f;caught(s);f.charge=4e7;for(let i=0;i<60;i++)s.step([{...still,move:[1,0,0],boost:true},still]);assert.equal(f.hold?.to,1);assert.ok(f.v[0]>100,'flying '+f.v[0])
  const motion=()=>energyOf(f)+energyOf(o),K=motion(),had=f.charge,heat=s.s.total.heat;s.step([{...still,throw:[1,0,0]},still]);const spent=had-f.charge;assert.ok(o.v[0]>f.v[0]+20);assert.ok(motion()-K<=spent+1e5,`motion ${motion()-K} for ${spent}`);assert.ok(s.s.total.heat>=heat)
})
const caught=(a,b=still)=>until(a,'grab',i=>[{...still,grab:true},b],120)
test('a hand reaches, closes and carries: two bodies, one motion',()=>{
  const a=pair();assert.equal(caught(a).e.to,1);assert.ok(apart(...a.s.f)<=GRASP);const [f,o]=a.s.f;assert.equal(f.hold.to,1);assert.deepEqual(o.heldBy,[0])
  for(let i=0;i<60;i++)a.step([{...still,move:[1,0,0],boost:true},still])
  assert.ok(f.hold,'still held');assert.ok(o.v[0]>60,'the held one is carried at '+o.v[0]);assert.ok(Math.abs(apart(f,o)-ARM)<1.2,'an arm apart: '+apart(f,o));assert.ok(f.hold.force>0)
  a.step([{...still,grab:false},still]);assert.equal(f.hold,null);assert.deepEqual(o.heldBy,[]);assert.ok(a.s.events.some(e=>e.type==='slip'&&e.why==='open'))
})
test('what is held weighs on the holder: a heavy body is slower to carry off',()=>{
  const run=mass=>{const a=arena({seed:2,city:'wall',fighters:hands([{side:'x'},{side:'y',mass}])});place(a,0,[0,120,-90]);place(a,1,[0,120,-80]);caught(a);for(let i=0;i<40;i++)a.step([{...still,move:[1,0,0],boost:true},still]);assert.ok(a.s.f[0].hold);return a.s.f[0].v[0]}
  const light=run(100),same=run(400),heavy=run(4000);assert.ok(light>same*1.2&&same>heavy*1.8,`${light} ${same} ${heavy}`)
})
test('struggling tires a grip sooner than hanging still',()=>{
  const run=u=>{const a=pair();caught(a);return until(a,'slip',()=>[still,u],1200)}
  const limp=run(still),fight=run({...still,move:[0,0,1],boost:true});assert.equal(limp.e.why,'tired');assert.ok(fight.i<limp.i*.6,`${fight.i} and ${limp.i} steps`)
})
test('a strong push breaks a hold: a friend cuts you loose, and so does your own light',()=>{
  const a=arena({seed:2,city:'wall',fighters:hands([{side:'x'},{side:'y'},{side:'y'}])});place(a,0,[0,120,-90]);place(a,1,[0,120,-80]);place(a,2,[40,120,-90]);until(a,'grab',()=>[{...still,grab:true},still,still],120)
  const {e}=until(a,'slip',i=>[still,still,{...still,stroke:i?null:cut,target:0}],240);assert.equal(e.why,'hurt');assert.deepEqual(a.s.f[1].heldBy,[])
  const b=pair();caught(b);b.s.f[1].charge=4e7;const free=until(b,'slip',i=>[still,{...still,power:i?null:'beam'}],30);assert.ok(['torn','hurt'].includes(free.e.why))
})
test('a guard stops a blow, not a hand; and a live blade is faster than a hand',()=>{
  const a=pair();caught(a,{...still,guard:true});assert.equal(a.s.f[1].guard,-1)
  const b=pair();let first=null;for(let i=0;i<200&&!first;i++){b.step([{...still,grab:i===22},{...still,stroke:i?null:cut}]);first=b.s.events.find(e=>['hit','grab'].includes(e.type))}
  assert.equal(first.type,'hit');assert.equal(first.by,1)
})
test('a throw sends the held one at the next foe, and the charge pays exactly what was given',()=>{
  const a=arena({seed:2,city:'wall',fighters:hands([{side:'x'},{side:'y'},{side:'y'}])});place(a,0,[0,120,-90]);place(a,1,[0,120,-80]);place(a,2,[70,120,-90]);until(a,'grab',()=>[{...still,grab:true},still,still],120)
  a.s.f[0].charge=3e7;for(let i=0;i<30;i++)a.step([{...still,move:[0,0,-.01]},still,still])
  const was=a.s.f[0].charge,{e}=until(a,'fling',()=>[{...still,throw:true},still,still],3);assert.equal(e.to,1);assert.ok(a.s.f[1].v[0]>120,'thrown at '+a.s.f[1].v);assert.ok(Math.abs(was-a.s.f[0].charge-e.energy)<1e-3*e.energy+a.s.total.paid*.02);assert.ok(e.energy>4e6&&e.energy<=FLING)
  let before=0,bumped=null;const both=()=>a.s.f[1].p[0]+a.s.f[2].p[0];for(let i=0;i<120&&!bumped;i++){before=both();a.step(rest(3));bumped=a.s.events.find(e=>e.type==='bump')}
  assert.deepEqual([bumped?.by,bumped?.a,bumped?.to],[0,1,2],'the thrower gets the credit');assert.ok(a.s.f[2].v[0]>20,'the one who was hit moves: '+a.s.f[2].v[0]);assert.ok(Math.abs(both()-before)<Math.abs(before)*.02,`one body's push is the other's: ${before} then ${both()}`);assert.ok(bumped.chips>0)
  const empty=u=>{const b=pair();caught(b);b.s.f[0].charge=0;b.step([{...still,...u},still]);return b},sent=empty({throw:[1,0,0]}),kept=empty({})
  assert.equal(sent.s.f[0].hold,null);assert.equal(sent.s.events.find(e=>e.type==='fling').energy,0);assert.ok(len(sub(sent.s.f[1].v,kept.s.f[1].v))<.2,'no charge, no push: the same as not throwing')
})
test('a body is driven through a wall, and its armour pays while the holder stays whole',()=>{
  const a=pair();place(a,0,[0,40,-60]);place(a,1,[0,40,-50]);caught(a);const n=a.blocks(),whole=a.s.f.map(plates),said=new Set()
  for(let i=0;i<150;i++){a.step([{...still,move:[0,0,1],boost:true},still]);for(const e of a.s.events)said.add(e.type)}
  assert.ok(a.s.f[0].x[2]>12&&a.s.f[1].x[2]>12,'both came out the far side: '+a.s.f.map(f=>f.x[2]));assert.ok(said.has('drive')&&said.has('break'));assert.ok(a.s.total.block>8);assert.ok(plates(a.s.f[1])<whole[1]);assert.equal(plates(a.s.f[0]),whole[0]);assert.equal(a.blocks(),n)
})
test('a lump torn out of a wall is a body: it has weight, it is thrown, it hits, and no block is lost',()=>{
  const a=pair(),n=a.blocks();place(a,0,[-8,60,-12]);place(a,1,[0,60,-62]);a.s.f[0].face=[0,0,1];a.s.f[0].charge=3e7
  a.step([{...still,grab:true},still]);const h=a.s.f[0].hold;assert.ok(h?.piece&&h.piece.blocks.length>=4);assert.ok(a.s.events.some(e=>e.type==='tear'&&e.energy>0));assert.equal(a.blocks(),n);assert.ok(h.piece.mass>1000)
  for(let i=0;i<60;i++)a.step([{...still,move:[0,.2,-1],boost:true},still]);assert.equal(a.s.f[0].hold,h);assert.ok(h.piece.v[2]<-15&&h.piece.v[2]>-60,'carried, slowly: '+h.piece.v[2]);assert.ok(h.force>h.piece.mass*9,'its weight is in the hand')
  const p=h.piece;a.step([{...still,throw:true},still]);assert.ok(p.v[2]<-50);const {e}=until(a,'slam',()=>rest(2),200);assert.deepEqual([e.by,e.to],[0,1]);assert.ok(a.s.f[1].v[2]<-10,'pushed along: '+a.s.f[1].v[2])
  for(let i=0;i<1300;i++)a.step(rest(2));assert.equal(a.blocks(),n);assert.equal(a.s.slabs.length,0)
})
test('steel costs more to tear than an empty fighter has',()=>{
  const a=arena({seed:9,fighters:hands(alone(3))});let spot=null;for(let x=80;x<130&&!spot;x++)for(let z=80;z<130&&!spot;z++)if((a.s.grid.get(x,20,z)&7)===5)spot=[x,20,z]
  assert.ok(spot);place(a,0,a.cell(...spot).map((v,k)=>v+[0,0,-4][k]));a.s.f[0].face=[0,0,1];place(a,1,[0,150,0]);place(a,2,[10,150,0]);a.s.f[0].charge=1e3;const b=a.blocks();a.step([{...still,grab:true},still,still]);assert.ok(a.s.events.some(e=>e.type==='strain'));assert.equal(a.s.f[0].hold,null);assert.equal(a.blocks(),b)
})
test('a friend can be carried and thrown, and is not hurt by it',()=>{
  const a=arena({seed:2,city:'wall',fighters:hands([{side:'x'},{side:'x'},{side:'y'}])});place(a,0,[0,120,-90]);place(a,1,[0,120,-60]);place(a,2,[0,120,60]);const n=plates(a.s.f[1])
  until(a,'grab',()=>[{...still,target:1,grab:true},still,still],200);for(let i=0;i<40;i++)a.step(rest(3));a.s.f[0].charge=2e7;a.step([{...still,throw:[0,0,1]},still,still]);assert.ok(a.s.f[1].v[2]>120);assert.equal(a.s.f[1].down,0);assert.equal(plates(a.s.f[1]),n)
})
test('a heavier body turns slower and is moved less by the same blow',()=>{
  const run=mass=>{const a=arena({seed:2,city:'wall',fighters:hands([{side:'x'},{side:'y',mass}])});place(a,0,[0,120,-90]);place(a,1,[0,120,-70]);for(let i=0;i<20;i++)a.step([still,{...still,move:[1,0,0]}]);const turn=a.s.f[1].v[0];place(a,1,[0,120,-70]);until(a,'hit',i=>[{...still,stroke:i?null:cut},still]);return {turn,thrown:a.s.f[1].v[2]}}
  const a=run(400),b=run(4000);assert.ok(a.turn>b.turn*3,`${a.turn} ${b.turn}`);assert.ok(a.thrown>b.thrown*2,`${a.thrown} ${b.thrown}`)
})
test('a round belongs to a side: it ends when one side is left standing, then everybody mends',()=>{
  const a=arena({seed:9,fighters:crew(3,2)}),n=a.blocks(),home=a.city(),whole=a.s.f.map(plates),out=[];let win=null,ready=false
  for(let i=0;i<20000&&!ready;i++){a.step();for(const e of a.s.events){if(e.type==='out'){out.push(e.to);assert.equal(e.side,a.s.f[e.to].side)}if(e.type==='win')win={...e,up:a.s.f.filter(f=>!f.out).map(f=>f.side)};if(e.type==='ready')ready=true}}
  assert.ok(ready);assert.equal(new Set(out).size,out.length,'nobody goes out twice');assert.ok(win.up.length>0&&win.up.every(s=>s===win.side));assert.equal(a.s.f[win.by].side,win.side);assert.equal(a.s.winner,win.side);assert.equal(a.s.wins[win.side],1);assert.equal(a.s.wins.reduce((x,y)=>x+y),1);assert.equal(a.s.wins.length,2)
  assert.ok(a.s.f.every(f=>!f.out));assert.deepEqual(a.s.f.map(plates),whole);assert.equal(a.blocks(),n);assert.equal(a.city(),home);assert.equal(a.s.holds.length,0)
})
test('one who is out stays down, is not chased, and the fight goes on around them',()=>{
  const a=arena({seed:9,fighters:hands(crew(2,2))});a.s.f[3].armour.cells.fill(0);let e=null;for(let i=0;i<20&&!e;i++){a.step(rest(4));e=a.s.events.find(e=>e.type==='out')}
  assert.equal(e.to,3);for(let i=0;i<600;i++)a.step(rest(4));assert.equal(a.s.phase,'fight');assert.ok(a.s.f[3].down>=1&&a.s.f[3].x[1]<100);assert.ok(a.s.f.slice(0,2).every(f=>f.target===2))
})
test('one side alone is a world at peace: nobody strikes and no round ends',()=>{
  const a=arena({seed:9,fighters:crew(6)});for(let i=0;i<1200;i++)a.step();assert.equal(a.s.phase,'fight');assert.equal(a.s.total.hit,0);assert.equal(a.s.total.block,0);assert.ok(a.s.f.every(f=>f.target===-1&&f.x.every(Number.isFinite)))
  a.step([{...still,stroke:cut},{...still,power:'step'},{...still,grab:true}]);for(let i=0;i<200;i++)a.step([still,still,still]);assert.ok(a.s.f.every(f=>f.x.every(Number.isFinite)))
})
test('any player may sit in any seat, and a mind may be a function of what it sees',()=>{
  const seen=[],a=arena({seed:4,fighters:[{side:'x',mind:false},{side:'y',mind:(s,i)=>{seen.push(i);return {move:[0,1,0]}}},{side:'y',mind:false}]});for(let i=0;i<30;i++)a.step({2:{move:[1,0,0]}}) // thirty steps: a wall stands further on
  assert.equal(seen.length,30);assert.ok(seen.every(i=>i===1));assert.ok(a.s.f[1].v[1]>20);assert.ok(a.s.f[2].v[0]>20)
})
test('hands work in a duel too when asked for, and the two-mind duel can be told to use them',()=>{
  const a=arena({seed:5,minds:[true,true],grabs:true}),n=a.blocks();for(let i=0;i<6000;i++)a.step();assert.ok(a.s.total.grab>0);assert.equal(a.blocks(),n)
  const b=arena({seed:2,minds:[false,false],city:'wall'});place(b,0,[0,120,-90]);place(b,1,[0,120,-80]);assert.equal(until(b,'grab',()=>[{...still,grab:true},still],120).e.to,1);b.drop();assert.equal(b.s.holds.length,0)
})
test('nonsense at the door is refused, and nonsense from a seat is ignored',()=>{
  for(const fighters of [[],[{}],Array.from({length:CROWD+1},()=>({})),'x',[{},null],[{},7],[{},{mass:NaN}],[{},{mass:Infinity}],[{},{mass:0}],[{},{mass:1e9}],[{},{x:[0,NaN,0]}],[{},{x:[1e9,70,0]}],[{},{x:[0,0,0]}],[{},{x:'up'}],[{},{name:''}],[{},{name:'x'.repeat(99)}],[{},{name:'<b>'}],[{},{side:'__proto__'}],[{},{side:{}}],[{},{name:'a\nb'}]])
    assert.throws(()=>arena({seed:1,fighters}),/fighter|arena|word|mass|place/,JSON.stringify(fighters)?.slice(0,60))
  const a=arena({seed:1,fighters:hands(crew(2,2))})
  for(const bad of [{target:0},{target:9},{target:-1},{target:1.5},{target:'__proto__'},{target:NaN},{grab:'yes'},{grab:1},{throw:[NaN,0,0]},{throw:[1e308,1e308,0]},{throw:'x'},{throw:[0,0,0]},{throw:{}}])a.step([bad,null,undefined,{throw:true}])
  assert.ok(a.s.f.every(f=>f.x.every(Number.isFinite)&&!f.hold));assert.equal(a.s.f[0].target>=2,true)
})
test('forty bodies fit inside the clock: 120 steps a second, with time to draw',{skip:!process.env.SPEED&&'it times this computer, so ask for it alone: SPEED=1 node --test fight/arena.many.test.mjs'},t=>{
  const time=list=>{const a=arena(list?{seed:9,fighters:list}:{seed:9,minds:[true,true]}),ms=[];for(let i=0;i<1500;i++){const t=performance.now();a.step();ms.push(performance.now()-t)}ms.sort((x,y)=>x-y);return {mean:ms.reduce((x,y)=>x+y)/ms.length,mid:ms[ms.length>>1],p95:ms[ms.length*.95|0]}}
  for(const [name,list] of [['2',null],['10',crew(5,5)],['40',crew(20,20)]]){const m=time(list);t.diagnostic(`${name} fighters: mean ${m.mean.toFixed(3)} ms, median ${m.mid.toFixed(3)}, p95 ${m.p95.toFixed(3)}`);assert.ok(m.mid<1000/120,`${name}: median ${m.mid} ms`)}
})
test('tearing stone and hauling weight are both paid from the charge of the one who does it',()=>{
  // Two runs from one start: one hand tears, one does nothing. The gap between their charges is the bill.
  const run=u=>{const a=pair();place(a,0,[-8,60,-12]);place(a,1,[0,60,-62]);a.s.f[0].face=[0,0,1];a.s.f[0].charge=3e7;a.step([{...still,...u},still]);return a}
  const tore=run({grab:true}),idle=run({}),bill=tore.s.events.find(e=>e.type==='tear').energy;assert.ok(bill>0)
  assert.ok(Math.abs(idle.s.f[0].charge-tore.s.f[0].charge-tore.s.total.paid)<1e-3,`${idle.s.f[0].charge-tore.s.f[0].charge} left the charge, ${tore.s.total.paid} was paid`);assert.ok(tore.s.total.paid>=bill)
  const a=pair();caught(a);a.s.f[0].charge=3e7;for(let i=0;i<40;i++)a.step(rest(2)) // settled and still, an arm apart
  const o=a.s.f[1];o.x=[o.x[0]+2,o.x[1],o.x[2]];const paid=a.s.total.paid,was=a.s.f[0].charge;a.step(rest(2)) // now stretched: the arm must pull
  const pull=a.s.total.paid-paid;assert.ok(pull>1e3,'a pull costs '+pull);assert.ok(Math.abs(was-a.s.f[0].charge-pull)<1e-3,`${was-a.s.f[0].charge} left, ${pull} paid`)
})
test('far out the wind is a wall: a body flung at the edge of a crowd is turned back',()=>{
  const a=arena({seed:9,fighters:hands(alone(3))});place(a,0,[270,120,0],[600,0,0]);let far=0;for(let i=0;i<360;i++){a.step(rest(3));far=Math.max(far,a.s.f[0].x[0])}
  assert.ok(far>271&&far<322,'reached '+far); // the older sea wind alone lets this one reach 338
  assert.ok(a.s.f[0].x[0]<far+1e-9&&Math.abs(a.s.f[0].v[0])<60)
})

// Sabers that fall, hands that come off, and the pull that brings both back. Nothing vanishes and every book balances.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,STEP,MASS} from './arena.mjs'
import {SAW,SLOWLY,drops,grip,knocked,strength,right,palm,HILT,FIST,FAR,LIE,JOIN,WELD} from './drops.mjs'
import {energyOf,body} from './clash.mjs'
import {carry} from './aloft.mjs'
import {CELL,X,Z} from './city.mjs'
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((x,i)=>x-b[i]),near=(a,b,e,why='')=>assert.ok(Math.abs(a-b)<=e,`${why} ${a} is not ${b}`)
const open=(o={})=>arena({seed:5,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,...o}),idle={move:[0,0,0]}
const put=(f,x,v=[0,0,0])=>{f.x=[...x];f.v=[...v];f.p=v.map(q=>q*f.mass)}
const run=(a,secs,hands=[idle,idle],each)=>{for(let i=0;i<secs*120;i++){a.step(typeof hands==='function'?hands(i):hands);each?.(a.s,i)}return a}
const mass=a=>a.s.f.reduce((n,f)=>n+f.mass,0)+a.arms().things.reduce((n,t)=>n+(t.by<0?t.mass:0),0)
const kinetic=a=>a.s.f.reduce((n,f)=>n+energyOf(f),0)+a.arms().things.reduce((n,t)=>n+(t.by<0?energyOf(body({mass:t.mass,v:t.v})):0),0)
const momentum=a=>[0,1,2].map(k=>a.s.f.reduce((n,f)=>n+f.p[k],0)+a.arms().things.reduce((n,t)=>n+(t.by<0?body({mass:t.mass,v:t.v}).p[k]:0),0))
const FULL=4e7,solidAt=(a,p)=>a.s.grid.get(Math.floor(p[0]/CELL+X/2),Math.floor(p[1]/CELL),Math.floor(p[2]/CELL+Z/2))&7
const BEFORE=[1455554132,2887305388,3040142697] // the prints of three fights of 2,400 steps, taken from the commit before this file was written

test('a tired hand, a hurt hand and a swinging hand hold less. A guard holds more',()=>{
  const g=o=>grip({charge:2e7,full:FULL,plates:1,...o}),plain=g({})
  assert(g({charge:0})<plain);assert(g({plates:.4})<plain);assert(g({swing:true})<plain);assert(g({down:true})<plain);assert(g({both:false})<plain);assert(g({guard:true})>plain*1.4)
  assert(grip({charge:0,full:FULL,plates:0,swing:true,down:true,both:false})>0,'the weakest hand still holds a little')
  assert.equal(knocked(100,200),0);assert(knocked(300,200)>0);assert(knocked(1e12,200)<60,'and nothing leaves a hand like a bullet')
})
test('a saber out of the hand falls, bounces, lies still, and is still there an hour later',()=>{
  for(const i of [0,1]){
    const a=open(),s=a.s,f=s.f[i],t=a.arms().things[i];put(s.f[0],[-20,60,0]);put(s.f[1],[20,60,0]);const M=mass(a);let lit=0,rest=0,landed=0,high=0
    a.step(i?[idle,{...idle,let:true}]:[{...idle,let:true},idle]);assert.equal(t.by,-1);assert.equal(f.arms.holds[0],-1);assert(t.lit)
    run(a,12,[idle,idle],q=>{for(const e of q.events){if(e.type==='saber-land'&&e.saber===i)landed++;if(e.type==='saber-rest')rest++}if(!t.rest){lit+=t.lit;if(landed)high=Math.max(high,t.v[1])}assert(t.x.every(Number.isFinite));assert(t.x[1]>=LIE-1e-9,'never under the ground')})
    assert(landed>=2,'it bounces '+landed);assert(high>1);assert(rest>=1&&t.rest);assert(!t.lit,'dark when it lies still');assert(lit>60,'lit while it falls')
    near(mass(a),M,1e-6,'mass');assert.equal(a.arms().things.filter(q=>q.kind==='saber').length,2)
  }
})
test('leaving the hand balances: mass, momentum, and every joule is written down',()=>{
  const a=open({city:'sky'}),s=a.s,D=a.arms();for(const f of s.f)put(f,f.x,[30,-12,8]);const P=momentum(a),E=kinetic(a),M=mass(a)
  D.part(D.things[0],[0,.6,.8],30,'hit',1);near(mass(a),M,1e-9);for(const k of [0,1,2])near(momentum(a)[k],P[k],1e-3,'momentum');near(kinetic(a)-E,s.arms.given,1,'energy')
  D.part(D.things[2],[1,0,0],12,'cut',1);near(mass(a),M,1e-9);for(const k of [0,1,2])near(momentum(a)[k],P[k],1e-3);near(kinetic(a)-E,s.arms.given,1);assert(s.f[0].arms.lost[0]);assert.equal(s.f[0].mass,MASS-HILT-FIST)
})
test('the pull is felt by both ends, it is paid from the light, and the saber comes along a real path',()=>{
  const a=open({city:'sky'}),s=a.s,f=s.f[0],t=a.arms().things[0];put(f,[-12,70,0]);put(s.f[1],[12,90,0]);a.arms().part(t,[0,0,1],0,'let',0);t.x=[-12,70,13];t.v=[0,0,0];put(f,[-12,70,0]);f.charge=2e7
  const p=[...f.p];a.step([{...idle,call:true},idle]);const push=sub(t.v,[0,0,0]).map(q=>q*t.mass);assert(push[2]<0,'towards the hand')
  let back=0,last=[...t.x],far=0,at=0;const had=f.charge;for(let i=0;i<240&&t.by<0;i++){a.step([{...idle,call:true},idle]);far=Math.max(far,len(sub(t.x,last)));last=[...t.x];at=i}
  assert.equal(t.by,0,'it is in the hand');assert(at>8,'not at once: '+at);assert(far<2.5,'no jump: '+far);assert(f.charge<had);assert(s.arms.paid>0);near(f.mass,MASS,1e-9)
})
test('the push on the one who calls is as large as the push on the saber',()=>{
  const f0={i:0,side:0,x:[0,50,0],p:[0,0,0],v:[0,0,0],mass:400-HILT,face:[0,0,1],charge:3e7,guard:-1,down:0,act:null},s={f:[f0,{...f0,i:1,side:1,x:[0,50,90],mass:400}],time:1,tick:1,phase:'fight',phaseAt:0,aloft:{at:[0,50,0],reach:1e9}}
  const D=drops({s,r:()=>.5});f0.mass=400;D.part(D.things[0],[0,0,1],0,'let');const t=D.things[0];t.x=[0,50,30];t.v=[0,0,0];f0.p=[0,0,0];f0.v=[0,0,0]
  D.hear(f0,true);D.step(STEP);assert(f0.p[2]>1,'pulled forward');near(f0.p[2],-t.v[2]*t.mass,f0.p[2]*.01,'equal');assert(f0.charge<3e7)
})
test('two who call the same one: the fresher or the nearer wins, and two equal ones hold it between them',()=>{
  const tug=(ca,cb,x=0)=>{const a=open({city:'sky'}),s=a.s,D=a.arms(),t=D.things[0];put(s.f[0],[-9,70,0]);put(s.f[1],[9,70,0]);D.part(t,[0,0,1],0,'let',0);D.part(D.things[1],[0,0,1],0,'let',1);D.things[1].x=[0,70,13];t.x=[x,71,0];t.v=[0,0,0];t.age=0;s.f[0].charge=ca;s.f[1].charge=cb
    let both=0;for(let i=0;i<360&&t.by<0;i++){for(const [k,q] of [[0,-9],[1,9]]){s.f[k].x=[q,70,0];s.f[k].v=[0,0,0];s.f[k].p=[0,0,0]}a.step([{...idle,call:0},{...idle,call:0}]);if(t.pulled.length===2)both++}return {by:t.by,both,x:t.x[0]}}
  const strong=tug(4e7,8e6),weak=tug(8e6,4e7);assert.equal(strong.by,0);assert.equal(weak.by,1);assert(strong.both>5,'both had hold of it for a while')
  const even=tug(3e7,3e7);assert(even.both>40,'a long pull: '+even.both)
})
test('somebody without light cannot call, but can still pick it up from the ground',()=>{
  const a=open(),s=a.s,f=s.f[0],D=a.arms(),t=D.things[0];put(f,[-60,20,90]);put(s.f[1],[60,120,-90]);D.part(t,[1,0,0],0,'let',0);t.x=[-50,20,90];t.v=[0,0,0];let paid=0
  for(let i=0;i<60;i++){f.charge=0;a.step([{...idle,call:true},idle]);paid=Math.max(paid,s.arms.paid)}assert.equal(paid,0);assert.equal(t.by,-1)
  t.x=[f.x[0]+.5,f.x[1],f.x[2]+.5];t.v=[0,0,0];t.age=1;for(let i=0;i<30&&t.by<0;i++){f.charge=0;t.v=[...f.v];a.step([idle,idle])}assert.equal(t.by,0)
})
test('a saber shut up inside a building lies there, and comes out when somebody calls it',()=>{
  const a=open(),s=a.s,D=a.arms(),t=D.things[0];let cell=null
  D.part(t,[1,0,0],0,'let',0)
  for(let x=-90;x<90&&!cell;x+=2)for(let z=-90;z<90&&!cell;z+=2)if([0,1,2,3].every(k=>solidAt(a,[x+k-1,12,z])&&solidAt(a,[x,12,z+k-1])))cell=[x,12,z]
  assert(cell,'there is a building');t.x=[...cell];t.v=[3,-20,4];t.age=1;for(let i=0;i<30;i++)a.step([idle,idle]);assert(t.rest);assert(len(sub(t.x,cell))<1)
  let got=false;for(let i=0;i<120*6&&!got;i++){put(s.f[0],[cell[0]+22,34,cell[2]]);s.f[0].charge=3e7;a.step([{...idle,call:0},idle]);got=t.by===0}assert(got,'it burned its way out')
})
test('a round that ends while it falls gives everybody back what is theirs before the next one starts',()=>{
  const a=open(),s=a.s,D=a.arms();D.part(D.things[1],[1,0,0],20,'hit',0);D.part(D.things[0],[0,1,0],30,'hit',1);D.part(D.things[2],[0,1,0],10,'cut',1);s.f[0].armour.cells.fill(0);let ready=0,won=0
  for(let i=0;i<120*30&&!ready;i++){a.step([idle,idle]);for(const e of s.events){if(e.type==='win')won++;if(e.type==='ready')ready++}}
  assert.equal(won,1);assert.equal(ready,1);assert(D.done());for(const f of s.f){near(f.mass,MASS,1e-6);assert.deepEqual(f.arms.holds,[f.i,-1]);assert.deepEqual(f.arms.lost,[false,false])}
})
test('nothing somebody sends can break it or reach what is not theirs',()=>{
  const bad=[NaN,-1,1e9,1.5,'0','__proto__',{},[],null,undefined,Infinity,5,()=>1],a=open(),s=a.s,D=a.arms();D.part(D.things[0],[1,0,0],9,'let',0);D.part(D.things[5],[1,0,0],9,'cut',0)
  for(const call of bad)for(const l of [true,1,'x',null]){a.step([{...idle,call,let:l},{...idle,call,grab:'yes',move:[NaN,0,0]}])}
  a.step(['x',null]);a.step([{call:1},{call:2}]);assert.notEqual(s.f[0].arms.calls,1,'nobody calls it out of a hand')
  run(a,1,[{...idle,call:5},{...idle}]);assert.equal(D.things[5].by,-1,'nobody calls another one’s hand');assert(s.f.every(f=>f.x.every(Number.isFinite)&&Number.isFinite(f.charge)&&f.charge>=0))
  assert(D.things.every(t=>t.x.every(Number.isFinite)&&t.v.every(Number.isFinite)))
})
test('a bare wrist and a fast blade: the hand goes, and what it held goes with it. A tough one holds',()=>{
  for(const [i,tip,off] of [[0,125,true],[1,125,false],[1,150,true]]){
    const a=open(),s=a.s,D=a.arms(),o=s.f[i],f=s.f[1-i];for(const b of D.lands(f,o,{kind:'strike'},[1,0,0],tip))o.armour.set(b.x,b.y,b.z,0);assert(!o.arms.lost[0],'plates first')
    for(let k=0;k<6;k++)for(const b of D.lands(f,o,{kind:'strike'},[1,0,0],40))o.armour.set(b.x,b.y,b.z,0)
    D.lands(f,o,{kind:'strike'},[1,0,0],tip);assert.equal(o.arms.lost[0],off,`${i} ${tip}`);assert.equal(D.things[i].by,off?-1:i);if(!off)continue
    assert(D.one(o));assert(D.blade(o)<1&&D.force(o)<1&&D.slow(o)>1);assert.equal(D.free(o),1,'the other hand can still take a saber')
  }
})
test('with one hand left you can hold a saber but not grab, and the hand can be called back for light and time',()=>{
  const a=open({city:'sky'}),s=a.s,D=a.arms(),f=s.f[0];put(f,[-10,70,0]);put(s.f[1],[13,80,0]);D.part(D.things[0],[0,0,1],4,'hand',1);D.part(D.things[2],[0,1,0],4,'cut',1);let steps=0
  for(let i=0;i<400&&D.things[0].by<0;i++){f.charge=3e7;a.step([{...idle,call:0},idle])}assert.deepEqual(f.arms.holds,[-1,0],'in the other hand');assert(!D.grabs(f));const weak=D.holds(f)
  a.step([{...idle,grab:true,target:1},idle]);assert.equal(f.act,null,'no grab with a full hand')
  f.charge=3.5e7;const paid=s.arms.paid;for(let i=0;i<900&&f.arms.lost[0];i++){a.step([{...idle,call:2},idle]);steps++}
  assert(!f.arms.lost[0]);assert(steps*STEP>WELD*.9,'it takes a moment');assert(s.arms.paid-paid>JOIN*.9,'and light');near(f.mass,MASS,1e-9);f.charge=3e7;assert(D.holds(f)>weak*.9)
})
test('without the saber you still fight, shorter and softer, and a fist never stops a blade',()=>{
  const a=open({city:'sky'}),D=a.arms(),[f,o]=a.s.f;D.part(D.things[0],[0,0,1],9,'let',0);assert(!D.armed(f));assert(D.blade(f)<.8&&D.force(f)<.7)
  put(f,[-2,70,0]);put(o,[2,70,0]);const st=[[0,0,0],[1,0,.1]];let clash=0,hit=[0,0];for(let i=0;i<240;i++){a.step([{...idle,stroke:i%60?null:st},{...idle,stroke:i%60?null:st}]);for(const e of a.s.events){if(e.type==='clash')clash++;if(e.type==='hit')hit[e.by]++}}
  assert.equal(clash,0);assert(hit[1]>=1,'the blade lands')
})
test('today everybody has the same right to every saber, and the dial scales the pull',()=>{
  const a=open(),D=a.arms();for(const f of a.s.f)for(const t of D.things)assert.equal(right(f,t,a.s),1)
  const p=k=>strength({charge:2e7,full:FULL,far:20,right:k});assert.equal(p(0),0);near(p(.5),p(1)/2,1e-9);assert(strength({charge:4e7,full:FULL,far:20})>strength({charge:1e6,full:FULL,far:20}));assert(strength({charge:4e7,full:FULL,far:120})<strength({charge:4e7,full:FULL,far:20}))
})
test('off, an old fight is the same fight, bit for bit',()=>{
  const go=o=>{const a=arena(o);for(let i=0;i<2400;i++)a.step();return a.print()},full={minds:[true,true],whole:true,might:true,grabs:true,dives:true}
  assert.deepEqual([go({seed:9,...full}),go({seed:4,minds:[true,true]}),go({seed:6,city:'sky',...full})],BEFORE);assert.equal(arena({seed:1}).arms(),null)
})
test('on, the same seed is the same fight, and it goes with them into the next world',()=>{
  const go=()=>{const a=open({seed:3,minds:[true,true]});for(let i=0;i<1500;i++)a.step();return a.print()};assert.equal(go(),go())
  const a=open({seed:3}),b=open({seed:4,city:'sky'}),A=a.arms(),B=b.arms();A.part(A.things[0],[0,0,1],9,'hit',1);A.part(A.things[4],[0,0,1],9,'cut',0);const at=[...A.things[0].x];carry(a,b,{by:[0,5,0]})
  assert.equal(B.things[0].by,-1);near(B.things[0].x[1],at[1]+5,1e-9);assert(b.s.f[1].arms.lost[0]);near(b.s.f[0].mass,MASS-HILT,1e-9);near(b.s.f[1].mass,MASS-FIST,1e-9);assert(A.done(),'nothing is left behind twice');near(a.s.f[0].mass,MASS,1e-9);run(b,2)
})
test('between worlds it floats, and never drifts away for good',()=>{
  const a=open({city:'sky'}),D=a.arms();D.part(D.things[0],[0,1,0],46,'hit',1);let far=0;run(a,20,undefined,s=>{far=Math.max(far,len(sub(D.things[0].x,s.aloft.at)))});assert(far<40,String(far));assert(D.things[0].x.every(Number.isFinite))
})
test('a crowd can do it too',()=>{
  const a=arena({seed:2,fighters:Array.from({length:4},(_,i)=>({name:'B'+i,side:i%2?'b':'a'})),whole:true,might:true,grabs:true,dives:true,gentle:true,drops:true}),D=a.arms(),M=mass(a);D.part(D.things[3],[0,1,0],20,'hit',0);run(a,6);near(mass(a),M,1e-6);assert.equal(D.things.filter(t=>t.kind==='saber').length,4)
})
test('when somebody loses what they hold, the world goes slower for both of them for a moment, and only then',()=>{
  const go=(way,o={})=>{const a=open({city:'sky',...o}),t=a.arms().things[0],still=a.s.f.map(()=>idle);run(a,.5,still);if(way)a.arms().part(t,[0,0,1],12,way,1);let slowest=1,back=0;run(a,3,still,(s,i)=>{slowest=Math.min(slowest,s.pace);if(s.pace<.9)back=i*STEP});return {slowest,back}}
  const hit=go('clash');assert(hit.slowest<SLOWLY+.1,'it goes slower: '+hit.slowest);assert(hit.back<SAW+.5,'and soon it is over: '+hit.back)
  assert(go('let').slowest>.95,'who lets go wants no such thing');assert(go('').slowest>.95);assert(go('clash',{fighters:[0,0,1,1].map(side=>({side})),minds:[false,false,false,false]}).slowest>.95,'in a crowd one saber stops nobody else')
})

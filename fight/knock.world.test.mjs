// The law of weight in a running fight: on an open floor, with a wall where one is needed. Two people, no machine.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still} from './arena.mjs'
import {makeGrid} from './law.mjs'
import {worlds} from './voyage.mjs'
import {KNOCK} from './knock.mjs'
const town=(wall,id)=>{const g=makeGrid(144,80,144,2);for(let x=0;x<144;x++)for(let z=0;z<144;z++)g.set(x,0,z,2);for(const w of wall)for(let y=1;y<14;y++)for(let z=60;z<84;z++)g.set(w,y,z,id);return g}
const say=(o={})=>({...still,jobs:[],on:[],...o})
function scene({wall=[],id=6,fly=false,gap=3,h=60,atoms=6,blade=false}={}){
  const a=arena({seed:5,tempo:true,minds:[false,false],pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,things:true,seas:true,wakes:true,city:town(wall,id),climb:{home:0,worlds}}),s=a.s,S=s.climb
  for(let k=0;k<2;k++){S.atoms[k]=atoms;S.wings[k]=true}
  s.f[0].x=[0,fly?h:4.2,0];s.f[1].x=[gap,fly?h:4.2,0]
  for(let i=0;i<120;i++)a.step([0,1].map(()=>say({on:fly&&i>10&&i<50?['rise']:[],jobs:fly&&(i===10||i===30)?['rise']:[]})))
  s.f.forEach((f,k)=>{f.x=[k?gap:0,fly?h:f.x[1],0];f.p=[0,0,0];f.v=[0,0,0];f.charge=4e7;if(!blade){S.blade[k]=false;f.arms.holds[0]=-1}});return {a,s}
}
const go=(c,secs,script)=>{const all=[];for(let i=0;i<secs*120;i++){c.a.step(script(i,c.s));all.push(...c.s.events)}return all}
const press=(o,n=0)=>i=>[i===n?say(o):say(),say()]
// Momentum of the two, read from outside: just before the push, and just after it. `total.hit` counts up between the two.
function counted(c,script,secs=1,what='hit',said='hit'){
  const {s}=c,sum=()=>[0,1,2].map(k=>s.f[0].p[k]+s.f[1].p[k]),t=s.total,out=[];let before=null,n=t[what]
  Object.defineProperty(t,what,{get:()=>n,set:v=>{n=v;before=sum()},configurable:true,enumerable:true})
  for(let i=0;i<secs*120;i++){const real=[];s.events=real;const step=script(i,s);const put=Array.prototype.push;let hook=null
    const desc=Object.getOwnPropertyDescriptor(s,'events');let list=[];const wrap=l=>{l.push=function(...e){for(const x of e)if(x.type===said&&before){out.push({before,after:sum(),e:x});before=null}return put.apply(this,e)};return l}
    Object.defineProperty(s,'events',{get:()=>list,set:v=>{list=wrap(v)},configurable:true,enumerable:true});c.a.step(step);Object.defineProperty(s,'events',{...desc,value:list,writable:true});void hook}
  return out
}
for(const [name,o,at] of [['away, in the air',{jobs:['heavy'],aim:'away'},{fly:true}],['away, on your feet',{jobs:['heavy'],aim:'away'},{}],['up, on your feet',{jobs:['heavy']},{}],['up, in the air',{jobs:['heavy'],aim:'up'},{fly:true}],['down, in the air',{jobs:['heavy'],aim:'down'},{fly:true}],['down, on your feet',{jobs:['heavy'],aim:'down'},{}]])test('counted from outside, a heavy blow '+name+': momentum before is momentum after',()=>{
  const l=counted(scene(at),press(o));assert.equal(l.length,1);const {before,after,e}=l[0];assert.ok(e.moved?.gives>1000,'it says what it gave')
  for(let k=0;k<3;k++)assert.ok(Math.abs(before[k]-after[k]-e.moved.held[k])<=1.5,`${k}: ${before} → ${after}, held ${e.moved.held}`)
  if(!(at.fly&&o.aim==='up'))assert.ok(Math.hypot(...e.moved.held)<e.moved.gives*1.01,'nobody holds more than was given') // up in the air your wings also carry you after them
})
const flight=(c,script,secs=5)=>{let from=null,t0=0,far=0,most=0,end=null,me=0;const ev=[];for(let i=0;i<secs*120;i++){c.a.step(script(i,c.s));ev.push(...c.s.events);const [f,o]=c.s.f;if(!from&&c.s.events.some(e=>e.type==='hit'||e.type==='fling')){from=[...o.x];t0=c.s.time;me=f.x[0]}if(from&&end===null){far=Math.hypot(...o.x.map((v,k)=>v-from[k]));most=Math.max(most,Math.hypot(...o.v));if(c.s.time-t0>.3&&Math.hypot(...o.v)<3)end=c.s.time-t0}}return {far,most,end,ev,me}}
test('a quick light blow only rocks them',()=>{const r=flight(scene(),press({jobs:['quick']}));assert.ok(r.far<3.5,String(r.far));assert.ok(!r.ev.some(e=>e.type==='crash'))})
test('a heavy blow away: they leave the ground, fly on with no hand to help them, and come to rest',()=>{for(const fly of [false,true]){const r=flight(scene({fly}),press({jobs:['heavy'],aim:'away'}));assert.ok(r.far>38&&r.far<110,'metres: '+r.far);assert.ok(r.end>1.2&&r.end<4.5,'seconds: '+r.end)}})
test('the one who is hit catches themselves by steering against it, in far less room',()=>{const free=flight(scene({fly:true}),press({jobs:['heavy'],aim:'away'})),held=flight(scene({fly:true}),(i)=>[i===0?say({jobs:['heavy'],aim:'away'}):say(),say({move:[-1,0,0],on:['boost']})],2);assert.ok(held.ev.length&&held.far<free.far,held.far+' '+free.far)})
test('they go through the wall behind them, slower on the other side, and a wall that is too strong gives them back',()=>{
  const x=w=>(w-72)*2;const soft=scene({fly:true,h:14,wall:[80],id:2}),r=flight(soft,press({jobs:['heavy'],aim:'away'}));assert.ok(soft.s.f[1].x[0]>x(81),'through cedar: '+soft.s.f[1].x[0]);assert.ok(r.ev.some(e=>e.type==='break'&&e.by===1))
  const open=flight(scene({fly:true,h:14}),press({jobs:['heavy'],aim:'away'}));assert.ok(r.far<open.far-4,'the wall took some of it')
  const hard=scene({fly:true,h:14,wall:[80,81],id:5}),b=flight(hard,press({jobs:['heavy'],aim:'away'}));assert.ok(hard.s.f[1].x[0]<x(80),'steel holds');const c=b.ev.find(e=>e.type==='crash'&&e.by===1);assert.ok(c&&c.speed>20,'and it says how hard they met it')
})
test('on the ground they slide, and the slide leaves marks; whoever only walks leaves none',()=>{const r=flight(scene(),press({jobs:['heavy'],aim:'away'}));const m=r.ev.filter(e=>e.type==='scrape'&&e.by===1);assert.ok(m.length>3,String(m.length));const w=go(scene({gap:40}),2,()=>[say({move:[1,0,0]}),say()]);assert.ok(!w.some(e=>e.type==='scrape'))})
test('what you give comes back: the one who hits is pushed the other way, and stands again soon',()=>{const c=scene({fly:true});let least=0;for(let i=0;i<120;i++){c.a.step(press({jobs:['heavy'],aim:'away'})(i));least=Math.min(least,c.s.f[0].v[0])}assert.ok(least<-8,String(least));assert.ok(Math.hypot(...c.s.f[0].v)<4)})
test('hit stop is short, on both, and a press inside it still counts',()=>{
  const c=scene();let held=0,longest=0;for(let i=0;i<90;i++){c.a.step([i===0?say({jobs:['heavy'],aim:'away'}):say(),say()]);if(c.s.pace<.5){held++;longest=Math.max(longest,held)}else held=0}assert.ok(longest>5&&longest<=.12*120+4,longest+' steps')
  const d=scene();let at=-1,seen=[];for(let i=0;i<120;i++){const hit=d.s.events.some(e=>e.type==='hit'&&e.fist==='jab');if(hit&&at<0)at=i;d.a.step([i===0||at===i?say({jobs:['quick']}):say(),say()]);seen.push(...d.s.events.filter(e=>e.type==='hit').map(e=>e.fist))}assert.deepEqual(seen.slice(0,2),['jab','cross'])
})
test('the third cut of a blade sends them off, and pushes you back by the same momentum',()=>{
  const c=scene({blade:true});let was=null,seen=null;for(let i=0;i<144&&!seen;i++){was=[...c.s.f[0].v];c.a.step([say({jobs:i%14===0&&i<58?['quick']:[]}),say()]);const e=c.s.events.find(e=>e.moved);if(e)seen=[e,was,[...c.s.f[0].v],[...c.s.f[1].v]]}
  assert.ok(seen,'one of them sends them off');const [e,before,after,they]=seen;assert.ok(e.moved.gives>400*30);assert.ok(they[0]>40);assert.ok(after[0]<before[0]-8,'you go back: '+before+' → '+after);assert.ok(Math.abs(Math.hypot(...e.moved.held)-e.moved.gives*.75)<3,'the feet held three quarters')
})
test('a throw goes where you look, with your own push back, and momentum is counted',()=>{
  const c=scene({fly:true,gap:3}),look=[0,.0,1];let n=0;for(let i=0;i<60&&!c.s.f[0].hold;i++,n++)c.a.step([say({grab:true,gaze:[1,0,0]}),say()]);assert.ok(n<=2,'in reach the hand has them at once: '+n+' steps')
  for(let i=0;i<30;i++)c.a.step([say({gaze:[1,0,0]}),say()]);c.a.step([say({throw:true,gaze:look}),say()]);const e=c.s.events.find(e=>e.type==='fling'),[f,o]=c.s.f;assert.ok(e?.moved);const v=o.v,l=Math.hypot(...v);assert.ok(v[2]/l>.99,'where you look: '+v);assert.ok(l>120,String(l));assert.ok(f.v[2]<-25&&f.v[2]>-45,'and you go back: '+f.v)
})
for(const fly of [true,false])test('counted from outside, a throw '+(fly?'in the air':'on your feet')+': momentum before is momentum after',()=>{
  const l=counted(scene({fly}),i=>[say({grab:i<4||null,throw:i===40?[0,.2,1]:null,gaze:[1,0,0]}),say()],1,'fling','fling');assert.equal(l.length,1);const {before,after,e}=l[0];assert.ok(e.moved?.gives>400*60,'it says what it gave: '+e.moved?.gives)
  for(let k=0;k<3;k++)assert.ok(Math.abs(before[k]-after[k]-e.moved.held[k])<=1.5,`${k}: ${before} → ${after}, held ${e.moved.held}`)
})
test('walking on while you throw does not bend it; a stick to the side still sends it to the side',()=>{
  const of=way=>{const c=scene({fly:true,gap:3}),look=[.8,.6,0];c.a.step([say({grab:true,gaze:[1,0,0]}),say()]);for(let i=0;i<30;i++)c.a.step([say({gaze:look}),say()]);c.a.step([say({throw:way,gaze:look}),say()]);const v=c.s.f[1].v,l=Math.hypot(...v);return v.map(x=>x/l)}
  const on=of([1,0,0]),side=of([0,0,1]);assert.ok(on[1]>.5&&on[0]>.7,'on: '+on);assert.ok(side[2]>.98,'side: '+side)
})
test('turning with somebody in your hands makes the throw faster',()=>{const of=turn=>{const c=scene({fly:true,gap:3});c.a.step([say({grab:true,gaze:[1,0,0]}),say()]);let g=[1,0,0];for(let i=0;i<110;i++){const a=turn*i/120*4.2;g=[Math.cos(a),0,Math.sin(a)];c.a.step([say({gaze:g}),say()])}assert.ok(c.s.f[0].hold,'the hand holds on to them');c.a.step([say({throw:true,gaze:g}),say()]);return c.s.events.find(e=>e.type==='fling').speed};const still_=of(0),swung=of(1);assert.ok(swung>still_+12,swung+' '+still_)})
test('a break out ends the flight at once, whenever it is asked for',()=>{for(const fly of [true,false])for(const wait of [2,16,40]){
  const c=scene({fly}),hits=[];let out=-1;for(let i=0;i<240&&out<0;i++){c.a.step([i===0?say({jobs:['quick']}):hits.length===1&&i===hits[0]+10?say({jobs:['heavy'],aim:'away'}):say(),hits.length>1&&i===hits[1]+wait?say({jobs:['dodge']}):say()]);if(c.s.events.some(e=>e.type==='hit'))hits.push(i);if(c.s.events.some(e=>e.type==='breakout'))out=i}
  assert.equal(out-hits[1],wait);const o=c.s.f[1];assert.equal(o.knock,null);assert.equal(o.down,0);assert.ok(Math.hypot(...o.v)<20,'and they stand in the air again: '+o.v)
}})
test('same seed, same fight, to the last number',()=>{const run=()=>{const c=scene({wall:[80,84],id:2,fly:true,h:14});go(c,3,i=>[say({jobs:i%40===0?['heavy']:[],aim:'away',move:[1,0,0]}),say()]);return c.a.print()};assert.equal(run(),run())})
test('a plain arena knows nothing of this',()=>{const a=arena({seed:3});for(let i=0;i<600;i++)a.step([null,null]);assert.ok(a.s.f.every(f=>f.knock===null&&f.arc===0))})
test('no knock lasts for ever',()=>{const c=scene({fly:true,h:90});c.s.f[1].p=[0,0,-400*900];c.s.f[1].v=[0,0,-900];c.s.f[1].down=.5;go(c,KNOCK.longest+1,()=>[say(),say()]);assert.equal(c.s.f[1].knock,null)})
test('racing at them, a heavy blow lands with all the speed you bring, and is counted',()=>{
  const speeds=[];for(const v of [100,180,400]){const c=scene({fly:true,gap:v*.3});c.s.f[0].p=[400*v/Math.sqrt(1-(v/1200)**2),0,0];c.s.f[0].v=[v,0,0]
    const l=counted(c,i=>[say({move:[1,0,0],on:['boost'],jobs:i===0?['heavy']:[]}),say()]);assert.equal(l.length,1,'it lands at '+v);const {before,after,e}=l[0];assert.equal(e.fist,'send');for(let k=0;k<3;k++)assert.ok(Math.abs(before[k]-after[k]-e.moved.held[k])<=1.5);speeds.push(after[0]);assert.ok(before[0]>400*v*.9,'nothing braked it');speeds[speeds.length-1]=e.moved.gives/400}
  assert.ok(speeds[0]>90&&speeds[1]>speeds[0]*1.4&&speeds[2]>speeds[1]*1.5,speeds.join())
})
test('what you hold slows you by its weight against yours, and letting go frees you at once',()=>{
  const speed=v=>Math.hypot(v[0],v[2]),of=holds=>{const c=scene({fly:true,h:14,wall:[88,89,90],id:6}),f=c.s.f[0];c.s.f[1].x=[-60,14,0];for(let i=0;i<90;i++)c.a.step([say({pull:holds,gaze:i<24?[1,0,0]:[Math.cos(.25),0,Math.sin(.25)]}),say()]);const mass=f.grip?.piece?.mass??0
    const run=(n,o)=>{for(let i=0;i<n;i++)c.a.step([say({gaze:[1,0,0],move:[-1,0,0],...o}),say()]);return speed(f.v)};const slow=run(40,{pull:holds}),kept=!!f.grip?.piece;const free=run(40,{});return {mass,slow,kept,free}}
  const heavy=of(true),none=of(false);assert.ok(heavy.mass>2000&&heavy.kept,'they hold a lump: '+JSON.stringify(heavy));assert.equal(none.mass,0)
  assert.ok(heavy.slow<none.slow*.9,'slower with it: '+heavy.slow+' against '+none.slow);assert.ok(heavy.free>none.free*.95,'and free again: '+heavy.free+' against '+none.free)
})
// Out of a run. They stand 12 m and a bit ahead, you come at v m/s and ask for the blow as you get there. Your legs or wings stop you before it lands.
// It begins at one end of the floor, because something stands in the way 100 m from the middle.
function run(v,o={},c=scene({fly:o.fly,gap:v?12+v*.12:3,h:90}),secs=5){
  const [f,t]=c.s.f,at0=o.guard?0:-120;f.x[0]+=at0;t.x[0]+=at0;let pressed=false,hit=null,from=null,far=0,at=0;const script=i=>{const d=t.x[0]-f.x[0],now=!pressed&&(!v||d<4.6+v*.06);if(!pressed&&v){f.p=[400*v/Math.sqrt(1-(v/1200)**2),f.p[1],0];f.v=[v,f.v[1],0]}if(now)pressed=true
    const g=o.guard&&!hit&&(o.guard==='held'||f.fist.phase==='live'||f.fist.phase==='ready'&&f.fist.age>.06);return [say({move:v&&!hit?[1,0,0]:[0,0,0],jobs:now?[o.job??'heavy']:[],aim:o.aim??null}),g?say({guard:true,on:['guard']}):say()]}
  const look=()=>{const e=c.s.events.find(e=>['hit','soak','spring'].includes(e.type)&&e.by===0);const w=e?.type==='spring'||hit?.type==='spring'?f:t;if(e&&!hit){hit=e;from=[...w.x];at=c.s.time}if(hit)far=Math.max(far,Math.hypot(w.x[0]-from[0],w.x[2]-from[2]))}
  return {script,c,secs,play(){for(let i=0;i<secs*120;i++){c.a.step(script(i));look();if(hit&&c.s.time-at>.3&&Math.hypot(...(hit.type==='spring'?f:t).v)<2)break}return {far,e:hit}}}
}
const RUNS=[0,20,40,60]
for(const [name,o,most] of [['away, on your feet',{aim:'away'},8],['away, in the air',{aim:'away',fly:true},8],['up, on your feet',{},4],['up, in the air',{aim:'up',fly:true},4],['down, on your feet',{aim:'down'},6],['down, in the air',{aim:'down',fly:true},6]])test('a heavy blow out of a run sends them further than from a stand, and further the faster you came: '+name,()=>{
  const l=RUNS.map(v=>run(v,o).play());for(const r of l)assert.equal(r.e?.type,'hit');const m=l.map(r=>r.far);for(let i=1;i<4;i++)assert.ok(m[i]>m[i-1]+most,`0, 20, 40, 60 m/s: ${m.map(x=>x.toFixed(1)).join(', ')} m`)
})
test('into a guard, and into a guard raised in the instant it lands, the run counts too',()=>{
  const soak=RUNS.map(v=>run(v,{aim:'away',guard:'held'}).play()),back=RUNS.map(v=>run(v,{aim:'away',guard:'now'}).play());for(const r of soak)assert.equal(r.e?.type,'soak');for(const r of back)assert.equal(r.e?.type,'spring')
  const a=soak.map(r=>r.e.moved.gives/400),b=back.map(r=>r.far);for(let i=1;i<4;i++){assert.ok(a[i]>a[i-1]+5,'m/s into the guard: '+a.map(x=>x.toFixed(1)));assert.ok(b[i]>b[i-1]+4,'m you are thrown back: '+b.map(x=>x.toFixed(1)))}
})
for(const [name,o,what,said] of [['a hit on the ground',{aim:'away'},'hit','hit'],['a hit in the air',{aim:'away',fly:true},'hit','hit'],['an uppercut',{},'hit','hit'],['a slam',{aim:'down'},'hit','hit'],['a soaked blow',{aim:'away',guard:'held'},'soak','soak'],['an answered blow',{aim:'away',guard:'now'},'spring','spring']])test('out of a run the books stay balanced, counted from outside: '+name,()=>{
  for(const v of [20,60]){const r=run(v,o),l=counted(r.c,r.script,1.2,what,said);assert.equal(l.length,1,v+' m/s');const {before,after,e}=l[0];for(let k=0;k<3;k++)assert.ok(Math.abs(before[k]-after[k]-e.moved.held[k])<=1.5,`${v}: ${before} → ${after}, held ${e.moved.held}`);assert.ok(before[0]<400*v*.5,'your legs had stopped you')}
})
test('a run is spent once: the next blow from where you stand is a blow from a stand',()=>{
  const c=scene({gap:14}),r=run(60,{aim:'away'},c),first=r.play();assert.ok(first.far>60);const [f,o]=c.s.f;f.x=[0,f.x[1],0];o.x=[3,f.x[1],0];for(const b of [f,o]){b.p=[0,0,0];b.v=[0,0,0];b.down=0;b.knock=null}go(c,1,()=>[say(),say()]);o.x=[f.x[0]+3,f.x[1],f.x[2]]
  const e=go(c,1,press({jobs:['heavy'],aim:'away'})).find(e=>e.type==='hit'),s0=run(0,{aim:'away'}).play();assert.ok(Math.abs(e.moved.gives-s0.e.moved.gives)<s0.e.moved.gives*.03,`${e.moved.gives} and from a stand ${s0.e.moved.gives}`)
})
test('a run is not kept for ever: whoever stands and winds up for seconds hits from a stand',()=>{
  const of=(v,n)=>{const c=scene({gap:3}),f=c.s.f[0];f.p=[400*v,0,0];f.v=[v,0,0];const l=go(c,(n+90)/120,i=>[say({jobs:i===0?['heavy']:[],aim:'away',on:i<n?['heavy']:[]}),say()]);return l.find(e=>e.type==='hit')?.moved.gives/400}
  for(const [n,least,most] of [[40,25,60],[480,-1,4]]){const more=of(60,n)-of(0,n);assert.ok(more>least&&more<most,`${(n/120).toFixed(1)} s: ${more} m/s more than from a stand`)}
})

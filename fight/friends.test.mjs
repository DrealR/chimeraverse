import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,FULL} from './arena.mjs'
import {crowd,ahead,ACTS} from './friends.mjs'
const hold=(x={})=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null,...x}),dist=(a,b)=>Math.hypot(a.x[0]-b.x[0],a.x[1]-b.x[1],a.x[2]-b.x[2])
// Two friends, 0 and 1, and one rival, 2, standing where nothing is in the way.
function trio({minds=false,seed=5,bond=0,gap=16}={}){
  const a=arena({seed,whole:true,fighters:[{name:'Chai',side:'Sisters',mind:minds,x:[-40,90,-gap/2],note:146.83},{name:'Mei',side:'Sisters',mind:minds,x:[-40,90,gap/2],note:220},{name:'Wizard',side:'Wizard',mind:minds,x:[60,90,0],note:155.56}]}),seen={}
  for(let k=0;k<bond;k++){a.deed(0,1,1);for(let q=0;q<0;q++);}
  return {a,s:a.s,seen,go(n,f=()=>[]){for(let i=0;i<n;i++){const u=f(i,a.s);a.step([0,1,2].map(k=>hold(u[k])));for(const e of a.s.events)(seen[e.type]??=[]).push(e)}}}
}
const friendsFor=(t,secs)=>{for(let k=0;k<secs*4;k++){t.a.deed(0,1,1);t.go(30)}} // years of it, quickly
test('a hand that gives: what leaves one arrives in the other or goes home, to the joule',()=>{
  const t=trio(),{s}=t;s.f[0].charge=3e7;s.f[1].charge=2e6;const lent=s.atom.lent,home=s.atom.home,had=s.f.reduce((n,f)=>n+f.charge,0);t.go(120,()=>[{act:'give'}])
  assert.ok(s.f[1].charge>7e6,'got '+s.f[1].charge);assert.ok(Math.abs(s.f.reduce((n,f)=>n+f.charge,0)+(s.atom.home-home)-(s.atom.lent-lent)-had)<2);assert.equal(t.seen.give.length,1);assert.ok(t.seen.bond?.length===1,'a first gift opens a bond')
  const loss=(3e7-s.f[0].charge)-(s.f[1].charge-2e6);friendsFor(t,40);const r=t.a.together().bonds[0].r;assert.ok(r>.6,'r '+r);s.f[0].charge=3e7;s.f[1].charge=2e6;t.go(120,()=>[{act:'give'}]);assert.ok((3e7-s.f[0].charge)-(s.f[1].charge-2e6)<loss*.75,'close friends lose less on the way')
})
test('nobody can take: a rival, a stranger and a fallen body give nothing',()=>{
  const t=trio(),{s}=t;s.f[0].charge=3e7;t.go(60,()=>[{act:'give',mate:2},{},{act:'give',mate:0}]);assert.ok(s.f[2].charge<=8.1e6);s.f[0].down=2;const was=s.f[0].charge;t.go(30,()=>[{act:'give'}]);assert.ok(Math.abs(s.f[0].charge-was)<1e5)
})
test('a tag trades places only when both said it, keeps each one’s own momentum, and slips a grip',()=>{
  const t=trio(),{s}=t;s.f[0].charge=s.f[1].charge=2e7;t.go(5,i=>[{act:i?null:'tag'}]);assert.equal(t.seen.tag,undefined);const x=[...s.f[0].x],y=[...s.f[1].x],p=s.f[0].p.slice();t.go(1,()=>[{},{act:'tag'}])
  assert.equal(t.seen.tag.length,1);assert.ok(Math.hypot(...s.f[0].x.map((v,k)=>v-y[k]))<2);assert.ok(Math.hypot(...s.f[1].x.map((v,k)=>v-x[k]))<2);assert.ok(Math.hypot(...s.f[0].p.map((v,k)=>v-p[k]))<5000);t.go(400);t.go(3,i=>[{act:i?null:'tag'}]);t.go(260);t.go(3,i=>[{},{act:i?null:'tag'}]);assert.equal(t.seen.tag.length,1,'a yes does not last for ever')
})
test('two who fire together make one beam, as far as they are in step, and what is not in step goes wide',()=>{
  const fire=close=>{const t=trio(),{s}=t;if(close)friendsFor(t,60);for(const f of s.f){f.charge=FULL;f.x=[f.i===2?60:-40,90,[-8,8,0][f.i]];f.p=[0,0,0]}t.go(150,i=>[{power:i===0?'beam':null},{power:i===12?'beam':null}]);return t}
  const cold=fire(false),warm=fire(true),one=warm.seen.pair?.[0];assert.ok(one,'no joined beam');assert.ok(one.energy>3.36e7,'joined '+one.energy);assert.ok(!cold.seen.pair||cold.seen.pair[0].energy<one.energy*.4)
  assert.ok(warm.seen.burn?.some(e=>e.to===2&&e.chips>0),'it lands');const best=t=>Math.max(...(t.seen.burn??[{chips:0}]).map(e=>e.chips));assert.ok(best(warm)>=best(cold),`${best(warm)} ${best(cold)}`)
})
test('joined, two are one body with everything both had, and either one can end it',()=>{
  const t=trio({gap:9}),{s}=t;s.f[0].charge=3e7;s.f[1].charge=2.5e7;const had=5.5e7;t.go(160,i=>[{act:i<1?'join':null},{act:i<1?'join':null}]);assert.equal(t.seen.join?.length,1);const f=s.f[0]
  assert.equal(f.mass,800);assert.ok(f.charge>FULL*1.2&&f.charge<=had*1.001);assert.equal(s.f[1].within,0);assert.ok(s.f[2].target===0)
  t.go(40,()=>[{move:[1,0,0]}]);assert.ok(f.v[0]>25,'two push as well as one '+f.v[0]);const mass=f.mass,p=f.p.slice();t.go(2,i=>[{},{act:i?null:'part'}]);assert.equal(t.seen.part.length,1);assert.equal(s.f[1].within,-1);assert.equal(s.f[0].mass+s.f[1].mass,mass);assert.ok(dist(s.f[0],s.f[1])<12);assert.ok(Math.abs(s.f[0].charge+s.f[1].charge-f.charge-s.f[1].charge)<1);assert.ok(Math.abs(s.f[0].p[0]+s.f[1].p[0]-p[0])<4e3)
})
test('the key that made one body makes two again, from outside or from inside, and only on a fresh press',()=>{
  for(const who of [0,1]){const t=trio({gap:6}),{s}=t,both=i=>[{act:i<1?'join':null},{act:i<1?'join':null}];t.go(60,both);assert.ok(s.f[0].joined,'one');const hold=i=>who?[{},{act:'join'}]:[{act:'join'}];t.go(1,hold);assert.equal(s.f[0].joined??null,null,'two, asked by '+who);t.go(60,hold);assert.equal(s.f[0].joined??null,null,'a held key does not join and part in turn')}
})
test('a joined body that breaks lets the one inside step out and fight on',()=>{
  const t=trio({gap:6}),{s}=t;t.go(120,i=>[{act:i<1?'join':null},{act:i<1?'join':null}]);assert.ok(s.f[0].joined);const c=s.f[0].armour.cells;for(let i=0;i<c.length;i++)if(i%5)c[i]=0;s.f[0].bitten=true;t.go(20);assert.ok(s.f[0].out);assert.equal(s.f[1].within,-1);assert.equal(s.f[1].out,false);assert.equal(s.phase,'fight')
})
test('the wall is carried home a block at a time, and the light for it is paid',()=>{
  const a=arena({seed:3,minds:[false,false],whole:true}),s=a.s,n=()=>{let k=0;for(const c of s.grid.cells)if(c)k++;return k},whole=n();s.f[0].charge=4e7;s.f[1].x=[150,120,0]
  let spot=null;for(let z=30;z<70&&!spot;z++)for(let x=20;x<50&&!spot;x++)if(s.grid.get(x,8,z))spot=[x,8,z];assert.ok(spot);let pulled=0;for(let y=8;y<11;y++)for(let x=-1;x<2;x++)for(let z=-1;z<2;z++)if(a.pull(spot[0]+x,y,spot[2]+z))pulled++
  assert.ok(pulled>5);const at=a.cell(...spot);s.f[0].x=[at[0]+8,at[1]+6,at[2]+8];for(let i=0;i<120;i++)a.step([hold(),hold()]);const low=n();let set=0;for(let i=0;i<900;i++){a.step([hold({act:'mend'}),hold()]);for(const e of s.events)if(e.type==='set')set++}
  assert.ok(n()>low+pulled*.5,`${whole} ${low} ${n()} ${pulled}`);assert.ok(set>3);assert.ok(s.f[0].charge<4e7);assert.equal(s.atom.home>0,true)
})
test('raise your hands and the city lends its light: ragged at first, then on one beat, and it all goes out as one',()=>{
  const a=arena({seed:3,minds:[false,false],whole:true}),s=a.s;s.f[0].x=[-40,60,0];s.f[1].x=[70,60,0];let early=null,late=null,gone=null,burn=null;const own=s.f[0].charge
  for(let i=0;i<960;i++){a.step([hold({act:i<720?'ask':null}),hold()]);const c=a.together().calls[0];if(i===150)early={...c};if(i===700)late={...c};for(const e of s.events){if(e.type==='release')gone=e;if(e.type==='burn'||e.type==='break'&&gone)burn??=e}}
  assert.ok(early.count>10&&late.count>early.count*8,`${early.count} ${late.count}`);assert.ok(late.r>.9,'r '+late.r);assert.ok(late.sparks.length>0);assert.ok(gone?.energy>2e7,'thrown '+gone?.energy);assert.ok(Math.abs(s.f[0].charge - own)<4e6,'it was never yours');assert.ok(burn);assert.ok(Math.abs(s.atom.lent-s.atom.home)<5e6,`${s.atom.lent} ${s.atom.home}`)
  assert.ok(crowd(0,0).ragged>crowd(9,900).ragged&&crowd(20,0).lights<=90);assert.ok(ahead([0,0,0],[0,0,10],[100,0,5])[0]>10)
})
test('struck down first, the light goes back to everyone who gave it',()=>{
  const t=trio(),{s}=t;s.f[1].charge=3e7;t.go(200,()=>[{act:'ask'},{act:'give',mate:0}]);assert.ok(s.f[1].charge<2.95e7,'she gave '+s.f[1].charge);s.f[0].down=1;t.go(2,()=>[{act:'ask'}]);assert.equal(t.seen.scatter?.length,1);assert.ok(s.f[1].charge>2.8e7,'hers came back '+s.f[1].charge);assert.equal(t.seen.release,undefined);assert.ok(Math.abs(s.atom.lent-s.atom.home)<4e6)
})
test('a pact is quick and has a hand on it, and friends can shake it off',()=>{
  const t=trio(),{s}=t;s.f[2].charge=4e7;s.f[0].charge=2e6;t.go(2,i=>[{act:i?null:'pact',mate:2},{},{act:i?null:'pact',mate:0}]);const q=t.a.together().pacts[0];assert.ok(q);assert.ok(s.f[0].charge>1.5e7);assert.equal(s.f[0].under,'#2')
  const x=s.f[0].x[0];t.go(90,()=>[{move:[0,1,0]},{},{move:[1,0,0]}]);assert.ok(s.f[0].v[0]>8,'he leans on the way you fly '+s.f[0].v[0]);assert.ok(t.a.together().pacts[0].grip>.1);t.go(2,i=>[{act:i?null:'shake'}]);assert.ok(t.a.together().pacts.length===1,'alone you cannot');friendsFor(t,60);t.go(2,i=>[{act:i?null:'shake'}]);assert.equal(t.a.together().pacts.length,0);assert.equal(s.f[0].under,null);assert.ok(s.f[0].x[0]>x)
})
test('machine friends help each other through whole rounds, the numbers stay sane, and the same seed is the same fight',()=>{
  const run=(seed,n)=>{const t=trio({minds:true,seed});for(let i=0;i<n;i++){t.a.step();for(const e of t.s.events)(t.seen[e.type]??=[]).push(1);for(const f of t.s.f)if(!(f.charge>=0&&f.charge<=1.7e8&&f.x.every(Number.isFinite)&&f.p.every(Number.isFinite)))throw new Error('broken body '+JSON.stringify([i,f.i,f.charge,f.x,f.p]))}return t}
  // Giving is rare: about once in three fights (5 in 16 seeds, and 6 in 16 before join D). So play on until everything was seen, sixteen fights at most.
  const every=['give','tag','pair','join','part','spill','pick','hit','win'],all={};let played=0;while(played<4||played<16&&!every.every(k=>all[k]>0))for(const [k,v] of Object.entries(run(++played,7200).seen))all[k]=(all[k]??0)+v.length
  console.log('# '+played+' minutes, two sisters and the Wizard:',['give','ask','gift','release','scatter','tag','pair','join','part','set','spill','pick','wish','bond','hit','win'].map(k=>k+' '+(all[k]??0)).join(', '))
  for(const k of every)assert.ok(all[k]>0,'never: '+k);assert.equal(run(2,1500).a.print(),run(2,1500).a.print())
})
test('strange requests are ignored',()=>{const t=trio(),{s}=t;t.go(5,()=>[{act:'__proto__',mate:NaN},{act:'give',mate:99},{act:['tag']}]);t.go(5,()=>[{act:'join',mate:-1},{act:'tag',mate:1e9}]);assert.ok(s.f.every(f=>f.x.every(Number.isFinite)));assert.ok(ACTS.length===9)})
test('forty bodies in two teams stay cheap',()=>{
  const a=arena({seed:4,whole:true,fighters:Array.from({length:40},(_,i)=>({name:'B'+i,side:i%2?'a':'b'}))}),t=process.cpuUsage();for(let i=0;i<240;i++)a.step();const q=process.cpuUsage(t);console.log('# 40 bodies as two teams, processor ms a step',((q.user+q.system)/240e3).toFixed(2));assert.ok(!process.env.SPEED||(q.user+q.system)/240e3<8)
})
test('one who is inside another still has a say: their move, their blow',()=>{
  const a=arena({seed:4,whole:true,fighters:[{name:'A',side:'one',mind:false,x:[-20,90,0]},{name:'B',side:'one',mind:false,x:[-17,90,0]},{name:'C',side:'two',mind:false,x:[60,90,0]}]}),s=a.s,rest=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
  for(let i=0;i<120&&!s.f[0].joined;i++)a.step([{...rest(),act:'join',mate:1},{...rest(),act:'join',mate:0},rest()]);assert.ok(s.f[0].joined);const from=s.f[0].x[2]
  for(let i=0;i<90;i++)a.step([rest(),{...rest(),move:[0,0,1]},rest()]);assert.ok(s.f[0].x[2]-from>8,'moved '+(s.f[0].x[2]-from));s.f[0].charge=3e7;let fired=false;for(let i=0;i<80;i++){a.step([rest(),{...rest(),power:i<2?'beam':null},rest()]);fired||=s.beams.length>0}assert.ok(fired)
})

// Chai and Mei lean on one lock against the Wizard. `lean` says how hard each of the two pushes, 0 to 2.
function lock(lean=()=>[1,1],each=()=>{},secs=6.5){
  const t=trio(),{a,s}=t;for(const f of s.f)f.charge=4e7;const pulls=[]
  for(let i=0;i<secs*120;i++){const [x,y]=lean(i/120);a.step([hold({power:i===0&&x!==null?'beam':null,lean:x??0}),hold({power:i===60&&y!==null?'beam':null,lean:y??0}),hold({power:i===0?'beam':null,lean:1})]);each(i/120,t);pulls.push(a.tug(0,1))}
  return {t,pulls,at:sec=>pulls[Math.round(sec*120)-1]}
}
test('two friends who each pour a full charge into one lock come to pull each other into step',()=>{
  const {pulls,at,t}=lock();assert.equal(pulls[0],0);assert.ok(pulls.every((v,k)=>!k||v>=pulls[k-1]-1e-4),'it only rises while they push')
  assert.ok(at(3)>.55&&at(3)<.75,`three seconds ${at(3)}`);assert.ok(at(5.5)>.72&&at(5.5)<.8,`five seconds in the lock ${at(5.5)}`);assert.ok(Math.max(...pulls)<=.8,'a full charge from each is worth no more')
  assert.equal(t.a.tug(1,0),t.a.tug(0,1));assert.equal(t.a.tug(0,2),0,'rivals in the same lock have none');assert.equal(t.a.tug(1,2),0);assert.ok(t.a.together().bonds.some(b=>b.a===0&&b.b===1&&b.pull===t.a.tug(0,1)),'the picture can read it')
})
test('one who pushes alone pulls nobody, whether the friend stays out or only stands there',()=>{
  const alone=lean=>{let was=4e7,pushed=0;const {pulls}=lock(lean,(sec,{s})=>{pushed+=Math.max(0,was-s.f[0].charge);was=s.f[0].charge});assert.ok(pushed>3e7,pushed+' J went in');return pulls}
  assert.ok(alone(()=>[1,null]).every(v=>v===0),'the friend stays out')
  // Leaning in is itself one step of pushing. After that the friend gives nothing, and all the other one pours in adds nothing.
  const beside=alone(()=>[1,0]);assert.ok(beside.slice(0,60).every(v=>v===0));assert.ok(Math.max(...beside)<.01&&beside.slice(62).every((v,k)=>v<=beside[61+k]),`${Math.max(...beside)}`)
})
test('leaving ends the pull at once and in the middle of a lock, and only the one who left can begin again',()=>{
  for(const who of [0,1]){
    const {t,pulls}=lock(()=>[1,1],(sec,{a})=>{if(sec===3)assert.equal(a.leave(who,1-who),true)}),{a}=t;assert.ok(pulls[359]>.5&&pulls[360]===0);assert.ok(pulls.slice(360).every(v=>v===0),'the lock goes on and pulls nobody')
    a.deed(1-who,who,1);assert.equal(a.together().bonds.length,0,'the other one cannot begin it for you');a.deed(who,1-who,1);assert.equal(a.together().bonds.length,1);assert.equal(a.tug(0,1),0)
  }
  const t=trio();assert.equal(t.a.leave(0,1),false,'nothing to leave');t.a.deed(1,0,1);assert.equal(t.a.together().bonds.length,1,'so nothing was refused')
})
test('friends who have only worked together lean on their next lock as they did on the first',()=>{
  const {t}=lock(()=>[1,1],()=>{},3);assert.ok(t.a.tug(0,1)>.5);const q=t.s.seams[0].it.s;assert.equal(q.lean.find(l=>l.id===1).bond,.5)
  t.a.step([hold({power:'beam',lean:1}),hold({lean:false}),hold({lean:1})]);for(let i=0;i<30;i++)t.a.step([hold({lean:1}),hold({power:i===10?'beam':null,lean:1}),hold({lean:1})]);const l=q.lean.find(l=>l.id===1);assert.ok(l.on);assert.equal(l.bond,.5)
})

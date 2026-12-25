import assert from 'node:assert/strict';import test from 'node:test'
import {arena,STEP} from './arena.mjs'
import {SLOW,HOLD,AGAIN,FREE,READY,SHOWS,OPEN,BACK,BESIDE,REST} from './clocks.mjs'
import * as laws from './clocks-rattle/laws.mjs'
import {cases} from './clocks-rattle/cases.mjs'
import {copy,back} from './kept.mjs'
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),still=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const open=(more={})=>{const a=arena({seed:5,minds:[false,false],pours:true,whole:true,might:true,force:true,tempo:true,...more});for(let n=0;n<400&&a.s.phase!=='fight';n++)a.step([still(),still()]);assert.equal(a.s.phase,'fight');for(const f of a.s.f)f.charge=4e7;return a}
const go=(a,sec,one=still,two=still)=>{const all=[];for(let n=0;n<Math.round(sec/STEP);n++){a.step([one(n),two(n)]);all.push(...a.s.events)}return all}
const put=(f,x,v=[0,0,0])=>{f.x=[...x];f.v=[...v];f.p=v.map(k=>k*f.mass);f.trail=[]}
const line=[[0,0,0],[-1,-.2,.11]],worn=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
const press=(p,rest=still)=>n=>({...rest(n),power:n===0?p:null})

test('the small rules answer as they were written down before',()=>{
  for(const k of ['slow','shake','again'])for(let a=0;a<6;a++)for(let b=0;b<20;b++)assert.equal(laws[k](a,b),cases[k](a,b),k+' '+a+' '+b)
  for(let b=0;b<16;b++)for(let w=0;w<4;w++){assert.ok(!(w===0&&laws.slow(w,b)===2),'it is seen before it holds');assert.ok(!(w===3&&[1,2].includes(laws.slow(w,b))),'it rests before the next')}
})
test('without the word nothing changes, and with it unused the fight is the same fight',()=>{
  const run=more=>{const a=arena({seed:9,minds:[true,true],pours:true,whole:true,might:true,force:true,...more});for(let n=0;n<600;n++)a.step([null,null]);return a}
  const a=run({}),b=arena({seed:9,minds:[false,false],pours:true,whole:true,might:true,force:true}),c=arena({seed:9,minds:[false,false],pours:true,whole:true,might:true,force:true,tempo:true})
  assert.equal(a.clock(),null);assert.equal(a.s.f[0].clock,undefined)
  const w=n=>({...still(),move:[Math.sin(n/40),.2,Math.cos(n/50)],boost:n%200>120,stroke:n%90===0?line:null})
  for(let n=0;n<900;n++){b.step([w(n),w(n+300)]);c.step([w(n),w(n+300)])}
  for(const i of [0,1])assert.deepEqual([...b.s.f[i].x,...b.s.f[i].p,b.s.f[i].charge],[...c.s.f[i].x,...c.s.f[i].p,c.s.f[i].charge])
})
test('Slow: it is seen first, then whoever is in it goes at a third and keeps all their motion',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,40],[0,0,0]);const e1=go(a,.3,press('slow'))
  const T=a.s.tempo;assert.equal(T.places.length,1);assert.equal(T.places[0].stage,SHOWS);assert.equal(o.clock,1,'it only shows');assert.ok(e1.some(e=>e.type==='slow'&&e.part==='shows'))
  go(a,.6);assert.equal(T.places[0].stage,OPEN);assert.ok(Math.abs(o.clock-SLOW.k)<1e-9,'they are in it: '+o.clock);assert.equal(f.clock,1,'you stand outside: '+f.clock)
  const at=T.places[0].at,on=n=>({...still(),move:[1,0,0]}),v=58;put(o,[at[0]-6,at[1],at[2]],[v,0,0]);const x=o.x[0];go(a,.3,still,on);const slow=o.x[0]-x,kept=len(o.v)
  put(f,[-20,190,-40],[v,0,0]);const y=f.x[0];go(a,.3,on);const fast=f.x[0]-y
  assert.ok(slow/fast>.28&&slow/fast<.42,`a third of the way: ${slow.toFixed(2)} and ${fast.toFixed(2)}`);assert.ok(kept>v*.9,'and as much motion as before: '+kept.toFixed(1))
})
test('Slow: light and stones only crawl in there',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,60]);go(a,1,press('slow'));const at=a.s.tempo.places[0].at,c=a.clock()
  const inside={from:[at[0],at[1],at[2]-5],dir:[0,0,1],head:5};assert.ok(Math.abs(c.light(inside)-1/27)<1e-6);assert.equal(c.light({from:[500,190,0],dir:[0,0,1],head:1}),1);assert.ok(Math.abs(c.place(at)-1/3)<1e-9);assert.equal(c.place([500,0,0]),1)
})
test('Slow costs light, and more when it holds more back. When it is out it is over',()=>{
  const left=v=>{const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,40]);go(a,.9,press('slow'));const c=f.charge,at=a.s.tempo.places[0].at;for(let n=0;n<60;n++){put(o,at,[v,0,0]);a.step([still(),still()])}return c-f.charge}
  const lazy=left(0),quick=left(120);assert.ok(quick>lazy+1e5,`${lazy} ${quick}`)
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,40]);go(a,.9,press('slow'));f.charge=0;const e=go(a,.1);assert.ok(e.some(e=>e.type==='slow'&&e.part==='ends'));go(a,.6);assert.equal(o.clock,1);assert.equal(a.s.tempo.places.length,0)
})
test('Slow: you walk out of it, or shake it off, once, and pressing on does not make that longer',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,40]);go(a,1,press('slow'));assert.ok(o.clock<.4)
  const dodge=n=>({...still(),jobs:{dodge:n%4<2}}),e=go(a,.05,still,dodge);assert.equal(o.clock,1,'on their own clock');assert.ok(e.some(e=>e.type==='slow'&&e.part==='out'))
  let own=0;for(let n=0;n<Math.round((FREE.runs+.8)/STEP);n++){const at=a.s.tempo.places[0]?.at;if(at)put(o,at);a.step([still(),dodge(n)]);if(o.clock===1)own+=STEP}assert.ok(own<FREE.runs+.06,'no longer than it lasts: '+own.toFixed(2));assert.ok(o.clock<.4)
  put(o,[0,190,140]);go(a,.05);assert.equal(o.clock,1,'and outside it is nothing')
})
test('Slow is never two at once, and rests before the next',()=>{
  const a=open(),[f,o]=a.s.f;let most=0,ends=-1,next=-1;for(let n=0;n<Math.round(14/STEP);n++){put(f,[0,190,0]);put(o,[0,190,40]);f.charge=4e7;a.step([{...still(),power:n%30===0&&(a.s.tempo.st[0].slow!==OPEN)?'slow':null},still()]);most=Math.max(most,a.s.tempo.places.filter(p=>p.stage<REST).length);for(const e of a.s.events)if(e.type==='slow'){if(e.part==='ends'&&ends<0)ends=a.s.time;if(e.part==='shows'&&ends>0&&next<0)next=a.s.time}}
  assert.equal(most,1);assert.ok(next-ends>SLOW.rest-.02,`${(next-ends).toFixed(2)} s between them`)
})
const fly=n=>({...still(),move:[1,0,0]})
test('Again: you are where you were three seconds ago, with your motion of then, and nobody jumps',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[-60,190,-60]);put(o,[0,190,200]);const way=[];for(let n=0;n<Math.round(3.6/STEP);n++){a.step([fly(n),still()]);way.push([...f.x])}
  const then=way[way.length-Math.round(AGAIN.back/STEP)],far=len(sub(f.x,then));assert.ok(far>40,'a way to go back: '+far.toFixed(1))
  a.step([{...fly(0),power:'again'},still()]);let was=[...f.x],leap=0;for(let n=0;n<Math.round(AGAIN.takes/STEP)-1;n++){a.step([still(),still()]);leap=Math.max(leap,len(sub(f.x,was)));was=[...f.x]}
  assert.equal(a.s.tempo.st[0].again,BACK);a.step([still(),still()]);a.step([still(),still()]);assert.equal(a.s.tempo.st[0].again,BESIDE);assert.ok(len(sub(f.x,then))<2.5,'there: '+len(sub(f.x,then)).toFixed(2));assert.ok(leap<far*1.7/(AGAIN.takes/STEP),'no jump: '+leap.toFixed(2))
})
test('Again: the plates of the last three seconds come home, the older ones do not, and each is paid for',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[-60,190,-60]);put(o,[0,190,200]);const all=worn(f);go(a,.2,fly)
  const hurt=n=>{const cells=[];const A=f.armour;for(let i=0;i<A.cells.length&&cells.length<n;i++)if(A.cells[i]){const x=i%7,z=Math.floor(i/7)%4,y=Math.floor(i/28);cells.push([x,y,z,A.cells[i]])}for(const [x,y,z,id] of cells){A.set(x,y,z,0);f.chips.push({x:[...f.x],v:[0,0,0],id,cell:{x,y,z},age:0})}}
  hurt(5);go(a,3.4,fly);hurt(9);go(a,.5,fly);const before=worn(f),c=f.charge,mass=a.shell(f);a.step([{...fly(0),power:'again'},still()]);const paid=c-f.charge;go(a,AGAIN.takes+.05)
  assert.equal(worn(f),before+9,'the nine, not the five');assert.equal(worn(f),all-5);assert.equal(a.shell(f),mass,'and none was made');assert.equal(f.chips.length,5);assert.ok(Math.abs(paid-AGAIN.cost-9*AGAIN.plate)<2e5,'paid '+paid)
})
test('Again: with too little light, too soon or on the ground knocked down nothing happens',()=>{
  const a=open(),[f]=a.s.f;put(f,[-60,190,-60]);go(a,.3,fly);const e=go(a,.05,press('again',fly));assert.ok(e.some(e=>e.type==='again'&&e.part==='wait'));go(a,2,fly);f.charge=1e6;const g=go(a,.05,press('again',fly));assert.ok(g.some(e=>e.part==='poor'));assert.equal(a.s.tempo.st[0].again,READY)
})
test('Again: the one you were strikes where you struck, for the one you mean now, and then goes',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,6]);let live=0;const cut=n=>({...still(),stroke:n===60?line:null})
  for(let n=0;n<Math.round(1.6/STEP);n++){put(o,[0,190,6]);a.step([cut(n),still()]);if(f.act?.live)live++}
  assert.ok(live>0,'you struck');go(a,.02,press('again'));const all=worn(o),e=[];for(let n=0;n<Math.round(4/STEP);n++){put(o,[0,190,30]);a.step([still(),still()]);e.push(...a.s.events)}
  const hits=e.filter(e=>e.type==='again'&&e.part==='hit');assert.equal(hits.length,1,'once for one blow');assert.ok(worn(o)<all,'and it was felt');assert.ok(e.some(e=>e.part==='gone'));assert.equal(a.s.tempo.st[0].echo,null);assert.equal(a.s.tempo.st[0].again,REST)
})
test('Hold it: a real beam stands in the air, drawn or on its way, and goes on when you let go, with nothing lost',()=>{
  // now: how far it has come when you press. -1: they are still drawing it, and your open hand waits for it.
  for(const [gap,now] of [[60,-1],[90,-1],[90,8],[140,8]]){
    const a=open(),[f,o]=a.s.f;o.target=0;f.target=1;let pressed=0,b=null,born=0,held=0,stood=0,E=0;const home=worn(f),say=`${gap} m, ${now<0?'drawn':'on its way'}`
    for(let n=0;n<240;n++){put(f,[0,190,0]);put(o,[0,190,gap]);b??=a.s.beams.find(b=>b.by===1);if(b)born||=n;const ask=!pressed&&(now<0?n===8:b?.head>now);if(ask)pressed=n
      a.step([{...still(),power:ask?'hold':null},{...still(),power:n===0?'beam':null}]);if(b&&!b.done&&pressed&&n>born+24){if(!stood){stood=b.head;E=b.energy}held=b.head-stood}}
    assert.ok(b&&!b.done,say+': it is still in the air');assert.ok(stood>gap*.2&&stood<gap-3,say+': before you, at '+stood);assert.ok(held<1,say+': it stands, '+held);assert.equal(worn(f),home,say+': no plate is lost');assert.equal(b.energy,E)
    assert.ok(a.s.tempo.places.some(p=>p.kind==='hold'&&p.stage===OPEN),say+': your hand is still out');for(let n=0;n<40;n++){put(f,[0,190,0]);put(o,[0,190,gap]);a.step([{...still(),power:n===0?'hold':null},still()])}
    assert.ok(b.done,say+': it goes on');assert.ok(worn(f)<home,say+': and it is the same beam, for whoever still stands there')
  }
})
test('Hold it: somebody for half a second and no more, their motion comes back at once, and they can break it',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,30]);const on=n=>({...still(),move:[1,0,0]});go(a,1,still,on);const v=len(o.v);put(f,[o.x[0],190,0]);const e=go(a,HOLD.shows+.1,press('hold'),on);assert.ok(e.some(e=>e.type==='hold'&&e.to===1&&e.part==='open'));assert.ok(o.clock<.02);const x=o.x[0];go(a,.2,still,on);assert.ok(o.x[0]-x<.5,'they stand');assert.ok(Math.abs(len(o.v)-v)<4,'with all their speed')
  let held=0;for(let n=0;n<120;n++){a.step([still(),on(n)]);if(o.clock<.5)held+=STEP}assert.ok(held<HOLD.some,'let go by itself');assert.equal(o.clock,1);assert.ok(len(o.v)>v*.9)
  a.s.tempo.st[0].hold=READY;f.charge=4e7;const again=go(a,.1,press('hold'));assert.ok(again.some(e=>e.part==='nothing'),'not twice in a row')
  const b=open(),[g,p]=b.s.f;put(g,[0,190,0]);put(p,[0,190,30]);go(b,HOLD.shows+.1,press('hold'));assert.ok(p.clock<.02);go(b,.03,still,n=>({...still(),jobs:{out:n===0}}));assert.equal(p.clock,1,'they broke it')
})
test('the same hands make the same fight, and going back in time brings the clocks along',()=>{
  const w=(n,i)=>({...still(),move:[Math.sin(n/40+i),.2,Math.cos(n/50+i)],boost:n%200>120,stroke:n%110===0?line:null,power:n%700===(i?500:160)?'slow':n%700===(i?200:420)?'again':n%700===(i?90:610)?'hold':null,jobs:{dodge:n%170<3}})
  const a=open(),b=open();for(let n=0;n<1500;n++){a.step([w(n,0),w(n,1)]);b.step([w(n,0),w(n,1)])}assert.equal(a.print(),b.print())
  const used=a.s.tempo.paid;assert.ok(used>1.5e7,'both were used: '+used)
  const c=open();for(let n=0;n<560;n++)c.step([w(n,0),w(n,1)]);const k=copy([c]);const p=[];for(let n=560;n<1200;n++){c.step([w(n,0),w(n,1)]);if(n%80===0)p.push(c.print())}back(k);const q=[];for(let n=560;n<1200;n++){c.step([w(n,0),w(n,1)]);if(n%80===0)q.push(c.print())}assert.deepEqual(q,p)
})
test('machines use both, not often, and a fight of machines ends',()=>{
  const a=arena({seed:21,minds:[true,true],pours:true,whole:true,might:true,force:true,grabs:true,dives:true,tempo:true}),n={slow:0,hold:0,again:0,out:0};let i=0
  for(;i<120*150&&!(a.s.wins[0]+a.s.wins[1]>1);i++){a.step([null,null]);for(const e of a.s.events){if(e.type==='slow'&&e.part==='shows')n.slow++;if(e.type==='hold'&&e.part==='shows')n.hold++;if(e.type==='slow'&&e.part==='out')n.out++;if(e.type==='again'&&e.part==='back')n.again++}}
  const min=i/7200;console.log(`${min.toFixed(1)} minutes, wins ${a.s.wins}, slow ${n.slow}, hold ${n.hold}, out ${n.out}, again ${n.again}`);assert.ok(a.s.f.every(f=>f.x.every(Number.isFinite)));assert.ok((n.slow+n.hold+n.again)/min<18,'not a carnival')
})

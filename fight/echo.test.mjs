import assert from 'node:assert/strict';import test from 'node:test'
import {arena,STEP} from './arena.mjs'
import {AGAIN,BACK,BESIDE,READY,REST,RATE,ROWS} from './clocks.mjs'
import {LATE,OUT} from './echo.mjs'
import {DELAYS,LONGEST} from './echo.law.mjs'
import {GRAIN,sum} from './seconds.mjs'
import {copy,back} from './kept.mjs'
const len=a=>Math.hypot(...a),sub=(a,b)=>a.map((v,k)=>v-b[k]),still=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null}),fly=()=>({...still(),move:[1,0,0]})
const open=(more={})=>{const a=arena({seed:5,minds:[false,false],pours:true,whole:true,might:true,force:true,tempo:true,...more});for(let n=0;n<400&&a.s.phase!=='fight';n++)a.step([still(),still()]);for(const f of a.s.f)f.charge=4e7;return a}
const go=(a,sec,one=still,two=still)=>{const all=[];for(let n=0;n<Math.round(sec/STEP);n++){a.step([one(n),two(n)]);all.push(...a.s.events);assert.equal(sum(a.s.tempo.secs),0,'seconds are only moved')}return all}
const put=(f,x,v=[0,0,0])=>{f.x=[...x];f.v=[...v];f.p=v.map(k=>k*f.mass);f.trail=[]},worn=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
const load=(a,S,i=0)=>{const b=a.s.tempo.secs,n=Math.round(S*GRAIN);b.hand[i]+=n;b.lent[i*(b.n+1)+(1-i)]+=n;b.own[1-i]-=n},cut=[[0,0,0],[-1,-.2,.11]]
// The button: it goes down and says its name once, and it is down for so long.
const holds=(sec,rest=still)=>n=>({...rest(n),power:n===0?'again':null,...(n<Math.round(sec/STEP)?{late:true}:null)}),at=(a,back)=>a.clock().at(0,a.s.time-back)
const out=(a,d,rest=still)=>go(a,[0,.24,0,.6,0,0,0,0,0,0,1.0][d],holds([0,.23,0,.58,0,0,0,0,0,0,.97][d],rest)),q0=a=>a.s.tempo.st[0]
const far=(a,sec=4)=>{const [f,o]=a.s.f;put(f,[-60,190,-60]);put(o,[0,190,200]);go(a,sec,fly);return f}

test('held down, your echo steps out: you, one, three or ten seconds late, on the way you really went',()=>{
  for(const d of DELAYS){const a=open(),f=far(a,d+1.5);load(a,8);const e=out(a,d,fly);assert.ok(e.some(e=>e.type==='again'&&e.part==='late'),'it says so');assert.equal(q0(a).late.d,d);go(a,1.2,fly)
    const l=q0(a).late;assert.ok(Math.abs(l.lag-d)<.05,`${d} s late: ${l.lag.toFixed(2)}`);assert.ok(len(sub(l.x,at(a,l.lag).x))<.01,'on your way');assert.ok(len(sub(l.x,f.x))>15,'and not where you are');assert.equal(q0(a).again,READY,'you went nowhere')}
})
test('a tap is Again as it was: back three seconds, at once, or the moment you let go when you hold seconds',()=>{
  const a=open(),f=far(a);const then=at(a,AGAIN.back).x;go(a,.03,holds(.02,fly));assert.equal(q0(a).again,BACK,'an empty hand: no waiting');go(a,AGAIN.takes);assert.equal(q0(a).again,BESIDE);assert.ok(len(sub(f.x,then))<4,len(sub(f.x,then)).toFixed(1))
  const b=open(),g=far(b);load(b,8);go(b,.1,holds(.3,fly));assert.equal(q0(b).again,READY,'it waits for the finger');assert.equal(q0(b).late,null)
  const c=open();far(c);load(c,8);const e=go(c,.12,holds(.08,fly));assert.equal(q0(c).again,BACK);assert.ok(!e.some(e=>e.part==='late'));assert.equal(c.s.tempo.secs.hand[0],8*GRAIN,'and no second was used')
  const m=open();far(m);load(m,8);go(m,.02,n=>({...fly(),power:n===0?'again':null}));assert.equal(q0(m).again,BACK,'a hand that only says its name, a machine or a word from outside, never waits')
})
test('it borrows, a second goes at once, and one more for each second it stands. What is left comes back',()=>{
  const a=open();far(a);load(a,9);const b=a.s.tempo.secs;out(a,1,fly);assert.ok(b.hand[0]>=3*GRAIN&&b.hand[0]<3.1*GRAIN,'it took '+LATE.most);const t=a.s.time,had=b.late[0];go(a,2,fly);assert.ok(Math.abs(had-b.late[0]-(a.s.time-t)*GRAIN)<3);assert.ok(b.own[1]>-9*GRAIN+2.9*GRAIN,'home to whose they were')
  const left=b.late[0],e=go(a,.5,holds(.4,fly));assert.ok(e.some(e=>e.part==='home'));assert.equal(q0(a).late,null);assert.equal(b.late[0],0);assert.ok(b.hand[0]>3*GRAIN+left-.3*GRAIN,'the rest is in the hand')
  const c=open();far(c);load(c,3);out(c,1,fly);const g=go(c,2.2,fly);assert.ok(g.some(e=>e.part==='spent'),'out of seconds, it goes');assert.equal(q0(c).late,null);assert.equal(c.s.tempo.secs.hand[0],0)
})
test('with too few seconds, or no way behind you, nothing steps out',()=>{
  const a=open();far(a);load(a,LATE.least-.3);const e=go(a,.7,holds(.6,fly));assert.ok(!e.some(e=>e.part==='late'));assert.ok(e.some(e=>e.part==='back'),'it was a tap')
  const b=open(),f=far(b,2);load(b,8);go(b,1.1,holds(1,fly));assert.equal(q0(b).late.d,1,'two seconds of a way: one second late, and no more');assert.ok(f.x)
})
test('it strikes where you struck, and only who stands there now feels it. Paid with your light and one of its seconds',()=>{
  const run=(where,guard)=>{const a=open(),[f,o]=a.s.f,b=a.s.tempo.secs;put(f,[0,190,0]);put(o,[0,190,100]);load(a,8);const spot=[0,190,0];let was=0,e=[];go(a,1.5)
    for(let n=0;n<Math.round(4.6/STEP);n++){put(f,n<Math.round(1.8/STEP)?spot:[60,190,0]);f.face=[0,0,1];const now=n>Math.round(2/STEP);put(o,now?where:[0,190,100]);o.face=[0,0,-1];if(now&&!was){was=worn(o)}
      a.step([{...still(),aim:n<Math.round(1.8/STEP)?[0,0,1]:[1,0,0],stroke:n===Math.round(1.2/STEP)?cut:null,...(n>=Math.round(1.8/STEP)&&n<Math.round(2.4/STEP)?{late:true}:null)},{...still(),guard}]);e.push(...a.s.events);assert.equal(sum(b),0)}
    return {a,o,e:e.filter(e=>e.type==='again'&&(e.part==='hit'||e.part==='turned')),chips:was-worn(o),f}}
  const r=run([0,190,3]);assert.equal(r.e.length,1,'once for one blow');assert.equal(r.e[0].part,'hit');assert.equal(r.e[0].late,3);assert.ok(r.chips>0,'and it was felt');const none=run([0,190,30]);assert.equal(none.e.length,0,'thirty metres off: nothing');assert.equal(r.a.s.tempo.secs.own[1]-none.a.s.tempo.secs.own[1],LATE.gives*GRAIN,'they have exactly that second more')
  assert.equal(LATE.gives,1);assert.equal(run([0,190,3],true).e[0]?.part,'turned','a guard turns it')
})
test('Again goes to where your echo is, one, three or ten seconds back, and costs as much as it is far',()=>{
  const paid={};for(const d of DELAYS){const a=open(),f=far(a,d+1.6);load(a,8);out(a,d,fly);go(a,1.2,fly);const spot=[...q0(a).late.x],had=a.s.tempo.secs.late[0],c=f.charge;const e=go(a,.06,holds(.02,fly));const w=e.find(e=>e.part==='back');assert.ok(w,'back '+d);assert.ok(Math.abs(w.late-d)<.1);paid[d]=w.energy
    assert.ok(a.s.tempo.secs.hand[0]>=had-GRAIN*.2,'its seconds are in your hand again');assert.equal(q0(a).late,null);go(a,AGAIN.takes+.03,still);assert.equal(q0(a).again,BESIDE);assert.ok(len(sub(f.x,spot))<8,`${d} s: ${len(sub(f.x,spot)).toFixed(1)} m off`)
    go(a,Math.min(d+1.5,11.6),still);assert.equal(q0(a).again,REST,'and the one beside you goes when the way ends');assert.ok(c>f.charge)}
  assert.ok(Math.abs(paid[3]-AGAIN.cost)<AGAIN.cost*.04,'three seconds cost what they did');assert.ok(paid[1]<paid[3]*.4&&paid[10]>paid[3]*3.1,JSON.stringify(paid))
})
test('a rival takes the nearer one of you two for you, person or machine, until they looked long enough',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[0,190,60]);load(a,8);for(let n=0;n<Math.round(5/STEP);n++){put(f,[n<480?0:70,190,0]);put(o,[0,190,45]);a.step([{...still(),...(n>=480&&n<480+Math.round(.55/STEP)?{late:true}:null)},still()])}
  const e=q0(a).late;assert.ok(e&&e.x[0]<5,'the echo stands where you were');const c=a.clock(),seen=c.sees(o,f);assert.equal(e.mean[1],1);assert.equal(seen.i,-1);assert.ok(len(sub(seen.x,e.x))<.01);assert.equal(seen.act,null)
  assert.equal(c.sees(f,o),o,'you mean who you mean');const rec=c.seen(o,{i:0,x:f.x,v:f.v,live:true,guard:1,draw:true,gather:true});assert.ok(rec.i===0&&Math.abs(rec.x[0])<5&&!rec.live&&rec.guard===-1,'what a machine thinks it sees')
  let knew=-1;for(let n=0;n<Math.round(1.7/STEP)&&knew<0;n++){put(f,[70,190,0]);put(o,[0,190,40]);o.face=[0,0,-1];a.step([still(),still()]);if(q0(a).late?.mean[1]===2)knew=n*STEP}assert.ok(knew>0&&knew<=LATE.looks+.1,'they see through it: '+knew.toFixed(2));assert.equal(a.clock().sees(o,f),f)
})
test('who stands nearer to you than to your echo means you, although they could see it',()=>{
  const a=open(),[f,o]=a.s.f;put(f,[0,190,0]);put(o,[45,190,20]);load(a,8);let most=0,least=1e9;for(let n=0;n<Math.round(5/STEP);n++){put(f,[n<480?0:70,190,0]);put(o,[45,190,20]);o.face=[0,0,1];a.step([{...still(),...(n>=480&&n<480+Math.round(.55/STEP)?{late:true}:null)},still()]);const e=q0(a).late;if(e&&n>545){most=Math.max(most,e.mean[1]);least=Math.min(least,len(sub(e.x,o.x)))}}
  assert.ok(least<LATE.sees,'it is near enough to be seen: '+least);assert.equal(most,0);assert.equal(a.clock().sees(o,f),f)
})
test('a blow through it hurts nobody and shows them what it is, and nobody changes whom they mean in the middle of one',()=>{
  const a=open(),[f,o]=a.s.f;load(a,8);let e=[],turned=-1;for(let n=0;n<Math.round(5.6/STEP);n++){const go_=n>=Math.round(3.5/STEP);put(f,[go_?70:0,190,0]);if(n<540)put(o,[0,190,4.5]);o.face=[0,0,-1];const c=worn(f);a.step([{...still(),...(go_&&n<Math.round(4.05/STEP)?{late:true}:null)},{...still(),aim:n<500?[0,1,0]:undefined,stroke:n===510?cut:null}]);e.push(...a.s.events);assert.equal(worn(f),c,'nobody is hurt');if(turned<0&&q0(a).late?.mean[1]===2){turned=n;assert.ok(!o.act,'after the blow, not in it')}}
  assert.ok(turned>0,'they know');assert.equal(e.filter(e=>e.type==='again'&&e.part==='through').length,1);assert.equal(e.find(e=>e.part==='through').to,1)
})
test('machines are taken in by it too: with an echo between you, their blows miss you',()=>{
  let fooled=0;for(const seed of [3,5,8,13]){const a=open({seed,minds:[false,true]}),[f,o]=a.s.f;load(a,12);for(let n=0;n<Math.round(9/STEP);n++){f.charge=4e7;a.step([{...still(),move:[Math.sin(n/160),0,Math.cos(n/160)],boost:n%200<60,...(n>=240&&n<275?{late:true}:null)},null]);if(q0(a).late?.mean[1]===1)fooled++}}
  assert.ok(fooled>40,'steps in which one of four machines meant the echo: '+fooled)
})
test('a machine that holds seconds lets one out when you strike near it, by the same rule and at the same price',()=>{
  let n_=0,price=true;for(const seed of [3,5,8,13,21,34]){const a=open({seed,minds:[false,true]}),b=a.s.tempo.secs;for(let n=0;n<Math.round(12/STEP);n++){if(n%240===0&&!b.hand[1]&&!b.late[1]&&a.s.phase==='fight')load(a,2.5,1);a.step([{...still(),move:[Math.sin(n/90),0,Math.cos(n/90)],stroke:n%60===0?cut:null},null]);const e=a.s.events.find(e=>e.by===1&&e.part==='late');if(e){n_++;price&&=e.late===1&&Math.abs(e.left-1.5)<.02}assert.equal(sum(b),0)}}
  assert.ok(n_>=3,'times: '+n_);assert.ok(price,'one second late, and a second gone at once')
})
test('going back in time brings the echo, its seconds and what everybody believes along, to the last number',()=>{
  const a=open({minds:[false,true]}),turn=n=>{if(n%420===199&&a.s.phase==='fight'&&!a.s.tempo.secs.hand[0])load(a,8);a.step([w(n),null])};const w=n=>({...still(),move:[Math.sin(n/70),.1,Math.cos(n/50)],boost:n%300<80,stroke:n%77===0?cut:null,...(n%420>=200&&n%420<200+[30,75,118][Math.floor(n/420)%3]?{late:true}:null)});let seen=0
  for(let n=0;n<240;n++)turn(n);assert.ok(q0(a).late,'one is out');const k=copy([a]),mark=a.print(),one=[];for(let n=240;n<1900;n++){turn(n);one.push(a.print());if(q0(a).late)seen++}
  back(k);assert.equal(a.print(),mark);for(let n=240;n<1900;n++){turn(n);assert.equal(a.print(),one[n-240],'step '+n)}assert.ok(seen>100)
})
test('the end of a fight, another arena and a jump call it home, and nothing is lost',()=>{
  const a=open(),f=far(a);load(a,8);out(a,1,fly);const b=a.s.tempo.secs;a.clock().clear();assert.equal(q0(a).late,null);assert.equal(sum(b),0);assert.ok(b.hand.every(n=>n===0)&&b.late.every(n=>n===0),'all home')
  const c=open(),g=far(c);load(c,8);out(c,1,fly);const d=open();c.clock().hand(d.clock());assert.equal(sum(d.s.tempo.secs),0);assert.ok(d.s.tempo.secs.hand[0]>6*GRAIN);assert.equal(d.s.tempo.secs.late[0],0);assert.ok(f&&g)
  const e=open(),h=far(e);load(e,8);out(e,1,fly);h.jumped=e.s.tick;go(e,.02,fly);assert.equal(q0(e).late,null)
})
test('the kept way holds the longest delay, the way back and more',()=>{assert.ok(ROWS/RATE>=LONGEST+AGAIN.takes+3,(ROWS/RATE).toFixed(1)+' s');assert.equal(OUT,'late')})

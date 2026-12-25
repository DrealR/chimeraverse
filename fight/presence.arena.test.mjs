// Presence inside the arena, played. It is off unless the arena is opened with {whole:true,might:true}.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presence,harden,topSpeed,flier} from './presence.mjs'
import {arena,FULL,BOOST} from './arena.mjs'
import {carry} from './aloft.mjs'
const near=(a,b,e=1e-6,why='')=>assert.ok(Math.abs(a-b)<=e*Math.max(1e-9,Math.abs(a),Math.abs(b)),`${why} ${a} and ${b}`)
const idle={move:[0,0,0]},jab={move:[0,0,0],stroke:[[0,0,0],[1,0,.1]]},len=v=>Math.hypot(...v)
// The blade takes .06 s from the moment it goes live, so a guard raised then is fresh and one raised half a second before is settled.
// Two bodies face to face high over the street. `a` strikes once, `b` does what it is told.
function meet({will=false,charge=2e7,other=2e7,guardAt=null,on=true,braced=null}={}){
  const w=arena({seed:3,minds:[false,false],whole:true,might:on}),[a,b]=w.s.f;a.x=[-6,70,0];b.x=[6,70,0];a.charge=charge;b.charge=other;if(braced!==null)b.braced=w.s.time+braced;const out={events:[],before:charge,plates:w.shell(b)}
  const worn=()=>b.armour.cells.reduce((n,c)=>n+(c>0),0),had=worn();let guard=false
  for(let i=0;i<150;i++){const live=a.act?.live;if(guardAt!==null&&!guard&&a.act&&a.act.age>=a.act.ready-guardAt)guard=true
    w.step([i===0?{...jab,will}:idle,{...idle,guard}]);if(i===0)out.paid=charge-a.charge,out.ready=a.act.ready;out.events.push(...w.s.events);const e=w.s.events.find(e=>['hit','soak','spring'].includes(e.type));if(e){out.end=e;out.down=b.down;w.step([idle,idle]);out.packed=a.packed;out.shown=w.might()?.ledger;break}}
  out.lost=had-worn();return out
}
test('opened without might, a fight does not hear bear or will, and there is nothing to look at',()=>{
  const asks=(f,i)=>({move:[i?-1:1,0,.2],boost:true,stroke:i%2?null:[[0,0,0],[1,0,.1]]}),crowd={seed:5,whole:true,fighters:Array.from({length:8},(_,i)=>({side:i%2?'a':'b'})),minds:[]}
  for(const o of [{seed:1,minds:[false,true]},{seed:2,minds:[false,true],whole:true},{...crowd,minds:crowd.fighters.map((_,i)=>i>0)}]){
    const a=arena(o),b=arena(o);for(let i=0;i<900;i++){const u=asks(0,i%90?1:0);a.step([u]);b.step([{...u,bear:true,will:true}]);if(i%300===299)assert.equal(a.print(),b.print(),JSON.stringify(o)+i)}
    assert.equal(b.might(),null);assert.ok(b.s.f.every(f=>f.bear===undefined&&f.packed===undefined))}
})
test('one who rides inside a friend does not bear, and the light of the two is counted once',()=>{
  const w=arena({seed:5,whole:true,might:true,minds:[false,false,false],fighters:[{side:'a'},{side:'a'},{side:'b'}]}),[a,b,c]=w.s.f,hold={move:[0,0,0]};a.x=[0,90,0];b.x=[2,90,0];c.x=[60,90,0];a.charge=b.charge=3e7
  for(let i=0;i<120&&!(b.within>=0||a.within>=0);i++)w.step([{...hold,act:i<1?'join':null},{...hold,act:i<1?'join':null},hold])
  const inside=w.s.f.find(f=>f.within>=0);assert.ok(inside,'they became one');inside.shown=9;const host=w.s.f[inside.within];for(let i=0;i<30;i++)w.step([{...hold,bear:true},{...hold,bear:true},hold])
  assert.equal(host.bear,true);assert.equal(inside.bear,false);assert.equal(inside.shown,0);const seen=w.might().frame.bodies.find(q=>q.id===inside.i);assert.ok(!seen,'only the body that is there is felt')
})
test('a settled guard soaks a plain fist and does not stop a hardened one',()=>{
  const plain=meet({guardAt:.5}),hard=meet({guardAt:.5,will:true});assert.equal(plain.end.type,'soak');assert.equal(hard.end.type,'hit');assert.ok(!plain.events.some(e=>e.type==='sunder'));assert.ok(hard.events.some(e=>e.type==='sunder'&&e.by===0));assert.ok(hard.down>plain.down);assert.ok(hard.lost>plain.lost,`${hard.lost} plates and ${plain.lost}`)
  assert.equal(plain.paid,0);near(hard.paid,harden(2e7).cost,1e-3);assert.ok(hard.ready>plain.ready+.1,'and you can see it coming');assert.equal(hard.packed,0,'it is spent')
})
test('in the moment you get to answer a blow, nobody breaks your guard. After it, they can',()=>{
  const during=meet({guardAt:.5,will:true,braced:9});assert.equal(during.end.type,'soak');assert.ok(!during.events.some(e=>e.type==='sunder'),'no guard is broken');assert.ok(during.down<.2,'and you stay standing: '+during.down)
  const after=meet({guardAt:.5,will:true,braced:0});assert.equal(after.end.type,'hit');assert.ok(after.events.some(e=>e.type==='sunder'),'control: a moment that is over saves nobody')
})
test('a guard raised at the last moment still turns an even fist away, and someone fuller breaks through',()=>{
  assert.equal(meet({guardAt:0,will:true}).end.type,'spring');assert.equal(meet({guardAt:0,will:true,charge:FULL,other:2e6}).end.type,'hit');assert.equal(meet({guardAt:.5,will:true,charge:1e6,other:FULL}).end.type,'soak','a thin fist breaks nothing')
})
test('a hardened fist bites deeper into bare armour, and the blow pays for the bite',()=>{
  const plain=meet(),hard=meet({will:true});assert.equal(plain.end.type,'hit');assert.equal(hard.end.type,'hit');assert.ok(hard.lost>plain.lost&&hard.lost<=plain.lost*2+1,`${plain.lost} and ${hard.lost}`);assert.ok(hard.end.energy>0)
})
test('to bear is felt through the arena: the weaker one gets up later, and it costs',()=>{
  const go=bear=>{const w=arena({seed:3,minds:[false,false],whole:true,might:true}),[a,b]=w.s.f;a.x=[-2.3,70,0];b.x=[2.3,70,0];a.charge=FULL;b.charge=2e6;for(let i=0;i<60;i++)w.step([{...idle,bear},idle]);b.down=.62;a.p=[0,0,0];b.p=[0,0,0];b.x=a.x.map((v,i)=>v+(i?0:4.6));let n=0;while(b.down>0&&n<400){w.step([{...idle,bear},idle]);n++}return {n,spent:FULL-a.charge,shown:a.shown}}
  const shut=go(false),out=go(true);assert.ok(out.n>shut.n*1.15,`${shut.n} and ${out.n} ticks`);assert.ok(out.n<=shut.n*2+2);assert.ok(out.spent>shut.spent+1e5);assert.equal(shut.shown,0);assert.ok(out.shown>0)
})
test('flight in the arena gets better by flying, and only by flying',()=>{
  const w=arena({seed:3,minds:[false,false],whole:true,might:true}),[a]=w.s.f;const dash=()=>{a.x=[-60,120,0];a.p=[0,0,0];a.v=[0,0,0];let n=0;while(a.v[0]<200&&n<200){w.step([{move:[1,0,0],boost:true},idle]);n++}return n}
  const first=dash();for(let k=0;k<400;k++){a.x=[0,120,0];w.step([{move:[k%2?1:-1,0,0],boost:true},idle])}assert.ok(w.might().record(0).along[0]>0);assert.deepEqual(w.might().record(1),flier())
  w.might().learn(0,{v:1,along:[20,20,20],turn:[20,20,20]});const last=dash();assert.ok(last<first,`${first} ticks, then ${last}`);for(let i=0;i<240;i++){a.x=[-60,120,0];w.step([{move:[1,0,0],boost:true},idle])}assert.ok(len(a.v)>BOOST*.99&&len(a.v)<=topSpeed({v:1,along:[20,20,20],turn:[20,20,20]})+.5)
})
test('whole fights with minds that use it all: the books close, nothing breaks, and the same seed is the same fight',()=>{
  const go=seed=>{const w=arena({seed,minds:[true,true],whole:true,might:true}),count={sunder:0,bear:0};for(let i=0;i<120*40;i++){w.step();for(const e of w.s.events)if(e.type==='sunder')count.sunder++;for(const f of w.s.f){if(f.bear)count.bear++;assert.ok(Number.isFinite(f.charge)&&f.charge>=0&&f.charge<=FULL+1&&f.x.every(Number.isFinite)&&f.packed>=0)}
    if(i%120===0){const l=w.might().ledger;near(l.taken+l.lent+l.braked,l.held+l.motion+l.home,1e-9)}}return {print:w.print(),count}}
  const a=go(4);assert.deepEqual(a,go(4));assert.ok(a.count.bear>0,JSON.stringify(a.count))
  const crowd=arena({seed:6,whole:true,might:true,fighters:Array.from({length:12},(_,i)=>({side:i%2?'a':'b',mass:i%3?400:900}))});for(let i=0;i<600;i++)crowd.step();const l=crowd.might().ledger;near(l.taken+l.lent+l.braked,l.held+l.motion+l.home,1e-9)
})
// Between worlds the fight is handed to another arena. Each arena keeps its own books, so what is yours has to be handed over.
const closed=w=>{const b=w.might().ledger;near(b.taken+b.lent+b.braked,b.held+b.motion+b.home,1e-9,'the books of this arena')}
test('what you let out, the fist you packed and the flying you learned go with you to the next world',()=>{
  const at={seed:3,minds:[false,false],whole:true,might:true},from=arena(at),sky=arena({...at,seed:77,city:'sky'}),[a]=from.s.f;a.x=[-40,170,0];from.s.f[1].x=[40,170,0];a.charge=3e7
  for(let i=0;i<240;i++)from.step([{move:[0,0,1],boost:true,bear:i>120},idle])
  from.step([{...jab,bear:true,will:true},idle]) // the keeper looks every other step, so it has not seen this fist yet
  const out=from.might().frame.bodies.find(b=>b.id===0).out,had=a.charge,fist=a.packed,learnt=from.might().record(0);assert.ok(out>1e5&&fist>0,`${out} J outside, ${fist} J over the fist`);assert.ok(topSpeed(learnt)>topSpeed(flier()))
  carry(from,sky,{by:[0,-100,0],frame:[0,180,0]});const b=sky.s.f[0]
  assert.ok(Math.abs(b.charge-had-out)<1,`${had+out-b.charge} J went missing on the way`);assert.equal(b.packed,fist);assert.deepEqual(sky.might().record(0),learnt)
  // Nothing is left with the empty place, and both arenas can still account for every joule.
  assert.equal(from.s.f[0].packed,0);from.step();sky.step([{...idle,bear:true},idle]);sky.step([{...idle,bear:true},idle]);closed(from);closed(sky);assert.equal(from.might().ledger.held,0);assert.ok(sky.might().ledger.held>=fist)
})
test('there and back again: nobody shows light they no longer let out, in either world, from the moment they arrive',()=>{
  const at={seed:3,minds:[false,false],whole:true,might:true},home=arena(at),sky=arena({...at,seed:77,city:'sky'}),bear=[{...idle,bear:true},idle]
  const dark=(w,why)=>{for(const f of w.s.f){assert.equal(f.shown,0,`${why}: fighter ${f.i} still shows ${f.shown} J`);assert.equal(f.rise,1,`${why}: fighter ${f.i} is still pressed`)}
    assert.deepEqual(w.might().frame.bodies.map(b=>b.id),[],why+': dust and sound of somebody who is not there yet');assert.deepEqual(w.feel().bodies.map(b=>b.id),[],why+': the glow of last time')}
  // Close together, so the one who bears lights the air and the other is held down by it.
  const lit=w=>{const [a,b]=w.s.f;a.charge=3e7;for(let i=0;i<120;i++)w.step(bear);assert.ok(a.shown>1e5,`${a.shown} J shown`);assert.ok(b.rise<.99,`${b.rise}`)}
  for(const [w,y] of [[home,170],[sky,70]]){w.s.f[0].x=[-2.5,y,0];w.s.f[1].x=[2.5,y,0]}
  lit(sky);let here=home,there=sky,by=[0,-100,0]
  for(const trip of ['out','back','out again','back again']){
    lit(here);const had=here.s.f[0].charge+here.might().frame.bodies.find(b=>b.id===0).out;carry(here,there,{by,frame:[0,0,0]})
    dark(here,trip+', the place they left');dark(there,trip+', the place they reached');assert.ok(Math.abs(there.s.f[0].charge-had)<1,'and the light itself came along')
    ;[here,there]=[there,here];by=by.map(v=>-v)}
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,price,FULL,STEP} from './arena.mjs'
import {DRAW,between,wound} from './clashes.mjs'
const rest={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},beam={...rest,power:'beam'}
const pair=(gap=60,more={})=>{const a=arena({seed:5,minds:[false,false],whole:true,...more});a.s.f.forEach((f,i)=>{f.x=[i?gap/2:-gap/2,150,0];f.charge=3e7});return a}
const crowd=(rows,more={})=>arena({seed:5,whole:true,fighters:rows.map(([side,x])=>({side,mind:false,x})),...more})
const until=(a,ask,inputs=()=>null,most=2400)=>{const all=[];for(let i=0;i<most;i++){a.step(inputs(a.s,i));all.push(...a.s.events);if(ask(a.s))return all}return all}
const total=s=>s.f.reduce((n,f)=>n+f.charge,0)+s.seams.reduce((n,q)=>{if(q.gone)return n;const L=q.it.ledger();return n+L.flight+L.seam+L.hands},0)+s.atom.home

test('two who fire at each other make a seam, and neither pays for a beam that never landed',()=>{
  const a=pair(),had=a.s.f.map(f=>f.charge),ev=until(a,s=>s.seams.length,(s,i)=>i===0?[beam,beam]:null)
  assert.deepEqual(ev.filter(e=>e.type==='draw').map(e=>e.by),[0,1]);assert.equal(ev.filter(e=>e.type==='seam-open').length,1)
  assert.ok(Math.abs(a.s.time-DRAW)<.12,String(a.s.time));assert.ok(Math.abs(a.s.seams[0].it.s.at[0])<8);assert.equal(a.s.beams.length,0)
  a.s.f.forEach((f,i)=>assert.ok(had[i]-f.charge<3e5,`${had[i]-f.charge}`))
})
test('a late answer meets the light closer to your own hands, and no answer is a hit',()=>{
  const at=late=>{const a=pair();until(a,s=>s.seams.length||s.time>1,(s,i)=>i===0?[beam,null]:i===late?[null,beam]:null);return a.s.seams[0]?.it.s.at[0]??null}
  const soon=at(8),later=at(38);assert.ok(soon!==null&&later!==null);assert.ok(later>soon+5,`${soon} ${later}`)
  const none=pair(),ev=until(none,()=>none.s.time>.8,(s,i)=>i===0?[beam,null]:null);assert.ok(ev.some(e=>e.type==='burn'&&e.by===0));assert.equal(none.s.seams.length,0)
  assert.deepEqual(between([0,0,0],[60,0,0],0).map(Math.round),[6,0,0]);assert.deepEqual(between([0,0,0],[60,0,0],1).map(Math.round),[30,0,0]);assert.ok(between([1,2,3],[1,2,3],.5).every(Number.isFinite))
})
test('every joule pushed is somebody\'s, and every joule comes home',()=>{
  const a=pair(),start=total(a.s);let off=0
  until(a,s=>s.time>9,(s,i)=>{off=Math.max(off,Math.abs(total(s)-start-(s.f.some(f=>f.act)?0:0)));return i===0?[beam,beam]:[{...rest,lean:1.2},{...rest,lean:.7}]})
  assert.ok(off<14e6*2+1,'refund and price pass through the hand');assert.ok(Math.abs(total(a.s)-start)<1,String(total(a.s)-start))
})
test('the harder lean drives it into the other, and that one is hurt and thrown',()=>{
  const a=pair(36);a.s.f[0].charge=4e7;const ev=until(a,s=>s.seams[0]?.gone,(s,i)=>i===0?[beam,beam]:[{...rest,lean:1.15},{...rest,lean:.5}]),e=ev.find(e=>/^seam-(reached|burst)/.test(e.type))
  assert.ok(e,ev.map(e=>e.type).join());assert.equal(e.by,0);const f=a.s.f[1];assert.ok(f.chips.length>8,String(f.chips.length));assert.ok(f.down>0);assert.ok(f.chips.length>a.s.f[0].chips.length)
})
test('whoever runs dry first has it run back to them, so a hard push is not always the wise one',()=>{
  const a=pair();until(a,s=>s.seams[0]?.gone,(s,i)=>i===0?[beam,beam]:[{...rest,lean:1.8},{...rest,lean:.7}]);assert.ok(a.s.f[0].chips.length>a.s.f[1].chips.length)
})
test('a friend who leans in turns a losing clash, and any number can lean',()=>{
  const run=helpers=>{const a=crowd([['A',[-40,150,0]],['B',[40,150,0]],...Array.from({length:helpers},(_,k)=>['A',[-44,150+(k+1)*6,(k%3-1)*8]])]);for(const f of a.s.f)f.charge=f.i<2?3e7:1.6e7
    let far=0;until(a,s=>s.seams[0]?.gone,(s,i)=>{if(s.seams[0]&&!s.seams[0].gone)far=s.seams[0].it.s.at[0];return s.f.map(f=>i===0&&f.i<2?beam:f.i<2?{...rest,lean:f.i?1.5:.8}:s.seams.length&&!f.seam?beam:{...rest,lean:1})})
    return {a,far}}
  const alone=run(0),helped=run(3);assert.ok(alone.far<-5,String(alone.far));assert.ok(helped.far>5,String(helped.far));assert.ok(helped.a.s.f[1].chips.length>helped.a.s.f[0].chips.length)
})
test('tipped the same way by both, it opens into the sky and nobody is hurt',()=>{
  const a=pair(),up={...rest,move:[0,1,0]},ev=until(a,s=>s.seams[0]?.gone,(s,i)=>i===0?[beam,beam]:[up,up]),e=ev.find(e=>e.type==='seam-away')
  assert.ok(ev.some(e=>e.type==='seam-together'));assert.ok(e,ev.map(e=>e.type).join());assert.equal(a.s.f[0].chips.length+a.s.f[1].chips.length,0);assert.equal(a.s.shocks.length,0)
})
test('letting go is always allowed, and a leaner who is struck lets go',()=>{
  const a=pair();until(a,s=>s.time>.8,(s,i)=>i===0?[beam,beam]:null);assert.ok(a.s.f[0].seam);a.step([{...rest,guard:true},null]);assert.equal(a.s.f[0].seam,null);assert.ok(a.s.f[1].seam)
  const b=pair();until(b,s=>s.time>.8,(s,i)=>i===0?[beam,beam]:null);b.throw(1,[0,0,40]);b.step(null);assert.equal(b.s.f[1].seam,null)
})
const met=(minds,gap=60)=>{const a=arena({seed:5,minds,whole:true});a.s.f.forEach((f,i)=>{f.x=[i?gap/2:-gap/2,150,0];f.charge=3e7});until(a,s=>s.f[0].seam&&s.f[1].seam,()=>[beam,beam],400);assert.ok(a.s.f[0].seam&&a.s.f[1].seam,'control: both are on it');return a}
test('a machine with nothing left lets go of a beam the other has already left, however much light they flew off with',()=>{
  const freed=light=>{const a=met([false,true]),[me,foe]=a.s.f;a.step([{...rest,lean:false},rest]);assert.equal(me.seam,null);me.x=[-30,60,120]
    for(let i=0;i<60;i++){me.charge=light;foe.charge=0;a.step([rest,null]);if(!foe.seam)return i}return 60}
  assert.ok(freed(0)<3,'control: with both dry it lets go');assert.ok(freed(4.8e6)<3,'it hangs there with empty hands')
})
test('nobody’s hands go onto a beam that everyone has left: a new beam goes at the other fighter',()=>{
  const a=met([false,false]),[me,foe]=a.s.f;a.step([{...rest,lean:false},{...rest,lean:false}]);assert.ok(!me.seam&&!foe.seam&&a.s.seams.some(q=>!q.gone),'control: it is still there, and nobody is on it')
  me.charge=foe.charge=3e7;a.step([beam,rest]);assert.equal(me.seam,null);assert.ok(me.draw,'the light gathers for a beam of its own')
  const b=met([false,false]),[m,f]=b.s.f;b.step([{...rest,lean:false},rest]);m.charge=3e7;b.step([beam,rest]);assert.ok(m.seam&&m.seam===f.seam,'control: one that is held can be joined again')
})
test('a hand is only ever on one clash: whoever is drawn into another lets go of the first',()=>{
  // Fighter 0 fires at 1, then joins a friend's clash while that light still flies. 1 is gathering when it arrives, so a second clash opens in those hands.
  const a=crowd([['A',[0,150,0]],['B',[100,150,0]],['A',[0,150,180]],['B',[40,150,180]]]);for(const f of a.s.f)f.charge=2e7;const start=total(a.s),on=()=>a.s.seams.map(q=>q.it.s.lean.some(l=>l.id===0&&l.on))
  let first=null;until(a,s=>s.seams.length>1,(s,i)=>{const joined=s.f[0].seam;first??=joined;return [i===0||s.seams.length&&!joined?beam:rest,i===36?beam:rest,i===0?beam:rest,i===0?beam:rest]},90)
  assert.equal(a.s.seams.length,2);assert.equal(first,a.s.seams[0],'it was on the friend’s clash');assert.equal(a.s.f[0].seam,a.s.seams[1]);assert.deepEqual(on(),[false,true],'which clashes its hand is on');assert.ok(Math.abs(total(a.s)-start)<1,String(total(a.s)-start))
  until(a,s=>!s.seams.length,()=>[rest,rest,rest,rest],2400);assert.equal(a.s.seams.length,0);assert.ok(Math.abs(total(a.s)-start)<1,'and every joule came home')
})
test('who leans stands still, and a wound from light is bounded',()=>{
  const a=pair();until(a,s=>s.seams.length,(s,i)=>i===0?[beam,beam]:null);const x=[...a.s.f[0].x];for(let i=0;i<60;i++)a.step([{...rest,move:[0,0,1],boost:true},rest]);assert.ok(Math.hypot(...a.s.f[0].x.map((v,k)=>v-x[k]))<9)
  assert.ok(wound(1e15,4.2e5)<=4.2e5);assert.equal(wound(0,4.2e5),0)
})
test('machines answer a beam, hold a clash, and end it more than one way',()=>{
  const ends={};let open=0;for(let seed=1;seed<=10;seed++){const a=arena({seed,minds:[true,true],whole:true});for(let i=0;i<120*40;i++){for(const f of a.s.f)if(i%240===0)f.charge=Math.max(f.charge,2.6e7);a.step();for(const e of a.s.events){if(e.type==='seam-open')open++;const m=/^seam-(reached|burst|away|fade)$/.exec(e.type);if(m)ends[m[1]]=(ends[m[1]]??0)+1;assert.ok(e.at.every(Number.isFinite))}}for(const f of a.s.f)assert.ok(f.charge>=0&&f.charge<=FULL&&f.x.every(Number.isFinite))}
  assert.ok(open>=8,String(open));assert.ok(Object.keys(ends).length>=2,JSON.stringify(ends))
})
test('the same seed gives the same clash, a new round starts with none, and bad hands do nothing',()=>{
  const go=()=>{const a=arena({seed:7,minds:[true,true],whole:true});for(let i=0;i<3000;i++)a.step();return a.print()};assert.equal(go(),go())
  const a=pair();for(const bad of [{lean:NaN},{lean:Infinity},{lean:'2'},{tilt:[NaN,0,0]},{tilt:'up'},{lean:-9},JSON.parse('{"__proto__":{"lean":2}}')])a.step([{...rest,...bad},{...rest,...bad}])
  until(a,s=>s.seams.length,(s,i)=>i===0?[beam,beam]:null);a.drop();assert.equal(a.s.seams.length,0);assert.equal(a.s.f[0].seam,null)
  assert.throws(()=>arena({whole:true,fighters:[{note:5},{}]}),/note/)
})
test('without the option nothing here exists',()=>{const a=arena({seed:5,minds:[true,true]});for(let i=0;i<600;i++)a.step();assert.equal(a.s.seams,undefined);assert.equal(a.s.atom,undefined);assert.deepEqual(a.look(),[])})
test('whoever is losing a clash is driven back by it, the winner holds their ground, and an even one moves nobody',()=>{ // seen on the page: the light came 24 m of the 34 and the loser had not moved
  const run=(l0,l1)=>{const a=pair(66);until(a,s=>s.seams.length,(s,i)=>i===0?[beam,beam]:null);const x=a.s.f.map(f=>[...f.x]);let back=[0,0];for(let i=0;i<360&&a.s.seams.some(q=>!q.gone);i++){a.step([{...rest,lean:l0},{...rest,lean:l1}]);back=a.s.f.map((f,k)=>(f.x[0]-x[k][0])*(k?1:-1))}return back}
  const [win,lose]=run(1.7,.2),even=run(1,1),turned=run(.2,1.7)
  assert.ok(lose>5&&lose<40,`driven back ${lose} m`);assert.ok(Math.abs(win)<2,`winner moved ${win} m`);assert.ok(even.every(v=>Math.abs(v)<2),String(even));assert.ok(turned[0]>5&&Math.abs(turned[1])<2,String(turned))
})
// Reemy: the beam drives you back, and the one at the bottom loses. So being driven is losing, and never a way out.
const clash=(gap,lean,has,more={},each=()=>{})=>{
  const a=arena({seed:5,minds:[false,false],whole:true,...more});a.s.f.forEach((f,i)=>{f.x=[i?gap/2:-gap/2,150,0];f.charge=has[i]})
  for(let i=0;i<3600;i++){a.step(i?[{...rest,lean:lean[0]},{...rest,lean:lean[1]}]:[beam,beam]);const q=a.s.seams[0];if(q?.gone)return {side:q.it.s.over.side,how:q.it.s.over.how,time:q.it.s.over.time};if(q)each(a,q)}
  return {side:null,how:'none',time:Infinity}
}
test('whoever loses a clash loses it whether or not the light drives them back, and no later than a third',()=>{
  let k=11;const r=()=>(k=(k*1103515245+12345)%2147483648)/2147483648;let ends=0
  for(let i=0;i<24;i++){ // every second one is between calm hands: those are the ones that last until the light arrives
    const gap=30+60*r(),any=[.2+1.5*r(),.2+1.5*r()],calm=[.45+.5*r(),.2+.2*r()],lean=i%2?any:i%4?calm:calm.reverse(),has=[1.6e7+2.4e7*r(),1.6e7+2.4e7*r()],still=clash(gap,lean,has,{seed:i+1,drive:0}),driven=clash(gap,lean,has,{seed:i+1}),what=`${gap.toFixed(0)} m, leans ${lean.map(v=>v.toFixed(2))}, ${has.map(v=>(v/1e6).toFixed(0))} MJ`
    assert.notEqual(still.how,'none',what);assert.equal(driven.side,still.side,what);assert.ok(driven.time<still.time*1.34,`${what}: ${still.time} ${driven.time}`);if(still.how==='reached')ends++
  }
  assert.ok(ends>3,`${ends} of them ended with the light in somebody’s hands`)
})
test('the light always gains on the one it drives',()=>{
  let told=0,shut=Infinity;for(const [gap,lean] of [[36,[.53,.3]],[67,[.2,.62]],[60,[1.6,.3]]]){shut=Infinity
    clash(gap,lean,[3.3e7,3.3e7],{},(a,q)=>{
      const k=lean[0]>lean[1]?1:0,f=a.s.f[k],way=k?1:-1,comes=q.it.s.v[0]*way,goes=f.v[0]*way,left=Math.abs(f.x[0]-q.it.s.at[0]);if(q.it.s.time<1||comes<1)return
      told++;assert.ok(goes<comes,`${goes} m/s back, and the light at ${comes}`);assert.ok(left<shut+1e-6,`${left} m left, it was ${shut}`);shut=left})}
  assert.ok(told>400,String(told))
})
test('with a wall behind you there is nowhere to go, and the light is there sooner',()=>{
  const open=clash(44,[1,.3],[3.3e7,3.3e7]);let laid=false
  const walled=clash(44,[1,.3],[3.3e7,3.3e7],{},a=>{if(laid)return;laid=true;const g=a.s.grid,x=a.s.f[1].x;for(let dx=3;dx<14;dx+=2)for(let dy=-14;dy<=14;dy+=2)for(let dz=-14;dz<=14;dz+=2){const i=Math.floor((x[0]+dx)/2+g.X/2)+g.X*(Math.floor((x[2]+dz)/2+g.Z/2)+g.Z*Math.floor((x[1]+dy)/2));if(i>=0&&i<g.cells.length)g.cells[i]=1}})
  assert.equal(open.how,'reached');assert.equal(open.side,1);assert.equal(walled.side,1);assert.ok(walled.time<open.time*.95,`${open.time} ${walled.time}`)
})

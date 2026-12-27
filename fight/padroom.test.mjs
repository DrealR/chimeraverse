// The real fight page on a stand-in browser, with a simulated controller and nothing else in anybody's hands.
// Every move of the check is pressed the way a person would press it, and only the fight itself can say that it happened.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {MOVES,buttonsOf,AT,COUNT,SETS} from './padmap.mjs'
import {STEPS,makeCheck} from './padcheck.mjs'
const here=existsSync(new URL('./play.mjs',import.meta.url))&&existsSync(new URL('./fakepage.mjs',import.meta.url)),{openPage}=here?await import('./fakepage.mjs'):{}
const PADS={'the order of the rules':{id:'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',mapping:'standard'},'the order of the cable':{id:'054c-0ce6-DualSense Wireless Controller',mapping:''}}
// The cable's own order: square, cross, circle, triangle, then the rest; triggers are also axes and the arrows are one axis or buttons.
const CABLE={0:1,1:2,2:0,3:3,4:4,5:5,6:6,7:7,8:8,9:9,10:10,11:11,17:13}
const HAT={12:-1,15:-1+4/7,13:-1+8/7,14:-1+12/7}
function pad(kind,on=[],axes=[0,0,0,0]){
  const p=PADS[kind];if(p.mapping)return {connected:true,index:0,timestamp:0,...p,axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:on.includes(i),value:+on.includes(i)}))}
  const down=new Set(on.map(i=>CABLE[i]).filter(i=>i!==undefined)),hat=on.find(i=>i in HAT);return {connected:true,index:0,timestamp:0,...p,axes:[axes[0],axes[1],axes[2],on.includes(6)?1:-1,on.includes(7)?1:-1,axes[3],0,0,0,hat===undefined?9/7:HAT[hat]],buttons:Array.from({length:14},(_,i)=>({pressed:down.has(i),value:+down.has(i)}))}
}
let n=0
async function open(kind,search=''){
  const page=openPage({search,touch:false,wide:1280,tall:720});let held=pad(kind);globalThis.navigator.getGamepads=()=>[held];await import('./play.mjs?padroom='+n++);const g=globalThis.chimera
  const run=(k,on=[],axes=[0,0,0,0],each=()=>{})=>{held=pad(kind,on,axes);for(let i=0;i<k;i++){if(!(i&1))g.pad();g.one(1/120);each(!(i&1))}} // sixty pictures a second, two steps of the law in each
  g.open();run(4);for(let i=0;i<900&&g.arena.s.phase!=='fight';i++)run(1);run(2,[2]);run(4);return {page,g,run}
}
const LONG=new Set(['grab','beam','call','ask','pull','push','bear','mend','guard','charge','boost','rise','drop','small','big'])
for(const [kind,slow] of [...Object.keys(PADS).map(k=>[k,1]),[Object.keys(PADS)[0],2.3]])test(`every move is done with a controller alone, buttons in ${kind}${slow>1?', in the slow practice':''}`,{skip:!here&&'it needs the fight around it'},async()=>{
  const {page,g,run:run_}=await open(kind),run=(k,...a)=>run_(k>12?Math.round(k*slow/2)*2:k,...a);try{
    if(slow>1){g.padroom.clock.start();run_(240);assert.equal(g.padroom.clock.pace,.45)}
    const s=()=>g.arena.s,me=()=>s().f[g.me],foe=()=>s().f[1-g.me],full=s().f.map(f=>[...f.armour.cells]),failed=[]
    const put=how=>{s().minds[foe().i]=false;if(how!=='as it is')g.arena.arms()?.settle?.();for(const f of s().f){f.charge=4e7;f.down=0;f.v=[0,0,0];if(how==='as it is')continue;f.p=[0,0,0];full[f.i].forEach((v,i)=>{f.armour.cells[i]=v})}if(how==='as it is')return;const d={far:42,spent:42,near:8,close:5}[how];me().x=[-d/2,96,0];foe().x=[d/2,96,0];if(how==='spent')me().charge=1.2e7}
    const c=makeCheck({soon:g.padroom.soon})
    while(!c.over){
      const q=c.step
      if(q.page||q.id==='view'||q.fights){c.skip();continue} // a parry needs somebody who strikes: the test below
      for(let i=0;i<SETS.length&&!['stick','eyes'].includes(q.press)&&q.id!=='slam'&&!buttonsOf(q.press).length;i++){run(4,[AT.l2,AT.right]);run(4)}
      put(q.set);run(q.set==='as it is'?2:20)
      const stick=q.press==='stick',eyes=q.press==='eyes',on=stick||eyes?[]:q.id==='slam'?[AT.r2,AT.triangle]:buttonsOf(q.press),axes=stick||q.leans?[0,-1,0,0]:eyes?[0,0,1,0]:[0,0,0,0]
      const shot=()=>{const b=f=>({size:f.bulk?.at??1,x:[...f.x],v:[...f.v],guard:f.guard,bear:f.bear,hold:!!f.hold,mending:!!f.mending});return {f:b(me()),o:b(foe()),yaw:g.shot?.yaw??0,camera:'',page:null,trip:!!g.trip,cruise:60}},look=pic=>{if(pic&&!stick&&!eyes&&g.padroom.asked.length)c.pressed([...g.padroom.asked],0);c.saw(shot(),s().events.filter(e=>e.by===g.me).map(e=>e.type),0)}
      if(q.id==='slam')for(let i=0;i<120*slow&&!me().hold;i+=2)run(2,[AT.r2]);else if(on.length>1)run(4,[on[0]]);if(q.id==='windup')run(260,[AT.l2]);if(q.leans)run(4,[],axes);look();if(stick||eyes)c.pressed([q.press],0)
      if(q.press==='ask'&&slow>1){c.skip();continue} // that arrow is the speed there
      const time=q.id==='wind'?90:stick||eyes||LONG.has(q.id)?140:q.id==='let'?12:10;let ok=()=>c.ticked||c.over
      for(let i=0;i<(time>12?time*slow:time)&&!ok();i+=2)run(2,on,axes,look);for(let i=0;i<300*slow&&!ok();i+=2)run(2,[],q.leans?axes:[0,0,0,0],look)
      if(!ok()){failed.push(q.id);c.skip()}else{for(let i=0;i<100&&c.ticked;i++)c.tick(1/60)}
      run(q.id==='let'?40:80)
    }
    assert.deepEqual(failed,[]);if(g.arena.force)assert.deepEqual(g.padroom.soon,[])
  }finally{page.close()}
})
test('while a page lies over the fight the fight stands still, and a browser that shows no page builds nothing',{skip:!here&&'it needs the fight around it'},async()=>{
  const {page,g,run}=await open('the order of the rules');try{assert.equal(g.padroom.using,true);assert.equal(g.padroom.held,false);assert.equal(g.padroom.open('menu'),false,'the stand-in page has nowhere to put it');run(3);assert.equal(g.padroom.page,null)}finally{page.close()}
})
test('a move that is reserved does no harm before it comes',{skip:!here&&'it needs the fight around it'},async()=>{
  const {page,g,run}=await open('the order of the rules');try{for(const m of MOVES.filter(m=>m?.soon&&g.padroom.soon.includes(m.id))){g.arena.s.minds[1-g.me]=false;const f=g.arena.s.f[g.me];run(20);const before=g.arena.s.f.length,charge=f.charge;const l=buttonsOf(m.id);if(!l.length)continue;run(4,l);run(4);assert.equal(g.arena.s.f.length,before);assert.ok(f.charge>=charge-1e6,m.id);assert.ok(!f.act,m.id)}}finally{page.close()}
})
test('the practice clock slows both bodies and the world, the arrows change it, and nothing outside practice does',{skip:!here&&'it needs the fight around it'},async()=>{
  const {page,g,run}=await open('the order of the rules');try{
    const cells=g.arena.s.f.map(f=>[...f.armour.cells]),calm=()=>{g.arena.s.minds[1-g.me]=false;for(const f of g.arena.s.f){f.v=[0,0,0];cells[f.i].forEach((v,i)=>{f.armour.cells[i]=v})}} // a hard blow slows the world by itself, so nobody hits anybody here
    const time=n=>{calm();run(120);const t=g.arena.s.time;run(n);return g.arena.s.time-t},full=time(240);run(6,[AT.down]);run(120);assert.equal(g.padroom.clock.pace,1,'the arrow is no speed outside practice')
    g.padroom.clock.start();run(240);assert.equal(g.padroom.clock.pace,.45);const slow=time(240)/full;assert.ok(Math.abs(slow-.45)<.03,'the law goes as slow as it says, not '+slow);run(6,[AT.up]);assert.equal(g.padroom.clock.goal,.6);for(let i=0;i<2;i++){run(6,[AT.down]);run(4)}assert.equal(g.padroom.clock.goal,.35);assert.ok(!g.arena.s.f[g.me].act,'and it calls for no light')
    g.padroom.clock.stop();run(240);assert.equal(g.padroom.clock.pace,1)
  }finally{page.close()}
})
test('anybody may ask for the sign of a move, and which button started the one that is running',{skip:!here&&'it needs the fight around it'},async()=>{
  const {page,g,run}=await open('the order of the rules');try{
    g.arena.s.minds[1-g.me]=false;const mark=g.padroom.mark;run(200);assert.equal(mark(),null,'nothing runs');assert.equal(mark('beam').text,'R1');assert.equal(mark('charge').text,'L2');assert.ok(Object.isFrozen(mark('beam'))&&Object.isFrozen(g.padroom.names));assert.equal(g.padroom.names.heavy,'Heavy attack')
    run(4,[],[0,-1,0,0]);run(6,[AT.l3],[0,-1,0,0]);run(60,[],[0,-1,0,0]);const m=mark();assert.equal(m.id,'boost');assert.equal(m.text,'L3');assert.equal(m.held,true,'the stick holds it');run(200);assert.equal(mark(),null)
    run(8,[AT.l1]);assert.equal(mark().id,'guard');run(8);run(8,[AT.l2]);assert.equal(mark().id,'charge');run(200)
  }finally{page.close()}
})
test('in the open world a blast goes where you look, with nobody there as well',{skip:!here&&'it needs the fight around it'},async()=>{
  // Earlier the law had nobody for a beam to go to before a fight, so the press was answered with "Nobody to aim at". Since then a beam that is
  // poured goes where you look (the law says so by taking the job `beam` by name), and that sentence would be wrong. A version with the old law keeps it.
  const {page,g,run}=await open('the order of the rules','?open');try{
    if(!g.arena.s.climb)return // a world where the fight begins by itself
    const s=()=>g.arena.s,me=()=>s().f[g.me],said=()=>globalThis.document.getElementById('caption').textContent,went=[],shoot=()=>{went.length=0;me().charge=4e7;run(70,[AT.r1],[0,0,0,0],()=>went.push(...s().events.filter(e=>e.by===g.me).map(e=>e.type)));run(10)},free=(g.arena.takes??[]).includes('beam')
    run(150,[AT.down]);run(60);assert.equal(s().climb.mood,'calm');assert.ok(me().target<0||s().climb,'nobody fights');shoot();assert.equal(went.includes('beam'),free,went.join(' '));assert.equal(/^Nobody to aim at/.test(said()),!free,said())
    run(120,[AT.right]);run(30);assert.equal(s().climb.mood,'fight');s().minds[1-g.me]=false;shoot();assert.ok(went.includes('beam'),went.join(' '))
    me().charge=0;run(60,[AT.l2]);assert.ok(me().charge>1e6);run(20,[AT.l1]);assert.ok(me().guard>=0)
  }finally{page.close()}
})
test('a page that was loaded again asks for a press for a few seconds, says when it is not in front, and is quiet after the first one',{skip:!here&&'it needs the fight around it'},async()=>{
  const page=openPage({search:'?open',touch:false,wide:1280,tall:720});let list=[];globalThis.navigator.getGamepads=()=>list
  try{
    await import('./play.mjs?padroom='+n++);const g=globalThis.chimera,doc=globalThis.document,line=()=>g.padroom.calling,pics=k=>{for(let i=0;i<k;i++){g.pad();g.one(1/60)}};if(!g.arena.s.climb)return
    pics(5);assert.equal(line(),'Press any button on your controller');const seen=doc.hasFocus;doc.hasFocus=()=>false;pics(2);assert.equal(line(),'Click the game first. Press any button on your controller');doc.hasFocus=()=>true
    pics(2);assert.equal(line(),'Press any button on your controller');pics(300);assert.equal(line(),'Press any button on your controller');pics(90);assert.equal(line(),'','after a few seconds it is gone by itself');doc.hasFocus=()=>false;pics(2);doc.hasFocus=()=>true;pics(2);assert.equal(line(),'Press any button on your controller','and somebody who comes back is asked again');list=[pad('the order of the rules',[AT.cross])];pics(3);assert.equal(line(),'');list=[pad('the order of the rules')];pics(20);assert.equal(line(),'');assert.ok(g.padroom.using);doc.hasFocus=seen
  }finally{page.close()}
})
test('a block stays up for as long as it is held, and is down when it is let go',{skip:!here&&'it needs the fight around it'},async()=>{
  const {page,g,run}=await open('the order of the rules');try{
    const s=g.arena.s,me=()=>s.f[g.me];s.minds[1-g.me]=false;run(30);let low=0
    run(480,[AT.l1],[0,0,0,0],()=>{if(me().guard<0)low++});assert.equal(low,0,'it fell by itself');assert.ok(me().guard>3.9);run(16);assert.ok(me().guard<0)
  }finally{page.close()}
})
test('in the law: a block three seconds old takes the blow softly and is no parry, and the hands of the machine still tire',{skip:!here&&'it needs the fight around it'},async()=>{
  const {arena}=await import('./arena.mjs'),far=[[0,0,0],[1,0,.12]],blow=(wait,on)=>{
    const a=arena({seed:5,minds:[false,false]}),said=[],s=a.s;for(let i=0;i<600&&s.phase!=='fight';i++)a.step([null,null])
    const here=()=>{for(const [i,x] of [[0,-6],[1,6]]){const f=s.f[i];f.x=[x,110,0];f.p=[0,0,0];f.v=[0,0,0]}};here()
    for(let i=0;i<wait*120;i++){a.step([{},{guard:on}]);here()}
    const up=s.f[1].guard;for(let i=0;i<150;i++){a.step([i===0?{stroke:far}:{},{guard:on}]);said.push(...s.events.map(e=>e.type))}return {up,said}}
  const held=blow(3,true),bare=blow(3,false)
  assert.ok(held.up>2.9,`${held.up} s`);assert.ok(held.said.includes('soak'),held.said.join());assert.ok(!held.said.includes('spring')&&!held.said.includes('hit'))
  assert.ok(bare.said.includes('hit'),bare.said.join())
  const m=arena({seed:5,minds:[true,true]});let oldest=0;for(let i=0;i<6000;i++){m.step();for(const f of m.s.f)oldest=Math.max(oldest,f.guard)}
  assert.ok(oldest>0&&oldest<1.2,`${oldest} s`)
})

// ---- the hand, and what comes out of L2
async function pair(){
  const {page,g,run}=await open('the order of the rules'),s=()=>g.arena.s,me=()=>s().f[g.me],foe=()=>s().f[1-g.me],full=s().f.map(f=>[...f.armour.cells]),said=[],each=()=>said.push(...s().events.filter(e=>e.by===g.me).map(e=>e.type))
  const put=(d,y=96)=>{s().minds[foe().i]=false;g.arena.arms()?.settle?.();run(30);for(const f of s().f){f.charge=4e7;f.down=0;f.v=[0,0,0];f.p=[0,0,0];full[f.i].forEach((v,i)=>{f.armour.cells[i]=v})}me().x=[-d/2,y,0];foe().x=[d/2,y,0];run(20);said.length=0}
  const take=()=>{let n=0;while(!me().hold&&n<240){run(2,[AT.r2],[0,0,0,0],each);n+=2}assert.ok(me().hold,'they are in your hands');return n/120}
  return {page,g,run:(k,on,axes)=>run(k,on,axes,each),s,me,foe,put,take,said,caption:()=>globalThis.document.getElementById('caption').textContent}
}
test('R2 is the hand: the press takes them, down holds on, and letting go throws them where you lean',{skip:!here&&'it needs the fight around it'},async()=>{
  const q=await pair(),{run,me,foe,put,take,said}=q;try{
    put(5);const t=take();assert.ok(t<.35,`${t} s to the hold`);run(120,[AT.r2]);assert.ok(me().hold,'a second later too');assert.ok(!said.includes('fling'));run(8,[AT.r2],[1,0,0,0]);const from=[...foe().x];run(4);assert.ok(said.includes('fling'),said.join(' '));assert.ok(!me().hold);run(20);const right=foe().x.map((v,i)=>v-from[i])
    put(5);take();run(60,[AT.r2]);run(8,[AT.r2],[-1,0,0,0]);const was=[...foe().x];run(4);run(20);const left=foe().x.map((v,i)=>v-was[i]);assert.ok(right.reduce((a,v,i)=>a+v*left[i],0)<0,'the other way is the other way')
    put(5);run(6,[AT.r2]);run(60);assert.ok(said.includes('grab')&&said.includes('fling'),'a tap is both in one: '+said.join(' '))
    put(42);run(6,[AT.r2]);run(100);assert.ok(said.includes('grab')&&said.includes('fling'),'from farther off you go there first: '+said.join(' '))
    put(150);run(30,[AT.r2]);run(60);assert.ok(!said.includes('grab')&&!said.includes('fling'));assert.match(q.caption(),/^[A-Z][\w’' -]* is \d+ m away\. Grab reaches 135 m\.$/,'and out of reach it is said with name and distance')
  }finally{q.page.close()}
})
test('with somebody in your hands Square hits them, Triangle slams them down and Cross leaps with them',{skip:!here&&'it needs the fight around it'},async()=>{
  const q=await pair(),{run,me,foe,put,take,said}=q;try{
    put(5);take();run(30,[AT.r2]);const armour=()=>foe().armour.cells.reduce((a,v)=>a+v,0),before=armour();run(8,[AT.r2,AT.square]);run(60,[AT.r2]);assert.ok(said.includes('swing')&&said.includes('hit'),said.join(' '));assert.ok(!said.includes('fling'),'a hit is no throw');assert.ok(armour()<before);assert.ok(me().hold,'and you still have them')
    put(5,60);take();run(30,[AT.r2]);const y=foe().x[1];run(8,[AT.r2,AT.triangle]);run(30,[AT.r2]);assert.ok(said.includes('fling'),said.join(' '));assert.ok(foe().x[1]<y-6,`${y} to ${foe().x[1]}`);assert.ok(!me().hold)
    put(5);take();run(30,[AT.r2]);const a=me().x[1],b=foe().x[1];run(8,[AT.r2,AT.cross]);run(50,[AT.r2]);assert.ok(me().hold,'still held');assert.ok(me().x[1]>a+6&&foe().x[1]>b+6,`${a} to ${me().x[1]}, ${b} to ${foe().x[1]}`)
  }finally{q.page.close()}
})
test('L2 and R2 is the long hand: it pulls while it is down and pushes them off when you let go',{skip:!here&&'it needs the fight around it'},async()=>{
  const q=await pair(),{g,run,me,foe,put,said}=q;try{
    if(g.padroom.soon.includes('pull'))return // a version whose law has no hand at a distance yet
    const gap=()=>Math.hypot(...foe().x.map((v,i)=>v-me().x[i]));put(60);run(10,[AT.l2]);const far=gap();run(50,[AT.l2,AT.r2]);assert.ok(gap()<far-4,`${far} to ${gap()}`);assert.ok(said.some(e=>/pull/.test(e)),said.join(' '));assert.ok(!said.some(e=>/push/.test(e)));assert.ok(!said.includes('reach')&&!said.includes('grab'),'the short hand stays still')
    run(4,[AT.l2]);run(40);assert.ok(said.some(e=>/push/.test(e)),said.join(' '))
  }finally{q.page.close()}
})
test('L2 and an arrow is the next three powers: the names change, the buttons stay, and the three before come back',{skip:!here&&'it needs the fight around it'},async()=>{
  const q=await pair(),{g,run,put,said}=q;try{
    const words=()=>g.padroom.player(1).hints.slice(0,3).map(h=>h.word),turn=b=>{run(6,[AT.l2]);run(6,[AT.l2,b]);run(60,[AT.l2])};put(42);run(20,[AT.l2]);assert.deepEqual(words(),['Throw the city','Gravity well','Step behind them']);turn(AT.right);const second=words();assert.equal(new Set([...second,'Throw the city','Gravity well','Step behind them']).size,6,second.join());assert.match(q.caption(),/^Your powers now: /)
    assert.ok(!g.arena.s.f[g.me].act,'and the arrow asks nobody to become one');run(6,[AT.l2,AT.triangle]);run(20);assert.ok(!said.includes('well'),'the button is another power now');turn(AT.left);assert.deepEqual(words(),['Throw the city','Gravity well','Step behind them']);run(20);run(6,[AT.l2]);run(6,[AT.l2,AT.triangle]);run(20);assert.ok(said.includes('well'),said.join(' '))
  }finally{q.page.close()}
})
test('a block and the hand together never throw your blade, and L2 with the arrow up still does',{skip:!here&&'it needs the fight around it'},async()=>{
  const q=await pair(),{g,run,me,put,said}=q;try{
    if(!g.arena.arms?.())return
    put(5);run(20,[AT.l1]);run(20,[AT.l1,AT.r2]);run(20,[AT.r2]);assert.ok(!said.includes('saber-out'),said.join(' '));run(60);put(42);run(6,[AT.l2]);run(12,[AT.l2,AT.up]);run(40);assert.ok(said.includes('saber-out'),said.join(' '))
  }finally{q.page.close()}
})

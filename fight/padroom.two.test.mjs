// Two people with a controller each on one screen, on a stand-in browser. The second one has every move the first has, and neither presses for the other.
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {buttonsOf,AT,COUNT,SETS,LAYOUT,holding,wear} from './padmap.mjs'
import {makeCheck} from './padcheck.mjs'
const here=existsSync(new URL('./play.mjs',import.meta.url))&&existsSync(new URL('./fakepage.mjs',import.meta.url)),{openPage}=here?await import('./fakepage.mjs'):{}
const ID='DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)',NONE=[0,0,0,0],UP=[0,-1,0,0]
const pad=(index,on=[],axes=NONE,felt=null)=>({connected:true,index,timestamp:0,id:ID,mapping:'standard',axes,buttons:Array.from({length:COUNT},(_,i)=>({pressed:on.includes(i),value:+on.includes(i)})),vibrationActuator:felt&&{effects:['dual-rumble'],playEffect:async(_,o)=>{felt.push(o)},reset:async()=>{}}})
let n=0
// at: where the browser lists each of them, or -1 for gone. now: what each has in hand.
async function open(){
  const page=openPage({touch:false,wide:1280,tall:720}),at=[0,1],now=[[[],NONE],[[],NONE]],felt=[[],[]]
  globalThis.navigator.getGamepads=()=>{const l=[null,null,null,null];at.forEach((i,k)=>{if(i>=0)l[i]=pad(i,...now[k],felt[k])});return l}
  await import('./play.mjs?two='+n++);const g=globalThis.chimera
  const run=(k,a=[],b=[],each=()=>{})=>{now[0]=[a[0]??[],a[1]??NONE];now[1]=[b[0]??[],b[1]??NONE];for(let i=0;i<k;i++){if(g.padroom.player(2))g.arena.s.minds.fill(false);if(!(i&1))g.pad();g.one(1/120);each(!(i&1))}} // whoever lets go for long is flown by a mind again, and here nobody but the two presses anything
  g.open();run(4);for(let i=0;i<900&&g.arena.s.phase!=='fight';i++)run(1);run(2,[[AT.square]]);run(8);run(4,[],[[AT.cross]]);run(8)
  const s=g.arena.s,one=()=>g.arena.s.f[g.me],two=()=>g.arena.s.f[g.padroom.player(2).body],cells=s.f.map(f=>[...f.armour.cells])
  const stand=(far=42)=>{g.arena.arms()?.settle?.();for(const f of g.arena.s.f){g.arena.s.minds[f.i]=false;f.charge=4e7;f.down=0;f.v=[0,0,0];f.p=[0,0,0];cells[f.i].forEach((v,i)=>{f.armour.cells[i]=v});f.x=[f.i===g.me?far/2:-far/2,96,0]}}
  return {page,g,run,at,one,two,stand,felt}
}
const skip=!here&&'it needs the fight around it',LONG=new Set(['grab','beam','call','ask','pull','push','bear','mend','guard','charge','boost','rise','drop','small','big'])
for(const slow of [1,2.3])test(`the second player does every move with their own controller${slow>1?', in the slow practice too':''}`,{skip},async()=>{
  const {page,g,run:run_,two,one}=await open(),run=(k,on=[],axes=NONE,each)=>run_(k>12?Math.round(k*slow/2)*2:k,[],[on,axes],each);try{
    assert.deepEqual(g.padroom.players,[1,2]);const me2=g.padroom.player(2);assert.notEqual(me2.body,g.me);if(slow>1){g.padroom.clock.start();run_(240)}
    const s=()=>g.arena.s,full=s().f.map(f=>[...f.armour.cells]),failed=[],still=[]
    const put=how=>{s().minds[g.me]=s().minds[me2.body]=false;if(how!=='as it is')g.arena.arms()?.settle?.();for(const f of s().f){f.charge=4e7;f.down=0;f.v=[0,0,0];if(how==='as it is')continue;f.p=[0,0,0];full[f.i].forEach((v,i)=>{f.armour.cells[i]=v})}if(how==='as it is')return;const d={far:42,spent:42,near:8,close:5}[how];two().x=[-d/2,96,0];one().x=[d/2,96,0];if(how==='spent')two().charge=1.2e7}
    let three=0;const c=makeCheck({soon:g.padroom.soon})
    while(!c.over){
      const q=c.step;if(q.page||q.id==='view'||q.fights||q.press==='eyes'){c.skip();continue} // one picture, one camera: the eyes of the second player come with a picture of their own
      for(const to=SETS.findIndex(l=>l.includes(q.press));to>=0&&three!==to;three=(three+1)%SETS.length){run(4,[AT.l2,AT.right]);run(4)}
      put(q.set);run(q.set==='as it is'?2:20)
      const theirs=wear(holding(LAYOUT,SETS[three])),stick=q.press==='stick',on=stick?[]:q.id==='slam'?[AT.r2,AT.triangle]:buttonsOf(q.press),axes=stick||q.leans?UP:NONE,b=f=>({size:f.bulk?.at??1,x:[...f.x],v:[...f.v],guard:f.guard,bear:f.bear,hold:!!f.hold,mending:!!f.mending})
      wear(theirs) // their buttons are read from their own three, the first player's stay as they are
      const look=pic=>{if(pic&&!stick&&me2.asked.length)c.pressed([...me2.asked],0);c.saw({f:b(two()),o:b(one()),yaw:0,camera:'',page:null,trip:!!g.trip,cruise:60},s().events.filter(e=>e.by===me2.body).map(e=>e.type),0);for(const e of s().events)if(e.by===g.me&&/^(swing|draw|beam|grab|step|let|call)$/.test(e.type))still.push(q.id+': '+e.type)}
      if(q.id==='slam')for(let i=0;i<120*slow&&!two().hold;i+=2)run(2,[AT.r2]);else if(on.length>1)run(4,[on[0]]);if(q.id==='windup')run(260,[AT.l2]);if(q.leans)run(4,[],axes);look();if(stick)c.pressed([q.press],0);if(q.press==='ask'&&slow>1){c.skip();continue}
      const time=q.id==='wind'?90:stick||LONG.has(q.id)?140:q.id==='let'?12:10,ok=()=>c.ticked||c.over
      for(let i=0;i<(time>12?time*slow:time)&&!ok();i+=2)run(2,on,axes,look);for(let i=0;i<300*slow&&!ok();i+=2)run(2,[],q.leans?axes:NONE,look)
      if(!ok()){failed.push(q.id);c.skip()}else for(let i=0;i<100&&c.ticked;i++)c.tick(1/60)
      run(q.id==='let'?40:80)
    }
    assert.deepEqual(failed,[]);assert.deepEqual(still,[],'and the first player did none of it')
  }finally{page.close()}
})
test('L3 with the stick pushed is a burst for the second player too, X only rises, and the first one stays where they are',{skip},async()=>{
  const {page,g,run,one,two,stand}=await open();try{
    stand();run(20);const speed=f=>Math.hypot(...f.v);run(40,[],[[],UP]);const slow=speed(two());run(6,[],[[AT.l3],UP]);run(50,[],[[],UP]);assert.ok(speed(two())>slow*1.5,`${slow} then ${speed(two())}`);assert.ok(speed(one())<15);assert.equal(g.padroom.player(2).mark().id,'boost');assert.equal(g.padroom.player(1).mark(),null)
    run(200);stand();run(20);const y=two().x[1];run(60,[],[[AT.cross]]);assert.ok(two().x[1]>y+4);assert.ok(Math.abs(one().x[1]-96)<4)
    run(100);stand();run(20);run(30,[],[[AT.l3]]);assert.ok(speed(two())<15,'in the middle of the stick it does nothing')
  }finally{page.close()}
})
test('each has a lock of their own, and the two flies at once with both sticks in use',{skip},async()=>{
  const {page,g,run,one,two,stand}=await open();try{
    const lock=()=>[1,2].map(n=>g.padroom.player(n).locked);stand();run(10);assert.deepEqual(lock(),[false,false]);run(6,[],[[AT.r3]]);run(6);assert.deepEqual(lock(),[false,true]);run(6,[[AT.r3]]);run(6);assert.deepEqual(lock(),[true,true]);run(6,[],[[AT.r3]]);run(6);assert.deepEqual(lock(),[true,false])
    // Each picture turns while they fly, so right is asked anew at every step, in the picture of the one who flies.
    stand();run(20);const eye=n=>(n===2?globalThis.chimeraViews?.shot(2):null)??g.shot,off=[0,0],way=[0,0],last=[[...one().x],[...two().x]];run(60,[[],[1,0,0,0]],[[],[-1,0,0,0]],()=>[one(),two()].forEach((f,i)=>{const a=eye(i+1)?.yaw??0,d=f.x.map((v,k)=>v-last[i][k]);last[i]=[...f.x];way[i]+=d[0]*Math.cos(a)+d[2]*Math.sin(a);off[i]+=Math.hypot(...d)}));assert.ok(off[0]>5&&off[1]>5);assert.ok(way[0]>off[0]*.6&&way[1]<-off[1]*.6,`each goes where their own stick points: ${way.map(v=>v.toFixed(1))} of ${off.map(v=>v.toFixed(1))}`)
  }finally{page.close()}
})
test('the hints of each are what each can do now, with their own name',{skip},async()=>{
  const {page,g,run,two,stand}=await open();try{
    stand();run(60);const words=n=>g.padroom.player(n).hints.map(h=>h.word).join();assert.ok(words(1)&&words(2));const one_=words(1);two().charge=0;run(40);assert.notEqual(words(2),one_,'an empty one is told another thing');assert.ok(words(2).length);assert.equal(words(1),one_)
    stand();run(60,[],[[AT.l2]]);assert.equal(g.padroom.player(2).second,true);assert.equal(g.padroom.player(1).second,false);assert.notEqual(g.padroom.player(1).name,g.padroom.player(2).name);assert.equal(g.padroom.player(3),null)
  }finally{page.close()}
})
test('each has three powers of their own under L2 and a hand of their own, and neither turns or opens the other one\'s',{skip},async()=>{
  const {page,g,run,one,two,stand}=await open();try{
    const three=n=>g.padroom.player(n).hints.slice(0,3).map(h=>h.word).join(),first='Throw the city,Gravity well,Step behind them';stand();run(40,[[AT.l2]],[[AT.l2]]);assert.deepEqual([three(1),three(2)],[first,first])
    run(6,[[AT.l2]],[[AT.l2,AT.right]]);run(60,[[AT.l2]],[[AT.l2]]);assert.equal(three(1),first,'the first player keeps theirs');/* the stand-in page refuses any sentence with 'undefined' in it, so the signs in theirs are right too */assert.notEqual(three(2),first);run(6,[[AT.l2]],[[AT.l2,AT.left]]);run(60,[[AT.l2]],[[AT.l2]]);assert.equal(three(2),first)
    stand(5);run(20);const said=[];for(let i=0;i<120&&!two().hold;i++)run(2,[],[[AT.r2]]);assert.ok(two().hold&&!one().hold);run(40,[[],[1,0,0,0]],[[AT.r2]]);assert.ok(two().hold,'nobody else lets go for them');run(30,[],[[],NONE],()=>said.push(...g.arena.s.events.filter(e=>e.by===g.padroom.player(2).body).map(e=>e.type)));assert.ok(said.includes('fling'),said.join(' '))
  }finally{page.close()}
})
test('a second controller that drops out in the middle of a round leaves its body to its owner, wherever it comes back',{skip},async()=>{
  for(const back of [1,2]){const {page,g,run,at,two,one,stand}=await open();try{
    stand();run(20);const body=g.padroom.player(2).body;at[1]=-1;run(120);assert.equal(g.padroom.player(2).lost,true);assert.equal(g.padroom.player(2).body,body);assert.equal(g.padroom.player(1).lost,false);assert.ok(Math.hypot(...two().v)<20,'nobody flies it meanwhile')
    run(30,[[AT.cross]]);assert.equal(g.padroom.player(2).lost,true,'the first player pressing brings nobody back');at[1]=back;run(60);assert.equal(g.padroom.player(2).lost,true,'lying there is not enough');run(6,[],[[AT.circle]]);run(10);assert.equal(g.padroom.player(2).lost,false);assert.equal(g.padroom.player(2).body,body);assert.deepEqual(g.padroom.players,[1,2])
    stand();run(20);const y=two().x[1],y1=one().x[1];run(60,[],[[AT.cross]]);assert.ok(two().x[1]>y+4,'and it flies again');assert.ok(Math.abs(one().x[1]-y1)<4)
  }finally{page.close()}}
})
test('when the first controller drops out the second stays the second, and the first comes back as the first',{skip},async()=>{
  for(const back of [0,3]){const {page,g,run,at,two,one,stand}=await open();try{
    const me=g.me,body=g.padroom.player(2).body;stand();run(20);at[0]=-1;run(20);assert.equal(g.padroom.player(1).lost,true);run(40,[],[[AT.cross]]);assert.equal(g.padroom.player(2).body,body,'the second player pressing takes nothing over');assert.equal(g.padroom.player(1).lost,true)
    at[0]=back;run(6,[[AT.circle]]);run(10);assert.equal(g.padroom.player(1).lost,false);assert.equal(g.me,me);assert.deepEqual(g.padroom.players,[1,2]);stand();run(20);const y=one().x[1],y2=two().x[1];run(60,[[AT.cross]]);assert.ok(one().x[1]>y+4);assert.ok(Math.abs(two().x[1]-y2)<4)
  }finally{page.close()}}
})
test('when both are gone the first press is the first player and the next the second',{skip},async()=>{
  const {page,g,run,at,one,two,stand}=await open();try{
    const body=g.padroom.player(2).body;stand();run(20);at[0]=at[1]=-1;run(20);assert.deepEqual([1,2].map(n=>g.padroom.player(n).lost),[true,true]);at[0]=1;run(6,[[AT.circle]]);run(6);assert.deepEqual([1,2].map(n=>g.padroom.player(n).lost),[false,true]);at[1]=0;run(6,[],[[AT.circle]]);run(6);assert.deepEqual([1,2].map(n=>g.padroom.player(n).lost),[false,false]);assert.equal(g.padroom.player(2).body,body)
    stand();run(20);const y=one().x[1],y2=two().x[1];run(60,[[AT.cross]]);assert.ok(one().x[1]>y+4);assert.ok(Math.abs(two().x[1]-y2)<4)
  }finally{page.close()}
})
test('each controller shakes for its own blows, a gone one is never asked to, and off is off for both',{skip},async()=>{
  const {page,g,run,at,stand,felt}=await open();try{
    stand(5);run(20);felt[0].length=felt[1].length=0;for(let i=0;i<12&&!(felt[0].length&&felt[1].length);i++){stand(5);run(8,[],[[AT.square]]);run(60)}
    const most=l=>l.reduce((a,q)=>Math.max(a,q.strongMagnitude),0);assert.ok(felt[0].length&&felt[1].length,`${felt[0].length} and ${felt[1].length}`);assert.ok(most(felt[0])>most(felt[1]),'whoever is hit feels it most');for(const q of [...felt[0],...felt[1]])assert.ok(q.duration<=340)
    stand();run(20);felt[0].length=felt[1].length=0;run(400,[],[[AT.l2]]);assert.ok(felt[1].length>5,'light that gathers hums');assert.ok(felt[1].every(q=>q.weakMagnitude>q.strongMagnitude));assert.equal(felt[0].length,0,'and only for whoever gathers it')
    const said=felt[1].length;at[1]=-1;run(200);assert.equal(felt[1].length,said,'nothing more is said to one that is gone')
  }finally{page.close()}
})

// The module on the real fight, without a page. It runs in a laid-out game: node --test fight/timeroom.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {fight,hands,numbers,apart} from './past.rig.mjs'
import {makeTimeRoom,HOLD,YESTIME} from './timeroom.mjs'
import {rubble} from '../matter/shard.mjs'
// A page as small as it can be: it says what the module asks for, and writes down what it is told.
function open({seed=7,solo=false,inside=true}={}){
  const F=fight({seed,solo}),said=[],lands=[],g={wins:[0,0],inside,between:false,others:[],busy:false,now:0,wind:0,waits:false}
  const room=makeTimeRoom({law:()=>F.s,rules:u=>F.step(u),rest:()=>{F.s.dirty.clear();F.P.news(0)},roots:F.roots,counts:()=>g.inside&&!g.between,inside:()=>g.inside,between:()=>g.between,others:()=>g.others,busy:()=>g.busy,
    clock:()=>g.now,wind:()=>g.wind,wins:()=>g.wins,cells:()=>F.s.grid.cells.slice(),facts:()=>({at:F.s.tick}),say:t=>said.push(t),waits:on=>{g.waits=on},still:q=>{g.still=q},fresh:()=>{g.fresh=true},land:q=>{lands.push(q);g.wins=q.wins}})
  const go=(n,ask=hands)=>{for(let i=0;i<n;i++){g.wind+=1/120;g.now+=1000/120;room.step(ask(F.s.tick));F.s.dirty.clear();F.P.news(0)}}
  const all=()=>numbers(F.roots()),settle=()=>{let n=0;while(room.work(4))if(n++>2000)assert.fail('it never lands')}
  return {F,g,room,go,all,settle,said,lands}
}
test('five seconds back is the very fight of five seconds ago, and what follows is the same again',()=>{
  const p=open();p.go(1500);const at=[];const was=p.all();p.go(600);const then=p.all();assert.equal(p.F.s.tick,2100)
  assert.equal(p.room.back(),true);assert.equal(p.g.waits,true);p.settle();assert.equal(p.g.waits,false);assert.equal(p.F.s.tick,1500);assert.equal(p.room.drift,0)
  assert.deepEqual(apart(was,p.all()),at);p.go(600);assert.deepEqual(apart(then,p.all()),[]);assert.deepEqual(p.said,['Five seconds back'])
})
test('another tap in the same breath goes five more, counted from where you were, a later one starts anew',()=>{
  const p=open();p.go(3000);const t=p.F.s.tick;p.room.back();p.settle();p.go(30);p.room.back();p.settle();assert.equal(p.F.s.tick,t-1200);assert.deepEqual(p.said,['Five seconds back','Ten seconds back'])
  p.go(600);p.room.back();p.settle();assert.equal(p.F.s.tick,t-1200);assert.equal(p.said.at(-1),'Five seconds back')
})
test('taps that come while it is still on the way are all counted, and it lands once',()=>{const p=open();p.go(3000);p.room.back();p.room.back();p.room.back();assert.equal(p.lands.length,0);p.settle();assert.equal(p.F.s.tick,1200);assert.equal(p.lands.length,1)})
test('never past what is kept, and it says so',()=>{
  const p=open();p.go(20);assert.equal(p.room.back(),false);assert.equal(p.said.at(-1),'There is nothing to go back to yet');p.go(760);p.room.back();p.settle();assert.equal(p.F.s.tick,180);p.room.back();p.settle()
  assert.equal(p.said.at(-1),'As far back as it goes');assert.equal(p.F.s.tick,60);p.go(200);assert.ok(p.F.s.f.every(f=>f.x.every(Number.isFinite)))
})
test('a minute is kept, no more',()=>{const p=open();p.go(120*70);assert.ok(p.room.seconds>=60&&p.room.seconds<=62.1,p.room.seconds+' s');const t=p.F.s.tick;for(let i=0;i<14;i++)p.room.back();p.settle();assert.equal(p.F.s.tick,t-7200);assert.equal(p.said.at(-1),'As far back as it goes');assert.equal(p.room.drift,0)})
test('with another person in it, or between worlds, or with a page open, nothing happens. Once both say yes it goes',()=>{
  const p=open();p.go(1000);p.g.others=[{seat:'guest-1',w:-1}];assert.equal(p.room.back(),false);assert.equal(p.said.at(-1),'You both have to say yes first');assert.equal(p.F.s.tick,1000);assert.equal(p.room.allowed(),false)
  p.room.agreed=()=>true;assert.equal(p.room.back(),true);p.settle();assert.equal(p.F.s.tick,400);p.room.agreed=()=>false;p.g.others=[]
  const n=p.said.length;p.g.busy=true;assert.equal(p.room.back(),false);assert.equal(p.said.length,n);p.g.busy=false;p.g.inside=false;assert.equal(p.room.back(),false);assert.equal(p.said.length,n)
  p.g.inside=p.g.between=true;assert.equal(p.room.back(),false);assert.equal(p.said.at(-1),'Not between two worlds')
})
test('something that reached in between two steps is part of the past',()=>{
  const p=open();p.go(700);p.F.s.f[0].x=[0,40,0];p.F.s.f[0].v=[0,0,0];p.go(300);const was=p.all();p.go(600);p.room.back();p.settle();assert.equal(p.room.drift,0);assert.deepEqual(apart(was,p.all()),[])
  p.room.back();p.settle();assert.equal(p.F.s.tick,400);assert.equal(p.room.drift,0)
})
test('another fight has no part of this one in its past',()=>{const p=open();p.go(1200);p.room.forget();assert.equal(p.room.back(),false);p.go(130);p.room.back();p.settle();assert.equal(p.F.s.tick,1210)})
test('the score, the page’s own facts and the smoke are those of the moment it lands in',()=>{
  const p=open({solo:true,seed:11});let t=0;const score=[];while(t<120*50){p.go(1,()=>[null,null]);t++;for(const e of p.F.s.events)if(e.type==='win')p.g.wins[e.side??p.F.s.f[e.by].side]++;score[p.F.s.tick]=[...p.g.wins]}
  while(p.room.back()&&p.said.at(-1)!=='As far back as it goes'){p.settle();const q=p.lands.at(-1),at=p.F.s.tick;assert.deepEqual(q.wins,score[at]??[0,0]);assert.ok(q.facts.at<=at&&q.facts.at>at-12,`facts of ${q.facts.at} at ${at}`);assert.ok(q.events.every(e=>e.age>=0&&e.age<=41))}
  assert.ok(p.lands.length>5)
})
test('the first way is kept beside the new one, whole, however many taps it took',()=>{
  const p=open();p.go(3000);p.room.back();p.settle();assert.equal(p.room.before.from,2400);assert.equal(p.room.before.asked.length,600);p.go(20);p.room.back();p.settle()
  assert.equal(p.room.before.from,1800);assert.equal(p.room.before.asked.length,1200);const F=fight({seed:7});for(let t=0;t<1800;t++)F.step(hands(t));for(const u of p.room.before.asked)F.step(u);const Q=fight({seed:7});for(let t=0;t<3000;t++)Q.step(hands(t));assert.deepEqual(apart(numbers(F.roots()),numbers(Q.roots())),[])
})
const raw=(...on)=>({connected:true,id:'pad',index:0,mapping:'standard',timestamp:0,axes:[0,0,0,0],buttons:Array.from({length:18},(_,i)=>({pressed:on.includes(i),touched:false,value:0}))}),down=q=>q.buttons.flatMap((b,i)=>b.pressed?[i]:[])
test('Create: a tap goes back when it is let go. Options with it does not, and neither does a page',()=>{
  const p=open();p.go(2000);const press=(...on)=>down(p.room.pads([raw(...on)],()=>0)[0])
  assert.deepEqual(press(8,2),[2],'nobody else hears of it');assert.equal(p.said.length,0);press();assert.equal(p.said.at(-1),'Five seconds back');p.settle();assert.equal(p.F.s.tick,1400);p.g.now+=9999;p.go(700)
  const n=p.said.length;press(8);assert.deepEqual(press(8,9),[8,9],'together they are something else');press(8);press();assert.equal(p.said.length,n)
  p.g.busy=true;assert.deepEqual(press(8),[8],'a page hears its own button');press();p.g.busy=false;assert.equal(p.said.length,n);assert.deepEqual(p.room.pads([null,undefined],()=>0),[null,undefined])
  assert.deepEqual(down(p.room.pads([raw(8)],()=>-1)[0]),[8],'one nobody plays with is not ours')
})
test('Create held: it stands still, and then the stick, the arrows and the cross mean time. Let go and it plays on from there',()=>{
  const p=open();p.go(2400);const press=(x,...on)=>{const q=raw(...on);q.axes[2]=x;p.g.now+=16;const o=p.room.pads([q],()=>0,1/60)[0];while(p.room.work(5));return o};press(0,8);assert.equal(p.room.still,false);p.g.now+=HOLD;press(0,8);assert.equal(p.room.still,true);assert.equal(p.room.held,true)
  for(let i=0;i<30;i++)p.room.flow(1/60,1/60);assert.equal(p.room.clock.pace,0);assert.equal(p.room.flow(1/60,1/60),0)
  for(let i=0;i<30;i++)assert.deepEqual(press(-1,8).axes,[0,0,0,0],'the lens does not hear the stick');const back=2400-p.F.s.tick;assert.ok(back>120*5&&back<120*9,back+' steps in half a second');assert.equal(p.room.drift,0)
  const t=p.F.s.tick;press(0,8,14);assert.equal(p.F.s.tick,t-4);press(0,8);press(0,8,15);assert.equal(p.F.s.tick,t);press(0,8);assert.equal(p.room.trips,0,'nothing is lost while you look')
  assert.equal(press(1,8)&&p.room.past.newest,2400);press(0,8,0);press(0);assert.equal(p.room.still,true,'the cross keeps it standing');assert.equal(p.room.held,false);assert.deepEqual(press(.7).axes,[0,0,.7,0],'now the lens has the stick')
  const u=p.F.s.tick;press(0,8);press(0);assert.equal(p.room.still,false);assert.equal(p.F.s.tick,u);assert.equal(p.room.past.newest,u,'it goes on from here');assert.equal(p.room.before.from,u);assert.equal(p.lands.at(-1).held,false);p.go(300);p.room.back();p.settle();assert.equal(p.room.drift,0)
})
test('stopped at the newest moment it can still be lived on, one moment at a time, and going on from there loses nothing',()=>{
  const p=open();p.go(1000);p.room.stop();for(let i=0;i<30;i++)p.room.flow(1/60,1/60);p.room.moment(1);const dt=p.room.flow(1/60,1/60);assert.equal(Math.floor(dt*120+1e-9),4);p.go(4);assert.equal(p.F.s.tick,1004);p.g.fresh=false;p.room.go();assert.equal(p.g.fresh,true);assert.equal(p.F.s.tick,1004);assert.equal(p.room.trips,0);assert.equal(p.g.still.on,false)
})
test('who slides before it quite stands loses nothing either',()=>{
  const p=open();p.go(2000);p.room.stop();const lived=()=>{let d=p.room.flow(1/60,1/60)*120;d=Math.floor(d+1e-6);p.go(d);return d};assert.ok(lived()>0,'it still runs out');p.room.to(4);while(p.room.work(5));for(let i=0;i<20;i++)assert.equal(lived(),0);assert.equal(p.room.trips,0);assert.ok(p.room.past.newest>=2000)
})
test('slid back and forward again without playing, it is the very same fight at the end',()=>{
  const p=open();p.go(3000);const was=p.all();p.room.stop();for(const back of [2,17.3,9,24.9,.4,0]){p.room.to(back);while(p.room.work(5));assert.equal(p.F.s.tick,3000-Math.round(back*120));assert.ok(Math.abs(p.g.still.behind-back)<.01)}assert.equal(p.room.drift,0);p.room.go();assert.deepEqual(apart(was,p.all()),[]);p.go(200);const Q=open();Q.go(3200);assert.deepEqual(apart(Q.all(),p.all()),[])
})
test('slower and faster in gears, and somebody else can ask too',()=>{const p=open();p.go(10);const see=()=>{for(let i=0;i<120;i++)p.room.flow(1/60,1/60);return p.room.clock.pace};p.room.gear(-1);assert.equal(see(),.6);p.room.gear(-1);p.room.gear(-1);p.room.gear(-1);assert.equal(see(),.25);p.room.gear(1);assert.equal(see(),.45);p.room.speed(.35,'practice');assert.equal(see(),.35);p.room.speed(1,'practice');p.room.gear(1);p.room.gear(1);p.room.gear(1);assert.equal(see(),1)})
test('two people, two controllers: the first press asks, the other one’s is the yes, once for as long as they both sit there',()=>{
  const p=open();p.go(3000);p.g.others=[{seat:'guest-1',w:1}];const who=i=>i,both=(a,b)=>p.room.pads([raw(...a),raw(...b)],who),tap=i=>{both(i?[]:[8],i?[8]:[]);both([],[])}
  tap(0);assert.equal(p.said.at(-1),'Player 2, tap the same button to say yes');assert.equal(p.room.busy,false);tap(0);assert.equal(p.room.busy,false,'nobody says yes to themselves');p.g.now+=YESTIME+1;tap(1);assert.equal(p.said.at(-1),'Player 1, tap the same button to say yes','too late, so it is asked anew');tap(0);assert.equal(p.room.busy,true);p.settle();assert.equal(p.F.s.tick,2400)
  p.g.now+=9999;p.go(700);tap(1);p.settle();assert.equal(p.F.s.tick,2500,'the yes holds');p.g.now+=9999;both([],[8]);p.g.now+=HOLD+1;both([],[8]);assert.equal(p.room.still,true);both([],[]);assert.equal(p.room.still,false)
  p.g.others=[{seat:'guest-2',w:1}];p.g.now+=9999;tap(0);assert.equal(p.room.busy,false,'somebody else sits there now');assert.match(p.said.at(-1),/Player 2/)
})
test('a word from outside is part of its step, goes back with it, and comes in again right after',()=>{
  // Real work: an outline that fills as the work gets on. It is remembered by its own part, not by the fight.
  const p=open(),made={w:Object.freeze({t:0,full:{}})},step=w=>{made.w=Object.freeze({t:made.w.t+1,full:Object.freeze({...made.w.full,...Object.fromEntries(w.map(q=>[q.ask,q.share]))})})}
  p.room.join('made',{held:()=>[made],step});p.go(1000);p.room.word('made',{ask:'a',share:.2});p.go(300);p.room.word('made',{ask:'a',share:.6});p.room.word('made',{ask:'a',share:.6});p.go(100);p.room.word('made',{ask:'b',share:1});p.go(200);assert.deepEqual(made.w,{t:1600,full:{a:.6,b:1}})
  p.room.back();p.settle();assert.equal(p.F.s.tick,1000);assert.deepEqual(made.w,{t:1000,full:{}},'the seconds that are gone');assert.equal(p.room.drift,0);p.go(1);assert.deepEqual(made.w.full,{a:.6,b:1},'the work is not');p.go(300);p.room.back();p.settle();p.go(1);assert.deepEqual(made.w.full,{a:.6,b:1})
  p.go(900);const was=p.all();p.go(600);p.room.back();p.settle();assert.deepEqual(apart(was,p.all()),[]);p.room.stop();p.room.word('made',{ask:'c',share:.5});assert.equal(made.w.full.c,undefined);p.room.go();p.go(1);assert.equal(made.w.full.c,.5,'one that came while it stood still is not lost')
})
test('the broken pieces in the picture go back too: none of them was broken in the future',()=>{
  const p=open(),R=rubble(),see=()=>R.step(p.F.s,{eye:[0,60,0]});let most=0;for(let i=0;i<700;i++){p.go(4);see();most=Math.max(most,p.F.s.loose.n)}assert.ok(most>20,most+' loose blocks')
  p.room.stop();for(let back=0;back<23;back+=.12){p.room.to(back);while(p.room.work(5));assert.doesNotThrow(see,`${back} s back`)}for(let back=23;back>12;back-=.4){p.room.to(back);while(p.room.work(5));see()}p.room.go();for(let i=0;i<60;i++){p.go(8);see()}
})
test('taking over from a past moment gives a sane fight',()=>{
  for(const seed of [7,11,23]){const p=open({seed,solo:true});p.go(2400,()=>[null,null]);p.room.back();p.settle();p.F.s.minds[0]=false;p.F.P.sit(0,0);p.go(2400)
    for(const f of p.F.s.f){assert.ok([...f.x,...f.v,f.charge].every(Number.isFinite));assert.ok(Math.hypot(...f.x)<3000)}assert.equal(p.room.drift,0);p.room.back();p.settle();assert.equal(p.room.drift,0)}
})

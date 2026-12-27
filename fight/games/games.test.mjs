// What the Games promise. Each of these fails when its rule is taken away.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still,STEP} from '../arena.mjs'
import {makeGrid} from '../law.mjs'
import {flier,practise} from '../presence.mjs'
import {X,Y,Z,CELL} from '../city.mjs'
import {WAYS,KEYS,FIRST,BASICS,credit,RAM} from './ways.mjs'
import {growth,NEED,COST,KINDLE,SEEN,OPEN,KNOWN,LINKS,HASTE,BACK,ROOTS,MET} from './grow.mjs'
import {bonds,fit,MOST as TEAM,WANT} from './bond.mjs'
import {cast,TEMPERS} from './cast.mjs'
import {games,ring,WIDE,SMALL,CLOSES} from './games.mjs'
import {fight,again} from './run.mjs'
import {watch} from './watch.mjs'
import {mind,MEET,swiftOf} from './mind.mjs'
import {sums,posters,WIDEST} from './tally.mjs'

const mood={warm:0,bold:.5,care:.5}
const field=(n,more={})=>{const a=arena({seed:3,city:makeGrid(X,Y,Z,CELL),grabs:true,whole:true,might:true,force:true,wakes:true,gentle:true,...more,fighters:Array.from({length:n},(_,i)=>({name:'c'+i,side:i,x:[i*14-n*7,40,0],mind:false}))});return a}
const run=(a,n,u=()=>[],see)=>{for(let k=0;k<n;k++){a.step(Array.from({length:a.s.f.length},(_,i)=>({...still,...(u(k)[i]??{})})));see?.(k)}}

test('a cast is dealt evenly, and body and temper do not follow the first way',()=>{
  const c=cast(5,30);assert.equal(c.length,30);assert.equal(new Set(c.map(p=>p.name)).size,30)
  for(const k of FIRST)assert.equal(c.filter(p=>p.first===k).length,5)
  for(const t of TEMPERS)assert.equal(c.filter(p=>p.temper.key===t.key).length,5)
  const met=new Set();for(let s=0;s<40;s++)for(const p of cast(s,30))met.add(p.first+p.body);assert.equal(met.size,18)
  assert.deepEqual(cast(5,30),cast(5,30));assert.notDeepEqual(cast(5,30),cast(6,30))
})
test('a blow is put down to the way that did it',()=>{
  assert.equal(credit({type:'hit',by:1,to:2,energy:5}).way,'cut');assert.equal(credit({type:'hit',by:1,to:2,energy:5,rush:RAM+5,speed:RAM}).way,'ram')
  assert.equal(credit({type:'hit',by:1,to:2,energy:5,rush:RAM+5,speed:20}).way,'cut','the other one brought the speed')
  assert.deepEqual(credit({type:'spring',by:1,to:2,energy:5}),{by:2,to:1,way:'guard',J:5});assert.equal(credit({type:'land'}),null)
  assert.equal(credit({type:'bump',by:1,a:1,to:2,energy:5},{push:{1:9.5},fling:{}},10).way,'push');assert.equal(credit({type:'bump',by:1,a:1,to:2,energy:5},{push:{1:9.5},fling:{1:9.8}},10).way,'hold')
})
test('nothing is learned for nothing: it has to have worked, it takes light, and it takes a moment without a guard, on the wing or not',()=>{
  const a=field(2),{s}=a,news=[],g=growth({s,first:['beam','cut'],news:e=>news.push(e)}),f=s.f[0]
  const quiet=n=>run(a,n,k=>[{gather:true,move:[Math.cos(k/60),0,Math.sin(k/60)]}],()=>g.step(STEP,[]))
  f.charge=3e7;quiet(200);assert.equal(g.knows(0,'beam'),1,'not without having done it');assert.equal(news.length,0)
  for(let k=0;k<NEED[1];k++)g.deed(0,'beam');const sum=()=>s.f.reduce((n,x)=>n+x.charge,0)-s.atom.lent+s.atom.home+s.total.paid,book=sum(),learned=g.book.learned
  quiet(Math.round(KINDLE*120*.5));assert.equal(g.knows(0,'beam'),1,'not in half the time');quiet(Math.round(KINDLE*120)+2)
  assert.equal(g.knows(0,'beam'),2);assert.equal(news.at(-1).type,'grow');assert.equal(g.book.learned-learned,COST[1]);assert.ok(Math.abs(sum()-book)<1,'every joule has a place')
})
test('a blow puts the light out, and what had burned is gone',()=>{
  const a=field(2),{s}=a,g=growth({s,first:['beam','cut']}),f=s.f[0];f.charge=3e7;for(let k=0;k<NEED[1];k++)g.deed(0,'beam')
  run(a,Math.round(KINDLE*60),()=>[{gather:true}],()=>g.step(STEP,[]));assert.ok(g.who[0].kindle);const had=f.charge;g.shaken(0);assert.equal(g.who[0].kindle,null);assert.equal(g.knows(0,'beam'),1);assert.ok(f.charge<had&&f.charge>had-COST[1])
})
test('what others do near you can be learned, and never more than a few ways',()=>{
  const a=field(2),{s}=a,g=growth({s,first:['cut','cut']});assert.equal(g.next(0),null)
  for(let k=0;k<SEEN;k++)g.saw(0,'beam');assert.deepEqual(g.next(0),{way:'beam',kind:'new',level:1,cost:OPEN})
  s.f[0].charge=4e7;for(const k of ['beam','hold','ram','push','stone'])for(let n=0;n<SEEN;n++)g.saw(0,k)
  for(let n=0;n<12;n++){s.f[0].charge=4e7;run(a,120,()=>[{gather:true}],()=>g.step(STEP,[]))}assert.equal(g.ways(0).length,KNOWN)
})
test('the bigger ways grow out of two simple ones in one hand, one of each kind',()=>{
  for(const [way,[one,two]] of Object.entries(ROOTS))for(const p of one)for(const q of two){
    const a=field(2),g=growth({s:a.s,first:[p,'cut']});for(let n=0;n<MET;n++)g.deed(0,p);assert.notEqual(g.next(0)?.way,way,`${p} alone is not enough`)
    g.who[0].level[q]=1;g.deed(0,q);assert.notEqual(g.next(0)?.way,way,'it has to have worked');for(let n=1;n<MET;n++)g.deed(0,q);assert.deepEqual(g.next(0),{way,kind:'new',level:1,cost:OPEN},`${p} and ${q}`)}
  const a=field(2),g=growth({s:a.s,first:['cut','cut']});g.who[0].level.ram=1;for(let n=0;n<MET;n++){g.deed(0,'cut');g.deed(0,'ram')}assert.notEqual(g.next(0)?.kind,'new','two of one kind open nothing')
})
test('finer is sooner and never stronger, and every bit of it is paid',()=>{
  const wait=level=>{const a=field(2),{s}=a,g=growth({s,first:['cut','cut']});g.who[0].level.cut=level;s.f[0].charge=2e7;s.f[0].wait=.4;let t=0;while(s.f[0].wait>0&&t<200){run(a,1);g.step(STEP,[]);t++}return {t,paid:s.atom.home,book:g.book.quick}}
  const one=wait(1),two=wait(2);assert.ok(two.t<one.t*.8,`${one.t} ${two.t}`);assert.equal(one.book,0);assert.ok(two.book>1e4);assert.ok(two.paid-two.book>=0&&two.paid-two.book<2000,'the rest is what floating costs')
  const blow=level=>{const a=field(2),{s}=a,g=growth({s,first:['cut','cut']});g.who[0].level.cut=level;let e=0;run(a,150,k=>[{target:1,...(k===2?{stroke:[[0,0,0],[1,0,.1]]}:null)}],()=>{g.step(STEP,[]);for(const x of s.events)if(x.type==='hit')e=x.energy});return e}
  assert.ok(blow(1)>0);assert.equal(blow(1),blow(3))
})
test('a light that found its mark brings part of its price home, not more',()=>{
  const a=field(2),{s}=a,g=growth({s,first:['beam','cut']}),f=s.f[0];f.charge=1e7;g.deed(0,'beam');assert.equal(f.charge,1e7);g.who[0].level.beam=2;const lent=s.atom.lent;g.deed(0,'beam');assert.equal(f.charge-1e7,WAYS.beam.light*BACK);assert.equal(s.atom.lent-lent,WAYS.beam.light*BACK);assert.ok(BACK<.5)
})
test('after a third step one way follows the other without a pause, for a price',()=>{
  const a=field(2),{s}=a,g=growth({s,first:['hold','cut']}),f=s.f[0];g.who[0].level={hold:3,cut:1};f.charge=1e7;f.wait=.3;g.deed(0,'hold');g.step(STEP,[{stroke:[[0,0,0],[1,0,.1]]}]);assert.equal(f.wait,0);assert.ok(1e7-f.charge>=LINKS&&1e7-f.charge<LINKS+HASTE);f.wait=.3;g.step(STEP,[{stroke:[[0,0,0],[1,0,.1]]}]);assert.ok(f.wait>.2,'only once')
})

const crowd=(n,temper=()=>mood)=>{const a=field(n),news=[],b=bonds({s:a.s,temper:a.s.f.map((_,i)=>temper(i)),ways:i=>i%2?['hold']:['ram'],left:()=>1,news:e=>news.push(e)});return {a,s:a.s,b,news}}
test('a yes from both makes a side the arena knows, and a blow passes a mate by',()=>{
  const {a,s,b}=crowd(4);assert.equal(b.ask(0,1),true);assert.notEqual(s.f[0].side,s.f[1].side,'one hand is not a bond');b.ask(1,0);assert.equal(s.f[0].side,s.f[1].side);assert.deepEqual(b.team(0),[0,1])
  let struck=0;run(a,150,k=>[{target:1,...(k===2?{stroke:[[0,0,0],[1,0,.1]]}:null)}],()=>{for(const e of s.events)if(e.to===1)struck+=e.chips??0});assert.equal(struck,0);assert.equal(s.f[1].armour.cells.every((c,k)=>c===s.f[2].armour.cells[k]||c>0),true)
})
test('a side is never lost and never shared by strangers when somebody goes',()=>{
  const {s,b}=crowd(5);b.ask(0,1);b.ask(1,0);b.ask(0,2);b.ask(2,0);assert.deepEqual(b.team(1),[0,1,2]);assert.equal(b.ask(0,3),false,'no more than '+TEAM)
  b.leave(0,'x');assert.equal(b.team(0).length,1);assert.deepEqual(b.team(1),[1,2]);assert.equal(new Set(s.f.map(f=>f.side)).size,4);b.leave(2,'x');assert.equal(new Set(s.f.map(f=>f.side)).size,5)
  for(const f of s.f)assert.ok(f.side>=0&&f.side<5)
})
test('who left cannot strike or be asked again at once, and the last handshake has to be earned',()=>{
  const {s,b}=crowd(3);b.ask(0,1);b.ask(1,0);b.leave(0,'x');assert.equal(b.may(0,1),false);assert.equal(b.calm(0,1),true);assert.equal(b.calm(0,2),false)
  const two=crowd(2);assert.equal(two.b.may(0,1),false);for(let k=0;k<6;k++){two.b.struck(0,1,-1);two.b.struck(1,0,-1)}assert.equal(two.b.may(0,1),true)
})
test('who helps you is somebody you would stand with, and who strikes you is not',()=>{
  const {s,b}=crowd(4);const was=b.wish(1,0);s.f[1].hurtBy=2;b.struck(0,2);assert.ok(b.wish(1,0)>was);const now=b.wish(1,3);b.struck(3,1);assert.ok(b.wish(1,3)<now)
  const lone=crowd(4,i=>i===1?{...mood,alone:true}:mood);assert.ok(lone.b.wish(1,0)<b.wish(1,3)+.6&&lone.b.wish(1,0)<WANT)
  assert.ok(fit(['hold'],['ram'])>fit(['cut'],['cut']))
})

test('the circle closes, and outside it light goes home and is not lost',()=>{
  assert.equal(ring(0),WIDE);assert.equal(ring(CLOSES[1]+9),SMALL);assert.ok(ring(80)<WIDE&&ring(80)>SMALL)
  const g=games({seed:2,many:4});const f=g.s.f[0];for(let k=0;k<30;k++)g.step();f.x=[ring(0)+5,60,0];f.charge=1e7;const home=g.s.atom.home;g.step();assert.ok(f.charge<1e7);assert.ok(g.leaked>0);assert.ok(g.s.atom.home-home>=g.leaked-1)
})
test('ten come, one side is left, and the same seed tells the same story',()=>{
  const one=fight({seed:4,many:10}),two=fight({seed:4,many:10});assert.ok(['last','peace'].includes(one.g.result.over));assert.ok(one.g.result.team.length>=1&&one.g.result.team.length<=TEAM);assert.equal(one.g.a.print(),two.g.a.print());assert.deepEqual(one.g.result,two.g.result)
  assert.deepEqual(one.found.filter(f=>f.kind!=='slow').map(f=>f.line),[]);assert.ok(one.g.news.some(e=>e.type==='grow'),'somebody learned');assert.equal(one.g.falls.length,10-one.g.result.team.length)
})
test('a person takes a place, and the tape of the hand plays the same match again',()=>{
  const u=k=>({move:[Math.sin(k/50),0,Math.cos(k/70)],boost:k%200<60,guard:k%90<20,stroke:k%45===0?[[0,0,0],[1,0,.1]]:null,power:null}),g=games({seed:9,many:8,seat:0});for(let k=0;k<1800&&!g.step(u(k));k++);
  const h=games({seed:9,many:8,seat:0,tape:JSON.parse(JSON.stringify(g.tape))});for(let k=0;k<1800&&!h.step();k++);assert.equal(h.a.print(),g.a.print());assert.ok(g.tape.length>5)
  const other=games({seed:9,many:8});for(let k=0;k<1800&&!other.step();k++);assert.notEqual(other.a.print(),g.a.print())
})
test('somebody who only watched can step in for one who still stands',()=>{
  const g=games({seed:3,many:6});for(let k=0;k<240;k++)g.step();assert.equal(g.seat,-1);g.step({seat:2,move:[0,1,0]});assert.equal(g.seat,2);const y=g.s.f[2].v[1];for(let k=0;k<60;k++)g.step({move:[0,1,0],boost:true});assert.ok(g.s.f[2].v[1]>y);g.step({seat:-1});assert.equal(g.seat,-1)
})
test('a broken promise is one line, and the line breaks it again',()=>{
  const lines=[],g=games({seed:4,many:6}),w=watch(g,{found:f=>lines.push(f)});for(let k=0;k<100;k++){g.step();if(k===50)g.s.f[3].charge+=5e6;w(g.hands)}assert.deepEqual(lines.map(l=>l.kind),['light']);assert.match(lines[0].line,/^games 6 4 51$/);assert.equal(lines[0].who,3)
  const a=again('games 6 4 200'),b=again('games 6 4 200');assert.equal(a.print,b.print);assert.equal(a.fault,null);assert.throws(()=>again('walker 1 2 3'),RangeError)
})
test('a way that wins too much, or is never used, becomes a poster in the form of the wall',()=>{
  const person=(first,out)=>({first,body:'light',temper:'open',level:{[first]:1},out,downs:0,J:{},lands:first==='beam'?{beam:9}:{}})
  const m=k=>({seed:k,many:3,over:'last',time:60,team:[0],step:1,worst:2,found:k===2?[{kind:'stuck',what:'x',line:'games 3 2 9'}]:[],falls:[],bonds:0,parts:0,learned:0,pairs:{},people:[person('beam',null),person('cut',5),person('cut',9)]})
  const a=sums([1,2,3,4].map(m)),p=posters(a,{at:'2001-02-03T00:00:00Z'});assert.ok(a.first.find(r=>r.key==='beam').times>WIDEST);assert.deepEqual(p.map(q=>q.id).sort(),['games-strong-beam','games-stuck','games-unused-cut'])
  for(const q of p)for(const k of ['id','title','kind','what','cost','seen','postedBy','check','checks','sides','takenBy','state','moved','push','left'])assert.ok(k in q,k);assert.match(p.find(q=>q.id==='games-stuck').check,/--again "games 3 2 9"/)
})

// ---- minds and hands
const alone=(first,more={})=>({key:'t',bold:1,care:1,first,...more})
const setup=(first,temper,place)=>{const a=field(2),{s}=a,g=growth({s,first:[first,'cut']}),bond=bonds({s,temper:[temper,temper],ways:g.ways,left:()=>1,seat:()=>-1})
  s.f[0].x=[0,60,0];s.f[1].x=place;s.f[0].face=[0,0,1];s.f[1].face=[0,0,-1];for(const f of s.f){f.charge=3e7;f.target=1-f.i}
  return {a,s,g,bond,mind:seed=>mind(0,{s,grow:g,bond,left:()=>1,temper,seed,ring:()=>200})}}
const presses=(q,n,seed=5)=>{const m=q.mind(seed),l=[];for(let k=0;k<n;k++){q.s.time+=STEP;q.s.tick++;l.push(m())}return l}
test('whoever stands still and draws light is run into, by somebody who learned that',()=>{
  // The same body, which knows both ways, with somebody ninety metres off: how often is running at them the first thing it does?
  const go=(knows,draw)=>{let n=0;for(let seed=1;seed<41;seed++){const q=setup('beam',alone('beam'),[0,60,90]);if(knows)q.g.who[0].level.ram=1;if(draw)q.s.f[1].draw={age:.1};if(presses(q,70,seed).find(u=>u.guard||u.power||u.boost)?.boost)n++}return n}
  const yes=go(true,true),no=go(true,false);assert.ok(yes>no*1.5,`${yes} ${no}`);assert.equal(go(false,true),0,'nobody does what they never learned')
})
test('what comes from behind is mostly not noticed',()=>{
  const guards=face=>{let n=0;for(let seed=1;seed<41;seed++){const q=setup('cut',alone('cut'),[0,60,20]);q.s.f[0].face=[0,0,face];q.s.f[1].act={kind:'strike',at:0};q.s.f[1].target=0;if(presses(q,22,seed).some(u=>u.guard))n++}return n}
  const front=guards(1),back=guards(-1);assert.ok(front>back*1.6,`${front} ${back}`)
})
test('stones on their way are met with a guard or flown out of the way of, and a friend\'s stones are not',()=>{
  const guards=by=>{let n=0;for(let seed=1;seed<13;seed++){const q=setup('beam',alone('beam'),[0,60,150]),L={n:1,mode:[0],by:[by],x:[0,60,30],v:[0,0,-150]};Object.defineProperty(q.s,'loose',{value:L,configurable:true});const l=presses(q,40,seed);if(l.some(u=>u.guard))n++;if(l.some(u=>u.guard||u.boost&&Math.abs(u.move[2])<.3&&Math.abs(u.move[0])>.7))met++}return n}
  let met=0;const up=guards(1);assert.ok(up>=6&&met>=10,`${up} guards, ${met} answers of 12`);assert.equal(guards(0),0)
})
test('shut in a room: burst out, and on the second try take the wall apart',()=>{
  const q=setup('beam',alone('beam'),[0,60,90]),l=presses(q,60*6);assert.ok(l.some(u=>u.boost));assert.ok(l.some(u=>u.grab===true),'the wall comes off in the hand')
})
test('a hand on a pad has what everybody has, and what is special only once that body has learned it',()=>{
  const seen=['beam','well','hurl','step'],g=games({seed:3,many:4,seat:0}),i=0,own=g.grow.ways(i),no=['well','hurl','step'].find(p=>!own.includes({well:'well',hurl:'stone',step:'step'}[p]));let told=0
  for(let k=0;k<100;k++){g.step({power:no,push:!own.includes('push')});assert.equal(g.hands[0].power,null);told+=g.told.filter(e=>e.type==='notyet').length;if(!own.includes('push'))assert.equal(g.hands[0].push,false)}
  assert.ok(told>=1&&told<=3,`${told}`)
  g.step({stroke:[[0,0,0],[1,0,.1]],grab:true,pull:true,guard:true,gather:true,boost:true});for(const k of ['stroke','grab','pull','guard','gather','boost'])assert.ok(g.hands[0][k],`everybody has ${k}`)
  g.step({power:'beam'});assert.equal(g.hands[0].power,'beam','and a light');assert.deepEqual(BASICS,['cut','hold','beam']);assert.ok(seen.length)
})
test('the ground of the last match becomes the ground of the next one, whole again',()=>{
  const one=games({seed:4,many:3}),land=one.s.grid;for(let k=0;k<land.cells.length;k+=97)land.cells[k]=0;const two=games({seed:4,many:3,land}),fresh=games({seed:4,many:3})
  assert.equal(two.s.grid,land);assert.deepEqual(Buffer.from(land.cells.buffer),Buffer.from(fresh.s.grid.cells.buffer));for(let k=0;k<240;k++){two.step();fresh.step()}assert.equal(two.a.print(),fresh.a.print(),'and the match is the same')
})
test('two lights that meet give both their price back: that is no light from nowhere',()=>{
  const g=games({seed:3,many:3}),found=[],look=watch(g,{found:e=>found.push(e)});g.s.f[0].cap=6e7;look();g.s.f[0].charge+=14e6;const events=[...g.s.events];g.s.events.length=0;g.s.events.push({type:'seam-open',by:0,to:1,energy:28e6});look();assert.equal(found.length,0)
  g.s.events.length=0;g.s.events.push(...events);g.s.f[0].charge+=14e6;look();assert.ok(found.some(f=>f.kind==='light'))
})
test('the faster it comes, the less often a guard is up in time',()=>{
  const guards=v=>{let n=0;for(let seed=1;seed<61;seed++){const q=setup('cut',alone('cut'),[0,60,30]);q.s.f[1].act={kind:'strike',at:0};q.s.f[1].target=0;q.s.f[1].v=[0,0,-v];if(presses(q,10,seed).some(u=>u.guard))n++}return n}
  const slow=guards(60),fast=guards(320);assert.ok(slow>fast*1.5&&fast>0,`${slow} ${fast}`)
})
test('a step does nothing by itself, and what lands right behind it is the step\'s doing as well',()=>{
  const g=games({seed:3,many:4}),hit=()=>({type:'hit',by:0,to:1,energy:5e6,at:[0,60,0]}),step=()=>({type:'step',by:0,at:[0,60,0]});const real=g.a.step;let now=[];g.a.step=u=>{real(u);g.s.events.length=0;g.s.events.push(...now)}
  now=[step()];g.step();assert.equal(g.tally[0].lands.step,undefined);now=[hit()];g.step();assert.equal(g.tally[0].lands.step,1);assert.equal(g.tally[0].lands.cut,1);g.step();assert.equal(g.tally[0].lands.step,1,'once for one step');assert.equal(g.grow.who[0].deeds.step,1)
})
test('the tool also says it when a way wins far too little, is almost unknown, or when a kind of teamwork never happens',()=>{
  const row=(key,times)=>({key,times}),way=(key,know,lands,each)=>({key,know,lands,each}),base={many:30,seeds:[1,200],faults:[],first:[row('ram',.58),row('push',1.3)],ways:[way('ram',6,86,13),way('well',.6,.1,.2)],pairs:{held:31,caught:40,blow:4.8}}
  const ids=a=>posters({...base,...a},{at:'2001-02-03T00:00:00Z'}).map(q=>q.id).sort();assert.deepEqual(ids({fights:200}),['games-never-beam','games-unused-well','games-weak-ram'])
  assert.deepEqual(ids({fights:12}),[],'a dozen matches prove nothing of the sort');assert.deepEqual(ids({fights:200,pairs:{...base.pairs,beam:.4},first:[row('ram',.8)],ways:[way('ram',6,86,13)]}),[])
})
test('nobody stands there and burns for a level they could not pay',()=>{
  const a=field(2),{s}=a,g=growth({s,first:['beam','cut']}),f=s.f[0];for(let k=0;k<NEED[1];k++)g.deed(0,'beam')
  f.charge=COST[1]-1;g.step(STEP,[]);f.gather=true;g.step(STEP,[]);assert.equal(g.who[0].kindle,null);assert.ok(f.charge<COST[1])
  f.charge=COST[1]+1;for(let k=0;k<200&&!g.who[0].kindle;k++){f.gather=true;f.v=[0,0,0];g.step(STEP,[])}assert.ok(g.who[0].kindle,'and with enough they do')
})
test('two who both know light, and stand together, let it become one, and with somebody who only has the light everybody has that is rare',()=>{
  const joined=knows=>{let n=0,near=0,k=0;for(let seed=1;seed<13;seed++){const a=field(3),{s}=a,first=['beam',knows?'beam':'cut','cut'],g=growth({s,first}),bond=bonds({s,temper:first.map(alone),ways:g.ways,left:()=>1,seat:()=>-1})
      s.f[1].side=s.f[0].side;s.f[0].x=[0,60,0];s.f[1].x=[95,60,0];s.f[2].x=[40,60,80];const minds=[0,1].map(i=>mind(i,{s,grow:g,bond,left:()=>1,temper:alone(first[i]),seed,ring:()=>200}))
      for(let t=0;t<120*8;t++){for(const i of [0,1])s.f[i].charge=3e7;s.f[2].down=0;a.step([minds[0](),minds[1](),{...still}]);n+=s.events.filter(e=>e.type==='pair'&&e.kind==='beam').length;near+=Math.hypot(...s.f[0].x.map((v,q)=>v-s.f[1].x[q]))<60;k++}}return {n,near:near/k}}
  const yes=joined(true),no=joined(false);assert.ok(yes.n>=6,JSON.stringify({yes,no}));assert.ok(no.n<yes.n/10,JSON.stringify({yes,no}));assert.ok(yes.near>.8&&no.near<.4,JSON.stringify({yes,no}))
})
test('whoever runs into somebody runs on: the speed is paid, so nobody stops beside the one they struck',()=>{
  const gone=[];for(let seed=1;seed<13;seed++){const q=setup('ram',alone('ram'),[0,60,110]),m=q.mind(seed);let hit=0;for(let t=0;t<120*6;t++){q.s.f[0].charge=3e7;const u=m();q.a.step([u,{...still}]);if(!hit&&u.stroke&&len3(q.s.f[0].v)>120)hit=q.s.time;if(hit&&q.s.time>hit+.7){gone.push(Math.hypot(...q.s.f[0].x.map((v,k)=>v-q.s.f[1].x[k])));break}}}
  gone.sort((a,b)=>a-b);assert.ok(gone.length>6,'they do run in: '+gone.length);assert.ok(gone[gone.length>>1]>45,'middle '+gone.map(v=>v.toFixed(0)))
})
const len3=v=>Math.hypot(...v)
test('a mate sees light being drawn and comes in with theirs, whatever they were about to do',()=>{
  let drawn=0,met=0;for(let seed=1;seed<13;seed++){const a=field(3),{s}=a,g=growth({s,first:['beam','cut','cut']}),bond=bonds({s,temper:[alone('beam'),alone('cut'),alone('cut')],ways:g.ways,left:()=>1,seat:()=>-1});g.who[1].level.beam=1
    s.f[1].side=s.f[0].side;s.f[0].x=[0,60,0];s.f[1].x=[30,60,20];s.f[2].x=[40,60,90];const m=mind(1,{s,grow:g,bond,left:()=>1,temper:alone('cut'),seed,ring:()=>200});let was=null,since=0
    for(let t=0;t<120*10;t++){for(const f of s.f)f.charge=3e7;Object.assign(s.f[0],{x:[0,60,0],v:[0,0,0],down:0});s.f[2].down=0;Object.assign(s.f[2],{x:[40,60,90],v:[0,0,0]});a.step([{...still,target:2,power:t%240===60?'beam':null},m(),{...still}])
      const d=s.f[0].draw;if(d&&!was){drawn++;since=1}if(since&&s.f[1].draw&&s.f[1].draw.at===2){met++;since=0}if(!d)since=0;was=d}}
  assert.ok(drawn>40,'drawn '+drawn);assert.ok(met/drawn>.8,`${met} of ${drawn}`)
})
test('two who both know light find each other from farther off than anybody else',()=>{
  const ask=(ways,d)=>{const a=field(3),{s}=a,b=bonds({s,temper:[0,1,2].map(()=>alone('beam',{warm:.2})),ways:i=>i<2?ways:[],left:()=>1});s.f[2].x=[0,60,900];s.f[0].x=[0,60,0];s.f[1].x=[d,60,0];s.phase='fight';for(let k=0;k<240;k++){s.tick++;s.time+=STEP;b.step()}return s.f[0].side===s.f[1].side}
  assert.equal(ask(['beam'],100),true);assert.equal(ask(['beam'],200),false);assert.equal(ask(['hold','cut'],100),false);assert.equal(ask(['hold','cut'],30),true)
})
test('whoever stands with somebody of the same light flies back to them when they are far apart',()=>{
  const near=(first)=>{let n=0;for(let seed=1;seed<9;seed++){const a=field(3),{s}=a,g=growth({s,first}),bond=bonds({s,temper:first.map(k=>alone(k)),ways:g.ways,left:()=>1,seat:()=>-1});s.f[1].side=s.f[0].side;s.f[0].x=[0,60,0];s.f[1].x=[170,60,0];s.f[2].x=[60,60,150]
      const m=mind(1,{s,grow:g,bond,left:()=>1,temper:alone(first[1]),seed,ring:()=>260});let ok=false;for(let t=0;t<120*4;t++){for(const f of s.f)f.charge=3e7;Object.assign(s.f[0],{x:[0,60,0],v:[0,0,0]});Object.assign(s.f[2],{x:[60,60,150],v:[0,0,0],down:0});a.step([{...still},m(),{...still}]);if(Math.hypot(...s.f[1].x.map((v,k)=>v-s.f[0].x[k]))<58)ok=true}if(ok)n++}return n}
  assert.ok(near(['beam','beam','cut'])>=7,'of eight: '+near(['beam','beam','cut']))
})
test('a light alone waits while the mate is still gathering',()=>{
  const with_=charge=>{let n=0;for(let seed=1;seed<21;seed++){const a=field(3),{s}=a,first=['beam','beam','cut'],g=growth({s,first}),bond=bonds({s,temper:first.map(k=>alone(k)),ways:g.ways,left:()=>1,seat:()=>-1});s.f[1].side=s.f[0].side;s.f[0].x=[0,60,0];s.f[1].x=[22,60,0];s.f[2].x=[0,60,100];s.f[0].face=[0,0,1];s.f[2].face=[0,0,-1]
      const m=mind(0,{s,grow:g,bond,left:()=>1,temper:alone('beam'),seed,ring:()=>200});for(let t=0;t<120*2;t++){s.time+=STEP;s.tick++;s.f[0].charge=3e7;s.f[1].charge=charge;if(m().power==='beam')n++}}return n}
  const ready=with_(3e7),poor=with_(5e6);assert.ok(ready>20&&poor<ready*.4,JSON.stringify({ready,poor}))
})
test('two people of light keep the room they need in front of them, so their lights can meet before they strike',()=>{
  const far=first=>{const l=[];for(let seed=1;seed<7;seed++){const a=field(3),{s}=a,g=growth({s,first}),bond=bonds({s,temper:first.map(k=>alone(k)),ways:g.ways,left:()=>1,seat:()=>-1});s.f[1].side=s.f[0].side;s.f[0].x=[0,60,0];s.f[1].x=[25,60,0];s.f[2].x=[10,60,40]
      const m=[0,1].map(i=>mind(i,{s,grow:g,bond,left:()=>1,temper:alone(first[i]),seed,ring:()=>200}));for(let t=0;t<120*6;t++){for(const i of [0,1])s.f[i].charge=1e7;Object.assign(s.f[2],{x:[10,60,40],v:[0,0,0],down:0});a.step([m[0](),m[1](),{...still}]);if(t>360&&t%30===0)l.push(Math.hypot(...s.f[0].x.map((v,k)=>v-s.f[2].x[k])))}}l.sort((p,q)=>p-q);return l[l.length>>1]}
  const d=far(['beam','beam','cut']);assert.ok(d>MEET+8,'middle '+d.toFixed(0))
})
test('light that was turned back and then met another goes home to whoever paid for it: the watch knows, and still sees a gift from nowhere',()=>{
  const go=payer=>{const found=[],a=field(4),{s}=a;s.phase='fight';const look=watch({s,a,seed:1,gave:()=>0},{found:f=>found.push(f.kind)});for(const f of s.f)f.charge=4e6;look([]);found.length=0
    s.events.length=0;s.beams=[{by:0,payer,from:[0,0,0],dir:[1,0,0]}];const again=watch({s,a,seed:1,gave:()=>0},{found:f=>found.push(f.kind)});again([]);s.beams=[];s.events=[{type:'seam-open',by:0,to:2,energy:28e6}];s.f[1].charge+=14e6;again([]);return found}
  assert.deepEqual(go(1),[]);assert.deepEqual(go(undefined),['light']);assert.deepEqual(go(3),['light'])
})

// Movement is key: everything somebody can do, they can do while moving. First the law, then the thirty who live by it.
const FLYING={hit:[14,{stroke:[[0,0,0],[1,0,.1]]},'swing'],guard:[60,{guard:true},'guard'],blast:[70,{power:'beam'},'beam'],gather:[60,{gather:true},'gather'],hand:[20,{grab:true},'grab'],pull:[60,{pull:true},'will-pull'],push:[50,{push:true},'will-push'],stone:[60,{power:'hurl'},'hurl'],well:[60,{power:'well'},'well'],step:[90,{power:'step'},'step'],give:[60,{act:'give',mate:2},'give']}
test('each thing there is to do happens at full flight, and nobody has to stop for it',()=>{
  for(const [name,[gap,press,says]] of Object.entries(FLYING)){
    const a=arena({seed:3,city:makeGrid(X,Y,Z,CELL),turns:false,grabs:true,whole:true,might:true,force:true,wakes:true,dives:true,gentle:true,fighters:[0,1,0].map((side,i)=>({name:'c'+i,side,x:[i===1?gap:i*-10,60,-60],mind:false}))}),{s}=a,f=s.f[0]
    for(let n=0;n<240&&s.phase!=='fight';n++)a.step([still,still,still]);for(const q of s.f){q.x=[q.i===1?gap:q.i*-10,60,q.i===1?0:-60];q.p=[0,0,0];q.charge=2e7}
    const lean={...still,move:[0,0,1],boost:true,target:1};for(let n=0;n<400&&f.x[2]<-10;n++)a.step([lean,still,lean]);const before=Math.hypot(...f.v),from=[...f.x];let said=false
    for(let t=0;t<60;t++){a.step([{...lean,...(t&&!['guard','gather','give','pull','push'].includes(name)?{}:press)},still,lean]);said||=s.events.some(e=>e.type===says&&e.by===0)}
    assert.ok(before>200,name);assert.ok(said,`${name} does not happen in flight`)
    // A blow and a hand end at the body they meet. Whatever else you do, you are well on your way.
    if(name!=='hit'&&name!=='hand')assert.ok(Math.hypot(...f.x.map((v,k)=>v-from[k]))>50,`${name} holds you back`)
  }
})
test('with a face straight up or down and no speed, whatever they do still goes with a move',()=>{
  for(const face of [[0,1,0],[0,-1,0],[0,0,1]])for(const kind of ['cut','ram','hold','beam','stone','push'])for(const age of [0,2]){const q=setup(kind,alone(kind),[0,60,30]),f=q.s.f[0];f.face=face;f.v=[0,0,0];if(age)f.hold={to:1,age};let n=0;for(const u of presses(q,120,3))if(u.stroke||u.guard||u.power||u.grab||u.push||u.pull||u.gather||u.throw||u.act){n++;assert.ok(Math.hypot(...u.move)>.3,`${kind} ${face} ${u.move}`)}if(age)assert.ok(n>0)}
})
test('a body that has almost, but not quite, come to rest can still push off',()=>{
  // Seen in match 187 of 200: a speed of 1e-162 m/s squared is nothing, and nothing over nothing stopped the whole match.
  const r=practise(flier(),{v:[0,0,1.453e-162],push:[0,-120000,0],mass:400,dt:1/120});assert.ok([...r.along,...r.turn].every(x=>x>=0&&x<=20),JSON.stringify(r));flier(r)
})
test('nobody among the thirty is ever planted: no gathering, no light, no guard, no throw with a still stick',()=>{
  const found=[],g=games({seed:2,many:12}),look=watch(g,{found:e=>found.push(e)}),did=new Set();let n=0,on=0
  while(!g.result&&g.s.tick<4800){g.step();look(g.hands);for(const f of g.s.f){const u=g.hands[f.i];if(f.out||f.down>0||f.heldBy.length)continue;for(const k of ['stroke','guard','power','grab','push','pull','gather','throw','act'])if(u[k]){did.add(k);n++;if(Math.hypot(...u.move)>.3||u.boost)on++}}}
  assert.equal(on,n);assert.deepEqual(found.filter(e=>e.kind==='planted'),[]);for(const k of ['stroke','guard','power','grab','gather','push'])assert.ok(did.has(k),k)
})
test('the watch sees somebody planted, and a person may stand where they like',()=>{
  for(const [seat,kinds] of [[-1,['planted']],[0,[]]]){const found=[],a=field(3),{s}=a;for(let k=0;k<240&&s.phase!=='fight';k++)a.step([]);s.events.length=0;const look=watch({s,a,seed:1,gave:()=>0,seat},{found:e=>found.push(e.kind)})
    look([{...still,gather:true},{...still,gather:true,move:[1,0,0]},{...still}]);assert.deepEqual(found,kinds)}
})
test('everybody has a hit, a hand and a light from the first second, and only what they came with is better',()=>{
  const a=field(2),g=growth({s:a.s,first:['stone','cut']});for(const k of BASICS)assert.ok(g.can(0,k),k);assert.ok(!g.can(0,'well'));assert.ok(!g.can(0,'push'));assert.deepEqual(g.ways(0),['stone'])
  for(let k=0;k<SEEN;k++)g.deed(0,'beam');assert.deepEqual(g.next(0),{way:'beam',kind:'new',level:1,cost:OPEN},'what you do yourself you learn as well')
  const did={cut:0,hold:0,beam:0};for(let seed=1;seed<4;seed++){const g=games({seed,many:12}),plain=(i,k)=>!g.grow.knows(i,k);while(!g.result&&g.s.tick<4800){g.step();g.hands.forEach((u,i)=>{if(u.stroke&&plain(i,'cut')&&plain(i,'ram'))did.cut++;if(u.grab&&plain(i,'hold'))did.hold++;if(u.power==='beam'&&plain(i,'beam'))did.beam++})}}
  for(const [k,n] of Object.entries(did))assert.ok(n>2,`${k} ${n}`)
})
test('stones in the air and no guard to raise: out of their way, across, at full speed',()=>{
  const q=setup('beam',alone('beam'),[0,60,90]),me=q.s.f[0];me.guardWait=9;me.x=[0,60,0];me.v=[0,0,0];const L=q.s.loose;L.n=1;L.mode[0]=0;L.by[0]=1;L.x.set([0,60,30],0);L.v.set([0,0,-150],0);let u=null;const m=q.mind(5)
  for(let k=0;k<60&&!(u?.boost&&Math.abs(u.move[2])<.5&&Math.hypot(...u.move)>.8);k++){q.s.time+=STEP;me.guardWait=9;u=m()}
  assert.ok(u.boost);assert.ok(Math.abs(u.move[2])<.5,`${u.move}`)
})
test('your own Chimera is one of the thirty by its own name, no stronger and no weaker, and the others are who they were',()=>{
  const a=games({seed:5,many:30}),b=games({seed:5,many:30,own:{name:'Aster'}}),i=b.own;assert.equal(a.own,-1);assert.ok(i>=0);assert.equal(b.people[i].name,'Aster');assert.equal(b.s.f[i].mass,400);assert.equal(b.grow.ways(i).length,a.grow.ways(i).length);assert.ok(b.a.own(i).ready,'its gift is awake');assert.ok(!b.a.own(1)?.ready,'and it is its own')
  for(const p of b.people)if(!p.own){const o=a.people[b.people.indexOf(p)];assert.deepEqual(p,o)}assert.deepEqual(b.s.f.map(f=>f.x),a.s.f.map(f=>f.x));assert.equal(b.s.f[i].charge,a.s.f[i].charge);assert.equal(b.s.f[i].tough,a.s.f[i].tough)
  assert.throws(()=>games({seed:5,own:{name:''}}),RangeError)
})
test('two more of you, in a match: your light is shared to the last joule, what they do is yours, and no promise breaks',()=>{
  const g=games({seed:5,many:30,own:{name:'Aster'}}),found=[],eye=watch(g,{found:f=>found.push(f)}),f=g.s.f[0],far=o=>Math.hypot(o.x[0]-f.x[0],o.x[1]-f.x[1],o.x[2]-f.x[2]);let beside=0,before=null,cut=null
  for(let k=0;k<1500&&!g.result&&!f.out;k++){const o=g.s.f.filter(q=>q.i&&!q.out).sort((p,q)=>far(p)-far(q))[0],l=far(o);if(k===240)before=f.charge
    g.step({seat:0,move:o.x.map((v,j)=>(v-f.x[j])/(l||1)),boost:l>30,stroke:l<6&&k%30===0?'next':null,gather:l>60,...(k===240?{own:true}:null)});eye(g.hands)
    if(k===240)cut=f.charge+g.s.twins[0].two.reduce((n,t)=>n+t.J,0);if(g.s.twins[0].two.some(t=>t.stage===2))beside++}
  assert.ok(beside>60,`${beside} steps beside you`);assert.ok(Math.abs(cut-before)<2.5e6,`${before} before, ${cut} after`);assert.deepEqual(found.map(q=>q.kind),[])
})
test('nobody begins in a corner between walls: from every first place most ways are open',()=>{
  for(const seed of [3,6,7,19,33]){const g=games({seed,own:{name:'Me'}}),solid=(x,y,z)=>g.s.grid.get(Math.floor(x/2+72),Math.floor(y/2),Math.floor(z/2+72))
    for(const f of g.s.f){let open=0;for(let k=0;k<12;k++)for(const t of [.2,.6]){const a=k*Math.PI/6;let ok=1;for(let d=1;d<12&&ok;d+=.75)if(solid(f.x[0]+Math.sin(a)*Math.cos(t)*d,f.x[1]+Math.sin(t)*d,f.x[2]+Math.cos(a)*Math.cos(t)*d))ok=0;open+=ok}
      assert.ok(open>=14,`match ${seed}, number ${f.i}: ${open} of 24 ways are open at ${f.x.map(Math.round)}`)}}
})
test('fast stones are looked for once a step, however many minds ask, and they are the right ones',()=>{
  const v=[[0,0,0],[95,0,0],[60,60,60],[89.9,0,0],[0,-200,0]],s={tick:7,loose:{n:5,mode:[0,0,0,0,3],v:v.flat()}},swift=swiftOf(s),was=swift()
  assert.deepEqual(was,[1,2]);assert.equal(swift(),was,'the same list in the same step');s.tick++;s.loose.v[0]=300;assert.deepEqual(swift(),[0,1,2])
})

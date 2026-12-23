import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCrowd,TURN,FRESH,QUIET,HERE,ROOM} from './crowd.mjs'
import {makeMatch} from '../two/match.mjs'
import {makeGrid} from '../fight/law.mjs'
import {CELL,X,Y,Z} from '../fight/city.mjs'
const sides=[{name:'Sandwich',says:['yes']},{name:'Not a sandwich',says:['no']}],DT=1/120
const empty=()=>makeGrid(X,Y,Z,CELL),fight=(seed=3)=>makeMatch({mode:'versus',level:'fair',seed,city:empty()}),plates=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
// Runs the crowd and the fight together. script(now, say) is asked once a step.
function show({seconds=10,seed=3,script=()=>{},c=makeCrowd({sides}),m=fight(seed),start=0,each}={}){let now=start;const say=(from,text)=>c.say({from,text,at:now});for(let i=0;i<seconds*120;i++){script(i,say,now);c.step(now,m);m.step(c.hands,Math.PI);each?.(i,m,now);now+=DT}return {c,m,now}}
const path=m=>m.s.f.map(f=>[...f.x,plates(f),f.charge])
const at=(n,f)=>(i,say,now)=>{if(i===n)f(say,now)}

test('a person picks a side once and then only types moves',()=>{const c=makeCrowd({sides});assert.deepEqual(c.say({from:'a',text:'yes',at:0}),{side:0,move:null});assert.deepEqual(c.say({from:'a',text:'attack',at:1}),{side:0,move:'strike'});assert.deepEqual(c.say({from:'a',text:'no',at:2}),{side:1,move:null},'they may change their mind');assert.equal(c.say({from:'a',text:'hello there',at:3}),null);assert.deepEqual(c.board(3).playing,[0,1])})
test('who types a move first is put on the smaller side',()=>{const c=makeCrowd({sides});c.say({from:'a',text:'1',at:0});c.say({from:'b',text:'1',at:0});assert.equal(c.say({from:'c',text:'attack',at:1}).side,1);assert.equal(c.say({from:'d',text:'attack',at:1}).side,1);assert.deepEqual(c.board(1).playing,[2,2])})
test('the word most people say is the word, and one person counts once',()=>{
  const c=makeCrowd({sides});for(const p of ['a','b','c'])c.say({from:p,text:'1',at:0})
  for(let k=0;k<50;k++)c.say({from:'a',text:'beam',at:.1+k*.01});c.say({from:'b',text:'block',at:.2});c.say({from:'c',text:'block',at:.3});assert.equal(c.board(.7).word[0],'guard')
  c.say({from:'b',text:'beam',at:.8});assert.equal(c.board(.9).word[0],'beam','the last thing somebody said is what they mean')
})
test('a tie goes to the word that was there first, not to the louder one',()=>{const c=makeCrowd({sides});c.say({from:'a',text:'1',at:0});c.say({from:'b',text:'1',at:0});c.say({from:'a',text:'block',at:1});c.say({from:'b',text:'beam',at:1.1});for(let k=0;k<30;k++)c.say({from:'b',text:'beam',at:1.2+k*.01});assert.equal(c.board(1.6).word[0],'guard')})
test('three who agree fight exactly as well as three hundred',()=>{
  const with_=n=>show({seconds:12,script:(i,say)=>{if(i===0)for(let p=0;p<n;p++)say('p'+p,'1');if(i%240===30)for(let p=0;p<n;p++)say('p'+p,['attack','beam','block','grab'][(i/240|0)%4])}}).m
  assert.deepEqual(path(with_(3)),path(with_(300)))
})
test('fifty copies of one person change nothing',()=>{const go=k=>show({seconds:8,script:(i,say)=>{if(i===10){say('a','1');say('b','2')}if(i===60)for(let n=0;n<k;n++)say('a','attack');if(i===60)say('b','block')}}).m;assert.deepEqual(path(go(1)),path(go(50)))})
test('it is the same crowd on either side: each hand is asked the same way',()=>{
  const go=flip=>{const c=makeCrowd({sides}),seen=[[],[]];show({c,seconds:6,script:(i,say)=>{if(i===5){say('a',flip?'2':'1');say('b',flip?'1':'2')}if(i===40){say('a','beam');say('b','block')}},each:()=>seen.forEach((s,k)=>s.push([c.hands[k].held.guard,c.board(1).playing[k]].join()))});return seen}
  const x=go(false),y=go(true);assert.deepEqual(x[0],y[1]);assert.deepEqual(x[1],y[0])
})
test('a word is done within a turn, by the body of that side and nobody else',()=>{
  let when=-1;const {m}=show({seconds:2+TURN+1,script:(i,say)=>{if(i===0){say('a','1');say('b','2')}if(i===240)say('a','block')},each:(i,m)=>{if(when<0&&i>240&&m.s.f[0].wantGuard)when=(i-240)/120;assert.ok(!m.s.f[1].wantGuard)}});assert.ok(when>0&&when<=TURN+.1,'after '+when)
})
test('an attack goes there and lands',()=>{for(const seed of [1,2,3,4]){const m=fight(seed),was=plates(m.s.f[1]);show({m,seconds:9,script:(i,say)=>{if(i===0){say('a','1');say('b','2')}if(i>200&&i%180===0){say('a','attack');say('b','block')}}});assert.ok(plates(m.s.f[1])<was||m.s.f[1].guard<1,'seed '+seed)}})
test('grab catches, and whoever holds somebody throws them on the next word or by themselves',()=>{let held=0,freed=0;for(const seed of [1,2,3,4,5]){let h=false;show({m:fight(seed),seconds:12,script:(i,say)=>{if(i===0){say('a','1');say('b','2')}if(i>200&&i%180===0)say('a','grab')},each:(i,m)=>{const on=!!m.s.f[0].hold;if(on&&!h){h=true;held++}if(!on&&h){h=false;freed++}}})}assert.ok(held>=3,'caught '+held);assert.ok(freed>=held-1,'freed '+freed)})
test('left is left on the picture, and up is up',()=>{for(const [w,k,s] of [['left',0,1],['right',0,-1],['up',1,1],['down',1,-1]]){let a,b;show({seconds:5,script:(i,say)=>{if(i===0){say('a','1');say('b','2')}if(i===300)say('a',w)},each:(i,m)=>{if(i===299)a=[...m.s.f[0].x];if(i===360)b=[...m.s.f[0].x]}});assert.ok((b[k]-a[k])*s>1,w+' went '+(b[k]-a[k]).toFixed(1))}})
test('it moves both ways and does not hit by itself: between two words a side waits, near and looking',()=>{const {m}=show({seconds:14,script:(i,say)=>{if(i%600===0){say('a','1');say('b','2')}},each:(i,m)=>{for(const f of m.s.f)assert.notEqual(f.act?.kind,'strike')}});const [a,b]=m.s.f,d=Math.hypot(a.x[0]-b.x[0],a.x[2]-b.x[2]);assert.ok(d<60,'apart '+d)})
test('nobody there: the house fights for that side, and hands it over at the next word',()=>{
  const c=makeCrowd({sides}),m=fight();c.step(0,m);assert.deepEqual(c.board(0).house,[true,true]);assert.ok(m.s.minds[0]&&m.s.minds[1],'both have a mind of their own')
  c.say({from:'a',text:'2',at:1});c.step(1,m);assert.deepEqual(c.board(1).house,[true,false]);assert.equal(m.s.minds[1],false);assert.ok(m.s.minds[0])
  c.step(1+QUIET-.1,m);assert.equal(c.board(1+QUIET-.1).house[1],false);c.step(1+QUIET+.1,m);assert.equal(c.board(1+QUIET+.1).house[1],true);assert.ok(m.s.minds[1])
  c.say({from:'a',text:'block',at:40});c.step(40,m);assert.equal(c.board(40).house[1],false)
})
test('a new round finds the same people on the same sides',()=>{const c=makeCrowd({sides}),one=show({c,seconds:3,script:at(0,say=>{say('a','1');say('b','2')})}),m=fight(9);let did=false;show({c,m,start:one.now,seconds:5,script:at(260,say=>say('a','attack')),each:(i,m)=>{did||=m.s.f[0].act?.kind==='strike'}});assert.deepEqual(c.board(one.now+4).playing,[1,1]);assert.ok(did,'the word reached the new round')})
test('a word is forgotten after a while, and a person too',()=>{const c=makeCrowd({sides});c.say({from:'a',text:'1',at:0});c.say({from:'a',text:'beam',at:1});assert.equal(c.board(1.1).word[0],'beam');assert.equal(c.board(1+FRESH+.1).word[0],null);assert.equal(c.board(100).playing[0],1);assert.equal(c.board(1000).playing[0],0)})
test('nothing that was typed and nobody who typed can be found again',()=>{const c=makeCrowd({sides});c.say({from:'SECRET-PERSON',text:'yes',at:0});c.say({from:'SECRET-PERSON',text:'attack him SECRET',at:1});c.say({from:'SECRET-PERSON',text:'ataca',at:1});c.step(2,fight());const all=JSON.stringify([c,c.board(2),c.hands]);assert.ok(!/SECRET|ataca|yes/.test(all),all.slice(0,200));assert.deepEqual(Object.keys(c.board(2)).sort(),['agree','house','playing','word'])})
test('a hundred thousand strangers do not fill the memory, and a line costs next to nothing',()=>{const c=makeCrowd({sides}),t=performance.now();for(let k=0;k<1e5;k++)c.say({from:'p'+k,text:k%2?'attack':'2',at:k*.001});assert.ok(!process.env.SPEED||performance.now()-t<3000);const [a,b]=c.board(100).playing;assert.ok(a+b<=ROOM,'kept '+(a+b))})
test('nonsense does nothing',()=>{const c=makeCrowd({sides});for(const l of [null,undefined,{},{from:null,text:'1',at:0},{from:'a',text:null,at:0},{from:'a',text:'1',at:NaN},{from:{},text:'1',at:0},{from:'',text:'1',at:0},{from:'__proto__',text:'hello',at:0}])assert.equal(c.say(l),null);assert.deepEqual(c.board(0).playing,[0,0]);assert.throws(()=>makeCrowd({sides:[sides[0]]}),RangeError);assert.throws(()=>makeCrowd(),RangeError)})
test('two hands, as the fight knows them',()=>{const c=makeCrowd({sides});assert.equal(c.hands.length,2);for(const h of c.hands){assert.deepEqual(h.stick,[0,0]);assert.deepEqual(h.held,{boost:false,guard:false,up:false,down:false});for(const f of ['take','asked'])assert.equal(typeof h[f],'function')}})
test('agree says how much of a side means the same, from nothing to all',()=>{const c=makeCrowd({sides});for(const p of 'abcd')c.say({from:p,text:'1',at:0});assert.equal(c.board(.1).agree[0],0);for(const p of 'abc')c.say({from:p,text:'beam',at:1});c.say({from:'d',text:'up',at:1});assert.equal(c.board(1.1).agree[0],.75)})
test('whoever has not typed for three minutes makes room on their side',()=>{const c=makeCrowd({sides});c.say({from:'a',text:'1',at:0});c.say({from:'b',text:'1',at:0});c.say({from:'c',text:'2',at:0});assert.equal(c.say({from:'d',text:'attack',at:HERE+1}).side,0,'an empty room: the first seat again');assert.deepEqual(c.board(HERE+1).playing,[1,0])})
test('what somebody is called is never kept, only a mark nobody can read back',()=>{const seen=[],real=Map.prototype.set,add=Set.prototype.add;Map.prototype.set=function(k,v){seen.push(k,v);return real.call(this,k,v)};Set.prototype.add=function(v){seen.push(v);return add.call(this,v)};try{const c=makeCrowd({sides});c.say({from:'SomebodyReal',text:'1 beam',at:0});c.say({from:'SomebodyReal',text:'attack',at:1});c.board(1)}finally{Map.prototype.set=real;Set.prototype.add=add}assert.ok(seen.length>2);const text=v=>typeof v==='string'?v:JSON.stringify(v)??'';assert.ok(seen.every(v=>!/somebodyreal/i.test(text(v))))})
test('saying a word again does not make it last longer',()=>{const c=makeCrowd({sides});c.say({from:'a',text:'1 beam',at:0});c.say({from:'a',text:'beam',at:FRESH-1});assert.equal(c.board(FRESH-.1).word[0],'beam');assert.equal(c.board(FRESH+.1).word[0],null)})
test('a word is used up when it happens, and the same person can say it again at once',()=>{const c=makeCrowd({sides});let first=null,left=null,again=null;show({c,seconds:4,script:(i,say)=>{if(i===10||i===250)say('a','1 guard')},each:(i,m,now)=>{if(i===20)first=c.hands[0].held.guard,left=c.board(now).word[0];if(i===240)assert.equal(c.hands[0].held.guard,false,'over after its time');if(i===260)again=c.hands[0].held.guard}});assert.equal(first,true);assert.equal(left,null);assert.equal(again,true)})

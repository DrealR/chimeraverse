import test from 'node:test'
import assert from 'node:assert/strict'
import {makeMatch,levels,LATE,NEARBY,CENTRE} from './match.mjs'
import {makeSeats} from './seats.mjs'
import {makeGrid} from '../fight/law.mjs'
import {CELL,X,Y,Z} from '../fight/city.mjs'
const empty=()=>makeGrid(X,Y,Z,CELL),plates=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)
const two=(more={})=>{const seats=makeSeats(),m=makeMatch({mode:'beside',level:'fair',seed:3,city:empty(),...more});m.take(0);m.take(1);return {m,seats,h:[seats.hand('keys:left'),seats.hand('keys:right')]}}
const run=(m,h,n,each)=>{for(let i=0;i<n;i++){each?.(i);m.step(h,Math.PI)}}
const begin=(m,h)=>run(m,h,400,()=>0)
test('two people stand on one side, and the rivals on the other',()=>{const {m}=two();assert.deepEqual(m.s.f.map(f=>f.side),[0,0,1,1]);assert.deepEqual(m.s.minds.slice(0,2),[false,false]);assert.ok(m.s.minds[2]&&m.s.minds[3])})
test('against each other there are only the two of them',()=>{const {m}=two({mode:'versus'});assert.deepEqual(m.s.f.map(f=>f.side),[0,1]);assert.deepEqual(m.s.minds,[false,false])})
test('until the round begins nobody can hurt anybody, and it begins within two seconds',()=>{const {m,h}=two();const was=m.s.f.map(plates);let n=0;while(m.phase==='count'&&n<600){m.step(h,Math.PI);n++}assert.equal(m.phase,'fight');assert.ok(n<=240,'took '+n+' steps');assert.deepEqual(m.s.f.map(plates),was)})
test('a press on either hand begins a blow on the very next step, both at once',()=>{
  const {m,seats,h}=two();while(m.phase==='count')m.step(h,Math.PI);run(m,h,30)
  seats.key('KeyF',true,m.now);seats.key('KeyL',true,m.now);m.step(h,Math.PI);assert.equal(m.s.f[0].act?.kind,'strike');assert.equal(m.s.f[1].act?.kind,'strike')
})
test('left is left on the glass, whichever way the lens looks',()=>{
  const {m,seats,h}=two();while(m.phase==='count')m.step(h,0);seats.key('KeyD',true,m.now);for(let i=0;i<60;i++)m.step(h,0);assert.ok(m.s.f[0].v[0]>15,'east at yaw 0');const {m:b,seats:q,h:k}=two();while(b.phase==='count')b.step(k,Math.PI);q.key('KeyD',true,b.now);for(let i=0;i<60;i++)b.step(k,Math.PI);assert.ok(b.s.f[0].v[0]<-15,'and west at half a turn')
})
test('somebody who fell is picked up by a friend who stays near, and stands up with armour',()=>{
  const {m,h}=two();while(m.phase==='count')m.step(h,Math.PI);const [a,b]=m.s.f;m.shatter(1);m.step(h,Math.PI);run(m,h,20);assert.equal(b.out,true);assert.equal(m.s.phase,'fight','the other one fights on')
  for(let i=0;i<600&&b.out;i++){a.x=[b.x[0]+NEARBY*.5,b.x[1]+1,b.x[2]];a.v=[0,0,0];a.p=[0,0,0];a.down=0;m.step(h,Math.PI)}
  assert.equal(b.out,false);assert.ok(plates(b)>plates(a)*.4);assert.equal(m.picked,1)
})
test('nobody picks up a rival, and in a duel nobody is picked up',()=>{const {m}=two({mode:'versus'});assert.equal(m.canLift(0),-1);const q=two().m;q.s.f[2].out=true;q.s.f[2].x=[...q.s.f[0].x];assert.equal(q.canLift(0),-1)})
test('no clock ends a round: with nobody beaten it goes on for as long as it takes',()=>{const {m,h}=two({mode:'versus'});let n=0;while(m.phase!=='over'&&n++<120*400)m.step(h,Math.PI);assert.equal(m.phase,'fight');assert.ok(m.time>390)})
test('late in a round every shell wears faster, the same for all, and a new round begins with whole ones',()=>{
  const {m,h}=two({mode:'versus'});const at=s=>{while(m.time<s)m.step(h,Math.PI);return m.s.f.map(f=>f.tough)},early=at(10),edge=at(LATE-1),late=at(LATE+60),later=at(LATE+240)
  assert.deepEqual(early,edge);for(const i of [0,1]){assert.ok(late[i]<edge[i]*.6);assert.ok(later[i]<late[i]*.5);assert.ok(Math.abs(late[i]/edge[i]-late[0]/edge[0])<1e-9)}
  m.shatter(1);let n=0;while(m.phase==='fight'&&n++<600)m.step(h,Math.PI);m.again();n=0;while(m.phase!=='fight'&&n++<2400)m.step(h,Math.PI);assert.ok(m.time<1);assert.deepEqual(m.s.f.map(f=>f.tough),early)
})
test('a round ends when one side is beaten, and the same button plays again',()=>{
  const {m,h}=two();while(m.phase==='count')m.step(h,Math.PI);for(const f of m.s.f.slice(2))m.shatter(f.i)
  let n=0;while(m.phase==='fight'&&n++<600)m.step(h,Math.PI);assert.equal(m.phase,'over');assert.equal(m.won,0);assert.deepEqual(m.tally,[1,0])
  m.again();n=0;while(m.phase!=='fight'&&n++<2400)m.step(h,Math.PI);assert.equal(m.phase,'fight');assert.ok(n<=600,'a new round within five seconds, took '+(n/120).toFixed(1));assert.ok(m.s.f.every(f=>!f.out&&plates(f)>=m.full(f.i)-1),'everyone is whole again')
})
test('a chair nobody sits in is played by the machine, and can be taken at any moment',()=>{
  const m=makeMatch({mode:'beside',level:'easy',seed:3,city:empty()}),seats=makeSeats();m.take(0);assert.equal(!!m.s.minds[1],true);const h=[seats.hand('keys:left'),null];run(m,h,500);assert.ok(Math.hypot(...m.s.f[1].v)>1,'it flies by itself');m.take(1);assert.equal(m.s.minds[1],false);m.leave(1);assert.equal(!!m.s.minds[1],true)
})
test('everything pressed at once, on both hands, for a whole round, breaks nothing',()=>{
  const {m,seats,h}=two({level:'hard'}),keys='KeyW KeyA KeyD KeyF KeyG KeyR KeyT KeyC KeyX KeyZ KeyE KeyQ ShiftLeft ArrowUp ArrowLeft KeyL KeyK KeyO KeyI KeyJ KeyN KeyM KeyP Semicolon ShiftRight'.split(' ')
  for(let i=0;i<120*30;i++){if(i%9===0)for(const [k,c] of keys.entries())seats.key(c,(i/9+k)%3<2,m.now);m.step(h,Math.PI);if(i%60===0)for(const f of m.s.f)assert.ok(f.x.every(Number.isFinite)&&Number.isFinite(f.charge))}
})
test('two people who fly apart are held within reach of one picture',()=>{
  const {m,seats,h}=two({level:'easy'});while(m.phase==='count')m.step(h,Math.PI);for(const c of ['KeyA','ShiftLeft','ArrowRight','ShiftRight'])seats.key(c,true,m.now);let far=0
  for(let i=0;i<600;i++){m.step(h,Math.PI);const [a,b]=m.s.f;if(a.down<=0&&b.down<=0)far=Math.max(far,Math.hypot(a.x[0]-b.x[0],a.x[2]-b.x[2]))}
  assert.ok(far<150,'went '+far.toFixed(0)+' m apart')
})
test('the bay is a bowl: whoever is thrown comes back, and nobody is far from the picture for long',()=>{
  const {m,h}=two();while(m.phase==='count')m.step(h,Math.PI);let far=0;for(let k=0;k<6;k++){m.a.throw(2,[Math.sin(k)*260,140,Math.cos(k)*260]);for(let i=0;i<360;i++){m.step(h,Math.PI);const x=m.s.f[2].x;far=Math.max(far,Math.hypot(x[0]-CENTRE[0],x[2]-CENTRE[2]),x[1]*1.4)}}assert.ok(far<190,'went '+far.toFixed(0))
})
test('nobody who plays is kept from playing: knocked down for a third of a second at most, and not again at once',()=>{
  const seats=makeSeats(),m=makeMatch({level:'hard',seed:4,city:makeGrid(X,Y,Z,CELL)}),h=[seats.hand('pad:0'),seats.hand('pad:1')];m.take(0);m.take(1);const run=[0,0],up=[9,9];let longest=0,soonest=9,times=0
  for(let n=0;n<120*40&&m.phase!=='over';n++){m.step(h,Math.PI);if(m.phase!=='fight')continue;for(const i of [0,1]){const f=m.s.f[i];if(f.out){run[i]=0;up[i]=9;continue}if(f.down>0){if(!run[i]&&up[i]<9){soonest=Math.min(soonest,up[i]);times++}run[i]+=1/120;longest=Math.max(longest,run[i])}else{if(run[i])up[i]=0;run[i]=0;up[i]+=1/120}}}
  assert.ok(times>3,'nobody was hit');assert.ok(longest<.36,'down for '+longest.toFixed(2));assert.ok(soonest>=.55,'down again after '+soonest.toFixed(2))
})
test('the rivals give the first second away',()=>{
  for(const level of ['easy','fair','hard'])for(let seed=1;seed<4;seed++){const seats=makeSeats(),m=makeMatch({level,seed,city:makeGrid(X,Y,Z,CELL)}),h=[seats.hand('pad:0'),seats.hand('pad:1')];m.take(0);m.take(1);while(m.phase==='count')m.step(h,Math.PI);for(let n=0;n<120;n++){m.step(h,Math.PI);assert.ok(m.s.f.slice(0,2).every(f=>f.down<=0&&!f.heldBy.length),level+' '+seed+' after '+(n/120).toFixed(2))}}
})

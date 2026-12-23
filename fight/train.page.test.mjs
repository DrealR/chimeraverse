// The training room, on the real page, run where there is no screen.
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from './fakepage.mjs'
import {lens} from './voyage.mjs'
const page=openPage({search:'?train'});await import('./play.mjs?train');const C=globalThis.chimera
const frames=(n,dt=1/60)=>{for(let i=0;i<n;i++)C.one(dt)},S=()=>C.cities[C.here].s,far=(a,b)=>Math.hypot(...a.map((v,k)=>v-b[k]))
// Everyone still, full and close, in the fight, with nobody deciding for them.
function gather(charge=2e7){const s=S();for(let i=0;i<20&&s.phase!=='fight';i++)frames(60);assert.equal(s.phase,'fight');C.cities[0].drop();s.minds.fill(false);s.seams.length=0;s.beams.length=0;s.f.forEach((f,i)=>{f.x=i===4?[90,95,0]:[-40+i*5,90,i%2*4];f.v=[0,0,0];f.p=[0,0,0];f.charge=charge;f.down=0;f.act=null;f.guard=-1;f.wait=0;f.seam=f.draw=null;f.wish=null});return s}
test('it opens with five of them, draws, and stays inside its caps',()=>{
  assert.ok(C.training);C.open();C.ears.start();frames(60*14);assert.equal(S().f.length,5);assert.ok(page.seen.mostCubes>1500&&page.seen.mostCubes<=26000,'cubes '+page.seen.mostCubes);assert.ok(page.seen.mostAirs<=7000,'glows '+page.seen.mostAirs)
  assert.match(page.get('name0').textContent,/Aster/);assert.match(page.get('name1').textContent,/Wizard/)
})
test('the door of the training room says which fight is behind it',()=>assert.match(page.get('place').textContent,/^You and three sisters against the Wizard$/))
test('hold R and everyone gives: the light grows over you, and letting go throws it',()=>{
  const s=gather();page.down('KeyR');frames(150);assert.ok(s.f[0].call,'the light is up');assert.ok(s.f[0].call.count>40,'lights '+s.f[0].call.count);const shells=page.seen.shells;assert.ok(shells>0);page.up('KeyR');frames(3);assert.equal(s.f[0].call,null);assert.ok(s.beams.some(b=>b.crowd),'thrown')
})
test('hold V and a friend gets your light; X mends; the keys rest when you lift them',()=>{
  const s=gather(),had=s.f.map(f=>f.charge);page.down('KeyV');frames(30);assert.ok(s.f[0].charge<had[0],'gave '+s.f[0].charge+' '+s.phase+' '+s.f[0].giving+' '+s.f[0].flow);assert.ok(s.f.slice(1,4).some((f,i)=>f.charge>had[i+1]));page.up('KeyV');frames(2);const now=s.f[0].charge;frames(20);assert.ok(s.f[0].charge>=now-1e3,'only the glow it always had leaks, about 15 J/s')
  page.down('KeyX');frames(4);assert.ok(s.f[0].mending);page.up('KeyX');frames(3);assert.ok(!s.f[0].mending)
})
test('B trades places when a friend says yes, and the picture goes with you without a jump',()=>{
  const s=gather();s.f[2].x=[-10,96,30];const eye=()=>lens(C.shot).eye;frames(20);s.f[2].wish={act:'tag',to:0,until:s.time+1};const before=eye(),stood=far(before,s.f[0].x);const me=[...s.f[0].x],her=[...s.f[2].x];page.down('KeyB');frames(3);page.up('KeyB');assert.ok(far(s.f[0].x,her)<4,'I am where she was');assert.ok(far(s.f[2].x,me)<4);assert.ok(far(eye(),before)<12,'the lens moved '+far(eye(),before));frames(130);assert.ok(far(eye(),s.f[0].x)<stood+15,'in two seconds it stands as near me as it did before: '+far(eye(),s.f[0].x)+' '+stood)
})
test('N makes one body of two, both dresses on it, and N again makes two',()=>{
  const s=gather();s.f[1].wish={act:'join',to:0,until:s.time+1.5};page.down('KeyN');frames(4);page.up('KeyN');frames(60);assert.ok(s.f[0].joined,'one body');assert.equal(s.f[1].within,0);frames(30);page.down('KeyN');frames(3);page.up('KeyN');frames(5);assert.ok(!s.f[0].joined);assert.ok(far(s.f[0].x,s.f[1].x)<30)
})
test('Tab and words change who you fly, and the one you leave goes on alone',()=>{
  const s=gather();page.down('Tab');assert.equal(C.me,1);assert.equal(s.minds[0],true);assert.equal(s.minds[1],false);frames(20);C.send('be Ra');assert.equal(C.me,3);assert.match(page.say().at(-1),/You are Ra/);frames(20);C.send('Be Aster');assert.equal(C.me,0);frames(5)
})
test('words reach a friend by name, and there is one sky here',()=>{
  const s=gather();s.minds.fill(false);C.send('give Ra my energy');const had=s.f[3].charge;frames(40);assert.ok(s.f[3].charge>had,'Ra got it');C.send('Take us to Lantern Reach');assert.match(page.say().at(-1),/one sky/);assert.equal(C.trip,null)
})
test('a long fight never sends a number that is not one, and the rounds go on',()=>{
  const s=S();s.minds.fill(true);const from=s.round;C.run(70,1/60);frames(120);assert.ok(s.round>=from);assert.equal(C.trip,null,'the training room never travels');assert.ok(page.seen.mostAirs<=7000&&page.seen.mostCubes<=26000)
})

// What reaches the ears in one picture, and which side each blow is on.
const heard=n=>{const hum=C.ears.hum,play=C.ears.play,out={hum:[],play:[]};C.ears.hum=x=>{out.hum.push(x);hum(x)};C.ears.play=(...a)=>{out.play.push(a);return play(...a)};try{frames(n)}finally{C.ears.hum=hum;C.ears.play=play}return out}
test('the score hears the one you fly against the Wizard, and the light friends lend you',()=>{
  const s=gather();s.f[4].charge=3e7;let h=heard(1).hum[0];assert.deepEqual(h.fight.f.map(f=>f.i),[0,4]);assert.equal(h.world,'spark');assert.ok(!h.more?.friends,'nobody lends yet')
  page.down('KeyR');h=heard(150).hum.at(-1);const c=C.cities[0].together().calls[0];assert.ok(c.count>0);assert.deepEqual(h.more.friends,{n:c.count,r:c.r});page.up('KeyR');frames(3)
  C.become(2);h=heard(1).hum[0];assert.deepEqual(h.fight.f.map(f=>f.i),[2,4]);C.become(0)
})
test('a blow of the Wizard is the rival\'s to the score, a sister\'s is nobody\'s',()=>{
  const s=gather();s.events??=[];const a=C.cities[0],step=a.step;a.step=u=>{step(u);for(const by of [0,2,4])s.events.push({type:'hit',at:[-30,90,0],energy:5e6,by})}
  try{const got=heard(2).play.filter(p=>p[0].type==='hit'&&p[0].energy===5e6);assert.ok(got.length>=3);for(const p of got)assert.equal(p[3],{0:0,2:-1,4:1}[p[0].by])}finally{a.step=step}
})

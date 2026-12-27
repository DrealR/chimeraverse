// Two more of you: the cut, the way there and back, and that it all holds when time goes back, when a round is over and on the way to space.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {next,third,left} from './more-rattle/laws.mjs'
import {cases} from './more-rattle/cases.mjs'
import {arena,STEP,FULL} from './arena.mjs'
import {copy,back} from './kept.mjs'
import {carry} from './aloft.mjs'
import {cut,IN,BORN,BESIDE,GOES,LIGHT,HOME,MORE} from './more.mjs'
import {OWNS} from './own.mjs'
const still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},press={...still,own:true}
const open=(o={})=>arena({seed:7,whole:true,pours:true,might:true,minds:[false,false],owns:['reemy','aster'],...o})
const run=(a,n,u=[still,still])=>{const E=[];for(let i=0;i<n;i++){a.step(typeof u==='function'?u(i):u);E.push(...a.s.events)}return E}
const near=(a,d=4)=>{const [f,o]=a.s.f;f.x=[0,60,0];o.x=[d,60,0];for(const g of [f,o]){g.v=[0,0,0];g.p=[0,0,0];g.trail=[]}a.forget()}
const parts=E=>E.filter(e=>e.type==='more').map(e=>e.part),sum=a=>a.s.f[0].charge+a.s.twins[0].two.reduce((n,t)=>n+t.J,0)
test('every cell of the whole-number rule is the answer written before it',()=>{for(const [name,rule] of Object.entries({next,third,left}))for(let a=0;a<256;a++)for(let b=0;b<256;b++)if(rule(a,b)!==cases[name](a,b))assert.fail(`${name}(${a},${b})`)})
test('three shares are the whole, to the last joule',()=>{for(const J of [0,1,2,3,255,256,8e6,8000001,39999999,4e7,123456.789]){const n=cut(J);assert.equal(n,Math.floor(Math.floor(J)/3));assert.equal((J-2*n)+n+n,J)}})
test('one press: two more step out, and the light of all three is what you had',()=>{
  const a=open();near(a,40);run(a,5);const had=a.s.f[0].charge;assert.equal(a.own(0).name,MORE.name);const E=run(a,1,[press,still]);assert.deepEqual(parts(E),['split']);assert.ok(Math.abs(sum(a)-had)<.2,'a body at rest leaks an eighth of a joule a step, and that is all');assert.ok(a.s.twins[0].two.every(t=>t.stage===BORN&&Math.abs(t.J-had/3)<=1))
  run(a,90);const [f]=a.s.f;for(const t of a.s.twins[0].two){assert.equal(t.stage,BESIDE);const d=Math.hypot(...t.x.map((v,k)=>v-f.x[k]));assert.ok(d>2.5&&d<11,'beside you, not in you: '+d)}
  const [p,q]=a.s.twins[0].two;assert.ok(Math.hypot(...p.x.map((v,k)=>v-q.x[k]))>3);assert.equal(a.own(0).name,MORE.home);assert.equal(a.own(0).out,true)
})
test('press again: they run home with what is theirs, nothing made and nothing lost',()=>{
  const a=open();near(a,60);run(a,5);run(a,1,[press,still]);run(a,100);const all=sum(a),E=run(a,200,i=>[i<6?press:still,still]);assert.ok(a.s.twins[0].two.every(t=>t.stage===IN&&t.J===0));assert.ok(Math.abs(sum(a)-all)<200*.13,'the same light');assert.equal(parts(E).filter(p=>p==='in').length,2)
  assert.deepEqual(parts(run(a,2,[press,still])),['wait']);run(a,300);assert.deepEqual(parts(run(a,1,[press,still])),['split'])
})
test('they strike from their own side a beat after you, out of their own share',()=>{
  const a=open();near(a,40);a.s.f[0].charge=3e7;run(a,2);run(a,1,[press,still]);run(a,80);near(a,3.5);const t0=a.s.twins[0].two.map(t=>t.J),stroke=[[0,0,0],[1,-.2,.11]]
  const E=run(a,140,i=>[i===10?{...still,stroke}:still,still]);const hits=E.filter(e=>e.type==='more'&&e.part==='hit');assert.ok(hits.length>=1,parts(E).join());const own=E.find(e=>e.type==='hit'&&e.by===0);if(own)assert.ok(hits.every(h=>h.tick>own.tick-20))
  assert.ok(a.s.twins[0].two.some((t,k)=>t.J<t0[k]));assert.ok(hits.every(h=>h.chips>=0))
})
test('a good blow makes one of them light, and the light runs home',()=>{
  const a=open();near(a,60);run(a,2);run(a,1,[press,still]);run(a,90);const q=a.s.twins[0],t=q.two[0],o=a.s.f[1],all=sum(a);let E=[]
  for(let i=0;i<90&&!parts(E).includes('popped');i++){o.x=[t.x[0]+2.2,t.x[1],t.x[2]];o.v=[0,0,0];o.p=[0,0,0];a.step([still,i===2?{...still,stroke:[[0,0,0],[-1,-.2,.11]]}:still]);E.push(...a.s.events)}
  assert.ok(parts(E).includes('popped'),parts(E).join());assert.equal(t.stage,LIGHT);o.x=[-90,60,-90];o.v=[0,0,0];o.p=[0,0,0];E=run(a,420);assert.ok(parts(E).includes('back'),parts(E).join());assert.equal(t.stage,IN);assert.ok(sum(a)>=all-600*.13,'its share is yours again')
})
test('whoever is near enough catches the light',()=>{
  const a=open();near(a,60);run(a,2);run(a,1,[press,still]);run(a,90);const t=a.s.twins[0].two[1],o=a.s.f[1];o.charge=1e6;let E=[]
  for(let i=0;i<200&&!parts(E).includes('caught');i++){o.x=[t.x[0]+1.6,t.x[1],t.x[2]];o.v=[0,0,0];o.p=[0,0,0];a.step([still,i===2?{...still,stroke:[[0,0,0],[-1,-.2,.11]]}:still]);E.push(...a.s.events)}
  const c=E.find(e=>e.part==='caught');assert.ok(c,parts(E).join());assert.ok(o.charge>1e6);assert.ok(c.energy>0)
})
test('three beams are one: they pour their own light into yours',()=>{
  const a=open();near(a,50);a.s.f[0].charge=3.6e7;run(a,2);run(a,1,[press,still]);run(a,90);const t0=a.s.twins[0].two[0].J;run(a,160,()=>[{...still,power:'beam',pouring:true},still]);assert.ok(a.s.twins[0].two[0].J<t0,'one of them gave light to the beam')
})
test('held while they are out: you trade places with one of them',()=>{
  const a=open();near(a,50);run(a,2);run(a,1,[press,still]);run(a,90);const x=[...a.s.f[0].x],y=a.s.twins[0].two.map(t=>[...t.x]),E=run(a,50,[press,still]),e=E.find(e=>e.part==='trade');assert.ok(e,parts(E).join());assert.ok(y.some(p=>Math.hypot(...p.map((v,k)=>v-e.into[k]))<6));assert.ok(Math.hypot(...x.map((v,k)=>v-e.from[k]))<6);assert.equal(parts(run(a,30)).includes('in'),false,'a hold is not a call')
})
test('what they did is in your next heavy blow, once, and you pay for it',()=>{
  const a=open();near(a,3);run(a,2);const q=a.s.twins[0];q.fist=2e6;q.fistFor=5;const f=a.s.f[0],had=f.charge;const E=run(a,40,i=>[i===1?{...still,stroke:[[0,0,0],[1.5,.2,.1]]}:still,still]);const one=E.find(e=>e.part==='one');assert.ok(one,parts(E).join());assert.equal(q.fist,0);assert.ok(one.energy>0&&one.energy<=had*MORE.most+1)
})
test('going back five seconds brings the three of you back, and the same hands make the same fight',()=>{
  const a=open({minds:[false,true],turns:false});near(a,30);run(a,3);run(a,1,[press,null]);run(a,120,[still,null]);const at=copy([a]),was=a.print(),u=i=>[i%50===10?{...still,stroke:[[0,0,0],[1,-.2,.11]]}:i===200?press:{...still,move:[.4,0,.3]},null];run(a,400,u);const one=a.print();back(at);assert.equal(a.print(),was);run(a,400,u);assert.equal(a.print(),one)
  assert.equal(typeof structuredClone(a.s.twins),'object','plain, all of it')
})
test('two fights with the same seed and the same hands are the same',()=>{const go=()=>{const a=open({minds:[false,true]});near(a,20);run(a,600,i=>[i%240===5?press:i%37===0?{...still,stroke:[[0,0,0],[.2,1,.11]]}:still,null]);return a.print()};assert.equal(go(),go())})
test('a round that is over calls them in, and the next one begins with one of you',()=>{
  const a=open();near(a,40);run(a,2);run(a,1,[press,still]);run(a,90);for(let i=0;i<4000&&a.s.phase==='fight';i++){a.s.f[1].armour.cells.fill(0);a.s.f[1].bitten=true;a.step([still,still])}assert.notEqual(a.s.phase,'fight');for(let i=0;i<4000&&a.s.phase!=='fight';i++)a.step([still,still]);assert.equal(a.s.phase,'fight');assert.ok(a.s.twins[0].two.every(t=>t.stage===IN&&t.J===0));assert.equal(a.s.f[0].charge,8e6)
})
test('they come along to space and nothing stays behind',()=>{
  const a=open(),b=open({city:'sky'});near(a,30);run(a,2);run(a,1,[press,still]);run(a,90);const J=a.s.twins[0].two.map(t=>t.J),d=a.s.twins[0].two.map(t=>t.x.map((v,k)=>v-a.s.f[0].x[k]));carry(a,b,{by:[0,500,0]});assert.deepEqual(b.s.twins[0].two.map(t=>t.J),J);b.s.twins[0].two.forEach((t,k)=>t.x.forEach((v,j)=>assert.ok(Math.abs(v-b.s.f[0].x[j]-d[k][j])<1e-6)));assert.ok(a.s.twins[0].two.every(t=>t.stage===IN&&t.J===0));run(b,60);assert.ok(b.s.twins[0].two.every(t=>t.stage===BESIDE))
})
test('a machine makes more of itself too, and one who has no gift is told so',()=>{
  const a=open({minds:[true,true]});a.s.f[0].charge=3e7;const E=run(a,120*14,()=>[null,null]);assert.ok(parts(E).includes('split'),parts(E).join())
  const b=open({owns:['reemy','somebody new']});run(b,2);assert.deepEqual(parts(run(b,3,[still,press])),['sleeping']);assert.equal(b.own(1),null)
})
test('a rival can mean the wrong one, and then its hands go there',()=>{
  const a=open({seed:1,minds:[false,true]});near(a,30);run(a,2,[still,null]);a.s.f[0].charge=2e7;run(a,1,[press,null]);const seen=new Set();for(let i=0;i<120*12;i++){a.step([still,null]);if(a.s.twins[0].two.every(t=>t.stage!==IN))seen.add(a.s.twins[1].sees)}assert.ok(seen.has(-1)&&(seen.has(0)||seen.has(1)),[...seen].join())
})
test('with a full body the light that does not fit goes back to where light comes from',()=>{
  const a=open();near(a,60);run(a,2);const before=a.s.atom.home;run(a,1,[press,still]);run(a,90);a.s.f[0].charge=FULL;const J=a.s.twins[0].two.reduce((n,t)=>n+t.J,0);run(a,200,i=>[i<5?press:still,still]);assert.ok(a.s.f[0].charge<=FULL+1);assert.ok(a.s.atom.home-before>J*.9)
})
test('the figure says what it does',()=>{assert.equal(OWNS.reemy.name,MORE.name);assert.equal(OWNS.reemy.tells,MORE.tells);assert.equal(OWNS.reemy.beat,MORE.beat);assert.ok(STEP>0)})

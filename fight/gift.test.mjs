import test from 'node:test'
import assert from 'node:assert/strict'
import * as G from './gift.mjs'
import * as S from './share.mjs'
import {wear,price,FULL,MASS} from './arena.mjs'
import {energyOf,C,body as moving} from './clash.mjs'
import {dice} from './build.mjs'
const {circle,step,offer,tell,standing,help,land,laws,says}=G
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(a),Math.abs(b)),`${a} and ${b}`)
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)&&!ArrayBuffer.isView(o)){Object.freeze(o);Object.values(o).forEach(freeze)}return o}
const one=(id,o={})=>freeze({id,x:[0,50,0],p:[0,0,0],v:[0,0,0],mass:MASS,face:[0,0,1],charge:2e7,armour:wear(),chips:[],...o})
const plates=b=>b.armour.cells.reduce((n,c)=>n+(c>0),0)
const light=l=>l.reduce((n,b)=>n+b.charge,0)
const kin=b=>energyOf({mass:b.mass,p:b.p})
// Break a body the honest way: with a blow.
const hurt=(b,joules=4e7,seed=3)=>freeze(land(b,{joules,from:[b.x[0]+9,b.x[1],b.x[2]]},dice(seed)).body)
function run(w,bodies,seconds,o={}){let {blows=[],dt=.1,...more}=o,motes=[],news=[];for(let t=0;t<seconds-1e-9;t+=dt){const r=step(w,bodies,dt,{blows,...more});w=r.w;bodies=r.bodies;blows=r.blows;motes.push(...r.motes);news.push(...r.news)}return {w,bodies,blows,motes,news}}
const by=(l,id)=>l.find(b=>b.id===id)
// Until nothing rings and all hands are empty.
function quiet(w,bodies,o={}){const all={w,bodies};for(let i=0;i<9000&&(all.w.rings.length||all.w.hands.length);i++)Object.assign(all,step(all.w,all.bodies,o.dt??.1));assert.ok(!all.w.rings.length&&!all.w.hands.length,'it never ended');return all}

// ---- the laws
test('every law is one line with a plain sentence beside it',()=>{
  assert.deepEqual(Object.keys(laws).sort(),Object.keys(says).sort())
  for(const s of Object.values(says))assert.ok(s.length>20&&s.length<150&&!/feel|love|happy|sad|proud/i.test(s),s)
  for(const f of Object.values(laws))assert.ok(!f.toString().includes('\n'))
})
test('the chance to answer runs from nothing to almost certain, and a hand takes its share of it',()=>{
  assert.equal(laws.answer(2,1,0),0);near(laws.answer(1,1,1),1-Math.exp(-1));assert.ok(laws.answer(50,1,1)<=1)
  near(laws.answer(2,.25,.6),laws.answer(.5,1,.6));assert.ok(laws.answer(2,.3,.5)<laws.answer(2,1,.5))
  assert.equal(laws.wane(0),1);assert.equal(laws.wane(G.RING),0);assert.equal(laws.wane(99),0);assert.ok(laws.wane(3)>laws.wane(4))
  assert.equal(laws.near(0),1);near(laws.near(12),.5);assert.ok(laws.near(60)<.05)
})
test('two who level out end up standing level, whatever is lost on the way',()=>{
  for(const [a,b,keep] of [[3e7,1e7,.5],[3e7,1e7,1],[9e6,8e6,.7]]){const x=laws.level(a,b,keep);near(a-x,b+keep*x)}
  assert.equal(laws.level(1,2,.5),0)
})

// ---- what somebody stands with
test('standing is light and plates in one unit, and borrowed light is not your own',()=>{
  const a=one('a'),b=hurt(a);assert.ok(plates(b)<plates(a)&&b.charge<a.charge)
  near(standing(a)-standing(b),a.charge-b.charge+b.chips.reduce((n,c)=>n+G.weldOf(c.id),0))
  const wizard=one('Wizard',{charge:3e8,cap:4e8}),k=S.pact(S.choose(wizard,'pact',a),S.choose(a,'pact',wizard),FULL)
  near(standing(k.borrower,[k.pact]),standing(a));near(standing(k.lender,[k.pact]),standing(wizard))
})

// ---- the three acts, and what each one costs
test('giving light levels two people, the giver has less, and every joule is found again',()=>{
  const rich=one('Aster',{charge:3e7}),poor=one('Oro',{x:[9,50,0],charge:2e6}),o=offer(circle(),[rich,poor],'Aster');assert.ok(o.ok)
  const r=run(o.w,o.bodies,3),[a,b]=r.bodies,[act]=r.w.acts
  assert.equal(act.act,'give');assert.ok(act.done);near(standing(a),standing(b),1e-6)
  assert.ok(a.charge<rich.charge);near(light(r.bodies)+r.w.back,light([rich,poor]));near(act.spent,rich.charge-a.charge);near(act.gain,b.charge-poor.charge)
  near(act.cost,act.spent/standing(rich));near(act.gain,act.spent/2,1e-6)
  assert.equal(r.w.bonds.length,1,'and the two now have a bond')
})
test('a gift takes time to drink, at the pace share.mjs allows',()=>{
  const o=offer(circle(),[one('Aster',{charge:FULL}),one('Oro',{x:[9,50,0],charge:0})],'Aster');let {w,bodies}=o,t=0
  while(!w.acts[0].done){const r=step(w,bodies,1/120);w=r.w;bodies=r.bodies;t+=1/120;assert.ok(bodies[1].charge<=S.INTAKE/4+S.INTAKE*t+1)}
  assert.ok(t>.3&&t<3,`${t}`)
})
test('mending puts real plates back, loses nothing between strangers, and the mender pays the weld and the carrying',()=>{
  const strong=one('Mei',{x:[8,50,0],charge:3e7}),weak=hurt(one('Oro',{charge:2.2e7}));const broken=weak.chips.length;assert.ok(broken>9)
  const o=offer(circle(),[strong,weak],'Mei',{act:'mend'}),r=run(o.w,o.bodies,6),[a,b]=r.bodies,[act]=r.w.acts
  assert.equal(act.act,'mend');assert.ok(act.done);assert.ok(plates(b)>plates(weak));assert.equal(plates(b)+b.chips.length,plates(weak)+broken,'plates are moved, never made')
  assert.ok(a.charge<strong.charge);assert.equal(b.charge,weak.charge);assert.ok(act.gain/act.spent>.9&&act.gain<act.spent)
  near(a.charge+kin(a)+r.w.back-r.w.healed,strong.charge,2e-3) // the rest is the height of the carried plates
  for(const c of b.chips)assert.ok(!c.held)
})
test('a mended plate goes back to the very place it broke from, in its own material',()=>{
  const whole=one('Oro',{charge:0}),weak=freeze({...hurt(whole),charge:0}),o=offer(circle(),[one('Mei',{x:[8,50,0],charge:FULL}),weak],'Mei',{act:'mend'}),b=run(o.w,o.bodies,9).bodies[1]
  assert.equal(b.chips.length,0);assert.deepEqual([...b.armour.cells],[...whole.armour.cells])
})
test('taking a hit: the friend is untouched, and the one who stepped in loses plates, light and the price of the step',()=>{
  const strong=one('Chai',{x:[20,50,0],charge:3.5e7}),weak=one('Oro',{charge:4e6,shut:true}),blow={to:'Oro',joules:3e7,from:[-60,50,0],push:[9e4,0,0],since:0,lands:.9}
  const w=G.ring(circle({open:50}),'Chai',1),r=run(w,[strong,weak],1.5,{blows:[blow]}),[a,b]=r.bodies,[act]=r.w.acts
  assert.equal(act.act,'shield');assert.equal(b.charge,weak.charge);assert.equal(plates(b),plates(weak));assert.deepEqual(b.p,weak.p)
  assert.ok(plates(a)<plates(strong));assert.ok(a.charge<strong.charge-price.step);near(a.p[0],9e4)
  near(act.spent,standing(strong)-standing(a),1e-9);assert.ok(act.gain>0);near(light(r.bodies)+r.motes.reduce((n,m)=>n+m.joules,0)+r.w.back,light([strong,weak]))
  assert.ok(Math.hypot(a.x[0]-b.x[0])<S.TOUCH&&a.x[0]<b.x[0],'between the blow and the friend')
  // Without anybody who was near a deed, the same blow lands where it was aimed.
  const alone=run(circle({open:50}),[strong,weak],1.5,{blows:[blow]});assert.equal(alone.w.acts.length,0);assert.ok(plates(alone.bodies[1])<plates(weak));near(alone.bodies[1].p[0],9e4)
})
test('nobody gets there before they could have seen it and moved',()=>{
  const go=(lands,x)=>run(G.ring(circle({open:50}),'Chai',1),[one('Chai',{x:[x,50,0],charge:3.5e7}),one('Oro',{charge:4e6,shut:true})],1.5,{dt:1/120,blows:[{to:'Oro',joules:3e7,from:[-60,50,0],since:0,lands}]}).w.acts.length
  const soon=160/C+G.NOTICE+100/(.86*C) // the light of the swing, a moment to notice, the way there
  assert.equal(go(G.NOTICE*.9,5),0);assert.equal(go(soon-.02,100),0);assert.equal(go(soon+.03,100),1)
})
test('the weaker one does not take a hit for the stronger, and nobody steps in with empty hands',()=>{
  const blow={to:'Oro',joules:3e7,from:[-60,50,0],since:0,lands:.9},go=(a,b)=>run(G.ring(circle({open:50}),'Chai',1),[one('Chai',{x:[20,50,0],charge:a}),one('Oro',{charge:b,shut:true})],1.5,{blows:[blow]}).w.acts.filter(x=>x.act==='shield').length
  assert.equal(go(1e7,3e7),0);assert.equal(go(price.step*.9,0),0);assert.equal(go(3e7,1e7),1)
})

// ---- giving always costs
// Everything there is, in joules: light, motion, the height of every plate, and what went home to the Super Atom.
const HEAVY=9.8*1.7*MASS/plates({armour:wear()})
const all=(w,l,fell=0)=>w.back-w.healed+fell+l.reduce((n,b)=>{let e=b.charge+kin(b);const g=b.armour;for(let y=0,i=0;y<g.Y;y++){let on=0;for(let k=g.X*g.Z;k>0;k--)on+=g.cells[i++]>0;e+=on*HEAVY*G.homeOf(b,{x:3,y,z:1})[1]}for(const c of b.chips)e+=HEAVY*c.x[1]+energyOf(moving({mass:HEAVY/9.8/1.7,v:c.v}));return n+e},0)
test('in sixty random crowds every act costs its giver something real, and every joule is found again',()=>{
  let acts=0;const kinds={}
  for(let k=0;k<60;k++){
    const r=dice(900+k);let l=Array.from({length:12},(_,i)=>{const b=one('b'+i,{x:[r()*70,50,r()*70],charge:r()*FULL});return r()<.5?hurt(b,1e7+4e7*r(),k*20+i):b})
    let blows=Array.from({length:4},(_,i)=>({to:'b'+Math.floor(r()*12),joules:1e7+2e7*r(),from:[r()*70,50,r()*70],since:1+i*2,lands:1.9+i*2}))
    const o=offer(circle({seed:k,open:4}),l,'b0');let {w,bodies}=o,fell=0,was=all(w,bodies)
    for(let t=0;t<200;t++){const q=step(w,bodies,.1,{blows});w=q.w;bodies=q.bodies;blows=q.blows;fell+=q.motes.reduce((n,m)=>n+m.joules,0)
      const now=all(w,bodies,fell);near(now,was,q.news.some(n=>n.type==='land')?1e-3:1e-9);was=now} // a blow brings its own energy to the plates it breaks off
    for(const a of w.acts)if(a.done){acts++;kinds[a.act]=(kinds[a.act]??0)+1;assert.ok(a.spent>0&&a.cost>0&&a.cost<=1,JSON.stringify(a));assert.ok(a.gain<=a.spent*1.0000001||a.act==='shield')}
    for(const b of bodies)assert.ok(b.charge>=0&&b.charge<=FULL*(1+1e-12))
  }
  assert.ok(acts>150,`${acts}`);for(const n of ['give','mend','shield'])assert.ok(kinds[n]>8,JSON.stringify(kinds))
})
test('what costs the giver nothing moves nobody, so a loan from the Wizard starts no chain',()=>{
  const l=[one('Wizard',{charge:3e8,cap:4e8}),one('Oro',{x:[5,50,0]}),one('Mei',{x:[9,50,0]})]
  assert.equal(tell(circle(),l,{act:'give',by:'Wizard',to:'Oro',cost:0}).w.rings.length,0)
  const k=S.pact(S.choose(l[0],'pact',l[1]),S.choose(l[1],'pact',l[0]),FULL),cost=laws.cost(standing(l[0]),standing(k.lender,[k.pact]));near(cost,0,1e-12)
  assert.ok(tell(circle(),l,{act:'give',by:'Mei',to:'Oro',cost:.3}).w.rings.length>0)
})

// ---- one act starts another
const crowd=(n,seed=1,o={})=>{const r=dice(seed);return Array.from({length:n},(_,i)=>one('b'+i,{x:[r()*(o.wide??80),50,r()*(o.wide??80)],charge:r()*FULL}))}
test('nothing starts by itself: with no first act there is no act at all',()=>{
  const r=run(circle({open:9}),crowd(20),40);assert.equal(r.w.acts.length,0);assert.equal(r.w.back,0)
})
test('the one who was helped and those who saw it carry it, the near ones more, and it takes light time to reach them',()=>{
  const l=[one('a',{charge:FULL}),one('b',{x:[6,50,0],charge:0}),one('c',{x:[12,50,0]}),one('d',{x:[48,50,0]}),one('e',{x:[999,50,0]})]
  const w=tell(circle(),l,{act:'give',by:'a',to:'b',cost:.4}).w,of=id=>w.rings.find(r=>r.who===id)
  near(of('b').dose,.4);near(of('c').dose,.2);near(of('d').dose,.4*144/(144+48*48));assert.equal(of('e'),undefined);assert.equal(of('a'),undefined,'not the giver')
  near(of('d').at,48/C);assert.equal(w.acts[0].rung,3)
  const wall=tell(circle(),l,{act:'give',by:'a',to:'b',cost:.4},{sees:()=>false}).w;assert.deepEqual(wall.rings.map(r=>r.who),['b'],'behind a wall only the friend knows')
  assert.deepEqual(tell(circle({watch:0}),l,{act:'give',by:'a',to:'b',cost:.4}).w.rings.map(r=>r.who),['b'])
})
const answers=(n,o,w0={},held)=>{let yes=0;for(let k=0;k<n;k++){let l=[one('me',{charge:FULL}),one('low',{x:[9,50,0],charge:0})],w=circle({seed:k,open:1.5,watch:0,...w0});if(held)({w,l}=held(w,l));w=G.ring(w,'me',.5);const r=quiet(w,l,o);yes+=r.w.acts.some(a=>a.by==='me')}return yes/n}
test('how often somebody answers is the law, and does not depend on how finely time is cut',()=>{
  const want=laws.answer(1.5,1,.5),n=1500,e=3.3*Math.sqrt(want*(1-want)/n)
  near(answers(n,{dt:.1}),want,e);near(answers(n,{dt:.05}),want,e)
  const few=400,f=3.3*Math.sqrt(want*(1-want)/few);near(answers(few,{dt:1/60}),want,f)
})
test('a family tree: every answer names the act it answers, which was finished and had reached it',()=>{
  let kids=0
  for(let k=0;k<40;k++){
    const o=offer(circle({seed:k,open:5}),crowd(24,k,{wide:60}),'b0');if(!o.ok)continue
    const {w}=quiet(o.w,o.bodies),at=new Map(w.acts.map(a=>[a.n,a]))
    for(const a of w.acts){assert.equal(a.kids,w.acts.filter(c=>c.from===a.n).length)
      if(a.from===null){assert.equal(a.gen,0);continue}kids++;const p=at.get(a.from);assert.equal(a.gen,p.gen+1);assert.equal(a.root,p.root);assert.ok(p.done&&p.ended<=a.at+1e-9);assert.notEqual(a.by,p.by)}
    // Every one it reached is accounted for: answered, or a reason why not.
    for(const a of w.acts)assert.equal(Object.values(a.ends).reduce((n,v)=>n+v,0),a.rung,JSON.stringify(a))
  }
  assert.ok(kids>150,`${kids}`)
})
test('if only the one who was helped can carry it on, an act never starts more than one',()=>{
  for(let k=0;k<60;k++){const o=offer(circle({seed:k,open:1e3,watch:0}),crowd(20,k),'b0');if(!o.ok)continue;for(const a of run(o.w,o.bodies,30).w.acts)assert.ok(a.kids<=1)}
})
test('a blow in the air will not wait: all that rings in you answers at once or not at all',()=>{
  const n=1200,blow=[{to:'low',joules:2e7,from:[0,90,0],since:0,lands:.8}];let yes=0
  for(let k=0;k<n;k++){const l=[one('me',{charge:FULL}),one('low',{x:[9,50,0],charge:0,shut:true})],r=run(G.ring(circle({seed:k,open:1.5}),'me',.5),l,1.5,{blows:blow});yes+=r.w.acts.length}
  // Shut keeps gifts of light out, so stepping in is the only way left to help.
  const want=laws.answer(1.5,1,.5*laws.wane(G.NOTICE+40/C));near(yes/n,want,3.3*Math.sqrt(want*(1-want)/n)+.02)
})
test('somebody who has nobody to help near them says why it ended there',()=>{
  const why=(l,o={})=>{const w0=tell(circle({open:60,...o}),l,{act:'give',by:'far',to:'me',cost:.9}).w,r=quiet(w0,l);return r.w.acts[0].ends}
  const giver=one('far',{x:[55,50,0],charge:3e7})
  assert.equal(why([one('me',{charge:1e7}),giver]).level,1,'nobody stands lower')
  assert.equal(why([one('me',{charge:3e7}),giver,one('low',{x:[-200,50,0],charge:0})]).far>=1,true)
  assert.equal(why([one('me',{charge:0}),giver,hurt(one('low',{x:[-40,50,0],charge:0}))]).spent,1)
  assert.equal(why([one('me',{charge:3e7}),giver],{open:0}).faded,1)
})

// ---- the Wizard's hand
const wizard=one('Wizard',{x:[0,50,900],charge:3e8,cap:4e8,open:0})
const hold=joules=>(w,l)=>{const me=l[0],k=S.pact(S.choose(wizard,'pact',me),S.choose(me,'pact',wizard),joules);assert.ok(k.ok);return {w:{...w,pacts:[k.pact]},l:[k.borrower,...l.slice(1),k.lender]}}
test('under the Wizard\'s hand somebody answers with only the share of the steering that is still theirs',()=>{
  const n=1500,grip=4/(4+2),want=laws.answer(1.5,1-grip,.5);near(answers(n,{},{},hold(FULL)),want,3.3*Math.sqrt(want*(1-want)/n)+.01)
})
test('what the hand held back is counted as held',()=>{
  let held=0;for(let k=0;k<60;k++){const s=hold(FULL)(circle({seed:k,open:3,watch:0}),[one('me',{charge:3e7}),one('low',{x:[9,50,0],charge:0}),one('c',{x:[9,50,0],charge:FULL})]),r=quiet(tell(s.w,s.l,{act:'give',by:'c',to:'me',cost:.6}).w,s.l);held+=r.w.acts[0].ends.held??0}
  assert.ok(held>8,`${held}`)
})
test('friends made by giving can break a loan, and what is left goes home to him',()=>{
  const s=hold(6e6)(circle({open:0}),[one('me',{charge:0})]),friends=['c','d','e','f','g'].map((id,i)=>one(id,{x:[5+i,50,0],charge:FULL}));let w=s.w,l=[...s.l,...friends],freed=null
  for(const f of friends){const o=offer(w,l,f.id,{to:'me'});if(!o.ok)continue;const r=run(o.w,o.bodies,3);w=r.w;l=r.bodies;freed??=r.news.find(e=>e.type==='freed')}
  assert.ok(freed);assert.equal(freed.who,'me');assert.equal(w.pacts.length,0);assert.ok(!by(l,'me').under);near(by(l,'Wizard').charge,3e8,1e-9)
})

// ---- a person's own body
test('nobody speaks for a player: a body with open 0 never acts, never bonds, and its own gift is traced to what it answers',()=>{
  const l=[one('a',{charge:FULL}),one('player',{x:[5,50,0],charge:3e7,open:0}),one('low',{x:[9,50,0],charge:0,open:0})]
  let r=run(tell(circle({open:80}),l,{act:'give',by:'a',to:'player',cost:.9}).w,l,3);assert.ok(r.w.acts.every(a=>a.by!=='player'));assert.equal(r.w.bonds.length,0)
  const t=tell(r.w,r.bodies,{act:'give',by:'player',to:'low',cost:.2}).w.acts.at(-1);assert.equal(t.gen,1);assert.equal(t.from,0)
  assert.equal(tell(circle(),l,{act:'give',by:'player',to:'low',cost:.2}).w.acts[0].from,null)
})
test('a closed hand is respected: no light and no plates for a body that would rather not take them',()=>{
  const l=[one('a',{charge:FULL}),hurt(one('b',{x:[5,50,0],charge:0,shut:true}))];assert.equal(offer(circle(),l,'a').ok,false);assert.equal(help(circle(),l,'a').plan,null)
})

// ---- the door, and the clock
test('hostile names and numbers are refused, and nothing given in is ever changed',()=>{
  const l=freeze(crowd(8)),w=freeze(offer(circle({open:5}),l,'b0').w);run(w,l,5) // frozen inputs would throw if touched
  for(const n of [NaN,Infinity,-1,'5',null,{}]){
    assert.throws(()=>circle({open:n}));assert.throws(()=>circle({watch:n}));assert.throws(()=>step(circle(),l,n));assert.throws(()=>tell(circle(),l,{act:'give',by:'b0',to:'b1',cost:n}));assert.throws(()=>G.ring(circle(),'b0',n))
    assert.throws(()=>step(circle(),l,.1,{blows:[{to:'b0',joules:n,from:[0,0,0],since:0,lands:1}]}))
  }
  assert.throws(()=>step(circle(),l,.2));assert.throws(()=>step(circle(),[l[0],l[0]],.1),/one name/);assert.throws(()=>step(circle(),Array(2000).fill(l[0]),.1))
  for(const id of ['__proto__','constructor','nobody'])assert.throws(()=>tell(circle(),l,{act:'give',by:id,to:'b1',cost:.1}));assert.throws(()=>tell(circle(),l,{act:'steal',by:'b0',to:'b1',cost:.1}));assert.throws(()=>tell(circle(),l,{act:'give',by:'b0',to:'b0',cost:.1}))
})
test('a body is one body, whether you call it by its number or by its name',()=>{
  const l=[one(0,{charge:FULL}),one(1,{x:[5,50,0],charge:0})],w=circle({seed:1}),act={act:'give',cost:.5};assert.deepEqual(tell(w,l,{...act,by:0,to:1}),tell(w,l,{...act,by:'#0',to:'#1'}));assert.equal(tell(w,l,{...act,by:0,to:'#1'}).w.acts[0].by,'#0')
  for(const [by,to] of [['#0',0],[0,'#0'],[0,0]])assert.throws(()=>tell(w,l,{...act,by,to}),/needs two/,`${by} and ${to}`)
  const o=offer(w,l,0,{to:1});assert.equal(o.ok,true);assert.deepEqual(o,offer(w,l,'#0',{to:'#1'}));assert.deepEqual(help(w,l,0,{to:1}),help(w,l,'#0',{to:'#1'}));assert.equal(help(w,l,0,{to:0}).plan,null,'nobody helps themselves')
})
test('the same first act in the same crowd gives the same chain, and another seed another one',()=>{
  const go=seed=>{const o=offer(circle({seed,open:5}),crowd(20,3),'b1');return JSON.stringify(run(o.w,o.bodies,20).w.acts)};assert.equal(go(4),go(4));assert.notEqual(go(4),go(5))
})
test('the arena\'s own two fighters can use it as they are',async()=>{
  const {arena}=await import('./arena.mjs'),a=arena({seed:3,minds:[true,true]});let w=circle({open:9}),done=0
  for(let i=0;i<700;i++){a.step();const l=a.s.f;l[0].charge=Math.max(l[0].charge,1e7);if(i%200===50){const o=offer(w,l,'#0');if(o.ok){w=o.w;l.forEach((f,k)=>Object.assign(f,o.bodies[k]))}}
    const r=step(w,l,1/120);w=r.w;l.forEach((f,k)=>Object.assign(f,r.bodies[k]));done+=r.news.filter(e=>e.type==='done').length;for(const f of l)assert.ok([...f.x,...f.p,f.charge].every(Number.isFinite)&&f.charge>=0)}
  assert.ok(done>0)
})
test('forty people all helping at once cost little of a step, and the memory of a long evening stays small',()=>{
  let w=circle({open:30}),l=crowd(40,8,{wide:60}),r=dice(1);const t0=performance.now(),n=120*20
  for(let i=0;i<n;i++){if(i%60===0){const o=offer(w,l,'b'+Math.floor(r()*40));if(o.ok){w=o.w;l=o.bodies}l=l.map(b=>r()<.3?{...b,charge:r()*FULL}:b)}const q=step(w,l,1/120);w=q.w;l=q.bodies}
  const each=(performance.now()-t0)/n;assert.ok(!process.env.SPEED||each<2.5,`${each} ms a step`);assert.ok(w.acts.length<=G.KEPT)
})

// ---- the number: how many acts one act starts
test('under one a chain has a length, at one it has none, and over one some chains never die',()=>{
  near(laws.total(0),1);near(laws.total(.5),2);near(laws.total(.9),10);assert.equal(laws.total(1),Infinity);assert.equal(laws.total(1.4),Infinity)
  for(const R of [0,.5,.99])near(laws.dies(R),1,1e-2);for(const R of [1.2,1.5,2,3]){const q=laws.dies(R);assert.ok(q>0&&q<1);near(q,Math.exp(R*(q-1)),1e-6)} // the known fixed point
  assert.ok(laws.dies(1.2)>laws.dies(2))
})
test('the tally counts only acts that have rung out, and says why each chain stopped',()=>{
  assert.deepEqual(G.tally(circle()),{acts:0,over:0,kids:0,R:null,longest:0,most:0,ends:{},cost:0,spent:0,gain:0})
  let acts=0,kids=0
  for(let k=0;k<20;k++){
    const o=offer(circle({seed:k,open:6}),crowd(24,k,{wide:60}),'b0');if(!o.ok)continue
    const early=G.tally(o.w);assert.equal(early.acts,1);assert.equal(early.over,0);assert.equal(early.R,null,'it is too soon to say')
    const {w}=quiet(o.w,o.bodies),t=G.tally(w);assert.equal(t.acts,w.acts.length);assert.equal(t.over,t.acts);near(t.R,(t.acts-1)/t.acts);assert.equal(t.longest,Math.max(...w.acts.map(a=>a.gen)))
    assert.equal(Object.values(t.ends).reduce((n,v)=>n+v,0),w.acts.reduce((n,a)=>n+a.rung,0));near(t.spent,w.acts.reduce((n,a)=>n+a.spent,0));acts+=t.acts;kids+=t.acts-1
    assert.equal(t.most,w.acts.length,'one first act, one family')
  }
  assert.ok(kids>30)
})
test('a chain that is over always tallies under one, so the stage asks about the last while',()=>{
  // told by hand: one act after another, five in all, and there it ends. Long quiet between them.
  const l=['b0','b1','b2','b3','b4','b5'].map((id,i)=>one(id,{x:[i*3,50,0],open:0}));let w=circle({open:0});const act=(by,to)=>{w=tell(w,l,{act:'give',by,to,cost:.3}).w},wait=n=>{w=run(w,l,n).w}
  act('b0','b1');wait(5);const mark=w.time;act('b1','b2');wait(1);act('b2','b3');act('b3','b4');wait(1);act('b4','b5');wait(20)
  const all=G.tally(w),late=G.tally(w,{since:mark});assert.equal(all.acts,5);near(all.R,4/5);assert.equal(late.acts,4);assert.equal(late.kids,3);near(late.R,3/4)
  assert.equal(G.tally(w,{since:w.time}).R,null);for(const bad of [NaN,Infinity,'3',null])assert.throws(()=>G.tally(w,{since:bad}))
})
test('what may be said about it: nothing on thin evidence, and spreading only when it is',()=>{
  const t=(kids,over)=>G.told({kids,over});assert.equal(t(60,63),0);assert.equal(t(64,64),2);assert.equal(t(81,64),3);assert.equal(t(80,64),2);assert.equal(t(47,64),1)
  assert.equal(t(1300,1000),3);assert.equal(t(1200,1000),2);assert.equal(t(700,1000),1);assert.equal(t(5000,1000),3,'more than a byte holds is scaled, never wrapped')
  assert.equal(G.WORDS.length,4);for(const s of G.WORDS)assert.ok(s.length>8&&s.length<60);for(const bad of [NaN,-1,1.5,Infinity,'9'])assert.throws(()=>t(bad,80))
})

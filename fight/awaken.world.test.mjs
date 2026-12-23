// The same rule, read out of real fights in the grain arena.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {mind,draw} from './minds.mjs'
import * as A from './awaken.mjs'
const {whens,dids,PASS,awaken}=A
import {world} from './awaken.world.mjs'

const nothing=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const does=(at,u)=>s=>s.tick>=at&&s.tick<at+(u.for??1)?{...nothing(),...u}:nothing()
const told=(w,i)=>w.lives[i].path.map(m=>[whens[m[0]],m[1]===PASS?'pass':dids[m[1]],w.lives[i].friends[m[3]]??null])
const run=(w,n)=>{for(let i=0;i<n;i++)w.step();return w}
const crew=(seed,n=6,kinds=['chai','mei','ra','wizard','hero'])=>Array.from({length:n},(_,i)=>({name:'F'+i,side:i%2?'Oro':'Aster',mind:mind(kinds[i%kinds.length],{side:i,seed})}))

test('with nobody awake it is the same fight, bit for bit',()=>{
  for(const seed of [3,8]){const a=arena({seed,fighters:crew(seed)}),w=world({seed,fighters:crew(seed)});for(let i=0;i<900;i++)a.step();run(w,900);assert.equal(w.a.print(),a.print())}
  const b=arena({seed:5,fighters:[{name:'A',mind:true},{name:'B',mind:true}]}),w=world({seed:5,fighters:[{name:'A',mind:true},{name:'B',mind:true}]});for(let i=0;i<900;i++)b.step();run(w,900);assert.equal(w.a.print(),b.print())
})
test('a blow comes at me and I raise a guard: that is one moment',()=>{
  const w=world({seed:1,fighters:[{name:'Me',side:'A',mind:does(10,{guard:true,for:60}),x:[0,70,0]},{name:'Foe',side:'B',mind:does(4,{stroke:draw('right',120)}),x:[60,70,0]}]});run(w,160)
  assert.ok(told(w,0).some(m=>m[0]==='blow'&&m[1]==='guard'),JSON.stringify(told(w,0)))
})
test('a blow comes at my friend and I go between: that is a moment with their name in it',()=>{
  const to=(s,i)=>{const q=s.f[2],f=s.f[i],g=[(q.x[0]*2+s.f[1].x[0]*3)/5-f.x[0],q.x[1]-f.x[1],q.x[2]-f.x[2]],l=Math.hypot(...g)||1;return s.tick>5&&s.f[2].act?{...nothing(),move:g.map(v=>v/l),boost:true}:nothing()}
  const w=world({seed:1,fighters:[{name:'Me',side:'A',mind:to,x:[30,70,22]},{name:'Mei',side:'A',mind:false,x:[0,70,0]},{name:'Foe',side:'B',mind:does(4,{stroke:draw('right',110),target:1}),x:[80,70,0]}]});run(w,160)
  assert.ok(told(w,0).some(m=>m[0]==='friend'&&m[1]==='stand'&&m[2]==='Mei'),JSON.stringify(told(w,0)))
})
test('somebody who only gets hit writes nothing down, so being hit can never wake anybody',()=>{
  const w=world({seed:2,fighters:[{name:'Idle',side:'A',mind:false},{name:'Foe',side:'B',mind:mind('hero',{side:1,seed:2})}]});run(w,120*40)
  assert.ok(w.s.total.hit>3);assert.equal(w.lives[0].path.length,0);assert.equal(awaken(w.lives[0]).awake,false)
})
test('light given by hand leaves one body and reaches the other, and nothing is lost',()=>{
  const w=world({seed:1,fighters:[{name:'Me',side:'A',mind:()=>({...nothing(),give:1}),x:[0,70,0]},{name:'Mei',side:'A',mind:false,x:[12,70,0]},{name:'Foe',side:'B',mind:false,x:[150,70,0]}]}),had=w.s.f.map(f=>f.charge);run(w,60)
  assert.ok(w.s.f[1].charge>had[1]+3e6);assert.ok(Math.abs(w.s.f[0].charge+w.s.f[1].charge-had[0]-had[1])<1);run(w,600);assert.ok(w.s.f[0].charge>=0&&w.s.f[1].charge<=4e7)
})
test('a plate mended by hand goes home and the mender pays for the heat',()=>{
  const w=world({seed:1,fighters:[{name:'Me',side:'A',mind:s=>s.tick>41?{...nothing(),mend:1}:nothing(),x:[-20,70,20]},{name:'Mei',side:'A',mind:false,x:[0,70,0]},{name:'Foe',side:'B',mind:does(4,{stroke:draw('right',110),target:1}),x:[22,70,0]}]});run(w,41)
  const f=w.s.f[1],all=w.a.shell(f),on=()=>f.armour.cells.reduce((n,c)=>n+(c>0),0),was=on(),had=w.s.f[0].charge;assert.ok(f.chips.length>0);run(w,60)
  assert.ok(on()>was);assert.equal(w.a.shell(f),all);assert.ok(w.s.f[0].charge<had)
})
test('real fights fill the lives, and the reader never changes what it reads',()=>{
  const w=run(world({seed:11,fighters:crew(11)}),120*20),n=w.lives.map(l=>l.path.length)
  assert.ok(n.every(k=>k>5),n.join());assert.ok(new Set(w.lives.flatMap(l=>l.path.map(m=>m[0]))).size>=7)
  const v=run(world({seed:11,fighters:crew(11)}),120*20);assert.deepEqual(v.lives,w.lives)
})

test('a life can fill up: a full one still plays, keeps its rules, and meets new friends without breaking',()=>{
  const fill=n=>Array.from({length:n},()=>[A.whens.indexOf('friend'),A.dids.indexOf('stand'),0,-1]),friends=Array.from({length:A.FRIENDS-1},(_,i)=>'P'+i),path=fill(A.LONGEST)
  const w=world({seed:3,lives:[{name:'Me',friends,path}],fighters:[{name:'Me',side:'A',mind:mind('hero',{side:0,seed:3})},{name:'New',side:'A',mind:true},{name:'Newer',side:'A',mind:true},{name:'Foe',side:'B',mind:true},{name:'Foes',side:'B',mind:true}]}),rule=A.say(w.awake[0].rules[0])
  for(let i=0;i<120*6;i++)w.step();const l=A.life(w.lives[0]);assert.equal(l.friends.length,A.FRIENDS);assert.equal(l.path.length,A.LONGEST);assert.equal(A.say(w.awake[0].rules[0]),rule);assert.ok(A.life(w.lives[1]).path.length>0)
})
test('a chair nobody plays writes nothing, and a button taped down writes nothing after its first moments',()=>{
  const seats=()=>['Me','Mei','Foe','Foes'].map((name,i)=>({name,side:i<2?'A':'B'}))
  for(const [what,u] of [['untouched',nothing()],['a held guard',{...nothing(),guard:true}],['a held stick',{...nothing(),move:[0,0,1]}],['light held out to a friend',{...nothing(),give:1}],['a held Bear',{...nothing(),bear:true}]]){
    const w=world({seed:4,fighters:seats()}),n=[];for(let i=0;i<120*40;i++){w.step([{...u},null,null,null]);if(i===120*6||i===120*40-1)n.push(w.lives[0].path.length)}
    assert.equal(n[1],n[0],what+' kept writing: '+n);if(what==='untouched')assert.equal(n[1],0);assert.ok(w.lives[1].path.length>5,'the machine’s own still live')
  }
})
test('somebody whose only button is Bear is there, as much as somebody whose only button is Gather',()=>{
  const wrote=key=>{const w=world({seed:4,fighters:['Me','Mei','Foe','Foes'].map((name,i)=>({name,side:i<2?'A':'B'}))});for(let i=0;i<120*40;i++)w.step([{...nothing(),[key]:i%240<60},null,null,null]);return w.lives[0].path.length}
  assert.ok(wrote('gather')>0,'control');assert.ok(wrote('bear')>0,'nothing was written for them')
})
test('a blow cut off as it began can be the last one they swung. A later fall by them is nobody’s gift, and the world goes on',()=>{
  const play=at=>{const w=world({seed:1,fighters:[{name:'Me',side:'A',mind:false,x:[-90,70,0]},{name:'Mei',side:'A',mind:does(4,{stroke:draw('right',110),target:2}),x:[22,70,0]},{name:'Foe',side:'B',mind:does(at,{stroke:draw('right',110)}),x:[0,70,0]}]});let hit=0,cut=false
    for(let i=0;i<90&&!cut;i++){w.step();if(w.s.events.some(e=>e.type==='hit'&&e.to===2))hit=w.s.tick;cut=w.s.events.some(e=>e.type==='swing'&&e.by===2)&&!w.s.f[2].act}return {w,hit,cut}}
  const {hit}=play(1e9);assert.ok(hit>4);let q;for(let at=hit-3;at<=hit+1&&!q?.cut;at++)q=play(at);assert.ok(q.cut,'no swing was cut off')
  const {w}=q,me=w.s.f[0];me.hurtBy=2;me.bitten=true;me.armour.cells.fill(0);w.step();assert.ok(me.out);for(let i=0;i<30;i++)w.step();assert.equal(w.lives[0].gave,undefined)
})
test('the whole fight, with held light and gathering, goes through untouched',()=>{
  for(const seed of [3,8]){const a=arena({seed,whole:true,fighters:crew(seed)}),w=world({seed,whole:true,fighters:crew(seed)});for(let i=0;i<900;i++)a.step();run(w,900);assert.ok(w.s.atom);assert.equal(w.a.print(),a.print())}
})
test('in the whole fight light is seen as it is drawn. Mine, drawn back, is one answer, and theirs leaving is not a second',()=>{
  const w=world({seed:1,whole:true,fighters:[{name:'Me',side:'A',mind:does(20,{power:'beam'}),x:[0,70,0]},{name:'Foe',side:'B',mind:does(4,{power:'beam'}),x:[90,70,0]}]});for(const f of w.s.f)f.charge=4e7
  const drawn=[];for(let i=0;i<240;i++){w.step();for(const e of w.s.events)if(e.type==='draw')drawn.push(e.by)}
  assert.deepEqual(drawn,[1,0]);assert.deepEqual(told(w,0).filter(m=>m[1]==='beam'),[['light','beam',null]]);assert.deepEqual(told(w,1).filter(m=>m[1]==='beam'),[['full','beam',null]])
})
test('light that comes back on the hands that held it is not a blow landed',()=>{
  const w=world({seed:1,whole:true,fighters:[{name:'Me',side:'A',mind:does(5,{guard:true}),x:[0,70,0]},{name:'Foe',side:'B',mind:false,x:[90,70,0]}]}),step=w.a.step;let sent=0
  w.a.step=u=>{const r=step(u);if(w.s.tick===30){w.s.events.push({type:'burn',at:[0,70,0],by:0,to:0,energy:1e6});sent++}return r};const seen=[];for(let i=0;i<40;i++){w.step();seen.push(...w.events.filter(e=>e.when==='landed'))}
  assert.equal(sent,1);assert.deepEqual(seen,[])
})
test('hands that gather light, or lean on it, are somebody there',()=>{
  for(const u of [{gather:true},{lean:1.7}]){const w=world({seed:4,whole:true,fighters:[{name:'Me',side:'A',x:[-75,70,0]},{name:'Foe',side:'B',mind:false,x:[75,70,0]}]});for(let i=0;i<120*3;i++)w.step([i<60?nothing():{...nothing(),...u},null])
    assert.ok(told(w,0).some(m=>m[0]==='quiet'&&m[1]==='still'),JSON.stringify([u,told(w,0)]))}
})

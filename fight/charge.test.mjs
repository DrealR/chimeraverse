import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,FULL,STEP,price} from './arena.mjs'
import {INTAKE,OPEN,presence} from './charge.mjs'
const len=a=>Math.hypot(...a),hold=(x={})=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null,...x}),near=(a,b,e)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(b)),a+' is not near '+b)
function pair({gap=90,seed=3,charge=2e6,high=40}={}){const a=arena({seed,minds:[false,false],whole:true}),s=a.s;s.f.forEach((f,i)=>{f.x=[(i?1:-1)*gap/2,high,0];f.charge=charge});return {a,s}}
const run=(a,n,one={},two={})=>{const all=[];for(let i=0;i<n;i++){a.step([hold(typeof one==='function'?one(i):one),hold(typeof two==='function'?two(i):two)]);all.push(...a.s.events)}return all}
test('stand still and the Super Atom lends you light, no faster than a body can take it, and never past full',()=>{
  const {a,s}=pair();run(a,120,{gather:true});const got=s.f[0].charge-2e6;assert.ok(got>4e6&&got<=INTAKE*1.01,'in a second '+got);assert.ok(s.f[1].charge<=2e6)
  run(a,600,{gather:true});assert.ok(s.f[0].charge<=FULL&&s.f[0].charge>FULL*.999)
})
test('every joule that came in was lent, and what the glow spends goes home',()=>{
  const {a,s}=pair(),had=s.f[0].charge+s.f[1].charge;run(a,300,i=>({gather:i<200}));near(s.f[0].charge+s.f[1].charge-had,s.atom.lent-s.atom.home,1e-9);assert.ok(s.atom.home>0)
})
test('gathering leaves you as quick as you are and any act of yours ends it',()=>{
  const {a,s}=pair(),b=pair();run(b.a,60,{move:[1,0,0],boost:true});run(a,60,{gather:true,move:[1,0,0],boost:true});assert.ok(len(s.f[0].v)>len(b.s.f[0].v)*.98,'speed '+len(s.f[0].v));assert.ok(s.f[0].gather)
  run(a,1,{gather:true,guard:true});assert.equal(s.f[0].gather,false);run(a,60,{gather:true});assert.ok(s.f[0].door>.5);run(a,60,{});assert.equal(s.f[0].door,0)
})
test('a blow stops it: down means the light stops coming',()=>{
  const {a,s}=pair();run(a,60,{gather:true});s.f[0].down=.6;run(a,2,{gather:true});assert.equal(s.f[0].gather,false);const was=s.f[0].charge;run(a,20,{gather:true});assert.ok(s.f[0].charge<=was)
})
test('the world answers a door that is open: halo, stones, bolts, a bend in the light, and it says so in numbers',()=>{
  const {a,s}=pair({high:12});let stones=0,bolts=0,bend=0,halo=0,tension=0;for(let i=0;i<420;i++){run(a,1,{gather:true});const q=a.feel(),b=q.bodies.find(b=>b.id===0);if(!b)continue;stones=Math.max(stones,q.stones.length);bolts=Math.max(bolts,q.bolts.length);bend=Math.max(bend,b.lens.bend);halo=Math.max(halo,b.halo);tension=Math.max(tension,q.music.tension)}
  assert.ok(stones>8,'stones '+stones);assert.ok(bolts>0);assert.ok(bend>.01&&halo>4,`${bend} ${halo}`);assert.ok(tension>.5)
})
test('held at full, everything holds its breath, and says so once',()=>{
  const {a,s}=pair({charge:3.6e7,high:12}),e=run(a,300,{gather:true});assert.equal(e.filter(x=>x.type==='brink').length,1);assert.equal(e.filter(x=>x.type==='gather').length,1);const b=a.feel().bodies.find(b=>b.id===0);assert.ok(b.hush>.9);assert.ok(a.feel().music.silence>.5)
})
test('the breath is held before a beam leaves too',()=>{
  const {a}=pair({charge:3e7});let most=0;for(let i=0;i<40;i++){run(a,1,{power:i?null:'beam'});most=Math.max(most,a.feel().bodies.find(b=>b.id===0)?.hush??0)}assert.ok(most>.8,'hush '+most)
})
test('what the world feels is the light you hold and the door behind it',()=>{
  assert.equal(presence(1e7,0),1e7);assert.equal(presence(1e7,1),1e7*(1+OPEN));assert.ok(presence(1e7,.5)<presence(1e7,1)/2)
})
test('left alone, two machine players gather, and then their beams really meet',()=>{
  let gathers=0,beams=0,seams=0,hits=0;for(const seed of [1,2,3,4]){const a=arena({seed,whole:true,minds:[true,true]});for(let i=0;i<120*60;i++){a.step();for(const e of a.s.events){if(e.type==='gather')gathers++;if(e.type==='draw')beams++;if(e.type==='seam-open')seams++;if(e.type==='hit')hits++}}for(const f of a.s.f)assert.ok(f.charge>=0&&f.charge<=FULL&&Number.isFinite(f.charge))}
  console.log(`# 4 minutes: gathers ${gathers}, draws ${beams}, seams ${seams}, hits ${hits}`);assert.ok(gathers>=12&&gathers<240,'gathers '+gathers);assert.ok(beams>=8,'draws '+beams);assert.ok(seams>=2,'seams '+seams);assert.ok(hits>40,'hits '+hits)
})
test('the same fight comes out twice, and a crowd that gathers together stays cheap',()=>{
  const go=()=>{const a=arena({seed:9,whole:true,minds:[true,true]});for(let i=0;i<1500;i++)a.step();return a.print()};assert.equal(go(),go())
  const a=arena({seed:4,whole:true,grabs:true,fighters:Array.from({length:40},(_,i)=>({side:'s'+i%4,mind:false}))}),u=a.s.f.map(()=>hold({gather:true}));for(let i=0;i<60;i++)a.step(u);const t=process.cpuUsage();for(let i=0;i<240;i++)a.step(u);const c=process.cpuUsage(t),ms=(c.user+c.system)/1e3/240
  console.log('# 40 bodies gathering, processor ms a step '+ms.toFixed(2));assert.ok(!process.env.SPEED||ms<6,'ms '+ms)
})

// The size of somebody (size.mjs), by itself: no page, no city but a small one made here.
import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {SIZES,plain,makeSizes,sizeOf,sizedMove,between,felt,span,pushOut,shiver} from './size.mjs'
import {bodyProfile,byteToScale,scaleToByte,scale_light_cost,scale_strike_factor} from './body-scale/index.mjs'

const STEP=1/120,FULL=4e7
const world=(blocks=[],{n=1}={})=>{
  const set=new Set(blocks.map(b=>b.join()));for(let x=-14;x<14;x++)for(let z=-14;z<14;z++)set.add([x,0,z].join()) // the street: its top is at 2 m
  const f=i=>({i,x:[i*9,4.2,0],p:[0,0,0],v:[0,0,0],mass:400,charge:FULL,down:0,out:false,heldBy:[],hold:null,onFoot:true,clock:1})
  const s={time:0,phase:'fight',f:Array.from({length:n},(_,i)=>f(i)),total:{paid:0},atom:{home:0}},events=[]
  const get=(x,y,z)=>set.has([x,y,z].join())?1:0,sizes=makeSizes({s,say:(type,at,more)=>events.push({type,at,...more}),get,CELL:2,X:0,Z:0,machine:g=>!!g.mind,wet:g=>g.wet_??0})
  const go=(sec,u={})=>{for(let k=0;k<Math.max(1,Math.round(sec/STEP));k++){sizes.step(STEP,s.f.map((_,i)=>i===0?u:{}));s.time+=STEP}}
  return {s,f:s.f[0],sizes,events,go}
}
// The town is 2 m blocks; here cell 0 begins at 0, because X and Z are 0.
const near=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b}`)

test('the law files are the ones that were proven, byte for byte',()=>{
  const sum=n=>createHash('sha256').update(readFileSync(new URL('./body-scale/'+n,import.meta.url))).digest('hex')
  assert.deepEqual(['scale.mjs','index.mjs','rattle/laws.mjs'].map(sum),SIZES.law)
})
test('at your own size nothing is changed, not by one bit',()=>{
  const {f,go}=world();go(1);const b=f.bulk
  assert.deepEqual([b.at,b.quick,b.turn,b.dense,b.sweep,b.shake],[1,1,1,1,1,0]);assert.equal(f.charge,FULL);assert.deepEqual(f.x,[0,4.2,0])
  const M={bite:.3,push:21,lift:4};assert.equal(sizedMove(f,M),M)
  const o={x:[2.1,1.7,.3],bulk:plain()};assert.deepEqual(between(f,o),[2.1,1.7-4.2,.3]);assert.deepEqual(felt(f,o),between(f,o));assert.equal(span(f,o,2.9),2.9)
})
test('hold grows you, let go and you stay, back is free',()=>{
  const w=world(),{f,go}=w;go(.6,{big:true});const at=f.bulk.at;assert.ok(at>1.4&&at<2.4,String(at));go(1);const kept=f.bulk.at;assert.ok(kept>=at&&kept<at+.35);const paid=FULL-f.charge
  near(paid,scale_light_cost(20,f.bulk.want)*SIZES.unit,1);go(1);assert.equal(f.bulk.at,kept)
  go(1/120,{myself:true});go(2);assert.equal(f.bulk.at,1);near(FULL-f.charge,paid,1);near(w.s.total.paid,paid,1)
})
test('small is the same thing the other way, and it stops at the smallest and the largest',()=>{
  const a=world();a.go(6,{small:true});assert.equal(a.f.bulk.at,SIZES.least);near(FULL-a.f.charge,scale_light_cost(20,scaleToByte(SIZES.least))*SIZES.unit,1)
  const b=world();b.go(6,{big:true});assert.equal(b.f.bulk.at,SIZES.most);near(FULL-b.f.charge,scale_light_cost(20,scaleToByte(SIZES.most))*SIZES.unit,1)
})
test('the numbers are the law’s own',()=>{
  for(const [press,to] of [['small',SIZES.least],['big',SIZES.most]]){const {f,go}=world();go(6,{[press]:true});const p=bodyProfile(to),b=f.bulk
    near(b.quick,p.speedScale);near(b.turn,p.agility);near(b.dense,p.densePunchFactor,.011);near(b.sweep,p.sweepWeightFactor,.011);near(b.shake,p.stepTremor)
    near(b.dense,scale_strike_factor(scaleToByte(to),0)/100,.011)}
})
test('it never changes the mass or the push somebody carries',()=>{
  const {f,go}=world();f.p=[4000,0,900];go(1.1,{big:true});go(1,{small:true});assert.equal(f.mass,400);assert.deepEqual(f.p,[4000,0,900])
})
test('the feet stay on the ground',()=>{
  const {f,go}=world();for(let k=0;k<200;k++){go(STEP,{big:true});near(f.x[1]-2.2*f.bulk.at,2,1e-6)}for(let k=0;k<400;k++){go(STEP,{small:true});near(f.x[1]-2.2*f.bulk.at,2,1e-6)}
})
test('in the air it is the middle that stays',()=>{const {f,go}=world();f.x=[0,40,0];f.onFoot=false;go(1,{big:true});assert.deepEqual(f.x,[0,40,0])})
test('too little light: it stops where the light ends and says so once a press',()=>{
  const w=world(),{f,go,events}=w;f.charge=2e6;go(1.5,{big:true});assert.ok(f.charge>=0&&f.charge<SIZES.unit*2);near(f.bulk.at,byteToScale(f.bulk.want),1e-6);assert.equal(f.bulk.want,20+Math.floor(2e6/SIZES.unit))
  const no=()=>events.filter(e=>e.type==='force-no');assert.equal(no().length,1);assert.deepEqual([no()[0].code,no()[0].by],[4,0]);go(.2);go(.2,{big:true});assert.equal(no().length,2)
})
test('paid once: back a little and out again costs nothing while you are still that large',()=>{
  const {f,go}=world();go(.9,{big:true});go(.5);const had=f.charge,want=f.bulk.want;go(1/120,{myself:true});go(.03);go(.12,{big:true});assert.ok(f.bulk.want<=want);assert.equal(f.charge,had)
})
test('a roof over you is the end of growing, and what you asked for waits until there is room',()=>{
  const roof=[];for(let x=-6;x<6;x++)for(let z=-6;z<6;z++)roof.push([x,4,z]) // the underside is 8 m up
  const {f,go,sizes}=world(roof);go(2.5,{big:true});assert.ok(f.bulk.at>1.5&&2+3.65*f.bulk.at<=8.05,String(f.bulk.at));assert.ok(f.charge>FULL-scale_light_cost(20,45)*SIZES.unit,'nobody pays for a size there is no room for')
  assert.equal(sizes.inside(f),false)
})
test('two walls: a big body does not grow into them, a small one fits',()=>{
  const walls=[];for(let y=0;y<8;y++)for(let z=-6;z<6;z++){walls.push([-2,y,z],[1,y,z])} // 4 m between them
  const {f,go,sizes}=world(walls);go(3,{big:true});assert.ok(f.bulk.at<1.45&&f.bulk.at>1.1,String(f.bulk.at));assert.equal(sizes.inside(f),false)
})
test('one wall beside you moves you aside, it does not stop you',()=>{
  const wall=[];for(let y=0;y<12;y++)for(let z=-9;z<9;z++)wall.push([1,y,z]);const {f,go,sizes}=world(wall);f.x=[.5,4.2,0];go(2.5,{big:true});assert.ok(f.bulk.at>=SIZES.most-.01);assert.ok(f.x[0]<=2-1.4*f.bulk.at);assert.equal(sizes.inside(f),false)
})
for(const [name,set] of [['knocked down',f=>{f.down=1}],['out',f=>{f.out=true}],['held',f=>{f.heldBy=[1]}],['in the water',f=>{f.wet_=.9}]])test(name+': back to your own size by itself, free and without a push',()=>{
  for(const press of ['small','big']){const {f,go}=world();go(1,{[press]:true});go(.2);const had=f.charge;set(f);go(1.6,{[press]:true});assert.equal(f.bulk.at,1);assert.equal(f.charge,had);assert.deepEqual(f.p,[0,0,0])}
})
test('between two rounds everybody is their own size again',()=>{const {s,f,go}=world();go(1,{big:true});s.phase='mend';go(1.5,{big:true});assert.equal(f.bulk.at,1);assert.equal(f.bulk.want,20)})
test('it is smooth: no step ever changes it by more than the law’s own speed, and it never overshoots',()=>{
  const {f,go}=world();let was=1,top=0;for(let k=0;k<900;k++){go(STEP,k<200?{big:true}:k<240?{}:k<500?{small:true}:k===500?{myself:true}:{});assert.ok(Math.abs(f.bulk.at-was)<=4*STEP+1e-9);was=f.bulk.at;top=Math.max(top,was);assert.ok(was>=SIZES.least&&was<=SIZES.most)}assert.equal(was,1)
})
test('a machine presses nothing',()=>{const {f,go}=world();f.mind=true;go(1,{big:true});assert.equal(f.bulk.at,1)})
test('how far a hand is: the reach grows with whoever strikes, and any height of the other can be hit',()=>{
  const at=(k,x,y)=>({x:[x,y??2.2*k,0],bulk:{...plain(),at:k}}),giant=at(4,0),mouse=at(.2,8),own=at(1,8)
  assert.deepEqual(between(giant,mouse),[8,0,0]);assert.deepEqual(between(mouse,giant),[-8,0,0])
  assert.ok(span(giant,own,2.9)>8.5);assert.ok(span(mouse,own,2.9)<1.4);near(span(own,own,2.9),2.9,1e-9)
  for(const [a,b,base] of [[giant,own,2.9],[mouse,own,3.4],[mouse,giant,2.9]]){const d=span(a,b,base),p={...b,x:[a.x[0]+d,b.x[1],0]};near(Math.hypot(...felt(a,p)),base,1e-9)} // what they feel is the table's own number
  assert.deepEqual(between(own,at(4,8,30)).map(v=>Math.round(v*10)/10),[0,21.2,0]) // far above is still far above
})
test('a blow: the law’s dense and sweep, once, and the weight stays where it is',()=>{
  const {f,go}=world();go(6,{big:true});const M={bite:.3,push:21,lift:4,reach:3},m=sizedMove(f,M);near(m.bite,.3*f.bulk.dense);near(m.push,21*f.bulk.sweep);assert.equal(m.whole,21);assert.equal(m.reach,3)
})
test('out of a wall: along the way that is shortest, and only as far as it must',()=>{
  assert.equal(pushOut([5,0,0],1.45,1),null);const a=pushOut([2,0,0],1.45,1);near(a.n[0],1);near(a.push,.45);const b=pushOut([.2,.9,0],1.45,1);near(b.n[1],1);assert.ok(b.push>1.4)
})
test('steps shake the street more the larger you are, and not at all at your own size',()=>{
  const {f,go}=world();assert.equal(shiver(f,20),0);go(6,{big:true});assert.ok(shiver(f,20)>0);assert.ok(shiver(f,40)>shiver(f,20)*1.5)
})
test('sizeOf: whoever never had a size is their own',()=>{assert.equal(sizeOf({}),1);assert.equal(sizeOf(undefined),1)})
test('each press is told once: which way it went, or that there is no room',()=>{
  const w=world(),told=()=>w.events.filter(e=>e.type==='size').map(e=>[e.by,e.to].join(' '));w.go(1,{big:true});assert.deepEqual(told(),['0 big']);w.go(.1);w.go(.2,{small:true});w.go(.1,{myself:true});assert.deepEqual(told(),['0 big','0 small','0 own'])
  const roof=[];for(let x=-6;x<6;x++)for(let z=-6;z<6;z++)roof.push([x,3,z]);const v=world(roof);v.go(1.5,{big:true});assert.deepEqual(v.events.filter(e=>e.type==='force-no').map(e=>e.code),[9]);assert.ok(v.f.charge>=FULL-5e6)
})

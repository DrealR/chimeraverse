import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,FULL,MASS} from './arena.mjs'
import {CELL,X,Y,Z} from './city.mjs'
import {near as townNear} from './skyline.mjs'
import {materialOf} from './law.mjs'
import {SHAPES,COUNT,furnish,near,standing,whole,heft,lead} from './things.mjs'
const weigh=t=>t.cells.reduce((m,c)=>m+materialOf(c.id&7).density*CELL*CELL*.02,0),hypot=Math.hypot
const mid=i=>{const y=Math.floor(i/(X*Z)),q=i-y*X*Z,z=Math.floor(q/X);return [(q-z*X+.5-X/2)*CELL,(y+.5)*CELL,(z+.5-Z/2)*CELL]}
const streets=()=>townNear('spark',3).grid,town=(o={})=>arena({seed:3,city:streets(),minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,things:true,...o})
test('they stand on open ground, apart, the same ones for the same seed',()=>{
  const g=streets(),before=g.cells.slice(),list=furnish(g,3),again=furnish(streets(),3);assert.deepEqual(list.map(t=>[t.kind,t.cell]),again.map(t=>[t.kind,t.cell]));assert.ok(list.length>25,String(list.length));for(const k in COUNT)assert.ok(list.some(t=>t.kind===k),k)
  let changed=0;for(let i=0;i<g.cells.length;i++)if(g.cells[i]!==before[i]){changed++;assert.equal(before[i],0)}assert.equal(changed,list.reduce((n,t)=>n+t.cells.length,0));for(const t of list)assert.ok(whole(t,g)&&g.get(t.cell[0],t.cell[1]-1,t.cell[2]))
})
test('each is as heavy as it looks: a bus is tons, a lamp is a man or two',()=>{
  const g=streets(),list=furnish(g,3),of=k=>weigh(list.find(t=>t.kind===k)),w=Object.fromEntries(Object.keys(SHAPES).map(k=>[k,of(k)]));assert.ok(w.bus>3500&&w.bus<8000,JSON.stringify(w));assert.ok(w.car>600&&w.car<1500);assert.ok(w.lamp<200&&w.cart<200);for(const t of list)assert.ok(Math.abs(t.mass-weigh(t))<1e-6);assert.ok(heft(w.bus)>.9&&heft(w.car)<.5&&heft(w.lamp)<.2);assert.equal(heft(NaN),0);assert.equal(heft(-3),0)
})
const beside=(a,kind)=>{const t=a.s.things.find(t=>t.kind===kind),f=a.s.f[0];f.x=[t.at[0],t.at[1]+(kind==='car'||kind==='cart'?4.4:5.5),t.at[2]+1];f.v=[0,0,0];f.p=[0,0,0];f.charge=FULL;a.s.f[1].x=[t.at[0]+90,60,t.at[2]];return t}
const still={move:[0,0,0]}
test('a hand near one takes the whole of it, tears nothing and pays no toughness',()=>{
  for(const kind of Object.keys(SHAPES)){const a=town(),s=a.s,t=beside(a,kind),f=s.f[0],paid=s.total.paid;a.step([{...still,grab:true},still]);assert.ok(f.hold?.piece,kind);assert.equal(f.hold.piece.kind,kind);assert.equal(f.hold.piece.blocks.length,t.cells.length);assert.ok(Math.abs(f.hold.piece.mass-weigh(t))<1e-6);assert.ok(s.total.paid-paid<2e6);assert.ok(s.events.some(e=>e.type==='lift'&&e.kind===kind&&e.by===0));assert.equal(standing(t,s.grid).length,0);assert.equal(near(s.things,s.grid,t.at,mid),near(s.things.filter(q=>q!==t),s.grid,t.at,mid))}
})
test('a bus leaves the hand slowly and a lamp fast, for the same light, and whoever throws the bus is pushed back harder',()=>{
  const go=kind=>{const a=town(),s=a.s;beside(a,kind);const f=s.f[0];a.step([{...still,grab:true},still]);for(let n=0;n<30;n++)a.step([{move:[0,1,0]},still]);assert.ok(f.hold,kind);const v=[...f.v];a.step([{...still,throw:[1,.2,0]},still]);const e=s.events.find(e=>e.type==='fling');return {speed:e.speed,back:hypot(f.v[0]-v[0],f.v[1]-v[1],f.v[2]-v[2])}}
  const bus=go('bus'),lamp=go('lamp');assert.ok(bus.speed>35&&bus.speed<110,JSON.stringify(bus));assert.ok(lamp.speed>bus.speed*1.4,JSON.stringify(lamp));assert.ok(bus.back>lamp.back*2,JSON.stringify([bus,lamp]))
})
test('it is heavy in the hand: with a bus you climb slower than with a lamp',()=>{
  const up=kind=>{const a=town(),s=a.s;beside(a,kind);a.step([{...still,grab:true},still]);const y=s.f[0].x[1];for(let n=0;n<60;n++)a.step([{move:[0,1,0],boost:true},still]);return s.f[0].x[1]-y};assert.ok(up('lamp')>up('bus')*1.5,`${up('lamp')} ${up('bus')}`)
})
test('a throw is led: whatever speed the thing has already, it goes to where they will be',()=>{
  for(const [d,w,v,push] of [[[34,1,0],[0,0,0],[0,47,0],50],[[60,-20,10],[30,0,-20],[-10,5,0],120],[[-90,30,5],[0,40,0],[0,0,0],160]]){
    const way=lead(d,w,v,push,8.3);assert.ok(way);let least=1e9;for(let t=0;t<4;t+=.005)least=Math.min(least,Math.hypot(...[0,1,2].map(k=>(v[k]+way[k]*push)*t-(k===1?8.3*t*t:0)-d[k]-w[k]*t)));assert.ok(least<4,`${least}`)}
  assert.equal(lead([500,0,0],[0,0,0],[0,0,0],20),null);assert.equal(lead([10,0,0],[0,0,0],[0,0,0],0),null);assert.equal(lead([10,0,0],[0,0,0],[0,0,0],NaN),null)
})
test('a bus that meets somebody knocks them down and costs plates',()=>{
  const a=town(),s=a.s,t=beside(a,'bus'),[f,o]=s.f;a.step([{...still,grab:true},still]);for(let n=0;n<110;n++)a.step([{move:[0,1,0],boost:true},still]);assert.ok(f.hold,'dropped');const free=([p,q])=>{for(let l=8;l<44;l+=2)for(let u=-2;u<8;u+=2)for(let w=-4;w<6;w+=2)if(s.grid.get(Math.floor((f.x[0]+p*l-q*w)/2+72),Math.floor((f.x[1]+u)/2),Math.floor((f.x[2]+q*l+p*w)/2+72)))return false;return true},to=[...Array(16).keys()].map(k=>[Math.cos(k/8*Math.PI),Math.sin(k/8*Math.PI)]).find(free);assert.ok(to,'houses on every side');o.x=[f.x[0]+34*to[0],f.x[1]+4,f.x[2]+34*to[1]];o.v=[0,0,0];o.p=[0,0,0];const had=o.armour.cells.reduce((n,c)=>n+(c>0),0);a.step([{...still,throw:true},still]);let hit=null;for(let n=0;n<240&&!hit;n++){a.step([still,still]);hit=s.events.find(e=>e.type==='slam'&&e.to===1)}
  assert.ok(hit,'it went by');assert.ok(o.armour.cells.reduce((n,c)=>n+(c>0),0)<had)
})
test('what is broken loose can be picked up too, and nothing has to be torn for it',()=>{
  const a=town(),s=a.s,t=s.things.find(t=>t.kind==='sign'),[f,o]=s.f;f.x=[t.at[0],90,t.at[2]];o.x=[t.at[0]+60,90,t.at[2]];const hover=n=>{for(let k=0;k<n;k++){for(const b of s.f){b.p=[0,0,0];b.v=[0,0,0]}a.step([still,still])}}
  for(const c of t.cells)a.pull(c.i%X,Math.floor(c.i/(X*Z)),Math.floor(c.i/X)%Z);hover(120*6);const lies=[];for(let i=X*Z;i<s.grid.cells.length;i++)if(s.grid.cells[i]&&s.grid.cells[i]!==a.origin[i])lies.push(i);assert.ok(lies.length>0,'nothing came to rest')
  const m=mid(lies[0]);f.x=[m[0],m[1]+3,m[2]];f.p=[0,0,0];f.v=[0,0,0];f.charge=2e5;const others=s.things.filter(q=>q!==t&&near([q],s.grid,f.x,mid));if(others.length)return;a.step([{...still,grab:true},still]);assert.equal(f.hold?.piece?.kind,'rubble');assert.ok(f.hold.piece.blocks.length>=1);assert.ok(f.charge<=2e5)
})
test('after the round it stands where it stood',()=>{
  const a=town(),s=a.s,t=beside(a,'bus');a.step([{...still,grab:true},still]);for(let n=0;n<40;n++)a.step([{move:[0,1,0]},still]);a.step([{...still,throw:[1,0,0]},still]);for(let n=0;n<120*6;n++)a.step([still,still]);assert.ok(!whole(t,s.grid));s.f[1].armour.cells.fill(0);for(let n=0;n<120*30&&!(s.round>1&&s.phase==='fight');n++)a.step([still,still]);assert.ok(whole(t,s.grid),`${standing(t,s.grid).length} of ${t.cells.length}`)
})
test('machines throw them now and then, and the same seed is the same fight',()=>{
  const run=()=>{const a=town({seed:8,minds:[true,true]});let lifts=0,flings=0,hits=0;for(let n=0;n<120*90;n++){a.step();for(const e of a.s.events){if(e.type==='lift')lifts++;if(e.type==='fling'&&e.kind)flings++;if(e.type==='slam')hits++}}return [a.print(),lifts,flings,hits]},[p,lifts,flings]=run();assert.ok(lifts>0&&flings>0,`${lifts} ${flings}`);assert.ok(lifts<40);assert.equal(run()[0],p)
})

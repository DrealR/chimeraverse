import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {arena,MASS,FULL} from './arena.mjs'
import {carry} from './aloft.mjs'
import {body,velocity} from './clash.mjs'
import {makeCovers,takes,slows,share,kilos,KINDS,MOST,HALF,STUFF,LANDS,DUST} from './covers.mjs'
const {hypot,abs}=Math,near=(a,b,e=1e-6)=>assert.ok(abs(a-b)<=e*Math.max(1,abs(a),abs(b)),`${a} ${b}`)
const man=(i=0,v=[0,0,0],o={})=>({i,mass:MASS,...body({mass:MASS,v}),v:[...v],x:[0,40,0],...o})
const rig=(list=[man()],o={})=>{const said=[],bit=[],s={f:list,phase:'fight',time:0,...o};return {s,said,bit,c:makeCovers({s,say:(type,at,more)=>said.push({type,...more}),chip:(f,e)=>{bit.push([f.i,e]);return 3}})}}

test('what sticks keeps the momentum, what falls off keeps the speed, and in the end you weigh what you weighed',()=>{
  const {s,c}=rig([man(0,[180,-40,20])]),f=s.f[0],p=[...f.p];c.through(f,6,900,'dragged',1);assert.deepEqual(f.p,p);assert.ok(f.mass>MASS+60&&hypot(...f.v)<170);for(let k=0;k<3;k++)near(f.v[k],velocity(f)[k])
  const v=hypot(...f.v);for(let n=0;n<60;n++)c.step(1/120);near(hypot(...velocity(f)),v,1e-9);c.bare(f);assert.equal(kilos(f),0);near(f.mass,MASS,1e-12);near(hypot(...velocity(f)),v,1e-9)
})
test('each wall leaves its own stuff, up to what a body can carry, and it wears off, faster in a fast flight',()=>{
  for(const [mat,kind] of Object.entries(STUFF)){const {s,c}=rig();c.through(s.f[0],+mat,1e6,'dragged');near(s.f[0].on[kind],MOST[kind]);for(const k of KINDS)if(k!==kind)assert.equal(s.f[0].on[k],0)}
  const left=(v,t)=>{const {s,c}=rig([man(0,[v,0,0])]);c.through(s.f[0],1,1e6,'dragged');for(let n=0;n<t*120;n++)c.step(1/120);return s.f[0].on.glass}
  near(left(0,HALF.glass),MOST.glass/2,.02);assert.ok(left(300,HALF.glass)<MOST.glass/3);assert.equal(left(0,60),0)
})
test('alone through a wall you only get dusty. Whoever holds you gets less of it than you',()=>{
  const on=how=>{const {s,c}=rig();for(let n=0;n<60;n++)c.through(s.f[0],1,200,how);return share(s.f[0],'glass')};near(on('dragged'),1);near(on('alone'),DUST);const one=how=>{const {s,c}=rig();c.through(s.f[0],1,200,how);return s.f[0].on.glass};assert.ok(one('holder')<one('dragged')&&one('alone')<one('holder'))
})
test('water and metal turn light, metal and sand turn a blade, sand is slow, and shards make every blow worse',()=>{
  const in_=k=>({on:{glass:0,water:0,metal:0,sand:0,wood:0,[k]:MOST[k]}});assert.equal(takes({},'push'),1);assert.equal(takes(in_('water'),'no such way'),1)
  assert.ok(takes(in_('water'),'light')<.75&&takes(in_('metal'),'light')<.7&&takes(in_('metal'),'cut')<.7&&takes(in_('sand'),'cut')<.7);assert.ok(takes(in_('glass'),'push')>1.25&&takes(in_('sand'),'light')>1);assert.ok(slows(in_('sand'))<slows(in_('water'))&&slows(in_('water'))<1&&slows({})===1)
  const all={on:{...MOST}};for(const w of ['push','light','cut'])assert.ok(takes(all,w)>=.3&&takes(all,w)<=1.4)
})
test('the table is the one the powers use',{skip:!existsSync(new URL('../laws/powers/powers.mjs',import.meta.url))},async()=>{
  const {WAYS}=await import('../laws/powers/powers.mjs');for(const w of ['push','light','cut'])for(const [k,v] of Object.entries(LANDS[w]))assert.equal(v,WAYS[w][k==='glass'?'ice':k],w+' '+k)
})
test('shards cut the hand that takes hold, metal rings, and each is said once',()=>{
  const {s,c,said,bit}=rig([man(0),man(1)]);c.through(s.f[1],1,1e6,'dragged',0);c.through(s.f[1],1,1e6,'dragged',0);assert.equal(said.filter(e=>e.type==='covered').length,1);assert.deepEqual([said[0].by,said[0].to,said[0].kind],[0,1,'glass'])
  c.touch(s.f[0],s.f[1]);assert.deepEqual(bit.map(b=>b[0]),[0]);assert.ok(bit[0][1]>1e5&&s.f[1].on.glass<MOST.glass);assert.ok(said.some(e=>e.type==='shards'&&e.to===0&&e.by===1))
  c.bare(s.f[1]);c.through(s.f[1],5,1e6,'dragged',0);assert.ok(c.struck(s.f[1],0)>.1);assert.ok(said.some(e=>e.type==='ring'&&e.to===1));assert.equal(c.struck(s.f[0],1),0)
})
test('the sea soaks, and washes the rest away',()=>{
  const {s,c}=rig();const f=s.f[0];c.through(f,6,1e6,'dragged');for(let n=0;n<180;n++)c.wet(f,1/120);assert.ok(share(f,'water')>.9&&share(f,'sand')<.15)
})
test('nothing that is broken gets in',()=>{
  const {s,c}=rig([man(0),man(1,[0,0,0],{joined:{}}),man(2,[0,0,0],{within:1})]),f=s.f[0],was=JSON.stringify(s.f)
  for(const kg of [NaN,-5,Infinity,'9',null])assert.equal(c.through(f,1,kg,'dragged'),0);for(const m of [0,99,null,'x'])assert.equal(c.through(f,m,100,'dragged'),0);c.through(null,1,9);c.through(s.f[1],1,900,'dragged');c.through(s.f[2],1,900,'dragged');c.wet(null,1);c.wet(f,NaN);c.step(NaN);c.step(-1);c.bare(null);c.touch(null,f);c.struck(null);assert.equal(JSON.stringify(s.f),was)
})
// ---- in the fight itself
const drag=(covers,seed=5)=>{const a=arena({seed,minds:[false,false],whole:true,might:true,grabs:true,dives:true,drops:true,covers}),s=a.s,[f,o]=s.f;f.x=[0,60,0];o.x=[4,60,0];f.charge=o.charge=FULL;for(let n=0;n<40&&!f.hold;n++)a.step([{move:[0,0,0],grab:true,target:1},{move:[0,0,0]}]);return {a,s,f,o}}
function through(covers){ // take hold, and fly at the nearest tower
  const {a,s,f,o}=drag(covers);assert.ok(f.hold,'nobody was held');let way=null,far=1e9;const [X,Y,Z]=[s.grid.X,s.grid.Y,s.grid.Z];for(let i=0;i<s.grid.cells.length;i++)if(s.grid.cells[i]){const x=i%X,z=Math.floor(i/X)%Z,y=Math.floor(i/(X*Z)),p=[(x+.5-X/2)*2,(y+.5)*2,(z+.5-Z/2)*2];if(abs(p[1]-60)>4)continue;const l=hypot(p[0]-f.x[0],p[2]-f.x[2]);if(l<far&&l>20){far=l;way=[(p[0]-f.x[0])/l,0,(p[2]-f.x[2])/l]}}
  let most=0,kind=null,heavy=0;const said=[],c0=f.charge+s.total.paid;for(let n=0;n<400&&f.hold;n++){f.hold.tire=0;a.step([{move:way,boost:true},{move:[0,0,0]}]);said.push(...s.events);if(!covers)continue;for(const k of KINDS)if(share(o,k)>most){most=share(o,k);kind=k}heavy=Math.max(heavy,o.mass)}
  return {a,s,f,o,most,kind,heavy,said,paid:s.total.paid,c0}
}
test('dragged through a tower, you come out covered in it and heavier, and it is gone again later',()=>{
  const on=through(true),off=through(false);assert.ok(on.most>.35,`only ${on.most} of ${on.kind}`);assert.ok(on.heavy>MASS*1.05);assert.ok(on.said.some(e=>e.type==='covered'&&e.to===1&&e.by===0));assert.equal(off.o.on,undefined)
  for(let n=0;n<120*40;n++)on.a.step([{move:[0,1,0]},{move:[0,1,0]}]);for(const f of on.s.f){assert.ok(kilos(f)<1);assert.ok(abs(f.mass-kilos(f)-MASS)<10,String(f.mass))}
})
test('whoever drags somebody heavy pays for it: the same pull through open air costs more light, and gets less far',()=>{
  const pull=kg=>{const {a,s,f,o}=drag(true);if(kg)a.covers().through(o,6,kg,'dragged',0);const x=[...f.x],p=s.total.paid;for(let n=0;n<50;n++){f.hold.tire=0;a.step([{move:[0,1,0],boost:true},{move:[0,0,0]}])}assert.ok(f.hold);return [s.total.paid-p,f.x[1]-x[1]]}
  const light=pull(0),heavy=pull(1e6);assert.ok(heavy[0]>light[0]*1.05,`${heavy} ${light}`);assert.ok(heavy[1]<light[1])
})
test('two who become one shake it off first, and weigh after it what they weighed before',()=>{
  const seat=(x,side,target)=>({x:[x,80,0],side,target}),a=arena({seed:3,city:'sky',whole:true,might:true,grabs:true,covers:true,fighters:[seat(0,'us',2),seat(5,'us',2),seat(200,'them',0)]}),s=a.s
  a.covers().through(s.f[0],6,1e6,'dragged',2);a.covers().through(s.f[1],5,1e6,'dragged',2);assert.ok(s.f[0].mass>MASS+100);s.f[0].charge=s.f[1].charge=FULL
  const hands=act=>s.f.map((_,i)=>({move:[0,0,0],act:i<2?act:undefined,mate:i<2?1-i:undefined}));let one=null;for(let n=0;n<240&&!one;n++){a.step(hands('join'));one=s.f.find(f=>f.joined)}
  assert.ok(one,'they never became one');near(one.mass,2*MASS,1e-9);for(let n=0;n<120*30&&s.f.some(f=>f.joined);n++)a.step(hands('part'));for(let i=0;i<2;i++)near(s.f[i].mass,MASS,1e-9)
})
test('nothing goes along to the next world',()=>{
  const make=()=>arena({seed:3,minds:[false,false],whole:true,might:true,grabs:true,drops:true,covers:true}),a=make(),b=make(),was=a.s.f[1].mass;a.covers().through(a.s.f[1],6,1e6,'dragged',0);carry(a,b);near(b.s.f[1].mass,was,1e-12);assert.equal(kilos(b.s.f[1])+kilos(a.s.f[1]),0)
})
test('two machines fight on with it, weigh what they should, and the same seed is the same fight',()=>{
  const run=()=>{const a=arena({seed:11,minds:[true,true],whole:true,might:true,grabs:true,dives:true,drops:true,covers:true});let seen=0;for(let n=0;n<120*50;n++){a.step();for(const f of a.s.f){assert.ok(Number.isFinite(f.mass)&&f.mass>MASS*.8&&f.mass<MASS*2.6);if(kilos(f)>1)seen++}}return [a.print(),seen]}
  const [p,seen]=run();assert.equal(run()[0],p);assert.ok(seen>120,`covered for ${seen/240} s in 50`)
})

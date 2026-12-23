// The keeper: many bodies, one step at a time, and one ledger. The books are checked from outside, by a small world that really carries the charges and the motion.
import test from 'node:test'
import assert from 'node:assert/strict'
import {presence,bearing,harden,flier,SLOWEST} from './presence.mjs'
import {dice} from './build.mjs'
import {body,velocity,energyOf} from './clash.mjs'
import {FULL,MASS,STEP} from './arena.mjs'
import {materials} from './law.mjs'
const near=(a,b,e=1e-6,why='')=>assert.ok(Math.abs(a-b)<=e*Math.max(1e-12,Math.abs(a),Math.abs(b)),`${why} ${a} and ${b}`)
const floor={y:0,mat:materials.stone.id},still={x:[0,2.2,0],v:[0,0,0],mass:MASS,charge:2e7}
const run=(k,bodies,seconds,see,world={floor})=>{let f;for(let i=0;i<Math.round(seconds*120);i++){f=k.step(bodies,STEP,world);bodies.forEach((b,j)=>{b.charge-=f.bodies[j].spend});see?.(f,i)}return f}
const balanced=l=>near(l.taken+l.lent+l.braked,l.held+l.motion+l.home,1e-9,'the books')

test('nothing asked, nothing taken: a body that does not bear pays only for the floor it stands on, which is nothing once it stands',()=>{
  const k=presence(),b=[{id:0,...still},{id:1,...still,x:[4,2.2,0],charge:4e6}],f=run(k,b,1);assert.equal(f.bodies[0].spend,0);assert.equal(b[0].charge,2e7);assert.deepEqual(f.bodies.map(q=>q.push),[[0,0,0],[0,0,0]])
  assert.equal(f.bodies[0].rise,1);assert.ok(f.bodies[1].rise>.99);assert.deepEqual(k.ledger(),{taken:0,lent:0,braked:0,motion:0,home:0,held:0});assert.equal(f.bodies[0].out,0)
})
test('to bear is paid while it lasts, and what is still yours comes back',()=>{
  const k=presence(),b=[{id:0,...still,bear:true}];const f=run(k,b,1);assert.ok(f.bodies[0].out>.9*bearing(b[0].charge)&&f.bodies[0].out<=bearing(2e7));const lost=2e7-b[0].charge;assert.ok(lost>1e5&&lost<.02*2e7,'one second costs '+lost)
  balanced(k.ledger());near(k.ledger().taken,lost,1e-9);const held=k.ledger().held;b[0].bear=false;const before=b[0].charge,g=run(k,b,1);assert.ok(g.bodies[0].out<held*1e-3,'a second is eight times as long as it takes');assert.ok(b[0].charge>before&&b[0].charge<before+held,'most of it comes home to you, less what burned');balanced(k.ledger())
  const poor=[{id:0,...still,charge:0,bear:true}];const q=run(presence(),poor,.5);assert.equal(q.bodies[0].out,0);assert.equal(poor[0].charge,0)
})
test('who bears draws the others in, they draw back as hard, and the light outside pays for every bit of speed',()=>{
  const k=presence(),b=[{id:'a',...still,charge:FULL,bear:true},{id:'b',...still,x:[7,2.2,0],charge:3e6}];let most=0
  run(k,b,.6,f=>{const [p,q]=f.bodies.map(o=>o.push);p.forEach((v,i)=>near(v,-q[i],1e-9));most=Math.max(most,-q[0]/STEP/MASS)});assert.ok(most>50&&most<250,'pull, m/s²: '+most);assert.ok(k.ledger().motion>0);balanced(k.ledger())
})
test('the books balance from outside: six fighters who bear, open doors, harden, fly, fall and get thrown for twenty seconds',()=>{
  const r=dice(69),k=presence(),F=Array.from({length:6},(_,i)=>({id:i,side:i%2,x:[r()*24,1.5+r()*9,r()*24],p:[0,0,0],charge:r()*FULL,door:0,fist:0,bear:false,down:0})),ke=()=>F.reduce((n,f)=>n+energyOf({mass:MASS,p:f.p}),0),all=()=>F.reduce((n,f)=>n+f.charge,0)
  let outside=0;const start=all()+ke();let first=0
  for(let i=0;i<2400;i++){
    for(const f of F){if(r()<.02)f.bear=!f.bear;f.door=Math.max(0,Math.min(1,f.door+(r()-.5)*.2));if(r()<.01&&!f.fist){f.fist=harden(f.charge).cost;f.charge-=f.fist}else if(r()<.03)f.fist=0;if(r()<.01)f.down=.6;f.down=Math.max(0,f.down-STEP)
      const was=ke();if(f.down>0&&r()<.1)f.p=f.p.map(v=>v+(r()-.5)*MASS*60);outside+=ke()-was // a throw is somebody else's bill
      const v=velocity({mass:MASS,p:f.p}),push=[0,1,2].map(()=>(r()-.5)*MASS*700),had=energyOf({mass:MASS,p:f.p});if(!f.down){const w=k.fly(f.id,{v,push,mass:MASS,dt:STEP,high:f.x[1]});f.p=f.p.map((q,n)=>q+push[n]*w.gain*STEP);outside+=energyOf({mass:MASS,p:f.p})-had-(w.useful-w.brake)*STEP}
      f.x=f.x.map((q,n)=>q+v[n]*STEP);f.x[1]=Math.max(1.5,f.x[1]);if(f.x[1]===1.5){const was_=ke();f.p[1]=Math.abs(f.p[1]);outside+=ke()-was_}}
    const q=k.step(F.map(f=>({id:f.id,side:f.side,x:f.x,v:velocity({mass:MASS,p:f.p}),mass:MASS,charge:f.charge,door:f.door,bear:f.bear,fist:f.fist,down:f.down})),STEP,{floor,ear:F[0].x});if(!i)first=0
    F.forEach((f,j)=>{const b=q.bodies[j];assert.ok(b.spend<=f.charge+1e-6,'never more than there is');f.charge=Math.max(0,f.charge-b.spend);f.p=f.p.map((v,n)=>v+b.push[n])});const l=k.ledger();for(const n in l)assert.ok(l[n]>=0&&Number.isFinite(l[n]),n);balanced(l)}
  const l=k.ledger();assert.ok(l.motion>0&&l.held>0&&l.lent>0);near(all()+ke()+l.held+l.home,start+l.lent+outside,1e-6,'charge, speed, light held and light gone home are what there was and what was lent')
})
test('the floor sinks like water does, not at once, and what bends it is paid for',()=>{
  const k=presence(),b=[{id:0,...still,door:0}];run(k,b,.5);const flat=k.frame.bodies[0].floor.deep;b[0].door=1;const deep=[];run(k,b,3,f=>deep.push(f.bodies[0].floor.deep));assert.ok(deep[0]<flat*1.2&&deep.at(-1)>flat*10);for(let i=1;i<deep.length;i++)assert.ok(deep[i]>=deep[i-1]-1e-9&&deep[i]-deep[i-1]<.02,'no jump')
  assert.ok(k.ledger().home>2*k.frame.bodies[0].floor.work*.99,'what sinks it and what runs off as waves');b[0].door=0;const up=run(k,b,4);near(up.bodies[0].floor.deep,flat,.05);balanced(k.ledger())
  const leap=presence(),c=[{id:0,...still}];run(leap,c,.5);const was=leap.frame.bodies[0].floor.deep;c[0].thrust=[0,760*MASS,0];const top=run(leap,c,.3).bodies[0].floor;assert.ok(top.deep>was*5&&top.crack>0,'a leap cracks the stone it leaves')
})
test('dust climbs no faster than twelve metres a second and settles slowly, and the ear gets used to the press',()=>{
  const k=presence(),b=[{id:0,...still,bear:true}],tall=[],keep=[];run(k,b,4,f=>{tall.push(f.bodies[0].dust.tall);keep.push(f.ears.keep)},{floor,ear:[5,2.2,0]});for(let i=1;i<tall.length;i++)assert.ok(tall[i]-tall[i-1]<=12*STEP+1e-9);assert.ok(tall.at(-1)>15)
  const low=Math.min(...keep);assert.ok(low<.8,'it goes quiet: '+low);let was=1;for(const v of keep){assert.ok(Math.abs(v-was)<.05,'under half a decibel a step: '+(v-was));was=v}const later=run(k,b,14,null,{floor,ear:[5,2.2,0]}).ears.keep;assert.ok(later>low+.1,'and you swallow');b[0].bear=false;const after=run(k,b,1,null,{floor,ear:[5,2.2,0]}).bodies[0].dust.tall;assert.ok(after>tall.at(-1)*.5)
})
test('the weaker one stays down longer when the other bears, a friend does not press, and nobody is ever trapped',()=>{
  const pair=(bear,side)=>{const k=presence();return run(k,[{id:0,...still,charge:FULL,bear,side:0},{id:1,...still,x:[4.6,2.2,0],charge:2e6,side,down:1}],.6).bodies[1].rise}
  assert.ok(pair(false,1)>.98);assert.ok(pair(true,1)<.7);assert.equal(pair(true,0),1)
  const k=presence();run(k,Array.from({length:39},(_,i)=>({id:i,...still,x:[Math.cos(i)*3,2,Math.sin(i)*3],charge:FULL,bear:true,side:0})).concat({id:99,...still,x:[0,2,0],charge:0,side:1,down:1}),.6);assert.equal(k.frame.bodies[39].rise,SLOWEST)
})
test('practice is kept per body, and it can be saved and given back',()=>{
  const k=presence();for(let i=0;i<120*40;i++)k.fly('a',{v:[0,0,0],push:[760*MASS,0,0],mass:MASS,dt:STEP});const r=k.record('a');assert.ok(r.along[0]>.2);assert.deepEqual(k.record('b'),flier());assert.equal(k.fly('b',{v:[0,0,0],push:[760*MASS,0,0],mass:MASS,dt:STEP}).gain,1)
  const n=presence();n.learn('a',JSON.parse(JSON.stringify(r)));assert.equal(n.fly('a',{v:[0,0,0],push:[1e5,0,0],mass:MASS,dt:STEP}).gain,k.fly('a',{v:[0,0,0],push:[1e5,0,0],mass:MASS,dt:STEP}).gain);balanced(n.ledger())
})
test('same input, same output, and the frame is the caller\'s to read',()=>{
  const go=()=>{const k=presence(),b=[{id:0,...still,bear:true},{id:1,...still,x:[5,3,2],charge:5e6,door:.4}];return JSON.stringify([run(k,b,.7,null,{floor,ear:[1,2,3]}),k.ledger(),b])};assert.equal(go(),go())
})
test('it takes only what is a body: hostile and broken input is refused and leaves the keeper as it was',()=>{
  const k=presence(),ok={id:0,...still};run(k,[ok],.1);const was=JSON.stringify([k.frame,k.ledger()])
  for(const bad of [null,5,[],{...ok,x:[0,NaN,0]},{...ok,x:[0,0]},{...ok,charge:-1},{...ok,charge:Infinity},{...ok,mass:0},{...ok,door:2},{...ok,bear:'yes'},{...ok,fist:-1},{...ok,v:[1200,0,0]},{...ok,id:{}},{...ok,thrust:[1,2]},{...ok,side:.5},JSON.parse('{"__proto__":{"charge":1},"x":[0,1,0],"v":[0,0,0],"mass":400,"charge":1}')])assert.throws(()=>k.step([bad],STEP,{floor}),undefined,JSON.stringify(bad))
  for(const list of [null,{},Array.from({length:41},(_,i)=>({...ok,id:i})),[ok,ok]])assert.throws(()=>k.step(list,STEP,{floor}));for(const dt of [-1,NaN,.2,'1'])assert.throws(()=>k.step([ok],dt,{floor}));for(const w of [null,{floor:{y:NaN}},{floor:{y:0,mat:9}},{g:0},{floor,ear:[1]}])assert.throws(()=>k.step([ok],STEP,w))
  for(const m of [{v:[0,0,NaN]},{push:[Infinity,0,0]},{mass:-1},{dt:9},{high:NaN}])assert.throws(()=>k.fly(0,{v:[0,0,0],push:[1,0,0],mass:MASS,dt:STEP,...m}));assert.throws(()=>k.learn(0,{v:1}));assert.equal(JSON.stringify([k.frame,k.ledger()]),was)
})
test('forty bodies fit in a step',()=>{
  const k=presence(),b=Array.from({length:40},(_,i)=>({id:i,...still,x:[i%8*6,2+i%5,Math.floor(i/8)*6],charge:1e6*(i+1),bear:i%3===0,down:i%4?0:1}));run(k,b,.5)
  // The quickest of eight short runs. A machine busy with other work makes the rest longer, and that says nothing about this file.
  const us=Math.min(...Array.from({length:8},()=>{const t=performance.now();run(k,b,.125);return (performance.now()-t)/15*1e3}));console.log(`# 40 bodies: ${us.toFixed(0)} millionths of a second a step`);assert.ok(!process.env.SPEED||us<4000,String(us))
})
test('it does not matter who is first in the list: equals pay the same, stand the same, and every shuffle gives one answer',()=>{
  const two=v=>{const k=presence(),mk=(id,x,v)=>({id,side:id,x:[x,2,0],v:[v,0,0],mass:400,charge:2e7,bear:true}),l=[mk(0,0,v),mk(1,5,-v)];for(let i=0;i<120;i++)k.step(l,1/120,{});return k.frame.bodies}
  for(const v of [0,40,300]){const [a,b]=two(v);assert.ok(Math.abs(a.out/b.out-1)<1e-12,`at ${v} m/s the second has ${b.out/a.out} of the light of the first`);assert.ok(Math.abs(a.rise-1)<1e-12&&Math.abs(b.rise-1)<1e-12);assert.ok(Math.abs(a.push[0]+b.push[0])<1e-9)}
  const crowd=Array.from({length:7},(_,i)=>({id:i,side:i%3,x:[Math.cos(i)*4,2+i%2,Math.sin(i*2)*5],v:[90*Math.sin(i*5),20*Math.cos(i),-130*Math.cos(i*3)],mass:300+40*i,charge:(i+1)*5e6,bear:i!==4}))
  const go=list=>{const k=presence();for(let i=0;i<60;i++)k.step(list,1/120,{});return {by:Object.fromEntries(k.frame.bodies.map(b=>[b.id,[b.out,b.rise,...b.push]])),l:k.ledger()}},one=go(crowd)
  for(const to of [[6,5,4,3,2,1,0],[3,0,6,1,5,2,4]]){const other=go(to.map(i=>crowd[i]));for(const id in one.by)one.by[id].forEach((v,n)=>assert.ok(Math.abs(v-other.by[id][n])<=1e-9*Math.max(1,Math.abs(v)),`body ${id}, answer ${n}: ${v} or ${other.by[id][n]}`))}
})
test('nobody pulls harder than their light can pay for, and the books still close',()=>{
  for(const v of [200,600,1100]){const k=presence(),l=[{id:0,side:0,x:[0,2,0],v:[v,0,0],mass:400,charge:4e7,bear:true},{id:1,side:1,x:[3,2,0],v:[-v,0,0],mass:400,charge:3e6,bear:true},{id:2,side:2,x:[0,2,3],v:[0,0,-v],mass:900,charge:1e6,bear:true}]
    for(let i=0;i<120;i++){const f=k.step(l,1/60,{});for(const b of f.bodies)assert.ok(b.out>=0)}
    const q=k.ledger();assert.ok(q.motion>0);assert.ok(q.lent<=1e-9*q.motion,'speed nobody paid for: '+q.lent+' J');assert.ok(Math.abs(q.taken+q.lent+q.braked-q.held-q.motion-q.home)<=1e-9*(q.taken+q.braked+1),JSON.stringify(q))}
})

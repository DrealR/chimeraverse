import test from 'node:test'
import assert from 'node:assert/strict'
import {C,AIR,laws,collide,body,velocity,energyOf,glass} from './clash.mjs'
let seed=7;const r=(a=0,b=1)=>a+(b-a)*((seed=(seed*16807)%2147483647)/2147483647)
const near=(a,b,e=1e-9)=>assert.ok(Math.abs(a-b)<=e*Math.max(1,Math.abs(a),Math.abs(b)),`${a} and ${b}`)

test('however hard you push, you never reach light',()=>{
  let last=0;for(let p=1;p<1e12;p*=3){const v=laws.speed(p,400);assert.ok(v>last||v===C);assert.ok(v<=C);last=v}
  near(laws.speed(400*50*laws.weight(50),400),50)
})
test('your clock slows as you speed up, and never runs backwards',()=>{
  near(laws.clock(0),1);near(laws.clock(C*.6),.8);near(laws.clock(C*.8),.6)
  for(let v=0;v<C;v+=37)near(laws.clock(v)*laws.weight(v),1,1e-12)
})
test('a faster swing shows a longer wind-up',()=>assert.ok(laws.windup(220)>laws.windup(60)*3))
test('a guard at the last moment springs, an old one soaks, no guard does neither',()=>{
  assert.ok(laws.spring(.02)>.9);assert.ok(laws.spring(.4)<.2);assert.ok(laws.spring(-1)<.3)
})
test('every collision keeps momentum and never makes energy',()=>{
  for(let i=0;i<4000;i++){
    const a=body({mass:r(80,900),v:[r(-900,900),r(-300,300),r(-300,300)].map(x=>x*.8)}),b=body({mass:r(80,900),v:[r(-900,900),r(-300,300),r(-300,300)].map(x=>x*.8)})
    const n=[r(-1,1),r(-1,1),r(-1,1)],l=Math.hypot(...n);for(let k=0;k<3;k++)n[k]/=l
    const p0=a.p.map((x,k)=>x+b.p[k]),e0=energyOf(a)+energyOf(b),hit=collide(a,b,n,r(0,.98))
    for(let k=0;k<3;k++)near(hit.a.p[k]+hit.b.p[k],p0[k],1e-9)
    near(energyOf(hit.a)+energyOf(hit.b)+hit.loose,e0,1e-9);assert.ok(hit.loose>=-1e-6*e0,`${hit.loose} of ${e0}`)
    for(const x of [hit.a,hit.b])assert.ok(Math.hypot(...velocity(x))<C)
  }
})
test('two bodies already moving apart do not hit',()=>{
  const a=body({mass:400,v:[-50,0,0]}),b=body({mass:400,v:[50,0,0]}),h=collide(a,b,[1,0,0],.5);assert.equal(h.loose,0);assert.deepEqual(h.a.p,a.p)
})
test('the flash comes first and the boom comes after',()=>{for(const d of [5,80,400])assert.ok(laws.seen(d)<laws.heard(d))
  assert.ok(laws.boom(1e6,10)>laws.boom(1e6,20)*3.9)})
test('light has a push, because light is slow here',()=>{near(laws.beam(12e6),12e6/C);assert.ok(laws.beam(12e6)/400>20)})
test('gravity gets weaker with distance and never blows up at zero',()=>{assert.ok(laws.pull(1,10)>laws.pull(1,40));assert.ok(Number.isFinite(laws.pull(1,0)))})
test('light ahead of you turns blue and light behind turns red',()=>{assert.ok(laws.tint(400,1)>1.3);assert.ok(laws.tint(400,-1)<.8);near(laws.tint(0,1),1)})
test('the glass shows the very function that ran, and replaying it gives the same answer',()=>{
  const g=glass(8),out=g.run(3,'windup',180),row=g.rows[0]
  assert.equal(row.out,out)
  const again=new Function('C','AIR','laws',`return (${row.code})(...${JSON.stringify(row.in)})`)(C,AIR,laws)
  assert.equal(again,out);assert.ok(row.says.length>10)
  for(let i=0;i<40;i++)g.run(i,'clock',i);assert.equal(g.rows.length,8)
  assert.throws(()=>g.run(1,'constructor',1));assert.throws(()=>g.run(1,'nope',1))
})
test('every law has a plain sentence and gives a finite number',()=>{
  const g=glass(99),tries={weight:[300],speed:[4e5,400],clock:[300],windup:[90],brace:[.05],spring:[.05],push:[400,300,200,.5],hold:[5e6],boom:[1e6,30],heard:[90],seen:[90],cone:[500],beam:[1e6],pull:[1,30],tint:[300,.5],breach:[400,60],blow:[5,1]}
  assert.deepEqual(Object.keys(tries).sort(),Object.keys(laws).sort())
  for(const k in tries)assert.ok(Number.isFinite(g.run(0,k,...tries[k])),k)
})

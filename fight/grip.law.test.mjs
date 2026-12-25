// The hand that holds things on a spring: checks that can fail. Pure numbers, no town.
import test from 'node:test'
import assert from 'node:assert/strict'
import {GRIP,STATES,comes,costs,far0,hangs,next,poseOf,quick,spring,sways,tiltOf,tugs,wants} from './grip.law.mjs'
const DT=1/120,LUMP=8e3,CAR=2e3,TOWER=7.6e5,len=a=>Math.hypot(...a)
const swing=(mass,d=30,s=4)=>{let x=[0,0,0],v=[0,0,0];const o=[];for(let i=0;i<s*120;i++){v=spring(x,v,[d,0,0],mass,DT);x=x.map((q,k)=>q+v[k]*DT);o.push(x[0])}return {o,v}}

test('it follows at once: under a tenth of a second and you see it move, even a tower',()=>{
  for(const m of [CAR,LUMP,TOWER])assert.ok(swing(m).o[11]>.6,`${m} kg moved ${swing(m).o[11]} m in .1 s`)
})
test('it swings past and settles: never dead, never for ever',()=>{
  for(const m of [CAR,LUMP,TOWER]){const {o}=swing(m,30,6),top=Math.max(...o);assert.ok(top>33&&top<40,`${m} kg swung to ${top} of 30`);assert.ok(Math.abs(o.at(-1)-30)<.6,`${m} kg ended at ${o.at(-1)}`)}
})
test('heavier comes later, and nothing is so heavy that it never comes',()=>{
  const at=m=>swing(m,30,6).o.findIndex(x=>x>=30)/120,t=[CAR,LUMP,3e4,TOWER,5e6].map(at);for(let i=1;i<t.length;i++)assert.ok(t[i]>=t[i-1],t.join());assert.ok(t[3]>t[0]*2,'a tower takes far longer than a car: '+t);assert.ok(t[0]<.35,'car '+t[0]);assert.ok(t[3]<1.3,'tower '+t[3])
})
test('no steps: between two pictures of the fight its speed never jumps',()=>{
  for(const m of [CAR,LUMP,TOWER]){let x=[0,0,0],v=[0,0,0],worst=0;for(let i=0;i<480;i++){const was=v,to=[Math.sin(i/60)*60,i>200?30:0,0];v=spring(x,v,to,m,DT);x=x.map((q,k)=>q+v[k]*DT);worst=Math.max(worst,len(v.map((q,k)=>q-was[k])))}assert.ok(worst<=GRIP.most*DT+1e-9,`${m}: ${worst}`)}
})
test('a wild flick is held to a speed the hand can give, and never to nonsense',()=>{
  let x=[0,0,0],v=[0,0,0],top=0;for(let i=0;i<600;i++){v=spring(x,v,[i%60<30?4e3:-4e3,0,0],CAR,DT);x=x.map((q,k)=>q+v[k]*DT);top=Math.max(top,len(v))}assert.ok(top<=GRIP.top+1e-6&&top>GRIP.top*.5,'top '+top)
  assert.ok(spring([0,0,0],[0,0,0],[NaN,0,0],CAR,DT).every(Number.isFinite));assert.ok(spring([0,0,0],[1,2,3],[1,0,0],0,DT).every(Number.isFinite))
})
test('let go in the middle of a swing and that speed is a throw',()=>{
  const lump=swing(LUMP,60,.25),tower=swing(TOWER,60,.7);assert.ok(len(lump.v)>90,'lump '+len(lump.v));assert.ok(len(tower.v)>35,'tower '+len(tower.v))
})
test('what hangs there leans behind the way it is swung, and comes back upright',()=>{
  let t=[0,0],w=[0,0],most=0;for(let i=0;i<60;i++){[t,w]=sways(t,w,[60,0,0],LUMP,8,DT);most=Math.max(most,len(t))}assert.ok(t[0]>.05,'its foot trails, so its head leans ahead: '+t);assert.ok(Math.abs(t[1])<1e-9);assert.ok(most<=GRIP.lean+1e-9)
  for(let i=0;i<120*8;i++)[t,w]=sways(t,w,[0,0,0],LUMP,8,DT);assert.ok(len(t)<.01,'still leaning '+t)
})
test('a lean is a way and an angle, there and back, and smooth through upright',()=>{
  for(const t of [[.3,0],[0,-.7],[-.2,.4],[1.5,.1]]){const p=poseOf(t),b=tiltOf(p.way,p.angle);assert.ok(Math.abs(len(p.way)-1)<1e-9);assert.ok(p.angle>=0);assert.ok(Math.hypot(b[0]-t[0],b[1]-t[1])<1e-9)}
  const p=poseOf([0,0],[0,0,1]);assert.equal(p.angle,0);assert.deepEqual(p.way,[0,0,1])
})
test('your light pays for lifting and for speed, and gets nothing back for coming down',()=>{
  assert.equal(costs(LUMP,[0,0,0],[0,0,0],0),0);const up=costs(LUMP,[0,0,0],[0,0,0],10),fast=costs(LUMP,[0,0,0],[50,0,0],0);assert.ok(Math.abs(up*GRIP.field-LUMP*GRIP.g*10)<1);assert.ok(Math.abs(fast*GRIP.field-.5*LUMP*2500)<1)
  assert.equal(costs(LUMP,[50,0,0],[0,0,0],0),0);assert.equal(costs(LUMP,[0,0,0],[0,0,0],-5),0)
  assert.ok(costs(TOWER,[0,0,0],[30,0,0],20)<2e7,'a full body of light swings a tower twice at least');assert.ok(costs(TOWER,[0,0,0],[30,0,0],20)>4e6,'and not all evening')
})
test('what comes loose grows with how long you dig: a lump at once, the whole of it when you go on',()=>{
  assert.equal(comes(0),0);assert.ok(comes(.12)>=2);let last=0;for(let t=0;t<GRIP.whole;t+=.02){const r=comes(t);assert.ok(r>=last);last=r}assert.ok(last<9,'widest lump '+last);assert.equal(comes(GRIP.whole),Infinity)
})
test('a tug is the way you look going aside. A trembling thumb is none',()=>{assert.equal(tugs([1,0,0],[1,0,0]),false);const at=a=>[Math.cos(a),0,Math.sin(a)];assert.equal(tugs([1,0,0],at(.03)),false);assert.equal(tugs([1,0,0],at(.16)),true)})
test('small things come close, a tower stays far enough that it does not stand on you',()=>{
  assert.ok(hangs(4)<16);assert.ok(hangs(55)>60);let f=far0(100,4);assert.ok(f>90,'it does not jump to you');for(let i=0;i<120*3;i++)f=wants(f,4,DT);assert.ok(Math.abs(f-hangs(4))<4,'after 3 s '+f);assert.ok(wants(10,55,DT)>10,'and what is too near goes out')
})
test('the hand has three states, and every press ends',()=>{
  const {free,digs,holds,spent}=STATES,all=[free,digs,holds,spent],bits=[false,true];let seen=0
  for(const s of all)for(const down of bits)for(const may of bits)for(const found of bits)for(const loose of bits)for(const ready of bits)for(const kept of bits){
    const n=next(s,{down,may,found,loose,ready,kept});seen++;assert.ok(all.includes(n));if(!down&&s!==digs)assert.equal(n,free);if(!may&&down&&s!==free)assert.equal(n,spent);if(s===spent&&down)assert.equal(n,spent);if(n===holds&&s!==holds)assert.ok(loose||ready);if(s===holds&&down&&may&&!kept)assert.equal(n,spent)
  }assert.equal(seen,256)
  assert.equal(next(free,{down:true,may:true,found:true}),digs);assert.equal(next(free,{down:true,may:true,found:true,loose:true}),holds);assert.equal(next(digs,{down:true,may:true,found:true,ready:true}),holds);assert.equal(next(digs,{down:false,may:true}),free)
})

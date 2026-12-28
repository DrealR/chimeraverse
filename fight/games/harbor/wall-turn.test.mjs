import test from 'node:test'
import assert from 'node:assert/strict'
import {can_peel} from './turn-rule/laws.mjs'
import {wallTurns,contact,tangent} from './wall-turn.mjs'
const wall=(x,y,z)=>x>=0?1:0
function play(index=19,solid=wall,dir=[1,.07,.03]){
 const s={tick:0,time:54,grid:{district:true},phase:'fight',f:Array.from({length:30},(_,i)=>({i,side:i,out:true}))}
 const q={target:(index+1)%30,move:dir,boost:true,guard:false,charge:25}
 const me=Object.assign(s.f[index],{out:false,heldBy:[],x:[-1.46,38.5,-185.7],v:[0,.5,-19],target:q.target,guard:-1,within:-1})
 const o=Object.assign(s.f[q.target],{out:false,x:[45,41,-196],within:-1})
 const change=wallTurns(solid,8)
 const stats=[]
 function step(player=-1,touch=true){
   s.tick++
   if(touch)me.rub=s.tick
   const us=[];us[index]=q
   const before=JSON.stringify([s,q])
   change(s,us,player,stats)
   assert.equal(JSON.stringify([s,q]),before)
   return us[index]
 }
 return {s,me,o,q,step,stats}
}
test('the read window and every lock agree with the Rattle body',()=>{
 for(let i=0;i<256;i++)for(let j=0;j<256;j++)assert.equal(can_peel(i,j),Number(i>=16&&!j))
})
test('403 at 54 seconds. A fast slide into the face counts. The dash must still finish.',()=>{
 const {step,me,q}=play()
 me.step={until:54.4}
 for(let i=0;i<43;i++)assert.equal(step(),q)
 me.step=null
 const n=step()
 assert.equal(n.choice,'peel');assert.ok(n.move[0]<0&&n.move[2]<-.8)
 assert.equal(n.boost,q.boost);assert.equal(n.target,q.target)
 assert.deepEqual({...n,move:q.move,choice:null},{...q,choice:null})
 assert.ok(Math.hypot(...n.move)<=1.00000001)
 for(let k=0;k<20;k++)assert.deepEqual(step(-1,false),n)
 assert.equal(step(-1,false),q)
})
test('a shoulder skim cannot start a turn, even two short ones in a row',()=>{
 const {step,me,q}=play()
 for(let i=0;i<15;i++)assert.equal(step(),q)
 me.v[0]=-9;assert.equal(step(),q);me.v[0]=0
 for(let i=0;i<15;i++)assert.equal(step(),q)
 assert.equal(step().choice,'peel')
})
test('same legal stick for every automatic pilot. Never touch the driver.',()=>{
 for(let i=0;i<30;i++){
   const {step,q}=play(i,wall,[.45,0,0])
   for(let t=0;t<23;t++)assert.equal(step(i),q)
   for(let t=0;t<15;t++)assert.equal(step(),q)
   assert.ok(Math.abs(Math.hypot(...step().move)-.45)<1e-7)
   assert.equal(step(i),q)
 }
})
test('hold, guard, sword, hands, powers, ground, forms and a change of rival cancel the turn',()=>{
 for(const edit of [a=>a.me.hold={},a=>a.me.fist={move:'jab'},a=>a.me.act={},a=>a.me.step={},a=>a.me.guard=0,a=>a.me.heldBy=[1],
    a=>a.me.down=.2,a=>a.me.draw={},a=>a.me.swim={},a=>a.me.onFoot=true,a=>a.me.seam={},a=>a.me.upFrozen=true,a=>a.me.grip={},
    a=>a.o.out=true,a=>a.o.side=a.me.side,a=>a.o.x=[4,38.5,-185],a=>a.q.target=-1,a=>a.s.aloft={},a=>a.s.phase='break',
    a=>a.q.move=[-1,0,0],a=>a.q.move=[0,0,0],a=>a.q.move=[.99,0,0].map(()=>NaN),a=>a.q.choice='press',
    a=>a.stats[19]={form:'Car',morph:{form:'Car'}},...['stroke','pull','push','grab','throw','power','guard','act','liftout','stays'].map(k=>a=>a.q[k]=true)]){
   const a=play()
   for(let i=0;i<15;i++)a.step()
   assert.equal(a.step().choice,'peel')
   edit(a);assert.equal(a.step(),a.q,String(edit))
 }
})
test('material flags alone are empty. Back away from a blind route or a suddenly blocked corridor.',()=>{
 const w=play(2,()=>8)
 for(let t=0;t<60;t++)assert.equal(w.step(),w.q)
 let sealed=false
 const m=play(2,(...x)=>sealed?1:wall(...x))
 for(let t=0;t<15;t++)m.step()
 assert.equal(m.step().choice,'peel')
 sealed=true
 for(let t=0;t<40;t++)assert.equal(m.step(),m.q)
})
test('no contact in open space, on an old mark or with speed normal to the face',()=>{
 const a=play()
 const {me}=a;me.rub=24
 assert.equal(contact(me,[1,0,0],23,wall),0)
 assert.equal(contact(me,[1,0,0],30,wall),0)
 assert.equal(contact(me,[1,0,0],24,wall),1)
 assert.equal(contact(me,[1,0,0],24,()=>0),0)
 me.v[0]=2
 assert.equal(contact(me,[1,0,0],24,wall),0)
 assert.equal(tangent(me,a.o,[1,0,0],1,()=>1,8,80,750),null)
})
test('back out of the single empty bay in Bell Deep, stop before a new obstacle',()=>{
 let closed=false
 const bay=(x,y,z)=>Number(x>=-8||y>=40||y<32||x>=-16&&(z>=-184||z< -192)||closed&&x< -12)
 const m=play(19,bay)
 m.me.v=[0,.99,.35];m.me.x=[-9.46,38.51,-185.74]
 for(let k=0;k<15;k++)assert.equal(m.step(),m.q)
 assert.deepEqual(m.step().move,[-1,0,0])
 assert.deepEqual(m.step().move,[-1,0,0])
 closed=true
 assert.equal(m.step(),m.q)
})

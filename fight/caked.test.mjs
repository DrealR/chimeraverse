import test from 'node:test'
import assert from 'node:assert/strict'
import {makeCaked,stuck,SEATS} from './caked.mjs'
import {MOST,KINDS} from './covers.mjs'
import {SLOTS,slots} from './flesh/body.mjs'
import {BONE} from './flesh/rig.mjs'
const bones=(turn=[0,0,0,1])=>{const b=new Float32Array(slots('aster')*BONE);for(let i=0;i<b.length;i+=BONE){b[i+1]=(i/BONE)*.1;b[i+3]=1;b.set(turn,i+4)}return b}
const man=(on={},v=[0,0,0],i=0)=>({i,v,on:{glass:0,water:0,metal:0,sand:0,wood:0,...on},coat:{}})
const rig=()=>{const cubes=[],glows=[],puffs=[],sparks=[];return {cubes,glows,puffs,sparks,pen:{cube:(...a)=>cubes.push(a),glow:(...a)=>glows.push(a)},out:{puff:(...a)=>puffs.push(a),spark:(...a)=>sparks.push(a)}}}
const all=[1,2,3]
test('nothing on them, nothing drawn; a body in shards wears shards, and more of it when there is more',()=>{
  const c=makeCaked(),n=on=>{const q=rig();c.draw(q.pen,man(on),{x:[0,0,0],bones:bones(),dt:0,time:1,out:q.out});return q.cubes.length}
  assert.equal(n({}),0);const few=n({glass:MOST.glass*.3}),many=n({glass:MOST.glass});assert.ok(few>2&&many>few&&many<=SEATS.length)
  for(const k of ['sand','metal','wood'])assert.ok(n({[k]:MOST[k]})>4,k)
})
test('a piece stays where it stuck: the same place on the body in every picture, and it turns with the body',()=>{
  const at=(turn,t)=>{const c=makeCaked(),q=rig();c.draw(q.pen,man({metal:MOST.metal}),{x:[5,6,7],bones:bones(turn),dt:0,time:t,out:q.out});return q.cubes.map(v=>v.slice(0,3))}
  assert.deepEqual(at([0,0,0,1],1),at([0,0,0,1],9));assert.notDeepEqual(at([0,0,0,1],1),at([0,1,0,0],1));for(const p of at([0,0,0,1],1))assert.ok(Math.hypot(p[0]-5,p[1]-6,p[2]-7)<9)
})
test('what comes off flies off behind them, and a body that is wet drips, in the time of the fight',()=>{
  const c=makeCaked(),q=rig(),o={x:[0,0,0],bones:bones(),time:0,out:q.out};c.draw(q.pen,man({sand:140},[200,0,0]),{...o,dt:1/60});assert.equal(q.puffs.length,0);c.draw(q.pen,man({sand:90},[200,0,0]),{...o,dt:1/60});assert.ok(q.puffs.length+q.sparks.length>0);for(const p of q.puffs)assert.ok(p[1][0]<200)
  const w=rig();for(let n=0;n<60;n++)c.draw(w.pen,man({water:110},[0,0,0],1),{...o,dt:1/60,out:w.out});assert.ok(w.sparks.length>8&&w.sparks.length<90,String(w.sparks.length));const s=rig();for(let n=0;n<60;n++)c.draw(s.pen,man({water:110},[0,0,0],1),{...o,dt:0,out:s.out});assert.equal(s.sparks.length,0)
})
test('no light that beats: shards glint slowly and never above their mark, and calm holds them still',()=>{
  const c=makeCaked(),shine=(t,calm)=>{const q=rig();c.draw(q.pen,man({glass:60}),{x:[0,0,0],bones:bones(),dt:0,time:t,out:q.out,calm});return q.glows.reduce((n,g)=>n+g[4]+g[5]+g[6],0)}
  let was=shine(0),most=0;for(let t=1/60;t<4;t+=1/60){const v=shine(t);most=Math.max(most,Math.abs(v-was));was=v}assert.ok(most<1.2,String(most));assert.equal(shine(1,true),shine(2,true))
})
test('nonsense draws nothing, and a clean fight without the law is left alone',()=>{
  const c=makeCaked(),q=rig();c.draw(q.pen,{i:0,v:[0,0,0]},{x:[0,0,0],bones:bones(),dt:.1,time:0,out:q.out});c.draw(q.pen,man({glass:NaN}),{x:[0,0,0],bones:bones(),dt:.1,time:0,out:q.out});c.draw(q.pen,man({glass:60}),{x:[NaN,0,0],bones:bones(),dt:.1,time:0,out:q.out});c.draw(q.pen,man({glass:60}),{x:[0,0,0],bones:null,dt:.1,time:0,out:q.out});assert.equal(q.cubes.length+q.glows.length+q.sparks.length+q.puffs.length,0)
  for(const k of KINDS)assert.ok(MOST[k]>0)
})
test('the three moments make a little light and dust, each in its own colour, and nothing else does',()=>{
  for(const e of [{type:'covered',at:[0,0,0],to:1,kind:'glass'},{type:'covered',at:[0,0,0],to:1,kind:'sand'},{type:'shards',at:[0,0,0],to:1,k:.8},{type:'ring',at:[0,0,0],to:1,k:.5}]){const q=rig(),k=stuck(e,{out:q.out,body:()=>[1,2,3]});assert.ok(k.shake<=.2&&k.kick===0);assert.ok(q.sparks.length+q.puffs.length>4&&q.sparks.length+q.puffs.length<30)}
  const q=rig();for(const e of [{type:'hit',at:[0,0,0]},{type:'covered',at:[0,0,0],kind:'jam'},{type:'ring',at:[NaN,0,0]},{type:'ring'}])assert.equal(stuck(e,{out:q.out}),null);assert.equal(q.sparks.length,0)
})

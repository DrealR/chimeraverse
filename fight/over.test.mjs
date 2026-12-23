// Whose shoulder the lens stands behind while two lights push against each other.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeOver,losing,aside} from './over.mjs'
import {makeEye,lens,opening} from './voyage.mjs'
const me={id:0,x:[-30,80,0]},foe={id:1,x:[30,80,0]},met=(x,more={})=>({at:[x,80,0],who:[{id:0,side:0},{id:1,side:1}],over:null,...more}),dt=1/60
test('halfway nobody is losing; the nearer it comes the surer it is, on either side',()=>{
  assert.equal(losing([0,80,0],me.x,foe.x).near,0);assert.equal(losing([15,80,0],me.x,foe.x).near,.5);assert.equal(losing([15,80,0],me.x,foe.x).first,false);assert.equal(losing([-30,80,0],me.x,foe.x).near,1);assert.equal(losing([0,0,0],[0,0,0],[0,0,0]).near,0)
})
test('it stays beside two who are even, goes round to the one who is losing, and stays there until the hit is over',()=>{
  for(const way of [1,-1]){const o=makeOver();let q;for(let i=0;i<120;i++)q=o.step(dt,met(3*way),me,foe);assert.ok(q.near<1e-6);let turns=0,was=q.near,most=0
    for(let i=0;i<180;i++){q=o.step(dt,met(way*(3+i*.14)),me,foe);turns+=q.turned;most=Math.max(most,q.near-was);assert.ok(q.near>=was-1e-9);was=q.near}
    assert.equal(q.who,way>0?1:0);assert.equal(turns,way>0?1:0);assert.ok(q.near>.75,String(q.near));assert.ok(most<.03,`it jumped by ${most}`)
    for(let i=0;i<60;i++)q=o.step(dt,met(28*way,{over:{side:way>0?1:0}}),me,foe);assert.ok(q.near>.9);assert.equal(q.who,way>0?1:0)}
})
test('when the tide turns it goes back beside them before it goes to the other',()=>{
  const o=makeOver();let q;for(let i=0;i<120;i++)q=o.step(dt,met(-20),me,foe);assert.equal(q.who,0);assert.ok(q.near>.6)
  for(let i=0;i<600;i++){const was=q.near;q=o.step(dt,met(20),me,foe);if(q.turned){assert.ok(was<.05,`it left from ${was}`);break}}assert.equal(q.who,1);for(let i=0;i<120;i++)q=o.step(dt,met(20),me,foe);assert.ok(q.near>.6)
})
test('it changes shoulders only from beside the two, never from behind one of them',()=>{
  assert.equal(aside(0,me.x,foe.x),true);assert.equal(aside(Math.PI/2,me.x,foe.x),false);assert.equal(aside(-Math.PI/2,me.x,foe.x),false);assert.equal(aside(undefined,me.x,foe.x),true)
  const o=makeOver();let q;for(let i=0;i<200;i++)q=o.step(dt,met(20),me,foe,Math.PI/2);assert.equal(q.who,0);assert.equal(q.near,0);q=o.step(dt,met(20),me,foe,.1);assert.equal(q.who,1)
})
test('nobody hit, nothing to read or nonsense: it stays where it is, beside them',()=>{
  const o=makeOver();let q=o.step(dt,met(28,{over:{side:null}}),me,foe);assert.equal(q.near,0);assert.equal(q.who,0);for(const bad of [null,undefined,{},{at:[NaN,0,0]},met(9,{over:{side:7}})])q=o.step(dt,bad,me,foe);assert.equal(q.near,0);q=o.step(NaN,met(28),me,foe);assert.ok(Number.isFinite(q.near));o.drop();assert.equal(o.who,null)
})
test('the one who is losing gets big in the picture, with the light and the other still in it, and the lens never jumps',()=>{
  for(const way of [1,-1]){const o=makeOver(),eye=makeEye();let shot=null,was=null,step=0,small=0,big=0,lost=0
    for(let i=0;i<420;i++){
      const u=Math.max(0,i-120)/60,at=way*Math.min(29,u*8.5),q=o.step(dt,met(at),me,foe,shot?.yaw),[h,r]=q.who===0?[me,foe]:[foe,me];if(q.turned)eye.hold(shot)
      shot=eye.fight({x:h.x,v:[0,0,0]},{x:r.x,v:[0,0,0]},dt,{play:true,aspect:16/9,across:true,over:q.near});const l=lens(shot),up=[l.r[1]*l.f[2]-l.r[2]*l.f[1],l.r[2]*l.f[0]-l.r[0]*l.f[2],l.r[0]*l.f[1]-l.r[1]*l.f[0]]
      const see=x=>{const d=x.map((v,k)=>v-l.eye[k]),dot=(a,b)=>a.reduce((n,v,k)=>n+v*b[k],0),z=dot(d,l.f),{tx,ty}=opening(shot.wide,16/9);return {x:dot(d,l.r)/z/tx,y:dot(d,up)/z/ty,z,tall:1/z/ty}},loser=see((way>0?foe:me).x)
      if(i>100)for(const p of [me.x,foe.x,[at,80,0]]){const s=see(p);if(!(s.z>0&&Math.abs(s.x)<1&&Math.abs(s.y)<1))lost++}
      if(was&&i>60)step=Math.max(step,Math.hypot(...l.eye.map((v,k)=>v-was[k])));was=l.eye;if(i===118)small=loser.tall;big=loser.tall}
    assert.ok(big>.16&&big>(way>0?3:1.3)*small,`${way}: from ${small} to ${big} of the height`);assert.ok(step<1.6,`${way}: ${step} m in one picture`);assert.equal(lost,0,`${way}: somebody was out of the picture ${lost} times`)}
})

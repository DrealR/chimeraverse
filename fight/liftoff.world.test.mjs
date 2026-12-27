// Lift-off and landing in the real town: the same fight, the same streets. No picture is drawn. SAY=1 prints what was measured.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still,STEP} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {near} from './skyline.mjs'
import {copy,back} from './kept.mjs'
import {energyOf} from './clash.mjs'
import {LIFT,energy} from './liftoff.law.mjs'
const {hypot,max,min,abs}=Math,SAY=process.env.SAY,say=(...a)=>SAY&&console.log(...a),city=()=>near(worlds[0].key,worlds[0].seed).grid
const u=(o={})=>({...still,move:[0,0,0],jobs:{},on:[],...o}),up=u({move:[0,1,0]}),pad=(t,held)=>u({jobs:{jump:t<held,rise:t>=.18&&t<held}}),key=(t,held)=>t<held?up:u()
// Somebody with wings on the street. answers: false is the town as it was before any of this.
function stands({n=12,answers=true,charge=null}={}){
  const a=arena({seed:worlds[0].seed,minds:[false,false],whole:true,drops:true,covers:true,things:true,dives:true,seas:true,wakes:true,strong:true,city:city(),climb:{home:0,worlds,answers}}),f=a.s.f[0]
  for(let k=0;k<72;k++)a.step([u(),u()]);assert.ok(f.onFoot,'a place to stand');a.s.climb.wings[0]=true;a.s.climb.atoms[0]=n;if(charge!==null)f.charge=charge;return {a,f,y:f.x[1],heard:[]}
}
const go=(w,secs,say_,each=()=>{})=>{const n=Math.round(secs*120);for(let k=0;k<n;k++){w.a.step([say_(k/120),u()]);for(const e of w.a.s.events)if(e.by===0)w.heard.push({...e,k});each(k)}return w},of=(w,type)=>w.heard.filter(e=>e.type===type)
const holes=(a,was)=>was.reduce((n,c,i)=>n+(c>0&&!a.s.grid.cells[i]),0),same=(a,b)=>assert.equal(JSON.stringify(a),JSON.stringify(b))
test('a short tap on the run is the hop it always was, to the last bit, on a pad and on keys',()=>{
  for(const hand of [pad,key])for(const held of [.02,.09,.15]){const [p,q]=[true,false].map(answers=>{const w=stands({answers}),row=[];go(w,1.6,t=>({...hand(t,held),move:[0,hand(t,held).move[1],.9]}),k=>row.push([...w.f.x,...w.f.v]));return {row,mode:w.a.s.climb.mode[0],heard:w.heard.filter(e=>e.type==='leap').map(e=>e.k)}});same(p,q);same(p.heard,[0])}
})
test('held on firm ground the body comes back to its feet and loads, and letting go is the push, in that very step',()=>{
  for(const hand of [pad,key])for(const held of [.4,.55,.75]){const w=stands(),S=w.a.s.climb,was=w.a.s.grid.cells.slice(),had=w.f.charge;let left=null,feet=null,load=0,high=0;w.a.s.climb.atoms[0]=12
    go(w,1.8,t=>hand(t,held),k=>{load=max(load,S.load[0]);if(k/120<held){high=max(high,w.f.x[1]-w.y);if(feet===null&&k>30&&w.f.onFoot)feet=k/120}if(left===null&&S.mode[0]==='air')left=(k+1)/120-held})
    const e=of(w,'quake').find(q=>q.way==='off');say(hand===pad?'pad':'keys','held',held,'feet down at',feet?.toFixed(2),'hop',high.toFixed(1),'m, off after',(left*1000).toFixed(1),'ms at',e?.speed.toFixed(0),'m/s, load',load.toFixed(2),'blocks',e?.blocks,'holes',holes(w.a,was),'after 1.8 s',(w.f.x[1]-w.y).toFixed(0),'m')
    assert.ok(feet!==null&&feet<.46,`${feet}`);assert.ok(left<=STEP+1e-9,`${left}`);assert.ok(e,'the ground answers');assert.equal(of(w,'takeoff').length,1);assert.ok(w.f.x[1]-w.y>15)}
})
test('who holds on forever goes by themselves once the legs are full, and keeps climbing',()=>{
  const w=stands();let t0=null;go(w,2.4,t=>pad(t,9),k=>{if(t0===null&&w.a.s.climb.mode[0]==='air')t0=k/120});say('by itself after',t0?.toFixed(2),'s, after 2.4 s',(w.f.x[1]-w.y).toFixed(0),'m');assert.ok(t0<=LIFT.full+.03);const old=go(stands({answers:false}),2.4,t=>pad(t,9));say('before this:',(old.f.x[1]-old.y).toFixed(0),'m');assert.ok(w.f.x[1]-w.y>50)
})
test('nobody who is in a hurry waits: leaning, a second press, a boost, or a fight close by go as fast as they ever did',()=>{
  const lean=t=>({...pad(t,.6),move:[.8,0,0]}),twice=t=>u({jobs:{jump:t<.08||t>.3&&t<.4}}),boost=t=>u({jobs:{jump:t<.08,boost:t>.2},move:t>.2?[1,0,0]:[0,0,0]}),fight=w=>{w.a.s.climb.mood='fight';w.f.target=1;const o=w.a.s.f[1];o.x=[w.f.x[0]+9,w.f.x[1],w.f.x[2]]}
  for(const [why,hand,prep=()=>{}] of [['lean',lean],['twice',twice],['boost',boost],['fight',t=>pad(t,.6),fight]]){const at=[true,false].map(answers=>{const w=stands({answers});prep(w);let k0=null;go(w,.8,hand,k=>{if(k0===null&&w.a.s.climb.mode[0]==='air')k0=k});return k0});say(why,'in the air at step',at);assert.ok(at[0]!==null&&at[0]<=at[1],`${why} ${at}`)}
})
test('the light in the body pays for the push, to the joule: what the body goes off with, and what the ground got',()=>{
  const w=stands();go(w,.75,t=>pad(t,9));const f=w.f,had=f.charge,paid=w.a.s.total.paid;const B={...w.a.s.climb.ground};w.a.step([u(),u()]);const G=w.a.s.climb.ground,e=w.a.s.events.find(q=>q.type==='quake');assert.ok(e)
  const cost=e.paid,ground=G.crack-B.crack+G.thrown-B.thrown+G.ring-B.ring;say('paid',cost.toFixed(0),'J, the body',(cost-ground).toFixed(0),'the ground',ground.toFixed(0));assert.ok(abs(energy(f.mass,e.speed)+ground-cost)<1e-6*cost);assert.ok(abs(w.a.s.total.paid-paid-cost)<1e-6);assert.ok(f.charge<had-cost+3e5&&f.charge>=had-cost-1)
  const poor=stands({charge:0});poor.f.charge=0;go(poor,.9,t=>pad(t,.7),()=>{poor.f.charge=min(poor.f.charge,2e4)});const q=of(poor,'takeoff')[0];say('with nothing left:',of(poor,'quake')[0]?.speed?.toFixed(0),'m/s');assert.ok(q&&poor.f.charge>=0);assert.ok((of(poor,'quake')[0]?.speed??10)<14,'empty legs give a small push')
})
const falls=(w,h,v,say_=()=>u(),{fly=false,secs=2.2,side=0}={},each)=>{w.f.x=[w.f.x[0],w.y+h,w.f.x[2]];w.f.v=[side,-v,0];w.f.p=[side*w.f.mass,-v*w.f.mass,0];w.a.climb().fly(0,true);if(!fly)w.a.s.climb.mode[0]='ground',w.a.climb().state.G[0].fly=false;return go(w,secs,say_,each)}
test('coming down hard leaves a crater, by the weight and the speed, and never more than a street can lose; every joule is accounted for',()=>{
  let last=0;for(const [h,v] of [[12,0],[45,40],[40,70]]){const w=stands(),was=w.a.s.grid.cells.slice();falls(w,h,v);const e=of(w,'quake').find(q=>q.way==='down'),G=w.a.s.climb.ground;say('from',h,'m at',v,': lands at',e?.speed?.toFixed(0),'blocks',e?.blocks,'holes',holes(w.a,was),'y',(w.f.x[1]-w.y).toFixed(1))
    assert.ok(e,'an answer');if(h===12)assert.equal(e.blocks,0,'a fall like this a street takes');else{assert.ok(e.blocks>last&&e.blocks<=25,`${e.blocks}`);last=e.blocks}assert.ok(holes(w.a,was)<=25);assert.ok(abs(G.given-G.crack-G.thrown-G.ring-G.heat)<1e-6*max(1,G.given));assert.ok(G.given<=energy(w.f.mass,e.speed)*(1+1e-9))}
  const w=stands();falls(w,150,200,()=>u({move:[0,-1,0],boost:true}),{fly:true});const e=of(w,'quake').find(q=>q.way==='down');say('from the sky at',e?.speed?.toFixed(0),'blocks',e?.blocks);assert.ok(e.blocks>4&&e.blocks<=25);assert.ok(w.f.x[1]>0&&w.f.onFoot)
})
test('a soft landing is a soft landing: let down by its own wings, or with a glide at the end',()=>{
  const w=stands();falls(w,2,0,()=>u(),{fly:true});assert.ok(w.f.onFoot);assert.equal(of(w,'quake').length,0)
  const g=stands({n:1});g.a.s.climb.wings[0]=false;falls(g,60,0,t=>t>1?up:u(),{secs:9});g.a.s.climb.wings[0]=false;for(const e of of(g,'quake'))assert.equal(e.blocks,0,'it glided in')
})
test('after a hard landing the stick is alive at once: a beat, and then you walk, jump or strike, and you get out of your own crater',()=>{
  const w=stands();w.f.x=[108,w.y,26];const from=[...w.f.x];let on=null,lean=null,walks=null,out=null,low=0;falls(w,40,60,()=>u({move:lean===null?[0,0,0]:[-1,0,.2]}),{secs:3.6},k=>{if(on===null&&w.heard.some(e=>e.type==='quake'))on=k;if(on!==null)low=min(low,w.f.x[1]-w.y);if(on!==null&&lean===null&&k-on>=60)lean=k;if(lean!==null&&walks===null&&hypot(w.f.v[0],w.f.v[2])>5)walks=k;if(walks!==null&&out===null&&w.f.onFoot&&abs(w.f.x[1]-w.y)<.4&&hypot(w.f.x[0]-from[0],w.f.x[2]-from[2])>7)out=k})
  say('stands',low.toFixed(1),'m deep, walks',((walks-lean)/120).toFixed(2),'s after the stick, out of it',((out-lean)/120).toFixed(2),'s after');assert.ok(walks!==null&&(walks-lean)/120<.2);assert.ok(out!==null&&(out-lean)/120<1.4)
  const j=stands();let l=null,at=null;falls(j,40,60,()=>u({jobs:{jump:l!==null}}),{secs:2},k=>{if(l===null&&j.heard.some(e=>e.type==='quake'))l=k;if(at===null&&l!==null&&j.heard.some(e=>(e.type==='leap'||e.type==='takeoff')&&e.k>l))at=k});say('a jump',((at-l)/120).toFixed(3),'s after');assert.ok(at!==null&&at-l<=30)
})
test('the ring runs out and rocks what is light, and what it rocks comes to rest again',()=>{
  const w=stands(),S=w.a.s.climb,a=S.loose[0];a.x=[w.f.x[0]+8,w.f.x[1],w.f.x[2]];a.rest=true;a.age=9;const y=a.x[1];let high=0;falls(w,40,60,()=>u(),{secs:3.5},()=>{if(S.loose.includes(a)&&a.to<0)high=max(high,a.x[1]-y)});say('a loose light 8 m away hops',high.toFixed(2),'m');assert.ok(high>.1&&high<4);assert.equal(S.rings.length,0,'and the ring is over')
})
test('somebody thrown at the street, or knocked out in the air, marks it by the same law',()=>{
  for(const v of [30,90]){const w=stands(),was=w.a.s.grid.cells.slice();w.f.down=3;falls(w,60,v);const e=of(w,'quake').find(q=>q.way==='down');say('knocked out at',v,': lands at',e?.speed?.toFixed(0),'blocks',e?.blocks,'holes',holes(w.a,was));if(v===90){assert.ok(e&&e.blocks>1&&e.blocks<=25);assert.ok(of(w,'quake').length<=2)}assert.ok(holes(w.a,was)<=30)}
})
test('the same hands give the same world, and a moment can be put back and played again',()=>{
  const w=stands();go(w,.6,t=>pad(t,9));const was=copy([w.a]),on=()=>{const row=[];go(w,1.2,t=>pad(t+.6,.7),k=>{if(k%20===0)row.push(w.a.print())});return row},a=on();back(was);same(on(),a)
  const run=()=>{const w=stands(),out=[];go(w,1.9,t=>pad(t,.7),k=>{if(k%30===0)out.push(w.a.print())});falls(w,40,60);out.push(w.a.print());return out};same(run(),run())
})

// What a rule does to the world once it is awake. Every push, joule, plate and second is counted.
import test from 'node:test'
import assert from 'node:assert/strict'
import {dice} from './build.mjs'
import {energyOf,velocity} from './clash.mjs'
import {wear,arena} from './arena.mjs'
import {mind,draw} from './minds.mjs'
import * as A from './awaken.mjs'
import {bend,books,ledger} from './awaken.bend.mjs'
import {world} from './awaken.world.mjs'

const three=(r,k)=>[0,1,2].map(()=>(r()-.5)*2*k)
function scene(seed){ // four bodies in the open air, with loose stone and lost plates about them
  const r=dice(seed),f=[0,1,2,3].map(i=>{const p=three(r,8e4),armour=wear(),x=[0,70,0].map((v,k)=>v+(r()-.5)*36),chips=[]
    for(let n=0;n<9;n++){const c=armour.cells.findIndex((v,j)=>v>0&&j>=n*30);if(c>=0){const cell={x:c%7,z:Math.floor(c/7)%4,y:Math.floor(c/28)};if(armour.get(cell.x,cell.y,cell.z)){chips.push({x:x.map(v=>v+r()*3),v:[0,0,0],id:armour.get(cell.x,cell.y,cell.z),cell,age:0});armour.set(cell.x,cell.y,cell.z,0)}}}
    return {i,x,p,v:velocity({mass:400,p}),mass:400,side:i<2?0:1,charge:1.5e7*r()+2e6,down:0,wait:r(),guardWait:r(),act:null,armour,chips}})
  const n=30,L={n,x:new Float64Array(n*3),v:new Float64Array(n*3),id:new Uint8Array(n).fill(1),age:new Float32Array(n),mode:new Uint8Array(n),by:new Uint8Array(n).fill(255)};for(let i=0;i<n;i++)for(let k=0;k<3;k++){L.x[i*3+k]=[0,70,0][k]+(r()-.5)*40;L.v[i*3+k]=(r()-.5)*30}
  return {f,loose:L,dt:1/120,time:0}
}
const count=s=>{const b=books(s);return {push:b.push,energy:b.energy,plates:s.f.reduce((n,f)=>n+f.chips.length+f.armour.cells.reduce((m,c)=>m+(c>0),0),0)}}
const close=(a,b,by,what)=>assert.ok(Math.abs(a-b)<=by,what+': '+a+' against '+b)

test('every bend balances: nothing pushed, lit, mended or lived comes from nowhere',()=>{
  let moved=0
  for(const did of A.dids)for(let seed=0;seed<60;seed++)for(const share of [.2,1]){
    const s=scene(seed),r=dice(seed+7),was=count(s),L={ground:[0,0,0],paid:0,home:0,heat:0,ahead:[0,0,0,0]},push={by:2,to:[0,1,2][seed%3],J:three(r,6e4)}
    if(push.to===2)push.by=0
    const got=bend(s,{did,me:0,friend:1,foe:2,share},push,L),now=count(s);if(got)moved++
    for(let k=0;k<3;k++)close(now.push[k]+L.ground[k],was.push[k],1e-5,did+' push')
    close(now.energy+L.home+L.heat,was.energy,.5,did+' energy');assert.equal(now.plates,was.plates);close(L.ahead.reduce((a,b)=>a+b,0),0,1e-12,did+' seconds')
    for(const f of s.f){assert.ok(f.charge>=0&&f.charge<=4e7);assert.ok(f.p.every(Number.isFinite)&&f.x.every(Number.isFinite))}
  }
  assert.ok(moved>600,moved+'')
})
test('no share, no light or nobody there: the world stays as it was',()=>{
  for(const did of A.dids){const s=scene(3),was=JSON.stringify(s.f),L={ground:[0,0,0],paid:0,home:0,heat:0,ahead:[0,0,0,0]};assert.equal(bend(s,{did,me:0,friend:1,foe:2,share:0},{by:2,to:0,J:[1,0,0]},L),null);assert.equal(JSON.stringify(s.f),was)}
  for(const did of A.dids)for(let k=0;k<20;k++){const s=scene(k);s.f[0].charge=0;const r=bend(s,{did,me:0,friend:1,foe:2,share:1},null,{ground:[0,0,0],paid:0,home:0,heat:0,ahead:[0,0,0,0]});assert.ok(!r||r.joules<=0,did+' did work with no light to pay for it');assert.equal(s.f[0].charge,0)}
})
test('each of the fifteen does what its words say',()=>{
  const go=(did,push,share=1,set=()=>{})=>{const s=scene(9);s.f[0].charge=3e7;s.f[0].x=[0,70,0];s.f[1].x=[-8,70,0];s.f[2].x=[12,70,0];s.f[3].x=[20,70,0];for(const f of s.f){f.p=[0,0,0];f.v=[0,0,0]};set(s);const b=s.f.map(f=>({...f,p:[...f.p],x:[...f.x],chips:f.chips.length})),L={ground:[0,0,0],paid:0,home:0,heat:0,ahead:[0,0,0,0]};if(push)s.f[push.to].p=s.f[push.to].p.map((v,k)=>v+push.J[k]),s.f[push.to].v=velocity(s.f[push.to]);for(let n=0;n<(push?1:24);n++)bend(s,{did,me:0,friend:1,foe:2,share},push,L);return {s,b,L}}
  const at=(to,by,J=[-6e4,0,0])=>({to,by,J});let q
  q=go('guard',at(0,2));assert.equal(Math.round(q.s.f[0].p[0]),0);assert.equal(Math.round(q.s.f[2].p[0]),6e4)
  q=go('stand',at(1,2),.5);assert.equal(Math.round(q.s.f[1].p[0]),-3e4);assert.equal(Math.round(q.s.f[0].p[0]),-3e4)
  q=go('leave',at(0,2));assert.equal(Math.round(q.s.f[0].p[0]),0);assert.equal(Math.round(q.L.ground[0]),-6e4)
  for(const [to,by] of [[2,0],[0,2]]){q=go('spare',at(to,by),.5);assert.equal(Math.round(q.s.f[to].p[0]),-3e4)}
  q=go('strike',at(2,0,[6e4,0,0]));assert.ok(q.s.f[2].p[0]>6e4);assert.ok(q.s.f[0].p[0]<0)
  q=go('fling',at(2,0,[6e4,0,0]));assert.equal(Math.round(q.s.f[2].p[0]),0);assert.equal(Math.round(q.s.f[3].p[0]),6e4)
  q=go('beam');assert.ok(q.s.f[2].p[0]>0&&q.s.f[0].p[0]<0&&q.s.f[0].charge<3e7)
  q=go('well');assert.ok(q.s.f[2].p[0]<0&&q.s.f[0].charge<3e7)
  q=go('hurl');assert.ok([...Array(30).keys()].some(n=>q.s.loose.by[n]===0&&q.s.loose.v[n*3]>60))
  q=go('step',null,1,s=>{s.f[0].p=[4e4,0,0];s.f[0].v=velocity(s.f[0]);s.f[2].p=[0,0,4e4];s.f[2].v=velocity(s.f[2])});assert.ok(q.s.f[0].x[0]>q.b[0].x[0]&&q.s.f[2].x[2]<q.b[2].x[2]&&q.L.ahead[0]>0&&q.L.ahead[2]===-q.L.ahead[0])
  q=go('grab',null,1,s=>{s.f[2].p=[0,0,6e4];s.f[2].v=velocity(s.f[2])});assert.ok(q.s.f[0].p[2]>0&&q.s.f[2].p[2]<6e4&&q.L.home>0)
  q=go('give');assert.ok(q.s.f[1].charge>q.b[1].charge&&q.s.f[0].charge<3e7)
  q=go('mend');assert.ok(q.s.f[1].chips.length<q.b[1].chips&&q.L.heat>0)
  q=go('rise');assert.ok(q.s.f[0].p[1]>0&&q.L.ground[1]<0)
  q=go('still',null,1,s=>{s.f[2].p=[0,0,6e4];s.f[2].v=velocity(s.f[2])});assert.ok(q.s.f[2].p[2]<4e4&&q.L.home>0)
})
test('the same height for everybody: what is common bends a part, what is rare bends whole',()=>{
  assert.ok(A.laws.share(.5,13)<A.laws.share(.5,6));assert.equal(A.laws.share(1,.3),1);assert.equal(A.laws.share(0,5),0)
  for(const r of [6.5,8,11,13])assert.ok(Math.abs(A.laws.share(.6,r)*r-.6*A.PART)<1e-9)
})
test('an awake life bends a real fight, only when its moment opens, and every joule of it is in the book',()=>{
  const path=Array.from({length:200},()=>[A.whens.indexOf('friend'),A.dids.indexOf('stand'),0,0]),lives=[{name:'Me',friends:['Mei'],path},null,null]
  const f=()=>[{name:'Me',side:'A',mind:()=>({move:[0,0,0],boost:false,stroke:null,guard:true,power:null}),x:[0,70,14]},{name:'Mei',side:'A',mind:false,x:[0,70,0]},{name:'Foe',side:'B',mind:s=>s.tick===4?{move:[0,0,0],boost:false,stroke:draw('right',110),guard:false,power:null,target:1}:{move:[0,0,0],boost:false,stroke:null,guard:false,power:null},x:[22,70,0]}]
  const a=world({seed:1,fighters:f(),lives,audit:true}),b=world({seed:1,fighters:f()});assert.equal(a.awake[0].rules[0].did,'stand');assert.equal(b.awake[0].awake,false)
  let bent=0;for(let i=0;i<60;i++){a.step();b.step();bent+=a.bends.length;if(a.bends.length)for(const q of a.bends)assert.equal(q.did,'stand')}
  assert.ok(bent>0);assert.ok(Math.hypot(...a.s.f[1].p)<Math.hypot(...b.s.f[1].p));assert.ok(Math.abs(a.ledger.off)<1,a.ledger.off+'')
})
test('nobody can carry off a rule: the same body with another path gets another rule or none',()=>{
  const path=Array.from({length:200},()=>[A.whens.indexOf('friend'),A.dids.indexOf('stand'),0,0]),fighters=[{name:'Me',side:'A'},{name:'Mei',side:'A'},{name:'Foe',side:'B'}]
  assert.throws(()=>world({fighters,lives:[null,{name:'Me',friends:['Mei'],path},null]}),/somebody else/)
  assert.equal(world({fighters,lives:[{name:'Me',friends:['Mei'],path:path.map((m,i)=>[m[0],i%A.dids.length,0,0])}]}).awake[0].awake,false)
})
test('one push is one push: two rules that both want it share it, and never take more than there was',()=>{
  const s=scene(9);for(const f of s.f){f.p=[0,0,0];f.v=[0,0,0]}
  const J=[6e4,0,0],push={to:1,by:2,J},L={ground:[0,0,0],paid:0,home:0,heat:0,ahead:[0,0,0,0]};s.f[1].p=[...J];s.f[1].v=velocity(s.f[1])
  bend(s,{did:'stand',me:0,friend:1,foe:2,share:.7},push,L);bend(s,{did:'leave',me:1,friend:0,foe:2,share:.7},push,L);bend(s,{did:'guard',me:1,friend:0,foe:2,share:1},push,L)
  assert.ok(s.f[1].p[0]>=-1e-6,s.f[1].p[0]+'');close(s.f.reduce((n,f)=>n+f.p[0],0)+L.ground[0],6e4,1e-5,'push')
})

test('a moment is paid for in light, and nobody’s clock is ever stopped',()=>{
  const near=(share,charge)=>{const s=scene(9);s.f[0].x=[0,70,0];s.f[2].x=[12,70,0];s.f[0].charge=charge;s.f[2].v=[0,0,0];const L=ledger(4),r=bend(s,{did:'step',me:0,friend:1,foe:2,share},null,L);return {s,L,r}}
  const q=near(1,2e7);assert.ok(q.L.ahead[0]>0&&q.L.ahead[0]<=q.s.dt/2,q.L.ahead[0]+' of '+q.s.dt);assert.ok(2e7-q.s.f[0].charge>0);assert.ok(Math.abs(2e7-q.s.f[0].charge-q.L.home)<1e-6)
  assert.ok(near(.5,2e7).L.home<q.L.home);const broke=near(1,0);assert.equal(broke.r,null);assert.equal(broke.L.ahead[0],0)
})
test('the world mends at half the speed of hands',()=>{
  const s=scene(9);s.f[0].x=[0,70,0];s.f[1].x=[5,70,0];s.f[0].charge=4e7;let had=0;for(let i=0;i<40;i++)s.f[1].chips.push({x:[5,70,0],cell:{x:i%5,y:i>>3,z:0},id:s.f[1].chips[0]?.id??1});const n=s.f[1].chips.length,L=ledger(4)
  for(let i=0;i<120;i++)if(bend({...s,dt:1/120},{did:'mend',me:0,friend:1,foe:2,share:1,since:(i+1)/120},null,L))had++
  assert.equal(n-s.f[1].chips.length,had);assert.ok(had>=5&&had<=6,had+' in a second')
})
test('a stone the city holds jammed piles up speed it never spends. It pays for nobody',()=>{
  const pull=(v,did)=>{const s=scene(3),[me,,foe]=s.f,l=s.loose,L=ledger(4);me.p=[0,0,0];me.v=[0,0,0];foe.x=me.x.map((x,i)=>x+[30,0,0][i]);foe.p=[-4e4,0,0];foe.v=velocity(foe);l.n=v===null?0:1;l.age[0]=10;l.v.set([0,v??0,0]);l.x.set([me.x[0],me.x[1]-12,me.x[2]])
    const had=me.charge,was=count(s),got=bend(s,{did,me:0,friend:1,foe:2,share:1},null,L),now=count(s);assert.ok(got);close(now.energy+L.home+L.heat,was.energy,.5,did);return {spent:had-me.charge,foe:foe.p[0]}}
  const slow=pull(-20,'well'),jammed=pull(-1100,'well'),moved=q=>-4e4-q.foe;assert.ok(moved(slow)>500);assert.ok(jammed.spent>=slow.spent-1);assert.ok(moved(jammed)<=moved(slow)*1.01,'the same light pulled '+moved(jammed)+' with a jammed stone, '+moved(slow)+' without')
})

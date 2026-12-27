// A body that grows and shrinks, as the picture draws it: the same fight, the same skin, sixty pictures a second. No card.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still,wear,STEP} from './arena.mjs'
import {makeGrid} from './law.mjs'
import {worlds} from './voyage.mjs'
import {makePerson,follow} from './person.mjs'
import {SLOTS} from './flesh/body.mjs'
import {spin} from './pose.mjs'
import {SIZES,sizeOf} from './size.mjs'
import {scaleToByte} from './body-scale/index.mjs'
const {hypot,max,min,abs}=Math,full=wear(),near=(a,b,by,why='')=>assert.ok(abs(a-b)<=by,`${why} ${a} and ${b}`)
const town=()=>{const g=makeGrid(144,80,144,2);for(let x=0;x<144;x++)for(let z=0;z<144;z++)g.set(x,0,z,2);return g},u=(o={})=>({...still,jobs:[],on:[],...o})
function filmed(secs,say,{size=1,sizes=true,calm=false,kind='reemy',lag=.35}={}){
  const a=arena({seed:5,tempo:true,sizes,minds:[false,false],pours:true,whole:true,might:true,grabs:true,dives:true,drops:true,covers:true,force:true,seas:true,wakes:true,city:town(),climb:{home:0,worlds}}),f=a.s.f[0]
  f.x=[0,4.2,0];a.s.f[1].x=[40,4.2,0];for(let i=0;i<120;i++)a.step([u(),u()]);f.charge=4e7;a.s.climb.atoms[0]=6
  if(size!==1){for(let n=0;n<500&&(size>1?f.bulk.want<scaleToByte(size):f.bulk.want>scaleToByte(size));n++)a.step([u(size>1?{big:true}:{small:true}),u()]);for(let n=0;n<120;n++)a.step([u(),u()])}
  const who=[0,1].map(i=>makePerson(i,full,{kind:i?'aster':kind,calm})),rows=[],seen=[],view={flesh:{put:p=>seen.push(p)}};let was=[...f.x]
  for(let k=0;k<secs*60;k++){for(let n=0;n<2;n++){was=[...f.x];a.step([say(k/60),u()]);follow(who,a.s,[null,null])}
    const x=f.x.map((v,c)=>was[c]+(v-was[c])*lag),p=who[0];a.s.f.forEach((q,i)=>who[i].draw(view,q,i?q.x:x,{time:k/60,dt:1/60,foe:a.s.f[1-i],part:lag}))
    const j=n=>{const o=SLOTS[n]*8;return [...p.rig.bones.subarray(o,o+8)]}
    rows.push({x,k:p.size,law:sizeOf(f),floor:f.x[1]-SIZES.stand*sizeOf(f),on:f.onFoot,feet:['footA','footB'].map(j),ankles:['ankleA','ankleB'].map(j),head:j('head'),hand:[...p.hand],tip:[...p.tip],stands:p.walks.soles().map(s=>s.stands),kind:p.walks.soles().map(s=>s.on),steps:p.steps.splice(0),bones:Float32Array.from(p.rig.bones)})}
  return {rows,a,f,who}
}
const spot=(r,i,on)=>{const q=r.ankles[i],d=spin(q.slice(4,8),[0,-.166,on==='heel'?-.09:.27]);return [0,1,2].map(k=>r.x[k]+q[k]+d[k]*r.k)}
test('somebody who never asks for it is drawn exactly as before',()=>{
  const go=t=>u({move:[0,0,t>.5?1:0],guard:t>2.4}),a=filmed(3,go,{sizes:true}),b=filmed(3,go,{sizes:false});a.rows.forEach((r,k)=>{assert.deepEqual(r.bones,b.rows[k].bones);assert.equal(r.k,1)})
})
test('small and big, they stand with their soles on the street, and every bone is as large as they are',()=>{
  const own=filmed(1,()=>u()).rows.at(-1),sole=r=>min(...[0,1].map(i=>spot(r,i,'ball')[1])),tall=r=>r.x[1]+r.head[1]-r.floor
  for(const k of [.25,.5,2,3.5]){const {rows}=filmed(1,()=>u(),{size:k}),r=rows.at(-1);near(r.k,k,.06);near(sole(r)-r.floor,(sole(own)-own.floor)*r.k,.04*r.k,'soles');near(tall(r)/tall(own),r.k,.03*r.k,'height');near(hypot(...r.tip.map((v,n)=>v-r.hand[n])),hypot(...own.tip.map((v,n)=>v-own.hand[n]))*r.k,.03*r.k,'the blade');near(r.bones[SLOTS.head*8+3],r.k,1e-6)}
})
test('on the run a foot that stands stays where it stands, small and big',()=>{
  for(const k of [.25,3]){const {rows}=filmed(3,()=>u({move:[0,0,k<1?.35:1]}),{size:k});let most=0,n=0;for(let q=60;q<rows.length;q++){const r=rows[q],w=rows[q-1];for(const i of [0,1])if(r.stands[i]&&w.stands[i]&&r.kind[i]===w.kind[i]){const a=spot(r,i,r.kind[i]),b=spot(w,i,r.kind[i]);most=max(most,hypot(a[0]-b[0],a[2]-b[2]));n++}}
    assert.ok(n>15,`${k}: a foot stood in ${n} pictures`);assert.ok(most<.12*k,`${k}: a standing foot went ${most.toFixed(3)} m between two pictures`)}
})
test('small legs take many steps and long ones few, and each says how large it was',()=>{
  const steps=k=>{const {rows}=filmed(3,()=>u({move:[0,0,1]}),{size:k}),all=rows.slice(60).flatMap(r=>r.steps).filter(e=>e.kind==='touch'),d=rows.at(-1).x[2]-rows[60].x[2];return {n:all.length/d,all,rows}}
  const s=steps(.3),o=steps(1),b=steps(3);assert.ok(s.n>o.n*1.5&&o.n>b.n*1.1,`${s.n.toFixed(2)} ${o.n.toFixed(2)} ${b.n.toFixed(2)} steps a metre`);for(const e of b.all){near(e.size,b.rows.at(-1).law,.02);near(e.at[1],b.rows.at(-1).floor,.3)}assert.ok(o.all.every(e=>e.size===undefined))
})
test('growing and shrinking on the spot: nothing jumps, the feet keep their place, and it comes to rest',()=>{
  const {rows}=filmed(7,t=>u(t<1.1?{big:true}:t>2.4&&t<4.6?{small:true}:t>5.6&&t<5.8?{myself:true}:{}));let head=0,foot=0,low=9,high=0
  for(let q=1;q<rows.length;q++){const r=rows[q],w=rows[q-1],at=(r,b)=>b.slice(0,3).map((v,k)=>v+r.x[k]);head=max(head,hypot(...at(r,r.head).map((v,k)=>v-at(w,w.head)[k])));for(const i of [0,1])foot=max(foot,abs(at(r,r.feet[i])[1]-at(w,w.feet[i])[1]));low=min(low,r.k);high=max(high,r.k)}
  assert.ok(high>2.5&&low<.6,`${low} ${high}`);assert.ok(head<.45,`the head went ${head.toFixed(3)} m in one picture`);assert.ok(foot<.12,`a foot went ${foot.toFixed(3)} m up or down in one picture`);const z=rows.at(-1);assert.equal(z.k,1);near(z.x[1]+z.head[1]-z.floor,rows[0].x[1]+rows[0].head[1]-rows[0].floor,.12)
})
test('with less motion it does not swing: head and size go together',()=>{
  const swing=calm=>{const {rows}=filmed(2.2,t=>u(t<.8?{big:true}:{}),{calm}),own=(rows[0].x[1]+rows[0].head[1]-rows[0].floor);return max(...rows.map(r=>abs((r.x[1]+r.head[1]-r.floor)/r.k/own-1)))};const a=swing(true),b=swing(false);assert.ok(b>a*1.4&&b<.2,`soft ${b}, calm ${a}`)
})

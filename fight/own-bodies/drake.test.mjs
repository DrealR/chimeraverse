// The dragon: wings that push, a head that is first, a tail that is last, and no part that comes off.
import test from 'node:test'
import assert from 'node:assert/strict'
import {cast} from '../games/harbor/casting.mjs'
import {parts} from '../games/limbs/poses.mjs'
import {swivel} from '../games/wreck/look.mjs'
import {behind} from './behind.mjs'
import {RULES} from './first.mjs'
import {ownDrake,mind,NECK,TAIL,LEGS} from './drake.mjs'
import {bentPoint} from './plates.mjs'
import {drake} from '../games/harbor/outfit.mjs'
RULES.upto=9
const o=(await cast())['surge-drake']
function fly({way,steps=420,pull=500,act=null,blow=-1}){
  const f={i:18,x:[0,90,0],v:[0,0,60],mass:490,face:[0,0,1],down:0,act:null,heldBy:[],out:false,struck:null,target:-1},s={tick:0,time:0,f:[f],events:[],dirty:new Set},live={s,seat:-1,result:null,told:[],hands:[],stats:[],step(){const k=s.tick++;s.time+=1/120;const w=way(k),d=w.map((v,i)=>v-f.v[i]),l=Math.hypot(...d)||1,m=Math.min(l,pull/120);for(let i=0;i<3;i++)f.v[i]+=d[i]/l*m;if(k===blow){f.v=[-70,10,0];f.struck={time:s.time,way:[-1,0,0],hard:1}}f.act=act?.(k)??null;for(let i=0;i<3;i++)f.x[i]+=f.v[i]/120}}
  const g=behind(live),out=[]
  for(let k=0;k<steps;k++){g.step();if(k%2)continue;const p=g.s.f[0],e=ownDrake(p,p.x,g.s.time,{fly:true,frame:[9,10,0],o}),m=mind(p,p.x,g.s.time,{fly:true}),a=parts(o,e.frame[0]),b=parts(o,e.frame[1]),at=j=>bentPoint(e.bent,j,swivel(e.angles,a[j].map((v,n)=>(v+(b[j][n]-v)*e.frame[2]))).map(v=>v*.94)),flat=j=>swivel(e.angles,a[j].map((v,n)=>(v+(b[j][n]-v)*e.frame[2]))).map(v=>v*.94)
    out.push({tick:g.s.tick,v:[...p.v],yaw:m.yaw,head:m.yaw+m.headYaw,beat:m.beat,rate:m.rate,rise:e.x[1]-p.x[1],at:Array.from({length:34},(_,j)=>at(j)),flat:Array.from({length:34},(_,j)=>flat(j)),data:e.bent.data.slice(),pitch:m.pitch})}
  return out}
const way=k=>k<200?[0,0,60]:[60,0,0],gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),angle=(q)=>Math.atan2(q[0],q[2])
test('the head turns first, then the body, then the tail, link by link',()=>{const r=fly({way}),when=f=>r.find(q=>q.tick>150&&f(q))?.tick??1e9,h=when(q=>q.head>.35),b=when(q=>q.yaw>.35),v=when(q=>Math.atan2(q.v[0],q.v[2])>.35),tail=n=>when(q=>{const a=q.at[TAIL[n]],c=q.at[TAIL[n-1]];return Math.atan2(c[0]-a[0],c[2]-a[2])>.35});assert.ok(h<b-3,'head '+h+' body '+b);assert.ok(h<v-6,'head '+h+' speed '+v);assert.ok(tail(2)>b,'tail '+tail(2));assert.ok(tail(7)>tail(2)+4,tail(7)+' '+tail(2))})
test('no part comes off: every gap to the next one stays as wide as it is in its own pose',()=>{for(const r of [fly({way}),fly({way:k=>k%80<40?[70,20,0]:[-60,-30,40]}),fly({way:()=>[0,0,60],blow:200})])for(const q of r)for(const l of [[0,...NECK,5],[0,...TAIL],...LEGS])for(let n=1;n<l.length;n++){const w=gap(q.at[l[n]],q.at[l[n-1]]),s=gap(q.flat[l[n]],q.flat[l[n-1]]);assert.ok(w<s*1.06+.12,l[n-1]+'-'+l[n]+' '+w.toFixed(2)+' '+s.toFixed(2));assert.ok(w>s*.6,l[n-1]+'-'+l[n]+' folds '+w.toFixed(2)+' '+s.toFixed(2))}})
test('the wings go up before the push and down in it, and beat faster for it',()=>{const r=fly({way:k=>k<200?[0,0,6]:[0,0,110],steps:360}),p=q=>q.beat-Math.floor(q.beat),n=r.findIndex(q=>q.v[2]>10&&q.tick>195);assert.ok(p(r[n])>.18&&p(r[n])<.62,'at the start '+p(r[n]));const calm=r.filter(q=>q.tick>100&&q.tick<170).reduce((s,q)=>Math.max(s,q.rate),0),hard=Math.max(...r.slice(n,n+14).map(q=>q.rate));assert.ok(hard>calm*1.4,hard+' '+calm)})
test('it rises on the beat and sinks between two, softly',()=>{const r=fly({way:()=>[0,0,40]}).slice(60),y=r.map(q=>q.rise);assert.ok(Math.max(...y)>.12&&Math.min(...y)<-.12&&Math.max(...y)<.5);for(let i=1;i<y.length;i++)assert.ok(Math.abs(y[i]-y[i-1])<.09)})
test('claws reach further ahead than they ever hang by themselves',()=>{const z=q=>{const d=[Math.sin(q.yaw),0,Math.cos(q.yaw)];return q.at[16][0]*d[0]+q.at[16][2]*d[2]},act=k=>k>=220&&k<260?{kind:'grab',age:(k-220)/120,live:k>232}:null,a=fly({way:()=>[0,0,8],act}),b=fly({way:()=>[0,0,8]}),n=a.findIndex(q=>q.tick>=222);assert.ok(z(a[n])>z(b[n])+.35,'only '+(z(a[n])-z(b[n])))})
test('claws reach out before a grab',()=>{const r=fly({way:()=>[0,0,50],act:k=>k>=220&&k<260?{kind:'grab',age:(k-220)/120,live:k>232}:null}),z=q=>{const d=[Math.sin(q.yaw),0,Math.cos(q.yaw)];return q.at[16][0]*d[0]+q.at[16][2]*d[2]},before=r.find(q=>q.tick>=190),go=r.find(q=>q.tick>=220);assert.ok(z(go)>z(before)+.5,'reach '+z(before)+' '+z(go))})
test('nothing jumps and everything is a number',()=>{const r=fly({way:k=>k%90<45?[60,0,10]:[-60,20,0],steps:600});for(let i=1;i<r.length;i++){assert.ok(r[i].data.every(Number.isFinite));for(const j of [0,4,5])assert.ok(gap(r[i].at[j],r[i-1].at[j])<1.1,'part '+j+' '+gap(r[i].at[j],r[i-1].at[j]))}})
test('off means today, to the last digit',()=>{const f={i:18,x:[0,90,0],v:[10,0,30],face:[0,0,1],out:false,draw:null,seam:null},l=[],k=[];drake(l,null,f,f.x,1.3);RULES.upto=4;drake(k,null,f,f.x,1.3,o);RULES.upto=9;assert.deepEqual(l,k);assert.deepEqual(l[0].angles.length,3)})

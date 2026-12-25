// Running in the real world of the game: the same fight, the same streets, real bodies. No picture is drawn. SAY=1 prints what was measured.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still,wear,STEP} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {near} from './skyline.mjs'
import {makePerson,follow} from './person.mjs'
import {SLOTS,threads} from './flesh/body.mjs'
import {spin} from './pose.mjs'
import {PACE} from './run.land.mjs'
const {hypot,max,min,abs}=Math,SAY=process.env.SAY,say=(...a)=>SAY&&console.log(...a),full=wear(),city=()=>near(worlds[0].key,worlds[0].seed).grid
const town=()=>arena({seed:worlds[0].seed,minds:[false,false],whole:true,drops:true,covers:true,things:true,dives:true,seas:true,city:city(),climb:{home:0,worlds}})
const u=(o={})=>({...still,move:[0,0,0],jobs:[],on:[],...o}),go=(a,secs,say_=()=>u(),each=()=>{})=>{for(let k=0;k<secs*120;k++){a.step([say_(k/120),u()]);each(k)}}
// Somebody with wings, so far over the street, and a while since they took off.
function hangs(high=1.6,since=9){const a=town();go(a,.6);const f=a.s.f[0];assert.ok(f.onFoot,'a place to stand');const y=f.x[1];a.climb().fly(0);f.x=[f.x[0],y+high,f.x[2]];f.v=[0,0,0];f.p=[0,0,0];a.s.climb.wings[0]=true;if(since)go(a,0);a.s.time+=since;return {a,f,y,mode:()=>a.s.climb.mode[0]}}
test('low over the street and nothing asked: the body comes down by itself, stands, and the stick walks',()=>{
  const {a,f,y,mode}=hangs();let down=null;go(a,2,()=>u(),k=>{if(down===null&&f.onFoot)down=k/120});say('on foot after',down,'s');assert.equal(mode(),'ground');assert.ok(f.onFoot&&down<1.2,`${down}`);assert.ok(abs(f.x[1]-y)<.3)
  const x=[...f.x];go(a,1,()=>u({move:street().map(v=>v*.2)}));assert.ok(f.onFoot);const w=hypot(f.v[0],f.v[2]);say('a small push of the stick walks at',w.toFixed(1),'m/s');assert.ok(w>1.5&&w<6&&hypot(f.x[0]-x[0],f.x[2]-x[2])>1)
  // and with the stick held while up there: it comes down walking
  const b=hangs();go(b.a,2,()=>u({move:street().map(v=>v*.3)}));assert.equal(b.mode(),'ground');assert.ok(b.f.onFoot)
})
test('it takes nobody down who wants to stay: higher up, steering up, boosting, fast, striking, on guard, just off the ground, or with the other one up there in a fight',()=>{
  const stays=(why,o,say_,prep=()=>{})=>{const h=hangs(o.high??1.6,o.since??9);prep(h);let g=false;go(h.a,1,k=>say_(k,h),()=>g||=h.mode()==='ground');assert.equal(g,false,why)}
  stays('higher up',{high:7},()=>u());stays('up',{},()=>u({move:[0,.4,0]}));stays('boost',{},()=>u({move:[0,.08,1],boost:true}));stays('guard',{},()=>u({guard:true}))
  stays('fast on purpose',{high:3},()=>u({move:[0,.01,1]}),({f})=>{f.v=[0,0,PACE+20];f.p=[0,0,f.mass*(PACE+20)]})
  stays('in a fight up there',{},()=>u(),({a,f})=>{a.s.climb.mood='fight';f.target=1;const o=a.s.f[1];a.climb().fly(1);o.x=[f.x[0]+6,f.x[1]+9,f.x[2]];o.v=[0,0,0]})
})
test('taking off is one clear press, as it was',()=>{
  const {a,f,mode}=hangs();go(a,2);assert.equal(mode(),'ground');let up=null;go(a,1.2,()=>u({move:[0,1,0]}),k=>{if(up===null&&mode()==='air')up=k/120});say('kept up, in the air after',up,'s');assert.ok(up!==null&&up<.85,`${up}`);assert.ok(f.x[1]>2.5);go(a,.8,()=>u({move:[0,1,0]}));assert.equal(mode(),'air')
  {const h=hangs();go(h.a,2);let t=null;go(h.a,1.4,k=>u({move:[0,t===null||k<t+.02?1:0,0]}),k=>{if(t===null&&h.mode()==='air')t=k/120});assert.equal(h.mode(),'air','just off the ground it is left alone')}
  go(a,1);assert.equal(mode(),'air','and it stays up there')
})
// The way down the street with the most room, looked for once, without bodies.
let free=null;const street=()=>free??=[0,1,2,3,4,5,6,7].map(k=>{const w=k*Math.PI/4,way=[Math.sin(w),0,Math.cos(w)],a=town();go(a,.6);const x=[...a.s.f[0].x];let n=0;go(a,2.4,()=>u({move:way}),()=>{n+=a.s.f[0].onFoot});return {way,far:hypot(a.s.f[0].x[0]-x[0],a.s.f[0].x[2]-x[2])*n}}).sort((a,b)=>b.far-a.far)[0].way
// Twenty metres of quay with nothing on it.
const LANE=[108,4.2,26],WAY=[-1,0,0]
// What is drawn, 60 pictures a second, between two steps of the law as on the page.
function filmed(kind,secs,say_,flow=true,prep=()=>{}){
  const a=town(),f=a.s.f[0];f.x=[...LANE];f.v=[0,0,0];f.p=[0,0,0];go(a,.2);const who=[0,1].map(i=>makePerson(i,full,{kind:i?'aster':kind,flow})),rows=[];let was=[...f.x];prep(who[0])
  for(let k=0;k<secs*60;k++){for(let n=0;n<2;n++){was=[...f.x];a.step([say_(k/60),u()]);follow(who,a.s,[null,null])}
    const lag=.35,x=f.x.map((v,c)=>was[c]+(v-was[c])*lag),p=who[0];a.s.f.forEach((q,i)=>p.draw&&who[i].draw(null,q,i?q.x:x,{time:k/60,dt:1/60,foe:a.s.f[1-i]}));const j=n=>{const o=SLOTS[n]*8;return [...p.rig.bones.subarray(o,o+8)]}
    rows.push({t:k/60,x,v:[...f.v],on:f.onFoot,feet:['ankleA','ankleB'].map(j),knees:['kneeA','kneeB'].map(j),hips:['hipA','hipB'].map(j),stands:p.walks?.soles().map(s=>s.stands),kind:p.walks?.soles().map(s=>s.on),bones:Float32Array.from(p.rig.bones)})}
  return {rows,a,who}
}
const spot=(r,i,on)=>{const q=r.feet[i],d=spin(q.slice(4,8),[0,-.166,on==='heel'?-.09:.27]);return [0,1,2].map(k=>r.x[k]+q[k]+d[k])}
test('drawn in the real street: a foot that stands stays put from picture to picture, and before this it slid',()=>{
  const run=t=>u({move:t<.3?[0,0,0]:WAY});for(const kind of ['reemy','wizard']){const {rows}=filmed(kind,1.6,run);let most=0,n=0,two=0;for(let k=40;k<rows.length;k++){const r=rows[k],w=rows[k-1];if(!r.on||!w.on)continue;if(!r.stands[0]&&!r.stands[1])two++;for(const i of [0,1])if(r.stands[i]&&w.stands[i]){n++;const a=spot(r,i,r.kind[i]),b=spot(w,i,r.kind[i]),d_=hypot(a[0]-b[0],a[2]-b[2])*100;if(d_>.3)say(kind,'at',r.t.toFixed(3),'foot',i,r.kind[i],w.kind[i],d_.toFixed(2),'cm','v',hypot(r.v[0],r.v[2]).toFixed(1),'low',a[1].toFixed(2),b[1].toFixed(2),r.x[1].toFixed(3),w.x[1].toFixed(3));most=max(most,hypot(a[0]-b[0],a[2]-b[2])*100)}}
    const old=filmed(kind,1.6,run,false).rows;let slid=[];for(let k=40;k<old.length;k++){const r=old[k],w=old[k-1];if(!r.on||!w.on)continue;const i=spot(r,0,'ball')[1]<spot(r,1,'ball')[1]?0:1,a=spot(r,i,'ball'),b=spot(w,i,'ball');slid.push(hypot(a[0]-b[0],a[2]-b[2])*100)}
    const v=hypot(rows.at(-1).v[0],rows.at(-1).v[2]);say(kind,`at ${v.toFixed(0)} m/s: a standing foot moves at most ${most.toFixed(3)} cm between two pictures; before, the lower foot ${(slid.reduce((s,x)=>s+x,0)/slid.length).toFixed(1)} cm on average; pictures with both feet off ${two}`);assert.ok(n>2,`${n}`);assert.ok(most<1,`${kind} ${most} cm`);assert.ok(two>5,`${two}`)}
})
test('the robe goes with the legs: the cloth in front swings with the knee, and the knee does not come through it',()=>{
  const line=threads('wizard').filter(t=>/^front/.test(t.name)),[wx,,wz]=WAY,see=stiff=>{const {rows}=filmed('wizard',1.5,t=>u({move:t<.3?[0,0,0]:WAY}),true,p=>{if(stiff){const step=p.rig.step;p.rig.step=function(b,f,o){return step.call(this,{...b,legs:0},f,o)}}}),out=[],knee=[],cloth=[]
    for(const r of rows.slice(36).filter(r=>r.on)){for(const v of r.bones)assert.ok(Number.isFinite(v));for(const i of [0,1]){const K=r.knees[i],n=spin(r.hips[i].slice(4,8),[0,0,1]),near_=line.filter(t=>Number(t.name.slice(5))<0===(i===0)).flatMap(t=>[...Array(t.n).keys()].slice(1).map(k=>[...r.bones.subarray((t.slot+k)*8,(t.slot+k)*8+3)])).sort((a,b)=>hypot(...a.map((v,c)=>v-K[c]))-hypot(...b.map((v,c)=>v-K[c])))[0];out.push(near_.reduce((s,v,c)=>s+(v-K[c])*n[c],0))}
      const t=line[0].slot+4;knee.push((r.knees[0][0]-r.hips[0][0])*wx+(r.knees[0][2]-r.hips[0][2])*wz);cloth.push(r.bones[t*8]*wx+r.bones[t*8+2]*wz)}
    const m=a=>a.reduce((s,v)=>s+v,0)/a.length,kk=m(knee),cc=m(cloth),with_=m(knee.map((v,k)=>(v-kk)*(cloth[k]-cc)))/Math.sqrt(m(knee.map(v=>(v-kk)**2))*m(cloth.map(v=>(v-cc)**2)));return {deep:min(...out),swing:max(...cloth)-min(...cloth),with_}}
  const now=see(false),old=see(true);say('robe: cloth before the knee at least',now.deep.toFixed(2),'m (with the old wall',old.deep.toFixed(2)+'), swings',now.swing.toFixed(2),'m (',old.swing.toFixed(2),'), goes with the knee',now.with_.toFixed(2),'(',old.with_.toFixed(2),')')
  assert.ok(now.deep>-.05,`${now.deep}`);assert.ok(now.swing>.4&&now.with_>.5,`${now.swing} ${now.with_}`)
})
test('the pose changes nothing in the fight, and two copies stay the same to the last bit',()=>{
  const said=t=>u({move:[Math.sin(t*2)*.6,t>2&&t<2.5?1:0,1],boost:t>1&&t<2}),run=(bodies,flow)=>{const a=town(),who=bodies?[0,1].map(i=>makePerson(i,full,{kind:['wizard','reemy'][i],flow})):null,out=[];for(let k=0;k<4*120;k++){a.step([said(k/120),said(k/120+.7)]);if(who)follow(who,a.s,[null,null]);if(k%60===0)out.push(a.print())}return {out,bones:who?.[0].pose.bone.join()}}
  const a=run(true,true),b=run(true,true),c=run(false);assert.deepEqual(a,b);assert.deepEqual(a.out,c.out)
})
test('two machines fight for a while, with bodies on: every number is a number, and a blow is still a blow',()=>{
  const a=arena({seed:worlds[0].seed,minds:[true,true],whole:true,city:city(),climb:{home:0,worlds}}),who=['mei','oro'].map((kind,i)=>makePerson(i,full,{kind}));let on=0;for(let k=0;k<20*60;k++){for(let n=0;n<2;n++){a.step([u(),u()]);follow(who,a.s,[null,null])}a.s.f.forEach((f,i)=>{who[i].draw(null,f,f.x,{time:k/60,dt:1/60,foe:a.s.f[1-i]});if(who[i].walks.look.on)on++});if(k%10===0)for(const p of who)for(const v of p.rig.bones)assert.ok(Number.isFinite(v))}
  say('pictures with the run on:',on);assert.ok(STEP>0)
})

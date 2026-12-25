import test from 'node:test'
import assert from 'node:assert/strict'
import * as law from './struggle.law.mjs'
import {frame,fills,choose} from './frame.law.mjs'
import {makeClashLens} from './frame.page.mjs'
const DT=1/120,near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${a} is not ${b} (${e}) ${m}`)
// ---- the law alone
const run=(play,secs,{energy=t=>12e6*t,charge=3e7,lead=0,cue=()=>1}={})=>{const q=law.fresh(lead),out=[];for(let i=0;i<secs*120;i++){const t=i*DT,h=[0,1].map(id=>({id,side:id,charge,cue:cue(t),pour:false,...play(id,t,q)}));for(const e of law.struggle(q,h,energy(t),DT))out.push({t,...e});out.trail??=[];out.trail.push(q.lead)}return {q,out}}
test('holding only keeps it, for as long as both hold',()=>{const {q}=run(()=>({push:1.7}),6);near(q.lead,0,1e-9);for(const lead of [-.4,.4])near(run(()=>({push:1.7}),4,{lead}).q.lead,lead,1e-9)})
test('a press moves the place within a tenth of a second, and one on the beat moves it furthest',()=>{
  const go=cue=>run((id,t)=>({push:id===0&&t>=.8&&t<1?.75:1.7}),2,{cue:()=>cue}).out,on=go(1),off=go(0),i=Math.round(1.0*120)
  for(const r of [on,off])assert.equal(r.filter(e=>e.type==='press').length,1);const moved=r=>r.trail[i+12]-r.trail[i-2],all=r=>r.trail.at(-1)-r.trail[i-2]
  assert.ok(moved(on)>.1&&moved(on)>.9*all(on),`${moved(on)} of ${all(on)}`);assert.ok(all(off)<.55*all(on)&&all(off)>.03)
  const pour=run((id,t)=>({push:1.7,pour:id===1&&t>1}),2).q.lead;assert.ok(pour<-.1,'pouring in is a press as well: '+pour)
})
test('hammering is worth less than the rhythm',()=>{const at=hz=>{const T=1/hz;return run((id,t)=>({push:id===0&&t%T<.05?.75:1.7}),2.4,{cue:t=>1}).q.lead};assert.ok(at(1.3)>.3);assert.ok(at(8)<.95*at(1.3),`${at(8)} ${at(1.3)}`)
  const beat=1.5,cue=t=>.5+.5*Math.cos(2*Math.PI*beat*t),tap=(every,from)=>run((id,t)=>({push:id===0&&t>from-.06&&(t-from+.06)%every<.06?.75:1.7}),2.4,{cue}).q.lead;assert.ok(tap(2/beat,2/beat)>1.15*tap(2/beat,2.5/beat),'on the breath, and against it')})
test('who lets go loses it, and who goes away loses it sooner',()=>{const let_=run(id=>({push:id?.3:1.7}),2.2),t=let_.out.trail.findIndex(v=>v>=law.REACH)/120;assert.ok(t>1.5||t<0,String(t));assert.ok(let_.q.lead>.5)
  const q=law.fresh();let n=0;while(q.lead<law.REACH&&n++<999)law.struggle(q,[{id:0,side:0,push:1.7,cue:1,charge:3e7}],1e7,DT);assert.ok(n*DT<1.6,String(n*DT))})
test('three steps, each by what is in it',()=>{const {out}=run(()=>({push:1.7}),6),s=out.filter(e=>e.type==='step');assert.deepEqual(s.map(e=>e.step),[2,3]);near(s[0].t,law.FULL/3/12e6,.02);near(s[1].t,2*law.FULL/3/12e6,.02);assert.equal(law.over(run(()=>({push:1.7}),1).q,law.FULL),true)})
test('what goes off is what was in it, and a body never gets more than there is',()=>{for(const J of [1,3e5,law.FULL,2e8]){const p=law.parts(J);assert.equal(p.shock+p.light,J);assert.ok(law.bodyGets(p.shock,0,null,400)+law.bodyGets(p.shock,1,null,400)<p.shock)}
  assert.ok(law.speedOf(law.bodyGets(3e7,1,1,400),400)>70,'the one who lost flies far');assert.ok(law.speedOf(law.bodyGets(3e7,0,1,400),400)>20,'the one who won is pushed as well');assert.equal(law.bodyGets(3e7,0,null,400),law.bodyGets(3e7,1,null,400))})
// ---- the picture
const T=.6,A=16/9
test('both and the place where they meet are in the picture, closer with each step and wide for the blast',()=>{
  for(const gap of [8,30,60,140,400])for(const up of [0,.5,-.8])for(const aspect of [A,8/9,.5])for(const lead of [-.8,0,.8])for(const side of [1,-1]){
    const me=[0,80,0],foe=[gap*Math.cos(up),80+gap*Math.sin(up),0],at=me.map((v,k)=>v+(foe[k]-v)*(.5+.5*lead));let last=0
    for(const [step,blast] of [[1,false],[2,false],[3,false],[3,true]]){const q=frame({me,foe,at,size:6,step,blast,tx:T*aspect,ty:T,side});for(const [x,b] of [[me,2],[foe,2],[at,1]])assert.ok(fills(q.eye,q.yaw,q.tilt,T*aspect,T,x,b)<1,`${gap} ${up} ${aspect} ${lead} ${step} ${fills(q.eye,q.yaw,q.tilt,T*aspect,T,x,b)}`);const full=Math.max(...[[me,2],[foe,2],[at,1]].map(([x,b])=>fills(q.eye,q.yaw,q.tilt,T*aspect,T,x,b)));if(!blast)assert.ok(full>last,`${step}: fills ${full} after ${last}`);else assert.ok(full<last*.75,`${full} ${last}`);last=full}
  }
})
test('it takes a place from where all of them can be seen',()=>{const me=[0,80,0],foe=[50,80,0],at=[25,80,0],wall=(a,b)=>a[2]>8?0:1,q=choose({me,foe,at,tx:T*A,ty:T},wall,1),e=frame({me,foe,at,tx:T*A,ty:T,side:q.side,rise:q.rise});assert.ok(e.eye[2]<8&&q.sees===1)})
const film=({hand=()=>false,calm=false,end=3,secs=6}={})=>{
  const met={born:7,gone:0,fight:{step:1,part:0},it:{s:{at:[0,80,0],size:5,over:null,lean:[{id:0,side:0,on:true},{id:1,side:1,on:true}]}}},f=[0,1].map(i=>({x:[i?30:-30,80,0],seam:met,out:false})),s={f,seams:[met]},own={eye:[-38,83,2],f:[1,-.08,0].map(v=>v/Math.hypot(1,.08)),r:[0,0,1]},l=makeClashLens({calm}),out=[]
  for(let i=0;i<secs*60;i++){const t=i/60;if(t<end){met.fight.step=1+Math.min(2,Math.floor(t));met.fight.part=t%1}else{met.gone=t-end+.01;met.it.s.over={at:[0,80,0]};for(const p of f){p.seam=null;p.x[0]+=Math.sign(p.x[0])*70/60}if(met.gone>1.3)s.seams=[]}
    const q=l.hold(0,own,{s,at:i=>f[i].x,dt:1/60,hand:hand(t),tx:T*A,ty:T});out.push({t,q,k:l.of(0),x:f.map(p=>[...p.x])})}
  return {out,own}
}
test('it goes there without a jump, holds everybody, and is back behind you within .8 s after the blast is seen',()=>{
  const {out,own}=film();let was=null;for(const o of out){const e=o.q?.eye??own.eye;if(was)assert.ok(Math.hypot(...e.map((v,k)=>v-was[k]))<7,`${o.t}: a jump of ${Math.hypot(...e.map((v,k)=>v-was[k]))}`);was=e
    if(o.k===1){const yaw=Math.atan2(o.q.f[0],-o.q.f[2]),tilt=Math.asin(o.q.f[1]);for(const x of o.x)assert.ok(fills(o.q.eye,yaw,tilt,T*A,T,x,1)<1,`${o.t}: ${fills(o.q.eye,yaw,tilt,T*A,T,x,1)}`)}}
  assert.ok(out.some(o=>o.k===1&&o.t<.6));const back=out.find(o=>o.t>3&&!o.q).t;assert.ok(back<3+.75+.8,String(back))
})
test('whoever takes the camera has it, until the next one',()=>{const {out}=film({hand:t=>t>1&&t<1.1});assert.ok(out.find(o=>o.t>1&&!o.q).t<1.5);assert.ok(out.filter(o=>o.t>1.5).every(o=>!o.q))})
// ---- in the fight
let arena=null;try{({arena}=await import('../arena.mjs'))}catch(e){if(e.code!=='ERR_MODULE_NOT_FOUND')throw e} // beside the law alone there is no fight
const rest={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},beam={...rest,power:'beam'},len=a=>Math.hypot(...a)
const clash=(play,{seed=5,gap=60,y=80,charge=[4e7,4e7],minds=[false,false],more={},put,every,secs=14}={})=>{
  const a=arena({seed,minds,whole:true,pours:true,...more});a.s.f.forEach((f,i)=>{f.x=[i?gap/2:-gap/2,y,0];f.v=[0,0,0];f.p=[0,0,0];f.charge=charge[i]});if(a.s.aloft)a.s.aloft.reach=900;put?.(a);const seen=[];let open=null,end=null,after=0
  for(let i=0;i<120*secs&&after<180;i++){const q=a.s.seams.find(q=>!q.gone),t=open===null?0:a.s.time-open;a.step(i<2?[beam,beam]:q||open!==null?[0,1].map(k=>minds[k]?null:q&&a.s.f[k].seam?{...rest,...play(k,t,a,q)}:rest):[rest,rest]);if(a.s.seams.length&&open===null)open=a.s.time;for(const e of a.s.events)seen.push({t:a.s.time-(open??0),...e});every?.(a,t);if(!end)end=seen.find(e=>e.type==='clash-blast'||/^seam-(away|fade|one)$/.test(e.type));else after++}
  return {a,seen,end,got:n=>seen.filter(e=>e.type===n)}}
const fight=(name,f)=>test(name,{skip:!arena},f),hold=()=>({lean:1.7}),beatOn=(every,k)=>(i,t)=>({lean:i===k&&t>.4&&t%every<.09?.75:1.7})
fight('both hold: three steps, one great blast in the middle, both are thrown back, nobody is out',()=>{
  let near_=0;const r=clash(hold,{more:{city:'sky'},every:a=>{const q=a.look().find(q=>!q.gone);if(q)near_=Math.max(near_,Math.abs(q.fight.lead))}}),e=r.end,steps=r.got('clash-step');console.log(`# hold: steps at ${steps.map(e=>e.t.toFixed(2))}, blast at ${e.t.toFixed(2)} s with ${(e.energy/1e6).toFixed(1)} MJ`)
  assert.equal(e.type,'clash-blast');assert.equal(steps.length,2);for(const [a,b] of [[0,steps[0].t],[steps[0].t,steps[1].t],[steps[1].t,e.t]])assert.ok(b-a>.9&&b-a<2.2,`${b-a}`);assert.ok(near_<.1);near(e.energy,law.FULL,6e5);near(e.shock+e.light,e.energy,1e-3)
  assert.equal(r.got('seam-burst').length,1);const v=r.a.s.f.map(f=>f.x[0]);assert.ok(v[0]<-55&&v[1]>55,String(v));assert.ok(r.a.s.f.every(f=>!f.out))
})
fight('who presses on the beat beats who only holds, whichever side they are on',()=>{for(const k of [0,1]){const r=clash(beatOn(.8,k),{more:{city:'sky'}}),l=r.got('burn');assert.equal(r.end.type,'clash-blast');assert.equal(r.got('seam-reached').length,1);assert.equal(l.length,1);assert.equal(l[0].to,1-k);const f=r.a.s.f;assert.ok(!f[1-k].out);const far=i=>Math.abs(f[i].x[0])-30;assert.ok(far(1-k)>far(k)+15&&far(k)>3,`${far(1-k)} ${far(k)}`)}})
fight('a press is seen in the fight within a tenth of a second',()=>{const trail=[];const r=clash(beatOn(3,0),{every:(a,t)=>{const q=a.s.seams[0];if(q&&!q.gone)trail.push([t,q.it.s.at[0]])}}),p=r.got('clash-press')[0];const at=t=>trail.find(q=>q[0]>=t)?.[1];assert.ok(at(p.t+.1)-at(p.t-.02)>1.5,`${at(p.t+.1)-at(p.t-.02)} m`)})
fight('every joule is accounted for: bodies, stone and air get the blow, and nothing is left',()=>{for(const play of [hold,beatOn(.8,1)])for(const y of [80,14]){const r=clash(play,{y}),b=r.a.s.blown,e=r.end;near(b.shock,e.shock,1e-3);near(b.light,e.light,1e-3);near(b.bodies+b.stone+b.air,b.shock,1);assert.ok(b.bodies>1e5);assert.ok(b.stone>=0)}})
fight('a fight between two machines never ends in a light that goes up, and nobody is out from one clash',()=>{let blasts=0,away=0,open=0;for(let seed=1;seed<=8;seed++){const r=clash(()=>null,{seed,minds:[true,true],secs:9});open+=r.got('seam-open').length;blasts+=r.got('clash-blast').length;away+=r.got('seam-away').length;assert.ok(r.a.s.f.every(f=>!f.out||r.got('clash-blast').every(e=>r.seen.every(o=>o.type!=='win'||o.t<e.t||o.t>e.t+2))))}
  console.log(`# machines: ${open} meetings, ${blasts} blasts`);assert.equal(away,0);assert.ok(blasts>=open*.6&&blasts>2,`${blasts} of ${open}`)})
fight('a person may still lead it away, and a machine may follow',()=>{let away=0;for(let seed=1;seed<=6;seed++){const r=clash((i)=>i?null:{lean:1,tilt:[0,1,0]},{seed,minds:[false,true],secs:12});away+=r.got('seam-away').length}assert.ok(away>=1,String(away))})
fight('no step sets loose more than MOST stones, they go outward as a wave, and the same seed is the same fight',()=>{
  const go=()=>{const seen=[];let was=0,most=0,cpu=0;const c0=process.cpuUsage();const r=clash(hold,{y:12,gap:44,more:{city:'four'},every:a=>{const n=a.s.blown.loose;most=Math.max(most,n-was);if(n>was)seen.push(n-was);was=n}});cpu=process.cpuUsage(c0).user/1e3;return {r,most,seen,cpu,key:JSON.stringify([r.a.s.f.map(f=>[f.x,f.charge]),r.a.s.blown,r.a.s.loose.n])}},a=go(),b=go()
  console.log(`# ${a.r.a.s.blown.loose} stones in ${a.seen.length} steps, at most ${a.most}`);assert.equal(a.key,b.key);assert.ok(a.most<=law.MOST);assert.ok(a.r.a.s.blown.loose>100&&a.seen.length>4,`${a.r.a.s.blown.loose} in ${a.seen.length}`)})
fight('loose stones come in and go round the light',()=>{const at=[0,30,0];let best=0;clash(hold,{y:30,put:a=>{const L=a.s.loose;for(let n=0;n<40;n++){const j=L.n++*3;L.x[j]=(n%8-4)*3;L.x[j+1]=24+n%5;L.x[j+2]=14+n%4;L.v[j]=L.v[j+1]=L.v[j+2]=0;L.id[L.n-1]=1;L.home[L.n-1]=a.s.grid.at(n%8,60,n%4);L.age[L.n-1]=0;L.mode[L.n-1]=0;L.by[L.n-1]=255}},every:(a,t)=>{const q=a.look().find(q=>!q.gone);if(!q||t<2||t>4)return;const L=a.s.loose;let n=0;for(let i=0;i<L.n;i++)if(Math.hypot(L.x[i*3]-q.at[0],L.x[i*3+1]-q.at[1],L.x[i*3+2]-q.at[2])<16&&Math.hypot(L.v[i*3],L.v[i*3+2])>5)n++;best=Math.max(best,n)}});assert.ok(best>=12,String(best))})

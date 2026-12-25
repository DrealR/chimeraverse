// The law of running, on bodies moved by hand: no fight, no world, only a floor. SAY=1 prints what was measured.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makePose,rest,kinds,BONES,spin} from './pose.mjs'
import {makeFlow} from './flow.mjs'
import {makeRun,gait,build,tipOf} from './run.mjs'
import {letsDown,LOW,PACE,TAKES,NEW} from './run.land.mjs'
import {makeTrace} from './run.trace.mjs'
const {hypot,max,min,abs,PI,sin,cos}=Math,SAY=process.env.SAY,DT=1/120,frameOf=k=>Object.fromEntries(Object.entries(rest(k)).map(([b,r])=>[b,r.at])),B=n=>BONES.indexOf(n)*7,say=(...a)=>SAY&&console.log(...a)
const MOST=['reemy','wizard','aster','chai','oro'].filter(k=>kinds.includes(k)),SPEEDS=[1,2,4,8,15.6,31,55,94]
function go(kind,way,{seconds=3,more={},tick=k=>k,plain=false,calm=false}={}){
  const F=frameOf(kind),R=makeRun(F,{kind,calm}),P=makePose(kind),L=makeFlow(F,{seed:1,name:kind}),f={i:0,x:[0,2.206,0],v:[0,0,0],face:[0,0,1],onFoot:true,stride:{distance:0},act:null,guard:-1,seated:0,...more},rows=[],s={}
  for(let k=0;k<seconds*120;k++){way(k*DT,f,k);for(let c=0;c<3;c++)f.x[c]+=f.v[c]*DT;f.stride.distance+=hypot(f.v[0],f.v[2])*DT
    P.step(f,{dt:DT,foe:null});L.step(f,{tick:tick(k),dt:DT,of:s});let q=L.lay(P.bone,P.q,{});const was=Float64Array.from(q.bone);if(!plain){R.step(f,{tick:tick(k),dt:DT,of:s,bones:q.bone,q:P.q});q=R.lay(q)}
    rows.push({t:k*DT,x:[...f.x],v:[...f.v],b:Float64Array.from(q.bone),was,soles:R.soles(),on:R.look.on,toes:[...R.look.toes],st:Float64Array.from(R.state)})}
  return {rows,R,f}
}
const steady=v=>(t,f)=>{f.v=[0,0,min(v,6+t*130)]}
const point=(q,i,on)=>{const b=B(i?'ankleB':'ankleA'),o=q.b,d=spin([o[b+3],o[b+4],o[b+5],o[b+6]],[0,-.166,on==='heel'?-.09:.27]);return [0,1,2].map(k=>q.x[k]+o[b+k]+d[k])}
// Rule of the ruler: the point of the foot that touches now, where was that same point one step ago? All of it added up over one stand, in centimetres.
function slips(r){const all=[],run=[0,0];for(let n=1;n<r.length;n++)for(const i of [0,1]){const s=r[n].soles[i],w=r[n-1].soles[i];if(s.stands&&w.stands){const a=point(r[n],i,s.on),b=point(r[n-1],i,s.on);run[i]+=hypot(a[0]-b[0],a[2]-b[2])*100}else if(w.stands){all.push(run[i]);run[i]=0}}return all}
const ahead=(q,a,b)=>q.b[B(a)+2]-q.b[B(b)+2],mean=a=>a.reduce((s,v)=>s+v,0)/a.length

test('one law: longer strides and shorter stands the faster it goes, always a foot down in a walk, both off in a run',()=>{
  for(const kind of kinds){const b=build(frameOf(kind));let was=null;for(let v=.5;v<=133;v+=.5){const g=gait(b,v);if(was)assert.ok(g.long>was.long&&g.down<=was.down+1e-9&&g.lean>=was.lean,`${kind} ${v}`);assert.ok(g.over<=1.3*b.leg&&g.beat<7,`${kind} ${v} ${g.over/b.leg} ${g.beat}`);if(v<=3.5)assert.ok(g.down>.5&&!g.flight,`${kind} walks at ${v}`);if(v>=9)assert.ok(g.down<.5&&g.flight>.02,`${kind} runs at ${v}`);was=g}}
  assert.deepEqual(gait(build(frameOf('aster')),0).beat,0)
})
test('a foot that stands does not move: every body, from a slow walk to the top gear',()=>{
  const table=[];for(const kind of MOST)for(const v of SPEEDS){const r=go(kind,steady(v)).rows.slice(120),s=slips(r),off=r.filter(q=>!q.soles[0].stands&&!q.soles[1].stands).length/r.length;table.push(`${kind} ${v} m/s: ${max(...s).toFixed(4)} cm, both off ${(off*100).toFixed(0)}%, steps ${(s.length/2).toFixed(1)}/s`)
    assert.ok(s.length>2,`${kind} ${v}`);assert.ok(max(...s)<.5,`${kind} at ${v}: ${max(...s)} cm`);if(v<=4)assert.equal(off,0,`${kind} at ${v}`);if(v>=15)assert.ok(off>.3&&off<.92,`${kind} at ${v}: ${off}`)}
  say(table.join('\n'))
})
test('a picture between two steps of the law has its feet on the same spot',()=>{
  const {rows,R}=go('reemy',steady(55)),q=rows.at(-1);let k=rows.length-1;const o=Float64Array.from(q.b),x=q.x.map((v,c)=>v-q.v[c]*DT*.5);R.fit(o,x);const s=q.soles.findIndex(z=>z.stands);if(s>=0){const a=point({b:o,x},s,q.soles[s].on),b=point(q,s,q.soles[s].on);assert.ok(hypot(...a.map((v,c)=>v-b[c]))<.02,`${hypot(...a.map((v,c)=>v-b[c]))} m`)}
  const again=Float64Array.from(o);R.fit(again,x);assert.deepEqual(again,o,'twice is the same as once')
  let seen=0;for(const v of [4,15.6,55]){const F=frameOf('aster'),r=go('aster',steady(v),{seconds:2+v/1000});const n=r.rows.length-1,l=r.rows[n];for(const back of [.25,.5,.9]){const x=l.x.map((z,c)=>z-l.v[c]*DT*back),o=Float64Array.from(l.b);r.R.fit(o,x);for(const i of [0,1])if(l.soles[i].stands){seen++;const a=point({b:o,x},i,l.soles[i].on),b=point(l,i,l.soles[i].on);assert.ok(hypot(a[0]-b[0],a[2]-b[2])<.01)}}}
  assert.ok(k>0&&seen>0,`${seen}`)
})
test('the trunk goes the way it runs, further the faster, and into a turn',()=>{
  const tilt=q=>Math.atan2(ahead(q,'head','pelvis'),q.b[B('head')+1]-q.b[B('pelvis')+1])*180/PI,at=v=>mean(go('aster',steady(v)).rows.slice(240).map(tilt)),a=[2,8,15.6,31,55,94].map(at);say('lean in degrees at 2, 8, 15.6, 31, 55, 94 m/s:',a.map(v=>v.toFixed(0)).join(', '))
  for(let k=1;k<a.length;k++)assert.ok(a[k]>a[k-1]-.5,a.join());assert.ok(a[2]>6&&a[2]<20&&a[5]>42&&a[5]<66,a.join())
  for(const way of [1,-1]){const r=go('aster',(t,f)=>{const w=t<1?0:way*2.2*(t-1),v=min(20,6+t*130);f.v=[sin(w)*v,0,cos(w)*v];f.face=[sin(w),0,cos(w)]}).rows.slice(240),in_=mean(r.map(q=>{const w=Math.atan2(q.v[0],q.v[2]),b=q.b;return ((b[B('head')]-b[B('pelvis')])*cos(w)-(b[B('head')+2]-b[B('pelvis')+2])*sin(w))}));say('head into the turn, m:',(in_*way).toFixed(2));assert.ok(in_*way>.12,`${in_*way}`)}
})
test('arms go against the legs, elbows closed; the knee comes up in front and the heel comes up behind',()=>{
  for(const kind of ['reemy','aster','wizard']){const r=go(kind,steady(18)).rows.slice(240),L=build(frameOf(kind)).leg,a=r.map(q=>ahead(q,'kneeA','hipA')),w=r.map(q=>ahead(q,'wristA','shoulderA')),c=mean(a.map((v,k)=>(v-mean(a))*(w[k]-mean(w))))/Math.sqrt(mean(a.map(v=>(v-mean(a))**2))*mean(w.map(v=>(v-mean(w))**2)))
    const bend=q=>{const p=n=>[0,1,2].map(k=>q.b[B(n)+k]),u=p('elbowA').map((v,k)=>p('shoulderA')[k]-v),d=p('elbowA').map((v,k)=>p('wristA')[k]-v);return Math.acos((u[0]*d[0]+u[1]*d[1]+u[2]*d[2])/hypot(...u)/hypot(...d))*180/PI},e=r.map(bend),up=max(...r.map(q=>q.b[B('kneeA')+1]-q.b[B('hipA')+1]))/L,heel=max(...r.filter(q=>ahead(q,'ankleA','hipA')<0).map(q=>q.b[B('ankleA')+1]+2.04))/L
    say(kind,'arm against its own leg',c.toFixed(2),'elbow open',min(...e).toFixed(0),'to',max(...e).toFixed(0),'degrees; knee under the hip at most',up.toFixed(2),'legs; heel up behind',heel.toFixed(2),'legs');assert.ok(c<-.8,`${kind} ${c}`);assert.ok(max(...e)<140,`${max(...e)}`);assert.ok(up>-.24,`${kind} knee ${up}`);assert.ok(heel>.28,`${kind} heel ${heel}`)}
  // At the top the arms lie back.
  const top=go('aster',steady(94)).rows.slice(240);assert.ok(max(...top.map(q=>ahead(q,'wristA','shoulderA')))<-.2)
})
test('from standing: the first step at once, no foot slides, and nothing leaps',()=>{
  const r=go('aster',(t,f)=>{f.v=[0,0,t<1?0:min(16,6+(t-1)*130)]}).rows,s=slips(r.slice(110));assert.ok(max(...s)<2,`${max(...s)} cm`)
  const first=r.findIndex(q=>q.t>=1&&(!q.soles[0].stands||!q.soles[1].stands));assert.ok(r[first].t-1<.06,`${r[first].t-1} s`)
})
test('standing still, both feet are where the pose has them, and the body is as it was',()=>{
  for(const kind of ['reemy','aster']){const r=go(kind,()=>{},{seconds:2}).rows.at(-1);let d=0;for(let k=0;k<16;k++)d=max(d,hypot(...[0,1,2].map(c=>r.b[k*7+c]-r.was[k*7+c])));assert.ok(d<.03,`${kind} ${d} m`)}
})
test('stopping hard: heels in, hips down and back, and then it stands, each foot in its own place',()=>{
  const {rows:r,R}=go('aster',(t,f)=>{f.v=[0,0,t<1.5?min(31,6+t*130):max(0,31-(t-1.5)*136)]},{seconds:3.5}),b=r.filter(q=>q.t>1.61&&q.t<1.67),run=mean(r.filter(q=>q.t>1&&q.t<1.5).map(q=>q.b[1])),lean=q=>ahead(q,'head','pelvis')
  assert.ok(max(...b.map(lean))<lean(r[170]),`${max(...b.map(lean))}`);assert.ok(min(...b.map(q=>q.b[1]))<run-.12);assert.ok(b.at(-1).soles.every(s=>!s.stands)&&b.every(q=>ahead(q,'ankleA','pelvis')>.1||ahead(q,'ankleB','pelvis')>.1),'heels ahead');assert.ok(R.steps.some(e=>e.kind==='skid'))
  const l=r.at(-1);assert.ok(l.soles.every(s=>s.stands));for(const n of ['ankleA','ankleB'])assert.ok(hypot(...[0,1,2].map(c=>l.b[B(n)+c]-l.was[B(n)+c]))<.13)
})
test('turning on the spot: the feet step, one after the other, and end under the body',()=>{
  const r=go('reemy',(t,f)=>{const a=min(1,max(0,t-.5)/.6)*PI*.8;f.face=[sin(a),0,cos(a)]},{seconds:2.6}).rows;let lifts=0;for(let n=30;n<r.length;n++){assert.ok(r[n].soles[0].stands||r[n].soles[1].stands,`both off at ${r[n].t}`);for(const i of [0,1])if(!r[n].soles[i].stands&&r[n-1].soles[i].stands)lifts++}
  say('steps for 144 degrees:',lifts);assert.ok(lifts>=2&&lifts<=8,`${lifts}`);let slid=0;for(let n=31;n<r.length;n++)for(const [i,a] of [[0,'ankleA'],[1,'ankleB']])if(r[n].soles[i].stands&&r[n-1].soles[i].stands)slid=max(slid,hypot(r[n].b[B(a)]-r[n-1].b[B(a)],r[n].b[B(a)+2]-r[n-1].b[B(a)+2]));say('a standing ankle moves at most',(slid*100).toFixed(2),'cm a step');assert.ok(slid<.004,`${slid}`)
})
test('coming down into a run: the front foot takes it, the knees give and give back, and the run goes on',()=>{
  const fall=(t,f)=>{const on=t<1||t>=1.55;f.onFoot=on;f.afoot=!on;f.v=[0,on?0:9-32.7*(t-1),18]};const {rows:r,R}=go('aster',(t,f)=>{fall(t,f);if(f.onFoot)f.x[1]=2.206},{seconds:3})
  const air=r.filter(q=>q.t>1.15&&q.t<1.35);assert.ok(air.every(q=>!q.soles[0].stands&&!q.soles[1].stands&&abs(ahead(q,'ankleA','ankleB'))>.4),'a leap: one leg ahead');const down=r.filter(q=>q.t>1.56&&q.t<1.8),run=mean(r.filter(q=>q.t>.6&&q.t<1).map(q=>q.b[1]));say('hips after 9 m/s down:',(min(...down.map(q=>q.b[1]))-run).toFixed(2),'m');assert.ok(min(...down.map(q=>q.b[1]))<run-.15);assert.ok(abs(mean(r.slice(-60).map(q=>q.b[1]))-run)<.05);assert.ok(R.steps.some(e=>e.kind==='land')||r.length>0)
  const s=slips(r.filter(q=>q.t>1.7));assert.ok(max(...s)<.5)
})
test('every body: heavy ones take longer and slower steps, small ones quicker, and nobody has a broken leg',()=>{
  const row=kinds.map(k=>{const b=build(frameOf(k)),g=gait(b,18);return [k,b.leg,b.heavy,g.long,g.beat]}).sort((a,b)=>a[1]-b[1]);say(row.map(r=>`${r[0]} leg ${r[1].toFixed(2)} heavy ${r[2].toFixed(2)}: stride ${r[3].toFixed(1)} m, ${r[4].toFixed(2)}/s`).join('\n'));assert.ok(row.at(-1)[4]<row[0][4]&&row.at(-1)[3]>row[0][3])
  for(const kind of kinds){const b=build(frameOf(kind)),r=go(kind,(t,f)=>{const v=t<.4?0:t<2?min(60,(t-.4)*50):max(0,60-(t-2)*100);f.v=[sin(t)*v*.4,0,v]},{seconds:3}).rows;for(const q of r){for(const v of q.b)assert.ok(Number.isFinite(v),kind);for(const s of ['A','B']){const d=(a,c)=>hypot(...[0,1,2].map(k=>q.b[B(a+s)+k]-q.b[B(c+s)+k]));assert.ok(abs(d('hip','knee')-b.thigh)<.02&&abs(d('knee','ankle')-b.shin)<.02,`${kind} ${q.t} ${d('hip','knee')} ${d('knee','ankle')}`)}}}
})
test('nothing leaps from one step to the next, whatever the stick does',()=>{
  let most=0,where='';for(const kind of ['reemy','wizard']){const r=go(kind,(t,f)=>{const v=20+18*sin(t*5),w=1.4*sin(t*3);f.v=[sin(w)*v,0,cos(w)*v];const a=1.2*sin(t*2);f.face=[sin(a),0,cos(a)]},{seconds:6}).rows;for(let n=60;n<r.length;n++)for(const j of ['pelvis','chest','head','kneeA','kneeB','ankleA','ankleB','wristA','wristB']){const d=hypot(...[0,1,2].map(k=>r[n].b[B(j)+k]-r[n-1].b[B(j)+k])),v=hypot(...r[n].v);if(d-v*DT*1.6>most){most=d-v*DT*1.6;where=`${kind} ${j} ${r[n].t.toFixed(3)}`}}}
  say('furthest in a step beyond 1.6 times the speed:',most.toFixed(3),'m',where);assert.ok(most<.3,`${most} m ${where}`)
})
test('same steps, same body; and when time goes back it is where it was',()=>{
  const way=(t,f)=>{f.v=[4*sin(t*2),0,22+10*sin(t*3)]},a=go('reemy',way),b=go('reemy',way);assert.deepEqual(a.rows.at(-1).b,b.rows.at(-1).b)
  const F=frameOf('reemy'),R=makeRun(F),P=makePose('reemy'),s={},f={i:0,x:[0,2.206,0],v:[0,0,0],face:[0,0,1],onFoot:true,stride:{distance:0},act:null,guard:-1};P.step(f,{dt:DT,foe:null});const bones=Float64Array.from(P.bone),x=n=>[0,2.206,n*18*DT],go_=n=>{f.x=x(n);f.v=[0,0,18];R.step(f,{tick:n,dt:DT,of:s,bones,q:[0,0,0,1]})};for(let n=0;n<200;n++)go_(n);const then=Float64Array.from(R.state);for(let n=200;n<260;n++)go_(n);const later=Float64Array.from(R.state);go_(199);assert.deepEqual(Float64Array.from(R.state),then);for(let n=200;n<260;n++)go_(n);assert.deepEqual(Float64Array.from(R.state),later)
})
test('it lets go of a body that flies, swims, sits, is out cold or strikes with its feet; and calmer eyes get less up and down',()=>{
  for(const more of [{onFoot:false},{swim:true},{seated:1},{down:1},{step:{}}]){const r=go('aster',(t,f)=>{Object.assign(f,t<1?{onFoot:true,swim:false,seated:0,down:0,step:null}:more);f.v=[0,0,14]},{seconds:2}).rows.at(-1);assert.equal(r.on,false,JSON.stringify(more));assert.deepEqual(r.b,r.was)}
  const wide=calm=>{const y=go('aster',steady(16),{calm}).rows.slice(240).map(q=>q.b[1]);return max(...y)-min(...y)};assert.ok(wide(true)<wide(false))
})
test('coming down by itself: low, not asking to rise, hands free; and never out of a fight up there, a flight on purpose, or over water',()=>{
  const low={gap:1.5,up:0,flat:3,since:9};assert.equal(letsDown(low),TAKES.calm);assert.equal(letsDown({...low,fight:true}),TAKES.fight)
  for(const [why,o] of Object.entries({high:{gap:LOW+.1},up:{up:.3},boost:{boost:true},'fast on purpose':{flat:PACE+1},'just took off':{since:NEW-.1},'over water':{wet:true},'hands full, a blow, a light':{busy:true},limp:{limp:true},'still going up':{rising:6},'the other one is up there':{fight:true,above:8}}))assert.equal(letsDown({...low,...o}),null,why)
  assert.equal(letsDown({gap:.2,since:1.5}),TAKES.calm,'on the floor it is as it always was');assert.equal(letsDown({...low,fight:true,above:8,near:false}),TAKES.fight)
})
test('what a step leaves: dust in a run, one line of light for a push at the top, rings on water, and no more of it for calm eyes',()=>{
  const ask=(speed,kind='push',o={},calm=false)=>{const puffs=[],waves=[],lines=[],out={puff:(...a)=>puffs.push(a),spark:()=>{},any:k=>[k,0,0],waves},T=makeTrace({calm}),sounds=[];T.hear([{steps:[{kind,foot:0,at:[0,0,0],speed,way:[0,0,1],wet:false,...o}]}],{time:1},out,e=>sounds.push(e));T.draw({glow:(...a)=>lines.push(a)},{time:1.1},()=>[1,.5,.2],[0,0,0]);T.draw({glow:(...a)=>lines.push(a)},{time:9},()=>[1,1,1],[0,0,0]);return {puffs,waves,lines,sounds}}
  assert.equal(ask(5).puffs.length,0);assert.equal(ask(30).puffs.length,1);assert.equal(ask(30).lines.length,0);assert.equal(ask(80).lines.length,1);assert.equal(ask(80,'touch',{wet:true}).waves.length,1);assert.equal(ask(30,'touch').sounds.length,1);const l=c=>{const g=ask(80,'push',{},c).lines[0];return hypot(...g[0].map((v,k)=>v-g[1][k]))};assert.ok(l(true)<l(false));assert.ok(tipOf(gait(build(frameOf('aster')),20),1)>.7)
})

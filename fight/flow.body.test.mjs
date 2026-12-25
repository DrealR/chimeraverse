// The wave on real bodies in a real fight: the same steps of the law, seen by bodies with the wave and by bodies without it.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,wear,STEP} from './arena.mjs'
import {makePerson,follow} from './person.mjs'
import {SLOTS,RIG} from './flesh/body.mjs'
import {BONES,LINKS,qmul} from './pose.mjs'
const full=wear(),{hypot,abs,max,min}=Math,sub=(a,b)=>a.map((v,k)=>v-b[k]),at=(p,n)=>[...p.rig.bones.subarray(SLOTS[n]*8,SLOTS[n]*8+3)],joints=p=>p.rig.bones.slice(0,RIG*8),SAY=process.env.SAY
// Two fighters, each looked at twice: with the wave and without.
function fight(kinds,seed,seconds,each,o={}){
  const a=arena({seed,minds:[true,true],whole:true}),made=flow=>kinds.map((kind,i)=>makePerson(i,full,{kind,flow,...o})),wave=made(true),plain=made(false),live=[new Set,new Set]
  for(let t=0;t<seconds*60;t++){for(let n=0;n<2;n++){a.step();follow(wave,a.s,[null,null]);follow(plain,a.s,[null,null]);a.s.f.forEach(f=>{if(f.act?.live)live[f.i].add(a.s.tick)})}
    a.s.f.forEach((f,i)=>{for(const p of [wave[i],plain[i]])p.draw(null,f,f.x,{time:t/60,dt:1/60,foe:a.s.f[1-i]});each(f,wave[i],plain[i],t,live[i])})}
  return a
}
test('a blow that is out is drawn as it was: the hand, the blade, the chest and the head to the last bit',()=>{
  // A drawn pose is held for a few steps, so what counts is whether the blow was out on the step the pose was taken on.
  let out=0,most=0,before=0;for(const [kinds,seed] of [[['aster','oro'],3],[['reemy','chai'],5],[['mei','ra'],8]])fight(kinds,seed,40,(f,w,p,t,live)=>{
    const d=max(...['wristB','elbowB','shoulderB','chest','head','wristA'].map(n=>hypot(...sub(at(w,n),at(p,n)))),hypot(...sub(w.tip,p.tip)));if(w.clock.kind==='act'&&live.has(w.clock.shown)){out++;most=max(most,d)}else if(f.act?.live)before=max(before,d)})
  if(SAY)console.log('blows that are out, pictures',out,'furthest off',most,'in the picture just before',before.toFixed(3));assert.ok(out>150,`${out}`);assert.ok(most<1e-6,`${most} m`);assert.ok(before<.06,`${before} m`)
})
test('in the air the pose is new in every picture, and a blow keeps its beat',()=>{
  let air=0,fresh=0,held=0,acts=0;const was=[null,null];fight(['reemy','mei'],5,30,(f,w)=>{const j=joints(w).join(),kind=w.clock.kind;if(was[f.i]){if(kind==='fly'&&!f.onFoot){air++;if(j!==was[f.i])fresh++}if(kind==='act'){acts++;if(j===was[f.i])held++}}was[f.i]=j})
  if(SAY)console.log('in the air',air,'new',fresh,'blows',acts,'held',held);assert.ok(air>300&&fresh>=air*.98,`${fresh} of ${air}`);assert.ok(held>acts*.3,`${held} of ${acts}`)
})
test('in a fight, where nothing changes smoothly, the wave turns no joint by jerks: 99 of 100 pictures under four degrees, none over nine',()=>{
  const back=q=>[-q[0],-q[1],-q[2],q[3]],apart=(a,b)=>2*Math.acos(min(1,abs(a.reduce((s,v,k)=>s+v*b[k],0))))*180/Math.PI,rel=X=>BONES.map((n,b)=>LINKS[n]?qmul(back(X[BONES.indexOf(LINKS[n])]),X[b]):X[b]),was=[null,null],all=[];let far=0
  fight(['aster','chai'],12,40,(f,w,p)=>{for(const n of BONES)far=max(far,hypot(...sub(at(w,n),at(p,n))));const fly=w.clock.kind==='fly'&&!f.onFoot,P=rel(BONES.map((n,b)=>[...w.pose.bone.subarray(b*7+3,b*7+7)])),W=rel(BONES.map(n=>[...w.rig.bones.subarray(SLOTS[n]*8+4,SLOTS[n]*8+8)])),o=was[f.i];if(fly&&o?.fly)all.push(max(...W.map((q,b)=>apart(q,o.W[b])-apart(P[b],o.P[b]))));was[f.i]={fly,P,W}})
  all.sort((a,b)=>a-b);if(SAY)console.log('furthest from the plain pose',far.toFixed(2),'m; degrees in a picture: half under',all[all.length>>1].toFixed(2),'99 of 100 under',all[Math.floor(all.length*.99)].toFixed(2),'most',all.at(-1).toFixed(2));assert.ok(far<2.5,`${far}`);assert.ok(all[Math.floor(all.length*.99)]<4&&all.at(-1)<9,`${all.at(-1)}`)
})
test('hair and cloth get all the time that went by',()=>{
  const a=arena({seed:5,minds:[true,true]}),who=[0,1].map(i=>makePerson(i,full,{kind:['reemy','ra'][i]})),given=[0,0];let went=0;who.forEach((p,i)=>{const step=p.rig.step;p.rig.step=function(b,f,o){given[i]+=o.dt;return step.call(this,b,f,o)}})
  for(let t=0;t<900;t++){for(let n=0;n<2;n++){a.step();went+=STEP*a.s.pace;follow(who,a.s,[null,null])}a.s.f.forEach((f,i)=>who[i].draw(null,f,f.x,{time:t/60,dt:1/60}))}
  for(const g of given)assert.ok(abs(g-went)<=.05,`${g} of ${went}`)
})
test('the fight is the same fight, bit for bit, and gives the same bodies again',()=>{
  const go=flow=>{const a=arena({seed:31,minds:[true,true]}),who=[0,1].map(i=>makePerson(i,full,{flow}));for(let t=0;t<1500;t++){a.step();follow(who,a.s,[null,null]);a.s.f.forEach((f,i)=>who[i].draw(null,f,f.x,{time:t/120,dt:STEP}))}return {law:a.s.f.map(f=>[...f.x,...f.v,f.charge,f.down]),bones:who.map(p=>[...p.rig.bones])}}
  const a=go(true),b=go(true),c=go(false);assert.deepEqual(a.bones,b.bones);assert.deepEqual(a.law,c.law);assert.notDeepEqual(a.bones,c.bones)
})
// One body alone, moved by hand: no fight, only the wave.
function alone(kind,{v=[0,0,0],f:more={},seconds=8,settle=4,flow=true,run=true,calm=false,tick=k=>k,s:extra={}}={}){
  const a=arena({seed:3}),s=a.s,f=s.f[0],p=makePerson(0,full,{kind,flow,run,calm}),out=[];Object.assign(f,{face:[0,0,1],...more});Object.assign(s,extra)
  for(let k=0;k<(seconds+settle)*120;k++){f.v=typeof v==='function'?v(k/120-settle):[...v];s.tick=tick(k);p.follow(s,0,null,null);if(k%2)continue;p.draw(null,f,f.x,{time:k/120,dt:1/60});if(k>=settle*120)out.push({b:Float32Array.from(p.rig.bones),pose:Float64Array.from(p.pose.bone)})}
  return out
}
const path=(o,n)=>o.map(x=>[...x.b.subarray(SLOTS[n]*8,SLOTS[n]*8+3)]),wide=(o,n)=>{const p=path(o,n);let m=0;for(let k=0;k<3;k++){const x=p.map(q=>q[k]);m=max(m,max(...x)-min(...x))}return m}
test('every kind of body flows, from the chest to the feet and out to the fingers, and each in its own way',()=>{
  const seen={};for(const kind of ['aster','oro','chai','mei','ra','reemy','deji','wizard']){const o=alone(kind,{v:[0,0,45]}),z=['chest','kneeB','ankleB','toesB','wristA','tipsA','head'].map(n=>wide(o,n));seen[kind]=o;if(SAY)console.log(kind,z.map(x=>x.toFixed(2)).join(' '));assert.ok(z.every(x=>x>.01),`${kind} ${z}`);assert.ok(z[2]>z[0]*1.8&&z[2]>z[1],`${kind}: the feet go further than the chest`)}
  const k=Object.keys(seen);for(let i=0;i<k.length;i++)for(let j=0;j<i;j++){const A=path(seen[k[i]],'ankleB'),B=path(seen[k[j]],'ankleB');assert.ok(A.filter((p,n)=>hypot(...sub(p,B[n]))<.02).length<A.length*.05,k[i]+' and '+k[j])}
})
test('on a roof only breath and weight: the soles stay where they are, standing and sitting',()=>{
  for(const kind of ['chai','reemy','aster'])for(const seated of [0,1]){const w=alone(kind,{f:{onFoot:true,seated}}),p=alone(kind,{f:{onFoot:true,seated},flow:false});let d=0;w.forEach((o,i)=>{for(const n of ['ankleA','ankleB']){d=max(d,hypot(...sub(path([o],n)[0],path([seated?p[i]:w[0]],n)[0])));assert.ok(hypot(...sub(path([o],n)[0],path([p[i]],n)[0]))<.03,n)}});if(SAY)console.log(kind,seated?'sits':'stands','feet',d.toFixed(5),'head',wide(w,'head').toFixed(3),'plain',wide(p,'head').toFixed(3));assert.ok(d<1e-5,`${kind} ${seated} ${d}`);assert.ok(wide(w,'head')>.004,'it breathes')}
})
test('running and walking are left as they are',()=>{
  for(const v of [6,20]){const w=alone('reemy',{v:[0,0,v],f:{onFoot:true},run:false}),p=alone('reemy',{v:[0,0,v],f:{onFoot:true},flow:false});w.forEach((o,i)=>{for(const n of ['pelvis','hipA','kneeA','ankleA','hipB','kneeB','ankleB'])assert.ok(hypot(...sub(path([o],n)[0],path([p[i]],n)[0]))<1e-6,n)})}
})
test('for eyes that want calm it is about a third, and still never quite still',()=>{
  const own=(o,p,n)=>{const d=o.map((x,i)=>sub(path([x],n)[0],path([p[i]],n)[0]));return max(...[0,1,2].map(k=>max(...d.map(q=>q[k]))-min(...d.map(q=>q[k]))))};for(const v of [[0,0,0],[0,0,45]]){const a=alone('mei',{v}),b=alone('mei',{v,calm:true}),p=alone('mei',{v,flow:false,calm:true}),k=own(b,p,'ankleB')/own(a,p,'ankleB');assert.ok(k>.15&&k<.5,`${k}`)}
})
test('time set back: the wave is again where it was',()=>{
  const v=t=>[8*Math.sin(t),0,45+20*Math.sin(t*.7)],a=arena({seed:3}),s=a.s,f=s.f[0],p=makePerson(0,full,{kind:'ra'}),seen=[];Object.assign(f,{face:[0,0,1]});const go=k=>{f.v=v(k/120);s.tick=k;p.follow(s,0,null,null)}
  // The pose under it has springs of its own that nobody sets back, so from here on it is held, and only the wave moves.
  const add=()=>{p.draw(null,f,f.x,{dt:1/120,time:0});return ['ankleB','kneeB','wristA','chest'].map(n=>sub(at(p,n),[...p.pose.bone.subarray(SLOTS[n]*7,SLOTS[n]*7+3)]))}
  for(let k=0;k<1800;k++){if(k===400)p.pose.step=()=>p.pose.q;go(k);seen.push(add())}
  p.cut();for(let k=900;k<1000;k++){go(k);const now=add();now.forEach((x,i)=>assert.ok(hypot(...sub(x,seen[k][i]))<1e-6,`step ${k}: ${hypot(...sub(x,seen[k][i]))}`))}
})
test('between two worlds, where the sky flies along, a body streams though its own speed is nothing',()=>{
  const still=alone('chai'),up=alone('chai',{s:{aloft:{at:[0,0,0],reach:400}}}),legs=o=>{const a=path(o,'ankleA'),b=path(o,'ankleB');return max(...a.map((x,i)=>abs(x[2]-b[i][2])))};assert.ok(legs(up)<legs(still),`the legs come together: ${legs(up)} ${legs(still)}`)
})
test('in the sea the feet go further and slower',()=>{
  const dry=alone('reemy',{v:[0,0,14]}),wet=alone('reemy',{v:[0,0,14],f:{sea:{wet:1}}}),back=o=>{let n=0,way=0;const p=path(o,'ankleB').map(x=>x[1]);for(let i=1;i<p.length;i++){const d=Math.sign(p[i]-p[i-1]);if(d&&d!==way){way=d;n++}}return n};if(SAY)console.log('turns dry',back(dry),'wet',back(wet),'wide',wide(dry,'ankleB').toFixed(2),wide(wet,'ankleB').toFixed(2));assert.ok(back(wet)<back(dry));assert.ok(wide(wet,'ankleB')>wide(dry,'ankleB'))
})

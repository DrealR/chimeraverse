// How a body loads, goes and lands. No picture is drawn: the bones are measured.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeKneel} from './liftoff.pose.mjs'
import {rest,spin} from './pose.mjs'
const {hypot,abs,min}=Math,SAY=process.env.SAY,say=(...a)=>SAY&&console.log(...a),NAMES=['pelvis','chest','head','shoulderA','elbowA','wristA','shoulderB','elbowB','wristB','hipA','kneeA','ankleA','hipB','kneeB','ankleB','back'],FLOOR=-2.2
const frame=kind=>Object.fromEntries(Object.entries(rest(kind)).map(([b,r])=>[b,r.at]))
// A body that stands straight up, as the frame has it.
function stood(kind){const F=frame(kind),up={chest:'pelvis',head:'chest',shoulderA:'chest',elbowA:'shoulderA',wristA:'elbowA',shoulderB:'chest',elbowB:'shoulderB',wristB:'elbowB',hipA:'pelvis',kneeA:'hipA',ankleA:'kneeA',hipB:'pelvis',kneeB:'hipB',ankleB:'kneeB',back:'chest'},at={},b=new Float64Array(112);for(const n of NAMES){at[n]=up[n]?F[n].map((v,k)=>v+at[up[n]][k]):[...F[n]]}const lift=-2.034-at.ankleA[1];for(const n of NAMES)at[n][1]+=lift;NAMES.forEach((n,i)=>{b.set(at[n],i*7);b[i*7+6]=1});return {bone:b,hand:[0,0,0],tip:[0,0,3]}}
const world=(o={})=>{const f={i:0,x:[0,4.2,0],v:[0,0,0],onFoot:true,down:0,...o.f};return {f,s:{tick:o.tick??1,time:o.time??5,climb:{load:[o.load??0],lands:[o.lands??null],legs:[{on:!!o.load,till:o.till??-9,lasts:.9}],mode:[o.mode??'ground']}}}}
const shown=(kind,o,n=60)=>{const K=makeKneel(frame(kind),{kind,armed:[false,true]}),p=stood(kind);let out;for(let k=0;k<n;k++){const {f,s}=world({...o,tick:k+1});K.step(f,{of:s,dt:1/120,tick:k+1});out=K.lay(p,[0,0,0,1],{armed:[false,true]})}return {out,K,p,F:frame(kind),at:n=>{const i=NAMES.indexOf(n)*7;return [...out.bone.subarray(i,i+3)]}}}
const whole=(q,F)=>{for(const v of q.out.bone)assert.ok(Number.isFinite(v));for(const [c,p] of [['elbowA','shoulderA'],['wristA','elbowA'],['elbowB','shoulderB'],['wristB','elbowB'],['kneeA','hipA'],['ankleA','kneeA'],['kneeB','hipB'],['ankleB','kneeB']]){const a=q.at(c),b=q.at(p),l=hypot(...a.map((v,k)=>v-b[k]));assert.ok(abs(l-hypot(...F[c]))<.02,`${c} ${l}`)}for(let i=0;i<16;i++)assert.ok(abs(hypot(...q.out.bone.subarray(i*7+3,i*7+7))-1)<1e-6)}
test('nothing asked, nothing changed: the very same pose comes back',()=>{const q=shown('reemy',{});assert.equal(q.out,q.p)})
for(const kind of ['reemy','wizard'])test(kind+': the longer the legs load, the lower the body, and both feet stay on the floor',()=>{
  let last=9;for(const load of [.3,.5,.75,1]){const q=shown(kind,{load});whole(q,q.F);const h=q.at('pelvis')[1];assert.ok(h<last,`${load} ${h}`);last=h;for(const n of ['ankleA','ankleB']){const a=q.at(n)[1];assert.ok(a>FLOOR+.1&&a<FLOOR+.5,`${n} ${a}`)}}
  const q=shown(kind,{load:1}),p=stood(kind);say(kind,'loaded: hips down',(p.bone[1]-q.at('pelvis')[1]).toFixed(2),'head',q.at('head')[1].toFixed(2),'hands behind',q.at('wristA')[2].toFixed(2));assert.ok(p.bone[1]-q.at('pelvis')[1]>.28);assert.ok(q.at('wristA')[2]<-.1,'the arms are drawn back');assert.ok(q.at('kneeA')[2]>.1&&q.at('kneeB')[2]>.1,'knees bend forward')
})
for(const kind of ['reemy','wizard'])test(kind+': a hard landing is one knee and one hand on the ground, and then you stand up',()=>{
  const q=shown(kind,{lands:{at:4.85,k:.9,x:[0,2,0]}});whole(q,q.F);const K=q.at('kneeA'),H=q.at('wristA'),A=q.at('ankleB'),other=q.at('kneeB');say(kind,'knee',K.map(v=>v.toFixed(2)).join(),'hand',H.map(v=>v.toFixed(2)).join(),'front foot',A.map(v=>v.toFixed(2)).join(),'front knee',other.map(v=>v.toFixed(2)).join(),'head',q.at('head').map(v=>v.toFixed(2)).join())
  assert.ok(K[1]<FLOOR+.3&&K[1]>FLOOR,'the knee is down');assert.ok(H[1]<FLOOR+.45&&H[1]>FLOOR+.05,`the hand is down ${H[1]}`);assert.ok(other[1]>FLOOR+.6,'the other knee is up');assert.ok(A[1]<FLOOR+.3)
  const late=shown(kind,{lands:{at:3.9,k:.9,x:[0,2,0]}});assert.equal(late.out,late.p,'a second later nothing is left of it')
  const runs=shown(kind,{lands:{at:4.85,k:.9,x:[0,2,0]},f:{v:[12,0,0]}});assert.equal(runs.out,runs.p,'whoever runs is not on their knee')
  const soft=shown(kind,{lands:{at:4.9,k:.3,x:[0,2,0]}});assert.equal(soft.out,soft.p,'a soft landing is no show')
})
test('the push: the whole body is one line, and it is over soon',()=>{const q=shown('reemy',{mode:'air',till:5.85,f:{onFoot:false,v:[0,80,0]}});whole(q,q.F);const a=q.at('hipA'),b=q.at('ankleA');assert.ok(a[1]-b[1]>1.15,`${a[1]-b[1]}`);const late=shown('reemy',{mode:'air',till:5.2,f:{onFoot:false,v:[0,60,0]}});assert.equal(late.out,late.p)})
test('nonsense in, a whole body out',()=>{for(const o of [{load:NaN},{load:9},{lands:{at:NaN,k:NaN}},{f:{v:null}},{till:Infinity,mode:'air'}]){const q=shown('reemy',o);for(const v of q.out.bone)assert.ok(Number.isFinite(v),JSON.stringify(o))}})
test('the push out of a low start: legs that are long, wherever the hips were',()=>{for(const low of [-.9,-.4,0,.4]){const K=makeKneel(frame('reemy'),{armed:[false,true]}),p=stood('reemy');for(let i=0;i<16;i++)p.bone[i*7+1]+=low;let out;for(let k=0;k<30;k++){const {f,s}=world({mode:'air',till:5.85,f:{onFoot:false,v:[0,80,0]},tick:k+1});K.step(f,{of:s,dt:1/120,tick:k+1});out=K.lay(p)}const y=n=>out.bone[NAMES.indexOf(n)*7+1];for(const c of 'AB')assert.ok(y('hip'+c)-y('ankle'+c)>1.15,`${low} ${c} ${y('hip'+c)-y('ankle'+c)}`)}})

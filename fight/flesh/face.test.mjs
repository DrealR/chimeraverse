import test from 'node:test'
import assert from 'node:assert/strict'
import {UNITS,FEEL,feel,push,makeFace,JAW} from './face.mjs'
import {grow,MATS} from './body.mjs'
import {joints,marks,anatomy} from './sculpt.mjs'
import {body} from './fixture.mjs'
const KINDS=['aster','oro'],DT=1/60,ID=[0,0,0,1]
const skin=kind=>{const b=grow(kind,1),J=joints(kind).head,out=[],seen=new Set();for(const p of b.parts.filter(p=>p.name==='head'))for(let i=p.from;i<p.from+p.count;i++){const v=b.index[i];if(seen.has(v))continue;seen.add(v);out.push([0,1,2].map(k=>b.pos[v*4+k]/8192-J[k]))}return out}
const act={kind:'strike',shape:'down',tip:120,left:1,age:.1,ready:.17,live:false,until:0}
const lived={rest:body(),focus:body({guard:.2}),effort:body({act}),strike:body({act:{...act,live:true}}),pain:body({down:.8}),tired:body({charge:4e5})}

test('each thing a fighter does has its own feeling',()=>{for(const [name,f] of Object.entries(lived))assert.equal(feel(f).name,name)})

test('every feeling can be told from every other by the skin alone',()=>{
  for(const kind of KINDS){const pts=skin(kind),names=Object.keys(lived),at=Object.fromEntries(names.map(n=>[n,pts.map(p=>push(kind,p,FEEL[n]))]))
    for(let i=0;i<names.length;i++)for(let j=0;j<i;j++){const a=at[names[i]],b=at[names[j]];let most=0;a.forEach((p,k)=>{most=Math.max(most,Math.hypot(p[0]-b[k][0],p[1]-b[k][1],p[2]-b[k][2]))});assert.ok(most>.006,`${kind} ${names[i]} and ${names[j]} differ by ${(most*1000).toFixed(1)} mm`)}}
})

test('a face moves only where a face is: the neck, the ears and the back of the head stay',()=>{
  for(const kind of KINDS)for(const p of skin(kind)){if(p[1]>-.13&&p[2]>-.06)continue;const d=push(kind,p,FEEL.pain);assert.ok(Math.hypot(...d.map((v,k)=>v-p[k]))<.0015,`${kind} ${p.map(v=>v.toFixed(2))}`)}
})

test('no feeling tears the skin: neighbours stay neighbours',()=>{
  for(const kind of KINDS)for(const [name,w] of Object.entries(FEEL)){const K=marks(kind);let worst=0;for(let x=.004;x<.14;x+=.012)for(let y=.10;y<.34;y+=.012){const p=[x,y,.18*K.scale[2]],q=[x+.002,y,.18*K.scale[2]],a=push(kind,p,w),b=push(kind,q,w);worst=Math.max(worst,Math.abs(Math.hypot(...a.map((v,k)=>v-b[k]))/.002-1))}assert.ok(worst<.75,`${kind} ${name} ${worst.toFixed(2)}`)}
})

test('effort opens the jaw, pain shuts the eyes, focus narrows them',()=>{
  const open=f=>{const F=makeFace('aster',3);for(let k=0;k<60;k++)F.step(f,{dt:DT,time:k*DT,head:ID,at:f.x});return F}
  assert.ok(open(lived.strike).units[UNITS.indexOf(26)]>.5);assert.ok(open(lived.rest).units[UNITS.indexOf(26)]<.1);assert.ok(JAW>.1&&JAW<.6)
  assert.ok(open(lived.pain).lids[0]>.75);assert.ok(open(lived.focus).lids[0]>open(lived.rest).lids[0]+.08)
})

test('both eyes look at the one they fight, as far as an eye can turn and no further',()=>{
  for(const kind of KINDS){const F=makeFace(kind,1),f=body({x:[0,70,0]}),look=foe=>{for(let k=0;k<120;k++)F.step(f,{dt:DT,time:4+k*DT,foe:{x:foe,v:[0,0,0]},head:ID,at:f.x});return F.eyes},K=marks(kind),J=joints(kind).head
    for(const foe of [[.8,70.9,4.6],[-1.5,71.2,5],[0,70,30]]){const [a,b]=look(foe);for(const [q,s] of [[a,-1],[b,1]]){const e=[s*K.eye[0]+J[0],J[1]+K.eye[1]+70,J[2]+K.eye[2]],to=foe.map((v,k)=>v-e[k]),l=Math.hypot(...to),z=[2*(q[0]*q[2]+q[3]*q[1]),2*(q[1]*q[2]-q[3]*q[0]),1-2*(q[0]**2+q[1]**2)];if(foe===undefined)continue
      const up=foe[1]+.0,dot=(z[0]*to[0]+z[1]*to[1]+z[2]*to[2])/l;assert.ok(dot>Math.cos(4*Math.PI/180),`${kind} ${foe} ${Math.acos(dot)*180/Math.PI} ${up}`)}}
    for(const [q] of [look([9,70,-3]),look([0,99,1])]){const z=1-2*(q[0]**2+q[1]**2);assert.ok(z>Math.cos(37*Math.PI/180)&&z<Math.cos(15*Math.PI/180),`${z}`)}}
})

test('a blink shuts, opens again, and falls on the same tick on every machine',()=>{
  const run=dt=>{const F=makeFace('oro',5),f=lived.rest,shut=[];let was=0;for(let k=0;k*dt<30;k++){F.step(f,{dt,time:k*dt,head:ID,at:f.x});if(F.lids[0]>.9&&was<=.9)shut.push(k*dt);was=F.lids[0]}return shut}
  const a=run(1/60),b=run(1/60),c=run(1/120);assert.deepEqual(a,b);assert.ok(a.length>=4&&a.length<=14,`${a.length} blinks in 30 s`);assert.equal(c.length,a.length);a.forEach((t,k)=>assert.ok(Math.abs(t-c[k])<.035))
})

test('a face takes nothing from the fight and is never broken by bad numbers',()=>{
  const f=body({act}),say=()=>JSON.stringify(f,(k,v)=>ArrayBuffer.isView(v)?[...v]:v),was=say(),F=makeFace('aster',1);for(let k=0;k<20;k++)F.step(f,{dt:DT,time:k*DT,head:ID,at:f.x});assert.equal(say(),was)
  for(const bad of [NaN,Infinity,-Infinity,'x',null,undefined]){F.step({...f,charge:bad,down:bad,guard:bad},{dt:bad,time:bad,foe:{x:[bad,0,0]},head:[bad,0,0,1],at:[bad,0,0]});assert.ok([...F.units,...F.lids,...F.eyes[0],...F.eyes[1]].every(Number.isFinite),String(bad))}
})

test('a beard hangs from the jaw: a shout moves it whole, and it lies over the chest and not in it',()=>{
  const b=grow('oro',0),J=joints('oro').head,W=FEEL.strike,flesh=anatomy('oro'),lip=marks('oro').scale[1]*.045,seen=new Set(),pts=[];for(const p of b.parts.filter(p=>p.name==='hair'))for(let i=p.from;i<p.from+p.count;i++){const v=b.index[i];if(seen.has(v)||b.tag[v*4]!==MATS.indexOf('brow'))continue;seen.add(v);const q=[0,1,2].map(k=>b.pos[v*4+k]/8192-J[k]);if(q[1]<lip&&q[2]>.08)pts.push(q)}
  assert.ok(pts.length>1000,`${pts.length}`);let sunk=0,least=9,most=0;for(const q of pts){const m=push('oro',q,W,true),fall=q[1]-m[1];if(q[1]<-.03&&Math.abs(q[0])<.06){least=Math.min(least,fall);most=Math.max(most,fall)}if(q[1]<-.07&&flesh(m[0]+J[0],m[1]+J[1],m[2]+J[2])<.002)sunk++}
  assert.ok(least>.02&&most<least*2.2,`falls between ${(least*1e3).toFixed(0)} and ${(most*1e3).toFixed(0)} mm`);assert.ok(sunk<pts.length*.01,`${sunk} of ${pts.length} hairs sink into the chest`)
})

test('the lips are parted by a real slit on every body near enough to read, so an open mouth is dark inside and not a stretched skin',()=>{
  for(const kind of ['aster','oro'])for(const level of [0,1]){const b=grow(kind,level),H=joints(kind).head,K=marks(kind).scale,P=v=>[0,1,2].map(k=>b.pos[v*4+k]/8192-H[k])
    for(const u of [-.034,-.017,.001,.017,.034]){const x=u*K[0],y=.067*K[1];let first=-9;for(const part of b.parts.filter(p=>p.name==='head'))for(let k=part.from;k<part.from+part.count;k+=3){const [p,q,r]=[0,1,2].map(o=>P(b.index[k+o])),D=(q[1]-r[1])*(p[0]-r[0])+(r[0]-q[0])*(p[1]-r[1]);if(!D)continue
        const s=((q[1]-r[1])*(x-r[0])+(r[0]-q[0])*(y-r[1]))/D,t=((r[1]-p[1])*(x-r[0])+(p[0]-r[0])*(y-r[1]))/D;if(s<0||t<0||s+t>1)continue;first=Math.max(first,s*p[2]+t*q[2]+(1-s-t)*r[2])}
      assert.ok(first<.15*K[2],`${kind} ${level} ${u}: skin across the mouth at ${(first/K[2]).toFixed(3)}`)}}
})

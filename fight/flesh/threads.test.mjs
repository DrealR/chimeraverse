import test from 'node:test'
import assert from 'node:assert/strict'
import {makeThreads,inside} from './threads.mjs'
import {threads,slots,SLOTS} from './body.mjs'
import {makePose,spin} from '../pose.mjs'
import {arena} from '../arena.mjs'
import {body} from './fixture.mjs'
const KINDS=['aster','oro'],DT=1/60
const start=(kind,o={},seed=1)=>{const pose=makePose(kind),T=makeThreads(kind,seed),f=body(o);const go=(n,dt=DT)=>{for(let k=0;k<n;k++){for(let j=0;j<3;j++)f.x[j]+=f.v[j]*dt;pose.step(f,{dt});T.step(pose.bone,f,{dt})}};return {pose,T,f,go}}
const end=(T,t)=>[...T.at.subarray((t.slot-SLOTS.threads+t.n-1)*3,(t.slot-SLOTS.threads+t.n)*3)],root=(T,t)=>[...T.at.subarray((t.slot-SLOTS.threads)*3,(t.slot-SLOTS.threads+1)*3)]

test('hair and cloth hang down when nothing moves, and lie still',()=>{
  for(const kind of KINDS){const {T,go}=start(kind);go(240);const a=T.at.slice();go(30);for(const t of threads(kind)){const d=root(T,t)[1]-end(T,t)[1];assert.ok(d>.55*t.seg*(t.n-1),`${kind} ${t.name} hangs ${d.toFixed(2)} of ${(t.seg*(t.n-1)).toFixed(2)}`)}let most=0;T.at.forEach((v,k)=>{most=Math.max(most,Math.abs(v-a[k]))});assert.ok(most<.09,`${kind} moves ${most.toFixed(3)} m in half a second at rest`)}
})

test('hair is late: when the body leaves, the ends stay behind, then catch up',()=>{
  for(const kind of KINDS){const {T,f,go}=start(kind);go(200);const t=threads(kind).find(t=>t.hair),was=end(T,t)[0]-root(T,t)[0];f.v=[60,0,0];go(3);const late=end(T,t)[0]-root(T,t)[0];assert.ok(late<was-.15,`${kind} ${was.toFixed(2)} -> ${late.toFixed(2)}`)
    f.v=[0,0,0];go(6);const over=end(T,t)[0]-root(T,t)[0];assert.ok(over>late+.2,`${kind}: the ends swing on after the body stops (${over.toFixed(2)})`)}
})

test('no thread stretches and every root stays on the bone that holds it, through a whole fight',()=>{
  const a=arena({seed:9,minds:[true,true]}),P=KINDS.map(k=>makePose(k)),T=KINDS.map(k=>makeThreads(k));let deep=0
  for(let k=0;k<2400;k++){a.step();if(k%2)continue;a.s.f.forEach((f,i)=>{const dt=a.s.pace/60;P[i].step(f,{dt,foe:a.s.f[1-i]});T[i].step(P[i].bone,f,{dt});assert.ok(T[i].at.every(Number.isFinite))
    if(k%20)return;for(const t of threads(KINDS[i]))for(let n=1;n<t.n;n++){const s=(t.slot-SLOTS.threads+n)*3,l=Math.hypot(T[i].at[s]-T[i].at[s-3],T[i].at[s+1]-T[i].at[s-2],T[i].at[s+2]-T[i].at[s-1]);assert.ok(Math.abs(l/t.seg-1)<.01,`${t.name} ${l/t.seg}`);deep=Math.max(deep,inside(KINDS[i],P[i].bone,[T[i].at[s],T[i].at[s+1],T[i].at[s+2]]))}})}
  assert.ok(deep<.06,`${deep.toFixed(3)} m inside the body at worst`)
})

test('a fighter appears with hair already lying still, not flung out of the shoulders',()=>{
  for(const kind of KINDS){const {T,go}=start(kind);go(1);const a=T.at.slice();let most=0,who='';for(let k=0;k<60;k++){go(1);for(const t of threads(kind))for(let n=1;n<t.n;n++){const s=(t.slot-SLOTS.threads+n)*3,d=Math.hypot(T.at[s]-a[s],T.at[s+1]-a[s+1],T.at[s+2]-a[s+2]);if(d>most){most=d;who=t.name}}}assert.ok(most<.09,`${kind} ${who} moves ${most.toFixed(2)} m in the first second`)}
})

test('the bones that threads give are whole turns, and bad numbers never reach them',()=>{
  for(const kind of KINDS){const {T,pose,f,go}=start(kind);go(20);const out=new Float32Array(slots(kind)*8);for(const v of [[NaN,0,0],[1200,0,0],[Infinity,0,0]]){T.step(pose.bone,{...f,v},{dt:DT});T.step(pose.bone,f,{dt:NaN});T.write(out);for(let s=SLOTS.threads;s<slots(kind);s++){const q=[...out.subarray(s*8+4,s*8+8)];assert.ok(Math.abs(Math.hypot(...q)-1)<1e-4);assert.ok([...out.subarray(s*8,s*8+4)].every(Number.isFinite))}}}
  assert.equal(typeof spin,'function')
})

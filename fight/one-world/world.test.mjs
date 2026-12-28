// The copy, with the real law. It runs where the game is: lay the block first, then   node fight/one-world/world.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {real,W} from './world.rig.mjs'
import {copy,back} from '../kept.mjs'
import {hands} from '../past.rig.mjs'
const two=v=>v.toFixed(1)
test('two windows begin the same, and a newcomer in the middle of a fight has the same world at once and half a minute later',()=>{
  const x=real(),y=real();assert.equal(x.sum(),y.sum(),'a world begins the same way everywhere');console.log('names of the beginning:',x.B.by.size,'taken in',two(x.took),two(y.took),'ms, and every mind of the rival made in',two(x.minds),'ms');let k=0
  for(const [seconds,solo] of [[5,false],[8,true],[12,false],[9,true]]){
    for(let i=0;i<seconds*120;i++)x.play(k,{solo});let waited=0,p,f;do{f=performance.now();p=W.pack(x.roots,x.B);if(!p){x.play(k,{solo});waited++}}while(!p&&waited<1200);assert.ok(p,'never calm')
    const packed=performance.now()-f;f=performance.now();const q=structuredClone(p),sent=performance.now()-f;for(let i=0;i<seconds*50;i++)y.play(5+k);f=performance.now();const c=W.check(q,y.roots,y.B),looked=performance.now()-f;f=performance.now();W.put(c);const put=performance.now()-f;f=performance.now();const n=y.sum(),counted=performance.now()-f;f=performance.now();y.sum(k);const glance=performance.now()-f
    console.log(`${seconds} s ${solo?'against the mind':'two hands'}: waited ${waited} steps, ${p.rows.length} things, ${(p.rows.reduce((n,q)=>n+(q.a?.byteLength??0),0)/1e6).toFixed(1)} MB in long lists; ms: pack ${two(packed)} send ${two(sent)} look ${two(looked)} put ${two(put)} sum ${two(counted)}, by turns ${two(glance)}`)
    assert.equal(n,x.sum(),'at once');for(let i=0;i<120*30;i++){x.play(k,{solo});y.play(k,{solo})}assert.equal(y.sum(),x.sum(),'half a minute later');k+=13
  }
})
test('whatever a rule keeps a hold of has a name: a table from the top of a file belongs into tables.mjs',()=>{
  const x=real(),y=real(),odd=new Set;let poured=0
  // twelve seconds of a fight, then hands that gather light and pour it: whoever poured keeps a hold of the kind of beam it was
  const pour=(w,k)=>{const t=w.s.tick,at=(t+k)%240,u=hands(t+k,2)[0];w.live([at<200?{...u,act:null,gather:at<60,pouring:at>20&&at<120}:u,hands(t+k+777,2)[0]])}
  for(let i=0;i<120*70;i++){if(i<120*12){x.play(0);y.play(4321)}else{pour(x,0);pour(y,120)}const beam=x.s.beams.some(b=>b.how&&!b.done);poured+=beam;if(i%80&&!(beam&&i%8===0))continue;const p=W.births(x.roots).names,q=W.births(y.roots).names;for(const [v,w] of p)if(typeof v!=='function'&&q.has(v)&&!x.B.names.has(v))odd.add(w)}
  assert.ok(poured>10,'a beam was seen as well');assert.deepEqual([...odd],[]) // the very same thing in two worlds, and no name for it: a copy would bring a look-alike
})
test('a hostile copy never gets in, and our own world is as it was',()=>{
  const x=real({towns:1}),y=real({towns:1});for(let i=0;i<900;i++){x.play(0);y.play(9)}let p;while(!(p=W.pack(x.roots,x.B)))x.play(0);const was=y.sum()
  for(const f of [p=>{p.rows.length=5},p=>{p.rows[3].w='#9'},p=>{p.rows.find(q=>q.a).a=new Uint8Array(1)},p=>{const q=p.rows.find(q=>q.k?.includes('charge'));q.v[q.k.indexOf('charge')]='much'},p=>{const q=p.rows.find(q=>q.k?.includes('charge'));q.k[0]='__proto__'}]){const q=structuredClone(p);f(q);assert.throws(()=>W.check(q,y.roots,y.B));assert.equal(y.sum(),was)}
})
test('and if something goes wrong while it is written, our own world can be put back',()=>{const x=real({towns:1}),y=real({towns:1});for(let i=0;i<700;i++){x.play(0);y.play(9)}let p;while(!(p=W.pack(x.roots,x.B)))x.play(0);const was=y.sum(),own=copy(y.roots);W.put(W.check(structuredClone(p),y.roots,y.B));assert.notEqual(y.sum(),was);back(own);assert.equal(y.sum(),was)})

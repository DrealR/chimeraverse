import test from 'node:test'
import assert from 'node:assert/strict'
import {AGAIN,ROOM,company,lookRound} from './look-round.mjs'
const f=(i,z,more={})=>({i,side:i,x:[0,0,z],out:false,down:0,within:-1,gather:false,...more}),fill=()=>({gather:true,move:[0,0,1]})
test('a foe at the shoulder ends it, whoever that foe is after',()=>{
 const s={f:[f(0,0,{target:1}),f(1,300),f(2,12)]},u=[fill(),{gather:false},{gather:false}];lookRound(s,u)
 assert.equal(u[0].gather,false);assert.deepEqual(u[0].move,[0,0,1],'it keeps going where it was going')
})
test('friends, the fallen and riders inside a machine are no company',()=>{
 for(const o of [f(1,5,{side:0}),f(1,5,{out:true}),f(1,5,{down:.4}),f(1,5,{within:0})])assert.equal(company({f:[f(0,0),o]},f(0,0),ROOM),false)
})
test('it does not flicker at the edge',()=>{
 const at=z=>{const s={f:[f(0,0),f(1,z)]};return on=>{s.f[0].gather=on;const u=[fill(),{}];lookRound(s,u);return u[0].gather}}
 const edge=at((ROOM+AGAIN)/2);assert.equal(edge(true),true);assert.equal(edge(false),false);assert.equal(at(ROOM-1)(true),false);assert.equal(at(AGAIN+1)(false),true)
})
test('a person decides for themselves, and so does a scene',()=>{
 const s={f:[f(0,0),f(1,5),f(2,5,{scene:{}})]},u=[fill(),fill(),fill()];lookRound(s,u,i=>i===0)
 assert.equal(u[0].gather,true);assert.equal(u[1].gather,false);assert.equal(u[2].gather,true)
})
test('in a real round nobody fills beside a foe, and without the rule the round is the old one',async()=>{
 const {games}=await import('./games.mjs'),o={seed:7,many:30,show:true,own:{name:'A'},mediumRevision:1,contest:2,routing:1,walls:2,powers:2}
 const beside=wary=>{const g=games({...o,wary});let n=0,all=0;for(let k=0;k<120*7;k++){const was=g.s.f.map(q=>company(g.s,q,ROOM-3));g.step();for(const q of g.s.f)if(q.gather&&!q.scene){all++;if(was[q.i])n++}}return {n,all,wary:g.wary}}
 const old=beside(0),now=beside(1);assert.ok(old.n>60,`the old round never does it: ${old.n}`);assert.equal(now.n,0);assert.ok(now.all>old.all*.5,'they hardly fill at all any more');assert.equal(now.wary,1)
})

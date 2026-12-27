// Whoever is struck is in a fight, by whatever it was: what counts is the plates it breaks, never the name of the blow.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,still} from './arena.mjs'
import {body,velocity} from './clash.mjs'
import {sores,TABLE} from './climb.mjs'
import {worlds} from './voyage.mjs'
import {near} from './skyline.mjs'
const at=(s,i,x)=>{const f=s.f[i];f.x=[...x];f.p=body({mass:f.mass,v:[0,0,0]}).p;f.v=velocity(f);f.trail=[];f.jumped=s.tick}
// The real town with you in it and somebody who only lives there. what(n,s): what your hands do in step n.
function town({seed=worlds[0].seed,mine=true}={}){
  const a=arena({seed,minds:mine?[false,true]:[true,true],whole:true,might:true,grabs:true,drops:true,covers:true,things:true,dives:true,force:true,tempo:true,sizes:true,pours:true,wakes:true,city:near(worlds[0].key,worlds[0].seed).grid,climb:{home:0,worlds}}),s=a.s,seen=[]
  const go=(n,what=()=>({}))=>{for(let k=0;k<n;k++){const u=what(k,s);a.step([mine?{...still,move:[0,0,0],...u}:null,null]);for(const e of s.events)seen.push({...e,n:s.tick,mood:s.climb.mood})}}
  go(30);return {a,s,S:s.climb,go,seen}
}
const lost=(seen,from=0)=>seen.filter(e=>e.by===0&&e.to===1&&e.chips>0&&e.n>=from).reduce((n,e)=>n+e.chips,0)
test('a gravity well that throws the street at them is a fight',()=>{
  const {a,s,S,go,seen}=town();go(1,()=>({full:true}));at(s,0,[0,64,-20]);at(s,1,[12,34,14]);s.f[0].charge=4e7;a.climb().fly(0);a.climb().fly(1)
  go(900,k=>({move:[0,.2,0],gaze:[.3,-.75,.6],placing:k<200,...(k===0?{power:'well'}:null)}))
  const struck=lost(seen),bout=seen.find(e=>e.type==='bout'),out=seen.find(e=>e.type==='knockout'&&e.to===1),before=lost(seen.filter(e=>!bout||e.n<=bout.n))
  console.log('plates',struck,'before the fight',before,'bout',bout?.n,bout?.why,'out',out?.n,seen.filter(e=>e.to===1&&e.by===0).slice(0,9).map(e=>e.n+e.type+(e.chips??'')).join(' '))
  assert.ok(struck>=TABLE.sore,`${struck} plates`);assert.ok(bout,'they took all that and nobody was fighting');assert.equal(bout.by,0);assert.equal(bout.why,'blow');assert.ok(before<40,`${before} plates were gone by then`)
})
test('whoever only flies around, slow and fast, stays in peace',()=>{
  const {a,s,S,go,seen}=town();go(1,()=>({full:true}));at(s,0,[0,64,-60]);a.climb().fly(0);s.f[0].charge=4e7
  go(700,k=>({move:[Math.cos(k/90),0,Math.sin(k/90)],boost:k%240<120}))
  const struck=lost(seen);console.log('plates',struck,'mood',S.mood);assert.equal(S.mood,'calm');assert.ok(!seen.some(e=>e.type==='bout'));assert.ok(struck<TABLE.sore)
})
test('one thing that flew by accident is no fight and is forgotten, two at once are not',()=>{
  let q={n:0,at:-9};for(let t=0;t<60;t+=TABLE.forgets+.1){q=sores(q,t,13);assert.ok(q.n<TABLE.sore)}
  q=sores(q,60,8);q=sores(q,60.3,11);assert.ok(q.n>=TABLE.sore)
})

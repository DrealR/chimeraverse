// Everybody has a gift: Oro's and Aster's, by the law alone.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena} from './arena.mjs'
import {OWNS,READY,SHOWING,DOING} from './own.mjs'
import {EVERY} from './folk.mjs'
import {BESIDE} from './more.mjs'
import {copy,back} from './kept.mjs'
const still={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},press={...still,own:true},hit={...still,stroke:[[0,0,0],[1,-.2,.11]]}
const open=(owns,o={})=>{const a=arena({seed:7,whole:true,pours:true,might:true,minds:owns.map(()=>false),owns,...o});a.s.f.forEach((f,i)=>{f.x=[i*30,90,0];f.v=[0,0,0];f.p=[0,0,0];f.charge=2e7});return a}
const run=(a,n,u)=>{const E=[];for(let i=0;i<n;i++){a.step(typeof u==='function'?u(i):u);E.push(...a.s.events)}return E},said=(E,i)=>E.filter(e=>e.type==='own'&&e.by===i).map(e=>e.part)
test('nobody who can be picked is without one, and each row says everything a page shows',()=>{for(const k of EVERY){const o=OWNS[k];assert.ok(o,k);for(const w of ['name','tells','beat'])assert.ok(o[w].length>3,k+' '+w);for(const w of ['cost','shows','does','rest','reach'])assert.ok(o[w]>0,k+' '+w)}})
for(const [k,name] of [['oro','Take mine'],['aster','First light']])test(`${k}: the press begins it, it is paid for once, it ends, and it can be done again`,()=>{
  const a=open(['reemy',k]);run(a,3,[still,still]);assert.equal(a.own(1).name,name);const had=a.s.f[1].charge,E=run(a,1,[still,press]);assert.deepEqual(said(E,1),['shows']);assert.ok(Math.abs(had-a.s.f[1].charge-OWNS[k].cost)<5);assert.ok(!E.some(e=>e.type==='more'),'no word about sleeping')
  const F=run(a,60,[still,still]);assert.deepEqual(said(F,1).filter(w=>w!=='caught'),['does']);const G=run(a,120*7,[still,still]);assert.ok(said(G,1).includes('over'));assert.equal(a.own(1).stage,READY);assert.deepEqual(said(run(a,1,[still,press]),1),['shows'])
})
test('both at the same moment: the twins step out, and the other one’s gift begins',()=>{
  for(const k of ['oro','aster']){const a=open(['reemy',k]);run(a,3,[still,still]);const E=run(a,1,[press,press]);assert.ok(E.some(e=>e.type==='more'&&e.part==='split'&&e.by===0));assert.deepEqual(said(E,1),['shows']);run(a,70,[still,still]);assert.ok(a.s.twins[0].two.every(t=>t.stage===BESIDE));assert.equal(a.s.own[1].stage,DOING)}
  const a=open(['reemy','oro','aster'],{fighters:['reemy','oro','aster'].map((n,i)=>({name:n,side:n,note:110+i*30,mind:false}))});run(a,3,[still,still,still]);const E=run(a,1,[press,press,press]);assert.ok(E.some(e=>e.part==='split'&&e.by===0));assert.deepEqual([said(E,1),said(E,2)],[['shows'],['shows']],'three people, three gifts');assert.equal(a.s.own[2].stage,SHOWING)
})
test('Oro alone: the next blow is stronger, once',()=>{
  const a=open(['reemy','oro']);run(a,3,[still,still]);run(a,1,[still,press]);run(a,40,[still,still]);assert.ok(a.s.own[1].gift>1);run(a,1,[still,hit]);run(a,120,[still,still]);assert.equal(a.s.own[1].gift,1)
})
test('Oro with a friend: the light goes over to them, and not a joule more than it cost',()=>{
  const a=open(['reemy','oro','aster'],{fighters:[['reemy','One'],['oro','Two'],['aster','Two']].map(([n,side],i)=>({name:n,side,note:110+i*30,mind:false}))});a.s.f[2].charge=1e6;run(a,3,[still,still,still]);const had=a.s.f[1].charge+a.s.f[2].charge;run(a,1,[still,press,still]);run(a,30,[still,still,still]);assert.ok(a.s.f[2].charge>7e6);assert.ok(a.s.f[1].charge+a.s.f[2].charge<=had)
})
test('Aster: whoever looks cannot guard, whoever looks away can',()=>{
  for(const looks of [true,false]){const a=open(['reemy','aster']);const face=()=>{a.s.f[0].face=[looks?1:-1,0,0];a.s.f[1].face=[-1,0,0]};run(a,3,()=>{face();return [still,still]});run(a,1,()=>{face();return [still,press]});run(a,60,()=>{face();return [still,still]});assert.equal(a.s.own[0].seen>a.s.time,looks);assert.equal(a.s.f[0].guardWait>.2,looks)}
})
test('the same seed is the same fight, with machines who use theirs',()=>{
  const go=()=>{const a=open(['oro','aster'],{seed:21,minds:[true,true]}),used=new Set();for(let i=0;i<120*20;i++){a.step([null,null]);for(const e of a.s.events)if(e.type==='own'&&e.part==='does')used.add(e.kind)}return [a.s.f.map(f=>[f.x,f.charge]),[...used].sort()]},x=go();assert.deepEqual(x,go());assert.deepEqual(x[1],['oro','ra'])
})
test('going back brings the choices of the machines back too, whoever they are',()=>{
  let used=0;for(const k of EVERY)for(const seed of [8,9]){const a=open(['oro',k],{seed,minds:[false,true],turns:false,pours:false}),u=i=>[i%50===10?hit:{...still,move:[.4,0,.3]},null];run(a,120,[still,null]);const at=copy([a]),E=run(a,300,u),one=a.print();used+=E.some(e=>e.type==='own'&&e.by===1&&e.part==='shows');back(at);run(a,300,u);assert.equal(a.print(),one,k+' '+seed)}
  assert.ok(used>3,'and some of them did use it: '+used)
})

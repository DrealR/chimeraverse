// What you throw grows with you: as wide as your arm, and every joule does the same at every size.
import test from 'node:test'
import assert from 'node:assert/strict'
import {arena,wear} from './arena.mjs'
import {worlds} from './voyage.mjs'
import {putSize} from './size.mjs'
import {TAP,LOAD,PRICE} from './pour.law.mjs'
import {grown,thick} from './grown.mjs'
const still={move:[0,0,0],jobs:[],on:[],stroke:null,power:null},plates=o=>o.armour.cells.reduce((n,c)=>n+(c>0),0),len=v=>Math.hypot(...v)
const make=()=>{const A=arena({seed:worlds[0].seed,climb:{home:0,worlds},sizes:true,minds:[false,false],pours:true,whole:true,might:true,force:true});let n=0;while(A.s.phase!=='fight'&&n++<900)A.step([still,still]);A.s.climb.atoms.fill(9);return A}
const A=make()
function shoot(k,{light=4e7,aside=0,far=25,hand={power:'beam'},ticks=200,gather=0}={}){
  const [f,o]=A.s.f;A.s.phase='fight';f.target=1;o.target=0;A.s.beams=[];for(const q of [f,o]){q.down=0;q.act=q.hold=q.step=q.draw=q.pour=q.wind=q.going=null;q.load=0;q.guard=-1;q.charge=light;q.sore=0;q.chips=[];q.braced=0;q.armour=wear();q.pause=0;q.wait=0}
  putSize(f,k);for(const [q,x,z] of [[f,0,0],[o,far,aside]]){q.x=[x-60,520,z];q.v=[0,0,0];q.p=[0,0,0];q.face=[q===f?1:-1,0,0];q.trail=[]}
  const p0=plates(o),r={hits:[],push:0,left:-1,back:0};for(let j=0;j<ticks;j++){A.step([hand===null?still:typeof hand==='function'?hand(j):j===1?{...still,...hand}:still,still]);for(const e of A.s.events)if(e.type==='burn'&&e.by===0)r.hits.push({t:j,E:e.energy,chips:e.chips});if(r.left<0&&A.s.beams.some(b=>b.by===0))r.left=j;if(r.hits.length&&r.push===0)r.push=len(o.v);r.back=Math.max(r.back,f.v[0]<0?-f.v[0]:0)}
  r.paid=light-f.charge;r.plates=p0-plates(o);r.beam=r.hits.length;return r
}
test('at your own size nothing is different, and the numbers are exactly one',()=>{
  assert.deepEqual(grown(1),{k:1,light:1,holds:1,pace:1,ready:1,over:0});assert.equal(thick({big:.5}),Math.sqrt(.5));assert.equal(thick({big:.5,wide:1}),Math.sqrt(.5))
})
test('a blast costs, pushes and breaks as much more as you are larger, and never more for one joule',()=>{
  const one=shoot(1);assert.ok(one.hits.length===1&&Math.abs(one.paid-TAP)<1e5,JSON.stringify(one))
  for(const k of [.3,2,4]){const q=shoot(k);assert.equal(q.hits.length,1,`${k}`);assert.ok(Math.abs(q.paid/one.paid-k)<.03,`${k}: ${q.paid}`)
    assert.ok(Math.abs(q.push/one.push/k-1)<.15,`${k}: push ${q.push} beside ${one.push}`)
    assert.ok(q.plates/q.paid<=one.plates/one.paid*1.2+1e-6,`${k}: plates ${q.plates} for ${q.paid}, own ${one.plates}`);assert.ok(q.plates>=one.plates*k*.7-1,`${k}: ${q.plates}`)}
})
test('small is early and quick, large is late and slow',()=>{
  const [s,m,l]=[.3,1,4].map(k=>shoot(k));assert.ok(s.left<m.left&&m.left<l.left,[s.left,m.left,l.left].join());assert.ok(s.hits[0].t<m.hits[0].t&&m.hits[0].t<l.hits[0].t)
})
test('a large one reaches further round its line, a small one has to be aimed',()=>{
  const wide=k=>{let w=0;for(let a=.5;a<9;a+=.5){const o=shoot(k,{aside:a,hand:j=>({...still,along:[1,0,0],power:j===1?'beam':null})});if(o.hits.length)w=a}return w}
  const [s,m,l]=[.3,1,4].map(wide);assert.ok(s<m&&m+2<=l,[s,m,l].join())
})
test('with too little light for your size it goes with what you have, as at any size',()=>{
  const q=shoot(4,{light:1.2e7});assert.equal(q.hits.length,1);assert.ok(q.paid>1.1e7&&q.paid<=1.2e7+1,q.paid);const no=shoot(4,{light:6e6});assert.equal(no.hits.length,0);assert.ok(shoot(.3,{light:3e6}).hits.length===1)
})
test('a beam that pours is as wide and as thirsty as you are, joule for joule the same',()=>{
  const hold=j=>j>=1&&j<150?{...still,power:j===1?'beam':null,pouring:true}:still
  const R=[.3,1,2].map(k=>[k,shoot(k,{hand:hold,ticks:260})]),own=R[1][1];for(const [k,q] of R){assert.ok(q.hits.length>=3,`${k}: ${q.hits.length}`);const J=q.hits.reduce((n,h)=>n+h.E,0),C=q.hits.reduce((n,h)=>n+h.chips,0),J1=own.hits.reduce((n,h)=>n+h.E,0),C1=own.hits.reduce((n,h)=>n+h.chips,0)
    assert.ok(C/J<=C1/J1*1.2,`${k}: ${C} for ${J}`);assert.ok(J<=q.paid*2.4*1.001,`${k}: more arrives than was paid`);if(k!==1)assert.ok(Math.abs(q.paid/own.paid/k-1)<.3,`${k}: ${q.paid} beside ${own.paid}`)}
})
test('small hands hold less light, large ones no more than a body has',()=>{
  const wind=j=>j>=1&&j<330?{...still,gather:true,pouring:true}:still
  const load=k=>{const [f]=A.s.f;let m=0;shoot(k,{hand:j=>{m=Math.max(m,f.load*LOAD);return wind(j)},ticks:460});return m};const [s,m,l]=[.3,1,4].map(load)
  assert.ok(Math.abs(s/LOAD-.3)<.02,s/LOAD);assert.ok(m>LOAD*.95);assert.ok(l<=LOAD*1.0001&&l>LOAD*.9,l/LOAD)
})
test('every joule is somewhere: what left the body is what flew',()=>{
  const A=make(),[f]=A.s.f;putSize(f,3);f.charge=4e7;const b=A.s.pours,c0=f.charge,p0=b.paid;A.step([{...still,power:'beam'},still]);for(let j=0;j<90;j++)A.step([still,still]);assert.ok(Math.abs(b.sent-b.paid)<1);assert.ok(Math.abs(b.paid-p0-TAP*3)<TAP*.02,`${(b.paid-p0)/TAP}`)
})

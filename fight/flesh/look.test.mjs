import test from 'node:test'
import assert from 'node:assert/strict'
import {matter,level,depth,form,cost,PAINT} from '../flesh.mjs'
import {MATS,RING} from './body.mjs'
import {fleshVS,fleshFS,shadeFS,reads,ringLit} from './look.mjs'
import {UNITS} from './face.mjs'
const KINDS=['aster','oro']

test('every stuff on both people has a colour, a roughness and an honest place between metal and not',()=>{
  for(const kind of KINDS)for(const part of MATS)for(const wear of [0,.5,1])for(const p of [[0,0,0],[.3,1.2,-.4],[-.07,1.3,.15]]){const m=matter(kind,part,p,wear);assert.equal(m.color.length,3);for(const c of m.color)assert.ok(c>=0&&c<=1.01,`${kind} ${part} ${c}`);assert.ok(m.rough>.03&&m.rough<=1);assert.ok(m.metal>=0&&m.metal<=1);assert.ok(m.clear>=0&&m.clear<=1);assert.ok(Number.isFinite(m.bump))}
  assert.throws(()=>matter('aster','__proto__',[0,0,0],0));assert.throws(()=>matter('nobody','skin',[0,0,0],0))
})

test('the shader is given the same table, number for number',()=>{for(const kind of KINDS)for(const part of MATS){const m=PAINT[kind][part];assert.ok(fleshFS('wide').includes('uniform vec4 uPaint['));assert.equal(m.length,8)}})

test('teal and gold for Aster, crimson and ember for Oro, and gold is gold',()=>{
  const c=(k,p)=>matter(k,p,[0,0,0],0).color,[a,o]=[c('aster','sheet'),c('oro','sheet')];assert.ok(a[1]>a[0]*2&&a[2]>a[0]*2);assert.ok(o[0]>o[1]*4&&o[0]>o[2]*4);for(const k of KINDS){const g=c(k,'gold');assert.ok(g[0]>g[1]&&g[1]>g[2]*1.5);assert.equal(matter(k,'gold',[0,0,0],0).metal,1)}
})

test('nearer is never coarser, and far is always light',()=>{
  let was=0;for(let d=.3;d<400;d*=1.2){const l=level(d,772);assert.ok(l>=was,`${d}`);was=l}assert.equal(level(1,772),0);assert.equal(level(9,772),1);assert.equal(level(200,772),2);assert.equal(level(9,772,'least'),2);assert.equal(level(1,772,'least'),1,'a face you can read has lids, even at the least');assert.equal(level(.5,772,'phone'),1);for(const bad of [NaN,Infinity,-1,0,'x'])assert.ok([0,1,2].includes(level(bad,772)))
})

test('flesh is ordinary matter: its detail never runs out',()=>{for(const p of MATS)assert.equal(depth(p),0)})

test('form says how far the skin is, and which part of whom it is',()=>{
  for(const kind of KINDS){const out=form({id:kind},[0,.3,2],1),deep=form({id:kind},[0,.3,0],1);assert.ok(out.d>1&&out.d<2.2);assert.ok(deep.d<0);assert.equal(deep.id,kind);assert.ok(MATS.includes(out.part));assert.equal(form({id:kind},[0,1.36,.03],1).part,'skin')}
  assert.throws(()=>form({id:'aster'},[NaN,0,0],1))
})

test('the card is told every feeling, and a shadow needs no colour',()=>{assert.ok(fleshVS.includes(`uFeel[${UNITS.length}]`));assert.ok(shadeFS.startsWith('#version 300 es'))})

test('a person stands in the light the walls stand in: one sun, one shade, one sky, by one law',()=>{
  for(const t of ['wide','phone','least']){const s=fleshFS(t),own=s.slice(s.lastIndexOf('uniform sampler2D uNoise'));assert.ok(s.includes('bool daylightWalk('),t+' can ask the city');assert.ok(/daylightRound\(/.test(own)&&/daylightS(un|een)\(/.test(own)&&/daylightSky\(/.test(own),t+' asks it')
    assert.ok(!/uShade|uSunVP|uSunCol|uZen|uGnd|uHor|\benv\(/.test(own),t+' has no other light of its own')}
})
test('the count of picture reads is what the shader really says, and stays inside its share',()=>{
  const share={wide:12,phone:7,least:3};for(const [t,most] of Object.entries(share)){const n=reads(t);assert.ok(n<=most,`${t} ${n}`);assert.equal(cost[t].reads,n)}
  assert.ok(reads('wide')>reads('phone')&&reads('phone')>reads('least'))
})

test('both sides of a fighter wear the same armour',()=>{
  for(const kind of KINDS){const seen=[new Set(),new Set()];for(let y=-2;y<1.3;y+=.09)for(let x=.05;x<1.1;x+=.07)for(const z of [-.2,.1,.25]){const a=form({id:kind},[x,y,z]),b=form({id:kind},[-x,y,z]);assert.ok(Math.abs(a.d-b.d)<.035,`${kind} ${x} ${y} ${z}: ${a.d} ${b.d}`);if(Math.abs(a.d)<.05)seen[0].add(a.part);if(Math.abs(b.d)<.05)seen[1].add(b.part)}
    for(const s of seen)for(const p of ['plate','boot','skin','body'])assert.ok(s.has(p),`${kind} ${p}`)}
})
test('a quality step that is not one of ours is refused, whatever it is called',()=>{for(const t of ['toString','constructor','__proto__','best','',null])for(const f of [fleshFS,reads])assert.throws(()=>f(t),RangeError,String(t))})
test('no root and no power is taken of a number that can fall below zero by a rounding',()=>{
  // Law: two unit arrows can multiply to a hair more than one, and in GLSL a power or a root of less than zero is anything at all.
  for(const t of ['wide','phone','least']){const s=fleshFS(t).slice(fleshFS(t).lastIndexOf('uniform sampler2D uNoise'));assert.ok(!/sqrt\(1\.-/.test(s),'a bare root of one minus something');assert.ok(!/pow\(\.5\+\.5\*cos/.test(s),'a bare power of a wave')
    for(const [,x] of s.matchAll(/pow\(1\.-(\w+),/g))assert.match(s,new RegExp(`[ ,;]${x}=(clamp|sat|min)\\(`),`${t}: ${x} has no ceiling`)}
})
// The broken sun at Oro's back. From in front his head and shoulders cover the most of it, so what counts is what shows.
test('the ring at Oro\'s back says how much charge he has: half of what shows is half, and only a full one closes the crown',()=>{
  const {r,at}=RING,shows=[];for(let k=0;k<=90;k++){const a=k*Math.PI/180,x=Math.sin(a)*r,y=at+Math.cos(a)*r;let near=9;for(let z=-.6;z<.7;z+=.02)near=Math.min(near,form({id:'oro'},[x,y,z]).d);if(near>.006)shows.push([x,y])}
  assert.ok(shows.length>25&&shows.length<60,shows.length+' of 91 places show');const lit=c=>shows.filter(([x,y])=>ringLit(x,y,c)>.5).length/shows.length
  assert.equal(lit(0),0);assert.equal(lit(1),1);for(const c of [.1,.25,.5,.75,.9])assert.ok(Math.abs(lit(c)-c)<.08,`${c*100}% lights ${(lit(c)*100).toFixed(0)}% of what shows`)
  for(const s of [-1,1])for(const c of [.2,.5,.9])assert.equal(ringLit(s*.1,at+r,c),0,'the crown waits');assert.ok(ringLit(0,at+r,1)>.99);for(const c of [0,.5,1])assert.equal(ringLit(.1,at-r,c),0,'nothing below his shoulders')
  let was=0;for(let c=0;c<=1;c+=.02){let n=0;for(let a=0;a<Math.PI;a+=.01)n+=ringLit(Math.sin(a)*r,at+Math.cos(a)*r,c);assert.ok(n>=was-1e-9);was=n}
})
test('the card is told the same ring: his, on his back, and out when that plate is gone',()=>{
  for(const t of ['wide','phone','least']){const s=fleshFS(t);assert.match(s,/uniform float [^;]*uCharge/);const l=s.slice(s.indexOf('float ring('),s.indexOf('float ring(')+400);for(const v of [RING.at,RING.low,RING.top])assert.ok(l.includes(v.toFixed(4)),`${t}: ${v}`);assert.match(s,/uWho>\.5&&\(vI\.y==7u\|\|vI\.y==8u\)\)em\*=ring\(vR\.xy,uCharge\)\*step\(\.?\d*\.\d+,uHealth\[vI\.y\]\)/)}
})

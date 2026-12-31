import test from 'node:test'
import assert from 'node:assert/strict'
import {drawBeam,drawSeam,stem,lay} from '../stage.mjs'
import {drawPour} from '../pour.light.mjs'
import {styleOf} from '../pour.law.mjs'
import {pour as column} from '../clash/flow.mjs'
import {shapeOf,RAY_FS} from '../ray.light.mjs'
import {along,drawnRadius} from './radius.mjs'
import * as law from './one-width.mjs'
// The radius is read out of the card's own program (radius.mjs), at 20 places from two metres after the hand to the front, for every kind of beam there is.
const hue=[.3,1.65,1.75],pen=()=>{const got=[],glow=[];return {got,all:glow,light:q=>!!got.push(q),glow:(a,b,w,k,...c)=>glow.push({a,b,w,k,c}),lamp(){},sheet(){}}}
const shot=(head,o={})=>{const p=pen();drawBeam(p,{by:0,from:[0,50,0],dir:[1,0,0],head,energy:3e7,done:0,big:1.2,...o},{tint:()=>hue,time:1,palm:()=>[.9,50.4,.3]});return p.got[0]}
const poured=(flow,far,o={})=>{const p=pen();drawPour(p,{from:[0,50,0],dir:[1,0,0],far,flow,style:styleOf('wave'),hue,eye:[0,55,-20],time:1,...o});return p.got[0]}
const side=(mw,long,hit=false,live=true)=>{const p=pen();column(p,[0,50,0],[long,50,0],Math.sqrt(mw/6),hue,1,hit,.2,false,undefined,live&&!hit);return p.got[0]}
const early=(power,long)=>{const p=pen(),line=(id,x)=>({id,side:id,points:[[x,50,0],[0,50,0]],width:1,power,heat:0,cue:0});drawSeam(p,{at:[0,50,0],lines:[line(0,-long),line(1,long)],kelvin:9000,glow:1,width:1.4,breath:1,warning:0,together:false,warp:0,vent:0,sparks:0,age:2},{tint:()=>hue,time:1});return p.got[0]}
const ALL={'a quick shot':[20,30,45,80].map(h=>shot(h)),'a full shot':[20,30,45,80,140].map(h=>shot(h,{big:2.4})),'a charged shot':[30,80].map(h=>shot(h,{big:5.8})),'a shot by many':[shot(60,{big:4,crowd:30})],
 'a held one, little':[15,40,120].map(f=>poured(.2,f)),'a held one, full':[15,40,120].map(f=>poured(1,f)),'a clash before it breaks':[early(1.4e7,30),early(4e6,30)],
 'a clash':[6,14,30].flatMap(mw=>[14,30,60].map(l=>side(mw,l))),'the side that wins, on a body':[14,30].map(mw=>side(mw,40,true))}
for(const [name,list] of Object.entries(ALL))test(`${name} has one width from two metres after the hand to its front`,()=>{
 for(const q of list)for(const time of [.3,1,7.7]){const r=along(q,{time}).map(p=>p.r),most=Math.max(...r);assert.ok(Math.min(...r)>.98*most&&most>.3,`${q.b.toFixed(0)} m long: ${r.map(v=>v.toFixed(2)).join(' ')}`)}
})
test('it is dimmer when it ends, and just as wide',()=>{
 for(const big of [1.2,2.4]){let was=null;for(const done of [0,.05,.15,.3,.44]){const q=shot(40,{big,done}),r=drawnRadius(q,q.b-3);assert.ok(q.b-q.a>=2*r,'still a rod with two round ends');if(was){assert.ok(q.k<was.k,'darker');assert.equal(r,was.r,'not thinner')}was={k:q.k,r}}}
 let was=null;for(const over of [0,.05,.1,.2]){const q=poured(1,40,{over}),r=drawnRadius(q,q.b-3);if(was){assert.ok(q.k<was.k);assert.equal(r,was.r)}was={k:q.k,r}}
})
test('its front is a round bright cap, exactly as wide as the beam, and nothing of it is behind the hand',()=>{
 const q=shot(40),S=shapeOf({...q,time:1});assert.equal(S.guard[0],-4,'both ends round');assert.equal(S.more[1],S.guard[1],'the bright end is no fatter than the rest');assert.equal(S.span[3],0,'no tail');assert.ok(q.a>=0)
})
test('more power is a wider beam, and one that is still short is a rod and not a ball round the one who throws it',()=>{
 const w=big=>law.ofThrown({big},60);assert.ok(w(1)>=1.6&&w(2.4)>1.4*w(1)&&w(5.8)>w(2.4)&&w(99)===law.MOST)
 for(const f of [.5,2,4,9]){assert.ok(2*law.ofThrown({big:5.8},f)<.5*f);assert.ok(2*law.ofPour(1,1,f)<.5*f)}
 assert.ok(law.ofPour(1,1,60)>law.ofPour(.2,1,60));assert.ok(law.ofColumn(1.28*Math.sqrt(14/6),60)>=law.ofThrown({big:2.4},60),'14 MW in a clash is no thinner than a full shot')
})
test('without the round light it is one width too: out of the palm, one bar, a round end at the front',()=>{
 for(const [head,o] of [[60,{}],[40,{big:2.4,done:.2}],[300,{}]]){const p=pen();p.light=undefined;drawBeam(p,{by:0,from:[0,50,0],dir:[1,0,0],head,energy:3e7,done:0,big:1.2,...o},{tint:()=>hue,time:1,palm:()=>[.9,50.4,.3]})
  const solid=p.all.filter(g=>g.k>7.5&&g.k<8.5),bar=solid.filter(g=>Math.hypot(...g.a.map((v,i)=>v-g.b[i]))>20);assert.equal(bar.length,1);assert.equal(bar[0].k,8,'the same width at both ends');for(const g of solid)assert.ok(g.b[0]+g.w<=head+.3,'and it ends where the light ends')}
})
test('a bent beam is laid from pieces that keep one width, and only its own two ends are round',async()=>{
 const {bow}=await import('../beam/bow.page.mjs'),{PRICE}=await import('../well.law.mjs'),got=[],p={light:q=>!!got.push(q),glow(){},lamp(){}},at={from:[0,50,0],dir:[0,0,1]}
 bow(p,{...at,far:260,wells:[{by:1,at:[6,50,90],born:-9,life:99,m:2,J:PRICE*2}],time:1}).light({kind:'full',...at,a:0,b:260,w:2,r:3,hue,k:1,head:true})
 assert.ok(got.length>1,'it bends');assert.ok(got.every(q=>q.r===3));assert.deepEqual(got.map(q=>q.ends),got.map((q,i)=>(i?0:1)|(i===got.length-1?2:0)))
})
test('where two beams press on each other both are flat and full to the very place they meet, and round again on a body',()=>{
 for(const q of [early(1.4e7,30),early(4e6,30),side(14,30),side(6,14)]){assert.equal(law.endsOf(q),5,'round at the hand, flat where they meet');assert.equal(shapeOf({...q,time:1}).guard[0],-6);assert.equal(drawnRadius(q,q.b-.01),drawnRadius(q,q.b/2))}
 for(const [q,why] of [[side(14,30,true),'on a body it is round'],[side(14,30,false,false),'and so is one that runs into free air']]){assert.equal(law.endsOf(q),3,why);assert.equal(shapeOf({...q,time:1}).guard[0],-4,why)}
 assert.match(RAY_FS,/pressed\?1\.-smoothstep\(-\.\d+,\.\d+,p\.z-uSpan\.y\)/,'the card cuts it there')
})

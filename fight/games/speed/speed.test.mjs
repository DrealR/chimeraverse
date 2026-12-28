import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {swift,lens,size,egg,skin,wall,dented,angle,keepAt,TURN} from './law.mjs'
import {makeSeen} from './look.mjs'
import {look} from '../../clear.mjs'
const inside=e=>{let s=0;for(let i=0;i<4000;i++){const c=-1+(i+.5)/2000;s+=skin(e,c)**3/3*2*Math.PI/2000}return s}
test('the field is round at rest, pressed ahead and drawn out behind at speed, and always holds the same',()=>{
  const R=size(90),still=egg(R,0);assert.ok(Math.abs(still.ahead-still.behind)<1e-9);const v0=inside(still);let last=still
  for(const v of [30,60,90,130,300]){const e=egg(R,v);assert.ok(e.ahead<=last.ahead&&e.behind>=last.behind);assert.ok(Math.abs(inside(e)/v0-1)<.01,v+' m/s: '+inside(e)/v0);last=e}
  assert.ok(last.behind/last.ahead>3)})
test('two fields share one wall, and the lighter one gives more',()=>{
  for(const [ma,mb] of [[90,90],[90,900],[900,90]]){const w=wall(2.4,1.75,1.75,ma,mb);const a=dented(1.75,[1,0,0],[{n:[1,0,0],...w}]),o=wall(2.4,1.75,1.75,mb,ma),b=dented(1.75,[-1,0,0],[{n:[-1,0,0],...o}]);assert.ok(a+b<=2.4+1e-9,a+b)
    if(ma>mb)assert.ok(a>b);if(ma<mb)assert.ok(a<b)}
  assert.equal(wall(9,1.75,1.75),null)
  assert.ok(dented(1.75,[-1,0,0],[{n:[1,0,0],at:1,press:.6}])>1.75,'what is pressed in here comes out there')})
test('a coil belongs to the way and not to the clock',()=>{assert.ok(Math.abs(angle(TURN,0)-angle(0,0)-2*Math.PI)<1e-9);assert.ok(Math.abs(Math.cos(angle(0,0))-1)<1e-9);assert.ok(Math.abs(Math.cos(angle(0,1))+1)<1e-9)})
const world=(v,far=20,n=30)=>{const f=[...Array(n)].map((_,i)=>({i,v:[v,0,0],mass:90,down:0,within:-1,out:false})),got=[],seen=makeSeen();let last
  for(let k=0;k<40;k++){got.length=0;last=seen.draw({glow:(...a)=>got.push(a)},{fighters:f,body:i=>[k*v/60,i*4,far+i*3],hue:()=>[1,.5,.2],eye:[k*v/60,0,0],follow:0,time:k/60,dt:1/60})}return {got,last}}
test('somebody who stands leaves nothing, somebody fast can be seen to be fast, and thirty of them stay cheap',()=>{
  const slow=world(3),fast=world(120);assert.equal(slow.last.coils,0);assert.ok(fast.last.coils>=3&&fast.last.fields>=4);assert.ok(fast.got.length<1900,'pieces of light: '+fast.got.length)
  for(const a of fast.got)for(const x of a.flat())assert.ok(Number.isFinite(x))})
test('no light lies over the body of whoever flies',()=>{const {got}=world(110,14,1);assert.ok(got.length>60);const x=[39*110/60,0,14];for(const a of got)for(const p of [a[0],a[1]])assert.ok(Math.hypot(p[0]-x[0],p[1]-x[1],p[2]-x[2])>.9)})
test('the shutter opens with the speed of the eye, and never for somebody who asked for calm',()=>{
  assert.equal(lens(10),0);assert.equal(look({crisp:true}),look({crisp:true,swift:0}));const a=look({crisp:true}),b=look({crisp:true,swift:1});assert.ok(b.near[1]>100&&b.smear>.9&&a.smear<.4);assert.equal(look({calm:true,swift:1}),look({calm:true}))
  const v=readFileSync(new URL('../../view.mjs',import.meta.url),'utf8');assert.ok(!/first:first\|\|fieldView&&crisp,/.test(v),'the thirty never see their speed')
  assert.ok(readFileSync(new URL('../stage.mjs',import.meta.url),'utf8').includes('seen.draw('))})
test('who flies with the eye stays clear, a machine as well as a person',()=>{
  assert.deepEqual([...keepAt([{x:[1,2,3],size:2,pri:0},{x:[9,9,9],size:1,pri:1},{x:[4,5,6],size:1,pri:0}],[10,0,0])].map(x=>+x.toFixed(3)),[11,2,3,8.4,14,5,6,4.2]);assert.deepEqual([...keepAt([],[0,0,0])],[0,0,0,0,0,0,0,0])
  assert.ok(readFileSync(new URL('../../light.mjs',import.meta.url),'utf8').includes('uKeepAt[i].w>0.'))})
test('where two fields press flat nothing beside a body looks like a stick',()=>{const f=[0,1].map(i=>({i,v:[0,0,0],mass:90,down:0,within:-1,out:false})),got=[],seen=makeSeen();for(let k=0;k<60;k++){got.length=0;seen.draw({glow:(...a)=>got.push(a)},{fighters:f,body:i=>[i*2.2-1.1,0,12],hue:()=>[1,1,1],eye:[0,0,0],follow:0,time:k/60,dt:1/60})}
  const thin=got.filter(a=>a[2]<.05),flat=thin.filter(a=>Math.abs(a[0][0])<.35&&Math.abs(a[1][0])<.35&&Math.abs(a[0][1])<1),free=thin.filter(a=>Math.abs(a[0][0])>2);assert.ok(flat.length>2&&free.length>2);assert.ok(Math.max(...flat.map(a=>a[4]))<.3*Math.max(...free.map(a=>a[4])))})

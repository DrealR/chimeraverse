import test from 'node:test'
import assert from 'node:assert/strict'
import {burn,flame,fold,need,opened,ringGap} from './engine-fire.mjs'
const hue=[.3,.8,1.2],ahead=[0,0,1],back=[0,0,-1],at=[0,0,0]
const long=l=>Math.max(...l.filter(q=>q[3]===1).map(q=>Math.hypot(...q[1])))
const look=()=>{const seen=[];return {seen,glow:(...q)=>seen.push(q)}}
test('more push, longer flame, and an engine that waits still burns small',()=>{
 const one=long(flame({at,back,on:.14,hue})),full=long(flame({at,back,on:1,hue}))
 assert.ok(one>.3&&one<1.4,`waiting ${one}`);assert.ok(full>one*3.5,`${full} against ${one}`)
})
test('it is never drawn with the light of a blade',()=>{
 for(const on of [.1,.5,1])for(const many of [1,3,6,11])for(const q of flame({at,back,on,hue,many}))assert.ok(q[3]<=2,`kind ${q[3]}`)
})
test('a hot root, their own colour in the middle, a warm end',()=>{
 const f=flame({at,back,on:.8,hue}).filter(q=>q[3]===1),a=f[0],m=f[3],z=f.at(-1)
 assert.ok(a[4]>1&&a[5]>1&&a[6]>1,'the root is not white');assert.ok(m[6]>m[4],'their colour is lost');assert.ok(z[4]>z[6]*2.5,'the end is not warm')
 assert.ok(new Set(f.map(q=>q[2].toFixed(2))).size>6,'one width all along');assert.ok(z[2]<Math.max(...f.map(q=>q[2]))*.6,'it does not run out')
})
test('the rings stand where the pressure puts them and walk outward as it opens',()=>{
 const at_=on=>flame({at,back,on,hue,calm:true}).filter(q=>q[3]===0).slice(0,-1).map(q=>-q[0][2])
 const some=at_(.6),full=at_(1);assert.ok(some.length>=2&&full.length>=3,`${some.length} and ${full.length}`)
 assert.ok(full[0]>some[0]*1.1);const gap=full[1]-full[0];assert.ok(Math.abs(gap-full[0])<.02,'the gaps differ');assert.ok(Math.abs(gap-ringGap(1.35*.36,1))<.01)
 assert.equal(at_(.1).length,0,'rings without push')
})
test('an engine opens because of what the machine does',()=>{
 const still=need({v:[0,0,0],ahead}),race=need({v:[0,0,140],ahead}),kick=need({v:[0,0,20],gain:[0,0,70],ahead}),brake=need({v:[0,0,60],gain:[0,0,-80],ahead})
 assert.ok(still<.2&&race>.6&&kick>.75);assert.ok(brake<.35,'it pushes while it brakes');assert.ok(need({v:[0,0,20],ahead:[0,1,0]})>need({v:[0,0,20],ahead:[0,-1,0]}))
})
test('nothing starts or stops in one step, and a rewind brings no flame from the future',()=>{
 const f={i:1,v:[0,0,10]};let e=opened(f,{time:0,ahead,wing:1}),last=e.on,most=0
 for(let i=1;i<=90;i++){f.v=[0,0,10+i*1.2];e=opened(f,{time:i/60,ahead,wing:1});most=Math.max(most,Math.abs(e.on-last));last=e.on}
 assert.ok(last>.8);assert.ok(most<.2,`a jump of ${most}`)
 for(let i=1;i<=6;i++){e=opened(f,{time:1.5+i/60,ahead,wing:1});assert.ok(e.on>.3,'it goes out at once')}
 f.v=[0,0,0];e=opened(f,{time:.2,ahead,wing:1});assert.ok(e.on<.2,'it still burns from later')
 const n=e.on;assert.equal(opened(f,{time:.2,ahead,wing:1}).on,n,'a second picture of the same moment changes it')
})
test('a turn bends the end and leaves the root in its nozzle',()=>{
 const f=flame({at,back,on:1,hue,calm:true,turn:[90,0,0]}).filter(q=>q[3]===1)
 assert.deepEqual(f[0][0],at);assert.ok(f.at(-1)[1][0]<-.1,'it stays straight');assert.ok(Math.abs(f.at(-1)[1][0])<2.2,'it snaps off sideways')
})
test('it grows while the machine folds, and far away it costs next to nothing',()=>{
 const f={i:0,v:[0,0,90]},go=(part,distance)=>{const v=look();burn(v,{f,from:at,to:[0,0,-1],ahead,part,hue,distance,time:1});return v.seen}
 assert.equal(go(.2,20).length,0);assert.ok(long(go(.5,20))<long(go(1,20)));assert.ok(go(1,20).length<=30);assert.ok(go(1,200).length<=5);assert.ok(go(1,900).length<=5)
 for(const q of go(1,20))assert.ok(q.flat().every(Number.isFinite))
})
test('the glow round a body steps back while an engine burns, and only then',async()=>{
 assert.equal(fold(undefined),0);assert.equal(fold({car:0,wing:0}),0);assert.equal(fold({car:0,wing:1}),1)
 const {makeAura}=await import('../aura/look.mjs'),far={x:[0,0,0],v:[0,0,90],charge:3e7,i:1},add=vent=>{const a=makeAura(),f={...far};a.begin(false);let p=0;for(let i=0;i<30;i++){a.begin(false);p=a.add(look(),f,{at:[0,0,0],hue,time:i/60,dt:1/60,grid:null,near:false,vent})}return p}
 assert.equal(add(0),add(1),'the light a body gives its surroundings must not change')
})
test('a flame drawn for a far camera is still a flame to a camera that stands beside it',()=>{
 for(const distance of [20,60,129,131,300,419,421,800]){
  const drawn=[],f={i:1,v:[80,0,0]}
  let time=0;for(let k=0;k<60;k++){f.v=[80+k*1.4,0,0];drawn.length=0;time+=1/60
   burn({glow:(...q)=>drawn.push(q)},{f,from:[0,0,0],to:[-1,0,0],ahead:[1,0,0],hue:[.6,.4,1],distance,time})}
  const body=drawn.filter(q=>q[3]===1),long=Math.max(...body.map(q=>-q[1][0])),widths=body.map(q=>q[2]),wide=Math.max(...widths)
  assert.ok(body.length>=4,`${distance} m: ${body.length} pieces, a bar and not a flame`)
  assert.ok(widths.at(-1)<=.65*wide,`${distance} m: it ends as wide as it is, ${widths.at(-1).toFixed(2)} of ${wide.toFixed(2)}`)
  assert.ok(long/wide>=8,`${distance} m: ${long.toFixed(1)} long and ${wide.toFixed(2)} wide`)
  assert.ok(wide<=1,`${distance} m: ${wide.toFixed(2)} m wide`)
 }
})

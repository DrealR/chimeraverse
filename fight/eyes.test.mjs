import test from 'node:test'
import {shown,flare} from './daylight.camera.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {arena,wear,FULL} from './arena.mjs'
import {dice} from './build.mjs'
import * as E from './eyes.mjs'
const near=(a,b,e=1e-9)=>Math.abs(a-b)<=e,hyp=Math.hypot
const body=(more={})=>({x:[0,60,0],v:[0,0,0],face:[0,0,1],down:0,guard:-1,act:null,step:null,charge:8e6,...more})
const scene=(a={},b={},more={})=>({tick:0,time:0,phase:'fight',winner:null,beams:[],wells:[],events:[],f:[{i:0,...body(a)},{i:1,...body({x:[30,60,0],...b})}],...more})
const poses={rest:{},focus:{guard:.2},effort:{act:{live:false,age:0,ready:.2}},pain:{down:.4}}
const settle=(e,s,n=60)=>{for(let i=0;i<n;i++)e.step(s);return e}
const head={at:[0,61.3,0],q:[0,0,0,1]},wide={head,px:60,gain:.28,dim:1,eye:[0,62,12]}

// The screen, by the film the daylight's own camera uses.
const paint=(rgb,gain,dim=1)=>shown(rgb.map(v=>v*dim),gain).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
const screen=(...a)=>{const lin=paint(...a);return .2126*lin[0]+.7152*lin[1]+.0722*lin[2]}
// The hottest line of an eye: a strut glows 1.95 times its colour down the middle (view.mjs), with the soft sheath on top.
const line=(f,k=0)=>f.strokes[k].color.map((v,j)=>v*1.95+f.halos[k].color[j])
const contrast=(a,b)=>(Math.max(a,b)+.05)/(Math.min(a,b)+.05)

test('the eye says what the body is doing, in four words and no more',()=>{
  assert.deepEqual([...E.states],['rest','focus','effort','pain'])
  for(const [name,f] of Object.entries(poses)){assert.equal(E.state(scene(f),0),name);assert.equal(E.state(scene({},f),1),name)}
  assert.equal(E.state(scene({act:{live:true}}),0),'effort');assert.equal(E.state(scene({act:{live:true},down:.5}),0),'pain')
})
test('no feeling and no star sign is named anywhere in this folder',()=>{
  const words=/\b(angry|anger|rage|fear|afraid|scared|sad|sorrow|grief|joy|happy|love|hate|calmness|brave|proud|jealous|lonely|mood|emotion|aries|taurus|gemini|cancer|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces|zodiac)\b/i
  assert.match('it looks angry',words);for(const f of ['eyes.mjs','key.mjs','key/src/lib.rt'])assert.doesNotMatch(readFileSync(({'eyes.mjs':new URL('./eyes.mjs',import.meta.url),'key.mjs':new URL('./key.mjs',import.meta.url),'key/src/lib.rt':new URL('./key/src/lib.rt',import.meta.url)})[f],'utf8'),words,f)
})
test('each state has its own shape, both eyes mirror each other, and all of it stays on the mask',()=>{
  const seen=[];for(const name of E.states){const [l,r]=E.shapes[name];assert.equal(l.points.length,3);assert.equal(l.width,r.width)
    l.points.forEach((p,k)=>{assert.ok(near(p[0],-r.points[k][0])&&near(p[1],r.points[k][1]));assert.ok(Math.abs(p[0])+l.width<=.50&&Math.abs(p[1])+l.width<=.18,name+' leaves the mask '+p)})
    seen.push(JSON.stringify(r.points))}
  assert.equal(new Set(seen).size,4)
})
test('there is a clear dark gap between the eyes in every state, about a fifth of the mask',()=>{for(const name of E.states){const [,r]=E.shapes[name],gap=2*(Math.min(...r.points.map(p=>p[0]))-r.width);assert.ok(gap>=.18,`${name} ${gap.toFixed(3)}`)}})
test('an eye burns as bright as the charge behind it, and never goes out',()=>{
  const lum=charge=>screen(line(settle(E.makeEyes(0),scene({charge}),240).face(wide)),.28);let was=-1
  for(let c=0;c<=1;c+=.1){const v=lum(c*FULL);assert.ok(v>was,'more charge, more light '+c);was=v}
  assert.ok(lum(0)>=.5,'empty '+lum(0));assert.ok(lum(FULL)>=lum(0)*1.2,`full ${lum(FULL)} empty ${lum(0)}`);assert.ok(near(lum(FULL*9),lum(FULL)),'and no more than full')
})
test('charge is heat: an empty eye is its own colour, a full one is close to white',()=>{for(const i of [0,1]){
  const tint=charge=>{const c=settle(E.makeEyes(i),scene({charge},{charge}),240).face(wide).strokes[0].color;return 1-Math.min(...c)/Math.max(...c)}
  assert.ok(tint(0)>=.6,`empty ${tint(0)}`);assert.ok(tint(FULL)<=.4,`full ${tint(FULL)}`)}})
test('the same charge burns as bright in either body',()=>{for(const charge of [0,FULL*.2,FULL]){const [a,b]=[0,1].map(i=>screen(line(settle(E.makeEyes(i),scene({charge},{charge}),240).face(wide)),.28));assert.ok(Math.abs(a-b)<.03,`teal ${a} ember ${b} at ${charge}`)}})
test('white in the middle, its own colour around it: teal stays blue-green and ember stays red',()=>{for(const charge of [0,8e6,FULL]){
  const [t,e]=[0,1].map(i=>{const f=settle(E.makeEyes(i),scene({charge},{charge}),240).face(wide),glow=f.halos[0].color;return {core:paint(line(f),.28),glow:paint(glow.map(v=>v*.25),.28)}}) // half way out, soft light is a quarter as strong
  assert.ok(t.glow[2]/t.glow[0]>=2.5&&e.glow[0]/e.glow[2]>=2.5,JSON.stringify([t.glow,e.glow,charge]));assert.ok(t.core[2]/t.core[0]>=1.02&&e.core[0]/e.core[2]>=1.02,JSON.stringify([t.core,e.core,charge]))
  for(const g of [t.glow,e.glow]){const l=.2126*g[0]+.7152*g[1]+.0722*g[2];assert.ok(l>=.014&&l<=.45,'seen, but never as bright as the shape '+l)}}})
test('the coloured glow follows the shape, stroke by stroke',()=>{const f=settle(E.makeEyes(0),scene(poses.effort)).face(wide);assert.equal(f.halos.length,f.strokes.length);f.halos.forEach((h,k)=>{assert.deepEqual([h.a,h.b],[f.strokes[k].a,f.strokes[k].b]);assert.ok(h.width>f.strokes[k].width*1.5&&h.width<=.2)})})
test('contrast law: on any scene from black to white the eye or its mask stands out at least 3 to 1',()=>{
  let worst=99;for(const i of [0,1])for(const charge of [0,FULL])for(const gain of [.07,.12,.28,.5,.8])for(const dim of [1,.5,.12]){
    const f=settle(E.makeEyes(i),scene({charge},{charge}),240).face({...wide,gain,dim}),eye=screen(line(f),gain,dim),mask=screen(E.MASK.map(v=>v*Math.min(3.6,2/gain)),gain,dim)
    assert.ok(contrast(eye,mask)>=8,`eye on mask ${contrast(eye,mask)} body ${i} charge ${charge} gain ${gain} dim ${dim}`)
    for(let b=0;b<=1;b+=.01)worst=Math.min(worst,Math.max(contrast(eye,b),contrast(mask,b)))}
  assert.ok(worst>=3,'worst '+worst)
})
test('an eye never spills over its own mask: its hottest line barely wakes the glare',()=>{for(const i of [0,1])for(const charge of [0,FULL])for(const gain of [.12,.28,.6,1.4]){const c=line(settle(E.makeEyes(i),scene({charge},{charge}),240).face({...wide,gain})),grown=flare(c,gain)[1]/c[1];assert.ok(grown<=3,`the line throws ${grown.toFixed(2)} times its own light, and 6 is a sun`)}})
test('the camera is undone exactly: at any gain an eye is the same eye',()=>{for(const i of [0,1]){const at=(gain,dim)=>paint(line(settle(E.makeEyes(i),scene({charge:FULL},{charge:FULL}),240).face({...wide,gain,dim})),gain,dim);for(const [gain,dim] of [[.05,1],[.8,1],[2.5,1],[.28,.12]])at(gain,dim).forEach((v,k)=>assert.ok(Math.abs(v-at(.28,1)[k])<1e-9,`gain ${gain} dim ${dim}`))}})
test('the thinnest line is two pixels thick on the smallest face',()=>{for(const name of E.states)assert.ok(2*E.shapes[name][0].width*E.LEAST>=2,`${name} ${2*E.shapes[name][0].width*E.LEAST}`)})
test('the lamp in a face is a glow on the chest, never a second key',()=>{for(const charge of [0,FULL]){const l=settle(E.makeEyes(0),scene({charge}),240).face(wide).lamp;assert.ok(l.power/16<=1&&l.power>0,String(l.power))}})
test('when the picture goes dark the eyes stay as bright as they were',()=>{const e=settle(E.makeEyes(1),scene()),a=e.face(wide).strokes[0].color,b=e.face({...wide,dim:.12}).strokes[0].color;assert.ok(near(screen(a,.28),screen(b,.28,.12),1e-6))})
const span=f=>Math.max(...f.cubes.map(c=>c.at[0]+c.size/2))-Math.min(...f.cubes.map(c=>c.at[0]-c.size/2))
test('the face never gets too small to read on a phone, and only grows for someone who can see it',()=>{
  const e=settle(E.makeEyes(0),scene());assert.ok(near(span(e.face({...wide,px:60})),1,.02),'life size up close')
  for(let px=60;px>=10;px-=2)assert.ok(span(e.face({...wide,px}))*px>=E.LEAST-.01,`${span(e.face({...wide,px}))*px} at ${px} pixels a metre`)
  assert.ok(span(e.face({...wide,px:.5}))<=2.7,'a head, not a billboard');assert.ok(near(span(e.face({...wide,px:10,eye:[0,62,-12]})),1,.02),'no growth from behind')
})
test('the face costs three cubes and at most eight glows, all of it finite',()=>{for(const f of Object.values(poses)){const g=settle(E.makeEyes(1),scene({},f)).face(wide);assert.equal(g.cubes.length,3);assert.ok(g.strokes.length+g.halos.length<=8);for(const v of [...g.cubes.flatMap(c=>[...c.at,c.size]),...g.strokes.flatMap(s=>[...s.a,...s.b,s.width,...s.color]),...g.halos.flatMap(h=>[...h.a,...h.b,h.width,...h.color]),...g.lamp.at,g.lamp.power])assert.ok(Number.isFinite(v))}})
test('the mask is one plate: its cubes meet edge to edge, so no edge light leaks down a seam',()=>{for(const px of [4,12,60]){const f=settle(E.makeEyes(0),scene()).face({...wide,px});f.cubes.slice(1).forEach((c,j)=>assert.ok(Math.abs(Math.hypot(...c.at.map((v,k)=>v-f.cubes[j].at[k]))-c.size)<1e-9,`${c.size} wide, ${Math.hypot(...c.at.map((v,k)=>v-f.cubes[j].at[k]))} apart`))}})
test('the face turns with the head it is on',()=>{const e=settle(E.makeEyes(0),scene()),h=Math.SQRT1_2,f=e.face({...wide,head:{at:[5,60,5],q:[0,h,0,h]},eye:[20,60,5]});for(const c of f.cubes)assert.ok(c.at[0]>5.3,'a quarter turn left looks along x');const g=e.face(wide);for(const s of g.strokes)assert.ok(s.a[2]>Math.max(...g.cubes.map(c=>c.at[2]+c.size/2)),'the light lies on the mask, not in it')})
test('a new state is on the face within a tenth of a second, without a blink',()=>{
  const e=settle(E.makeEyes(0),scene()),lum=()=>screen(e.face(wide).strokes[0].color,.28);let was=lum();for(let i=0;i<12;i++){e.step(scene(poses.pain));const v=lum();assert.ok(Math.abs(v-was)<.1);was=v}
  const now=e.points[1],goal=E.shapes.pain[1].points;now.forEach((p,k)=>assert.ok(hyp(p[0]-goal[k][0],p[1]-goal[k][1])<.03,JSON.stringify([p,goal[k]])));assert.equal(e.state,'pain')
})
test('a face that cannot be placed is refused',()=>{const e=settle(E.makeEyes(0),scene());for(const bad of [null,{},{...wide,px:NaN},{...wide,px:0},{...wide,gain:0},{...wide,dim:0},{...wide,head:{at:[0,NaN,0],q:[0,0,0,1]}},{...wide,head:{at:[0,0,0],q:[0,0,1]}},{...wide,eye:null}])assert.throws(()=>e.face(bad),RangeError);assert.throws(()=>e.step(scene({charge:NaN})),RangeError);assert.throws(()=>E.makeEyes(40),RangeError)})

// --- can a person tell them apart, small, noisy and squeezed? ---
const draw=(f,n)=>{ // n pixels across the mask, 8 by 8 samples in each pixel
  const w=n,h=Math.round(n*.36),out=[];for(let j=0;j<h;j++)for(let i=0;i<w;i++){let v=0;for(let a=0;a<8;a++)for(let b=0;b<8;b++){const x=((i+(a+.5)/8)/w-.5),y=(.5-(j+(b+.5)/8)/h)*.36;let on=0;for(const s of f)for(let k=0;k<2;k++){const [p,q]=[s.points[k],s.points[k+1]],d=[q[0]-p[0],q[1]-p[1]],l=d[0]**2+d[1]**2,t=l?Math.max(0,Math.min(1,((x-p[0])*d[0]+(y-p[1])*d[1])/l)):0;if(hyp(x-p[0]-t*d[0],y-p[1]-t*d[1])<s.width)on=1}v+=on}out.push(v/64)}return {w,h,out}}
const squeeze=({w,h,out},r,noise)=>({w,h,out:out.map((_,k)=>{const x=k%w,y=(k-x)/w;let v=0,n=0;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const i=x+a,j=y+b;if(i>=0&&i<w&&j>=0&&j<h){const g=a||b?.5:1;v+=out[j*w+i]*g;n+=g}}return Math.round((v/n+(r()-.5)*2*noise)*12)/12})})
const guess=(p,n)=>{let best=null;for(const name of E.states){const q=draw(E.shapes[name],n),mp=p.out.reduce((a,b)=>a+b)/p.out.length,mq=q.out.reduce((a,b)=>a+b)/q.out.length;let u=0,a=0,b=0;p.out.forEach((v,k)=>{u+=(v-mp)*(q.out[k]-mq);a+=(v-mp)**2;b+=(q.out[k]-mq)**2});const c=u/Math.sqrt(a*b||1);if(!best||c>best.c)best={name,c}}return best.name}
test('the four shapes are told apart at the smallest size, through blur, noise and a coarse stream',()=>{
  const r=dice(13);let right=0,all=0;for(const name of E.states)for(let t=0;t<40;t++){all++;if(guess(squeeze(draw(E.shapes[name],E.LEAST),r,.2),E.LEAST)===name)right++}assert.equal(right,all,`${right} of ${all}`)
})
test('every body in a crowd of forty has eyes, in its own colour when the page says so',()=>{
  const s=scene();s.f=Array.from({length:40},(_,i)=>({...s.f[0],i}));for(const by of [2,3,39]){const e=E.makeEyes(by);e.step(s);assert.equal(e.face(wide).lamp.by,by)}
  const e=E.makeEyes(7,{coat:[.2,.9,.3]});e.step(s);assert.deepEqual(e.face(wide).lamp.color,[.2,.9,.3])
  for(const bad of [40,-1,1.5,NaN,'0',null,undefined])assert.throws(()=>E.makeEyes(bad),RangeError);for(const bad of [[1,2],[NaN,0,0],[-1,1,1],[0,0,0],'red',null])assert.throws(()=>E.makeEyes(0,{coat:bad}),RangeError)
})

// A founder who lets go flies on and may press again a second later, far from where they left.
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games/games.mjs'
import {carried,follow,speed} from './takeover.law.mjs'
import {drawFront} from './takeover.light.mjs'
import {stem,lay} from '../stage.mjs'
const dt=1/120,gap=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))
const pair=()=>{const F={pair:[0,1],lead:0,at:[0,50,0]},s={f:[{x:[-40,50,0],seam:{fight:F}},{x:[40,50,0],seam:{fight:F}}]};carried(F,s,dt);return {F,s}}
test('a founder who comes back from far away does not pull the light there in one tick',()=>{
  const {F,s}=pair();s.f[1].seam=null
  for(let n=0;n<60;n++){s.f[1].x=[40,50+n*1.2,0];assert.deepEqual(carried(F,s,dt),[0,0,0])}
  s.f[1].seam={fight:F}
  const to=follow(F.at,[0,86,0],carried(F,s,dt),dt)
  assert.ok(gap(to,F.at)<=speed*dt+1e-9,String(gap(to,F.at)))
})
test('a founder who steps through space does not take the light along',()=>{
  const {F,s}=pair();s.f[0].x=[-40,170,0]
  assert.ok(gap(follow(F.at,[0,110,0],carried(F,s,dt),dt),F.at)<=speed*dt+1e-9)
})
test('two who fly together still carry their light with them',()=>{
  const {F,s}=pair();for(const f of s.f)f.x=[f.x[0]+.7,50,0]
  assert.ok(gap(carried(F,s,dt),[.7,0,0])<1e-9)
})
test('in a real round of thirty the light never leaps, whoever comes and goes',()=>{
  const g=games({seed:1,many:30,show:true,own:{name:'A'},mediumRevision:1,contest:2,routing:1,walls:2,powers:2,wary:1,bed:1,apart:1,takeover:1})
  const was=new Map();let worst=0,back=0
  for(let n=0;n<120*8&&!g.result;n++){g.step();for(const q of g.s.seams){
    const z=q.it.s,F=q.fight;if(q.gone||z.over||!F?.pair)continue
    const here=F.pair.map(id=>g.s.f[id].seam===q),w=was.get(q)
    if(w){worst=Math.max(worst,gap(z.at,w.at));if(here.some((h,k)=>h&&!w.here[k]))back++}
    was.set(q,{at:[...z.at],here})}}
  assert.ok(back>0,'nobody came back in this round, so it proves nothing')
  assert.ok(worst<=2*speed*dt+1e-9,'largest step '+worst.toFixed(1)+' m')
})
test('light that runs out becomes thinner to the eye, never a dark rod',()=>{
  for(const power of [6e6,6e5,6e4,600]){
    const bars=[],l={id:0,side:0,points:[[0,0,0],[0,40,0]],power,width:Math.sqrt(power/6e6)}
    drawFront({glow:(a,b,w,kind,r,g,b2,o=1)=>bars.push({kind,light:Math.max(r,g,b2),o})},{gone:0,lines:[l],fight:{front:{tail:null}}},{palm:()=>null,body:()=>null,tint:()=>[.2,1,.7],calm:false,stem,lay})
    const solid=bars.filter(b=>b.kind===8);assert.ok(solid.length)
    for(const b of solid)assert.ok(b.light>=b.o*.95,`covers ${b.o.toFixed(2)} of the sky and shines ${b.light.toFixed(2)}`)
  }
})
test('a beam starts in the hand that makes it, however strong it is, and shines on nobody\u2019s back',()=>{
  const hand=[.5,.3,1.2]
  for(const w of [.5,1.5,3,6])for(const fixed of [false,true]){
    const bars=[],l={id:0,side:0,target:1,cue:1,fixed,points:[[0,0,0],[0,0,40]],power:w*w*6e6,width:w}
    drawFront({glow:(a,b,wide,kind)=>bars.push({a,b,wide,kind})},{gone:0,lines:[l],fight:{front:{tail:null,phase:'drive'}}},{palm:()=>hand,body:()=>[0,0,40],tint:()=>[.2,1,.7],calm:false,stem,lay})
    const solid=bars.filter(b=>b.kind>7.5&&b.kind<=8),near=b=>b.wide*(1-2*(8-b.kind))
    assert.ok(solid.length>2)
    assert.ok(Math.max(...solid.filter(b=>b.a[2]<hand[2]+.1).map(near))<=.45,'wider than a hand where it begins')
    for(const b of solid)assert.ok(b.a[2]-near(b)>=hand[2]-.45,`solid light ${(hand[2]-b.a[2]+near(b)).toFixed(1)} m behind the hand`)
    for(const b of bars.filter(b=>b.kind===0&&b.b[2]-b.a[2]>.1))assert.ok(b.a[2]-b.wide>=hand[2]-.45,'soft light behind the hand')
    assert.ok(Math.max(...solid.map(b=>b.b[2]+b.wide))<=40+.36*w+.1,'the round end reaches through the body it hits')
    const axis=[0,0,40].map((v,j)=>v-solid[0].a[j]),size=Math.hypot(...axis)
    for(const b of solid)for(const x of [b.a,b.b]){const r=x.map((v,j)=>v-solid[0].a[j]),k=(r[0]*axis[0]+r[1]*axis[1]+r[2]*axis[2])/size;assert.ok(Math.hypot(...r.map((v,j)=>v-axis[j]/size*k))<1e-6,'the beam is bent')}
    assert.ok(solid.some(b=>b.wide===w),'and it is still a whole beam further out')
  }
})

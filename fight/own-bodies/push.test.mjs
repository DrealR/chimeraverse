// No push without something it comes from.
import test from 'node:test'
import assert from 'node:assert/strict'
import {behind} from './behind.mjs'
import {will,RULES} from './first.mjs'
import {bodyOf} from './late.mjs'
import {pushes,footing} from './push.mjs'
RULES.upto=9
function run({way,pull=700,steps=240,blow=-1,solid=null}){
  const f={i:9,x:[0,60,0],v:[0,0,0],mass:400,face:[0,0,1],down:0,act:null,heldBy:[],out:false,struck:null},s={tick:0,time:0,f:[f],events:[],dirty:new Set},live={s,seat:-1,result:null,told:[],hands:[],stats:[],step(){const k=s.tick++;s.time+=1/120;const w=way(k),d=w.map((v,i)=>v-f.v[i]),l=Math.hypot(...d)||1,m=Math.min(l,pull/120);for(let i=0;i<3;i++)f.v[i]+=d[i]/l*m;if(k===blow){f.v=[-70,10,0];f.struck={time:s.time,way:[-1,0,0],hard:1}}for(let i=0;i<3;i++)f.x[i]+=f.v[i]/120}}
  const g=behind(live),out=[]
  for(let k=0;k<steps;k++){g.step();if(k%2)continue;const p=g.s.f[0];will(p,g.s.time);const m=bodyOf(p);m.soles=[[-.2,-2,0],[.2,-2,0]];m.palms=[[-.6,0,.3],[.6,0,.3]];const lights=[];const n=pushes({g,at:{9:p.x},view:{glow:(a,b,w,kind,r,q,c,o)=>lights.push({a:[...a],b:[...b],w,o})},eye:[0,60,20],time:g.s.time,solid,hue:()=>[1,.5,.2]});out.push({tick:g.s.tick,v:[...p.v],n,k:m.push.k,plant:m.push.plant&&[...m.push.plant],lights})}
  return out}
const push=k=>k<120?[0,0,0]:[60,0,0]
test('a push in open air shows light behind it, only while it lasts',()=>{const o=run({way:push}),a=o.filter(q=>q.v[0]>5&&q.v[0]<55);assert.ok(a.length&&a.some(q=>q.n>0),'no light');for(const q of a)for(const l of q.lights)assert.ok(l.b[0]<l.a[0],'light on the wrong side');assert.ok(o.filter(q=>q.tick<96).every(q=>q.n===0),'light without a push');assert.ok(o.at(-1).n===0,'it never goes out')})
test('a harder push, more light',()=>{const most=p=>Math.max(...run({way:push,pull:p}).map(q=>q.k));assert.ok(most(700)>most(300)+.15);assert.ok(most(60)<.05)})
test('a wall within reach takes the push instead of light',()=>{const solid=x=>x<-1.4;const o=run({way:push,solid}),a=o.find(q=>q.plant);assert.ok(a&&Math.abs(a.plant[0]+1.4)<.15,'no footing '+a?.plant);assert.ok(o.filter(q=>q.v[0]>5&&q.v[0]<50).every(q=>q.k<.2),'both');assert.ok(o.some(q=>q.lights.length>0),'no dust')
  assert.equal(footing((x,y,z)=>y<-9,[0,0,0],[0,1,0]),null);assert.equal(footing(null,[0,0,0],[0,1,0]),null)})
test('a blow is not a push of their own',()=>{const o=run({way:()=>[0,0,0],blow:120,pull:20}).filter(q=>q.tick>120&&q.tick<126);assert.ok(o.every(q=>q.k<.05),'light at the blow '+o.map(q=>q.k))})
test('it swells and dies down, never on and off',()=>{const o=run({way:k=>k%24<12?[40,0,0]:[-40,0,0],steps:400});let turns=0,last=0;for(let i=1;i<o.length;i++){const d=o[i].k-o[i-1].k;if(Math.abs(d)>.25&&Math.sign(d)!==last){turns++;last=Math.sign(d)}}assert.ok(turns<12,'flickers '+turns)})

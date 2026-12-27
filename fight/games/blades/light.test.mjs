import test from 'node:test'
import assert from 'node:assert/strict'
import {shelter,warm,remember,between,meet,flare,drawLight,crossings,pure,KEEP} from './light.mjs'
const {floor,max,abs,sign}=Math
const near=(a,b,e=1e-6)=>a.every((x,k)=>Math.abs(x-b[k])<e),pen=()=>{const g=[],l=[];return {g,l,glow:(a,b,w,kind,r,gg,bb)=>g.push({a,b,w,kind,c:[r,gg,bb]}),lamp:(at,power)=>l.push({at,power})}}
const blade={base:[0,1,0],tip:[0,1,3],body:[0,0,0],hue:[.1,.6,1],eye:[8,2,0],d:8}
test('a blade has a white heart, colour round it and light on the air, and it lights the hand',()=>{const p=pen();drawLight(p,{...blade,time:0,lamp:true,memory:[]})
 assert.deepEqual([...new Set(p.g.map(x=>x.kind))].sort(),[0,9]);const core=p.g.find(x=>x.kind===9),halo=p.g.filter(x=>x.kind===0);assert(halo.every(h=>h.w>core.w*3));assert(core.c[2]>2);assert.equal(p.l.length,1)})
test('a blade at rest burns nearly as bright as one that swings',()=>{const a=pen(),b=pen();drawLight(a,{...blade,time:0});drawLight(b,{...blade,time:0,hot:true});const f=p=>p.g.find(x=>x.kind===9).c[2];assert(f(a)/f(b)>.75)})
test('a swing leaves an arc, a straight flight at 200 m/s leaves none',()=>{
 const run=(swing,fly)=>{const p=pen(),m=[];for(let k=0;k<8;k++){p.g.length=0;const t=k/60,y=swing*k*.3,x=[fly*t,0,0];drawLight(p,{...blade,time:t,hot:true,body:x,base:[x[0],1,0],tip:[x[0]+3*Math.sin(y),1,3*Math.cos(y)],memory:m})}return p.g.filter(x=>x.kind===5).reduce((n,x)=>n+Math.hypot(...x.b.map((v,k)=>v-x.a[k])),0)}
 assert(run(1,0)>10);assert(run(0,200)<1e-6);assert(Math.abs(run(1,200)-run(1,0))<1e-6)})
test('the arc turns with the blade instead of cutting the corner',()=>{const p={a:[0,0,0],z:[0,0,3]},q={a:[0,0,0],z:[3,0,0]},m=between(p,q,.5);assert(Math.abs(Math.hypot(...m.z)-3)<1e-9);assert(near(between(p,q,0).z,p.z)&&near(between(p,q,1).z,q.z))})
test('an old arc is forgotten: after a rest, a step through space or a rewind',()=>{const m=[];remember(m,0,[0,0,0],[0,0,0],[0,0,3]);remember(m,.02,[0,0,0],[0,0,0],[1,0,3]);assert.equal(m.length,2);remember(m,1,[0,0,0],[0,0,0],[0,0,3]);assert.equal(m.length,1);remember(m,.5,[0,0,0],[0,0,0],[0,0,3]);assert.equal(m.length,1);for(let k=0;k<200;k++)remember(m,.5+k/120,[0,0,0],[0,0,0],[0,0,3]);assert(m.length<=KEEP*120+2)})
test('two blades cross where they really are nearest',()=>{const x=meet([-1,0,0],[1,0,0],[0,-1,.2],[0,1,.2]);assert(Math.abs(x.gap-.2)<1e-9);assert(near(x.at,[0,0,.1]));assert(meet([0,0,0],[0,0,1],[0,0,3],[0,0,4]).gap===2)})
test('blades that chatter never flash more than three times a second',()=>{const m={};let up=0,was=0,rising=false;for(let k=0;k<600;k++){const v=flare(m,Math.floor(k/4)%2?1:0,k/120);if(v>was+.2&&!rising){rising=true;up++}if(v<was)rising=rising&&v>.35;was=v}assert(up<=16,`${up} flashes in 5 seconds`);let j=0;const h={};for(let k=0;k<120;k++)j=flare(h,1,k/120);assert(j>.99)})
test('ten blades of one body give no more air light than about three',()=>{const sum=n=>{const p=pen();for(let k=0;k<n;k++)drawLight(p,{...blade,time:0,n});return p.g.filter(x=>x.kind===0).reduce((a,x)=>a+x.c[2],0)};assert(sum(10)/sum(1)<3.3)})
test('only blades of two different bodies make a star, and it burns steady while they press',()=>{const s={},p=pen(),one=[{i:1,base:[-1,1,0],tip:[1,1,0],hue:[1,0,0],size:1},{i:1,base:[0,0,0],tip:[0,2,0],hue:[1,0,0],size:1}];assert.equal(crossings(p,s,one,0).length,0);const two=[one[0],{...one[1],i:2,hue:[0,0,1]}];let last;for(let k=0;k<60;k++)last=crossings(p,s,two,k/60);assert.equal(last.length,1);assert(last[0].k>.95);assert(near(last[0].at,[0,1,0]))})
test('every colour burns equally bright',()=>{for(const c of [[.2,.1,0],[0,.02,.9],[1,1,1]])assert(Math.abs(Math.max(...pure(c))-1)<1e-9)})
test('a body warms up and cools down over a third of a second, however often it strikes',()=>{
  const m={};let last=warm(m,.28,0),most=0,turns=0,way=0
  for(let k=1;k<=600;k++){const t=k/60,want=.28+(floor(t*6)%2?.24:0),h=warm(m,want,t),d=h-last;most=max(most,abs(d));if(abs(d)>1e-6&&sign(d)!==way){turns++;way=sign(d)}last=h}
  assert.ok(most<=.24/.35/60+1e-9,'largest step '+most)
  const n={};warm(n,0,0);let t=0;while(warm(n,.24,t)<.2399&&t<1)t+=1/60;assert.ok(t>.3&&t<.4,'took '+t)
  assert.equal(warm({},.5,9),.5);const far={};warm(far,.1,0);assert.ok(warm(far,.9,50)<=.1+.24/.35*.1+1e-9,'a long pause is no jump')
})
test('the ring of a guard opens and fades, it never pops, and a guard that chatters opens it at most three times a second',()=>{
  const m={};let last=0,most=0,ups=0,rising=false
  for(let k=0;k<=1200;k++){const t=k/120,v=shelter(m,floor(t*8)%2===0,t);most=max(most,abs(v-last));if(v>last+1e-9&&!rising){rising=true;ups++}if(v<last-1e-9)rising=false;last=v}
  assert.ok(most<=1/120/.18+1e-9,'largest step '+most);assert.ok(ups<=31,'opened '+ups+' times in ten seconds')
  const n={};shelter(n,true,0);let t=0;while(shelter(n,true,t)<1&&t<1)t+=1/120;assert.ok(t>.15&&t<.25,'open after '+t)
  const off=t;while(shelter(n,false,t)>0&&t<3)t+=1/120;assert.ok(t-off>.35&&t-off<.6,'gone after '+(t-off))
  assert.equal(shelter({},false,4),0)
})

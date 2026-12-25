// You stay on your piece when the planet comes apart.   node fight/planet/ride.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {game,has,all,place,still,near,len,sub,N,worlds} from './rig.mjs'
import {crack,gone,TURN,WHITE,APART,BACK} from './crack.mjs'
import {carried,cuts,gait,inside,onTop,overEdge,pieceAt,rides,ridden,topOf} from './ride.mjs'
const R=worlds[0].R,Q=(age,mend=null)=>({age,mend,given:0,hole:[0,1,0],out:[0,-1,0]})
const broken=(at,other=[70,130,60])=>{const g=game();place(g,at,other);all(g,[0,-1,0],{after:1});let n=0;while(!(g.broken[0]?.age>TURN-.1)&&n++<120*20)g.step([still,still]);return g}

test('nobody is moved when it breaks: every step is as long as their speed says',()=>{
  const g=broken([0,120,0]);const s=g.s;s.f[1].p=[s.f[1].mass*30,0,0];let was=s.f.map(f=>[...f.x]),far=0;const fly={move:[1,0,0]}
  while(g.broken[0].age<14){g.step([still,fly]);s.f.forEach((f,i)=>{far=Math.max(far,len(sub(f.x,was[i]))-(len(f.v)+4)/120);was[i]=[...f.x]})}
  assert.ok(far<.6,'a step of '+far.toFixed(1)+' m too many');assert.ok(len(s.f[1].v)>5,'and the speed is still there');for(const f of s.f)assert.ok(len(f.x)<1500,'near the town '+f.x)
})
test('the town stays on its piece until it is whole again, and then nothing jumps either',()=>{
  const g=broken([0,120,0]);const s=g.s;let was=s.f.map(f=>[...f.x]),far=0;g.broken[0].age=APART-1;let n=0
  while(g.broken[0]&&n++<120*14){g.step([still,still]);s.f.forEach((f,i)=>{far=Math.max(far,len(sub(f.x,was[i])));was[i]=[...f.x]})}
  assert.equal(g.broken[0],null);assert.ok(far<2,'a jump of '+far)
})
test('the piece takes the eye along, smoothly, and brings it home',()=>{
  const list=q=>[q,null,null],eye=[0,30,0],at=(age,mend)=>ridden(eye,list(Q(age,mend)),worlds);near(len(sub(at(5),eye)),0,1e-9);let was=at(TURN),most=0;for(let t=TURN;t<APART;t+=1/60){const p=at(t);most=Math.max(most,len(sub(p,was)));was=p}
  assert.ok(most*60<700,'m a second '+most*60);assert.ok(len(sub(was,eye))>900,'it did go somewhere');for(let m=0;m<BACK;m+=1/60){const p=at(APART+m,m);assert.ok(len(sub(p,was))*60<3500);was=p}assert.ok(len(sub(was,eye))<30,'home '+len(sub(was,eye)))
  const far=[0,60000,0];near(len(sub(ridden(far,list(Q(40)),worlds),far)),0,1e-9);assert.equal(ridden(eye,null,worlds),eye)
})
test('up and down belongs to one piece, and the edge does not flicker',()=>{
  const q=Q(20),P=cuts(q),top=topOf(q);assert.equal(pieceAt(P,[0,1,0]),top);assert.ok(inside(P,[0,1,0],top)>.02);assert.equal(gait(q,top).turn,0);assert.ok(onTop(q,[0,R,0]));assert.ok(!onTop(q,[0,-R,0]))
  let on=0,off=0;for(let a=0;a<6.28;a+=.1){let d=0;while(d<R*3&&!overEdge(q,R,[Math.cos(a)*d,1.5,Math.sin(a)*d]))d+=20;const c=overEdge(q,R,[Math.cos(a)*d,1.5,Math.sin(a)*d]);if(!c)continue;on++;if(!onTop(q,[c.to[0],c.to[1]+R,c.to[2]],false))off++;assert.ok(d>100,'the edge is '+d+' m from the middle of town')}
  assert.ok(on>50);assert.equal(on,off,'whoever has just left is not back in at once');assert.equal(overEdge(Q(5),R,[4000,2,0]),null)
})
test('above another piece you go where it goes, and it is stone',()=>{
  const q=Q(12),P=cuts(q),top=topOf(q),k=P.findIndex((c,j)=>j!==top&&pieceAt(P,c)===j),n=P[k];const g=gait(q,k),o=rides(q,R),m=n.map(v=>v*R*.72)
  let x=n.map((v,j)=>v*R*1.02+n[j]*g.out*R-o[j]),n0=0;const from=[...x];for(;q.age<20;q.age+=1/120){const c=carried(q,x,R,1/120);assert.ok(c,'it has you');n0+=!!c.n;assert.ok(len(sub(c.x,x))<8,'no jump '+len(sub(c.x,x)));x=c.x}
  assert.ok(len(sub(x,from))>40,'taken along');const deep=n.map((v,j)=>v*R*.97+n[j]*gait(q,k).out*R-rides(q,R)[j]);const c=carried(q,deep,R,1/120);assert.ok(c.n&&len(sub(c.x,deep))>5,'out of the stone')
  assert.equal(carried(q,[0,R*9,0],R,1/120),null)
})
test('over the edge and out into the open: still there, still flying, every number a number',()=>{
  const g=broken([0,300,0],[40,300,0]);const s=g.s;while(g.broken[0].age<16)g.step([still,still]);let n=0;s.f[1].x=[1900,60,0];s.f[1].sea&&(s.f[1].sea.at=[1900,60,0]);const w=[...s.f[1].x]
  for(let i=0;i<120*12;i++){g.step([still,{move:[1,0,0],boost:true}]);assert.ok(s.f.every(f=>f.x.every(Number.isFinite)))}
  assert.ok(has(g,'layer',e=>e.how==='leave').length>=1,'over the edge '+s.f[1].x);assert.ok(len(s.f[1].v)>5)
})

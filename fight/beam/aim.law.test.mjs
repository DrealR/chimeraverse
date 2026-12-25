import test from 'node:test'
import assert from 'node:assert/strict'
import * as A from './aim.law.mjs'
const near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} is not ${b}`),len=a=>Math.hypot(...a),deg=r=>r*180/Math.PI,unit=a=>a.map(v=>v/len(a)),sub=(a,b)=>a.map((v,i)=>v-b[i])
const R=6000,k=A.roundness(R)
test('light that starts for a place on the round sheet comes to that place, 20 m to 3 km off, up and down',()=>{
  for(const D of [20,90,420,1000,3000])for(const h of [-40,0,300])for(const ds of [2.5,6]){
    const x=[10,60,-5],at=[x[0]+D*.6,x[1]+h,x[2]+D*.8],b={from:x,dir:A.starts(x,at,k),head:0};let miss=1e9;const want=len(sub(at,x))*1.03;while(b.head<want+20){const p=A.goes(b,ds,k);miss=Math.min(miss,len(sub(p,at)))}
    assert.ok(miss<ds/2+.9,`${D} m off and ${h} up, in steps of ${ds}: ${miss} m by`)
  }
})
test('and as it is drawn, that way is straight',()=>{
  const x=[0,50,0],b={from:x,dir:unit([.6,.05,.8]),head:0},first=b.dir;while(b.head<3000){const p=A.goes(b,3,k);if(b.head>50)near(deg(A.angle(sub(A.shown(x,p,k),x),first)),0,.03,`${b.head} m`)}
})
test('the dot meets the wall it lies on, the sea, or far air, and never what is behind the body',()=>{
  const eye=[-8,51,0],x=[0,50,0],d=[1,0,0],wall=p=>p[0]>30&&p[0]<34||p[0]>-5&&p[0]<1
  const w=A.meets({eye,d,x,solid:wall});assert.equal(w.hit,'wall');near(w.at[0],30,.05)
  const s=A.meets({eye,d:unit([1,-.2,0]),x,k});assert.equal(s.hit,'sea');near(s.at[1],0,1e-6)
  assert.equal(A.meets({eye,d:unit([1,.01,0]),x,k}).hit,'far');assert.equal(A.meets({eye,d:unit([1,-.004,0]),x,k}).hit,'far','past the edge of a round world there is no sea')
})
test('it flies as fast as it says, never past light, and faster out of hands that fly',()=>{
  for(const v0 of [360,800,1150]){let h=0,t=0;const dt=1e-4;while(h<3000){h+=A.speedAt(v0,h)*dt;t+=dt}near(A.timeTo(v0,3000),t,.004)}
  assert.ok(A.adds(800,900)<A.C);assert.ok(A.adds(800,900)>1100);assert.equal(A.adds(800,-900),800);near(A.timeTo(800,118),118/800,.03);near(A.timeTo(360,118),118/360,.04)
})
test('somebody marked pulls only from close, and a look 5 degrees off is not helped at all',()=>{
  const r=Math.PI/180;assert.equal(A.pull(5*r),0);assert.equal(A.pull(3.3*r),0);assert.equal(A.pull(.9*r),1);assert.ok(A.pull(2*r)>.3&&A.pull(2*r)<.8);assert.equal(A.pull(10*r,{locked:true}),1);assert.equal(A.pull(21*r,{locked:true}),0)
  let h=1;for(let i=0;i<6;i++)h=A.holds(h,.5,1/60);assert.ok(h<.15,'a tenth of a second of turning away and it has let go');for(let i=0;i<30;i++)h=A.holds(h,0,1/60);assert.ok(h>.9)
})
test('hands follow a turning look: a light one within 80 ms, a full one with its weight, and neither swings past',()=>{
  const turning=(w,o)=>{let q={dir:[0,0,-1]};const dt=1/120;let at=0;for(let i=0;i<150;i++){at=w*(i+1)*dt;q=A.swings(q,[Math.sin(at),0,-Math.cos(at)],dt,o.eager,o.most)}return (at-Math.atan2(q.dir[0],-q.dir[2]))/w}
  const thin=turning(2,A.eager({age:2})),full=turning(1,A.eager({age:2,all:true,thick:1})),first=turning(2,A.eager({age:0,all:true,thick:1}))
  assert.ok(thin<.062,`light: ${thin*1e3} ms`);assert.ok(first<.062,`first moment: ${first*1e3} ms`);assert.ok(full>.2&&full<.33,`full: ${full*1e3} ms`)
  let q={dir:[0,0,-1]},o=A.eager({age:2,all:true,thick:1}),most=0;for(let i=0;i<240;i++){q=A.swings(q,[1,0,0],1/120,o.eager,o.most);most=Math.max(most,Math.atan2(q.dir[0],-q.dir[2]))}near(deg(most),90,.4,'no farther than asked')
  q={dir:[0,0,-1]};for(let i=0;i<360;i++)q=A.swings(q,[0,0,1],1/120,o.eager,o.most);near(q.dir[2],1,1e-3,'straight behind is reached too')
})
test('where they will be: light sent there and they come together',()=>{
  const x=[0,50,0],o=[300,80,100],v=[-60,10,220];for(const vx of [[0,0,0],[400,0,300]]){const at=A.leads({x,vx,o,v,pace:800}),d=sub(at,x),D=len(d),T=A.timeTo(A.adds(800,(vx[0]*d[0]+vx[1]*d[1]+vx[2]*d[2])/D),D-2);near(len(sub(at,o.map((q,i)=>q+v[i]*T))),0,.5)}
})

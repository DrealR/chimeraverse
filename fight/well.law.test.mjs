import test from 'node:test'
import assert from 'node:assert/strict'
import {G,C,PRICE,FULL,WELL,weightOf,softOf,heartOf,darkOf,ringOf,lives,openAt,gAt,pullAt,depthOf,clockAt,turnAt,caught,loads,onRay,firstWall,move,begins,holds,STATES,tideAt,swirl} from './well.law.mjs'
const {hypot,abs,sqrt,PI}=Math,len=a=>hypot(...a),near=(a,b,k,m='')=>assert.ok(abs(a-b)<=k,`${m} ${a} is not ${b} ± ${k}`)
const W=(m=1,x={})=>({at:[0,0,0],born:0,life:lives(m),m,...x}),T=1.2
test('the price of a well buys a weight of one, and all your light the heaviest there is',()=>{assert.equal(weightOf(PRICE),1);near(weightOf(FULL),FULL/PRICE,1e-12);assert.equal(weightOf(0),0)})
test('far away it pulls with one over the distance squared, and in the very middle it does not pull at all',()=>{
  near(gAt(2,400)*400*400/(2*G),1,.01);assert.equal(gAt(1,0),0);assert.ok(gAt(1,.01)<5)
  let top=0,at=0;for(let r=.1;r<200;r+=.1){const g=gAt(1,r);if(g>top){top=g;at=r}}near(at,softOf(1)/Math.SQRT2,.11,'hardest at');assert.ok(top>300&&top<900,'hardest '+top)
})
test('twice as heavy pulls twice as hard from far away, on every mass alike',()=>{near(gAt(2,300)/gAt(1,300),2,.02);assert.equal(pullAt([W()],[30,0,0],T)[0]<0,true)})
test('nobody feels a well before its light can have got there',()=>{const w=[W(1)];assert.deepEqual(pullAt(w,[600,0,0],.4),[0,0,0]);assert.ok(len(pullAt(w,[600,0,0],1.2))>0)})
test('it opens and closes without a jump',()=>{const w=W(2);let was=0,most=0;for(let t=0;t<w.life+.1;t+=1/120){const k=openAt(w,t);assert.ok(k>=0&&k<=1);most=Math.max(most,abs(k-was));was=k}assert.ok(most<.09,'biggest step '+most);assert.equal(openAt(w,-1),0);assert.equal(openAt(w,w.life+1),0);assert.equal(openAt(w,1),1)})
test('a stone let go beside it falls through the middle and comes out: energy is kept to one part in a thousand',()=>{
  let x=[40,0,0],v=[0,45,0];const w=[W(1,{life:99,born:-9})],E=()=>.5*len(v)**2-depthOf(1,len(x)),E0=E(),d=1/960;let low=99
  for(let i=0;i<960*4;i++){const a=pullAt(w,x,9);v=v.map((q,k)=>q+a[k]*d/2);x=x.map((q,k)=>q+v[k]*d);const b=pullAt(w,x,9);v=v.map((q,k)=>q+b[k]*d/2);low=Math.min(low,len(x))}
  near(E()/E0,1,1e-3);assert.ok(low>2,'it went round and not through: '+low);assert.ok(len(x)<60)
})
test('light that passes is turned by four times the weight over c squared and the distance, as Einstein has it',()=>{
  for(const [m,b] of [[1,30],[3,60]]){let x=[-3000,b,0],d=[1,0,0];const w=[W(m,{life:99,born:-9})];for(let i=0;i<6000;i++){d=turnAt(w,x,d,1,9);x=x.map((q,k)=>q+d[k])}near(Math.atan2(-d[1],d[0])/(4*G*m/(C*C*b)),1,.06,'turn');near(len(d),1,1e-9)}
})
test('light aimed at the dark goes in, light that passes well outside does not',()=>{
  const m=3,w=[W(m,{life:99,born:-9})],goes=b=>{let x=[-300,b,0],d=[1,0,0];for(let i=0;i<2400;i++){d=turnAt(w,x,d,.25,9);x=x.map((q,k)=>q+d[k]*.25);if(caught(w,x,9))return true}return false}
  assert.equal(goes(0),true);assert.equal(goes(darkOf(m)*.6),true);assert.equal(goes(darkOf(m)*2),false)
})
test('what the lens shows follows from the weight: the dark is small, the ring of light round it is wider and grows with the distance',()=>{
  for(const m of [1,2,FULL/PRICE]){assert.ok(darkOf(m)<ringOf(m,40));near(ringOf(m,80)/ringOf(m,20),2,1e-9);near(darkOf(m)/heartOf(m),2.598,.001)}
  assert.ok(darkOf(1)<1.3&&darkOf(FULL/PRICE)>3.5)
})
test('a clock beside it runs slower, never backwards, and far away it does not care',()=>{
  const w=[W(FULL/PRICE,{life:99,born:-9})],at=r=>clockAt(w,[r,0,0],9);assert.ok(at(2)<.55&&at(2)>=.2);assert.ok(at(4)<at(8)&&at(8)<at(30));assert.ok(at(0)>=.2);near(at(400),1,.01);assert.equal(clockAt([],[0,0,0],1),1)
})
test('holding makes it heavier with your own light, joule for joule, and never more than you have',()=>{
  let J=PRICE;for(let t=0;t<10;t+=1/120)J=loads(J,1/120,FULL);assert.equal(J,FULL);assert.equal(loads(PRICE,1,PRICE),PRICE);near(loads(PRICE,.5,FULL)-PRICE,WELL.rate*.5,1)
  assert.equal(loads(3e7,1,2e7),2e7,'light that was taken from you is not in your hands either')
})
test('the place is on the line you look along, however far from you it is',()=>{
  const eye=[3,4,-9],f=[.6,0,.8],x=[0,0,0];for(const far of [12,40,150]){const p=onRay(eye,f,x,far),q=p.map((v,k)=>v-eye[k]),t=q[0]*f[0]+q[1]*f[1]+q[2]*f[2];near(len(p),far,1e-6);near(len(q.map((v,k)=>v-f[k]*t)),0,1e-6);assert.ok(t>0)}
  assert.ok(onRay([0,0,-60],[0,0,1],[0,30,0],10),'too near for the line to reach: still a place')
})
test('it starts at the first thing you look at, and never inside it',()=>{const wall=p=>p[2]>50;near(firstWall([0,0,0],[0,0,1],wall,160),50,1.01);assert.equal(firstWall([0,0,0],[0,0,-1],wall,160),160)})
test('the stick sends it farther and brings it nearer, and stays between the ends',()=>{
  let r=40;for(let i=0;i<120;i++)r=move(r,1,1/120);assert.ok(r>75&&r<130,'a second out: '+r);for(let i=0;i<1200;i++)r=move(r,1,1/120);assert.equal(r,WELL.far);for(let i=0;i<2400;i++)r=move(r,-1,1/120);assert.equal(r,WELL.near);assert.equal(move(40,0,1),40)
})
test('every press and every state has one next state: a hold opens once, and the same press never opens a second one',()=>{
  const {free,held,spent}=STATES;assert.equal(holds(free,{down:true,asked:true,may:true}),held);assert.equal(holds(free,{down:true,asked:false,may:true}),free);assert.equal(holds(free,{down:true,asked:true,may:false}),free)
  assert.equal(holds(held,{down:true}),held);assert.equal(holds(held,{down:false}),spent);assert.equal(holds(held,{down:true,late:true}),spent);assert.equal(holds(held,{down:true,struck:true}),spent)
  assert.equal(holds(spent,{down:true,asked:true,may:true}),spent);assert.equal(holds(spent,{down:false}),free)
  for(const s of [0,1,2])for(let k=0;k<32;k++){const n=holds(s,{down:!!(k&1),asked:!!(k&2),may:!!(k&4),late:!!(k&8),struck:!!(k&16)});assert.ok(n===0||n===1||n===2);assert.equal(begins(s,n),s===free&&n===held)}
})
test('the sea stands up under it, no higher than the well itself hangs, and lies flat far off',()=>{
  const w={at:[0,20,0],m:3};assert.ok(tideAt(w,0)>2&&tideAt(w,0)<=12);assert.ok(tideAt(w,20)<tideAt(w,0));assert.ok(tideAt(w,300)<.05);assert.ok(tideAt({at:[0,140,0],m:1},0)<1)
})
test('stones are carried round and not only in: the way round is square to the way in and to the axis',()=>{const v=swirl(W(2,{axis:[0,1,0]}),[20,0,0]);near(v[0],0,1e-9);near(v[1],0,1e-9);near(abs(v[2]),sqrt(gAt(2,20)*20),1e-6)})
test('one lump of nothing in, no NaN out',()=>{for(const x of [[0,0,0],[1e-12,0,0],[1e6,0,0]]){const w=[W(3,{life:9,born:-3})];for(const v of [...pullAt(w,x,1),clockAt(w,x,1),...turnAt(w,x,[1,0,0],1,1)])assert.ok(Number.isFinite(v))}})

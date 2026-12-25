// The planet's clock and the numbers of the light, alone. Nothing here needs the game.
import test from 'node:test'
import assert from 'node:assert/strict'
import * as L from './last.law.mjs'
import {crack,tick,gone,pierce,pieces,flown,COLUMNS,VEINS,WHITE,APART,BACK,LIGHT,TURN,WHOLE} from './crack.mjs'
const near=(a,b,e,m='')=>assert.ok(Math.abs(a-b)<=e,`${m} ${a} is not ${b}`)

test('the same age is the same picture, and every number stays between 0 and 1',()=>{
  for(let i=0;i<=800;i++){const q={age:i/10,mend:null},a=crack(q);assert.deepEqual(a,crack({...q}));for(const [k,v] of Object.entries(a))if(k!=='drift')assert.ok(v>=0&&v<=1,k+' '+v+' at '+q.age)}
  for(let i=0;i<=80;i++)for(const [k,v] of Object.entries(crack({age:30,mend:i/10})))if(k!=='drift')assert.ok(v>=0&&v<=1,k+' '+v)
  assert.deepEqual(crack(null),WHOLE);assert.deepEqual(crack({age:0,mend:null}),{...WHOLE,light:0})
})
test('cracks run, then light, then the sea, then the white: never back, and in that order',()=>{
  let was=crack({age:0,mend:null});for(let t=.05;t<WHITE;t+=.05){const c=crack({age:t,mend:null});for(const k of ['web','sea','lift','white'])assert.ok(c[k]>=was[k]-1e-12,k+' ran back at '+t);was=c}
  const at=(k,v)=>{for(let t=0;t<20;t+=.01)if(crack({age:t,mend:null})[k]>=v)return t;return 99};assert.ok(at('web',.5)<at('sea',.5)&&at('sea',.5)<at('white',.5)&&at('white',.5)<WHITE)
  assert.ok(crack({age:TURN,mend:null}).white>.2);near(crack({age:WHITE,mend:null}).white,1,.02)
})
test('no jump anywhere: from one picture to the next nothing moves more than a little',()=>{
  const dt=1/60;let q={age:0,mend:null,given:0},was=crack(q);for(let i=0;i<72*60;i++){const e=tick(q,dt);if(e==='whole')break;const c=crack(q);for(const k in c)if(k!=='drift')assert.ok(Math.abs(c[k]-was[k])<.075,`${k} jumped ${was[k]} to ${c[k]} at ${q.age} ${q.mend}`);was=c}
  for(const k of ['web','lift','sea','white','dark'])near(was[k],0,.03,k)
})
test('it breaks once, comes home by itself after a minute, and sooner with light',()=>{
  const run=(give=0)=>{const q={age:0,mend:null,given:0},out=[];for(let i=0;i<120*90;i++){if(q.age>15&&q.given<give)q.given+=8e6/120;const e=tick(q,1/120);if(e)out.push([e,q.age,q.how]);if(e==='whole')break}return out}
  const a=run(),b=run(LIGHT);assert.deepEqual(a.map(x=>x[0]),['breaks','mends','whole']);near(a[0][1],WHITE,.02);near(a[1][1],APART,.02);near(a[2][1],APART+BACK,.03);assert.equal(a[1][2],'itself');assert.equal(b[1][2],'light');assert.ok(b[1][1]<18);assert.ok(gone({age:30,mend:null})&&!gone({age:5,mend:null})&&!gone({age:62,mend:BACK-.1}))
})
test('the front never runs back, and when() is head() the other way round',()=>{
  let was=0;for(let t=0;t<14;t+=.01){const h=L.head(t);assert.ok(h>=was);was=h}for(const d of [1,40,252,5000,12000,90000])near(L.head(L.when(d)),d,d*1e-9+1e-6);assert.ok(L.when(60)>.1,'time to answer beside you');assert.ok(L.when(12000)<2.6,'and through a planet soon');assert.ok(L.tail(L.LASTS)===0)
})
test('a full body goes through more than one planet, the least through one, and a graze breaks nothing',()=>{
  const full=L.FULL*L.GAIN,R=6000,T=L.worldTakes(2*R,R);assert.ok(full>=3*T&&L.LEAST*L.GAIN>=2*T);assert.ok(!L.breaks(1200,R)&&L.breaks(1600,R));assert.ok(L.worldTakes(1e9,R)<=L.WORLD);assert.ok(L.bodyTakes(full)<full*.13)
})
test('a fall ends slowly',()=>{let h=70,v=0,t=0;while(h>0&&t<30){v=Math.min(v+22/120,L.fallSpeed(h));h-=v/120;t+=1/120}assert.ok(t<9&&v<9,`${t} s, ${v} m/s`)})
test('a line goes into a ball and out of it',()=>{const p=pierce([0,10,0],[0,-1,0],[0,-6000,0],6000);near(p[0],10,1e-6);near(p[1],12010,1e-6);assert.equal(pierce([0,10,0],[0,1,0],[0,-6000,0],6000),null);assert.equal(pierce([0,10,0],[1,0,0],[0,-6000,0],6000),null)})
test('the pieces know their way home',()=>{const P=pieces([0,1,0],[0,-1,0]);assert.equal(P.length,22);for(const [k,d] of P.entries()){near(Math.hypot(...d),1,1e-9);assert.ok(flown({age:0,mend:null},k,d).out<1e-9);assert.ok(flown({age:30,mend:null},k,d).out>.12);assert.ok(flown({age:59,mend:null},k,d).out<.8,'it stays clear of you');assert.ok(flown({age:30,mend:BACK},k,d).out<1e-6)}assert.equal(COLUMNS.length,22);assert.ok(COLUMNS.every(c=>c.at<WHITE)&&VEINS.every(v=>v.p.length===12))})

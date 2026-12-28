import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFalls,AFTER,LONGEST,LIES,SHARE,SIDE,ACTION} from './law.mjs'
const field=(n=4)=>({s:{time:0,f:Array.from({length:n},(_,i)=>({i,x:[i*9,80,0],v:[0,0,0],out:false,within:-1,target:-1}))},tally:Array.from({length:n},()=>({out:null,by:-1})),result:null})
const beat=(g,i,by=-1)=>{g.s.f[i].out=true;g.tally[i]={out:g.s.time,by}}
const fall=(g,dt=1/60)=>{g.s.time+=dt;for(const f of g.s.f)if(f.out){f.v=[0,f.x[1]>1?f.v[1]-9.81*dt:0,0];f.x=[f.x[0],Math.max(1,f.x[1]+f.v[1]*dt),f.x[2]]}}
const whole=y=>Math.sqrt(2*(y-1)/9.81)+LIES+AFTER // what the picture used to stay for, in this test's own gravity
const course=(w,g,{follow=1,busy=false,secs=20,...o}={})=>{const rows=[];for(let n=0;n<secs*60;n++){const i=w.watch(g,{follow,busy,...o});rows.push([g.s.time,i,w.aside]);fall(g)}return rows}
const spell=(rows,k,i)=>{const r=rows.filter(q=>q[k]===i);return r.length?r.at(-1)[0]-r[0][0]:0}
test('Given the one you follow is beaten in the air, When the fall goes on, Then the main picture stays for half of it and the small one shows a quarter more',()=>{
 for(const y of [30,80,160]){const g=field(),w=makeFalls();g.s.f[1].x=[9,y,0];w.watch(g,{follow:1});beat(g,1);const rows=course(w,g),T=Math.min(LONGEST,whole(y)),main=spell(rows,1,1),small=spell(rows,2,1)
  assert.ok(Math.abs(main/T-SHARE)<.13,y+' m: main '+main.toFixed(2)+' of '+T.toFixed(2));assert.ok(Math.abs(small/main-SIDE/SHARE)<.05,'small '+small)
  assert.ok(rows.every(r=>!(r[1]===1&&r[2]===1)),'never the same fall in both');assert.equal(rows.at(-1)[2],-1)}})
test('Given a clash of beams is on the main picture, When somebody else is beaten high up, Then the clash keeps it and the fall is told in the small one from its first moment',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:0,auto:true,busy:true});beat(g,2);const rows=course(w,g,{follow:0,auto:true,busy:true})
 assert.ok(rows.every(r=>r[1]===-1),'the clash was left');assert.equal(rows[0][2],2);assert.ok(spell(rows,2,2)>1);assert.equal(rows.at(-1)[2],-1)
 const h=field(),v=makeFalls();v.watch(h,{follow:0,auto:true,busy:true});beat(h,0);assert.equal(v.watch(h,{follow:0,auto:true,busy:true}),0,'the one you watch is yours to see')})
test('Given the main picture has just come back from a fall, When yet another is beaten elsewhere, Then the action keeps it for a while',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:1,auto:true});beat(g,1);while(w.watch(g,{follow:1,auto:true})>=0)fall(g);const t=g.s.time;beat(g,2);let first=-1
 for(let n=0;n<60*ACTION*2&&first<0;n++){if(n%30===0){g.s.f[3].out=false;g.s.f[3].x=[27,80,0];w.watch(g,{follow:0,auto:true});beat(g,3)}if(w.watch(g,{follow:0,auto:true})>=0)first=g.s.time-t;fall(g)}
 assert.ok(first>=ACTION-.05,'came back after '+first)})
test('Given nobody sits at the screen, When somebody is beaten high up, Then the picture goes to them, and a fall from low down is left alone',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:0,auto:true});beat(g,2,0);assert.equal(w.watch(g,{follow:0,auto:true}),2);assert.equal(w.watch(g,{follow:2,auto:true}),2)
 const h=field(),v=makeFalls();v.watch(h,{follow:0,auto:true});h.s.f[2].x=[0,3,0];beat(h,2);assert.equal(v.watch(h,{follow:0,auto:true}),-1)})
test('Given a person chooses for themselves, When somebody else is beaten, Then the picture is not taken from them, and When they turn away from a fall, Then they are free',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:0});beat(g,2);assert.equal(w.watch(g,{follow:0}),-1)
 beat(g,0);assert.equal(w.watch(g,{follow:0}),0);assert.equal(w.watch(g,{follow:0}),0);assert.equal(w.watch(g,{follow:3}),-1);assert.equal(w.watch(g,{follow:0}),-1)})
test('Given a body that never comes to rest, a new round, or a person who plays, When time goes on, Then nothing holds the picture for ever',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:1});beat(g,1);g.s.f[1].v=[90,0,0];let n=0;while(w.watch(g,{follow:1})>=0&&n<9e3){g.s.time+=1/60;n++}assert.ok(n/60<=LONGEST*SHARE+.1&&n/60>1,'held '+n/60)
 const h=field();assert.equal(w.watch(h,{follow:1}),-1);beat(h,1);assert.equal(w.watch(h,{follow:1,playing:true}),-1)
 const old=field();old.s.time=50;beat(old,2);old.tally[2].out=10;assert.equal(makeFalls().watch(old,{follow:2}),-1)})

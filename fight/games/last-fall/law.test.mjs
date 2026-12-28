import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFalls,AFTER,LONGEST,LIES,STILL} from './law.mjs'
const field=(n=4)=>({s:{time:0,f:Array.from({length:n},(_,i)=>({i,x:[i*9,80,0],v:[0,0,0],out:false,within:-1,target:-1}))},tally:Array.from({length:n},()=>({out:null,by:-1})),result:null})
const beat=(g,i,by=-1)=>{g.s.f[i].out=true;g.tally[i]={out:g.s.time,by}}
const fall=(g,dt=1/60)=>{g.s.time+=dt;for(const f of g.s.f)if(f.out){f.v=[0,f.x[1]>1?f.v[1]-9.81*dt:0,0];f.x=[f.x[0],Math.max(1,f.x[1]+f.v[1]*dt),f.x[2]]}}
test('Given the one you follow is beaten in the air, When the fall takes four seconds, Then the picture stays until the body lies, and then lets go',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:1});beat(g,1);let landed=0,free=0;for(let n=0;n<900&&!free;n++){const i=w.watch(g,{follow:1});if(i<0){free=g.s.time;break}assert.equal(i,1);if(w.landed&&!landed)landed=g.s.time;fall(g)}
 assert.ok(LIES>2*STILL/9.81,"the top of an arc is not the ground");const ground=Math.sqrt(2*79/9.81);assert.ok(landed>=ground&&landed<ground+LIES+.1,'landed '+landed);assert.ok(Math.abs(free-landed-AFTER)<.1)})
test('Given nobody sits at the screen, When somebody is beaten high up, Then the picture goes to them, and a fall from low down is left alone',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:0,auto:true});beat(g,2,0);assert.equal(w.watch(g,{follow:0,auto:true}),2);assert.equal(w.watch(g,{follow:2,auto:true}),2)
 const h=field(),v=makeFalls();v.watch(h,{follow:0,auto:true});h.s.f[2].x=[0,3,0];beat(h,2);assert.equal(v.watch(h,{follow:0,auto:true}),-1)})
test('Given a person chooses for themselves, When somebody else is beaten, Then the picture is not taken from them, and When they turn away from a fall, Then they are free',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:0});beat(g,2);assert.equal(w.watch(g,{follow:0}),-1)
 beat(g,0);assert.equal(w.watch(g,{follow:0}),0);assert.equal(w.watch(g,{follow:0}),0);assert.equal(w.watch(g,{follow:3}),-1);assert.equal(w.watch(g,{follow:0}),-1)})
test('Given a body that never comes to rest, a new round, or a person who plays, When time goes on, Then nothing holds the picture for ever',()=>{
 const g=field(),w=makeFalls();w.watch(g,{follow:1});beat(g,1);g.s.f[1].v=[90,0,0];let n=0;while(w.watch(g,{follow:1})>=0&&n<9e3){g.s.time+=1/60;n++}assert.ok(Math.abs(n/60-LONGEST)<.1)
 const h=field();assert.equal(w.watch(h,{follow:1}),-1);beat(h,1);assert.equal(w.watch(h,{follow:1,playing:true}),-1)
 const old=field();old.s.time=50;beat(old,2);old.tally[2].out=10;assert.equal(makeFalls().watch(old,{follow:2}),-1)})

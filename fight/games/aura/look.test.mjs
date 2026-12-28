import test from 'node:test'
import assert from 'node:assert/strict'
import {makeAura,under,MOST} from './look.mjs'
import {STONES} from './law.mjs'
const X=16,Y=16,Z=16,grid=floor=>({X,Y,Z,cell:2,get:(x,y,z)=>x>=0&&z>=0&&x<X&&z<Z&&y===floor?1:0})
const body=(o={})=>Object.freeze({i:3,x:Object.freeze([1,4,1]),v:Object.freeze([0,0,0]),charge:3e7,size:1,gather:true,...o})
const view=()=>{const seen=[];return {seen,glow:(...a)=>seen.push(a)}}
const run=(a,v,f,secs,o={})=>{let p=0,t=0;for(;t<secs;t+=1/60){a.begin();p=a.add(v,f,{at:f.x,hue:[1,.6,.2],time:t,dt:1/60,grid:grid(0),whole:1,...o})}return p}
test('Given ground below, When a body stands or hangs over it, Then the top of that ground is found, and nothing far down is',()=>{
 assert.equal(under(grid(0),[1,4,1]),2);assert.equal(under(grid(0),[1,28,1]),null);assert.equal(under(grid(9),[1,4,1]),null);assert.equal(under(null&&grid(0)||{X,Y,Z,cell:2,get:()=>0},[1,4,1]),null)})
test('Given a frozen fighter, When the fire is drawn for two seconds, Then nothing in the fight was written, and light and stones are there',()=>{
 const a=makeAura(),v=view(),p=run(a,v,body(),2);assert.ok(p>.7);assert.equal(a.count,1);assert.ok(a.stones>0&&a.stones<=STONES);assert.ok(v.seen.length>0)
 for(const [from,to,wide] of v.seen){assert.deepEqual(from,to);assert.ok(wide<.11,'a mote is a point, never a line')}})
test('Given somebody who does nothing, When a second goes by, Then there is no fire, no light and no stone',()=>{
 const a=makeAura(),v=view();assert.equal(run(a,v,body({gather:false}),1),0);assert.equal(a.count,0);assert.equal(a.stones,0);assert.equal(v.seen.length,0)})
test('Given more bodies than there is room for, When all burn at once, Then the picture takes what fits and goes on',()=>{
 const a=makeAura(),v=view(),many=Array.from({length:MOST+9},(_,i)=>body({i}));for(let t=0;t<1;t+=1/60){a.begin();for(const f of many)a.add(v,f,{at:f.x,hue:[1,1,1],time:t,dt:1/60,grid:grid(0),near:false})}assert.equal(a.count,MOST)})

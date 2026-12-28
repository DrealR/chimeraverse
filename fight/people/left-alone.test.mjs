// What they remember and what they ask, in a small town of its own.
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeFolk,CELL,EVERY} from './law.mjs'
import {LINES,GROUPS,words} from './lines.mjs'
import {WISHES} from './knows.mjs'
function little(){const X=64,Y=16,Z=64,cells=new Uint16Array(X*Y*Z),put=(x,y,z,v=1)=>{cells[x+X*(z+Z*y)]=v}
  for(let x=0;x<X;x++)for(let z=0;z<Z;z++)if(Math.hypot(x-32,z-32)>13)put(x,0,z)
  const homes=[];for(const [a,b] of [[8,8],[48,8],[8,48],[48,48],[28,4],[4,28],[28,54],[54,28]]){for(let y=1;y<9;y++)for(let x=a;x<a+5;x++)for(let z=b;z<b+5;z++)if(y===8||x===a||z===b||x===a+4||z===b+4)put(x,y,z,2);homes.push({who:{},on:3,off:2,cells:[a+2+X*(b+4+Z*3)]})}
  return {grid:{X,Y,Z,cells,get:(x,y,z)=>x>=0&&y>=0&&z>=0&&x<X&&y<Y&&z<Z?cells[x+X*(z+Z*y)]:0},homes,jobs:[{at:[30,2,0],over:[1,0]},{at:[-30,2,0],over:[-1,0]},{at:[0,2,30],over:[0,1]}],key:'little'}}
const world=()=>({time:0,tick:0,events:[],beams:[],dirty:new Set,loose:{n:0,x:[],v:[]},f:[{i:0,x:[0,60,0],v:[0,0,0],face:[0,0,1]},{i:1,x:[9,90,0],v:[0,0,0],face:[0,0,1]}]})
const live=(folk,s,seconds,each)=>{for(let i=0;i<seconds*120;i++){s.tick++;s.time+=1/120;s.events=[];s.dirty.clear();if(each?.(s,i)==='stop')return true;folk.tick(s)}return false}
const say=(s,type,at,more)=>s.events.push({type,tick:s.tick,at,...more}),group=(f)=>f.S.said.filter(q=>q.long).map(q=>LINES[q.k].group)
const land=(f,s,c=f.houses[0].door)=>{s.f[0].x=[f.midX(c),f.street(c)*CELL+2.08,f.midZ(c)];s.f[0].v=[0,0,0]}
const until=(f,s,seconds,ok)=>live(f,s,seconds,()=>ok()?'stop':0)

test('Given somebody who asked for help, When you fly off and another does it, Then they are home and it is said, in every street and not in most',()=>{
 for(let seed=1;seed<=24;seed++){const f=makeFolk({town:little(),seed}),s=world();live(f,s,12);land(f,s);assert.ok(until(f,s,60,()=>f.S.wish?.phase==='open'),'seed '+seed)
  const kind=f.S.wish.kind;s.f[0].x=[0,400,0];const g=[];live(f,s,60,()=>{g.push(...group(f))});assert.equal(f.S.wish,null);assert.ok(g.includes('never-'+kind),'seed '+seed+': '+[...new Set(g)].join(' '))}})

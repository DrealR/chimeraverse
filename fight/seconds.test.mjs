import assert from 'node:assert/strict';import test from 'node:test'
import {books,sum,lend,give,home,held,room,GRAIN,HAND,WALL,LOOSE} from './seconds.mjs'
import * as laws from './seconds-rattle/laws.mjs'
import {cases} from './seconds-rattle/cases.mjs'
const die=n=>()=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)/4294967296}

test('what goes and what stays are what there was, for every pair, and as they were written down before',()=>{
  for(let a=0;a<256;a++)for(let b=0;b<256;b++){assert.equal(laws.moved(a,b)+laws.stays(a,b),a);assert.equal(laws.moved(a,b),cases.moved(a,b));assert.equal(laws.stays(a,b),cases.stays(a,b))}
})
test('one step of a slowed body gives the rest of that step to whoever slowed it',()=>{
  const b=books(3);assert.equal(GRAIN,360);for(let n=0;n<120;n++)assert.equal(lend(b,0,1,2),2)
  assert.equal(b.own[1],-240);assert.equal(held(b,0),240);assert.equal(sum(b),0)
})
test('a hand holds thirty seconds and no more, and what it cannot hold stays with them',()=>{
  const b=books(2);let got=0;for(let n=0;n<HAND;n++)got+=lend(b,0,1,2);assert.equal(got,HAND);assert.equal(held(b,0),HAND);assert.equal(room(b,0),0);assert.equal(b.own[1],-HAND);assert.equal(lend(b,0,1,2),0);assert.equal(sum(b),0)
})
test('given to a wall it runs ahead by just that, and the hand is empty',()=>{
  const b=books(2);for(let n=0;n<900;n++)lend(b,0,1,2);assert.equal(give(b,0,WALL,1e9),1800);assert.equal(b.wall,1800);assert.equal(held(b,0),0);assert.equal(b.own[1],-1800);assert.equal(sum(b),0)
})
test('given to somebody they have it back, and what nobody used goes home to whom it came from',()=>{
  const b=books(4);for(let n=0;n<50;n++){lend(b,0,1,2);lend(b,0,2,1);lend(b,0,LOOSE,3)}
  assert.equal(give(b,0,1,60),60);assert.equal(b.own[1],-40);assert.equal(sum(b),0);home(b,0);assert.equal(held(b,0),0);assert.equal(sum(b),0)
  assert.deepEqual([...b.own,b.loose],[0,0,0,0,0],'the sixty were their own, so everybody is where they were')
  for(let n=0;n<50;n++)lend(b,0,1,2);give(b,0,3,60);home(b,0);assert.deepEqual(b.own,[0,-60,0,60],'and what somebody else got is still away')
})
test('nobody is asked for less than nothing or for half a grain',()=>{
  const b=books(2);for(const n of [-1,.5,NaN,Infinity,256])assert.throws(()=>lend(b,0,1,n),RangeError);assert.throws(()=>lend(b,0,0,1),RangeError,'nobody lends to themselves');assert.equal(sum(b),0)
})
test('ten thousand turns in any order: the sum of seconds is nothing, always',()=>{
  const r=die(77),b=books(6);for(let n=0;n<10000;n++){const i=Math.floor(r()*6),k=r();if(k<.8)lend(b,i,r()<.2?LOOSE:(i+1+Math.floor(r()*5))%6,Math.floor(r()*4));else if(k<.95)give(b,i,r()<.5?WALL:Math.floor(r()*6),Math.floor(r()*500));else home(b,i);assert.equal(sum(b),0);assert.ok(b.hand.every(v=>v>=0&&v<=HAND))}
  assert.ok(b.lent.every(v=>v>=0));for(let i=0;i<6;i++)assert.equal(b.lent.slice(i*7,i*7+7).reduce((n,v)=>n+v,0),b.hand[i],'the hand knows whose they are')
})

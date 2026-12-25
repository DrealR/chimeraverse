import assert from 'node:assert/strict';import test from 'node:test'
import {delays,LONGEST,rowsFor,newest,chosen,borrow,pays,gives,ends,lateIn} from './echo.law.mjs'
import {books,sum,lend,give,home,room,held,GRAIN,HAND,LOOSE} from './seconds.mjs'
import * as laws from './echo-rattle/laws.mjs'
import {cases} from './echo-rattle/cases.mjs'

test('the small rules answer as they were written down before, all 131,072 of them',()=>{for(const k of ['later','means'])for(let a=0;a<256;a++)for(let b=0;b<256;b++)assert.equal(laws[k](a,b),cases[k](a,b),k+' '+a+' '+b)})
test('there are several delays, the shortest first, and the way holds the longest of them',()=>{
  assert.deepEqual([...delays()],[1,3,10]);assert.deepEqual([...delays([10,1,3,3])],[1,3,10],'any order, each once');assert.equal(LONGEST,10)
  for(const bad of [[],[0],[-1],[1.5],[NaN],[61],[1,2,3,4,5,6],'3',null])assert.throws(()=>delays(bad),/delay/i,String(bad))
  assert.ok(rowsFor([1,3,10],40,.5)/40>=10.5+3,'ten seconds, the way back, and room for somebody who is slowed');assert.ok(rowsFor([1,3],40,.5)<rowsFor([1,3,10],40,.5))
})
test('the place on the way is found by halving, and it is the one that counting finds',()=>{
  const T=[];let t=100;for(let i=0;i<560;i++){T.push(t);t-=i%50===7?.6:.025}const slow=x=>{let k=0;while(k<T.length&&T[k]>x)k++;return k}
  for(let x=100.1;x>T.at(-1)-1;x-=.0137)assert.equal(newest(T.length,k=>T[k],x),slow(x));assert.equal(newest(0,()=>0,1),0)
  let n=0;newest(560,k=>{n++;return T[k]},90);assert.ok(n<=10,'looks: '+n)
})
test('a tap is no echo; held down it runs one, three, ten seconds late, and never later than there is a way for',()=>{
  assert.equal(chosen(.1,3),0);assert.equal(chosen(.19,3),0);assert.equal(chosen(.2,3),1);assert.equal(chosen(.5,3),2);assert.equal(chosen(.9,3),3);assert.equal(chosen(60,3),3);assert.equal(chosen(60,2),2);assert.equal(chosen(60,0),0)
})
test('an echo borrows, what it stands for goes home to whose it was, and what is left comes back: the sum is nothing all the time',()=>{
  const b=books(3),zero=()=>{assert.equal(sum(b),0);for(const l of [b.hand,b.late,b.lent,b.owed])assert.ok(l.every(n=>n>=0&&Number.isInteger(n)))}
  for(let k=0;k<8;k++)lend(b,0,1,200);for(let k=0;k<4;k++)lend(b,0,LOOSE,100);zero();assert.equal(held(b,0),2000)
  assert.equal(borrow(b,0,1700),1700);zero();assert.equal(held(b,0),300);assert.equal(lateIn(b,0),1700);assert.equal(room(b,0),HAND-2000,'what the echo holds is still yours to hold')
  assert.equal(pays(b,0,360),360);zero();assert.equal(b.own[1],-1600+360,'home to whom it came from');assert.equal(gives(b,0,2,GRAIN),GRAIN);zero();assert.equal(b.own[2],GRAIN)
  assert.equal(ends(b,0),980);zero();assert.equal(held(b,0),1280);assert.equal(lateIn(b,0),0);assert.equal(give(b,0,2,HAND),1280);zero()
  assert.equal(borrow(b,0,500),0,'an empty hand lends nothing');assert.equal(pays(b,0,3),0);assert.equal(ends(b,0),0);assert.throws(()=>borrow(b,0,1.5),/whole/);assert.throws(()=>pays(b,0,-1),/whole/)
})
test('twenty thousand moves in any order: never a grain more or less',()=>{
  const b=books(4);let n=77;const r=k=>{n=(Math.imul(n,1103515245)+12345)>>>0;return n%k}
  for(let k=0;k<20000;k++){const i=r(4),j=(i+1+r(3))%4;[()=>lend(b,i,r(4)?j:LOOSE,r(256)),()=>give(b,i,j,r(900)),()=>r(40)||home(b,i),()=>borrow(b,i,r(3000)),()=>pays(b,i,r(400)),()=>gives(b,i,j,r(400)),()=>ends(b,i)][r(7)]();assert.equal(sum(b),0);assert.ok(b.hand[i]>=0&&b.late[i]>=0&&b.hand[i]+b.late[i]<=HAND)
    for(let q=0;q<4;q++){assert.equal(b.lent.slice(q*5,q*5+5).reduce((x,y)=>x+y,0),b.hand[q]);assert.equal(b.owed.slice(q*5,q*5+5).reduce((x,y)=>x+y,0),b.late[q])}}
})

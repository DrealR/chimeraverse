import test from 'node:test'
import assert from 'node:assert/strict'
import {make,draw,carve,extra,lift} from './carve.mjs'
const every=(X,Y,Z,f)=>{const n=X*Y*Z;for(let b=0;b<2**n;b++){const t={X,Y,Z,cells:Uint8Array.from({length:n},(_,i)=>b>>i&1)};f(t)}return 2**n}
const same=(a,b)=>a.cells.every((c,i)=>c===b.cells[i])
test('every small thing there is: nothing is ever lost, and carving twice is carving once',()=>{
  let whole=0,all=0;for(const [X,Y,Z] of [[2,2,2],[3,2,2],[2,3,2],[2,2,3],[4,2,2]])all+=every(X,Y,Z,t=>{const b=carve(draw(t));for(let i=0;i<t.cells.length;i++)if(t.cells[i]&&!b.cells[i])assert.fail('lost a cell');if(!same(carve(draw(b)),b))assert.fail('not settled');if(same(t,b))whole++})
  assert.equal(all,256+4096*3+65536);assert.ok(whole>0&&whole<all);console.log('come back exactly',whole,'of',all)
})
test('the drawing from the back never changes the shape',()=>{every(3,2,2,t=>{const d=draw(t);if(!same(carve(d),carve({...d,back:null})))assert.fail()})})
test('a cup comes back full, a bridge does not',()=>{
  const cup=make(5,5,5,(x,y,z)=>y===0||x===0||x===4||z===0||z===4),bridge=make(5,5,5,(x,y)=>y===4||x===0||x===4);assert.equal(extra(cup),3*3*4);assert.equal(extra(bridge),0)
})
test('a drawing that lies takes the thing away there, so the miss can be seen',()=>{const t=make(3,3,3,()=>1),d=draw(t);d.back[0]=0;assert.equal(carve(d).cells.reduce((a,b)=>a+b),27-3)})
test('lifted apart, the layers keep their order, none touches the next, and closed it is the same thing again',()=>{assert.deepEqual(lift(4,0),[0,1,2,3]);const l=lift(6,1);for(let i=1;i<6;i++)assert.ok(l[i]-l[i-1]>1);assert.equal(l[0],0);for(const o of [NaN,-3,undefined])assert.deepEqual(lift(3,o),[0,1,2]);assert.deepEqual(lift(3,9),lift(3,1))})

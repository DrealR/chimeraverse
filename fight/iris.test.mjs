import test from 'node:test'
import assert from 'node:assert/strict'
import {iris,falling,spread,KNEE,ROOM,FULL} from './iris.mjs'
const lamp=(x,power,color=[1,1,1])=>({at:[x,0,0],power,color}),O=[0,0,0]
test('an ordinary light is left alone, and so is a bright one far away',()=>{
  const l=[lamp(8,48,[2.2,.6,.2]),lamp(60,2600,[2,1.4,2.8])];assert.equal(iris(l,O),l);assert.deepEqual(iris([],O),[])
})
test('a burst right at the lens is held, and nothing it was given is changed',()=>{
  const l=[lamp(10,2600,[2,1.4,2.8]),lamp(12,60)],was=structuredClone(l),k=iris(l,O);assert.ok(falling(l,O)>60);assert.ok(falling(k,O)<=KNEE+ROOM);assert.deepEqual(l,was);assert.ok(Math.abs(k[0].power/k[1].power-l[0].power/l[1].power)<1e-9,'all of them by the same share')
})
test('brighter is still brighter, with no step where the lens begins to close',()=>{
  let last=0;for(let p=1;p<4000;p*=1.05){const e=falling(iris([lamp(6,p)],O),O);assert.ok(e>last-1e-9);last=e}const at=e=>falling(iris([lamp(0,e*4)],O),O);assert.ok(at(KNEE+.01)-at(KNEE-.01)<.021)
})
test('a lamp on the lens itself, one with no power and one that is not a number do no harm',()=>{
  for(const l of [[lamp(0,1e9)],[lamp(0,0)],[lamp(NaN,5),lamp(1,9)],[{at:O,power:Infinity,color:[1,1,1]}]])assert.ok(Number.isFinite(falling(iris(l,O),O)))
})
test('a flash that would cover the glass is as thin as it is wide, and a small one is itself',()=>{
  assert.equal(spread(4,40,.5),1);const c=16/(12*.4);assert.ok(Math.abs(spread(16,12,.4)-(FULL/c)**2)<1e-12);assert.ok(spread(20,0,.4)>0&&spread(20,0,.4)<.01)
  let last=2;for(let d=60;d>.1;d*=.9){const k=spread(16,d,.4);assert.ok(k<=last+1e-12&&k>0);last=k}
})

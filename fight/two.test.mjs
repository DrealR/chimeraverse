import test from 'node:test'
import assert from 'node:assert/strict'
import {lay,against,both,nameAt,barOf} from './two.mjs'
test('one picture until two people fly against each other, and one again when they stop',()=>{
  const at=o=>lay({inside:true,second:1,wide:1600,tall:900,...o})
  assert.equal(at({}),'beside');assert.equal(at({second:-1}),'one');assert.equal(at({inside:false}),'one');assert.equal(at({wanted:false}),'one');assert.equal(lay(),'one')
  assert.equal(at({wide:800,tall:1200}),'stacked');assert.equal(at({wide:900,tall:900}),'beside');assert.equal(at({second:NaN}),'one')
})
test('the second picture follows somebody on the other side, the first who came, and never yourself',()=>{
  assert.equal(against([1],0,[0,1]),1);assert.equal(against([],0,[0,1]),-1);assert.equal(against([0],0,[0,1]),-1)
  assert.equal(against([1,2],0,[0,0,0,0,1]),-1,'friends share your picture');assert.equal(against([1,4],0,[0,0,0,0,1]),4);assert.equal(against([-1,7],0,[0,1]),-1,'a body that is not there')
})
test('what is said to one of them stays with that one',()=>{
  for(const t of ['Round 2. Go.','Oro takes it','On to Lantern Reach','Aster wakes'])assert.ok(both(t),t)
  for(const t of ['You have them. Fly down hard and take them with you.','Hold G to fill up.','Your saber is loose!','Camera: runner','Too far. Press again to throw.','Left stick turns the view'])assert.ok(!both(t),t)
  assert.ok(both('You are down',true),'great words are for the whole room')
})
test('the name rides over the head, and waits at the edge they left by',()=>{
  const W=800,H=900;assert.deepEqual(nameAt({x:0,y:0,w:9},W,H),{x:400,y:450,out:false});const l=nameAt({x:-3,y:0,w:9},W,H);assert.deepEqual(l,{x:44,y:450,out:true})
  assert.equal(nameAt({x:.2,y:0,w:-5},W,H).out,true,'behind the lens');for(const H of [200,300,450,1000])for(const y of [-9,-1,0,1,9]){const q=nameAt({x:0,y,w:3},W,H);assert.ok(q.y>=0&&q.y<=H,`${H} ${y} ${q.y}`)}
})
test('the bar is full with whole armour and empty at a third',()=>{assert.ok(barOf(1)>.999);assert.equal(barOf(.34),0);assert.equal(barOf(.1),0);assert.ok(barOf(.67)>.49&&barOf(.67)<.51)})

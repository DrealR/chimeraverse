// The game as anybody opens it: the second controller is Oro, and both sticks give Oro's gift while the twins of the first are out.
import test from 'node:test'
import assert from 'node:assert/strict'
import {people,only,GIFT,JOIN} from './oro.stage.mjs'
import {BESIDE} from './more.mjs'
test('two people, two gifts, at the same moment; and a third controller takes nobody’s body',only,()=>people('',p=>{
  p.hold(3,[],[],[]);p.hold(3,JOIN,[],[]);p.hold(6,[],[],[]);p.hold(3,[],JOIN,[]);p.hold(6,[],[],[]);p.hold(3,[],[],JOIN);p.hold(6,[],[],[])
  assert.deepEqual([p.name(p.body(1)),p.name(p.body(2)),p.body(3)],['Reemy','Oro',-1]);const [me,oro]=[p.body(1),p.body(2)],own=i=>p.g.arena.own(i);p.calm();p.hold(10,[],[],[]);assert.equal(own(oro).name,'Take mine')
  p.hold(4,GIFT,GIFT,[]);assert.ok(own(oro).stage>0,'Oro’s has begun');p.hold(50,[],[],[]);assert.ok(p.s().twins[me].two.every(t=>t.stage===BESIDE),'and the twins are out');assert.equal(p.s().own[oro].stage,2)
  assert.ok(p.been[oro].has(1)&&p.been[oro].has(2),'shown, then done');assert.ok(![...p.said].some(t=>/sleeping/.test(t)),'nobody is told theirs is sleeping: '+[...p.said].join(' / '))
  p.hold(200,[],[],[]);assert.ok(p.s().twins[me].two.every(t=>t.stage===BESIDE),'the twins stay until they are called home')
  // The line at the bottom names the gift of whoever reads it.
  p.calm();const read=[1,2].map(()=>new Set);for(let i=0;i<14;i++){p.hold(60,[],[],[]);p.s().f.forEach(f=>{f.charge=3e7});for(const k of [1,2])for(const h of p.g.padroom.player(k).hints)read[k-1].add(h.word)}
  assert.ok(read[0].has('Two more of you')&&!read[0].has('Take mine'),'the first reads: '+[...read[0]].join(', '));assert.ok(read[1].has('Take mine')&&!read[1].has('Two more of you'),'the second reads: '+[...read[1]].join(', '))
}))

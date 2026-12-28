import test from 'node:test'
import assert from 'node:assert/strict'
import {propose,ballot,decide,statement,OFFERS,ledger,favor} from '../wishes/law.mjs'
const sample={day:4,side:1,seconds:600,rows:[
 [15,8,0,2],[16,0,39,0],[11,0,0,20],[10,2,37,0],[28,0,0,3],[26,0,43,0],
]}
test('only observed trouble becomes a proposal and repeating one reading adds no weight',()=>{
 for(const edit of [
  r=>r.rows[0][1]=NaN,r=>r.rows[1][2]=-1,r=>r.rows[1][2]=601,r=>r.rows[0][0]=6,
  r=>r.rows[1][1]=1.5,r=>r.seconds=0,r=>r.rows.push(r.rows[1]),r=>r.side=2
 ]){
   const copy=structuredClone(sample);edit(copy)
   assert.throws(()=>propose(copy))
 }
 assert.deepEqual(propose({...sample,rows:[]}),[])
 const first=propose(sample)
 assert.deepEqual(first,propose({...sample,rows:sample.rows.slice().reverse()}))
 assert.deepEqual(first.map(p=>p.kind),['beacon','wall','well'])
 assert.deepEqual(first.map(p=>p.who),[26,11,15])
 assert.deepEqual(first.map(p=>p.witnesses),[3,3,2])
 assert.deepEqual(first.map(p=>p.seconds),[119,25,10])
 assert.equal(propose(sample,['wall']).length,2)
})
test('one voice can move, never multiply, and another world cannot decide for you',()=>{
 const a=ledger(sample)
 const pick=(id,kind)=>ballot(a,id,kind)
 for(let j=0;j<100;j++)pick(15,'well')
 assert.deepEqual(decide(a).votes,[0,0,1])
 assert.equal(decide(a).kind,'well')
 pick(15,'wall');pick(26,'well')
 assert.deepEqual(decide(a).votes,[0,1,1])
 assert.equal(decide(a).kind,'wall')
 for(let i=0;i<100;i++)favor(a,'well')
 assert.equal(decide(a).kind,'well')
 assert.deepEqual(decide(a).votes,[0,1,1])
 const empty=ledger(sample)
 favor(empty,'well')
 assert.equal(decide(empty).kind,null)
 assert.throws(()=>pick(0,'well'))
 assert.throws(()=>pick(26,'__proto__'))
 assert.throws(()=>pick('15','beacon'))
 assert.throws(()=>pick(29,'<script>'))
 pick(25,'beacon');pick(26,'beacon')
 assert.deepEqual(decide(a).votes,[2,1,0])
 assert.equal(decide(a).kind,'beacon')
 assert.equal(decide(ledger(sample)).kind,null)
})
test('a stranger’s words are only a short inscription and have no place in the counting',()=>{
 const t='<img onerror="never()">\nmake me a tower'
 const a=ledger(sample)
 const before=JSON.stringify(a)
 assert.equal(statement(t),t.replace('\n',' '))
 assert.ok(statement('x'.repeat(321)).length<=100)
 assert.throws(()=>statement(()=>12))
 assert.equal(JSON.stringify(a),before)
 for(const offer of Object.values(OFFERS))assert.ok(offer.stoneKg>0&&offer.metalKg>0)
})

import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openField} from './play.mjs'

function windows(t) {
  const mail=[],receive=new Map(),seals=[],all=[]
  let ms=0
  const deliver=()=>{
    for(let m; (m=mail.shift());)for(const [id,f] of receive)
      if(m.id!==id&&(!m.to||m.to===id))f(structuredClone(m))
  }
  const advance=(n=10)=>{ms+=n}
  const make=(id,owner=false)=>{
    const p=openField({id,owner,now:()=>ms,
      way:{on:f=>receive.set(id,f),send:m=>mail.push(m),close:()=>receive.delete(id)},
      after:owner?(_,s)=>seals.push(s):undefined})
    all.push(p)
    deliver()
    return p
  }
  const a=make('keeper1',true)
  const arrive=id=>{
    advance(150)
    const b=make(id)
    a.flush()
    deliver()
    assert.ok(b.ready)
    return b
  }
  const turn=(u,v)=>{
    advance()
    for(const p of all.slice(1)){p.tick(p===all[1]?v:null);p.flush()}
    deliver()
    a.tick(u);a.flush();deliver()
  }
  t.after(()=>{for(const p of all.reverse())p.close()})
  return {a,deliver,advance,arrive,turn,seals,mail}
}

test('the next visitor meets the same step while the keeper and another player keep their presses',t=>{
  const {a,arrive,turn,seals,deliver,advance,mail}=windows(t)
  const b=arrive('person2')
  assert.ok(a.take(7));assert.ok(b.take(8))
  for(let i=0;i<6;i++)turn()
  assert.equal(a.seat,7);assert.equal(b.seat,8)
  const c=arrive('person3')
  assert.equal(a.welcoming,false,'no long wait for an active field')
  turn();turn()
  advance(160)
  const at=a.field.n
  mail.push({id:c.id,w:'w'+a.id,k:'hello'})
  deliver()
  assert.equal(a.framing,false,'repeating the ordinary greeting does not hold a frame')
  advance(110)
  c.frame();deliver()
  assert.ok(a.framing)
  turn({power:'beam'},{act:'jump'})
  turn()
  assert.equal(a.field.n,at)
  assert.equal(c.field.n,at)
  assert.ok(c.framed)
  b.seen();deliver()
  assert.ok(a.framing,'another hand cannot acknowledge this picture')
  c.seen();deliver()
  assert.ok(!a.framing)
  for(let j=0;j<5;j++)turn()
  const later=seals.filter(q=>q.n>at)
  assert.deepEqual(later.map(s=>s.hands[0]?.power).filter(Boolean),['beam'])
  assert.deepEqual(later.map(s=>s.hands[1]?.act).filter(Boolean),['jump'])
  c.frame();deliver()
  assert.ok(!a.framing,'the same arrival gets just one wait')
  for(const guest of [b,c]){
    guest.tick()
    assert.equal(a.field.n,guest.field.n)
    assert.equal(a.field.fingerprint(),guest.field.fingerprint())
  }
})

test('a hand can leave during a welcome and a lost reply cannot stop an occupied field',t=>{
  const {a,arrive,turn,deliver,advance}=windows(t)
  assert.ok(a.take(3))
  turn()
  const b=arrive('person2')
  turn();turn()
  advance(110)
  b.frame();deliver()
  assert.ok(a.framing)
  assert.ok(a.release())
  assert.equal(a.framing,false)
  turn()
  assert.equal(a.seat,-1)
  assert.ok(a.take(4))
  turn()
  const c=arrive('person3')
  turn();turn()
  advance(130)
  c.frame();deliver()
  assert.ok(a.framing)
  const n=a.field.n
  advance(101)
  assert.equal(a.framing,false)
  turn()
  assert.equal(a.field.n,n+1)
  assert.equal(a.seat,4)
})

test('only a visitor drawing the agreed step can finish that frame, once and within the time limit',t=>{
  const {a,arrive,turn,advance,deliver,mail}=windows(t)
  const b=arrive('person2')
  turn();turn();turn()
  b.tick()
  advance(150)
  b.frame();deliver()
  assert.equal(a.field.n,b.field.n)
  assert.ok(b.framed)
  advance(80)
  b.showing();deliver()
  advance(25)
  assert.ok(a.framing,'the agreed picture is being drawn')
  mail.push({k:'alive',id:b.id,n:b.field.n,w:'w'+a.id,drawing:true})
  deliver()
  advance(76)
  assert.ok(!a.framing,'a repeated signal cannot keep the field waiting')
  turn()
  assert.equal(a.field.n,b.field.n+1)
})

test('three lenses can ask together and one acknowledgement cannot release the other two',t=>{
  const {a,arrive,turn,advance,deliver,mail}=windows(t)
  const others=['person2','person3','person4'].map(id=>arrive(id))
  for(let i=0;i<4;i++)turn()
  for(const p of others){p.tick();p.frame()}
  deliver()
  assert.ok(a.framing)
  for(const p of others) {
    assert.ok(p.framed)
    assert.equal(a.field.n,p.field.n)
    assert.equal(a.field.fingerprint(),p.field.fingerprint())
  }
  const at=a.field.n
  others[1].seen();others[1].seen()
  others[0].seen();deliver()
  turn()
  assert.equal(a.field.n,at)
  assert.ok(a.framing)
  others[2].seen();deliver()
  assert.ok(!a.framing)
  turn()
  assert.equal(a.field.n,at+1)
  advance(130)
  for(const p of others)mail.push({k:'hello',frame:true,id:p.id,w:'w'+a.id})
  deliver()
  assert.ok(!a.framing)
})

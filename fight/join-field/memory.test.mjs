import test from 'node:test'
import assert from 'node:assert/strict'
import '../first.mjs'
import {press,open} from '../one-world/wire.mjs'
import {newField, readField} from './field.mjs'

const ids = ['north01','east002'], line = ids.map((id,i) => [id,i])
function step(w) {
  const n = w.n+1, hands = [
    n===3 ? {seat:8} : n===400 ? {seat:-1} : {move:[1,0,0],gather:n%150<45},
    n===17 ? {seat:12} : n%97===23 ? {power:'beam'} : {guard:n%121<10,move:[0,1,0]}
  ]
  w.live({n,hands,line})
}

test('a short visit only needs the start and the presses. Nobody sends a coat, an address or the view', () => {
  const a = newField({seed:7})
  for(let i=0;i<51;i++) step(a)
  const c = a.copy()
  assert.ok(c.world.presses && !c.world.rows)
  assert.doesNotMatch(JSON.stringify(c), /charge|armour|grid|camera/)
  const b = readField(structuredClone(c.world), c.sum)
  assert.equal(b.fingerprint(),a.fingerprint())
  assert.notEqual(a.match.s.f[12],b.match.s.f[12])
  for(let i=0;i<18;i++){step(a);step(b)}
  assert.equal(b.fingerprint(),a.fingerprint())
})

test('one packed arrival restores a bolt in flight and the hidden decisions behind it', async () => {
  const a = newField({seed:1})
  for (let i=0;i<500;i++) step(a)
  while (!a.match.a.feel().bolts.length && a.n < 1250) step(a)
  assert.ok(a.match.a.feel().bolts.length,'there is a bolt')
  const {world,sum} = a.copy({packed:true})
  assert.ok(world.rows)
  const bytes = await press(world)
  console.log('field at step',a.n,world.rows.length,'rows',bytes.byteLength,'bytes')
  const b = readField(await open(bytes),sum)
  assert.equal(a.fingerprint(),b.fingerprint())
  for (let i=0;i<144;i++) {
    step(a);step(b)
    if ((i+1)%24===0) assert.equal(b.fingerprint(),a.fingerprint(),'still together at '+a.n)
  }
  assert.ok(b.match.stats[8].reads>0)
  assert.equal(b.seat(ids[1]),12)
  assert.deepEqual(b.match.s.atom, a.match.s.atom)
})

test('a bad arrival is refused and leaves the original fight intact', () => {
  const a = newField({seed:2})
  for (let i=0;i<10;i++) step(a)
  const {world,sum} = a.copy({packed:true}), was = a.fingerprint()
  assert.throws(() => readField({...world,round:0},sum))
  assert.throws(() => readField({...world,n:5000000000},sum))
  assert.throws(() => readField({...world,rows:world.rows.slice(0,3)},sum))
  assert.throws(() => readField(world,(sum+1)>>>0))
  const odd = structuredClone(world)
  odd.rows.find(p=>p.k?.includes('charge')).k[0]='__proto__'
  assert.throws(() => readField(odd,sum))
  assert.equal(a.fingerprint(),was)
})

test('sharing a running watch preserves the very blow on screen and leaves the local name behind',async()=>{
  const {prepare,matchAt}=await import('./field.mjs')
  const g=matchAt(4,2,'OnlyHere')
  assert.equal(g.own,2)
  const share=prepare(g,2)
  for(let n=0;n<157;n++)g.step()
  assert.equal(g.people[2].name,'OnlyHere')
  const x=g.s.f.map(f=>[...f.x,...f.v,f.charge]),t=g.s.tick
  const a=share(),c=a.copy()
  assert.equal(a.match,g)
  assert.equal(a.n,t)
  assert.equal(g.own,-1)
  const bytes=await press(c.world),w=await open(bytes)
  assert.doesNotMatch(JSON.stringify(w,(k,v)=>ArrayBuffer.isView(v)?null:v),/OnlyHere/)
  const b=readField(w,c.sum)
  assert.equal(b.match.own,-1)
  assert.equal(b.match.people[2].name,'Kite')
  assert.deepEqual(b.match.s.f.map(f=>[...f.x,...f.v,f.charge]),x)
  for(let j=0;j<96;j++){
    const u={n:a.n+1,line,hands:[{},j===0?{seat:6}:{}]}
    a.live(u,ids[0]);b.live(u,ids[1])
  }
  assert.equal(a.fingerprint(),b.fingerprint())
})

test('an unplayed watch under five seconds travels only as the seed, age and presses',async()=>{
  const {matchAt,prepare}=await import('./field.mjs')
  const g=matchAt(8,1,'OnlyHere'), start=prepare(g,1)
  for(let i=0;i<45;i++)g.step()
  const a=start()
  for(let i=0;i<25;i++)step(a)
  const {world,sum}=a.copy()
  assert.ok(!world.rows)
  assert.equal(world.watched,45)
  assert.equal(world.presses.length,25)
  assert.equal(world.lines.length,1)
  assert.doesNotMatch(JSON.stringify(world),/OnlyHere|charge|grid|armour|camera/)
  assert.equal(readField(structuredClone(world),sum).fingerprint(),a.fingerprint())
})

test('a previously played watch leaves its private name and personal presses out of a packed arrival',async()=>{
  const {matchAt,prepare}=await import('./field.mjs')
  const g=matchAt(1,1,'QuietLocalName'), start=prepare(g,1)
  g.step({seat:g.own,own:true,move:[1,0,0]})
  for(let n=0;n<15;n++)g.step({guard:true})
  g.step({seat:-1})
  assert.ok(g.tape.length)
  const before=g.s.f.map(f=>[...f.x,...f.v,f.charge])
  const a=start(),{world,sum}=a.copy()
  assert.ok(world.rows)
  assert.doesNotMatch(JSON.stringify(world,(k,v)=>ArrayBuffer.isView(v)?null:v),/QuietLocalName/)
  const b=readField(await open(await press(world)),sum)
  assert.ok(!b.match.people.some(p=>p.own))
  assert.equal(b.match.tape.length,0)
  assert.equal(b.match.own,-1)
  assert.deepEqual(b.match.s.f.map(f=>[...f.x,...f.v,f.charge]),before)
  for(let n=0;n<48;n++){step(a);step(b)}
  assert.equal(a.fingerprint(),b.fingerprint())
})

test('a damaged stroke table stays out of every other fight, even if the copy fails late',async()=>{
  const {cuts}=await import('../games/mind.mjs')
  const a=newField({seed:9})
  step(a)
  const {world,sum}=a.copy({packed:true}), before=structuredClone(cuts)
  const {TABLES}=await import('../one-world/tables.mjs')
  const top=world.rows.find(p=>p.w==='#'+(5+TABLES.indexOf(cuts))) // the fight's own five roots come first (memory.mjs)
  assert.ok(top,'the stroke table travels under its own name')
  const swing=world.rows[top.l[0].r]
  world.rows[swing.l[0].r].l[0]=12345
  assert.throws(()=>readField(world,sum))
  assert.deepEqual(cuts,before)
  assert.equal(a.fingerprint(),sum)
})

test('a full hand-drawn stroke is data, even when its text exceeds a short word',()=>{
  const a=newField({seed:1})
  const stroke=Array.from({length:64},(_,i)=>[i*.12345678,-i*.01987654,i*.012345678])
  a.live({n:1,hands:[{seat:5,stroke}],line})
  const {world,sum}=a.copy({packed:true})
  assert.equal(readField(world,sum).fingerprint(),a.fingerprint())
})

test('the live check covers a distant brick, a borrowed fighter and a return midway through its count',()=>{
  const a=newField({seed:29})
  for(let i=0;i<143;i++)step(a)
  const {world,sum}=a.copy({packed:true})
  const b=readField(structuredClone(world),sum)
  for(let i=0;i<11;i++){step(a);step(b)}
  assert.equal(a.receipt(),b.receipt())
  assert.equal(a.fingerprint(),b.fingerprint())
  const grid=b.match.s.grid.cells
  grid[grid.length-1]^=1
  for(let i=0;i<430;i++){step(a);step(b)}
  assert.equal(a.mark(),b.mark())
  assert.notEqual(a.receipt(),b.receipt())
  grid[grid.length-1]^=1
  const c=readField(structuredClone(world),sum)
  assert.equal(c.seat(ids[1]),12)
  c.match.grow.who[12].level.cut=11
  for(let i=0;i<441;i++)step(c)
  assert.notEqual(a.receipt(),c.receipt())
})

test('a real checksum cannot put an outsider in a public body or rename one of the thirty',()=>{
  const a=newField({seed:2})
  const p=a.match.people[2],f=a.match.s.f[2]
  const refuse=()=>{
    const c=a.copy({packed:true})
    assert.throws(()=>readField(c.world,c.sum),'a new identity cannot be sent as a field copy')
  }
  const name=p.name
  p.name=f.name='Visitor'
  refuse()
  p.name=f.name=name
  p.own=true
  refuse()
  delete p.own
  p.skin='personal'
  refuse()
})

test('a late visitor recognises an exhibition after the hand has let go, without receiving its private tape',async()=>{
  const {matchAt,prepare}=await import('./field.mjs')
  const {circuit}=await import('../games/harbor/circuit.mjs')
  const g=matchAt(4,1,'LocalOnly'),start=prepare(g,1)
  g.step({seat:2,guard:true})
  g.step({seat:-1})
  const a=start()
  const {world,sum}=a.copy()
  const b=readField(world,sum)
  assert.equal(b.match.tape.length,0)
  const take=f=>{
    const cup=circuit({session:null,store:null,at:null})
    cup.begin(f.match,1,0)
    const live=cup.snapshot().exhibition
    for(const fighter of f.match.s.f)if(fighter.i!==12)fighter.out=true
    f.live({n:f.n+1,line,hands:[null,null]})
    const result=cup.step()
    return [live,result.clean]
  }
  const other=take(b)
  assert.deepEqual(take(a),[true,false])
  assert.deepEqual(other,[true,false])
  assert.equal(a.fingerprint(),b.fingerprint())
})

// Compare each small Rattle table with an independent answer for every pair of bytes.
import test from 'node:test'
import {contracts} from './contracts.mjs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const rules=[
  ['fight/games/first-light/seams',()=>import('../fight/games/first-light/seams/laws.mjs'),()=>import('../fight/games/first-light/seams/cases.mjs'),new URL('../fight/games/first-light/seams/src/lib.rt',import.meta.url)],
  ['fight/games/harbor/arches',()=>import('../fight/games/harbor/arches/laws.mjs'),()=>import('../fight/games/harbor/arches/cases.mjs'),new URL('../fight/games/harbor/arches/src/lib.rt',import.meta.url)],
  ['fight/games/harbor/bearing',()=>import('../fight/games/harbor/bearing/laws.mjs'),()=>import('../fight/games/harbor/bearing/cases.mjs'),new URL('../fight/games/harbor/bearing/src/lib.rt',import.meta.url)],
  ['fight/games/moving/flight-room-check',()=>import('../fight/games/moving/flight-room-check/laws.mjs'),()=>import('../fight/games/moving/flight-room-check/cases.mjs'),new URL('../fight/games/moving/flight-room-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/hold-check',()=>import('../fight/games/moving/hold-check/laws.mjs'),()=>import('../fight/games/moving/hold-check/cases.mjs'),new URL('../fight/games/moving/hold-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/pair-check',()=>import('../fight/games/moving/pair-check/laws.mjs'),()=>import('../fight/games/moving/pair-check/cases.mjs'),new URL('../fight/games/moving/pair-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/room-check',()=>import('../fight/games/moving/room-check/laws.mjs'),()=>import('../fight/games/moving/room-check/cases.mjs'),new URL('../fight/games/moving/room-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/side-check',()=>import('../fight/games/moving/side-check/laws.mjs'),()=>import('../fight/games/moving/side-check/cases.mjs'),new URL('../fight/games/moving/side-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/steady-check',()=>import('../fight/games/moving/steady-check/laws.mjs'),()=>import('../fight/games/moving/steady-check/cases.mjs'),new URL('../fight/games/moving/steady-check/src/lib.rt',import.meta.url)],
  ['fight/own-bodies/pace',()=>import('../fight/own-bodies/pace/laws.mjs'),()=>import('../fight/own-bodies/pace/cases.mjs'),new URL('../fight/own-bodies/pace/src/lib.rt',import.meta.url)],
  ['fight/own-bodies/rule',()=>import('../fight/own-bodies/rule/laws.mjs'),()=>import('../fight/own-bodies/rule/cases.mjs'),new URL('../fight/own-bodies/rule/src/lib.rt',import.meta.url)],
  ['fight/games/books/moon-rule',()=>import('../fight/games/books/moon-rule/laws.mjs'),()=>import('../fight/games/books/moon-rule/cases.mjs'),new URL('../fight/games/books/moon-rule/src/lib.rt',import.meta.url)],
  ['fight/black-hole-rattle',()=>import('../fight/black-hole-rattle/laws.mjs'),()=>import('../fight/black-hole-rattle/cases.mjs'),new URL('../fight/black-hole-rattle/src/lib.rt',import.meta.url)],
  ['fight/clearview-rattle',()=>import('../fight/clearview-rattle/laws.mjs'),()=>import('../fight/clearview-rattle/cases.mjs'),new URL('../fight/clearview-rattle/src/lib.rt',import.meta.url)],
  ['fight/hold-rattle',()=>import('../fight/hold-rattle/laws.mjs'),()=>import('../fight/hold-rattle/cases.mjs'),new URL('../fight/hold-rattle/src/lib.rt',import.meta.url)],
  ['fight/mend-rattle',()=>import('../fight/mend-rattle/laws.mjs'),()=>import('../fight/mend-rattle/cases.mjs'),new URL('../fight/mend-rattle/src/lib.rt',import.meta.url)],
  ['fight/size-rattle',()=>import('../fight/size-rattle/laws.mjs'),()=>import('../fight/size-rattle/cases.mjs'),new URL('../fight/size-rattle/src/lib.rt',import.meta.url)],
  ['fight/true-reach-rattle',()=>import('../fight/true-reach-rattle/laws.mjs'),()=>import('../fight/true-reach-rattle/cases.mjs'),new URL('../fight/true-reach-rattle/src/lib.rt',import.meta.url)],
  ['fight/up-always-rattle',()=>import('../fight/up-always-rattle/laws.mjs'),()=>import('../fight/up-always-rattle/cases.mjs'),new URL('../fight/up-always-rattle/src/lib.rt',import.meta.url)],
  ['fight/games/first-rule',()=>import('../fight/games/first-rule/laws.mjs'),()=>import('../fight/games/first-rule/cases.mjs'),new URL('../fight/games/first-rule/src/lib.rt',import.meta.url)],
  ['fight/games/replay-check',()=>import('../fight/games/replay-check/laws.mjs'),()=>import('../fight/games/replay-check/cases.mjs'),new URL('../fight/games/replay-check/src/lib.rt',import.meta.url)],
  ['fight/games/tour-rattle',()=>import('../fight/games/tour-rattle/laws.mjs'),()=>import('../fight/games/tour-rattle/cases.mjs'),new URL('../fight/games/tour-rattle/src/lib.rt',import.meta.url)],
  ['fight/games/harbor/angle-rule',()=>import('../fight/games/harbor/angle-rule/laws.mjs'),()=>import('../fight/games/harbor/angle-rule/cases.mjs'),new URL('../fight/games/harbor/angle-rule/src/lib.rt',import.meta.url)],
  ['fight/games/harbor/boulevard-rule',()=>import('../fight/games/harbor/boulevard-rule/laws.mjs'),()=>import('../fight/games/harbor/boulevard-rule/cases.mjs'),new URL('../fight/games/harbor/boulevard-rule/src/lib.rt',import.meta.url)],
  ['fight/games/harbor/counter-rule',()=>import('../fight/games/harbor/counter-rule/laws.mjs'),()=>import('../fight/games/harbor/counter-rule/cases.mjs'),new URL('../fight/games/harbor/counter-rule/src/lib.rt',import.meta.url)],
  ['fight/games/harbor/hinge-rule',()=>import('../fight/games/harbor/hinge-rule/laws.mjs'),()=>import('../fight/games/harbor/hinge-rule/cases.mjs'),new URL('../fight/games/harbor/hinge-rule/src/lib.rt',import.meta.url)],
  ['fight/games/harbor/pursuit-rule',()=>import('../fight/games/harbor/pursuit-rule/laws.mjs'),()=>import('../fight/games/harbor/pursuit-rule/cases.mjs'),new URL('../fight/games/harbor/pursuit-rule/src/lib.rt',import.meta.url)],
  ['fight/games/harbor/sole-check',()=>import('../fight/games/harbor/sole-check/laws.mjs'),()=>import('../fight/games/harbor/sole-check/cases.mjs'),new URL('../fight/games/harbor/sole-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/flash-check',()=>import('../fight/games/moving/flash-check/laws.mjs'),()=>import('../fight/games/moving/flash-check/cases.mjs'),new URL('../fight/games/moving/flash-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/flight-check',()=>import('../fight/games/moving/flight-check/laws.mjs'),()=>import('../fight/games/moving/flight-check/cases.mjs'),new URL('../fight/games/moving/flight-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/flight-rattle',()=>import('../fight/games/moving/flight-rattle/laws.mjs'),()=>import('../fight/games/moving/flight-rattle/cases.mjs'),new URL('../fight/games/moving/flight-rattle/src/lib.rt',import.meta.url)],
  ['fight/games/moving/gait-check',()=>import('../fight/games/moving/gait-check/laws.mjs'),()=>import('../fight/games/moving/gait-check/cases.mjs'),new URL('../fight/games/moving/gait-check/src/lib.rt',import.meta.url)],
  ['fight/games/moving/rig-check',()=>import('../fight/games/moving/rig-check/laws.mjs'),()=>import('../fight/games/moving/rig-check/cases.mjs'),new URL('../fight/games/moving/rig-check/src/lib.rt',import.meta.url)],
  ['fight/answer-rattle',()=>import('../fight/answer-rattle/laws.mjs'),()=>import('../fight/answer-rattle/cases.mjs'),new URL('../fight/answer-rattle/src/lib.rt',import.meta.url)],
  ['fight/join-field/pad-rattle',()=>import('../fight/join-field/pad-rattle/laws.mjs'),()=>import('../fight/join-field/pad-rattle/cases.mjs'),new URL('../fight/join-field/pad-rattle/src/lib.rt',import.meta.url)],
  ['city/join/rattle',()=>import('../city/join/rattle/laws.mjs'),()=>import('../city/join/rattle/cases.mjs'),new URL('../city/join/rattle/src/lib.rt',import.meta.url)],
  ['fight/air-rattle',()=>import('../fight/air-rattle/laws.mjs'),()=>import('../fight/air-rattle/cases.mjs'),new URL('../fight/air-rattle/src/lib.rt',import.meta.url)],
  ['fight/awaken-rattle',()=>import('../fight/awaken-rattle/laws.mjs'),()=>import('../fight/awaken-rattle/cases.mjs'),new URL('../fight/awaken-rattle/src/lib.rt',import.meta.url)],
  ['fight/beat',()=>import('../fight/beat/laws.mjs'),()=>import('../fight/beat/cases.mjs'),new URL('../fight/beat/src/lib.rt',import.meta.url)],
  ['fight/daylight-rattle',()=>import('../fight/daylight-rattle/laws.mjs'),()=>import('../fight/daylight-rattle/cases.mjs'),new URL('../fight/daylight-rattle/src/lib.rt',import.meta.url)],
  ['fight/force-rattle',()=>import('../fight/force-rattle/laws.mjs'),()=>import('../fight/force-rattle/cases.mjs'),new URL('../fight/force-rattle/src/lib.rt',import.meta.url)],
  ['fight/gift-rattle',()=>import('../fight/gift-rattle/laws.mjs'),()=>import('../fight/gift-rattle/cases.mjs'),new URL('../fight/gift-rattle/src/lib.rt',import.meta.url)],
  ['fight/key',()=>import('../fight/key/laws.mjs'),()=>import('../fight/key/cases.mjs'),new URL('../fight/key/src/lib.rt',import.meta.url)],
  ['fight/pad-rattle',()=>import('../fight/pad-rattle/laws.mjs'),()=>import('../fight/pad-rattle/cases.mjs'),new URL('../fight/pad-rattle/src/lib.rt',import.meta.url)],
  ['fight/people/ask-rattle',()=>import('../fight/people/ask-rattle/laws.mjs'),()=>import('../fight/people/ask-rattle/cases.mjs'),new URL('../fight/people/ask-rattle/src/lib.rt',import.meta.url)],
  ['fight/presence-rattle',()=>import('../fight/presence-rattle/laws.mjs'),()=>import('../fight/presence-rattle/cases.mjs'),new URL('../fight/presence-rattle/src/lib.rt',import.meta.url)],
  ['fight/press-rattle',()=>import('../fight/press-rattle/laws.mjs'),()=>import('../fight/press-rattle/cases.mjs'),new URL('../fight/press-rattle/src/lib.rt',import.meta.url)],
  ['fight/rattle',()=>import('../fight/rattle/laws.mjs'),()=>import('../fight/rattle/cases.mjs'),new URL('../fight/rattle/src/lib.rt',import.meta.url)],
  ['fight/thumb',()=>import('../fight/thumb/laws.mjs'),()=>import('../fight/thumb/cases.mjs'),new URL('../fight/thumb/src/lib.rt',import.meta.url)],
  ['fight/verge-rattle',()=>import('../fight/verge-rattle/laws.mjs'),()=>import('../fight/verge-rattle/cases.mjs'),new URL('../fight/verge-rattle/src/lib.rt',import.meta.url)],
  ['fight/view-rattle',()=>import('../fight/view-rattle/laws.mjs'),()=>import('../fight/view-rattle/cases.mjs'),new URL('../fight/view-rattle/src/lib.rt',import.meta.url)],
  ['fight/wake-rattle',()=>import('../fight/wake-rattle/laws.mjs'),()=>import('../fight/wake-rattle/cases.mjs'),new URL('../fight/wake-rattle/src/lib.rt',import.meta.url)],
  ['matter/matter-rattle',()=>import('../matter/matter-rattle/laws.mjs'),()=>import('../matter/matter-rattle/cases.mjs'),new URL('../matter/matter-rattle/src/lib.rt',import.meta.url)],
  ['matter/shard-rattle',()=>import('../matter/shard-rattle/laws.mjs'),()=>import('../matter/shard-rattle/cases.mjs'),new URL('../matter/shard-rattle/src/lib.rt',import.meta.url)]
]
test('every Rattle source in the game has a replay',()=>{
  const found=[]
  function visit(here,prefix=''){
    for(const e of readdirSync(here,{withFileTypes:true})){
      if(e.name.startsWith('.')||e.name==='node_modules')continue
      const path=prefix+e.name
      if(e.isDirectory())visit(join(here,e.name),path+'/')
      else if(path.endsWith('/src/lib.rt'))found.push(path.slice(0,-'/src/lib.rt'.length))
    }
  }
  visit(fileURLToPath(new URL('../',import.meta.url)))
  assert.deepEqual(found.sort(),rules.map(([name])=>name).sort())
})
for(const [name,table,answers,source] of rules){
  test(name+' agrees on every pair of bytes and its source fingerprint matches',async()=>{
    const {sourceId,...laws}=await table(),{cases}=await answers()
    const checks=contracts(readFileSync(source,'utf8'))
    assert.deepEqual(Object.keys(checks).sort(),Object.keys(laws).sort())
    const touched=new Set()
    assert.equal(sourceId,createHash('sha256').update(readFileSync(source)).digest('hex'),name)
    assert.ok(Object.keys(cases).length)
    assert.deepEqual(Object.keys(laws).sort(),Object.keys(cases).sort())
    for(const rule of Object.keys(cases))for(let a=0;a<256;a++)for(let b=0;b<256;b++){
      const got=laws[rule](a,b),want=cases[rule](a,b)
      if(got!==checks[rule].answer(a,b))assert.fail(`${rule}(${a}, ${b}) disagrees with the written body`)
      if(got!==want)assert.fail(`${rule}(${a}, ${b}) said ${got}, expected ${want}`)
      if(!Number.isInteger(got)||got<0||got>255)assert.fail(rule+' left the range of a byte')
      for(const clause of checks[rule]){
        const ok=clause.check(a,b,got)
        if(ok===false)assert.fail(`${rule}(${a}, ${b}) broke ${clause.name} with ${got}`)
        if(ok===true)touched.add(clause)
      }
    }
    for(const clause of Object.values(checks).flat())assert.ok(touched.has(clause),clause.name+' never applied')
  })
}
// What a wall is made of is written once, in the words of the graphics card. The law the game asks is made from that text.
for(const [name,builder,source] of [
  ['matter',()=>import('../matter/matter.build.mjs'),new URL('../matter/matter.law.mjs',import.meta.url)],
  ['form',()=>import('../matter/form.build.mjs'),new URL('../matter/form.law.mjs',import.meta.url)]
])test(`the ${name} law is the same text the picture is drawn with, word for word`,async()=>{
  const {twin}=await builder()
  assert.equal(readFileSync(source,'utf8'),twin())
})

test('an independent statement can catch the same mistake in both sets of answers',()=>{
  const source='#[total]\npub fn beat(x: u8, y: u8) -> u8\n    ensures first { x ≡ 0 → y < 2 → result ≡ 15 }\n{\n    if y < 2 { 15 } else { 3 }\n}'
  const rule=contracts(source).beat,[law]=rule
  assert.equal(rule.answer(0,1),15)
  assert.equal(rule.answer(0,2),3)
  assert.equal(law.check(0,1,15),true)
  assert.equal(law.check(0,1,14),false)
  assert.equal(law.check(0,2,14),null)
  for(const miss of ['z ≡ 15','x + 3 + 4 ≡ 15','result > 15','result ≡ 300','result ≡ 1; stop()']){
    assert.throws(()=>contracts(source.replace('result ≡ 15',miss)))
  }
  assert.throws(()=>contracts(source.split('\n')[0]))
  assert.throws(()=>contracts(source.replace('y < 2 →','result ≡ 15 →')))
  assert.throws(()=>contracts(source.replace('ensures','ensure')))
  assert.throws(()=>contracts(source+' trailing'))
  const partial=contracts(source.replace('x ≡ 0 → y < 2 → result ≡ 15','result ≤ 255')).beat
  assert.equal(partial[0].check(244,36,0),true)
  assert.equal(partial.answer(244,36),3)
})

test('the reader of the written rules knows its words, and stops at everything else',()=>{
  const rule=text=>contracts('#[total]\npub fn beat(x: u8, y: u8) -> u8\n    ensures bound { result ≤ 255 }\n{\n'+text+'\n}').beat.answer
  assert.equal(rule('let odd: bool = x % 2 == 1; let half = x / 2; if odd && y != 0 || half >= 100 { half * 2 } else if (x & 4) != 0 { 4 } else { y - y }')(7,1),6)
  assert.equal(rule('let half = x / 2; if x > 200 || half < 3 { 9 } else { half }')(201,0),9)
  assert.equal(rule('2 + x * 3 & 6')(4,0),6);assert.equal(rule('let big = x > 9; if !big { 1 } else { 2 }')(9,0),1)
  assert.equal(rule('if y > 0 && x / y > 1 { 1 } else { 0 }')(8,0),0)
  // too big for a byte, below nothing, and divided by nothing
  assert.throws(()=>rule('x + y')(200,100));assert.throws(()=>rule('x - y')(1,2));assert.throws(()=>rule('x / y')(1,0));assert.throws(()=>rule('x % y')(1,0))
  // a number where a yes or no belongs and the other way round, a missing branch, a word nobody said, two in a row, too many words
  for(const miss of ['!x','if x { 1 } else { 2 }','x == 1','let a: bool = 3; x','if x > 1 { 1 }','{ x }','z','let a = 1 a','if 1 < x < 9 { 1 } else { 0 }','x y','x ^ y','result'])assert.throws(()=>rule(miss),undefined,miss)
  const says=text=>contracts('#[total]\npub fn beat(x: u8, y: u8) -> u8\n    ensures it { '+text+' }\n{\n    if (x & 2) == 2 { 5 } else { 0 }\n}').beat[0]
  assert.equal(says('(x & 2) ≡ 2 → result ≡ 5').check(3,0,5),true);assert.equal(says('(x & 2) ≡ 2 → result ≡ 5').check(3,0,4),false);assert.equal(says('(x & 2) ≡ 2 → result ≡ 5').check(1,0,4),null)
  assert.equal(says('x > 3 → y ≥ 2 → result ≤ 5').check(4,2,6),false);assert.equal(says('x > 3 → y ≥ 2 → result ≤ 5').check(3,2,6),null);assert.equal(says('x > 3 → y ≥ 2 → result ≤ 5').check(4,1,6),null)
  assert.throws(()=>says('x > 3 → result ≥ 1'))
})

test('a grouped choice shares the same guard and rejects malformed clauses',()=>{
  const source=`/* a note
   about this rule */
#[total]
pub fn pick(x: u8, y: u8) -> u8
    ensures first { x ≠ 0 ∧ (y ≡ 1 ∨ y ≡ 3) → result ≡ 1 }
{
    if x != 0 && (y == 1 || y == 3) { 1 } else { 0 }
}`
  const rule=contracts(source).pick,[law]=rule
  let hits=0
  for(let x=0;x<=255;x++)for(let y=0;y<=255;y++){
    const target=x!==0&&(y===1||y===3)
    assert.equal(rule.answer(x,y),+target)
    assert.equal(law.check(x,y,1),target?true:null)
    assert.equal(law.check(x,y,0),target?false:null)
    if(target)hits++
  }
  assert.equal(hits,510)
  for(const bad of [
    source.replace('(y ≡ 1 ∨ y ≡ 3)','y ≡ 1 ∨ y ≡ 3'),
    source.replace('y ≡ 3','unknown ≡ 3'),
    source.replace('result ≡ 1','result ≠ 0'),
    source.replace('x ≠ 0','result ≠ 0'),
    source.replace('a note','/* nested */'),
    source.replace('rule */','rule')
  ])assert.throws(()=>contracts(bad))
})

test('a side draw counts whole intervals before multiplying',()=>{
  const read=part=>contracts('#[total]\npub fn side(x: u8, y: u8) -> u8\n    ensures space { x ≤ '+part+' → result ≡ 1 }\n{\n    if x <= y / 5 * 3 { 1 } else { 0 }\n}').side
  const gate=read('y / 5 * 3')[0]
  assert.equal(gate.check(13,24,1),null)
  assert.equal(gate.check(12,24,1),true)
  assert.equal(gate.check(12,24,0),false)
  for(const bad of ['y / 0','y / 256','y / 1 * 2','y / 2 * 0','result / 5','z / 5','y / 5.0','y / 5 + 3'])assert.throws(()=>read(bad))
})

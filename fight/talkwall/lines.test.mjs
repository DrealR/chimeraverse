import test from 'node:test'
import assert from 'node:assert/strict'
import {NAMES} from '../people/law.mjs'
import {FOLK} from '../folk.mjs'
import {words,script,shape,allKinds} from './lines.mjs'
const town=[...NAMES,...Object.values(FOLK).map(f=>f.name)]
const leap={kind:'leap',who:'Reemy',by:0,tick:300}
const say=(name,kind='tell',story=leap)=>words({name},story,kind)
test('each of the named neighbours and fighters has a separately written voice',()=>{
  assert.deepEqual(new Set(Object.keys(script)),new Set(town))
  for(const kind of ['tell','wonder','worry','joke','stand','peace']){
    const rows=town.map(n=>say(n,kind))
    assert.equal(new Set(rows.map(shape)).size,town.length,kind)
    for(const text of rows){
      assert.ok(text&&text.length<=64,text)
      assert.doesNotMatch(text,/[@#*{}]|undefined|\d{2}/)
      if(kind==='tell')assert.match(text,/Reemy/)
    }
  }
  assert.equal(say('Nobody'),null)
})
test('a storm, a rescue and every other moment can be told simply, without a number tacked on',()=>{
  assert.ok(allKinds.length>15)
  for(const kind of allKinds){
    const story={kind,who:'Dandelion',other:'Oatcake',speed:112}
    for(const name of town){
      for(const role of ['tell','joke','stand','peace','wonder','worry']){
        const s=say(name,role,story)
        assert.ok(s&&s.length<=64,JSON.stringify({name,kind,role,s}))
        assert.doesNotMatch(s,/[@#*{}]|undefined|\s[.?!]|\s\s/)
      }
    }
  }
  assert.equal(say('Wick','tell',{kind:'made up'}),null)
})
test('the same sentence dressed in other stops and capitals is still a repeat',()=>{
  assert.equal(shape('Up, up!'),shape('UP… up.'))
  assert.equal(shape('Reemy’s leap'),shape("Reemy's leap"))
})
import {replies,specific} from './answers.mjs'
test('an answer belongs to its writer and its event, and does not supply another name',()=>{
  assert.deepEqual(Object.keys(replies).sort(),[...allKinds].sort())
  const said=new Set()
  for(const kind of allKinds)for(const [name,reply] of Object.entries(replies[kind])){
    assert.ok(script[name],name)
    const text=specific(reply,{who:'Dandelion',other:'Oatcake'})
    assert.doesNotMatch(text,/[~%]|undefined/)
    assert.ok(text.length<=64,text)
    assert.ok(!said.has(shape(text)),text)
    said.add(shape(text))
  }
  assert.ok(said.size>150)
})
test('even a joker can put a joke away when a wall falls',()=>{
  for(const name of town)assert.ok(say(name,'care',{kind:'topple'}),name)
})
test('even out of sight every neighbour can ask the person who actually saw it',()=>{
  const asked=new Set()
  for(const name of town){
    const line=say(name,'ask')
    assert.ok(line&&line.length<=64,name)
    assert.doesNotMatch(line,/I saw|I watched|I looked|undefined|[~#@%]/)
    assert.ok(!asked.has(shape(line)),line)
    asked.add(shape(line))
  }
})

import {pickUp} from './answers.mjs'
test('the replies to a particular idea belong to a different named voice and are short enough for the glass',()=>{
  const used=new Set(),directions=new Set()
  for(const [kind,set] of Object.entries(replies))for(const [speaker,parent] of Object.entries(set))for(const name of town){
    const next=pickUp({name},{cue:parent.text})
    if(!next)continue
    assert.notEqual(name,speaker)
    const text=specific(next,{who:'Dandelion',other:'Oatcake'})
    assert.ok(text.length<=64,text)
    assert.doesNotMatch(text,/undefined|[~%]|  /)
    assert.ok(!used.has(shape(text)),text)
    used.add(shape(text));directions.add(kind)
  }
  assert.deepEqual([...directions].sort(),[...allKinds].sort())
  assert.ok(used.size>=180)
})

test('every writer also has one short question about a particular moment',()=>{
  for(const kind of allKinds){
    const heard=new Set()
    for(const name of town){
      const q=say(name,'after',{kind,who:'Reemy',other:'Cricket'})
      assert.ok(q.endsWith('?')&&q.length<=64,q)
      assert.doesNotMatch(q,/[~#@%]|undefined|  /)
      assert.ok(!heard.has(shape(q)),q)
      heard.add(shape(q))
    }
  }
})

test('the same eye sounds different when someone is safe, a wall falls, a flier passes or a bout begins',()=>{
  const set=new Set()
  for(const name of town){
    for(const [kind,cut] of [
      ['leap',/(?:Reemy)(?:’s jump| jumped| jumps)/i],
      ['topple',/a wall tips over|a wall tipped over|the falling wall/i],
      ['rescue',/Reemy brings Fennel back safe|Reemy got Fennel to safety|Reemy saving Fennel/i],
      ['record',/Reemy sets a new mark here|Reemy flew faster this time|Reemy’s new flight mark/i],
      ['bout',/Reemy enters a bout|Reemy joined a bout|Reemy’s bout/i]
    ]){
      const line=say(name,'tell',{kind,who:'Reemy',other:'Fennel'})
      assert.match(line,cut)
      const voice=shape(line.replace(cut,''))
      assert.ok(voice&&!set.has(voice),name+' • '+kind+' • '+line)
      set.add(voice)
    }
  }
  assert.ok(set.size>=300)
})

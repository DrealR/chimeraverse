// A name or a new deed can hide the same way into a thought. Take them
// out before listening for the first word. Include questions and apologies.
import test from 'node:test'
import assert from 'node:assert/strict'
import {script} from './voices.mjs'

const bank=Object.values(script)
const parts=['tell','relief','danger','flight','contest','wonder','worry','joke','stand','peace','care','ask','after']
test('the voices have different rhythms even when every neighbour is making the same sort of remark',t=>{
  const flat=[]
  for(const part of parts){
    const starts=new Map()
    for(const voice of bank){
      const head=voice[part].toLowerCase().match(/[a-z]+(?:’[a-z]+)?/)[0]
      starts.set(head,(starts.get(head)??0)+1)
    }
    const [word,n]=[...starts].sort((a,b)=>b[1]-a[1])[0]
    t.diagnostic(part+' • '+starts.size+' first words • '+n+' start with '+word)
    // Be particularly generous to first-person apologies. The person
    // taking back an objection needs to own their words.
    if(starts.size<30||n>bank.length/(part==='peace'?4:6))flat.push(part)
  }
  assert.deepEqual(flat,[])
})

import {replies,pickUp} from './answers.mjs'
test('even the little answers to a particular thought have many different beginnings',t=>{
  const answers=Object.values(replies).flatMap(r=>Object.values(r))
  const echoes=answers.flatMap(a=>Object.keys(script).map(name=>pickUp({name},{cue:a.text})).filter(Boolean))
  for(const lot of [answers,echoes]){
    const heads=new Map()
    for(const {text} of lot){
      const head=text.toLowerCase().match(/[a-z]+(?:’[a-z]+)?/)[0]
      heads.set(head,(heads.get(head)??0)+1)
    }
    const most=Math.max(...heads.values())
    t.diagnostic(lot.length+' answers, '+heads.size+' ways in, most frequent '+most)
    assert.ok(heads.size*3>=lot.length&&most*10<=lot.length)
  }
})

import {chooseLine} from './conversation.mjs'
import {words,shape} from './lines.mjs'

test('two neighbours hearing the same objection have different reasons to disagree',()=>{
  const q={topics:[],used:[],seed:2}
  function answer(name){
    const w={id:'p3',name,eye:[-5,4,-24]}
    const t={id:1,story:{kind:'hit',who:'Reemy'},eyes:[],
      lines:[{id:8,role:'tell',author:'p1',name:'Quill'},{id:9,role:'worry',author:'p2',name:'Pebble',saw:true}],
      heard:[{id:w.id,name,source:'p2',from:'Pebble',line:9,spoke:361,heard:365}]}
    const {line}=chooseLine(q,t,{voices:[w],tick:743,time:743/120})
    assert.equal(line.role,'differ')
    assert.equal(line.to,'Pebble')
    assert.equal(line.saw,false)
    return line.text
  }
  assert.notEqual(answer('Linden'),answer('Tumbler'))
  for(const kind of ['hit','splash','sonic','touch','leap','beam','bout','tear','takeoff']){
    const different=new Set()
    for(const name of Object.keys(script)){
      const line=words({name},{kind},'differ')
      assert.ok(line&&line.length<=64,line)
      assert.doesNotMatch(line,/undefined|[@#*~%]/)
      different.add(shape(line))
    }
    assert.equal(different.size,bank.length)
  }
})

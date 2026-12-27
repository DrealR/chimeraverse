import test from 'node:test'
import assert from 'node:assert/strict'
import {listen} from '../talk.mjs'
import {marks} from '../flesh/sculpt.mjs'
import {drawWords} from './light.mjs'
import {ROOTS,readWords,spoken} from './words.mjs'
import {street,advance} from './road.mjs'
import {gap} from './paths.mjs'
import {makeVoice} from './voice.mjs'

const ink=(book,options={})=>{
  const lines=[]
  drawWords({glow:(...v)=>lines.push(v)},book,{eye:[-24,70,0],lag:1,...options})
  return lines
}
test('the first brushstroke starts at the animated lips, with the resting mouth close in the law',()=>{
  const a=street()
  a.step([{say:'wind push'}])
  const q=a.s.say.air[0],f=a.s.f[0]
  assert.ok(Math.abs(q.x[1]-f.x[1]-1.28)<.083)
  const at=[-17.2,71.23,.21],puppets=[{kind:'aster',size:1,head:{at,q:[0,0,0,1]}}]
  const lip=marks('aster').mouth.map((v,i)=>v+at[i])
  const lines=ink(a.s.say,{puppets})
  assert.ok(lines.some(l=>gap(l[0],lip)<.005))
})
test('a close neighbour cannot accidentally snuff a harmless word at peace',()=>{
  const a=street({climb:{}}),s=a.s
  s.f[0].x=[0,70,0];s.f[1].x=[6,70,0]
  advance(a,64,i=>[{say:i?null:'fire hold',aim:[1,0,0]},{}])
  assert.ok(s.say.air.length===1)
  assert.equal(s.f[1].chips.length,0)
})
test('a single curl still has enough line to read on a small screen',()=>{
  const a=street()
  advance(a,30,i=>i?null:[{say:'wind push'}])
  const lines=ink(a.s.say,{phone:true})
  assert.ok(lines.filter(x=>x[3]===4||x[3]===6).length>=31)
})
test('a first discovery keeps a trace of gold in calm air',()=>{
  const a=street()
  advance(a,22,i=>i?null:[{say:'sound push'}])
  const gold=ink(a.s.say,{calm:true}).filter(([, , , ,r,g,b])=>r>g&&g>b*1.4)
  assert.ok(gold.length>0)
})
test('a fan opens its new strokes gradually and keeps the same amount of light',()=>{
  const a=street()
  advance(a,28,i=>i?null:[{say:'water split wide'}])
  const bright=()=>ink(a.s.say).reduce((n,[,,,k,r,g,b])=>n+(r+g+b),0)
  const before=bright()
  advance(a,5)
  assert.equal(a.s.say.air.length,3)
  assert.ok(bright()<=1.5*before)
  advance(a,16)
  assert.ok(bright()>before)
})
test('a question, a social answer, and a ceasefire all keep their light',()=>{
  for(const line of ['nope','no thanks','yes','hold your fire','hold the fire please','can the wind push me?','what is light','never mind','please do not carry the fire','I am afraid of growing dark','no quiero agua','ne pousse pas le vent','不要火','いや','stop','thanks','sure','ok']){
    assert.equal(spoken(line,listen(line)),null,line)
  }
})
test('polite requests, a seed growing in three languages and a sound in an unfamiliar script',()=>{
  for(const [line,key] of [['water please','water'],['agua por favor','water'],['de l’eau, s’il vous plaît','water'],
    ['que crezca la semilla','seed grow'],['fais pousser la graine','seed grow'],['育て種','seed grow'],
    ['chama a água','water call'],['llama al fuego','fire call'],['agua suave','water soft']]){
    assert.equal(spoken(line,listen(line))?.key,key,line)
  }
  for(const raw of ['蘭','ἔαρ','किरण','ぶるん'])assert.ok(readWords(raw)?.tiny,raw)
  for(const root of ROOTS)assert.equal(readWords(root+' hold')?.key,root+' hold')
})
test('an unknown breath earns a complete example and an invitation to say no',()=>{
  const a=street(),s=a.s,notes=[]
  s.minds[1]=true
  const voice=makeVoice({ask:()=>{},note:w=>notes.push(w)})
  voice.send('fruma',listen('fruma'),{s,me:0})
  voice.hear({type:'word',part:'speak',tiny:true,key:'breath',energy:8000,by:0},0,s)
  assert.match(notes.at(-1),/it means [a-z]+ [a-z]+.*no/i)
})

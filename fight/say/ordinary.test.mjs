import test from 'node:test'
import assert from 'node:assert/strict'
import {listen} from '../talk.mjs'
import {readWords,spoken} from './words.mjs'
import {makeVoice} from './voice.mjs'
import {street,advance} from './road.mjs'

const quiet=lines=>{
  for(const text of lines)assert.equal(spoken(text,listen(text)),null,text)
}
const shape=(lines,key)=>{
  for(const text of lines)assert.equal(spoken(text,listen(text))?.key,key,text)
}
test('greetings, thanks and goodbyes in seven languages keep the light in your mouth',()=>{
  quiet(['hey','thank you','bye','hola','gracias','adiós','ola','olá','oi','obrigada','obrigado',
    'bonjour','salut','merci','au revoir','hallo','danke','tschüss','ja','oui','sim','sí',
    'こんにちは','ありがとう','はい','おやすみ','你好！','謝謝','谢谢','再见','在吗'])
})
test('the water in Wednesday and the fire in a description of fireworks stay in the line',()=>{
  quiet(['水曜日','今日は水曜日です','火曜日','花火を見た','風景がきれい','風邪','これは水です',
    '今天的风很大','我喜欢火','这是水','你喜欢水吗','水是什么','想知道怎样推水','我看见风和火','火车','水果'])
})
test('reporting or admiring a saying is different from asking for one',()=>{
  quiet(['I like wind and water','I love fire hold','My favourite is water split wide',
    'He said “water split”','she said fire push','the stone fell apart','the wind grows slowly',
    'the wind will grow','fire went out a long time ago','that fire is sharp','you can push the stone',
    'je vois le feu grandir','vi crecer la semilla','vejo a semente crescer','ich sehe die Saat wachsen',
    'I want to hear fire and water','he asked me to mend the fire','Oro wrote "time hold"'])
})
test('a quote of another command cannot spend through an old movement or a named order',()=>{
  const a=street(),s=a.s,orders=[]
  const v=makeVoice({note:()=>{},ask:o=>orders.push(o)})
  for(const line of ['He said “light mend”','I saw her mend the light','he asked me to mend the fire','"fire mend"',"'fire mend'",'he told me “fire together”']){
    const m=listen(line)
    assert.equal(v.order(line,m,true,'Oro'),null,line)
    if(m.kind==='move')assert.ok(v.send(line,m,{s,me:0}),line)
    assert.equal(orders.length,0)
  }
  assert.deepEqual(v.order('fix the wall',listen('fix the wall')),listen('fix the wall').act)
})
test('a wall of water is a veil in every tongue',()=>{
  shape(['Make a wall of water','Protect me with water','Un muro de agua','Protege-me com água',
    'Quero uma parede de água','Fais un mur d’eau','Eine Mauer aus Wasser','水の壁を作って','请用水造一堵墙'],'water hide')
})
test('a little light is a soft word, even without an eight-word grammar lesson',()=>{
  shape(['a little light, please','please give me a little light','Make a little light','dame un poco de luz',
    'dá-me um pouco de luz','fais-moi un peu de lumière','Gib mir ein wenig Licht','Ein wenig Licht, bitte',
    '少し光をください','请给我一点光','給我一點光'],'light soft')
  shape(['Give me some water','donne-moi de l’eau','水をください','请给我水'],'water')
})
test('ordinary speech still reaches the real mouth, and the first honest unfamiliar sound still curls',()=>{
  const a=street()
  const s=a.s
  for(const text of ['gracias','merci','水曜日','I like wind and water','He said “water split”']){
    advance(a,1,()=>[{say:text}])
    assert.equal(s.total.paid,0,text)
  }
  const e=advance(a,1,()=>[{say:'Gib mir ein wenig Licht'}])
  assert.equal(e.at(-1)?.key,'light soft')
  assert.equal(e.at(-1)?.energy,793600)
  for(const text of ['frumali','蘭','किरी','Μοίρα','жарок','しろる'])assert.ok(readWords(text)?.tiny,text)
})

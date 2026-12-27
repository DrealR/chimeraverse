import test from 'node:test'
import assert from 'node:assert/strict'
import {listen} from '../talk.mjs'
import {readWords,spoken} from './words.mjs'

test('an ordinary request has the same shape in different tongues',()=>{
  for(const line of [
    'Please push them away with a wide gust of wind!',
    'Empújalos con un viento ancho.',
    'Pousse avec un large souffle de vent.',
    'Empurre com um vento largo.',
    'Schiebe mit einem breiten Wind.',
    '風で広く押して','用宽阔的风推开他们','WIND push, wide wide'
  ])assert.equal(spoken(line,listen(line))?.key,'wind push wide',line)
})
test('a second root changes the shape, and marks keep their meaning in any order',()=>{
  for(const line of ['water and stone, grow wide and slow','la piedra con el agua crece despacio y ancha','a água e a pedra crescem devagar e largas']){
    const form=readWords(line)
    assert.ok(form,line)
    assert.deepEqual([form.root,form.second].sort(),['stone','water'])
    assert.deepEqual(form.marks,['slow','wide'])
    assert.equal(form.verb,'grow')
    assert.equal(readWords(form.key).key,form.key)
  }
})
test('the whole vocabulary survives the street, including sound, time and mend',()=>{
  const results=new Set()
  for(const r of 'fire water stone wind light dark sound time thread seed'.split(' ')){
    for(const v of 'push hold grow split carry hide mend call'.split(' ')){
      for(let mask=0;mask<64;mask++){
        const marks='soft sharp slow wide many last'.split(' ').filter((_,i)=>mask&(1<<i))
        const text=[r,v,...marks].join(' ')
        const q=spoken(text,listen(text))
        assert.equal(q?.key,text)
        results.add(q.key)
      }
    }
  }
  assert.equal(results.size,5120)
})
test('an unknown word has a small honest shape, a question or refusal has none',()=>{
  const q=readWords('flúmma')
  assert.ok(q.tiny&&q.unknown==='flumma')
  for(const text of [2,undefined,{},'','   ','!!!','💭','F'.repeat(401),'no','no fire','do not push fire','don’t push me with wind','never ever light','where is the fire','¿agua?','warum wind','ne pousse pas le vent','não fogo','不用火','<img>','@someone','/other'])
    assert.equal(readWords(text),null,String(text))
})
test('the old controls and places are still theirs',()=>{
  for(const text of ['let go','say why','call','guard','gather light','hide chat','come here','slam down','take us to Bell Deep','Lend me your light','fire together','mend','charge up','step back','who are you','my path','push harder','what does sound do?','sound','beam','why is light slow','time room','close chat','play','watch','go','stop','turn sound off']){
    assert.equal(spoken(text,listen(text)),null,text)
  }
  assert.equal(spoken('/say sound',listen('/say sound'))?.root,'sound')
  assert.equal(spoken('fire hold',listen('fire hold'))?.key,'fire hold')
})

test('a wish, a polite noun and a little rain can be spoken without knowing the eight verbs',()=>{
  const examples=[
    ['Let there be light','light'],['I want a little fire please','fire soft'],
    ['Please make it rain','water'],['A gust of wind, please','wind'],
    ['Je veux de la lumière','light'],['De la lumière, s’il vous plaît','light'],
    ['Por favor, quiero un poco de luz','light soft'],['Que haya luz','light'],['Necesito agua','water'],
    ['Quero luz','light'],['Es werde Licht','light'],['Ein Windstoß, bitte','wind'],
    ['一阵风','wind'],['光あれ','light']
  ]
  for(const [line,key] of examples)assert.equal(spoken(line,listen(line))?.key,key,line)
})
test('a shield or veil in a request has the power to hide you from a beam',()=>{
  for(const line of ['Make a shield of water','a water veil','Fais une barrière d’eau','ocúltame con agua','Cria uma barreira de água','Schütze mich mit Wasser','水の盾を作って','请用水挡住']){
    assert.equal(spoken(line,listen(line))?.key,'water hide',line)
  }
})
test('observations, second thoughts, negated wishes and questions still leave the air alone',()=>{
  for(const line of ['I hope the light lasts','I said let there be light','is a wall of water a good idea?','I do not need water','not a little fire','Je ne veux plus de lumière','no necesito agua','nunca quero luz','não quero luz','ich möchte kein Licht','请不要让水挡住','光はいらない','a gust of wind went past','charge up','please shield me','guard me','the light is nice','thank you for the light']){
    assert.equal(spoken(line,listen(line)),null,line)
  }
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {welcome,lesson} from './page.mjs'

// Supply the browser's default action after keydown only if the button
// allowed it. A held Enter can generate a click on every key repeat.
function key(b,p,repeat,code='Enter'){
  const e=new Event('keydown',{cancelable:true})
  Object.assign(e,{code,key:code==='Space'?' ':code,repeat})
  if(b.dispatchEvent(e))p.click(b)
}
const all=e=>[...(e.tag==='button'?[e]:[]),...e.children.flatMap(all)]
test('one physical Enter buys at most one breath and releases every other button normally',()=>{
  const p=openPage({search:'?open',audio:false}),sent=[]
  try{
    const send=t=>sent.push(t)
    const wind=welcome(send)
    key(wind,p,false)
    for(let i=0;i<18;i++)key(wind,p,true)
    assert.deepEqual(sent,['Wind push'])
    let sheet
    const speaker={charge:8e6}
    lesson({put:v=>{sheet=v},send,speaker:()=>speaker})
    const find=t=>all(sheet).find(b=>b.textContent===t)
    key(find('Push'),p,false)
    assert.ok(find('Hold'))
    key(find('Hold'),p,true)
    assert.ok(find('Hold'))
    const speak=find('Speak')
    key(speak,p,false)
    key(speak,p,true)
    key(speak,p,true,'Space')
    key(speak,p,false)
    assert.deepEqual(sent,['Wind push','say wind hold','say wind hold'])
  }finally{p.close()}
})
test('Word help leaves focus on a free, visible button instead of a draft or a paid example',()=>{
  const p=openPage({search:'?open',audio:false,touch:true}),line=p.get('line'),sent=[]
  try{
    line.value='wind push'
    welcome(t=>sent.push(t),()=>{p.doc.activeElement=line})
    const help=p.get('tries').children[2]
    help.focus=()=>{p.doc.activeElement=help}
    const outside=all(p.get('talk')).find(b=>b.textContent==='Word help')
    p.click(outside)
    assert.ok(p.doc.activeElement===help,'a held key must not send the draft')
    key(help,p,true)
    assert.deepEqual(sent,['Word help'])
    assert.equal(line.value,'wind push')
  }finally{p.close()}
})

// In the browser the last column was empty. The pad walk had supplied
// the geometry of the wide Speak button, but the button lacked its class.
test('only the paid action fills two places, leaving the last place over Word help free to decline',()=>{
  const p=openPage({search:'?open',audio:false}),sent=[]
  try{
    const f={charge:18e6}
    let leaf
    lesson({put:n=>{leaf=n},send:k=>sent.push(k),speaker:()=>f})
    const keys=all(leaf)
    const wide=keys.filter(b=>b.className==='say-speak')
    assert.equal(wide.length,1)
    assert.ok(wide[0]===keys.at(-2))
    assert.equal(wide[0].textContent,'Speak')
    assert.equal(keys.at(-1).textContent,'Let it fade')
    const hit=k=>p.click(keys.find(b=>b.textContent===k))
    hit('Push')
    hit('Wide')
    assert.deepEqual(sent,[])
    p.click(wide[0])
    assert.deepEqual(sent,['say wind hold wide'])
    hit('Let it fade')
    assert.deepEqual(sent,['say wind hold wide','let it fade'])
  }finally{p.close()}
})

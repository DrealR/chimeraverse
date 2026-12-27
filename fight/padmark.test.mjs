import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {markOf,asksOf,KEYS,TOUCH} from './padmark.mjs'
import {MOVES,say} from './padmap.mjs'
test('every move has the sign the map gives it, on both kinds of controller, and where it really came from comes first',()=>{
  for(const m of MOVES.slice(1).filter(m=>m.name&&say(m.id)))for(const kind of ['play','box'])assert.equal(markOf(m.id,kind).text,say(m.id,kind),m.id)
  assert.equal(markOf('boost','play').text,'L3');assert.equal(markOf('step','play').text,'L2 + ✕');assert.equal(markOf('step','play',[4,0]).text,'L1 + ✕');assert.equal(markOf('charge','play').text,'L2');assert.equal(markOf('beam','box').text,'RB');assert.equal(markOf('step','play',[10]).text,'L3');assert.equal(markOf('no such move','play'),null)
})
test('keys and fingers have their own signs, and a move without one says so instead of guessing',()=>{
  assert.equal(markOf('beam','keys').text,'1');assert.equal(markOf('beam','touch').text,'Beam');assert.equal(markOf('lock','keys'),null);assert.equal(markOf('boost','touch'),null)
  for(const id of [...Object.keys(KEYS),...Object.keys(TOUCH)])assert.ok(MOVES.some(m=>m?.id===id),id)
})
const here=existsSync(new URL('./index.html',import.meta.url))
test('the touch signs are the words on the buttons, and the keys are the ones written under them',{skip:!here&&'it needs the fight around it'},()=>{
  const html=readFileSync(new URL('./index.html',import.meta.url),'utf8'),on={};for(const [,w,k] of html.matchAll(/<button data-do="[a-z]+"[^>]*>([^<]+)(?:<small>([^<]*)<\/small>)?/g))on[w]=k??''
  for(const [id,w] of Object.entries(TOUCH))if(w!=='Flick'){assert.ok(w in on,w);if(on[w])assert.equal(KEYS[id],on[w],id)}
})
test('what keys ask of the body has the same names',()=>{
  const o={move:[0,0,0],boost:false,guard:false,gather:false,pull:false,push:false,bear:false,stroke:null,power:null,act:null};assert.deepEqual(asksOf(o),[])
  for(const [more,id] of [[{guard:true},'guard'],[{gather:true},'charge'],[{power:'beam'},'beam'],[{power:'hurl'},'hurl'],[{stroke:[[0,0,0]]},'quick'],[{act:'mend'},'mend'],[{small:true},'small'],[{big:true},'big'],[{myself:true},'myself'],[{grab:true},'grab'],[{move:[0,1,0]},'rise'],[{boost:true},'boost']])assert.deepEqual(asksOf({...o,...more}),[id])
})

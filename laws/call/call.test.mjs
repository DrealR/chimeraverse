import {test} from 'node:test'
import A from 'node:assert/strict'
import {call} from './call.mjs'
const N=['chai','mei','ra','aster','sparrow']
test('every way people call somebody works',()=>{for(const [t,who,say] of [['/aster beam','aster','beam'],['@Chai guard me','chai','guard me'],['Oh aster, crack the sky','aster','crack the sky'],['hey MEI fly up','mei','fly up'],['Ra: help','ra','help'],['¡Oye, Sparrow! pelea','sparrow','pelea'],['aster','aster','']])A.deepEqual(call(t,N),{who,say},t)})
test('talking about somebody is not calling them',()=>{for(const t of ['the aster is strong','I like chai tea','ran away','beam','/asters beam','mail chai at home'])A.equal(call(t,N).who,null,t)})
test('what is not a call goes through whole, for your own Chimera',()=>A.deepEqual(call('  spin and strike ',N),{who:null,say:'spin and strike'}))
test('names in any writing work, and nothing breaks it',()=>{A.deepEqual(call('/龍 飛べ',['龍']),{who:'龍',say:'飛べ'});for(const t of [null,undefined,'','/','@','x'.repeat(1e5)])A.equal(call(t,N).who,null);A.equal(call('/a.b go',['a.b']).who,'a.b')})

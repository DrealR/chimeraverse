import test from 'node:test'
import assert from 'node:assert/strict'
import {WORDS} from '../../reins.mjs'
import {games} from '../games.mjs'
import {PATIENCE,callBack} from './home.mjs'
import {showLoose} from './loose.mjs'

test('a pilot may request the first blade under pressure, but has no say over a human',()=>{
  assert.equal(PATIENCE,3)
  for(let mask=0;mask<1024;mask++){
    const [human,out,ongoing,armed,open,blade,owned,free,old,can]=Array.from({length:10},(_,i)=>!!(mask&1<<i))
    const t={kind:blade?'saber':'hand',age:old?3:3-1/120,n:0,owner:owned?0:1,by:free?-1:1}
    const f={i:0,out,arms:{calls:ongoing?0:-1}}
    const d={things:[t],may:(p,a)=>p===f&&a===t&&can,wants:()=>open,armed:()=>armed}
    const normal=ongoing||!armed&&open
    const extra=blade&&owned&&free&&old&&can&&!armed
    assert.equal(callBack(d,f,human?0:-1),human||out?false:normal?true:extra?0:false,String(mask))
  }
})
test('a dark hilt on the ground has metal, no light, and no hot core',()=>{
  const light=[],metal=[],view={glow:(...a)=>light.push(a),cube:(...a)=>metal.push(a)}
  const t={x:[2,0,3],d:[1,0,0],lit:false,from:2},copy=structuredClone(t)
  showLoose(view,t,()=>assert.fail('asked for light'))
  assert.deepEqual(t,copy)
  assert.equal(light.length,0)
  assert.equal(metal.length,4)
  assert.ok(metal.every(q=>q[9]===0&&q[0]>=2&&q[0]<2.25))
  showLoose(view,{...t,lit:true},()=>[.8,.6,.1])
  assert.equal(light.length,2)
  assert.equal(metal.length,4)
  assert.ok(light.every(q=>Math.abs(q[1][0]-3.95)<1e-6))
})
const play=powers=>games({seed:4,many:30,town:'lantern',place:4,show:true,own:{name:'Reemy'},routing:1,contest:2,mediumRevision:1,walls:2,powers})
test('both earlier editions stay selectable, and a duel never opts into the field',()=>{
  for(const e of [0,1,2])assert.equal(play(e).powers,e)
  assert.equal(play(3).powers,0)
  assert.equal(games({many:2,show:true,powers:2}).powers,0)
})

test('the sustained free-camera message names both return keys and keeps the touch action',()=>{
  for(const say of [WORDS.free,WORDS.freeWatch]){
    assert.match(say(false),/Y or 7/)
    assert.match(say(true),/Press Come back/)
  }
  assert.match(WORDS.free(false),/hurt/)
})

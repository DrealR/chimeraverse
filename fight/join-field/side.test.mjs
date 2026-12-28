import test from 'node:test'
import assert from 'node:assert/strict'
import * as law from './law.mjs'
import {hands,lasting,pack,unpack} from '../one-world/words.mjs'

const line=[['north01',0],['south02',1],['shore03',2]]
const crew=()=>new Map([['north01',{i:0,until:0}]])
const cast=()=>[1,2,1,2,1,3].map((side,i)=>({i,side,x:[[0,11,10,4,6,3][i],0,0],out:false}))
const play=(places,f,hands,order=line)=>law.assign(places,{n:6,line:order,hands},f,12)

test('with and against are single presses. Zero, fractional and faraway names cannot pick sides',()=>{
  for(const v of [1,-1,30,-30]){
    const h={seat:4,fieldSide:v}
    assert.deepEqual(hands(h),h)
    assert.deepEqual(lasting(h),{})
    assert.deepEqual(unpack(pack([{hands:[h],words:[]}]),1)[0].hands,[h])
  }
  for(const v of [0,NaN,Infinity,1.5,'2',-31,31,[],{}])assert.deepEqual(hands({fieldSide:v}),{})
})
test('both offers use the live sides, spare the taken and fallen, and prefer a valid fighter already in sight',()=>{
  const f=cast(),places=crew()
  assert.equal(law.friendSeat(1,f,places),4)
  assert.equal(law.friendSeat(-1,f,places),5)
  assert.equal(law.friendSeat(1,f,places,2),2)
  assert.equal(law.friendSeat(-1,f,places,2),5)
  places.set('shore03',{i:4,until:80})
  assert.equal(law.friendSeat(1,f,places),2)
  f[2].side=9
  assert.equal(law.friendSeat(1,f,places),-1,'a lone hand cannot give away somebody’s allegiance')
  f[5].out=true
  assert.equal(law.friendSeat(-1,f,places),3)
  assert.equal(law.friendSeat(0,f,places),-1)
})
test('two late hands competing for one wing stay with the right friend or keep watching',()=>{
  for(const order of [line,line.toReversed()]){
    const places=crew(),f=cast(),before=structuredClone(f)
    const asks=[{},{seat:4,fieldSide:1},{seat:4,fieldSide:1}]
    assert.deepEqual([...play(places,f,asks,order)],[[0,{}],[4,{}],[2,{}]])
    assert.deepEqual(f,before,'never rewrite a bond')
    const only=crew()
    f[2].out=true
    assert.deepEqual([...play(only,f,asks,order).keys()],[0,4])
    assert.equal(only.has('shore03'),false)
  }
})
test('a change of team is checked when the keeper seals the step, never by rewriting the fighter',()=>{
  const places=crew(),f=cast()
  f[4].side=9
  assert.deepEqual([...play(places,f,[{},{seat:4,fieldSide:1},{seat:2,fieldSide:-1}]).keys()],[0,2,5])
  assert.equal(f[2].side,f[0].side)
  assert.notEqual(f[5].side,f[0].side)
})
test('a goodbye, fall, quiet line, new round or replacement on that very step cannot leave a false offer',()=>{
  for(const owner of [null,{seat:-1},{}]){
    const places=crew(),f=cast()
    if(owner&&owner.seat===undefined)f[0].out=true
    play(places,f,[owner,{seat:4,fieldSide:1}])
    assert.ok(!places.has('south02'))
  }
  const f=cast(),places=crew()
  play(places,f,[{},{seat:4,fieldSide:1,fieldRound:11}])
  assert.ok(!places.has('south02'))
  play(places,f,[{seat:-1},{seat:0},{seat:4,fieldSide:1}])
  assert.ok(!places.has('shore03'))
})

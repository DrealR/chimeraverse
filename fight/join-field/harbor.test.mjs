import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {games} from '../games/games.mjs'
import {matchAt,prepare,newField,readField} from './field.mjs'
import {riseTogether} from '../games/harbor/footwork.mjs'
import {readDraw} from '../games/harbor/read-draw.mjs'
import {wallTurns} from '../games/harbor/wall-turn.mjs'
import {navigator} from '../games/harbor/outlet.mjs'
import {told} from '../kept.mjs'
import {worlds} from '../voyage.mjs'

const current={routing:1,contest:2,walls:2,mediumRevision:1}
const line=[['keeper1',0],['visitor1',1]]
test('an invitation to this build starts with the four actual districts, walls, gravity and braced beams',()=>{
  for(const [i,key] of ['spark','lantern','bell','breakwater'].entries()){
    const a=matchAt(4,i+1)
    assert.deepEqual([a.routing,a.contest,a.walls,a.medium?.key,a.s.grid.town],[1,2,2,key,key])
  }
})
test('a live page, even with a private understudy, hands on its actual arena rules',()=>{
  const a=games({seed:4,...current,show:true,own:{name:'Home Name'},town:'lantern',place:worlds[1].seed})
  const share=prepare(a,2)
  for(let i=0;i<32;i++)a.step()
  const f=share()
  for(const packed of [true,false]){
    const {world,sum}=f.copy({packed}),b=readField(structuredClone(world),sum)
    assert.equal(b.match.medium.key,'lantern')
    assert.deepEqual([b.match.routing,b.match.contest,b.match.walls],[1,2,2])
    assert.equal(sum,b.fingerprint())
  }
})
test('no Breakwater plan may steer a borrowed body, even during a clear run at a target',()=>{
  const g=games({seed:1,...current,show:true})
  const seats=new Map(g.s.f.map(f=>[f.i,{move:[.67,-.12,.31],boost:false}]))
  for(let k=0;k<210;k++){
    g.step(null,seats)
    for(const [i,p] of seats){
      assert.deepEqual(g.hands[i].move,p.move,'fighter '+i+' at '+g.s.tick)
      assert.equal(g.hands[i].choice,undefined)
    }
  }
})
test('the rising, wall, lane and beam readers keep their own decisions between steps',()=>{
  for(const read of [riseTogether(),wallTurns(()=>0,8),navigator(1/120),readDraw([],()=>0,8,1,x=>x)])
    assert.ok(told(read)?.some(({held,set})=>held.length+set.length>0),read.name)
  const f=newField(),g=f.match
  const all=told(g.step)[0].held
  assert.ok(all.includes(g.grow))
  assert.ok(all.includes(g.stats)||all.some(p=>p?.stats===g.stats))
})
test('walls, the time under water and flight out of dead ends remember which stick is mine',()=>{
  const rise=riseTogether(),g=games({seed:7,...current,show:true}),s=g.s,i=12
  const me=new Map([[i,{}]])
  const u=s.f.map(()=>({move:[0,0,0]}))
  s.f[i].x[1]=-4
  for(let n=0;n<=160;n++){s.time=n/120;rise(s,u,me)}
  assert.deepEqual(u[i],{move:[0,0,0]})
  rise(s,u,-1)
  assert.deepEqual(u[i],{move:[0,0,0]},'thinking again starts a fresh dive')
})
test('the shot, sky, fall director and private scoreboard stay out of an arrival',()=>{
  const a=newField()
  a.live({n:1,line,hands:[{},{}]})
  const sum=a.fingerprint()
  for(const k of ['flight','fieldLight','bell','broadcast','scene','port','highlights','travel','onScreen','final'])
    a.match[k]={mark:'private picture',f:()=>{throw Error('no lens')}}
  assert.equal(a.fingerprint(),sum)
  const c=a.copy({packed:true})
  assert.doesNotMatch(JSON.stringify(c.world.rows,(k,v)=>ArrayBuffer.isView(v)?null:v),/private picture/)
  assert.equal(readField(c.world,c.sum).fingerprint(),sum)
})

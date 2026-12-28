import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {ready} from '../blood/bridge.mjs'
import {games} from '../games/games.mjs'
import {prepare,readField} from './field.mjs'
import {press,open} from '../one-world/wire.mjs'

const rules={routing:1,contest:2,mediumRevision:1,walls:2,powers:2,town:'lantern',place:9}
const line=[['keeper1',0],['friend2',1]]
test('the guest joins at 600 with a loose blade and shares the whole fight through 3000',async()=>{
  await ready()
  // Deliberately use a different town from the usual first stop.
  const keeper=prepare(games({show:true,seed:4,...rules}),1)()
  let guest,away=false,back=false
  for(let n=1;n<=3000;n++){
    const hand=n===500?{seat:0}:n>=610&&!back?{call:true}:{}
    const order={n,line,hands:[hand,n===605?{seat:12}:{}]}
    keeper.live(order,'keeper1')
    const {s}=keeper.match
    if(s.events.some(e=>e.type==='saber-out'&&e.saber===0))away=true
    if(n>=500&&n<610)assert.ok(keeper.match.hands[0].call==null,'leave the blade for the human hand')
    if(n>=610&&s.events.some(e=>e.type==='saber-back'&&e.by===0&&e.saber===0))back=true
    if(n===600){
      assert.ok(away)
      assert.equal(s.f[0].arms.holds[0],-1)
      assert.ok(keeper.match.a.blood().active)
      const {world,sum}=keeper.copy({packed:true})
      assert.ok(world.rows.every(q=>!q.a||q.a.buffer!==s.grid.cells.buffer))
      guest=readField(await open(await press(world)),sum)
      for(const [k,v] of Object.entries(rules)){
        assert.equal(world[k],v,k)
        assert.equal(guest.match[k],v,k)
      }
      assert.notEqual(guest.match.s.grid.cells.buffer,s.grid.cells.buffer)
    }else if(guest)guest.live(order,'friend2')
    if(guest){
      assert.equal(guest.receipt(),keeper.receipt(),'step '+n)
      assert.equal(guest.fingerprint(),keeper.fingerprint(),'whole fight at '+n)
    }
  }
  assert.ok(back,'the person called blade zero home')
  assert.equal(guest.match.s.tick,3000)
  assert.equal(keeper.match.s.tick,3000)
})

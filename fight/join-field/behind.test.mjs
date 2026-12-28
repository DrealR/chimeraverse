import '../first.mjs'
import assert from 'node:assert/strict'
import test from 'node:test'
import {openPage} from '../fakepage.mjs'
import {openField} from './play.mjs'
import {fieldPage} from './page.mjs'
import {invite,windows} from './invite.mjs'
import {matchAt} from './field.mjs'

test('a covered lens lives each old step and keeps the damage without staging old blows for a late spectator',async t=>{
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  const game='http://127.0.0.1:9483/fight/?open&field=30&watch'
  const key='K'.repeat(22)
  Object.assign(location,{href:invite(game,{key}),origin:new URL(game).origin,pathname:'/fight/',protocol:'http:'})
  const prior=globalThis.BroadcastChannel,all=new Set(),mail=[]
  globalThis.BroadcastChannel=class {
    constructor(name){this.name=name;all.add(this)}
    postMessage(m){
      for(const c of all)if(c!==this&&c.name===this.name)
        mail.push(()=>c.onmessage({data:structuredClone(m)}))
    }
    close(){all.delete(this)}
  }
  const deliver=()=>{for(let send; (send=mail.shift());)send()}
  const marks=new Set(),changed=new Set(),before=[],after=[]
  const collect=(set,ids)=>{for(const i of ids)set.add(i)}
  const a=openField({id:'keeper1',owner:true,way:windows(key),now:()=>performance.now(),
    after(f){collect(changed,f.match.s.dirty)}})
  const b=fieldPage({game:{view(){return {mark:(_,dirty)=>collect(marks,dirty)}}},
    arrive(){},leave(){},join(){},release(){},follow(){},
    before(f){before.push(f.n)},
    after(f){after.push(f.n);collect(marks,f.match.s.dirty)}})
  t.after(()=>{b.close();a.close();globalThis.BroadcastChannel=prior;screen.close()})
  b.begin(matchAt(1,1),1)
  deliver();a.flush();deliver()
  assert.ok(b.state.ready)
  assert.ok(!b.state.painted)
  const travel=n=>{
    for(let j=0;j<n;j++){a.tick();a.flush()}
    deliver()
    const target=a.field.n
    for(let i=0;i<n&&b.state.step<target;i++)b.tick()
    assert.equal(b.state.step,target)
    assert.equal(b.sum(),a.field.fingerprint())
  }
  travel(360)
  assert.ok(changed.size>0,'the city took a blow in the missing time')
  assert.deepEqual(marks,changed)
  assert.ok(after.length>0&&after.length<=8,'played '+after.length+' old steps through the lens')
  assert.equal(after.at(-1),360)
  assert.deepEqual(before,after.map(n=>n-1))
  // Warm the two views, acknowledge the count and open the glass.
  for(let i=0;i<40&&!b.state.painted;i++){
    a.tick();a.flush();deliver()
    b.tick();b.flush();deliver()
    const visible=!b.arriving
    b.draw(visible)
    await Promise.resolve()
  }
  assert.ok(b.state.painted)
  b.tick();deliver()
  const seen=after.length
  travel(32)
  assert.equal(after.length-seen,32,'a visible window keeps the whole performance')
  assert.deepEqual(marks,changed)
})

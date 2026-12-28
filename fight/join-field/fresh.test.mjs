import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {openField} from './play.mjs'
import {fieldPage} from './page.mjs'
import {invite,windows} from './invite.mjs'
import {matchAt} from './field.mjs'

// Paint an expensive first picture, as when the bell brings a whole
// new district. Keep a copy of the last letter for the opposite case.
async function meet(t){
  const screen=openPage({search:'?open&field=30&watch',byHand:true,audio:false})
  const link='http://127.0.0.1:9483/fight/?open&field=30&watch',key='N'.repeat(22)
  Object.assign(location,{href:invite(link,{key}),origin:new URL(link).origin,pathname:'/fight/',protocol:'http:'})
  let ms=9000,repeat
  t.mock.method(performance,'now',()=>ms)
  const original=globalThis.BroadcastChannel,all=new Set(),send=[]
  globalThis.BroadcastChannel=class {
    constructor(name){this.name=name;all.add(this)}
    postMessage(data){
      for(const other of all)if(other!==this&&other.name===this.name){
        const post=()=>other.onmessage({data:structuredClone(data)})
        send.push(post)
        if(data.k==='steps')repeat=post
      }
    }
    close(){all.delete(this)}
  }
  const post=()=>{while(send.length)send.shift()()}
  const a=openField({id:'keeper1',owner:true,way:windows(key),now:()=>ms})
  const b=fieldPage({game:{view:()=>({})},arrive(){},leave(){},join(){},release(){},follow(){}})
  t.after(()=>{b.close();a.close();globalThis.BroadcastChannel=original;screen.close()})
  b.begin(matchAt(1,1),1)
  post();a.flush();post()
  const turn=(cost=0)=>{
    ms+=10
    a.tick();a.flush();post()
    b.tick();b.flush();post()
    const visible=!b.arriving
    ms+=cost
    b.draw(visible)
  }
  for(let n=0;n<60&&!b.state.painted;n++){turn();await Promise.resolve()}
  assert.ok(b.state.painted)
  turn();turn()
  assert.equal(a.field.n,b.state.step)
  return {a,b,turn,replay:()=>repeat(),pass:t=>{ms+=t}}
}

test('drawing the latest fresh count locally cannot spend the player’s entire time to ask',async t=>{
  const {a,b,turn}=await meet(t)
  turn(980)
  assert.equal(b.state.step,a.field.n)
  assert.equal(b.state.warning,'','the new picture just finished drawing')
  assert.ok(b.take(12))
  for(let i=0;i<5;i++)turn()
  assert.deepEqual(b.state.names,[a.match.people[12].name])
  assert.equal(a.field.fingerprint(),b.sum())
})

test('an old drawing, even with repeated step letters, cannot hide a real silence',async t=>{
  const {a,b,turn,pass,replay}=await meet(t)
  for(let j=0;j<60;j++){
    pass(14)
    replay()
    b.tick();b.draw(true)
  }
  assert.match(b.state.warning,/quiet/i)
  assert.equal(b.take(12),false)
  for(let i=0;i<5;i++)turn()
  assert.deepEqual(b.state.names,[])
  assert.equal(b.state.warning,'')
  assert.equal(a.field.fingerprint(),b.sum())
})

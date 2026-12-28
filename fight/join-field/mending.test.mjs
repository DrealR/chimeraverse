import '../first.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import {openPage} from '../fakepage.mjs'
import {openField} from './play.mjs'
import {fieldPage} from './page.mjs'
import {invite,windows} from './invite.mjs'
import {matchAt} from './field.mjs'

// Two actual matches, with a letterbox we can delay between drawings.
// Change one coordinate on the visitor. Leave the wire and sums alone.
async function street(t){
  const screen=openPage({search:'?open&field=30&watch',byHand:true,touch:true,wide:390,tall:844,audio:false})
  const link='http://127.0.0.1:9483/fight/?open&field=30&watch',key='F'.repeat(22)
  Object.assign(location,{href:invite(link,{key}),origin:new URL(link).origin,pathname:'/fight/',protocol:'http:'})
  let ms=9000,current,hold=false
  t.mock.method(performance,'now',()=>ms)
  const original=globalThis.BroadcastChannel,all=new Set(),send=[],copies=[]
  globalThis.BroadcastChannel=class {
    constructor(name){this.name=name;all.add(this)}
    postMessage(data){
      for(const other of all)if(other!==this&&other.name===this.name){
        const post=(bad=false)=>{
          const q=structuredClone(data)
          if(bad)q.sum=(q.sum+1)>>>0
          other.onmessage({data:q})
        }
        if(hold&&data.k==='copy')copies.push({post,n:data.n})
        else send.push(post)
      }
    }
    close(){all.delete(this)}
  }
  const post=()=>{while(send.length)send.shift()()}
  const a=openField({id:'keeper1',owner:true,way:windows(key),now:()=>ms})
  const b=fieldPage({game:{view:()=>({}),touch:true},arrive:f=>{current=f},leave(){},join(){},release(){},follow(){}})
  t.after(()=>{b.close();a.close();globalThis.BroadcastChannel=original;screen.close()})
  b.begin(matchAt(1,1),1)
  const edge=screen.doc.body.kids.find(q=>q.id==='field-edge')
  const [buttons,,names,hands]=edge.kids
  const message=()=>[names,...buttons.kids].filter(q=>!q.hidden).map(q=>q.textContent).join(' ')
  const turn=(draw=true)=>{
    ms+=10
    a.tick();a.flush();post()
    b.tick();b.flush();post()
    if(draw)b.draw(!b.arriving)
  }
  post();a.flush();post()
  for(let i=0;i<60&&!b.state.painted;i++){turn();await Promise.resolve()}
  assert.ok(b.state.painted)
  hold=true
  const differ=(draw=true)=>{
    while(a.field.n<119)turn()
    assert.equal(a.field.fingerprint(),b.sum())
    current.match.s.f[0].x[1]+=.125
    turn(draw)
    assert.equal(a.field.n,120)
    assert.notEqual(a.field.fingerprint(),b.sum())
  }
  function copy(){
    for(let i=0;i<35&&!copies.length;i++)turn(false)
    assert.equal(copies.length,1,'the difference asked for a keeper’s field')
    return copies.shift()
  }
  return {a,b,hands,message,turn,differ,copy}
}

test('a difference is visible, the wrong copy earns no all-clear, and the right one restores the choice',async t=>{
  const {a,b,hands,message,turn,differ,copy}=await street(t)
  differ()
  assert.match(b.state.warning,/120/)
  assert.match(message(),/120.*mend/i)
  assert.ok(hands.hidden||hands.kids[2].hidden)
  assert.equal(b.take(2),false)
  const {post,n}=copy()
  post(true)
  b.draw(true)
  assert.match(message(),/120.*mend/i)
  assert.doesNotMatch(message(),/mended/i)
  assert.equal(b.take(2),false)
  post()
  turn()
  assert.equal(b.state.warning,'')
  assert.match(message(),new RegExp('120.*mended.*'+n,'i'))
  assert.equal(a.field.fingerprint(),b.sum())
  assert.ok(!hands.hidden&&!hands.kids[2].hidden)
  assert.ok(b.take(2))
  for(let i=0;i<6;i++)turn()
  assert.deepEqual(b.state.names,[a.match.people[2].name])
  assert.match(message(),/mended/i)
  for(let i=0;i<360;i++)turn()
  assert.doesNotMatch(message(),/120|mend/i)
  assert.equal(a.field.fingerprint(),b.sum())
})

test('a player can still let go during a repair, even if the entire repair passes between drawings',async t=>{
  const {a,b,hands,turn,message,differ,copy}=await street(t)
  assert.ok(b.take(12))
  for(let i=0;i<6;i++)turn()
  assert.ok(b.held)
  differ(false)
  assert.ok(b.release())
  const {post,n}=copy()
  post()
  turn()
  assert.match(message(),new RegExp('120.*mended.*'+n,'i'))
  for(let i=0;i<10;i++)turn()
  assert.ok(!b.held)
  assert.equal(a.field.places.size,0)
  assert.equal(a.field.fingerprint(),b.sum())
  assert.ok(!hands.hidden&&!hands.kids[2].hidden)
})

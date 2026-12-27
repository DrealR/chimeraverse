// A busy day with the phone roster. The people choose their own paths,
// their homes shut, their moods change. Only the incidents are staged.
import test from 'node:test'
import assert from 'node:assert/strict'
import {near,DAY} from '../skyline.mjs'
import {RATE} from '../past.mjs'
import {makeFolk} from '../people/law.mjs'
import {blank,step,needs} from './law.mjs'
import {report} from './events.mjs'
import {voices,hoursOf} from './sight.mjs'
import {shape} from './lines.mjs'

test('a walking street of thirty-six has a day of different words, including replies from out of sight',t=>{
  const town=near('spark',4),folk=makeFolk({town,seed:81,count:36}),hours=hoursOf(folk)
  const at=[-5,4.2,-21]
  const f=['Reemy','Oro'].map((name,i)=>({i,name,x:i?[-3,4.2,-22]:at,v:[0,0,0],face:[1,0,0],within:-1}))
  const s={time:0,tick:0,flown:[true,true],f,grid:town.grid,beams:[],dirty:new Set(),events:[]}
  const types=['leap','hit','beam','mirror','clash','wake','takeoff','bout','sonic','spring','tear','seam-open','topple','calm']
  folk.guests([0,1])
  let q=blank(4),num=0,heard=0
  const said=new Set(),writers=new Set(),questions=new Set()
  for(let tick=0;tick<DAY*RATE;tick++){
    s.tick=tick;s.time=tick/RATE
    s.events=tick%(RATE*4)?[]:[{type:types[num++%types.length],tick,by:0,at,speed:394}]
    folk.tick(s)
    if(!s.events.length&&!needs(q,tick))continue
    const present=voices(folk,s,hours)
    q=step(q,{...s,voices:present,stories:s.events.map(e=>report(e,s))})
    for(const topic of q.topics)for(const l of topic.lines){
      if(l.tick!==tick)continue
      const key=shape(l.text)
      assert.ok(!said.has(key),l.text)
      said.add(key);writers.add(l.name)
      assert.ok(present.some(w=>w.name===l.name&&w.id===l.author&&!w.human))
      assert.ok(topic.eyes.some(w=>w.id===l.source))
      assert.ok(l.text.length<=64,l.text)
      if(l.role==='ask'){
        const parent=topic.lines.find(a=>a.id===l.parent)
        assert.notEqual(parent.role,'ask','Leave room for the first question')
        if(l.after){
          assert.ok(!questions.has(l.author),l.text)
          questions.add(l.author)
        }
      }
      if(!l.saw){
        const parent=topic.lines.find(a=>a.id===l.parent)
        assert.equal(l.source,parent.author)
        assert.equal(parent.saw,true)
        assert.ok(l.heard>l.spoke&&l.heard<=tick)
        heard++
      }
    }
  }
  t.diagnostic(said.size+' distinct lines, '+writers.size+' speakers, '+heard+' replies by ear')
  assert.ok(said.size>=300)
  assert.ok(writers.size>=30)
  assert.ok(heard>0)
})

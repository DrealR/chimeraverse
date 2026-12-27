import test from 'node:test'
import assert from 'node:assert/strict'
import {met} from '../weight.mjs'
import {wide} from '../size.mjs'
import {encounters} from './crossing.mjs'
import {sub} from './law.mjs'
import {dice} from '../build.mjs'
import {ROOTS,VERBS,MARKS} from './words.mjs'
import {LIMIT} from './flight.mjs'
import {street,ledger,near} from './road.mjs'

const dt=1/120
const flame=(x,prev,by=0)=>({x,prev,by,heldBy:-1,radius:1.7,energy:1e6,form:{verb:'push'}})
const track=(air,f=[])=>{
  const arrivals=[]
  const join=encounters({s:{f,tick:1},solid:()=>0,pals:()=>false,REACH:4.6,
    hit:(q,o)=>arrivals.push(o),cross:(q,b)=>arrivals.push(b)})
  join(air,[{},{}],dt)
  return arrivals
}
test('an empty lane can be ruled out on the first axis alone, before building any trial path',()=>{
  let touched=0
  const people=Array.from({length:39},(_,i)=>{
    const v=[8,0,0]
    Object.defineProperty(v,2,{get(){touched++;return 0}})
    return {i:i+1,x:[15+i*3,60,0],v,guard:-1}
  })
  const q=flame([0,60,0],[1,60,0])
  assert.deepEqual(track([q],people),[])
  assert.equal(touched,0)
})
test('the short way still finds every swept meeting the law of weight finds, even on a grazing pass',()=>{
  let seed=17,metPeople=0,metWords=0
  const toss=k=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return k*(seed/2147483648-1)}
  const at=n=>[toss(n),toss(n),toss(n)]
  for(let i=0;i<4000;i++){
    const x=at(4),from=at(4),there=at(6),v=at(1000)
    const f={i:1,x:there,v,guard:-1}
    if(i<2){
      x.fill(0);from.fill(0);v.fill(0)
      there[0]=0;there[1]=wide(f)+1.7+i*1e-7;there[2]=0
    }
    const step=v.map(d=>d*dt),first=sub(there,step)
    const hit=met(sub(there,x),sub(sub(x,from),step),wide(f)+1.7,1)!==null
    const cross=met(sub(x,there),sub(sub(there,first),sub(x,from)),3.4,1)!==null
    assert.equal(track([flame(x,from)],[f]).length,+hit)
    assert.equal(track([flame(x,from),flame(there,first,1)]).length,+cross)
    metPeople+=hit;metWords+=cross
  }
  assert.ok(metPeople>300&&metWords>300)
})

test('two crowded exchanges agree on every payment, interception, hand and echo',()=>{
  const run=()=>{
    const random=dice(8326),pick=a=>a[Math.floor(random()*a.length)]
    const fighters=Array.from({length:20},(_,i)=>({side:i%2,x:[i%2?14:-14,65,(i>>1)*5-22],mind:false}))
    const a=street({fighters,gentle:true}),s=a.s,events=[],prints=[]
    let spent=0,peak=0
    const parts=new Set()
    for(let t=0;t<880;t++){
      const u=s.f.map((f,i)=>{
        const row=i>>1
        const call=t===0?(i?'water push':'fire push'):t%61===row*3?
          [pick(ROOTS),pick(VERBS),pick(MARKS)].join(' '):t%233===i?'no':null
        return {say:call,guard:((t+13*i)%140)<29,gather:(t+7*i)%100<20,aim:[i%2?-1:1,0,0]}
      })
      a.step(u)
      ledger(s)
      for(const e of s.events)if(e.type==='word'){
        events.push([s.tick,e.part,e.by,e.to,e.key,e.energy])
        parts.add(e.part)
        if(e.part==='speak')spent+=e.energy
      }
      near(spent,s.say.paid,.0001)
      assert.ok(s.f.every(f=>Number.isFinite(f.charge)&&f.charge>=0))
      assert.ok(s.say.air.length<=LIMIT&&s.say.traces.length<=24)
      peak=Math.max(peak,s.say.air.length)
      if(t%41===0)prints.push(a.print())
    }
    a.drop()
    ledger(s)
    assert.equal(peak,LIMIT)
    assert.equal(s.say.air.length,0)
    for(const kind of ['speak','refuse','split','cross','catch','throw'])assert.ok(parts.has(kind),kind)
    return {events,prints,spent}
  }
  assert.deepEqual(run(),run())
})

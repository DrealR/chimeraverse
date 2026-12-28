// Take the long way even at five seconds. Send a real parcel over the
// numbered door's wire, never use the short replay or another repair.
import '../first.mjs'
import assert from 'node:assert/strict'
import {isDeepStrictEqual} from 'node:util'
import {newField,readField} from './field.mjs'
import {press,open} from '../one-world/wire.mjs'
import {bundle} from './parcel.mjs'
import {STEP} from '../arena.mjs'

export const rate=1/STEP,stops=[5,20,45].map(t=>t*rate)
export const line=[['north01',0],['south02',1]]
export function order(n){
  const input=(from,until,i,dir)=>n===from?{seat:i}:n===until?{seat:-1}:
    n<from||n>until?null:{move:[dir*.45,Math.sin(n*.017),Math.cos(n*.009)],
      boost:n%190<32,guard:n%197<13,...(n%365===10?{power:'beam'}:{})}
  return {n,line,hands:[input(684,3400,8,1),input(1820,5900,12,-1)]}
}
function compare(a,b,joined,whole){
  assert.equal(b.n,a.n)
  const x=a.receipt(),y=b.receipt()
  if(x!==y){
    for(const k of ['hands','stats','tally','falls']){
      const i=a.match[k].findIndex((v,i)=>!isDeepStrictEqual(v,b.match[k][i]))
      if(i>=0){
        console.log('first difference',k,i,a.match.people[i]?.name,a.match[k][i],b.match[k][i])
        break
      }
    }
  }
  assert.equal(y,x,'motion and running sum, joined at '+joined+', step '+a.n)
  if(whole){
    assert.equal(b.fingerprint(),whole.sum,'whole field from '+joined+' at '+a.n)
    assert.deepEqual(b.match.s.atom,a.match.s.atom)
    assert.deepEqual(b.match.result,a.match.result)
  }
}
export async function trial({rest=()=>new Promise(done=>setImmediate(done))}={}){
  const keeper=newField({seed:1}),friends=new Map()
  let paired=0,readings=0,bell=0
  for(let n=1;n<=300*rate;n++){
    if(n%12===1)await rest()
    if(n%rate===1&&globalThis.process?.env?.TRACE_FIELD)console.log('step',n-1,'cpu',Math.round(process.cpuUsage().user/1000),'MB',Math.round(process.memoryUsage().rss/1e6),Date.now())
    const q=order(n)
    keeper.live(q,line[0][0])
    if(!bell&&keeper.round===2){bell=n;console.log('round two',n,keeper.match.s.grid.town)}
    const full=n%rate===0||n===bell||n===bell+1||stops.includes(n-1)
    const whole=full?{sum:keeper.fingerprint()}:null
    for(const [joined,friend] of friends){
      friend.live(structuredClone(q),line[1][0])
      compare(keeper,friend,joined,whole)
      paired++
      if(full)readings++
    }
    if(stops.includes(n)){
      const copy=keeper.copy({packed:true})
      assert.ok(copy.world.rows?.length)
      const bytes=await press(bundle(copy).world)
      const guest=readField(await open(bytes),copy.sum)
      assert.notEqual(guest.match.s.f[0],keeper.match.s.f[0])
      assert.equal(guest.fingerprint(),whole.sum)
      assert.equal(guest.match.s.f.length,30)
      console.log('arrival',n,'sum',whole.sum,'rows',copy.world.rows.length,'bytes',bytes.byteLength)
      friends.set(n,guest)
    }
    if(n===60*rate)console.log('60 seconds',n,'sum',whole.sum,'paired',paired,'whole',readings)
    if(bell&&n>=60*rate&&n>=bell+rate*5&&full)break
  }
  assert.equal(friends.size,3)
  assert.ok(bell&&keeper.round>=2&&keeper.n>=60*rate&&keeper.n>=bell+rate*5)
  console.log('through',keeper.n,'paired',paired,'whole',readings,'sum',keeper.fingerprint())
}

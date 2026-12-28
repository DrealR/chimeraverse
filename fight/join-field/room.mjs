// A field uses the one-world door. The owner counts, everybody else
// may ask for a place, send their presses or ask for missing steps.
import {openHost} from '../one-world/host.mjs'
import {ordered,recipients} from './pieces.mjs'
import {PEOPLE} from '../one-world/words.mjs'
import {HERE, BACK, invite, localPage} from './invite.mjs'

const keep=new Set(['here','steps','no','bye'])
const visit=new Set(['hello','ask','press','gap','alive','bye'])
export function roomRules(end) {
  return {
    size:PEOPLE,linger:BACK,order:ordered,end,
    admits(s,m) {
      return typeof m.ticket==='string' && /^[\w-]{22}$/.test(m.ticket) &&
        (!s || s.ticket===m.ticket && s.birth===m.birth)
    },
    // Only the keeper sends long runs of steps and packed arrivals.
    piece(s,bytes) {
      if(!s.first || !bytes.length)return null
      const length=bytes[0]
      if(bytes.length<=length+1)return null
      const to=String.fromCharCode(...bytes.subarray(1,1+length))
      if(length&&!recipients(to))return null
      return {to,body:bytes.subarray(1+length)}
    },
    deliver(seats,s,m,to) {
      if(m && !(s.first?keep:visit).has(m.k))return []
      if(!s.first)return seats.filter(o=>o.first)
      if(m?.to)to=m.to
      if(!m&&to?.includes(',')){
        const names=recipients(to)
        return seats.filter(o=>o!==s&&names?.includes(o.who))
      }
      return seats.filter(o=>o!==s && (!to || o.who===to))
    }
  }
}

export async function openRoom({game='http://127.0.0.1:9483/fight/?open&field=30&watch',
    at=HERE,port=0,key,say,now,every,ended=()=>{}}={}) {
  if(at!==HERE||!localPage(game))throw new Error('The field listens only on 127.0.0.1')
  let closing
  const close=()=>closing??=host.close().finally(ended)
  const host=await openHost({at,port,game,key,say,now,every,room:roomRules(close)})
  return {...host,close,link:invite(game,host)}
}

export async function run() {
  const port=Number(process.env.FIELD_PORT??9484)
  const page=Number(process.env.PORT??9483)
  for(const value of [port,page])if(!Number.isInteger(value)||value<1024||value>65535)throw Error('Choose two local ports from 1024 to 65535.')
  const host=await openRoom({port,game:'http://'+HERE+':'+page+'/fight/?open&field=30&watch'})
  console.log('Open this link first to keep the count. Then give the same link to a friend.\n'+host.link)
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>host.close())
}

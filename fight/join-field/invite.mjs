// The fragment stays on this page. Without an address the door is only
// between windows of the same browser. A numbered door is loopback only.
import {link,readLink,newKey} from '../one-world/door.mjs'
import {makeDoor} from '../one-world/door.page.mjs'
import {packet} from './packet.mjs'
import {ordered,shorter,deliveries} from './pieces.mjs'
import {nearby} from '../one-world/carrier.mjs'

export const HERE='127.0.0.1', BACK=61000
export const name=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),b=>b.toString(16).padStart(2,'0')).join('')
const token=/^[a-zA-Z0-9_-]{22}$/
// Check the page as well as the numbered door. Never let a good
// fragment turn an unrelated address into a usable invitation.
export function localPage(url) {
  if(typeof url!=='string'||url.length>2048||!/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?\//.test(url))return false
  try {return new URL(url).port!=='0'}catch{return false}
}
export function invitation(url) {
  if(!localPage(url))return null
  const s=/^[^#]*#field=([^#&\s]+)$/.exec(url)?.[1]
  if(!s)return null
  if(token.test(s))return {key:s}
  const got=readLink('#together='+s)
  return got?.at===HERE && s===HERE+':'+got.port+'.'+got.key ? got : null
}
// An invitation opens on the field's own district. The town on the
// other side of Leave is an ordinary, fresh visit without the key.
export const direct=url=>invitation(url)&&url.slice(url.indexOf('?'),url.indexOf('#'))==='?open&field=30&watch'?'?open':null
export function invite(url,{at,port,key}) {
  const game=url.split('#')[0]
  if(!localPage(game)||!token.test(key)||at!==undefined&&at!==HERE)throw new Error('No such field door')
  const line=port===undefined?game+'#field='+key:link({game,at:HERE,port,key}).replace('#together=','#field=')
  if(!invitation(line))throw new Error('No such field door')
  return line
}
export const windows=(key,Channel)=>token.test(key)?nearby({name:'chimera.field.'+key,Channel}):null

// The ordinary wire still packs and numbers every piece. The address on
// the outside lets the host pass a copy to just its intended visitor.
export function address(piece,m) {
  const to=typeof m.to==='string'?m.to:''
  const bytes=new Uint8Array(1+to.length+piece.length)
  bytes[0]=to.length
  for(let i=0;i<to.length;i++)bytes[i+1]=to.charCodeAt(i)
  bytes.set(piece,1+to.length)
  return bytes
}

export function fieldDoor({at,port,key,who,birth,say,game,Socket,now,later,ticket=newKey()}) {
  if(at!==HERE || !Number.isInteger(port) || port<1024 || port>65535 || !token.test(key))
    throw new Error('Only the local field door')
  const door=makeDoor({at,port,key,who,birth,say,game,Socket,now,later,
    room:{ticket,back:BACK,address,pack:packet,order:ordered,split:shorter}})
  const way=door.way
  door.way=()=>deliveries(way(),who)
  return door
}

// Only a deliberate, same-origin request to a loopback game can open a
// listener. No cookies, records or remote service. An unused door expires.
import {openRoom} from './home.mjs'

const doors=new Set()
export async function issue(q,r,server) {
  const send=(code,value={})=>{
    r.writeHead(code,{'content-type':'application/json','cache-control':'no-store'})
    r.end(JSON.stringify(value))
  }
  const origin='http://'+q.headers.host
  if(!/^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?$/.test(origin) ||
     q.headers.origin!==origin || q.headers['x-chimera']!=='field' ||
     server.address().address!=='127.0.0.1')return send(403)
  if(doors.size>=8)return send(429)
  const room={}
  doors.add(room)
  let timer
  const close=()=>room.door?.close()
  const ended=()=>{clearTimeout(timer);server.off('close',close);doors.delete(room)}
  try {
    room.door=await openRoom({game:origin+'/fight/?open&field=30&watch',ended})
    server.once('close',close)
    timer=setTimeout(()=>{if(!room.door.seats().length)close()},15000)
    timer.unref?.()
    send(200,{link:room.door.link})
  } catch {ended();send(503)}
}

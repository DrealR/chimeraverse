// A busy field can have over thirty thousand rows. Keep writing and
// pressing those rows off the keeper's drawing thread. Only a numbered
// door has this helper. The other kinds of wire work exactly as before.
import {press} from '../one-world/wire.mjs'
import {bundle} from './parcel.mjs'

// Only the local owner can make this request. It stops here, on the
// sending side of the wire. What goes out is the usual complete letter.
class Request {
  constructor(send){this.send=send}
}
export const packet=m=>m.k==='copy'&&m.world instanceof Request?m.world.send(m):press(bundle(m))

export function printer(field,Work=globalThis.Worker,now=()=>performance.now()) {
  if(typeof Work!=='function')return null
  let worker,steps=[],serial=0,published=0,received=field.n
  const outstanding=new Map()
  function close(why='The keeper will make the next copy'){
    worker?.terminate()
    worker=null
    steps=[]
    for(const task of outstanding.values())task.reject(Error(why))
    outstanding.clear()
  }
  try {
    worker=new Work(new URL('./print.worker.mjs',import.meta.url),{type:'module'})
    worker.onerror=worker.onmessageerror=()=>close()
    worker.onmessage=({data})=>{
      if(!worker)return
      if(data.why)return close(data.why)
      if(data.at!==undefined)received=data.at
      const sent=outstanding.get(data.job)
      if(!sent)return
      outstanding.delete(data.job)
      published++
      sent.resolve(data.bytes)
    }
    const watch=field.opening?.()
    if(watch)worker.postMessage({watch})
    else{
      // A previous hand, a late start or a running round needs the
      // actual state. These arrays are separate from the live arena.
      const start=field.copy()
      const move=start.world.rows?.filter(q=>q.a).map(q=>q.a.buffer)??[]
      worker.postMessage({start},move)
    }
  } catch {close();return null}
  function flush(){
    if(!worker||!steps.length)return
    // Bound the queue on a machine without enough time for the helper.
    if(field.n-received>360)return close()
    try {worker.postMessage({steps});steps=[]}catch{close()}
  }
  const request=new Request(({world,sum:check,...header})=>new Promise((resolve,reject)=>{
    const job=++serial
    outstanding.set(job,{resolve,reject,to:header.to?.split(','),began:now()})
    try {worker.postMessage({job,at:header.n,check,header})}catch{close()}
  }))
  return {
    step(s){if(worker)steps.push(s)},
    flush,close,
    writing(who){
      for(const task of outstanding.values())if(task.to?.includes(who)){
        if(now()-task.began<4000)return true
        // Two missed requests. Retire the helper so the next flush
        // can still give the visitor the keeper's ordinary copy.
        close()
        break
      }
      return false
    },
    copy(){
      flush()
      return worker?{world:request,sum:field.receipt()}:null
    },
    get published(){return published}
  }
}

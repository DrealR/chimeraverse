// The skyline and joints are already fixed. Just like the town's daylight,
// let another thread colour them. At most ten live prints and one job in
// flight, even while winding the diary back. An old path can share a tick,
// a topic number and a space on the sheet, never the print object itself.
export function paper(doc){
  const win=doc.defaultView
  let thread,working,prior,pile=new Map()
  let closed=!win?.OffscreenCanvas||!win.Worker
  function close(){
    closed=true
    thread?.terminate()
    pile.clear()
    thread=working=prior=null
  }
  function open(){
    try{
      thread=new win.Worker(new URL('./roller.mjs',import.meta.url),{type:'module'})
      thread.onerror=thread.onmessageerror=close
      thread.onmessage=({data})=>{
        if(pile.has(working))pile.set(working,data)
        working=null
        next()
      }
    }catch{close()}
  }
  function next(){
    if(working||closed)return
    for(const [p,image] of pile)if(!image){
      try{
        working=p
        thread.postMessage(p)
      }catch{close()}
      return
    }
  }
  function prepare(topics){
    if(closed||prior===topics)return
    prior=topics
    const live=new Map()
    for(const {print:p} of topics)if(p)live.set(p,pile.get(p)??null)
    pile=live
    next()
  }
  // null is drying, undefined asks for the brush on this thread.
  if(!closed)open()
  return {prepare,get:p=>pile.get(p),close}
}

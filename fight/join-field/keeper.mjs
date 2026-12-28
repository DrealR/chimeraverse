// Only the keeper of a shared match owes other windows a step when hidden.
// Ask for the next wakeup only after the page empties its bounded work queue.
export function keeper(needed,advance,open=()=>new Worker(new URL('./tick.mjs',import.meta.url),{type:'module'})){
  let worker=null
  function close(){
    const old=worker
    worker=null
    old?.terminate()
  }
  function change(){
    if(!needed())return close()
    if(worker)return
    const current=worker=open()
    current.onmessage=()=>{
      if(current!==worker)return
      if(!needed())return close()
      const start=performance.now()
      try{advance()}finally{
        if(current===worker)current.postMessage(Math.max(0,33-(performance.now()-start)))
      }
    }
    current.postMessage(0)
  }
  return {change,close}
}

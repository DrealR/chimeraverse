// A new eye waits for its own paint before it can see the fight. Start
// the original brush while the lens and the invitation are being made.
// There is one first canvas per visiting page. No room message can supply
// a texture. A late or stopped helper leaves the ordinary painter in use.
let pending
function fits(x,n){
  if(x?.size!==n||!Array.isArray(x.levels))return false
  for(const q of x.levels){
    if(n<1||q?.n!==n||!(q.data instanceof Uint8Array)||q.data.length!==n*n*4)return false
    n>>=1
  }
  return !n
}

export function prepareWall(phone,Work=globalThis.Worker,limit=1400){
  if(typeof Work!=='function'||pending)return
  let worker
  try{worker=new Work(new URL('./wall.worker.mjs',import.meta.url),{type:'module'})}
  catch{return}
  const job=pending={size:phone?512:1024}
  return new Promise(resolve=>{
    const finish=data=>{
      if(job.done)return
      job.done=true
      clearTimeout(stop)
      worker.terminate()
      if(fits(data,job.size))job.paint=data
      resolve()
    }
    // A long turn can put both the deadline and finished work in the
    // queue. Give that result a turn before painting everything again.
    let stop=setTimeout(()=>{stop=setTimeout(finish,0)},limit)
    worker.onerror=e=>{e.preventDefault?.();finish()}
    worker.onmessageerror=()=>finish()
    worker.onmessage=e=>finish(e.data)
    try{worker.postMessage(job.size)}catch{finish()}
  }).then(()=>job.put?.(job.paint))
}

// On the normal route draw immediately. The one invited lens can keep
// compiling the same shaders while it waits. Give back any later binding.
export function wall(gl,texture,seed,size,make,put){
  if(!pending||seed!==12||size!==pending.size)return put(make())
  const job=pending
  pending=null
  if(job.done)return put(job.paint??make())
  job.put=paint=>{
    const was=gl.getParameter(gl.TEXTURE_BINDING_2D)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    try{put(paint??make())}
    finally{gl.bindTexture(gl.TEXTURE_2D,was)}
  }
}

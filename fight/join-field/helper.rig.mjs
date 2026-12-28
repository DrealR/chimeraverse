// Run the actual game workers when timing a browser-style loading path
// under Node. The screen remains the game's test page.
import {Worker,parentPort,workerData} from 'node:worker_threads'
const known=['./print.worker.mjs','./wall.worker.mjs','../dawn.mjs','../flesh/bake.mjs','./tick.mjs'].map(p=>new URL(p,import.meta.url).href)
if(known.includes(workerData?.helper)){
  globalThis.self=globalThis
  globalThis.WorkerGlobalScope=class { static [Symbol.hasInstance](v){return v===globalThis} }
  globalThis.postMessage=(data,move)=>parentPort.postMessage(data,move)
  await import(workerData.helper)
  parentPort.on('message',data=>globalThis.onmessage({data}))
}
export class Helper{
  constructor(url){
    const helper=url.href
    if(!known.includes(helper))throw Error('Not a drawing helper')
    const w=this.w=new Worker(new URL(import.meta.url),{workerData:{helper}})
    w.on('message',data=>this.onmessage?.({data}))
    w.on('error',e=>{console.error(e);this.onerror?.(e)})
  }
  postMessage(data,move){this.w.postMessage(data,move)}
  terminate(){return this.w.terminate()}
}

import {MessageChannel} from 'node:worker_threads'
import {Server} from 'node:http'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {serve} from '../../serve.mjs'
import {localSockets} from './sockets.rig.mjs'

// Carry the browser end of the original protocol across two JS contexts.
export function browser(port,url) {
  const {origin,pathname,protocol,host}=url
  Object.assign(globalThis.location,{origin,pathname,protocol,host})
  let seq=0
  const pipes=new Map()
  globalThis.WebSocket=class {
    constructor(line) {
      this.id=++seq
      this.readyState=1
      this.bufferedAmount=0
      pipes.set(this.id,this)
      port.postMessage({id:this.id,line})
    }
    close(){if(this.readyState!==3)port.postMessage({id:this.id,close:true})}
    send(bytes){port.postMessage({id:this.id,bytes})}
  }
  globalThis.fetch=(path,{method,headers})=>new Promise((resolve,reject)=>{
    if(path!=='/__field')return reject(Error('No other address'))
    port.postMessage({path,method,headers:{...headers,origin,host}})
    port.once('message',({status,text})=>resolve({ok:status===200,json:()=>JSON.parse(text)}))
  })
  port.on('message',({id,data,close})=>{
    const s=pipes.get(id)
    if(!s)return
    if(close){s.readyState=3;pipes.delete(id);s.onclose?.()}
    else s.onmessage?.({data})
  })
}
export async function serverAt(t){
  let posted=0
  const host='127.0.0.1',port=9483
  const start=t.mock.method(Server.prototype,'listen',function(n,at,ready){
    assert.equal(n,port);assert.equal(at,host)
    this.address=()=>({address:host,port})
    ready()
  })
  const game=await serve(fileURLToPath(new URL('../../',import.meta.url)),port,host)
  start.mock.restore()
  t.after(()=>game.emit('close'))
  const Socket=localSockets(t)
  function window(){
    const {port1:p,port2:port}=new MessageChannel()
    const sockets=new Map()
    let current,opened=0
    // Diagnostic lengths and wall times only. The keys and sealed
    // data stay inside the original room and its windows.
    const began=Math.round(performance.now()),trace=process.env.FIELD_TRACE==='door'
    let sent=0,got=0,pieces=0,lastPiece=0
    const note=(way,bytes)=>console.log('window',began,Math.round(performance.now())-began,way,bytes)
    p.on('message',({path,method,headers,id,line,close,bytes})=>{
      if(path){
        let status
        posted++
        game.emit('request',{url:path,method,headers},{
          writeHead(n){status=n},end(text){p.postMessage({status,text})}})
      }else if(line){
        if(trace)note('opened',++sent)
        const socket=new Socket(line)
        current=socket
        opened++
        sockets.set(id,socket)
        socket.onclose=()=>{sockets.delete(id);p.postMessage({id,close:true})}
        socket.onmessage=({data})=>{
          if(trace){
            if(data.byteLength>8192){
              if(++pieces%12===1||performance.now()-lastPiece>150)note('piece',pieces)
              lastPiece=performance.now()
            }else if(++got<=5)note('received',data.byteLength)
          }
          p.postMessage({id,data},[data])
        }
      }else if(close)sockets.get(id)?.close()
      else {
        if(trace&&++sent<10)note('sent',bytes.byteLength)
        sockets.get(id)?.send(bytes)
      }
    })
    t.after(()=>{p.close();for(const s of sockets.values())s.close()})
    return {worker:{port},cut:()=>current.close(),opens:()=>opened}
  }
  return {window,posted:()=>posted,page:'http://'+host+':'+port+'/fight/?open&field=30&watch'}
}

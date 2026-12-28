// Local stream pair for a yard that cannot bind a port. Replace only
// the listener and the browser's socket. The real handshake, framing,
// seals, keeper's checks, compressed pieces and reconnects still run.
import {Server} from 'node:http'
import {EventEmitter} from 'node:events'
import assert from 'node:assert/strict'

export function localSockets(t) {
  let server
  const port=9464
  t.mock.method(Server.prototype,'listen',function(n,ip,done) {
    assert.equal(ip,'127.0.0.1')
    assert.equal(n,0)
    server=this
    this.address=()=>({address:ip,port})
    this.close=f=>{server=null;f()}
    done()
  })
  return class Socket {
    constructor(url) {
      assert.equal(url,'ws://127.0.0.1:'+port+'/')
      this.readyState=1
      this.bufferedAmount=0
      const socket=this.socket=new EventEmitter()
      socket.writableLength=0
      socket.setNoDelay=()=>{}
      socket.destroy=socket.end=()=>this.close()
      socket.write=b=>{
        if(typeof b==='string')return
        const start=b[1]===126?4:b[1]===127?10:2
        const data=b.buffer.slice(b.byteOffset+start,b.byteOffset+b.length)
        queueMicrotask(()=>{if(b[0]===130)this.onmessage?.({data})})
      }
      const headers={'sec-websocket-key':'ABCDEFGHIJKLMNOPQRSTUV==','sec-websocket-version':'13',
        origin:'http://127.0.0.1:9483',host:'127.0.0.1:'+port,upgrade:'websocket'}
      queueMicrotask(()=>server?.emit('upgrade',{headers,url:'/'},socket))
    }
    send(b) {
      const n=b.length,offset=n<126?2:4
      const raw=Buffer.alloc(offset+4+n)
      raw[0]=130;raw[1]=128+(n<126?n:126)
      if(offset===4)raw.writeUInt16BE(n,2)
      // Four mask bytes of zero. Nothing crosses a machine boundary.
      raw.set(b,offset+4)
      queueMicrotask(()=>this.socket.emit('data',raw))
    }
    close() {
      if(this.readyState===3)return
      this.readyState=3
      this.socket.destroyed=true
      this.socket.emit('close')
      queueMicrotask(()=>this.onclose?.())
    }
  }
}

// Opening a world can keep a computer busy for ten seconds. That is no answer from the door. In a laid-out game:   node fight/one-world/awake.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import {makeDoor,REACH} from './door.page.mjs'
import {makeSeal,newKey,NONCE,CONTROL} from './door.mjs'
// A clock by hand. freeze(ms): the page does nothing for that long, then everything that was due comes at once, the oldest first.
function made({at='192.168.1.7',refuses=false}={}){
  let t=0,n=0;const due=new Map,sockets=[],said=[]
  const run=()=>{for(;;){const a=[...due].filter(([,d])=>d.at<=t).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(!a)return;due.delete(a[0]);a[1].f()}}
  class Socket{constructor(url){this.url=url;this.readyState=0;sockets.push(url);if(refuses)due.set(++n,{at:t+5,f:()=>this.onerror?.()})}close(){}send(){}}
  const door=makeDoor({at,port:9000,key:null,who:'abcdef12',birth:{},say:(k,m)=>said.push([k,m?.why]),Socket,now:()=>t,wall:()=>t,later:(f,ms)=>{due.set(++n,{at:t+ms,f});return n},stop:k=>due.delete(k)})
  return {door,sockets,said,pass(ms){for(const end=t+ms;t<end;){t=Math.min(end,t+50);run()}},freeze(ms){t+=ms;run()}}
}
test('a page that was busy itself knocks again at the same door, and says nothing of nobody',()=>{
  const m=made();m.freeze(10000);assert.deepEqual(m.said,[]);assert.equal(m.sockets.length,2);assert.equal(m.sockets[1],m.sockets[0]);m.pass(1000);assert.deepEqual(m.said,[]);m.door.close()
})
test('a door that was shut on us while we were busy is asked again as well',()=>{
  const m=made({refuses:true});m.freeze(6000);assert.equal(m.sockets[1],m.sockets[0]);assert.deepEqual(m.said,[]);m.door.close()
})
test('awake, everything is as before: each place once, then nobody',()=>{
  const m=made();m.pass(REACH+100);assert.equal(m.sockets.length,2);assert.notEqual(m.sockets[1],m.sockets[0]);m.pass(REACH+100);assert.deepEqual(m.said,[['gone','nobody']]);assert.equal(m.sockets.length,2)
  const r=made({refuses:true});r.pass(200);assert.deepEqual(r.said,[['gone','nobody']]);assert.equal(r.sockets.length,2)
})
test('a page that never wakes up properly gives up too',()=>{
  const m=made();for(let i=0;i<40&&!m.said.length;i++)m.freeze(9000);assert.deepEqual(m.said,[['gone','nobody']]);assert.ok(m.sockets.length<=12,String(m.sockets.length))
})
test('a page that trips over good news says so: it was not the door',async()=>{
  const key=newKey(),mine=crypto.getRandomValues(new Uint8Array(NONCE)),told=[],was=globalThis.reportError;globalThis.reportError=e=>told.push(e.message)
  let socket,ended;const over=new Promise(ok=>ended=ok),buffer=b=>b.slice().buffer
  class Socket{constructor(){socket=this;this.readyState=1;this.bufferedAmount=0}close(){}
    async send(b){const all=new Uint8Array(b),host=await makeSeal(key,mine,all.slice(0,NONCE),'host'),knock=await host.open(all.slice(NONCE));assert.equal(knock.kind,CONTROL);this.onmessage?.({data:buffer(await host.seal(CONTROL,JSON.stringify({k:'seat',first:false,other:'bcdefa23'})))})}}
  const door=makeDoor({at:'127.0.0.1',port:9000,key,who:'abcdef12',birth:{},Socket,say:k=>{if(k==='seat')null.begin();if(k==='slow'||k==='gone')ended(k)}})
  try{await socket.onmessage({data:buffer(mine)});await over;assert.equal(told.length,1);assert.match(told[0],/begin/)}finally{globalThis.reportError=was;door.close()}
})

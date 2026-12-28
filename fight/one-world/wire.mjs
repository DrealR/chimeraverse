// A message as bytes, for a way that carries bytes and not things: the door between two computers (door.page.mjs, host.mjs).
//
//   const w=makeWire({put(piece){…},hear(message){…}});  w.send(message);  w.take(piece)
//
// Small messages go as one short text. A big one, the copy a newcomer gets, is pressed together and goes in pieces, so that presses pass in
// between. Rule: what arrives is a stranger's. How many pieces, how much it may become when it opens, how deep and what kinds are all
// counted first. Nothing in it is run. What it means is looked at again behind this (words.mjs, whole.mjs).
export const PIECE=16000,SMALL=6000,TEXT=60000                 // bytes in a piece, letters that still go as one text, letters a text may have at most
export const SENT=1.6e7,OPENED=1.2e8,DEEP=14                   // bytes of a big one on the way, and once it is open, and how deep lists may stand in lists
const TYPED={Uint8Array,Int8Array,Uint8ClampedArray,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array}
const ODD={u:undefined,n:NaN,i:1/0,j:-1/0,z:-0},no=why=>{throw new Error(why)}
const odd=v=>v===undefined?'u':typeof v!=='number'?null:v!==v?'n':v===1/0?'i':v===-1/0?'j':Object.is(v,-0)?'z':null

// The message as text, and its long lists beside it. What text cannot say goes as a sign of our own: {"$":…}.
function say(m){
  const long=[],signs=new WeakSet;let at=0;const sign=q=>{signs.add(q);return q}
  const text=JSON.stringify(m,(k,v)=>{
    const o=odd(v);if(o)return sign({$:o})
    if(ArrayBuffer.isView(v)){const q=sign({$:'a',k:v.constructor.name,at,n:v.byteLength});long.push(new Uint8Array(v.buffer,v.byteOffset,v.byteLength));at+=v.byteLength;return q}
    if(v&&typeof v==='object'&&Object.hasOwn(v,'$')&&!signs.has(v))no('A sign of our own inside a message');return v})
  return {text,long,size:at}
}
// Back again, in place. long: the bytes beside the text, or null when there may be none.
function read(text,long=null){
  const open=(v,deep)=>{
    if(v===null||typeof v!=='object')return v;if(deep>DEEP)no('Too deep')
    if(Array.isArray(v)){for(let i=0;i<v.length;i++)v[i]=open(v[i],deep+1);return v}
    if(Object.hasOwn(v,'$')){
      const s=v.$;if(s!=='a'){if(typeof s!=='string'||!Object.hasOwn(ODD,s))no('An unknown sign');return ODD[s]}
      const T=typeof v.k==='string'&&Object.hasOwn(TYPED,v.k)?TYPED[v.k]:no('An unknown list')
      if(!long||!Number.isInteger(v.at)||!Number.isInteger(v.n)||v.at<0||v.n<0||v.at+v.n>long.length||v.n%T.BYTES_PER_ELEMENT)no('A list outside the message')
      return new T(long.slice(v.at,v.at+v.n).buffer)
    }
    for(const k of Object.keys(v)){if(k==='__proto__')no('Not a name');v[k]=open(v[k],deep+1)}
    return v
  }
  return open(JSON.parse(text),0)
}
// One text from the other side, not more than so long.
export const readText=t=>{if(typeof t!=='string'||t.length>TEXT)no('A text too long');return read(t)}
async function through(bytes,stream,most){
  const w=stream.writable.getWriter(),r=stream.readable.getReader(),out=[];let n=0
  const put=w.write(bytes).then(()=>w.close());put.catch(()=>{}) // what went wrong is heard on the other side of the stream
  for(;;){const {done,value}=await r.read();if(done)break;n+=value.length;if(n>most){r.cancel().catch(()=>{});no('It opens into too much')}out.push(value)}
  await put;return joined(out,n)
}
const joined=(list,n=list.reduce((s,q)=>s+q.length,0))=>{const all=new Uint8Array(n);let at=0;for(const q of list){all.set(q,at);at+=q.length}return all}
// A big message, pressed together, and opened again.
export async function press(m){
  const {text,long}=say(m),t=new TextEncoder().encode(text),head=new Uint8Array(4);new DataView(head.buffer).setUint32(0,t.length)
  return through(joined([head,t,...long]),new CompressionStream('deflate-raw'),SENT)
}
export async function open(bytes){
  const all=await through(bytes,new DecompressionStream('deflate-raw'),OPENED);if(all.length<4)no('Too short');const n=new DataView(all.buffer).getUint32(0);if(4+n>all.length)no('Cut off')
  return read(new TextDecoder('utf-8',{fatal:true}).decode(all.subarray(4,4+n)),all.subarray(4+n))
}

const HEAD=9 // which message, which piece, of how many
// Which piece of which big message this is, or null when it is none.
export function pieceOf(p){
  const b=p instanceof ArrayBuffer?new Uint8Array(p):ArrayBuffer.isView(p)?new Uint8Array(p.buffer,p.byteOffset,p.byteLength):null
  if(!b||b.length<=HEAD||b.length>HEAD+PIECE)return null;const d=new DataView(b.buffer,b.byteOffset),id=b[0],i=d.getUint32(1),count=d.getUint32(5)
  return !count||count*PIECE>SENT+PIECE||i>=count||i<count-1&&b.length!==HEAD+PIECE?null:{b,id,i,count}
}
// put(piece): a text or bytes to the other side. room(): false while the way is full. hear(message): one that has arrived.
// small: how many letters still go as one text.
export function makeWire({put,hear,address,split,pack=press,small=SMALL,room=()=>true,later=f=>setTimeout(f,8),fail=()=>{}}){
  let out=[],going=false,shut=false,seq=0,coming=null,reading=0
  function drain(){going=false;while(out.length&&room()&&!shut)put(out.shift());if(out.length&&!shut){going=true;later(drain)}}
  async function big(m){
    const b=await pack(m);if(shut)return;const id=seq=(seq+1)&255,count=Math.ceil(b.length/PIECE)
    for(let i=0;i<count;i++){const p=new Uint8Array(HEAD+Math.min(PIECE,b.length-i*PIECE)),d=new DataView(p.buffer);p[0]=id;d.setUint32(1,i);d.setUint32(5,count);p.set(b.subarray(i*PIECE,(i+1)*PIECE),HEAD);out.push(address?address(p,m):p)}
    if(!going)drain()
  }
  function piece(p){
    const q=pieceOf(p);if(!q)return;const {b,id,i,count}=q
    if(!coming||coming.id!==id||coming.count!==count){if(i!==0)return;coming={id,count,list:[]}}
    if(i!==coming.list.length)return;coming.list.push(b.slice(HEAD)) // the way keeps them in order. A piece out of its turn belongs to nothing
    if(coming.list.length<count)return;const all=joined(coming.list);coming=null;reading++;open(all).then(m=>{if(!shut)hear(m)}).catch(fail).finally(()=>reading--)
  }
  function send(m){if(shut)return;const s=m?.k==='copy'?null:say(m);if(s&&!s.long.length&&s.text.length<=small){put(s.text);return}
    const rows=s&&split?.(m);if(rows)rows.forEach(send);else big(m).catch(fail)}
  return {
    send,
    take(p){
      if(shut)return;if(typeof p!=='string'){piece(p);return}
      let m;try{m=readText(p)}catch(e){fail(e);return}hear(m)
    },
    get reading(){return reading>0},waits:()=>out.length,close(){shut=true;out=[];coming=null}
  }
}

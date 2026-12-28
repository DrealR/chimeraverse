// The door between two computers of one house: the link that opens it, and the seal every message goes under. Both sides use this file, the
// host (host.mjs) and the page (door.page.mjs).
//
// Rule: the key is in the link and nowhere else. It never travels. The host sends sixteen random bytes, the page answers with sixteen of its
// own, and from the key and both of them each side works out the same two seals, one for each direction, good for this one connection. A
// message that was sealed with anything else does not open, and whoever sent it hears nothing. Messages are counted, so an old one said
// again does not open either. Mass: none. No page and no clock.
export const PORT=8490,KEY=16,NONCE=16,FRAME=65536  // bytes of the key, of each random part, and the most one sealed message may have
export const CONTROL=0,TEXT=1,PIECE=2               // what a message is: between page and host, or from one player to the other, whole or in pieces
const S=()=>globalThis.crypto.subtle,b64=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
const bytes=t=>Uint8Array.from(atob(t.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
export const newKey=()=>b64(crypto.getRandomValues(new Uint8Array(KEY)))
// Addresses that exist only inside a house, or inside this computer. Nothing else is ever opened or called.
export const atHome=a=>{const m=/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(a);if(!m)return false;const [p,q,...r]=m.slice(1).map(Number);if([p,q,...r].some(n=>n>255)||m.slice(1).some(t=>t.length>1&&t[0]==='0'))return false;return p===127&&q===0&&r[0]===0&&r[1]===1||p===10||p===172&&q>=16&&q<32||p===192&&q===168}
export const link=({game='http://127.0.0.1:8080/',at,port,key})=>`${game}#together=${at}:${port}.${key}`
// A link, or the end of one, as somebody pasted it. Null when it is not one of ours or leads out of the house.
export function readLink(text){
  const m=typeof text==='string'&&text.length<600?/(?:^|[#&\s])together=([\d.]{7,15}):(\d{2,5})\.([A-Za-z0-9_-]{22})(?=$|[&\s])/.exec(text):null
  if(!m||!atHome(m[1])||+m[2]<1024||+m[2]>65535)return null;return {at:m[1],port:+m[2],key:m[3]}
}
// Which game somebody has: the hour it was made, as the builds are called.
export const version=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\d-\d\d-\d\d-\d\dz$/.test(v)?v:''
export function when(v){if(!version(v))return '';const [y,m,d,h,n]=v.split('-');return `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+m-1]??m} ${+d}, ${h}:${n}`}
// Two games that do not fit, in one sentence for the one who has `mine`.
export function differ(mine,theirs){
  const a=version(mine.game),b=version(theirs.game),[am,ac]=String(mine.birth).split('~'),[bm,bc]=String(theirs.birth).split('~')
  if(a&&b&&a!==b)return a<b?`Their game is newer (${when(b)}). Yours is from ${when(a)}. Bring yours to the newest one, then open the link again.`:`Your game is newer (${when(a)}). Theirs is from ${when(b)}. They bring theirs to the newest one, then open the link again.`
  if(am===bm&&ac!==bc)return 'The two browsers do not count the same way. Open the game in the same browser on both computers.'
  if(a&&b)return 'Both say they are the same version, but one of them has been changed. Bring both to the newest one, then open the link again.'
  return 'The two games are different versions, and one does not say how old it is. Bring both to the newest one, then open the link again.'
}

// The two seals of one connection. side: 'host' or 'page'. ours and theirs: the random parts of the host and the page.
const serial=()=>{let last=Promise.resolve();return (work,read)=>last=last.then(work).then(read)}
export async function makeSeal(key,fromHost,fromPage,side,order=serial){
  const raw=bytes(key);if(raw.length!==KEY||fromHost.length!==NONCE||fromPage.length!==NONCE)throw new Error('Not a key')
  const salt=new Uint8Array(NONCE*2);salt.set(fromHost);salt.set(fromPage,NONCE);const base=await S().importKey('raw',raw,'HKDF',false,['deriveKey'])
  const one=(way,use)=>S().deriveKey({name:'HKDF',hash:'SHA-256',salt,info:new TextEncoder().encode('chimera one-world 1 '+way)},base,{name:'AES-GCM',length:256},false,[use])
  const out=await one(side==='host'?'to page':'to host','encrypt'),into=await one(side==='host'?'to host':'to page','decrypt'),iv=n=>{const b=new Uint8Array(12);new DataView(b.buffer).setBigUint64(4,BigInt(n));return b}
  let sent=0,heard=0;const going=order(),coming=order()
  return {
    // Everything stays in the order it was said in, although each one takes its own time.
    seal(kind,body){const plain=typeof body==='string'?new TextEncoder().encode(body):body,b=new Uint8Array(plain.length+1);b[0]=kind;b.set(plain,1);const n=sent++;return going(()=>S().encrypt({name:'AES-GCM',iv:iv(n)},out,b),v=>new Uint8Array(v))},
    open(b){const n=heard++;return coming(()=>S().decrypt({name:'AES-GCM',iv:iv(n)},into,b),v=>{const a=new Uint8Array(v);if(!a.length||a[0]>PIECE)throw new Error('Not a message');return {kind:a[0],body:a.subarray(1)}})}
  }
}
export const textOf=b=>new TextDecoder('utf-8',{fatal:true}).decode(b)

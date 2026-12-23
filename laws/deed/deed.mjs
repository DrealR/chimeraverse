// A deed is something you did, and the paper that says a thing is yours. Here they are the same thing.
// A thing is its life: every act is one link, signed by whoever held it, tied to the link before.
const C=()=>{const c=globalThis.crypto?.subtle;if(!c)throw Error('This page cannot sign. Open it from localhost, https or the app.');return c}
const ALG={name:'ECDSA',namedCurve:'P-256'},SIG={name:'ECDSA',hash:'SHA-256'},T=new TextEncoder()
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join(''),un=h=>Uint8Array.from(h.match(/../g)??[],x=>parseInt(x,16))
const hash=async s=>hex(await C().digest('SHA-256',T.encode(s)))
const say=l=>JSON.stringify([l.thing,l.n,l.was,l.by,l.to,l.act.what,l.act.joules??0,l.act.at??0])
const ACTS={born:['what'],struck:['what','joules','at'],given:['what']}
const fair=a=>{const may=ACTS[a?.what];if(!may)throw Error('A thing can be born, struck or given. Nothing else.');for(const k in a)if(!may.includes(k))throw Error('A deed has no place for '+k);if(a.what==='struck'&&!(Number.isFinite(a.joules)&&a.joules>=0&&Number.isFinite(a.at??0)))throw Error('That is not a real hit');return a}
// A name is the public half of a pair made on this device. The other half never leaves it.
export async function keys(){const k=await C().generateKey(ALG,false,['sign','verify']);return {name:hex(await C().exportKey('raw',k.publicKey)),sign:async s=>hex(await C().sign(SIG,k.privateKey,T.encode(s)))}}
const good=async(name,sig,s)=>{try{return await C().verify(SIG,await C().importKey('raw',un(name),ALG,false,['verify']),un(sig),T.encode(s))}catch{return false}}
const tip=l=>hash(say(l)+l.sig+(l.yes??''))
async function link(d,act,me,to){const last=d.links.at(-1);if(last&&last.to!==me.name)throw Error('This is not yours');const l={thing:d.thing,n:d.links.length,was:last?await tip(last):'',by:me.name,to:to?.name??me.name,act:fair(act)};l.sig=await me.sign(say(l));if(to)l.yes=await to.sign(say(l));return {thing:d.thing,links:[...d.links,l]}}
export const born=(thing,me)=>link({thing:String(thing).slice(0,60),links:[]},{what:'born'},me)
export async function lived(d,act,me){if(act?.what!=='struck')throw Error('Only a hit can be added this way');return link(d,act,me)}
export async function give(d,me,you){if(!you?.sign)throw Error('Both have to say yes');return link(d,{what:'given'},me,you)}
// Walks the life from the first link. If something was changed, says exactly where.
export async function check(d){let was='',owner=null,n=0
  for(const l of d.links){const bad={ok:false,at:n,owner,lived:Math.max(0,n-1)};try{fair(l.act)}catch{return bad}
    if(l.n!==n||l.thing!==d.thing||l.was!==was||(n?l.by!==owner||l.act.what==='born':l.act.what!=='born')||!await good(l.by,l.sig,say(l)))return bad
    if(l.act.what==='given'?!await good(l.to,l.yes??'',say(l)):l.to!==l.by)return bad
    was=await tip(l);owner=l.to;n++}
  return {ok:n>0,at:n?null:0,owner,lived:d.links.filter(l=>l.act.what==='struck').length}}
export const last=d=>tip(d.links.at(-1))
// The picture is the life, drawn like a tree's rings: a harder hit leaves a wider, brighter ring. All of them always fit.
export function rings(acts){let a=0,h=2166136261;const w=acts.map(x=>.15+Math.sqrt(Math.min(1,x.joules/4e7))),all=w.reduce((s,x)=>s+x,0),k=Math.min(1,24/all||1)
  return acts.map((x,i)=>{for(const c of String(x.joules)){h^=c.charCodeAt(0);h=Math.imul(h,16777619)>>>0}a+=w[i]*k;return {r:+Math.min(1,.12+.88*a/Math.max(24,all*k)).toFixed(6),wide:+(w[i]*k/24).toFixed(6),turn:h%360,lobes:3+(h>>>9)%9,glow:+Math.min(1,x.joules/4e7).toFixed(6)}})}
// Many things, one seal of 32 bytes. Only the seal ever has to be shown.
const pair=(a,b)=>hash('pair'+a+b)
export async function seal(tips){if(!tips.length)throw Error('Nothing to seal');const floors=[await Promise.all(tips.map(t=>hash('leaf'+t)))];while(floors.at(-1).length>1){const f=floors.at(-1),up=[];for(let i=0;i<f.length;i+=2)up.push(i+1<f.length?await pair(f[i],f[i+1]):f[i]);floors.push(up)}
  return {root:floors.at(-1)[0],path:i=>{const p=[];for(const f of floors.slice(0,-1)){const s=i^1;if(s<f.length)p.push([s<i?'L':'R',f[s]]);i>>=1}return p}}}
export async function shown(t,path,root){let h=await hash('leaf'+t);for(const [side,o] of path)h=side==='L'?await pair(o,h):await pair(h,o);return h===root}

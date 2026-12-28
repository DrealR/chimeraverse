// A whole running world written down as plain data, and put into another window's world that began the same way.
//
// A fight is a web: bodies, minds and rules hold on to each other, and some of it remembers things nobody outside can see (kept.mjs).
// Two windows of the same game begin with the same web, thing for thing. So every thing that was there at the beginning has a name
// that means the same in both: the way to it. Those stay where they are and only what is written in them travels. What came later and
// is only data is made new. What came later and has rules in it is found by the place it stands in, if one like it stood there at the
// beginning. Anything else with a rule of its own is something half done (a bolt that is still growing): the world is not calm, and the
// copy waits for the next moment.
//
// Rule: a copy is a stranger's. All of it is looked at before anything is written: how many, how long, what kind, which numbers. It
// can bring numbers, short words and lists. It cannot bring a rule, and nothing of it is ever run.
// Mass: none. No page, no clock and no dice.
export const MOST={rows:60000,cells:4e6,bytes:9.6e7,word:2000,number:1e15}
const thing=v=>v!==null&&(typeof v==='object'||typeof v==='function'),plain=o=>{const p=Object.getPrototypeOf(o);return p===Object.prototype||p===null}
const kind=o=>typeof o==='function'?'rule':Array.isArray(o)?'list':ArrayBuffer.isView(o)?o.constructor.name:o instanceof Map?'map':o instanceof Set?'set':'thing'
const TYPED={Uint8Array,Int8Array,Uint8ClampedArray,Uint16Array,Int16Array,Uint32Array,Int32Array,Float32Array,Float64Array}
// What the law only writes down for the picture: which blocks still have to be drawn. Every page wipes it at its own pictures, and no rule ever reads it.
const NOTE='dirty'
const BAD=new Set(['__proto__','constructor','prototype',NOTE]),okKey=k=>typeof k==='string'&&k.length<=64&&!BAD.has(k)
const no=why=>{throw new Error(why)}
const PAGE=16384
const f64=new Float64Array(1),u32=new Uint32Array(f64.buffer)
// How this browser counts. Adding and multiplying is the same everywhere, but every browser has its own way to work out a sine or a power, and
// the last digit may differ. One digit is enough for two worlds to part, so this goes into the certificate too. Between two windows of one browser it is the same.
const WAYS=['sin','cos','tan','exp','log','log2','log10','asin','acos','atan','cbrt','tanh','sqrt','cosh','atanh']
export function counts(M=Math){
  const f=new Float64Array(1),w=new Uint32Array(f.buffer);let n=2166136261,x=.137
  const put=v=>{f[0]=v===v?v:0;n=Math.imul(n^w[0],16777619);n=Math.imul(n^w[1],16777619)}
  for(let i=0;i<400;i++){x=(x*3.9*(1-x));const far=(x-.5)*(i%7?8:900);for(const k of WAYS)put(M[k](k==='asin'||k==='acos'||k==='atanh'?x*2-1:k==='sqrt'||k.startsWith('log')?x*90:k==='exp'||k==='cosh'?far/90:far));put(M.pow(x+.2,far/60));put(M.atan2(far,x-.5));put(M.hypot(far,x,x*x));put(M.hypot(far,x))}
  return (n>>>0).toString(36)
}
// The words of a rule without what is only said beside them. Two copies of one version may differ in their remarks, never in what they do.
const WORDS=/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g
export const bare=t=>t.replace(WORDS,q=>q[0]==='/'?'':q).replace(/\s+/g,' ')
export function makeWhole({told,hidden}){
  const own=(o,h)=>Object.keys(o).filter(k=>k!==NOTE&&(!h||'value' in Object.getOwnPropertyDescriptor(o,k))) // what a maker works out when asked is not memory
  // Everything that can be reached from one thing, with the place it stands in. A place is [how, which, …]: p property, k and v of a map, e of a set, s remembered, h held for good.
  function around(o,h,see){
    if(h)h.forEach((t,k)=>{t.held.forEach((v,i)=>see(v,['h',k,i]));t.set.forEach((v,i)=>see(v,['s',k,i]))})
    if(typeof o==='function'||ArrayBuffer.isView(o))return
    if(o instanceof Map){let i=0;for(const [a,b] of o){see(a,['k',i]);see(b,thing(a)?['i',i]:['v',a]);i++}}
    else if(o instanceof Set){let i=0;for(const a of o)see(a,['e',i++])}
    else for(const k of own(o,h))see(o[k],['p',k])
  }
  const at=(o,h,[how,a,b])=>{if(how==='h')return h?.[a]?.held[b];if(how==='s')return h?.[a]?.set[b];if(how==='p')return !(o instanceof Map)&&!(o instanceof Set)&&Object.hasOwn(o,a)?o[a]:undefined;if(how==='v')return o instanceof Map?o.get(a):undefined;if(how==='k')return o instanceof Map?[...o.keys()][a]:undefined;if(how==='i')return o instanceof Map?[...o.values()][a]:undefined;if(how==='e')return o instanceof Set?[...o][a]:undefined}
  const place=(w,p)=>`${w}/${p[0]}${p[1]}${p.length>2?','+p[2]:''}`
  // The names of the beginning. Taken once, before the first step.
  function births(roots,pieces=false){
    const by=new Map,names=new Map,todo=[];const see=(v,w)=>{if(thing(v)&&!names.has(v)){names.set(v,w);by.set(w,v);todo.push(v)}};roots.forEach((r,i)=>see(r,'#'+i))
    let n=0
    function more(limit=Infinity){
      for(const end=n+limit;n<todo.length&&n<end;n++){const o=todo[n],w=names.get(o);around(o,told(o),(v,p)=>{if(thing(v))see(v,place(w,p))})}
      return n<todo.length
    }
    if(pieces)return {by,names,more}
    more()
    return {by,names}
  }
  const print=(h,v)=>{if(typeof v==='number'){f64[0]=v===v?v:NaN;return Math.imul(Math.imul(h^u32[0],16777619)^u32[1],16777619)}const t=v===undefined?'u':String(v);for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return Math.imul(h^(typeof v==='string'?7:9),16777619)}
  let why='' // what stood in the way of the last copy, for whoever looks for it
  const text=new WeakMap,make=(o,h)=>{let n=2166136261;if(typeof o==='function'){n=text.get(o);if(n===undefined){n=print(2166136261,bare(String(o)));text.set(o,n)}}for(const t of h??[])n=print(print(n,t.set.length),t.held.length);return n>>>0} // which maker made this
  const face=o=>{let n=2166136261;if(ArrayBuffer.isView(o)||o instanceof Map||o instanceof Set)return n;for(const k of Object.keys(o)){n=print(n,k);const v=o[k];n=thing(v)?print(n,kind(v)):print(n,v)}return n>>>0} // what never changes: two windows only make sure it is the same

  // What this game is made of: every thing of the beginning, the words its rules are written in, and how long its lists are. Two windows
  // only share a world if this is the same, so an old window that was left open cannot walk into a newer game.
  function made(B){let n=2166136261;for(const [w,o] of B.by){n=print(n,w);n=print(n,kind(o));n=print(n,make(o,told(o)));if(ArrayBuffer.isView(o)||Array.isArray(o)&&Object.isFrozen(o))n=print(n,o.length)}return `${B.by.size}.${(n>>>0).toString(36)}`}

  // The whole of it as rows. Null while something in it is half done: ask again a step later.
  function pack(roots,B){
    const id=new Map,rows=[],todo=[],from=[],called=[];let calm=true
    const ref=(v,n,p)=>{if(!thing(v))return v;let k=id.get(v);if(k===undefined){k=id.size;id.set(v,k);todo.push(v);from.push([n,p])}return {r:k}}
    roots.forEach(r=>ref(r,-1,null))
    for(let n=0;n<todo.length&&calm;n++){
      const o=todo[n],h=told(o),w=B.names.get(o),q={},what=kind(o),[pn,pp]=from[n];rows.push(q)
      if(w!==undefined)called[n]=q.w=w
      else if(h||what==='rule'||pp[0]==='h'){const over=called[pn];if(over===undefined||pp[0]!=='h'&&!B.by.has(place(over,pp))){calm=false;why=`${over??'something new'} ${pp.join(' ')} (${what})`;break}called[n]=place(over,pp);q.p=[pn,...pp];q.y=make(o,h)}
      else if(what==='thing'&&!plain(o)){calm=false;why=`${called[pn]??'something new'} ${pp.join(' ')} (${o.constructor?.name})`;break}
      q.d=what;if(h)q.t=h.map((t,k)=>({s:t.set.map((v,i)=>ref(v,n,['s',k,i])),h:t.held.map((v,i)=>ref(v,n,['h',k,i]))}))
      if(what==='rule')continue
      const still=Object.isFrozen(o)&&!ArrayBuffer.isView(o)&&what!=='map'&&what!=='set'
      if(still&&(w!==undefined||q.p)){q.c=face(o);q.o=[];for(const k of own(o,h))if(thing(o[k]))q.o.push([k,ref(o[k],n,['p',k])]);continue}
      if(still)q.f=true
      if(ArrayBuffer.isView(o))q.a=o.slice()
      else if(what==='map'){q.m=[];let i=0;for(const [a,b] of o){q.m.push(ref(a,n,['k',i]),ref(b,n,thing(a)?['i',i]:['v',a]));i++}}
      else if(what==='set'){let i=0;q.e=[...o].map(v=>ref(v,n,['e',i++]))}
      else{const keys=own(o,h);if(what==='list'&&keys.length===o.length)q.l=o.map((v,k)=>ref(v,n,['p',String(k)]));else{if(what==='list')q.n=o.length;q.k=keys;q.v=keys.map(k=>ref(o[k],n,['p',k]))}}
    }
    return calm?{rows}:null
  }

  // Look at a stranger's copy, and find out which of our things each row speaks of. Nothing is written yet. Throws with the reason.
  function check(world,roots,B){
    const rows=world?.rows;if(!Array.isArray(rows)||!rows.length||rows.length>MOST.rows)no('How many things?');let cells=0,bytes=0
    const it=new Array(rows.length),fresh=[],mine=new Array(rows.length)
    const count=v=>{if(!Array.isArray(v))no('Not a list');cells+=v.length;if(cells>MOST.cells)no('Too much');return v}
    const good=v=>{switch(typeof v){case 'number':if(Number.isFinite(v)&&Math.abs(v)>MOST.number)no('A number beyond everything');return;case 'string':if(v.length>MOST.word)no('A word too long');return;case 'boolean':case 'undefined':return;case 'object':if(v===null)return;if(Object.keys(v).length!==1||!Number.isInteger(v.r)||v.r<0||v.r>=rows.length)no('Points at nothing');return;default:no('Not data')}}
    const key=k=>{if(!okKey(k))no('Not a name');return k}
    rows.forEach((q,n)=>{
      if(!q||typeof q!=='object'||Array.isArray(q)||typeof q.d!=='string')no('Not a row');let o
      if(q.w!==undefined){if(typeof q.w!=='string'||q.w.length>600)no('Not a name');o=B.by.get(q.w);if(!o)no('Not in this world: '+q.w.slice(0,80));if(kind(o)!==q.d)no('Another kind of thing')}
      else if(q.p!==undefined){const p=q.p;if(!Array.isArray(p)||p.length<3||p.length>4||!Number.isInteger(p[0])||p[0]<0||p[0]>=n||!'hspkvie'.includes(p[1])||typeof p[1]!=='string'||thing(p[2])||p[1]==='p'&&!okKey(p[2]))no('Stands nowhere')
        const over=it[p[0]];if(!mine[p[0]])no('Stands in nothing lasting');o=at(over,told(over),p.slice(1));if(!thing(o)||kind(o)!==q.d||make(o,told(o))!==q.y)no('Something else stands there')}
      else{if(q.d==='rule'||q.t!==undefined)no('A copy brings no rules');o=q.d==='list'?[]:q.d==='map'?new Map:q.d==='set'?new Set:q.d==='thing'?{}:TYPED[q.d]?null:no('Unknown kind');fresh.push(n)}
      mine[n]=q.w!==undefined||q.p!==undefined
      const h=mine[n]?told(o):null
      if(q.t!==undefined||h){if(!h||!Array.isArray(q.t)||q.t.length!==h.length)no('Remembers other things');q.t.forEach((t,k)=>{if(!Array.isArray(t?.s)||t.s.length!==h[k].set.length||!Array.isArray(t.h)||t.h.length!==h[k].held.length)no('Remembers other things');count(t.s).forEach(good);count(t.h).forEach(good)})}
      if(q.d==='rule'){it[n]=o;return}
      if(q.c!==undefined){if(!mine[n]||!Object.isFrozen(o)||face(o)!==q.c)no('Began in another way');count(q.o).forEach(e=>{if(!Array.isArray(e)||e.length!==2||!Object.hasOwn(o,key(e[0])))no('Not a name');good(e[1])});it[n]=o;return}
      if(o&&Object.isFrozen(o)&&!ArrayBuffer.isView(o)&&q.d!=='map'&&q.d!=='set')no('This one never changes')
      if(TYPED[q.d]){const a=q.a;if(!ArrayBuffer.isView(a)||a.constructor!==TYPED[q.d]||o&&a.length!==o.length)no('A list of another length');bytes+=a.byteLength;if(bytes>MOST.bytes)no('Too much');it[n]=o??a.slice();return}
      if(q.d==='map'){if(count(q.m).length%2)no('Half a pair');q.m.forEach(good)}
      else if(q.d==='set')count(q.e).forEach(good)
      else if(q.l!==undefined){if(q.d!=='list')no('Not a list');count(q.l).forEach(good)}
      else{if(count(q.k).length!==count(q.v).length)no('Names without things');q.k.forEach(key);q.v.forEach(good);if(new Set(q.k).size!==q.k.length)no('The same name twice');if(q.d==='list'&&(!Number.isInteger(q.n)||q.n<0||q.n>1e6||q.k.some(k=>!/^\d{1,7}$/.test(k)||+k>=q.n)))no('Not a list')
        // Where ours has a number, a word is not a number. The law would do sums with it.
        if(mine[n]&&q.d==='thing')q.k.forEach((k,i)=>{const a=Object.hasOwn(o,k)?typeof o[k]:'undefined',b=typeof q.v[i];if(a==='number'&&b==='string'||a==='string'&&b==='number')no('A word where a number stands: '+k)})}
      it[n]=o
    })
    roots.forEach((r,i)=>{if(it[i]!==r)no('Another beginning')})
    // What is held for good cannot be set, so it has to be the very thing we hold.
    const un=v=>v!==null&&typeof v==='object'?it[v.r]:v
    rows.forEach((q,n)=>{if(q.t){const h=told(it[n]);q.t.forEach((t,k)=>t.h.forEach((v,i)=>{if(!Object.is(un(v),h[k].held[i]))no('Holds something else')}))}if(q.c!==undefined)q.o.forEach(([k,v])=>{if(un(v)!==it[n][k])no('Holds something else')})})
    return {rows,it,un}
  }

  // Write it. Only ever with what `check` gave back.
  function put({rows,it,un}){
    rows.forEach((q,i)=>{
      const o=it[i];if(q.t){const h=hidden(o);q.t.forEach((t,k)=>h[k].write(t.s.map(un)))}
      if(q.d==='rule'||q.c!==undefined)return
      if(q.a){if(q.w!==undefined||q.p!==undefined)o.set(q.a)}
      else if(q.m){o.clear();for(let k=0;k<q.m.length;k+=2)o.set(un(q.m[k]),un(q.m[k+1]))}
      else if(q.e){o.clear();for(const v of q.e)o.add(un(v))}
      else if(q.l){o.length=q.l.length;q.l.forEach((v,k)=>{o[k]=un(v)});if(Object.keys(o).length!==o.length)for(const k of Object.keys(o))if(!/^\d+$/.test(k))delete o[k]}
      else{const h=told(o);if(q.n!==undefined){o.length=0;o.length=q.n}else{const want=new Set(q.k);for(const k of own(o,h))if(!want.has(k))delete o[k];const now=own(o,h);if(!h&&(now.length!==q.k.length||now.some((k,j)=>k!==q.k[j])))for(const k of now)delete o[k]}q.k.forEach((k,j)=>{o[k]=un(q.v[j])})}
    })
    rows.forEach((q,i)=>{if(q.f)Object.freeze(it[i])})
  }

  // One number for the whole world: what is in it, in what order, and who holds on to whom. The same number means the same world.
  // turn: a very long list (every brick of a town) is read one page at a time, another page for every turn, so that looking costs nothing you could notice.
  function sum(roots,turn=null){
    let h=2166136261;const seen=new Map,todo=[],mix=v=>{h=Math.imul(h^v,16777619)}
    const val=v=>{if(v===null)mix(1);else if(typeof v==='number'){f64[0]=v===v?v:NaN;mix(u32[0]);mix(u32[1])}else if(typeof v==='object'||typeof v==='function'){let k=seen.get(v);if(k===undefined){k=seen.size;seen.set(v,k);todo.push(v)}mix(k)}else if(typeof v==='string'){for(let i=0;i<v.length;i++)mix(v.charCodeAt(i));mix(5)}else mix(v===undefined?2:v?3:4)}
    roots.forEach(val)
    while(todo.length){
      const o=todo.pop(),m=told(o);if(m)for(const q of m){q.set.forEach(val);q.held.forEach(val)}
      if(typeof o==='function')continue
      if(ArrayBuffer.isView(o)){mix(o.length);if(turn!==null&&o.byteLength>PAGE*2&&o.byteOffset%4===0){const pages=Math.ceil(o.byteLength/PAGE),from=turn%pages*PAGE,l=new Uint32Array(o.buffer,o.byteOffset+from,Math.min(PAGE,o.byteLength-from)>>2);for(let i=0;i<l.length;i++)h=Math.imul(h^l[i],16777619)}else if(o.byteOffset%4===0){const l=new Uint32Array(o.buffer,o.byteOffset,o.byteLength>>2);for(let i=0;i<l.length;i++)h=Math.imul(h^l[i],16777619);const b=new Uint8Array(o.buffer,o.byteOffset,o.byteLength);for(let i=l.length*4;i<b.length;i++)mix(b[i])}else for(const v of o)val(v)}
      else if(Array.isArray(o)){mix(o.length);for(let i=0;i<o.length;i++)val(o[i])}
      else if(o instanceof Map){mix(o.size);for(const [k,v] of o){val(k);val(v)}}
      else if(o instanceof Set){mix(o.size);for(const v of o)val(v)}
      else for(const k of own(o,m)){val(k);val(o[k])}
    }
    return h>>>0
  }
  return {births,made,pack,check,put,sum,make,why:()=>why}
}

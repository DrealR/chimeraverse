// What one window may say to another.
//
// Rule: a message is a stranger's. Nothing in it is used as it came. Every field is looked at by name, every number is put within
// bounds, every word has to be one we know, and what is left is written down new. Whatever else is in there is never looked at.
// Nothing from a message is run, and nothing from it is ever shown as part of a page. Mass: none. No page, no clock and no dice.
export const STROKE=64,ROWS=24,PRESSES=48,STEPS=1200,MOST=1e6,FINE=32768,PEOPLE=8 // points in a drawing, names in a list, presses in one message, steps in one message, the largest number, parts of one, windows in one world
const list=(v,most)=>Array.isArray(v)&&v.length<=most
const num=v=>typeof v==='number'&&v===v?Math.round(Math.max(-MOST,Math.min(MOST,v))*FINE)/FINE+0:null // the same rounding everywhere, and never minus nothing
const three=v=>{if(!Array.isArray(v)||v.length!==3)return null;const o=v.map(num);return o.includes(null)?null:o}
const whole=(v,most=Number.MAX_SAFE_INTEGER,least=0)=>Number.isSafeInteger(v)&&v>=least&&v<=most
const name=v=>typeof v==='string'&&/^[a-z]{1,16}$/i.test(v)
const id=v=>typeof v==='string'&&/^[a-z0-9]{6,24}$/.test(v),cert=v=>typeof v==='string'&&/^[\w.:~-]{1,160}$/.test(v)

// A drawing of any length, as the one that travels: evenly spread points, with both ends.
export const thin=p=>!Array.isArray(p)||p.length<=STROKE?p:Array.from({length:STROKE},(_,i)=>p[Math.round(i*(p.length-1)/(STROKE-1))])
function drawn(p){if(!list(p,STROKE)||!p.length)return null;const o=[];let last=-1/0;for(const q of p){const v=three(q);if(!v||v[2]<last)return null;last=v[2];o.push(v)}return o}

// Everything hands can ask for (arena.mjs `clean`, climb.mjs `asked`, awaken.world.mjs `shape`). once: it happens on the step it is pressed. The rest is held.
const yes=v=>v===true?true:null,flag=v=>typeof v==='boolean'?v:null,names=v=>list(v,ROWS)?v.filter(name):null,known=v=>name(v)?v:null,who=v=>whole(v,63)?v:null
const jobs=v=>{if(Array.isArray(v))return names(v);if(!v||typeof v!=='object')return null;const o={};for(const k of ['quick','heavy','jump','run','boost','rise','drop','dodge','out','chase','gear'])if(v[k]===true)o[k]=true;return o}
const RULES=[['move',three],['boost',yes],['guard',yes],['pouring',yes],['gather',yes],['bear',yes],['own',yes],['holding',yes],['will',yes],['pull',yes],['push',yes],['small',yes],['big',yes],['myself',yes,1],
  ['wake',yes,1],['let',yes,1],['dare',yes,1],['quit',yes,1],['call',v=>v===true?true:whole(v,255)?v:null,1],['grab',flag,1],['full',flag,1],['auto',flag],
  ['throw',v=>v===true?true:three(v),1],['lean',v=>v===false?false:num(v)===null||!Number.isFinite(v)?null:Math.max(0,Math.min(2,num(v)))],['tilt',three],['along',three],['gaze',three],['placing',yes],['aim',v=>Array.isArray(v)?three(v):known(v)],
  ['locks',who],['late',yes],['stays',yes],['say',v=>typeof v==='string'&&v.length<=400?v:null,1],
  ['seat',v=>whole(v,29,-1)?v:null,1],['fieldRound',v=>whole(v,1e7,1)?v:null,1],['fieldSide',v=>whole(v,30,-30)&&v?v:null,1],['join',v=>v===-2||whole(v,29)?v:null,1],
  ['target',who],['mate',who],['give',who],['mend',who],['power',known,1],['act',known,1],['stroke',drawn,1],['jobs',jobs],['on',names]]
export const FIELDS=Object.freeze(RULES.map(r=>r[0])),ONCE=Object.freeze(RULES.filter(r=>r[2]).map(r=>r[0]))

// Somebody's hands, written new. Nothing that can be read as hands is null: that body gets none.
export function hands(x){
  if(!x||typeof x!=='object'||Array.isArray(x)||ArrayBuffer.isView(x))return null
  const o={};for(const [k,read] of RULES){const v=Object.hasOwn(x,k)?x[k]:undefined;if(v===undefined||v===null)continue;const w=read(v);if(w!==null)o[k]=w}
  return o
}
// What somebody pressed here that would never reach the others, because nobody wrote it into the list above. A test asks this of the real page.
export const lost=h=>h?Object.keys(h).filter(k=>h[k]!==null&&h[k]!==undefined&&(h[k]!==false||FIELDS.includes(k)&&['lean','grab','full','auto'].includes(k))).filter(k=>!FIELDS.includes(k)||RULES.find(r=>r[0]===k)[1](k==='stroke'?thin(h[k]):h[k])===null):[]
// What goes on when the next press has not come: what is held stays held, what was done is done.
export const lasting=h=>h&&Object.fromEntries(Object.entries(h).filter(([k])=>!ONCE.includes(k)).map(([k,v])=>k==='jobs'&&Array.isArray(v)?[k,[]]:[k,v]))
// Two presses for one step: the newer one, and what was only done in the older one.
export function merge(a,b){
  if(!a||!b)return b??a;const o={...b}
  for(const k of ONCE)if(k in a&&!(k in o))o[k]=a[k]
  if(Array.isArray(a.jobs)&&a.jobs.length)o.jobs=[...new Set([...a.jobs,...(Array.isArray(b.jobs)?b.jobs:[])])].slice(0,ROWS)
  return o
}
export const same=(a,b)=>a===b||JSON.stringify(a)===JSON.stringify(b)

// The words beside the hands: who came, who went, and that a body wants to fly out (to a world, or −1: wherever is next).
const WORLDS=16
const WORDS={came:(w,n)=>w.length===3&&id(w[1])&&whole(w[2],n-1,-1),went:w=>w.length===2&&id(w[1]),out:(w,n)=>w.length===3&&whole(w[1],n-1)&&whole(w[2],WORLDS-1,-1)}
export const word=(w,n)=>Array.isArray(w)&&typeof w[0]==='string'&&Object.hasOwn(WORDS,w[0])&&WORDS[w[0]](w,n)?[...w]:null
const wordsOf=(v,n,most=PEOPLE*2)=>{if(!list(v,most))return null;const o=v.map(w=>word(w,n));return o.includes(null)?null:o}

// Steps in a row, small: 0 stands for "the same as the step before", and words only where there are any.
export function pack(steps){let was=null;return steps.map(s=>{const row=s.hands.map((h,i)=>was&&same(was[i],h)?0:h);was=s.hands;return s.words.length?[...row,s.words]:row})}
export function unpack(rows,n){
  if(!list(rows,STEPS))return null;let was=null;const out=[]
  for(const r of rows){if(!list(r,n+1)||r.length<n)return null;const h=[];for(let i=0;i<n;i++){if(r[i]===0){if(!was)return null;h.push(was[i])}else h.push(r[i]===null?null:hands(r[i]))}const words=r.length>n?wordsOf(r[n],n):[];if(!words)return null;was=h;out.push({hands:h,words})}
  return out
}

// The presses of one window, the same way: 0 is "as before".
export function packPresses(list){const was=new Map;return list.map(e=>[e.hands.map(([b,h])=>{const again=was.has(b)&&same(was.get(b),h);was.set(b,h);return [b,again?0:h]}),e.words])}

// ---- one message
const LINE=(v,n)=>{if(!list(v,PEOPLE))return null;const o=v.map(q=>Array.isArray(q)&&q.length===2&&id(q[0])&&whole(q[1],n-1,-1)?[q[0],q[1]]:null);return o.includes(null)?null:o}
const CHECK={
  hello:()=>({}),
  here:(m,n)=>{const line=LINE(m.line,n);return line&&whole(m.r)&&whole(m.n)&&whole(m.b)&&cert(m.birth)&&(m.to===undefined||id(m.to))?{r:m.r,n:m.n,b:m.b,birth:m.birth,line,...(m.to?{to:m.to}:null)}:null},
  ask:m=>cert(m.birth)?{birth:m.birth,sit:m.sit===true}:null,
  no:m=>id(m.to)&&['other','full','later'].includes(m.why)?{to:m.to,why:m.why}:null,
  steps:(m,n)=>{const l=unpack(m.list,n),a=m.a===undefined?[]:list(m.a,PEOPLE)&&m.a.every(q=>Array.isArray(q)&&q.length===2&&id(q[0])&&whole(q[1]))?m.a.map(q=>[q[0],q[1]]):null,c=m.c===undefined?null:Array.isArray(m.c)&&m.c.length===3&&whole(m.c[0])&&['mark','whole'].includes(m.c[1])&&whole(m.c[2],4294967295)?[...m.c]:undefined
    return l&&a&&c!==undefined&&whole(m.r)&&whole(m.b)&&whole(m.at)&&(m.to===undefined||id(m.to))?{r:m.r,b:m.b,at:m.at,list:l,a,c,...(m.to?{to:m.to}:null)}:null},
  press:(m,n)=>{if(!whole(m.q)||!list(m.list,PRESSES))return null;const was=new Map,l=m.list.map(e=>{if(!Array.isArray(e)||e.length!==2||!list(e[0],n))return null;const h=e[0].map(p=>{if(!Array.isArray(p)||p.length!==2||!whole(p[0],n-1))return null;const v=p[1]===0?was.get(p[0])??null:hands(p[1]);was.set(p[0],v);return [p[0],v]}),s=wordsOf(e[1],n,4);return h.includes(null)||!s||s.some(w=>w[0]!=='out')?null:{hands:h,words:s}});return l.includes(null)?null:{q:m.q,list:l}},
  gap:m=>whole(m.from)&&whole(m.to)&&m.to>=m.from&&m.to-m.from<STEPS?{from:m.from,to:m.to}:null,
  bye:m=>whole(m.n)?{n:m.n}:null,
  pass:m=>id(m.to)&&whole(m.n)?{to:m.to,n:m.n}:null,
  claim:m=>whole(m.r,1e9)&&whole(m.n)?{r:m.r,n:m.n}:null,
  alive:m=>whole(m.n)?{n:m.n,hidden:m.hidden===true}:null,
  // The copy itself is looked at by the one who knows what a world is made of (whole.mjs). Here only its envelope.
  copy:(m,n)=>{const line=LINE(m.line,n);return id(m.to)&&line&&whole(m.r)&&whole(m.b)&&whole(m.n)&&whole(m.sum,4294967295)&&m.world!==null&&typeof m.world==='object'?{to:m.to,r:m.r,b:m.b,n:m.n,sum:m.sum,line,world:m.world}:null}
}
// A message as we understand it, or null. w: which shared world. id: which window says it. n: how many bodies there are.
export function heard(m,n=2){
  try{
    if(!m||typeof m!=='object'||Array.isArray(m)||typeof m.k!=='string'||!Object.hasOwn(CHECK,m.k)||!id(m.w)||!id(m.id))return null
    const k=m.k,o=CHECK[k](m,n);return o&&{k,w:m.w,id:m.id,...o}
  }catch{return null}
}

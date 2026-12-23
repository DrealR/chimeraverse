// Many questions are one question: the best way across a map where no step ever pays you back.
// Dijkstra's search (1959) answers it. Turn your question into such a map and it is already solved.
// A map is next(place) -> [[place, step], ...]. Places are strings.
const real=n=>typeof n==='number'&&Number.isFinite(n)
// Ties open in the order of their names, so every device takes the same road however the map was listed.
const before=(a,b,better)=>better(a.v,b.v)||a.v===b.v&&a.p<b.p
function heap(better){const h=[];return{get size(){return h.length},
  push(x){let i=h.push(x)-1;while(i){const u=(i-1)>>1;if(!before(h[i],h[u],better))break;[h[i],h[u]]=[h[u],h[i]];i=u}},
  pop(){const top=h[0],end=h.pop();if(h.length){h[0]=end;for(let i=0;;){let s=i;for(const k of [2*i+1,2*i+2])if(k<h.length&&before(h[k],h[s],better))s=k;if(s===i)break;[h[i],h[s]]=[h[s],h[i]];i=s}}return top}}}
function search(from,next,{to,limit=1e5},{start,join,better,check}){
  const best=new Map([[from,start]]),back=new Map(),done=new Set(),open=heap(better);open.push({v:start,p:from})
  while(open.size){const {v,p}=open.pop();if(done.has(p))continue;done.add(p);if(p===to)break
    if(done.size>limit)throw Error('This map is too big, or the place is not on it.')
    for(const [q,step] of next(p)||[]){const c=check(step,p,q);if(c===null||done.has(q))continue
      const n=join(v,c),old=best.get(q)
      if(old===undefined||better(n,old)){best.set(q,n);back.set(q,p);open.push({v:n,p:q})}}}
  const cost=p=>done.has(p)?best.get(p):null
  return Object.freeze({cost,road(p){if(!done.has(p))return null;const r=[p];while(r[0]!==from)r.unshift(back.get(r[0]));return r}})}
// Costs add up: time, energy lost, distance.
export const cheapest=(from,next,o={})=>search(from,next,o,{start:0,join:(a,c)=>a+c,better:(a,b)=>a<b,check(c,p,q){
  if(!real(c)||c<0)throw Error(`The step from ${p} to ${q} pays you back or is not a number. If something falls there, count its height too.`);return c}})
// Shares multiply: what is left of a sound after each wall. A logarithm would turn this into adding, but devices
// may round logarithms differently, so we multiply and every device gets the same answer.
export const strongest=(from,next,o={})=>search(from,next,o,{start:1,join:(a,s)=>a*s,better:(a,b)=>a>b,check(s,p,q){
  if(!real(s)||s<0||s>1)throw Error(`The step from ${p} to ${q} makes more than it was given, or is not a number.`);return s===0?null:s}})
// The narrowest pipe decides: how big a body fits, how much gets through. An old algorithms homework asked it. Adding up
// upside-down widths is not enough (the test shows why), so the join itself is "keep the smaller one".
export const widest=(from,next,o={})=>search(from,next,o,{start:Infinity,join:(a,w)=>Math.min(a,w),better:(a,b)=>a>b,check(w,p,q){
  if(!real(w)||w<0)throw Error(`The step from ${p} to ${q} has no width a body could use.`);return w===0?null:w}})
// Falling seems to pay you back. It doesn't: height became speed. Count the height at both ends and only the real
// loss is left. To get the plain cost back: add the height where you end, take away the height where you began.
export const level=(next,height)=>p=>(next(p)||[]).map(([q,c,...rest])=>{const a=height(p),b=height(q),n=c-(b-a)
  return [q,n<0&&n>-1e-9*(Math.abs(c)+Math.abs(a)+Math.abs(b))?0:n,...rest]})
// A tank, a key, a time of day: anything you carry becomes part of the place. Steps are [place, cost, burn].
export function carry(from,next,{full,fills=[]}){
  const wet=new Set(fills),name=(p,left)=>JSON.stringify([p,left]),ends=new Map()
  const w=cheapest(name(from,full),s=>{const [p,left]=JSON.parse(s);if(!ends.has(p))ends.set(p,new Set());ends.get(p).add(s)
    return (next(p)||[]).filter(e=>real(e[2])&&e[2]>=0&&e[2]<=left).map(([q,c,burn])=>[name(q,wet.has(q)?full:left-burn),c])})
  const best=p=>[...ends.get(p)||[]].sort((a,b)=>w.cost(a)-w.cost(b)||(a<b?-1:1))[0]
  return Object.freeze({cost:p=>best(p)?w.cost(best(p)):null,road:p=>best(p)?w.road(best(p)).map(s=>JSON.parse(s)[0]):null})}

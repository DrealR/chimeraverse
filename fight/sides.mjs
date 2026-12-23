// Two ways to stand together. A bond is two notes that pull on each other, by
// free choice. A pact is one hand that pulls on many and is pulled by none.
// The same law of beats decides when either of them holds.
//
// Rule: everything here. Notes are in radians an hour, measured from the
// world's own beat. Only plus, minus, times, divide and square root are used,
// so two machines agree to the last digit.
const {sqrt,abs,min,max,round,floor}=Math
export const PI=3.141592653589793,TAU=6.283185307179586
export const PULL=.25,HAND=1.6 // radians an hour, for a whole bond and for a whole debt
const finite=(x,what='a number')=>{if(typeof x!=='number'||x-x!==0)throw new RangeError(what+' must be finite');return x}
export const wrap=x=>x-TAU*round(x/TAU)
const angle=x=>{if(typeof x!=='number'||!(abs(x)<=1e9))throw new RangeError('an angle must be finite and under a billion');return x}
// The sine as a short sum. Its error stays under one part in a billion.
export function sine(x){
  x=wrap(angle(x));if(x>PI/2)x=PI-x;else if(x<-PI/2)x=-PI-x
  const q=x*x;return x*(1-q/6*(1-q/20*(1-q/42*(1-q/72*(1-q/110*(1-q/156))))))
}
export const cosine=x=>sine(angle(x)+PI/2>1e9?x-3*PI/2:x+PI/2)

export const laws=Object.freeze({
  // Two friends hold while the gap between their notes is smaller than both pulls together (Adler, 1946).
  pair:(gap,bond)=>abs(gap)<2*PULL*bond,
  // One hand holds a note while the note is no further from his than his pull.
  hand:(gap,pull)=>abs(gap)<pull,
  // Help that arrives in tune arrives whole. Out of tune, part of it goes back to the atom.
  arrives:gap=>(1+cosine(gap))/2,
  // A bond is only as strong as the less willing of the two.
  bond:(mine,yours)=>min(mine,yours),
  // His hand is as heavy as what you still owe.
  debt:(owed,full)=>HAND*min(1,owed/full),
  // You slip his hand when your friends together pull harder than he does.
  slip:(friends,hand)=>friends>hand
})
export const says=Object.freeze({
  pair:'Two friends stay in step while their pull is bigger than the difference between them.',
  hand:'He can hold you while his pull is bigger than the distance to his note.',
  arrives:'Help from someone you are in tune with arrives whole. Out of tune, some goes back to the Super Atom.',
  bond:'A bond is only as strong as the one who wants it less. Nobody can force one.',
  debt:'The more you still owe him, the harder his hand pulls.',
  slip:'When your friends pull harder than he does, his hand comes off.'
})
export const slip=laws.slip,friendPull=bonds=>{let n=0;for(const w of bonds)n+=w;return n*PULL}
// Whole joules, never more than was given.
export const arrives=(joules,gap)=>{if(!Number.isSafeInteger(joules)||joules<0)throw new RangeError('whole joules');return round(joules*min(1,laws.arrives(gap)+1e-9))}

// How well notes hold together, from 0 to 1. This is Kuramoto's r.
export function order(phases){
  if(!phases.length)return {r:0,x:0,y:0};let x=0,y=0;for(const p of phases){x+=cosine(p);y+=sine(p)}
  x/=phases.length;y/=phases.length;return {r:min(1,sqrt(x*x+y*y)),x,y}
}
function check(n,ties){for(const [a,b,w] of ties)if(!(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>=0&&a<n&&b<n&&a!==b&&w>=0&&w<=1))throw new RangeError('a tie joins two who are here')}
// Who is tied to whom, directly or through others. Biggest group first.
export function knots(n,ties,floor=0){
  check(n,ties);const up=Array.from({length:n},(_,i)=>i),top=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i}
  for(const [a,b,w] of ties)if(w>floor){const i=top(a),j=top(b);if(i!==j)up[max(i,j)]=min(i,j)}
  const sets=new Map();for(let i=0;i<n;i++){const t=top(i);sets.has(t)?sets.get(t).push(i):sets.set(t,[i])}
  return [...sets.values()].filter(s=>s.length>1).sort((a,b)=>b.length-a.length||a[0]-b[0])
}
// Will a web of friends hold? Share out every difference along the ties the way
// current shares out along wires. The web holds while no tie has to carry more
// than its own pull (Dorfler, Chertkov and Bullo, 2013). Exact for a tree (while no
// bond in it is hundreds of times weaker than another), close for a small web, careful for a big one: under 1 it has always held, and loops
// of friends can carry it on to 1.3 or even 2. The worst tie is the first to go.
// Read it for a web that stands still. In a living one feelings move every beat by the hour: the same healthy side
// can read 1 one day and 90 the next, so it is no warning light.
export function strain(note,ties){
  const n=note.length;note.forEach(v=>finite(v,'a note'));check(n,ties)
  const b=new Float64Array(n);for(const set of knots(n,ties)){let m=0;for(const i of set)m+=note[i];m/=set.length;for(const i of set)b[i]=note[i]-m}
  let rr=0,most=0;for(const v of b){rr+=v*v;most=max(most,abs(v))}finite(rr,'the difference between notes')
  // Worked out at a size a number can hold. A power of two changes no bit of an ordinary answer.
  let size=1;while(most/size>=2)size*=2;while(most>0&&most/size<1)size/=2
  rr=0;for(let i=0;i<n;i++){b[i]/=size;rr+=b[i]*b[i]}
  const x=new Float64Array(n),r=b.slice(),p=b.slice(),q=new Float64Array(n),stop=rr*1e-18
  for(let k=0;k<4*n&&rr>stop&&rr>0;k++){
    q.fill(0);for(const [i,j,w] of ties){const f=PULL*w*(p[i]-p[j]);q[i]+=f;q[j]-=f}
    let pq=0;for(let i=0;i<n;i++)pq+=p[i]*q[i];if(!(pq>0))break
    const a=rr/pq;let next=0;for(let i=0;i<n;i++){x[i]+=a*p[i];r[i]-=a*q[i];next+=r[i]*r[i]}
    for(let i=0;i<n;i++)p[i]=r[i]+next/rr*p[i];rr=next
  }
  let worst=0,at=null;for(const [i,j,w] of ties)if(w>0){const g=abs(x[i]-x[j])*size;if(g>worst){worst=g;at=[min(i,j),max(i,j)]}}
  // The pulls have to add up to the differences. Where they never do, no bond here is strong enough, and the weakest goes first.
  const loud=note.reduce((m,v)=>max(m,abs(v)),0)*1e-9/size;if(r.some(v=>!(abs(v)<=max(1e-3,loud)))){worst=Infinity;const [i,j]=ties.filter(t=>t[2]>0).reduce((a,t)=>t[2]<a[2]?t:a);at=[min(i,j),max(i,j)]}
  return {worst,at}
}
export const holds=(note,ties)=>strain(note,ties).worst<1
// One step of the beat for everyone, in hours. `went` keeps how far each note
// has turned, so a slip can be seen and not guessed.
const PARTS=4 // looks at least this often each hour, however many hours are asked for
export function turnNotes({note,phase,went,ties,hand,lead},hours){
  if(typeof hours!=='number'||!(hours>=0&&hours<=1e4))throw new RangeError('0 to 10000 hours')
  const n=note.length;for(const list of [note,phase,went,...(hand?[hand]:[])]){if(list.length!==n)throw new RangeError('one number each');for(const v of list)finite(v)}if(hand)angle(lead);phase.forEach(angle);check(n,ties)
  const parts=max(1,floor(hours+.999999))*PARTS,dt=hours/parts,push=new Float64Array(n)
  for(let i=0;i<n;i++)if(!((abs(note[i])+abs(hand?.[i]??0)+PULL*ties.length)*dt<=1e9))throw new RangeError('a beat too fast to count')
  for(let k=0;k<parts;k++){
    for(let i=0;i<n;i++)push[i]=note[i]+(hand&&hand[i]?hand[i]*sine(lead-phase[i]):0)
    for(const [i,j,w] of ties){const f=PULL*w*sine(phase[j]-phase[i]);push[i]+=f;push[j]-=f}
    for(let i=0;i<n;i++){const d=push[i]*dt;phase[i]=wrap(phase[i]+d);went[i]+=d}
  }
}
// Many give at once. What is in tune adds up and goes out. What is not goes
// back to the atom. Paid is always sent plus back, to the joule.
export function chorus(givers){
  let paid=0,x=0,y=0
  for(const g of givers){if(!Number.isSafeInteger(g.give)||g.give<0)throw new RangeError('whole joules');paid+=g.give;x+=g.give*cosine(g.phase);y+=g.give*sine(g.phase)}
  if(!paid)return {paid:0,sent:0,back:0,r:0}
  const r=min(1,sqrt(x*x+y*y)/paid+1e-9),sent=r<2e-9?0:min(paid,round(paid*r*r));return {paid,sent,back:paid-sent,r}
}

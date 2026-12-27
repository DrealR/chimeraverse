// The first blows of a meeting hold two bodies together. Only the last one sends.
// Two who meet with blades bind each other: the speed they have in common stays, what they have against each other goes into the blow.
// Nothing is given for free: the momentum of the two stays the same to the last digit, and what the bind takes is counted.
const {hypot,min,max,exp,imul}=Math
export const TRADE=Object.freeze({
  gap:3.4,     // m between two who trade blows
  keep:4,      // m/s they may still drift apart after a blow that holds
  rest:1.15,   // s without a blow, and the meeting is over
  rush:290,    // m/s: whoever comes in this fast sends at once
  flinch:.15,  // s a held body needs before it can answer
  few:4,many:8,// blows until one of them sends
  again:2.1,rally:3, // s in which the one who sent may catch them again, and how often in a row
  spring:34,damp:7,most:260,far:24}) // the bind: per s², per s, m/s², m
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=v=>hypot(v[0],v[1],v[2])
/** The same pair and the same count give the same number, on every computer. */
export const lot=(i,j,n)=>{let h=imul(min(i,j)+1,73856093)^imul(max(i,j)+7,19349663)^imul(n+3,83492791);h=imul(h^h>>>13,1274126177);return (h^h>>>16)>>>0}
/** How many blows this meeting takes until one of them sends. */
export const ends=(i,j,born)=>TRADE.few+lot(i,j,born)%(TRADE.many-TRADE.few+1)
export const mates=(f,o,time)=>!!(f.meet&&o.meet&&f.meet.to===o.i&&o.meet.to===f.i&&time-f.meet.at<=TRADE.rest)
/** Whoever sent somebody flying may fly after them and meet them again, a few times in a row. */
export const chases=(f,o,time)=>!!(f.meet&&f.meet.to===o.i&&f.meet.by===f.i&&time-f.meet.sent<TRADE.again&&f.meet.rally<TRADE.rally)
/** Momenta after a blow that holds: together as before, against each other at most `keep`. */
export function bind(f,o,keep=TRADE.keep){
  const M=f.mass+o.mass,rel=[0,1,2].map(k=>(f.p[k]*o.mass - o.p[k]*f.mass)/M),mu=f.mass*o.mass/M,v=len(rel)/mu,r=v>keep?keep / v:1
  const all=[0,1,2].map(k=>f.p[k]+o.p[k])
  return {a:all.map((x,k)=>x*f.mass/M+rel[k]*r),b:all.map((x,k)=>x*o.mass/M-rel[k]*r),took:.5*mu*v*v*(1-r*r)}}
/** One blow landed: it is written down for both, and says whether it holds or sends. */
export function blow(f,o,{time,tick,rush=0}){
  // somebody else comes into a meeting: their blow lands and holds, and the run of the two goes on
  const other=!mates(f,o,time)&&rush<TRADE.rush&&!chases(f,o,time)&&[f,o].some(b=>b.meet&&b.meet.sent<0&&time-b.meet.at<=TRADE.rest)
  if(other)return {n:0,sends:false,joins:true,...bind(f,o,TRADE.keep)}
  const on=mates(f,o,time),was=on?f.meet:null,chase=!on&&chases(f,o,time),born=was?was.born:tick,n=was?was.n+1:1,rally=was?was.rally:chase?f.meet.rally+1:0
  const of=was?was.of:chase?1+lot(f.i,o.i,born)%2:ends(f.i,o.i,born),sends=n>=of||!was&&rush>=TRADE.rush
  const m={born,n,of,first:was?was.first:f.i,rally,by:f.i,at:sends?-9:time,sent:sends?time:-9};f.meet={...m,to:o.i};o.meet={...m,to:f.i}
  return sends?{n,sends}:{n,sends,...bind(f,o)}}
/** Between the blows: a bind that both feel the same and opposite. Who pushes away from it with a boost, steps, grabs or is grabbed is free. */
export function hold({f,o,u,w,dt,gap=TRADE.gap}){
  const d=sub(o.x,f.x),l=len(d);if(!(l>1e-6)||l>TRADE.far)return null
  const away=(h,k,s)=>!!h?.boost&&(h.move[0]*d[0]+h.move[1]*d[1]+h.move[2]*d[2])*s/l>.35&&k
  if(away(u,!u?.stays,-1)||away(w,!w?.stays,1))return null
  const M=f.mass+o.mass,mu=f.mass*o.mass/M,rel=[0,1,2].map(k=>(o.p[k]*f.mass-f.p[k]*o.mass)/M/mu)
  const damp=(1-exp(-TRADE.damp*dt))/max(dt,1e-9),a=[0,1,2].map(k=>d[k]/l*(l-gap)*TRADE.spring+rel[k]*damp),L=len(a),k=L>TRADE.most?TRADE.most/L:1
  return a.map(x=>x*k*mu*dt)} // give this to f, take it from o
export const trades=({girth=()=>TRADE.gap}={})=>({TRADE,blow,mates,hold,girth,
  /** Before the bodies move. */
  step(s,u,dt,velocity){for(const f of s.f){const m=f.meet;if(!m||m.to<f.i||f.out)continue;const o=s.f[m.to];if(!o||o.out||!mates(f,o,s.time)||f.hold||o.hold||f.step||o.step||f.heldBy.length||o.heldBy.length)continue
    const j=hold({f,o,u:u[f.i],w:u[o.i],dt,gap:(girth(f.i)+girth(o.i))*.5});if(!j){f.meet=o.meet=null;continue}
    f.p=f.p.map((x,k)=>x+j[k]);o.p=o.p.map((x,k)=>x-j[k]);f.v=velocity(f);o.v=velocity(o)}}})

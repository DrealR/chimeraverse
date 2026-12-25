// What slime does, in plain numbers. No picture, no page, no clock and no luck of its own.
//
// Rule: matter is counted in whole beads, and nothing here can make one or lose one. A slime that splits shares its beads out, a slime that joins
//       adds them up, a dent moves them aside, and each goes home in the colour it had.
// A block of the town is one cell of 2 m, 8 cubic metres, and that is eight beads.
const {floor,sqrt,cbrt,exp,cos,sin,min,max,PI}=Math
export const BEADS=8 // in one block of the town
export const radius=beads=>cbrt(3*beads/(4*PI)) // metres. A bead is one cubic metre
export const amountOf=s=>Object.values(s.amounts).reduce((n,v)=>n+v,0)
export const colours=s=>Object.fromEntries(Object.entries(s.amounts).filter(([,n])=>n>0))
const whole=s=>{for(const [k,n] of Object.entries(s.amounts))if(!Number.isInteger(n)||n<0)throw new RangeError(`colour ${k} holds ${n}: beads are whole`)}
const sum=list=>{const o={};for(const s of list)for(const [k,n] of Object.entries(s.amounts))if(n)o[k]=(o[k]??0)+n;return o}
export function sameMatter(a,b){const p=sum(a),q=sum(b),keys=new Set([...Object.keys(p),...Object.keys(q)]);for(const k of keys)if((p[k]??0)!==(q[k]??0))return false;return true}

// How many of `total` beads the i-th of `parts` pieces gets. Whole, no two further apart than one, and together exactly the total. (rattle/ states it, and its body was run for every count up to 255 in up to 16 pieces.)
export const share=(total,parts,i)=>floor(total*(i+1)/parts)-floor(total*i/parts)

// A slime comes apart. turn: which way round the pieces sit, so two slimes need not break alike.
export function split(s,parts,turn=0){
  whole(s);if(!Number.isInteger(parts)||parts<1)throw new RangeError('a slime comes apart into one piece or more')
  const total=amountOf(s),n=min(parts,total);if(!total)return []
  const left=Object.entries(s.amounts).filter(([,v])=>v>0),out=[];let c=0,used=0
  for(let i=0;i<n;i++){let need=share(total,n,i);const amounts={};while(need>0){const [k,v]=left[c],take=min(need,v-used);amounts[k]=(amounts[k]??0)+take;need-=take;used+=take;if(used===v){c++;used=0}}
    out.push({amounts,at:[...s.at],v:[...s.v]})}
  // The pieces move apart, and the middle of all of them stays where it was.
  const r=radius(total/BEADS)*.7,put=out.map((_,i)=>{const a=(i+turn*.381966)*2.399963,y=n>1?1-2*(i+.5)/n:0,h=sqrt(max(0,1-y*y));return n>1?[cos(a)*h*r,y*r,sin(a)*h*r]:[0,0,0]}),m=out.map(amountOf),mid=[0,1,2].map(q=>put.reduce((t,p,i)=>t+p[q]*m[i],0)/total)
  return out.map((o,i)=>({...o,at:o.at.map((x,q)=>x+put[i][q]-mid[q])}))
}
export function join(list){
  list.forEach(whole);const n=list.reduce((t,s)=>t+amountOf(s),0);if(!n)return null
  const mean=key=>[0,1,2].map(q=>list.reduce((t,s)=>t+s[key][q]*amountOf(s),0)/n);return {amounts:sum(list),at:mean('at'),v:mean('v')}
}
// Take n beads off. The first is what stays, the second what comes away.
export function tear(s,n){
  whole(s);let need=max(0,floor(n));const rest={},off={};for(const [k,v] of Object.entries(s.amounts)){const t=min(v,need);need-=t;if(v-t)rest[k]=v-t;if(t)off[k]=t}
  return [{...s,amounts:rest},{...s,amounts:off}]
}

// Pressed by d, 0 to 1: how long along the push and how wide across it. The room it takes is the same.
export const squash=d=>{const along=1-.62*min(1,max(0,d));return [along,1/sqrt(along)]}
// Pulled long by its own speed, metres a second.
export const stretch=v=>{const along=1+1.3*(1-exp(-max(0,v)/70));return [along,1/sqrt(along)]}
// A struck jelly: deepest at once, through the middle, and still again in two seconds.
export const WOBBLE=Object.freeze({fade:2.1,turn:11})
export const shake=t=>t<0?0:exp(-WOBBLE.fade*t)*cos(WOBBLE.turn*t)
// How far in the skin stands at l metres from a hit of this depth, t seconds after. The wave runs outward at 26 m a second.
export const RUN=26,REACH=24
export function dent(l,depth,t){if(l>=REACH)return 0;const k=1-l/REACH,late=t-l/RUN;return depth*k*k*k*(late<0?(l<4?1-l/4:0)*shake(0)*exp(-l):shake(late))}
// A block thrown at this speed: how it stands as drops. Fast ones trail beads, slow ones are one drop again.
export function splash(speed,hash=0){
  const n=speed<24?1:speed<60?2:speed<110?3:speed<170?4:5,small=n-1,out=[{beads:BEADS-small,back:0,side:[0,0]}]
  for(let i=0;i<small;i++){const a=(i+hash*.137)*2.399963;out.push({beads:1,back:1.15+.62*i,side:[cos(a)*.34,sin(a)*.34]})}
  return out
}
// Two drops near each other are one body with a neck. How far the skin of the first (radius R, at the middle) is along q, when the other (radius Q) is at b.
export function neck(q,R,b,Q){let t=R;const bb=b[0]*b[0]+b[1]*b[1]+b[2]*b[2],qb=q[0]*b[0]+q[1]*b[1]+q[2]*b[2],edge=qb>1e-6?(bb+R*R-Q*Q)/(2*qb):1e9 // beyond the middle between them, the other one answers
  for(let k=0;k<16;k++){const d=max(1e-3,t*t-2*t*qb+bb);t=min(edge,max(R,R/sqrt(max(.02,1-Q*Q/d))));if(t===edge)break}return t}
// Blocks that come home. wall: place -> colour. Each goes to its own place in its own colour. A place that is taken keeps who is there, and the one who came waits.
export function goBack(wall,off){const out=new Map(wall),left=[];for(const b of off)out.has(b.home)?left.push(b):out.set(b.home,b.id);return {wall:out,left}}

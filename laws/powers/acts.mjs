// Things a power can do that are more than a blow. Each one closes its own sum, so none is free.
import {all} from './powers.mjs'
const len=v=>Math.sqrt(v[0]*v[0]+v[1]*v[1]+v[2]*v[2]),FEE=2e5
// Teleport. You keep the speed you had. Going up costs what the climb would, coming down gives it back as heat. Practice doubles the distance.
export function step({at,v,mass,store,practice=0},by,g){
  const far=len(by),reach=8*Math.pow(2,practice),fee=FEE*(1+far/reach),lift=mass*g*by[1],need=fee+Math.max(0,lift)
  if(far>reach||need>store)return {ok:false,at,v,store};return {ok:true,at:at.map((x,i)=>x+by[i]),v:[...v],store:store-need,fee,heat:Math.max(0,-lift)}
}
// A stretched arm is a spring: energy is half k times the stretch squared. `swell` makes the fist wider, and adds nothing to the blow.
export function stretch({k,by,mass,swell=1,palm=.01}){const energy=.5*k*by*by,area=palm*swell*swell;return {energy,speed:Math.sqrt(2*energy/mass),area,press:energy/area}}
// A faster clock. Everybody outside sees you move `rate` times as fast, and that much motion has to be paid for.
export function hurry({mass,speed,rate}){const seen=speed*rate;return {seen,cost:.5*mass*(seen*seen - speed*speed)}}
export const melt=({mass,body},parts)=>Array.from({length:parts},()=>({mass:mass/parts,body}))
export const again=parts=>({mass:parts.reduce((n,p)=>n+p.mass,0),body:parts[0]?.body??null})
// Gifts. Which ones a world has is chance, but the same chance for everybody in it.
const RARE={pull:.18,wave:.35,grip:.5,charge:.8},turn=s=>()=>{s=s+0x6d2b79f5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
export function gifts(seed,n){
  const r=turn(seed),left=all().map(p=>({p,w:RARE[p.way]??1})),out=[];let sum=left.reduce((s,x)=>s+x.w,0)
  while(out.length<n&&left.length){let at=r()*sum,i=0;while(i<left.length-1&&(at-=left[i].w)>0)i++;const [x]=left.splice(i,1);sum-=x.w;out.push(x.p)}return out
}
// The ring looks at what you gave, next to what you had. A tie means it waits.
export function chosen(people){const s=people.map(p=>({p,k:p.had>0?p.given/p.had:0})).sort((a,b)=>b.k-a.k);return s[0]?.k>0&&!(s[1]?.k===s[0].k)?s[0].p:null}

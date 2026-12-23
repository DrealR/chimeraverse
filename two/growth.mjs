// How Breakwater grows. It is never finished, and it never leaves its fourteen plots.
//
// Rule: with each piece of work, one house gets one storey more. A house that has reached its height gets its roof and
//       stands for a while. Then it makes room, and another one is begun there, with another plan. The plots take turns.
// Everything follows from the number of the piece of work: a page that is loaded again finds the same scaffolding.
const {floor,min}=Math
export const HOUSES=14,VISITS=16,LOW=10,TOP=64,STOREY=5
export const roll=n=>{let h=Math.imul(n^n>>>16,0x45d9f3b);h=Math.imul(h^h>>>16,0x45d9f3b);return (h^h>>>16)>>>0} // whole numbers only
// House i after that many pieces of work. limit: how high it may get on this plot.
export function houseAt(i,step,{seed=751,limit=TOP}={}){
  const q=floor((step+HOUSES-1-i)/HOUSES)+roll(seed+i*7919)%VISITS,life=floor(q/VISITS),t=q-life*VISITS,n=roll(seed+Math.imul(i+1,37597)+Math.imul(life,9049))
  const full=min(limit,24+(n>>>8)%(TOP-23)),h=min(full,LOW+STOREY*t)
  return {life,w:12+n%4*2,d:12+(n>>>4)%4*2,full,h,done:h===full,theme:(n>>>16)%6,top:n%3,n:n%9973}
}

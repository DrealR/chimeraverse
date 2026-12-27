// One beam can cross many patches. Keep the first piece of news small, and
// let the worker dress adjacent parts together. A repeated address has just
// one final state. Numbers acknowledge every parcel, including a reversal.
import {arriving} from './return.mjs'
export const BUNDLE=4
export function gather(){
  const pile=new Map()
  return ({key,n,at,to,more})=>{
    if(!more&&!pile.has(key))return {at,to,numbers:[n]}
    let q=pile.get(key)
    if(!q)pile.set(key,q={cells:new Map(),numbers:[]})
    for(let k=0;k<at.length;k++)q.cells.set(at[k],to[k])
    q.numbers.push(n)
    if(more)return null
    pile.delete(key)
    return {at:[...q.cells.keys()],to:[...q.cells.values()],numbers:q.numbers}
  }
}

// Never wait for an extra piece to arrive. An empty last message finishes a
// short run of Mend on the first quiet picture. The wall itself comes back
// stone by stone on the fight's clock, ahead of these finishing touches.
export function askEdge(c,eye,n,now,stats){
  const at=c.wait.pick(eye),to=at.map(i=>c.wait.get(i))
  for(let k=0;k<at.length;k++){
    c.wait.delete(at[k]);c.sent.set(at[k],to[k])
  }
  const more=(c.group??0)+1<c.batch&&(c.wait.size>0||to.length>0&&to.every(Boolean))
  c.group=more?(c.group??0)+1:0
  if(!more)c.out++
  stats.mends++
  c.flying.set(n,{at,to,t:now()})
  c.tailor.postMessage({do:'mend',key:c.key,n,at,to,more})
}
export function finishEdge(c,m,now,stats){
  c.out--
  const t=now()
  for(const n of m.numbers??[m.n]){
    const f=c.flying.get(n)
    c.flying.delete(n)
    stats.late=t-f.t
    stats.worst=Math.max(stats.worst,t-f.t)
    for(let k=0;k<f.at.length;k++){
      const i=f.at[k],v=c.grid.cells[i]
      if(c.sent.get(i)===f.to[k])c.sent.delete(i)
      c.mine[i]=f.to[k]
      c.mask.set(i,0,!!f.to[k]&&!v)
      arriving(c,i,v&&!f.to[k])
    }
  }
}

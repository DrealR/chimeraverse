// The same place at another time. You step through a door and stand in the same street, long before.
//
// Rule: the earlier town is made of the same blocks, only fewer of them: every building is as high as it had grown by then.
//       What is broken there is never built on. So in the later town those blocks are missing, and the one law of falling (law.mjs)
//       says what becomes of everything that stood on them. Nothing else is decided here, and no block is made or lost on the way.
// Rule: the later town is always worked out from the whole town and every wound together. The order of the wounds changes nothing,
//       and a wound that nobody made changes nothing at all.
import {makeGrid,settle} from '../../law.mjs'
const around=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]]
export const GREW=[.25,.6] // how much of its height a building had by then, from the slowest to the fastest
const copy=g=>{const c=makeGrid(g.X,g.Y,g.Z,g.cell);c.cells.set(g.cells);return c}
const dice=(x,z,seed)=>{let h=Math.imul(x+1,374761393)^Math.imul(z+1,668265263)^Math.imul(seed+1,2147483647);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/Math.pow(2,32)}
// The height most of the ground has: the street.
const tops=g=>{const t=new Int16Array(g.X*g.Z).fill(-1);for(let z=0;z<g.Z;z++)for(let x=0;x<g.X;x++)for(let y=g.Y-1;y>=0;y--)if(g.get(x,y,z)){t[x+g.X*z]=y;break}return t}
const street=t=>{const n=new Map;for(const y of t)if(y>=0)n.set(y,(n.get(y)??0)+1);return [...n].sort((a,b)=>b[1]-a[1]||a[0]-b[0])[0]?.[0]??0}
// Every building, as the columns that stand beside each other above the street.
export function buildings(g){
  const t=tops(g),low=street(t),of=new Int32Array(t.length).fill(-1),all=[]
  for(let i=0;i<t.length;i++){if(of[i]>=0||t[i]<=low)continue
    const b={columns:[i],top:0};of[i]=all.length
    for(let q=0;q<b.columns.length;q++){const c=b.columns[q],x=c%g.X,z=(c-x)/g.X;b.top=Math.max(b.top,t[c]);for(const [a,d] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Z=z+d,k=X+g.X*Z;if(X>=0&&Z>=0&&X<g.X&&Z<g.Z&&of[k]<0&&t[k]>low){of[k]=all.length;b.columns.push(k)}}}
    all.push(b)}
  return {low,all}
}
export function earlier(now,{seed=1}={}){
  const then=copy(now),{low,all}=buildings(now)
  for(const b of all){const c=b.columns[0],x=c%now.X,share=GREW[0]+(GREW[1]-GREW[0])*dice(x,(c-x)/now.X,seed),most=low+Math.max(1,Math.round((b.top-low)*share))
    for(const k of b.columns){const X=k%now.X,Z=(k-X)/now.X;for(let y=most+1;y<=b.top;y++)then.cells[now.at(X,y,Z)]=0}}
  // What would hang in the air was not built yet.
  const held=new Uint8Array(then.cells.length),line=[],hold=(x,y,z)=>{if(!then.inside(x,y,z))return;const i=then.at(x,y,z);if(then.cells[i]&&!held[i]){held[i]=1;line.push(x,y,z)}}
  for(let z=0;z<then.Z;z++)for(let x=0;x<then.X;x++)hold(x,0,z)
  for(let q=0;q<line.length;q+=3)for(const [a,b,c] of around)hold(line[q]+a,line[q+1]+b,line[q+2]+c)
  for(let i=0;i<held.length;i++)if(!held[i])then.cells[i]=0
  return then
}
// What stood before and does not stand after. Rubble that came to lie somewhere is no wound: people cleared it away.
export const wounds=(before,after)=>{const out=[];for(let i=0;i<before.cells.length;i++)if(before.cells[i]&&!after.cells[i])out.push(i);return out}
export function later(now,hurt,{gravity}={}){
  const g=copy(now);let missing=0;for(const i of hurt)if(g.cells[i]){g.cells[i]=0;missing++}
  return {grid:g,missing,...(missing?settle(g,[],gravity?{gravity}:{}):{fallen:0,floating:0,seconds:0})}
}

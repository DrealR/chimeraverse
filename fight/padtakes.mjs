// Who has the body in their hands: the keys or a controller nobody holds yet.
// Rule: whoever presses, plays. A button that goes down on a controller takes the body at once, whatever was typed or clicked before.
//       A stick has to be out of its rest for a tenth of a second, so one that drifts takes nothing away from somebody on the keys.
//       The keys need no rule: they are heard beside the controller all the time, and the controller stays yours while you type.
import {plain} from './padmap.mjs'
import {settle,stick,rested} from './pad.mjs'
export const TENTH=.1
const WORN=.3 // a stick that is no farther out than this when we first see it lies there by itself
const rest=v=>Object.assign(rested(),Math.hypot(...v)<WORN?{mid:[...v],last:[...v]}:{})
export function makeTaker(){
  const seen=new Map()
  // Once a picture. all: what the browser lists. free: may the one at this place be taken. Answers with the place of the one that takes over, or -1.
  return (all,free,dt)=>{
    let took=-1;for(const i of seen.keys())if(!all[i]?.connected)seen.delete(i)
    for(let i=0;i<all.length;i++){
      if(!all[i]?.connected)continue
      if(!seen.has(i))seen.set(i,{mem:{},b:[],out:0,sticks:null})
      const s=seen.get(i),{axes,b}=plain(all[i],s.mem),at=[[axes[0]??0,axes[1]??0],[axes[2]??0,axes[3]??0]];s.sticks??=at.map(rest)
      const leans=at.map((v,k)=>stick(...settle(s.sticks[k],...v,dt)).some(Boolean)).some(Boolean),pressed=b.some((v,k)=>v&&!s.b[k]) // a browser lists a controller with the press that woke it, so a button that is down at first sight is a press
      s.b=[...b];s.out=leans?s.out+dt:0
      if(took<0&&(pressed||s.out>=TENTH-1e-9)&&free(i))took=i
    }
    return took
  }
}

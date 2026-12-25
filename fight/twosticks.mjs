// Both sticks clicked in are one press: your own gift. Here is decided only when they belong together. No page and no clock: it is told how much time went by.
// Rule: it is the two clicks that count, in either order, not how long a stick stays in. Thumbs are never quite together.
// Rule: a click is half of one press at most. What was used is used, so a third click begins something new.
// Rule: held is as long as every stick that was in at the beginning stays in.
export const TOGETHER=.3 // s: this close together, two clicks are one press
export const NEARLY=.6   // s: up to here somebody meant it and was too slow, and is told so
export const ALONE=.12   // s: how long a lock or a gear waits for the other stick while there is no gift to be had
export function makeTwo(){
  const since=[9,9],used=[true,true];let held=false,which=[]
  return {since,get held(){return held},
    // fresh and down: left and right stick, this picture. Says whether a press begins now, whether one goes on, and whether it was almost one.
    step(fresh,down,dt){
      let began=false,almost=false
      for(const k of [0,1])if(fresh[k]){since[k]=0;used[k]=false}else since[k]+=dt
      if((fresh[0]||fresh[1])&&!used[0]&&!used[1]){const gap=Math.max(...since)-1e-9;if(gap<=TOGETHER)began=true;else{almost=gap<=NEARLY;used[since[0]>since[1]?0:1]=true}}
      if(began){held=true;used[0]=used[1]=true;which=[0,1].filter(k=>down[k])}
      else if(held&&!which.every(k=>down[k]))held=false
      return {began,held,almost}
    }}
}

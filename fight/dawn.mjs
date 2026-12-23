// Morning, on a thread of its own. It works out how light falls in a whole city, and what of the haze the sun can see,
// so the picture never waits for either. Rule: the same laws the page itself would run. Nothing is worked out differently here.
//
// In:  {id,X,Y,Z,cells,sky,sun,look,rounds,disc}
// Out: {id,day,shade} as soon as there is light to see by, then {id,day,done:true} when it has settled.
import {makeDaylight} from './daylight.mjs'
import {makeShade} from './air.mjs'
const jobs=[],rest=()=>new Promise(r=>setTimeout(r));let busy=false
async function run(){
  if(busy)return;busy=true
  for(;;){
    const next=jobs.find(j=>!j.day)
    if(next){ // every city gets a first light before any of them is finished
      const {id,sky,sun,look,rounds,disc,...grid}=next.m,{map,w,h,L}=makeShade(grid,sun);next.day=makeDaylight(grid,{sky,look,rounds,disc})
      postMessage({id,day:next.day.keep(),shade:{map,w,h,L}},[map.buffer])
    }else if(jobs.length){
      const job=jobs[0];if(job.day.work(1e5)<=0){jobs.shift();const day=job.day.keep();postMessage({id:job.m.id,day,done:true},[day.words,day.tiles,day.held,day.times,day.home].map(a=>a.buffer))}
    }else break
    await rest()
  }
  busy=false
}
globalThis.onmessage=e=>{jobs.push({m:e.data,day:null});run()}

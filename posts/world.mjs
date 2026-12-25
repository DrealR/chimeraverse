// The world a post stands on: one place in the sky, kept for the town you grew last. Until there is one it hangs so far down that nobody can see it.
//
// Rule: it is a world like the others (fight/voyage.mjs), so the way there and back is the way between worlds. Its sky, its sea and the height of its sun come from the plan.
const HEART=[11500,7000,-29500],FAR=34000,WAY=[-.9,Math.sqrt(1-.81)],{min,max,sqrt}=Math
export const RADIUS=5200,LOWEST=.08,HIGHEST=.64 // the sine of the sun's height. Any higher and the way in would go through the light in the middle
// Always as far from the light in the middle, and turned round it until that light stands as high as the plan asks.
export function placeFor(sun){const s=min(HIGHEST,max(LOWEST,sun)),h=FAR*sqrt(1-s*s);return [HEART[0]+WAY[0]*h,HEART[1]-FAR*s,HEART[2]+WAY[1]*h]}
const nowhere=[0,-9e5,0] // straight down, under whatever you stand on. The light's own law takes no number past a million
export const postWorld={key:'post',name:'Post town',post:true,up:false,top:nowhere,R:RADIUS,air:760,cloud:0,gravity:1,seed:77,city:'post',sun:[0,.4,-.9],sky:[.2,.4,.7],glow:[1,.6,.3],sea:[.02,.1,.15],land:[.1,.1,.1],ring:0,at:[nowhere[0],nowhere[1]-RADIUS,nowhere[2]]}
export function raise(plan){
  const s=plan.sky,top=plan.place?[...plan.place]:placeFor(s.sun),l=Math.hypot(...top.map((v,k)=>HEART[k]-v)) // a home lies where MAP (homes/all.mjs) says, a post where its light is right
  return Object.assign(postWorld,{name:plan.name,up:true,top,at:[top[0],top[1]-RADIUS,top[2]],R:RADIUS,air:760,cloud:s.cloud,seed:plan.seed%9973+1,sun:top.map((v,k)=>(HEART[k]-v)/l),sky:[...s.sky],glow:[...s.glow],sea:[...s.sea],land:[...s.land]})
}
// Every world knows how far off every other one is. When this one gets a new place, all of them hear of it.
export function told(worlds,cities){
  cities.forEach((a,i)=>{const list=a.climb?.()?.state?.worlds;if(!list?.length)return
    list.forEach((w,j)=>{if(!worlds[i].post&&!worlds[j].post)return;const q=worlds[j];w.name=q.name;w.R=q.R;w.air=q.air;w.at=q.at.map((v,k)=>v-worlds[i].top[k])})})
}
// Nothing stands on it any more.
export const lower=()=>Object.assign(postWorld,{up:false,name:'Post town',top:nowhere,at:[nowhere[0],nowhere[1]-RADIUS,nowhere[2]],cloud:0})
// The next world to fly to. A world with nothing on it yet is flown past.
export const onward=(worlds,here)=>{for(let k=1;k<=worlds.length;k++){const n=(here+k)%worlds.length;if(!worlds[n].post||worlds[n].up)return n}return here}

// The town a fight happens in, joined to the page.
//
// Rule: one town for each world. Its near blocks are the arena's own grid, so what breaks is what you see. What
//       is further off is drawn by skyline.mjs and nothing in the fight can reach it.
// Mass: nothing of its own. Every wall, lamp, boat and coat comes from skyline.mjs.
import {near,skyline,tend,look as colours} from './skyline.mjs'
import {look,AFAR} from './view.mjs'
const {atan,tan,hypot}=Math

// The colours these towns are painted with join the picture's own list, before any picture is made.
for(const [id,v] of Object.entries(colours)){if(look[id])throw new Error('paint '+id+' is taken');look[id]=[...v]}

export const ROUND=120 // ticks to visit every window once, so no tick carries them all
const BATCH=8 // small far buildings made in one frame of a fight: under a millisecond

export function makeTown(world,{phone=false,calm=false}={}){
  const it=near(world.key,world.seed),sky=skyline(it,{phone,calm}),lands=4,all=sky.left
  // Rule: a window is lit because the person behind it is home. A block that is gone has no window.
  const rounds=Array.from({length:ROUND},(_,k)=>it.homes.filter((_,i)=>i%ROUND===k))
  return {near:it,grid:it.grid,sky,
    get left(){return sky.left},
    // After a step of the law, on the law's own clock. Both paints of a window are one material, so no blow lands differently.
    tick(s){return tend(s.grid,rounds[s.tick%ROUND],s.time,i=>s.dirty.add(i))},
    // A landmark takes up to a seventh of a second to make, so it waits for a quiet moment and they come one at a time.
    build(quiet){return all-sky.left<lands?(quiet?sky.work(1):0):sky.work(BATCH)},
    // `at` is where the middle of town is in the picture's own metres. Eye and bodies are metres from that middle.
    draw(view,{eye,f=null,fov,aspect,time,bodies=[],at=null}){
      const [p,q,r]=at??[0,0,0],pen={cube:(x,y,z,s,a,b,c,d,id,heat,hash,flag)=>view.cube(x+p,y+q,z+r,s,a,b,c,d,id,heat,hash,flag|AFAR),glow:at?(a,b,...o)=>view.glow([a[0]+p,a[1]+q,a[2]+r],[b[0]+p,b[1]+q,b[2]+r],...o):(...o)=>view.glow(...o)}
      if(view.smooth)pen.far=(k,turn)=>view.smooth.far(k,[p,q,r],turn) // ?city=smooth
      return sky.draw(pen,{eye,f,wide:atan(tan(fov/2)*hypot(1,aspect)),time,grid:it.grid,bodies})
    }}
}

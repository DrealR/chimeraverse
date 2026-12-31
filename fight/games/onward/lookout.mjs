// A pause over the real roofs inside the countdown. A WeakMap keeps
// presentation time off the match, the round record and the saved start.
import {DIVE,FALL} from './law.mjs'
const waiting=new WeakMap()
const homes=new Set(['spark','lantern','bell','breakwater'])
export function harborTime(g,left,ready){
 if(!g)return
 if(!ready||!(left>0)||!Number.isFinite(left)){waiting.delete(g);return}
 waiting.set(g,left)
}

const seats={
 kick:   [[296,103,503],[-40,95,-156],.85, 14],
 'first-person':[[-380,310,441],[0,138,-158],.86, -24],
 x:      [[385,305,-520],[-30,109,-56],.96, 20]
}
const unit=([x,y,z],n=Math.hypot(x,y,z))=>[x/n,y/n,z/n]

export function skylineAge(g){
 if(!g?.show||g.many!==30||!(g.seat<0)||
    g.result||g.flight||g.fieldGlass||g.s?.time!==0||g.s.grid?.quarters!==1||
    !g.s.grid.district||!homes.has(g.town))return null
 const left=waiting.get(g)
 if(!(left>0))return null
 const since=g.onward?g.onward.gone-(DIVE+FALL):2.45-left
 // Leave time to find the chosen fighter before the first blow.
 if(!Number.isFinite(since)||since>1.23||left<.56)return null
 return since
}

export function skyline(role,g,street,base,calm,aim){
 if(!aim||!street||!Object.hasOwn(seats,role))return null
 const since=skylineAge(g)
 if(since===null)return null
 const [start,target,fov,sweep]=seats[role]
 const u=calm?0:Math.max(0,Math.min(1,since/1.23))
 const eye=[start[0]+u*sweep,start[1]-u*5,start[2]]
 const f=unit(target.map((v,j)=>v-eye[j])),r=unit([-f[2],0,f[0]])
 return {...street,eye:eye.map((v,j)=>v+base[j]),fov,r,f,roll:0,mode:'skyline'}
}

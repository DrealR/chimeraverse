// Use the shared clash camera on the first desk already covering the contest.
// No new cut to another fighter. No takeover of a player, a manual view or a result.
import {makeClashLens} from '../../clash/frame.page.mjs'
import {desks,rotation} from '../moving/rotation.mjs'
import {opposing} from '../moving/cover.mjs'

export function beside(){
 const seats=new Map()
 return function look(role,{g,i,j,base,solid,a,b,dt,aspect,calm=g.calm}){
   let seat=seats.get(role)
   const s=g.s
   const leave=()=>{seats.delete(role);return null}
   if(g.seat>=0||g.result||g.flight||!s?.seams?.length&&!seat)return leave()
   if(seat&&(seat.g!==g||seat.i!==i||seat.time>s.time)){leave();seat=null}
   const meet=s.f[i]?.seam
   let pair
   if(meet?.fight&&!meet.gone){
     const members=opposing(s,meet)
     if(members.length){
       const mine=members.find(l=>l.id===i)
       if(!mine)return leave()
       // The same hands qualify a contest for coverage and for this angle.
       const picks=rotation(g)
       if(!picks||picks[role]!==i||desks.find(r=>members.some(l=>l.id===picks[r]))!==role)return leave()
       const foes=members.filter(l=>l.side!==mine.side)
       const rival=foes.find(l=>l.id===seat?.foe)??foes.find(l=>l.id===j)??foes[0]
       if(!seat||seat.meet!==meet||seat.foe!==rival.id){
         seat={g,i,meet,foe:rival.id,lens:makeClashLens({calm}),time:s.time}
         seats.set(role,seat)
       }
       pair=[mine,rival]
     }
   }
   if(!seat)return null
   if(!pair&&meet&&!meet.gone&&meet!==seat.meet)return leave()
   // A third hand may have relieved the original opponent. Pass only the
   // active partner's number to the shared lens. Keep the arena untouched.
   const at=k=>k===i?a:k===j&&b?b:s.f[k]?.x
   const ty=Math.tan(base.fov*.5)
   const shot=seat.lens.hold(i,base,{s,partner:seat.foe,at,dt:Math.min(.1,Math.max(0,dt||0)),tx:ty*aspect,ty,solid})
   seat.time=s.time
   if(!shot)return leave()
   if(!shot.eye.every(Number.isFinite)||solid(shot.eye))return null
   return {...base,...shot,mode:'clash',contest:true,far:Math.hypot(...a.map((v,k)=>v-shot.eye[k])),ray:true,cut:false}
 }
}

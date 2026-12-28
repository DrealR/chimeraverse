// Camera Keeper. A hand on the game always has priority. The ordinary
// lens still handles a fighter whose armour stays in one piece.
import {shellInFlight} from '../wreck/look.mjs'
import {AFTER} from './law.mjs'

export function landfall(g,i,automatic){
 const s=g?.s,f=s?.f[i]
 if(!automatic||!g?.show||g.many!==30||g.seat>=0||g.result||g.flight||
    !f?.out||f.within>=0)return null
 const q=shellInFlight(g,i)
 if(!q)return null
 const [x,y,z]=q.at,sea=!!g.a?.sea?.()?.open?.(x,z)
 return {...q,sea,over:sea&&y<-.28||q.rest>AFTER}
}
export function nextExchange(g,i,held,gone){
 if(i<0||!g.s.f[i]?.out||held===i||!gone?.(i)&&!landfall(g,i,true)?.over)return i
 // Rotation may still hold the tail of the old hit. Let it continue for
 // the other monitors, but the arena has already seen the landing.
 const live=f=>f&&!f.out&&!(f.within>=0)
 const by=g.s.f[g.tally?.[i]?.by]
 if(live(by))return by.i
 return g.s.f.find(live)?.i??i
}
export function frameMark(q,follow,look,playing){
 if(!q||q.i!==follow||q.over||playing)return null
 for(const pair of [look?.look,look?.drag,look?.turn])if(pair&&Math.abs(pair[0])+Math.abs(pair[1])>.02)return null
 return q.at
}

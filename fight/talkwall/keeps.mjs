// Spare the diary a copy of the whole town when a player glances at a line.
// A hand in the existing minute can last many steps. Keep only the changes
// that came from outside the fight, matched to that hand and that step.
// The oldest copy can be up to one copy interval before the minute starts.
import {LONG,EVERY} from '../past.mjs'
const span=LONG+EVERY+1

export function keeps(past){
  const samples=new Map()
  let changed=false
  return {
    get count(){return samples.size},
    changed(){changed=true},
    recall(tick,S){
      if(!samples.size)return
      const slot=tick%span,v=samples.get(slot)
      if(!v)return
      // While living the original steps again, the hand belongs to the old
      // diary. On a new path, even the same unmoved stick makes a new step.
      if(!past.steady||tick!==v.tick||past.hands(tick-1)!==v.hand){
        samples.delete(slot)
        return
      }
      S.look=v.look
      S.outside=v.outside
      changed=false
      return v.cast
    },
    keep(tick,S,before){
      const printed=before!==S.wall.next
      if(!changed&&!printed)return
      changed=false
      if(!past?.copies||past.newest!==tick)return
      // Joints alone come from the picture. The street supplies the moment,
      // the witnesses, the words and every change of light all over again.
      const cast=printed?S.wall.topics.filter(t=>t.born===tick).flatMap(t=>
        t.print?.cast.filter(p=>p.joints).map(({id,kind,joints})=>({id,kind,joints}))??[]):null
      samples.set(tick%span,{tick,hand:past.hands(tick-1),look:S.look,outside:S.outside,cast})
    }
  }
}

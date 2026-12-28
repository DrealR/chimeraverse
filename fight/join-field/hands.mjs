// The same learned moves, gifts and bonds as in games.mjs.
// Each offer was a single press. The ledger belongs to the match, never to a device.
import {keep} from '../kept.mjs'

// A reader holds its own rows. The existing world writer fills the
// original rows in place, so a local pilot still reads its own memory.
export const remember=(read,...held)=>keep(read,()=>({held,set:[]}),()=>{})
// A page may be naming the field during the walk in. The first step
// is its last chance. These readers write nothing to the fight.
export const beginnings=new WeakMap()
export const guided=(who,i)=>i===who||who instanceof Map&&who.has(i)

export function borrow(people, u, bond, tape, tick, last) {
  for (const [i,hand] of people) {
    const j = hand.join
    if (j >= 0 && Number.isInteger(j) && j < u.length) bond.ask(i,j)
    else if (j === -2) bond.leave(i,'your word')
    if (JSON.stringify(last.get(i)) !== JSON.stringify(hand)) {
      last.set(i, hand)
      tape.push([tick,i,hand])
    }
  }
  for (const i of last.keys()) if (!people.has(i)) {
    tape.push([tick,i,null])
    last.delete(i)
  }
}

// A place on the keeper's line is a pair of hands, not an extra body.
// Only sealed steps count. Even the last held press expires in one-world/law.
// A null hand then means silence, an empty one means a person standing still.
import {STEP, powers} from '../arena.mjs'
import {hands as clean} from '../one-world/words.mjs'
export const MINUTE = Math.round(60 / STEP)

// The same walk picks the name on the glass and deals the actual hand.
// A place held by a fighter's own mind is still somebody's place.
export function freeFrom(seat,fighters,places) {
  if(!Number.isInteger(seat)||seat<0||seat>=fighters.length)return -1
  next: for(let j=0;j<fighters.length;j++){
    const i=(seat+j)%fighters.length
    if(fighters[i].out)continue
    for(const p of places.values())if(p.i===i)continue next
    return i
  }
  return -1
}

// A signed place, one-based so either side of fighter zero can be
// requested. Respect living bonds. A hand cannot form a team by fiat.
export function friendSeat(side,fighters,places,seen=-1) {
  if(!Number.isInteger(side)||!side)return -1
  const i=Math.abs(side)-1,friend=fighters[i]
  if(!friend||friend.out||![...places.values()].some(p=>p.i===i&&!p.until))return -1
  let best=-1,near=Infinity
  for(const f of fighters){
    if(f.out||f.i===i||(f.side===friend.side)!==(side>0))continue
    if(freeFrom(f.i,fighters,places)!==f.i)continue
    if(f.i===seen)return seen
    const d=Math.pow((f.x[0]-friend.x[0]),2)+Math.pow((f.x[1]-friend.x[1]),2)+Math.pow((f.x[2]-friend.x[2]),2)
    if(d<near){best=f.i;near=d}
  }
  return best
}

export function assign(places, {n, line, hands}, fighters, round) {
  const by = new Map(line)
  const playing = new Map()
  // Finish every departure before dealing any arrivals on the same step.
  for (const [id, p] of places) {
    const b = by.get(id), u = hands[b]
    if (!(b >= 0) || !fighters[p.i] || fighters[p.i].out ||
        u?.seat === -1 || (p.until && n >= p.until)) {
      places.delete(id)
      continue
    }
    if (u) p.until = 0
    else if (!p.until) p.until = n + MINUTE
  }
  // Nobody arriving on this step can stand in for a departing friend.
  const present=hands.some(u=>u?.fieldSide)?new Set([...places.values()].filter(p=>!p.until).map(p=>p.i)):null
  // Lower input slot first, regardless of the order letters came in.
  for (const [id,b] of line.slice().sort((a,b) => a[1]-b[1])) {
    const u = hands[b]
    if (b < 0 || !u) continue
    const {seat,fieldRound,fieldSide,...press} = clean(u) ?? {}
    let p = places.get(id)
    if (!p) {
      if(fieldRound!==undefined&&fieldRound!==round)continue
      if(fieldSide&&(!(seat>=0)||!present.has(Math.abs(fieldSide)-1)))continue
      const i=fieldSide?friendSeat(fieldSide,fighters,places,seat):freeFrom(seat,fighters,places)
      if(i>=0)places.set(id,p={i,until:0})
    }
    if (!p) continue
    if (!powers.includes(press.power)) delete press.power
    // No private gifts, machine steering, or text can enter the field.
    delete press.own
    delete press.stays
    delete press.say
    playing.set(p.i, press)
  }
  return playing
}

import {growDaylight,makeCamera} from '../daylight.mjs'
import {growShade} from '../air.mjs'

// A dawn can finish between agreeing on the count and drawing it.
// Use the same light as the warm-up for this one synchronous drawing.
// The new light stays with the ordinary sky for the very next picture.
const held=new WeakSet()
export function keepLight(grid) {
  if(!grid)return
  held.add(grid)
  queueMicrotask(()=>held.delete(grid))
}
export const sameLight=grid=>held.delete(grid)

// If the browser cannot start dawn.mjs, let the visiting eye use the
// game's same open sky while the same two generators grow a street at
// a time. A city that is no longer drawn needs no timer or cleanup.
const invited=new WeakSet(),jobs=new WeakMap(),waiting=new WeakSet()
// A long visit also has the whole flight since the parcel to catch
// up on. Let it reach the first agreed drawing before starting the
// separate job for the city. The next picture sends it just once.
export function enterLight(grid,late=false){
  invited.add(grid)
  if(late&&typeof Worker==='function')waiting.add(grid)
}
export const underGlass=grid=>waiting.has(grid)
export const inSight=grid=>waiting.delete(grid)
function* morning(c,rounds,disc) {
  const day=growDaylight(c.grid,{sky:c.sky,rounds,disc})
  const shade=growShade(c.grid,c.sun)
  // Start both on the very same picture. Both jobs copy the original
  // cells up to their first yield. Mark walls lost meanwhile for the
  // usual incremental lighting and shade repair on the live grid.
  const first=day.next(),second=shade.next()
  yield
  const beams=first.done?first.value:yield* day
  const shadow=second.done?second.value:yield* shade
  for(const i of beams.missed())c.queue.add(i)
  c.day=beams
  c.cam=makeCamera(beams)
  c.shade=shadow
}
export function waitingLight(c,rounds,disc) {
  if(c.day||!invited.has(c.grid))return false
  let work=jobs.get(c)
  if(!work){work=morning(c,rounds,disc);jobs.set(c,work)}
  const until=performance.now()+.6
  do{
    if(work.next().done){jobs.delete(c);return false}
  }while(performance.now()<until)
  return true
}

// One clock for the whole fight. Bodies and world go by it together, and everybody who wants another speed asks here.
//
//   const clock=makeOneClock();  clock.speed(.45,'practice');  …  law(dt*clock.tick(dt));  clock.speed(1,'practice')
//
// Rule: the slowest who asks is obeyed. 0 is a stop, 1 is the full speed, and nobody makes it faster than that.
// Rule: it never jumps by itself. A new speed is reached smoothly, and it arrives. `from` is for a moment that begins somewhere else.
// No page and no clock of its own: it is told how much real time went by. Buttons and cameras do not go by it.
export const GLIDE=6,HALT=22 // how fast it gets there: three quarters of the way in a quarter of a second, and a stop is there in a fifth of one
const part=k=>Number.isFinite(k)?Math.min(1,Math.max(0,k)):1
export function makeOneClock(glide=GLIDE){
  const asks=new Map();let pace=1
  const goal=()=>{let g=1;for(const k of asks.values())g=Math.min(g,k);return g}
  return {
    speed(k,who){k=part(k);if(k===1)asks.delete(who);else asks.set(who,k)},
    from(k){pace=part(k)},
    get pace(){return pace},get goal(){return goal()},get asks(){return [...asks]},
    tick(dt){const g=goal(),d=g-pace;pace=Math.abs(d)<.004||g===0&&pace<.02?g:pace+d*(1-Math.exp(-(g===0?Math.max(glide,HALT):glide)*Math.max(0,dt)));return pace}
  }
}

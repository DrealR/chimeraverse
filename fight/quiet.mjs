// One quiet beat before the hit. When two beams have pushed as long as they can and it gives way, the light shuts round whoever lost,
// there is a moment with nothing in it, and only then the blow is seen and heard.
// Rule: this is about when it is shown, never about what happened. The law has already decided, step by step, and none of its steps is changed or left out.
// Reading: a hit nobody could see coming is a blink. One that is waited for is remembered.
import {HELD} from './sheet.mjs'
export const SLOW=.06                                                  // how fast the fight runs meanwhile
const ends=new Set(['seam-burst','seam-reached']),waits=new Set([...ends,'burn','out','win'])
export function makeQuiet(){
  let left=0,clock=0,kept=[];const ended=new WeakMap()
  return {
    // The events of one step. What belongs to the blow is kept back, the rest comes straight back.
    hear(events){if(events.some(e=>ends.has(e.type)))left=HELD;if(!(left>0))return events;kept.push(...events.filter(e=>waits.has(e.type)));return events.filter(e=>!waits.has(e.type))},
    // real: seconds since the last picture. Gives back the blow when its time has come.
    step(real){if(!(real>0))return [];clock+=real;if(!(left>0))return [];left-=real;if(left>0)return [];const out=kept;kept=[];left=0;return out},
    // How long ago a meeting ended, as the eye counts it. over: what the law wrote down when it ended.
    after(over){if(!over)return 0;if(!ended.has(over))ended.set(over,clock);return clock-ended.get(over)},
    get time(){return left>0?SLOW:1},get on(){return left>0},
    clear(){left=0;kept=[]},
  }
}

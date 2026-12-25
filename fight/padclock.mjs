// How fast the fight goes while somebody practises. Pure: it is told how much real time went by, and what was asked of it.
// Rule: it slows the law, so both bodies and the world go slower alike. Buttons are read before it, at full speed.
// Rule: it never jumps. A new speed is reached smoothly, and leaving practice goes back to full speed the same way.
import {gear} from './pad-rattle/laws.mjs'
export const GEARS=Object.freeze([.25,.35,.45,.6,.8,1]),START=2,FASTER=1,SLOWER=2 // the slowest still lets the law step at least every second picture, so no press is lost
export function makeClock(){
  let at=START,on=false,pace=1
  const goal=()=>on?GEARS[at]:1
  return {
    get on(){return on},get pace(){return pace},get goal(){return goal()},
    // Practice begins or ends. The speed somebody chose is kept until the page is left.
    run(yes){on=!!yes},faster(){if(on)at=gear(at,FASTER)},slower(){if(on)at=gear(at,SLOWER)},
    tick(dt){const g=goal(),d=g-pace;pace=Math.abs(d)<.004?g:pace+d*(1-Math.exp(-6*Math.max(0,dt)));return pace},
  }
}

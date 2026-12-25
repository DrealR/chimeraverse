// How loud everything is, next to everything else. No page and no clock: numbers in, numbers out.
//
// Rule: the blows stand beside the music and not on top of it. Everything the fight does goes out through one way, a good deal quieter
//       than it was, and the music has a way of its own.
// Rule: the heaviest blows give up a little more than the small ones, and still sound heavier.
// Rule: many at once are not many times as loud. What sounds already takes room (mix-rattle), and one more never gets less than half its voice, so nothing goes missing.
// Rule: a blow asks the music to step back a little for a moment. It is never pushed out.
import {room} from './mix-rattle/laws.mjs'
const {min,max,pow,sqrt,log10,round,exp}=Math,some=(v,or=0)=>Number.isFinite(v)?v:or
export const db=x=>20*log10(x),amp=d=>pow(10,d/20)
export const TRIM=amp(-6.2),SCORE=amp(4.4),SONG=amp(-1.5) // the fight's own sounds, the fight's own music now that no blow presses it down any more, and a finished song
// A slider goes from 0 to 10. 8 is where it stands when nobody has touched it, one step is 2.5 decibels, and 0 is nothing at all.
export const STEPS=10,HOME=8
export const step=v=>min(STEPS,max(0,round(some(typeof v==='number'?v:NaN,HOME))))
export const slider=v=>step(v)?amp((step(v)-HOME)*2.5):0
// What a device remembers is a stranger's word by the time it is read again.
export function recall(text){let o=null;try{o=JSON.parse(text)}catch{}const q=o&&typeof o==='object'?o:{};return {music:step(q.music),effects:step(q.effects)}}
// The heaviest voices bend: up to KNEE nothing changes, above it a third is taken off every decibel, and never more than MOST.
export const KNEE=.4,MOST=3
export const heavy=gain=>{const g=max(0,some(gain));return g<=KNEE?g:g*amp(-min(MOST,db(g/KNEE)/3))}
// What sounds now, as power: 64 is one voice at full strength. A voice fades by half every HALF seconds and is gone after END.
export const HALF=.12,END=1.2,FULL=64
export const power=gain=>min(255,round(gain*gain*FULL))
export function makeStack(){
  let live=[]
  const sum=at=>min(255,round(live.reduce((n,v)=>n+(v.at<=at+.02&&v.at+END>at?v.p*pow(.5,max(0,at-v.at)/HALF):0),0)))
  return {
    // One more voice at the moment `at`. Gives how loud it may be, never more than it asked for.
    take(at,gain){
      const g=heavy(gain),p=power(g),now=some(at);live=live.filter(v=>v.at+END>now-3) // a far blow is told early and heard late, so the ones before it are kept a while
      if(!p)return g
      const q=room(sum(now),p),out=min(g,max(g/2,g*sqrt(q/p)));live=[...live.slice(-63),{at:now,p:power(out)}];return out
    },
    at:sum,get size(){return live.length}
  }
}
// How far the music steps back for what sounds now: 1 is not at all. Never more than DIP decibels.
export const DIP=3
export const dip=sounding=>amp(-DIP*min(1,max(0,some(sounding))/FULL))

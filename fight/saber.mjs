// Sabers of Chimera. Off, there is a handle and nothing else. On, light runs out of it.
export const STAYS=1.6       // s it stays on after the last need of it, so it does not blink between two blows
const RISE=20,FALL=11,GONE=.012 // how fast it runs out and sinks back, a second; a stub shorter than this share is nothing
const thing=o=>o!==null&&typeof o==='object'
// Who needs it: somebody who guards, who strikes, or who gathers light. An open hand that takes hold of somebody does not.
export const needs=(f,charging=0)=>{try{return f.guard>=0||thing(f.act)&&f.act.kind!=='grab'||charging>.4}catch{return false}}
// One for every body. It answers how much of the light is out, 0 to 1. `away` puts it out at once, for a friend who comes near.
export function makeSaber(){let on=0,keep=0;return (need,dt,away=0)=>{
  const h=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;keep=need?STAYS:away>.5?0:Math.max(0,keep-h)
  on+=((keep>0?1:0)-on)*(1-Math.exp(-h*(keep>0?RISE:FALL)));if(keep<=0&&on<GONE)on=0;return on}}

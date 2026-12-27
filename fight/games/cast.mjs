// Thirty who come. A name, a note, a body, a temper and one way each. The three are dealt apart from each other,
// so that a run over many matches can tell which of them wins.
import {FIRST,BODIES} from './ways.mjs'
import {lots} from './dice.mjs'
export const NAMES=Object.freeze(['Ash','Brook','Cloud','Dune','Ember','Fern','Gale','Haze','Iris','Juniper','Kite','Lark','Moss','Nettle','Opal','Pine','Quill','Reed','Slate','Thorn','Umber','Vale','Wren','Yarrow','Birch','Cinder','Drift','Flint','Glow','Heath'])
// alone: asks nobody. proud: may go its own way near the end. warm: asks sooner. kind: does not pick on the hurt. bold: goes in more. care: how much it notices.
export const TEMPERS=Object.freeze([
  {key:'open',warm:.15,bold:.6,care:.5},{key:'alone',alone:true,bold:.7,care:.6},{key:'proud',proud:true,bold:.8,care:.45},
  {key:'kind',kind:true,warm:.2,bold:.45,care:.55},{key:'wild',bold:1,care:.3},{key:'careful',bold:.35,care:.75}
].map(t=>Object.freeze(t)))
const NOTES=[130.81,146.83,164.81,196,220,261.63,293.66,329.63,392,440]
// n cards of equal piles, dealt in a new order. What does not divide evenly falls to other piles in every match.
const deal=(lot,pile,n)=>{const start=lot.to(pile.length),order=lot.shuffle(pile);return lot.shuffle(Array.from({length:n},(_,k)=>order[(k+start)%pile.length]))}
export function cast(seed,many){
  const lot=lots(seed^0x51f15),names=lot.shuffle(NAMES),first=deal(lot,FIRST,many),bodies=deal(lot,Object.keys(BODIES),many),tempers=deal(lot,TEMPERS,many)
  return Array.from({length:many},(_,i)=>({name:names[i%names.length],note:NOTES[lot.to(NOTES.length)],first:first[i],body:bodies[i],mass:BODIES[bodies[i]].mass,temper:Object.freeze({...tempers[i],first:first[i]})}))
}

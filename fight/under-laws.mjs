// What an eye and an ear make of being under water, and what a bubble does. No page, no clock.
//
//  bubble   A big bubble rises at .71 sqrt(g x width), whatever the liquid (Davies and Taylor, 1950). It grows as the water above it gets less: ten metres of water weigh as much as all the air.
//  sound    1480 m a second. Across the surface 999 parts of 1000 turn back. Under water an ear gets sound through the bone, so it is dull, and four times as fast means it cannot say where from. (simple: across the surface you still hear a fifth, or half the fight would be silent)
//  lens     The camera goes in with you and comes out with you, and it never rests in the surface itself. (a choice)
const {sqrt,max,min,exp,cbrt,abs}=Math
export const GRAVITY=9.81,SOUND=1480,AIR=343,ACROSS=.2
export const rises=wide=>.71*sqrt(GRAVITY*max(0,wide))
export const swollen=(wide,from,depth)=>wide*cbrt((10+max(0,from))/(10+max(0,depth)))
// c: what the ear in air would have heard {late,gain,side,dull,play}.
export function heard(c,wetSource,wetEar){
  if(!c||!wetSource&&!wetEar)return c
  if(wetSource&&wetEar)return {...c,late:c.late*AIR/SOUND,side:c.side*AIR/SOUND,dull:min(c.dull,1500),gain:c.gain*.9}
  return {...c,dull:min(c.dull,520),gain:c.gain*ACROSS,side:c.side*.5}
}
// New things that happen, in voices the page already has.
const VOICES={
  surface:e=>({type:'splash',speed:(e.speed??40)*.7}),skip:e=>({type:'splash',speed:(e.speed??60)*.6}),plop:e=>({type:'splash',speed:min(40,e.speed??20)}),
  wave:()=>({type:'boom'}),boil:()=>({type:'seam-cool'}),douse:()=>({type:'seam-cool'}),kindle:()=>({type:'seam-join'}),
  floored:e=>({type:'crash',energy:undefined}),winding:()=>({type:'gather'}),blast:()=>({type:'boom'}),knockout:()=>({type:'soak'})
}
export const voiced=e=>Object.hasOwn(VOICES,e?.type??'')?{...e,...VOICES[e.type](e)}:e
export const BLOWS=Object.freeze(['blast']) // these may crack the music, if they are strong enough
// Where the lens may be. y: how high your body is. gives {under, at(eyeY)}: under water it stays a little below the surface, above it a little above.
export const DIP=Object.freeze({in:-2.2,out:-.7,after:.12,roof:-1.1,floor:1.3,bed:-46})
export function makeDip(){
  let under=false,held=0,off=0
  return {
    get under(){return under},get low(){return under?DIP.bed:DIP.floor},
    step(dt,y,may=true){
      const want=may&&(under?y<DIP.out:y<DIP.in);held=want===under?0:held+dt;if(held>=DIP.after||!may){if(want!==under)held=0;under=want};return under
    },
    // The picture's eye: it is carried through the surface in about a third of a second, not left lying in it.
    at(eyeY,dt,cut=false){
      const goal=under?min(eyeY,DIP.roof):max(eyeY,DIP.floor),d=goal-eyeY;off=cut?d:off+(d-off)*(1-exp(-dt*11));let y=eyeY+off
      return abs(y)<.55?under?-.55:.55:y
    }
  }
}
export const isUnder=e=>Array.isArray(e?.at)&&e.at[1]<-.5

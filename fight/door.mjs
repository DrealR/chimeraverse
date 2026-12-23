// The way in. The place is there from the first picture: its light set out long before you came. The two
// of them hang still in the air, and so does the lens (ring.mjs). Hold the pin and their time begins.
// One ring of light runs out from you through the streets, at the realm's own speed. Let go too soon
// and it comes back.
//
// Rule: what changes after you came is seen when its light has had time to reach you. That is the ring,
// and it is the chalk: a realm is its rules, and later you may ask to see them drawn.
// Mass: chalk grain, hatching and the bright edge, laid on in light.mjs.
import {C} from './clash.mjs'
import {ease} from './voyage.mjs'
import {door as rule} from './rattle/laws.mjs'
const {min,max,floor,exp}=Math
export const names=Object.freeze(['chalk','opening','closing','yours'])
export const text=`pub fn door(lit: u8, hand: u8) -> u8
    ensures yours { 14 < lit → result ≡ 3 }
    ensures opening { lit < 15 → hand ≡ 1 → result ≡ 1 }
    ensures closing { 0 < lit → lit < 15 → hand ≡ 0 → result ≡ 2 }
    ensures slipped { 0 < lit → lit < 15 → 1 < hand → result ≡ 2 }
    ensures chalk { lit ≡ 0 → hand ≡ 0 → result ≡ 0 }
    ensures blank { lit ≡ 0 → 1 < hand → result ≡ 0 }
    ensures bound { result ≤ 3 }
{
    if lit > 14 { 3 } else {
        if hand == 1 { 1 } else {
            if lit == 0 { 0 } else { 2 }
        }
    }
}`
export const lit8=s=>min(255,max(0,floor(s*100+1e-6)))
// Their clock starts slowly, and hangs there for the first four seconds: a blow is a slow turn in the air, and the
// lens has time to pass a wall of lit windows without one of them beating. Then it speeds up to yours. `light` is that clock.
const SLOW=.1,HANG=.06,OPEN=1.5,SOON=.5,WAIT=4,WAKE=4,sum=u=>u<=0?0:u>=1?.5+(u-1):u*u*u*u*(2.5-3*u+u*u)
export const pace=t=>SLOW-(SLOW-HANG)*ease((t-OPEN)/SOON)+(1-HANG)*ease((t-WAIT)/WAKE)
export const light=t=>SLOW*t-(SLOW-HANG)*SOON*sum((t-OPEN)/SOON)+(1-HANG)*WAKE*sum((t-WAIT)/WAKE)
export const ALL=62000,FADE=900 // metres: past the furthest world, and where the ring has thinned to nothing
export function makeDoor({open=false,calm=false}={}){
  let t=open?99:0,idle=0,hand=0,phase=open?'yours':'chalk',veil=0,peek=0,want=0,since=1,seen=ALL*2,hurry=1
  // What the ears should get: nothing while their time stands still, a swell while the ring travels, then the place itself. Chalk is heard when it is seen.
  const due=()=>{if(phase==='yours'&&light(t)*C>ALL)return {chalk:peek*.6,dawn:0,real:1-.55*peek}
    const near=min(1,Math.log10(1+light(t)*C)/3);return {chalk:peek*.6,dawn:near*(1-ease((t-7)/5)),real:ease((t-1.2)/5)*(1-.55*peek)}}
  const heard=due()
  return {
    hold(v){hand=v?1:0},skip(){t=max(t,light(t)<.15?2.2:t);hand=0},rush(){hurry=8},wake(){hurry=max(hurry,4)},peek(v){want=v&&phase==='yours'?1:0},
    step(dt){
      if(!(dt>=0&&dt<Infinity))return this // no length of time: nothing moves
      idle+=dt;phase=names[rule(lit8(light(t)),hand)]
      if(phase==='opening'||phase==='yours')t+=dt*(phase==='yours'?hurry:1);else t=max(0,t-dt*3)
      // A held key asks thirty times a second. The picture turns round four times a second at most, so it can never flash more than three.
      since+=dt;if(want!==peek&&since>=.25){peek=want;since=0}
      veil=max(0,min(1,veil+(peek&&phase==='yours'?dt/.6:-dt/1.4))) // for people who asked for less motion, the whole picture fades to the drawing instead
      // Hold the pin again later and the drawing shows through, from far away inward.
      if(phase==='yours'){if(peek)seen=max(26,seen*exp(-dt*(seen>2600?6:3.2)));else if(seen<ALL*2)seen=min(ALL*2,seen+C*dt*max(1,seen/900))}
      // It is heard as a slide: a skip or a look at the drawing never steps the sound.
      const to=due(),most=dt*6;for(const k in to)heard[k]=Math.abs(to[k]-heard[k])<=most?to[k]:heard[k]+(to[k]>heard[k]?most:-most)
      return this
    },
    get phase(){return phase},get t(){return t},get idle(){return idle},get inside(){return phase==='yours'},get pace(){return phase==='chalk'?0:pace(t)},
    get peeking(){return want===1},
    get sound(){return {...heard}},
    // done: the picture is the plain place, with nothing of the door in it. settled: the watching camera may have it.
    get done(){return !peek&&(calm?veil===0:seen>=ALL&&(open||t===0||light(t)*C>FADE))},get settled(){return phase==='yours'&&t>=9},
    // How far you still see the place and not the drawing, how far the ring has run, and the plain fade.
    get picture(){return calm?{calm,front:ALL*2,draw:ALL*2,ring:0,veil}:{front:seen,draw:ALL*2,ring:open?0:light(t)*C,veil:0}}
  }
}
// The lens turns as slowly as they do until their time is yours.
export const slowly=t=>.15+.85*ease((t-WAIT)/WAKE)

// Every push has its answer. Off the ground or down on it, what a body gives the ground is its momentum, and the ground answers as it can.
//
// Rule: the stone under the feet takes the momentum p. A lump of M kilograms that takes p moves with p²/2M joules, and those are the joules that can break it.
//       So the answer comes from weight and speed alone, and it is the same one for a lift-off and for a landing.
// Rule: up to `holds` a street gives a little and comes back: a hop, a run and a jump off a roof leave it whole.
// Rule: every joule is the body's own. What breaks, what flies, what runs out over the street and what warms it add up to what the body had.
// Rule: holding loads the legs and letting go is the push, at once. Longer is harder, until the legs hold no more and go by themselves.
// Mass: the numbers below. They are chosen by eye, so that a street stays a street.
export const LIFT=Object.freeze({
  holds:18000,        // N s a street takes without a mark: a body of 400 kg at 45 m/s, which is as fast as you come down when you only fly down
  most:36000,         // J that break it at the very most: 25 blocks of stone
  throws:.10,ring:.05,// of what the body had: what the pieces fly with, and what runs out along the ground
  full:.8,            // s from the press until the legs hold no more
  low:34,top:60,each:2.5, // m/s: the least a loaded lift-off gives, the most with no Super Atom, and what each one adds
  still:3,lean:.25,   // m/s and stick: who is slower and leans less than this is standing, and only who stands can load
  near:30,            // m: in a fight with somebody this close there is no time to kneel
  goes:.9,            // s a full lift-off carries before you hover
  steep:34,           // m/s downwards from which a street catches you, however fast you come
  beat:.13,           // s a hard landing keeps your feet where they are
  wave:55,reach:26    // m/s and m: how fast and how far the ring runs out over the street
})
const {min,max,hypot}=Math,L=LIFT,C=1200 // m/s, light, as in clash.mjs
const fine=v=>typeof v==='number'&&Number.isFinite(v)&&v>0?v:0
const NONE=Object.freeze({p:0,crack:0,throws:0,ring:0,heat:0})
// J in a body of `mass` kg at `speed` m/s, by the same law of light as everything here.
export const energy=(mass,speed)=>{const b=min(.999999,fine(speed)/C),g=1/Math.sqrt(1-b*b);return fine(mass)*Math.pow(fine(speed),2)*g*g/(g+1)}
/** p: N s given to the ground. had: J the body has for it. stone: kg of ground under the feet. */
export function answers({p,had,stone}={}){
  p=fine(p);had=fine(had);stone=fine(stone);if(!p||!had||!stone)return NONE
  const over=max(0,p*p-L.holds*L.holds)/(2*stone),crack=min(had,L.most,over),left=had-crack,throws=crack>0?min(left,had*L.throws):0,ring=min(left-throws,had*L.ring)
  return Object.freeze({p,crack,throws,ring,heat:left-throws-ring})
}
// 0 to 1: how full the legs are, `t` s after the press.
export const loadOf=t=>min(1,fine(t)/L.full)
// m/s straight off the ground, for a load and so many Super Atoms.
export const leaves=(load,n)=>L.low+(L.top+L.each*min(12,fine(n))-L.low)*min(1,fine(load))
// How strong the ring is where it has come to: it thins out as it widens. 0 past its reach.
export const ringAt=r=>r>=0&&r<L.reach?(1-r/L.reach)/max(1,hypot(1,r/6)):0

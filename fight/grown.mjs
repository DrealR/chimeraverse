// What your light is like when you are large or small. One number for each thing, all out of your size.
//
// Rule: what you throw is as wide as the arm that throws it, and as strong as the light you put in. Twice as wide, twice the light, twice the push and
//       twice the plates: one joule does the same at every size, never more.
// Rule: large is slow to leave and slow to come. Small is thin, early and quick, and you can throw many.
// Rule: whoever is at their own size is not touched by any of this. Every number is then exactly 1.
// No page, no clock and no dice. sqrt only, so two computers count the same.
import {sizeOf} from './size.mjs'
import {velocity} from './clash.mjs'
const {min,max,sqrt}=Math
export const GROWN=Object.freeze({own:.95}) // m: how far the light of somebody of their own size reaches round its line. What a body adds is the fight's own (arena.mjs, lit)
const ONE=Object.freeze({k:1,light:1,holds:1,pace:1,ready:1,over:0})
// light: how much more goes out, in a blast and each second of a beam. holds: how much two hands can hold (nobody has more light because they are large).
// pace: how fast it flies. ready: how much sooner it leaves. over: m that it reaches further round its line.
export function grown(f){const k=typeof f==='number'?f:sizeOf(f);if(k===1)return ONE;const r=sqrt(k),q=sqrt(r);return {k,light:k,holds:min(1,k),pace:1/q,ready:1/r,over:GROWN.own*(k-1)}}
// How thick it is drawn, beside one of its own size. `big` is how strong it is beside a full one (pour.mjs).
export const thick=b=>{const k=b.wide??1;return sqrt((b.big??1)/k)*k}
// ---- a blade
// The arm that swings it is the size law's own (size.mjs, `sizedMove` and `sweeps`): it reaches further and costs nothing. What is more than that is light:
// a blade twice as long holds more of it, you pay for it as you swing, and where it lands a joule does what a joule of a blast does.
export const EDGE=Object.freeze({
  light:1.4e6,tip:130,   // J for each size above your own, in a blow of this many m/s
  bites:.0135,sends:3.4e-3, // J of armour and N s of push for one joule, the same as a blast gives (arena.mjs, burst; pour.mjs)
  soaks:.27,most:.25})   // what is left of it behind a guard, as with any blow, and the most of your light one swing takes
export const edge=(f,tip)=>{const k=sizeOf(f);return k>1?min((k-1)*EDGE.light*Math.pow((tip/EDGE.tip),2),max(0,f.charge)*EDGE.most):0}
// You swing. armed: is there a blade in that hand? A bare one holds no light.
export function kindle(f,armed,s){const q=f.act,J=armed?edge(f,q.tip*sqrt(q.left)):0;if(!(J>0))return;f.charge-=J;s.total.paid+=J;q.light=J/q.left}
// It lands. Back comes what it takes from the armour, in J.
export function sinks(o,q,type,line){
  const J=(q.light??0)*(type==='hit'?1:type==='soak'?EDGE.soaks:0);if(!(J>0))return 0
  const fast=max(1,line[0]*o.v[0]+line[1]*o.v[1]+line[2]*o.v[2]),p=min(J*EDGE.sends,.5*J/fast);for(let i=0;i<3;i++)o.p[i]+=line[i]*p;o.v=velocity(o);return J*EDGE.bites
}

// Falling to a world, and burning in its air. The pull itself is in pull.mjs; here is what happens when nothing holds you against it.
//
// Law: hands off, the world has all of you: GM/r², the closer the harder, for a player, a rival, a twin and a limp body.
// Law: air holds back by its thickness and the square of your speed. So every height has a speed at which you fall no faster: great where it is thin, small where it is thick.
// Law: what you lose to the air comes out as heat: thickness times the cube of your speed. It lights you, and hurts nobody.
// Rule: low down your wings open and catch you by the same air. Below that line everything is as it always was.
// Rule: above it, holding yourself up is paid in light: your weight, for as long as you hold it. Out of light, you fall. A boost climbs as it always did.
// Rule: a push does not fold your wings, so while you steer the air still carries its share (pull.mjs). Letting go folds them.
// Every world by the same rule: how heavy, how wide and how much air is all that differs. The names of the stages are those of the planet-pull lane, kept by Mei.
import {mass,at} from './pull.mjs'
import {heavyFactor} from './up-always.mjs'
export const FALLS=Object.freeze({
  line:.5,         // share of a world's air up to which the wings hold you, hands off
  soft:.12,        // and over how much more of it they let go
  folds:5,         // 1/s: how fast they fold when you let go, and open when you push
  thins:.95,       // share of a world's air in which its thickness goes down to a third
  body:700,        // m of thick air that take two thirds of a falling body's speed
  wings:.1,        // share of a world's air that takes as much with the wings open
  opens:300,       // m/s²: what they hold with at the least, where the air takes you
  catches:120,     // m/s down past the line from which it is a fall they have to catch
  lift:100,        // J for each newton second you hold against a world: as if your weight went up 100 m every second
  most:1.5,        // times your weight: the most you can hold with
  sinks:60,least:4,// m/s: how fast the last thin air above the line lets you down, and never slower than this
  heat:2.2e7,      // thickness times m³/s³ that make a heat of 100
  comes:200,       // m/s down, from which who comes in burns all the way, wings or no wings
  has:1,           // m/s²: where all worlds together pull less than this, you float: letting go slows you
  rests:.8,        // 1/s: and how soon it brings you to rest there
  rock:6000,       // m: a world without a gravity of its own in the table is as dense as the first one, so it pulls as its size says
  drifts:.6,       // hands off, this share of the way that goes along with you far out stays behind
  warms:7,cools:1.5// 1/s
})
const {max,min,exp,sqrt}=Math,F=FALLS,ease=v=>(v=max(0,min(1,v)),v*v*(3-2*v))
export const others=()=>[]
export const thick=(w,h)=>exp(-max(0,h)/(w.air*F.thins))                      // 1 at the ground
export const folded=(w,h)=>ease((h/w.air-F.line)/F.soft)                      // how much of you the world has, hands off
export const slows=(w,h,v,dt,L=F.body)=>{const k=v*thick(w,h)*dt/L;return k/(1+k)} // share of its speed a body loses in one step
export const ends=(w,h,L=F.body)=>sqrt(at(w,h)*L/thick(w,h))                  // m/s: no faster than this, if the air had the time
export const heat=(w,h,v,share=1)=>100*min(1,thick(w,h)*Math.pow(v,3)*share/F.heat)    // 0 to 100
export const costs=(m,g)=>m*g*F.lift                                          // J a second
const STAGES=[[75,'blazing-entry'],[60,'reentry-fire'],[25,'friction-sparks'],[1,'wind-rush'],[0,'none']]
export const stage=h=>STAGES.find(([from])=>h>=from)?.[1]??'none'
export const floats=g=>ease((F.has-g)/F.has*2)                                // how much of you no world has
// One step of the hands without a boost. v, want: m/s. n: up. full: m/s² they push with. k: how much of you is the world's. g: its pull, m/s². r: how much faster time runs along the way out there.
// all: the pull of all worlds together. off: nobody pushes. catching: the wings are taking a fall. bill(a): asks for a m/s of lift, gives what the light pays for.
export function eases({v,want,to=want,n,full,dt,k,g,all=g,r=1,w,h,off,catching=false,bill=()=>0}){
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],vn=dot(v,n),wn=dot(want,n),rest=off?1-exp(-dt*F.rests*floats(all)):0,air=1-k
  const flat=v.map((c,i)=>c-n[i]*vn),goal=want.map((c,i)=>c-n[i]*wn),speed=Math.hypot(...v)
  const grip=max(full,F.opens,catching?thick(w,h)*speed*speed/(F.wings*w.air):0)           // open wings: the same law of air, and much more of them
  // to the side: air to push on, or your own push. Hands off with no air there is nothing to stop you.
  let e=goal.map((c,i)=>c-flat[i]);const l=Math.hypot(...e),most=max((off?grip*air:full)*dt,l*rest);if(l>most)e=e.map(c=>c*most/l)
  // up and down
  const sink=k>0?-max(F.least,F.sinks*ease(k))*(1-floats(all)):0,heavy=heavyFactor(k,g),toN=dot(to,n),climbs=!off&&toN>0
  const down=off?sink:toN<-.3*Math.hypot(...to)?min(vn,wn):climbs?toN*heavy+g*k*r*dt:min(max(wn,toN),wn+g*k*r*dt*(1+(F.most-1)*max(0,min(1,(wn-vn)/(full*dt))))),most_=max(grip*air*dt,-vn*rest)
  let up=0;const need=down-vn;if(need<=0)up=max(need,-max((off?grip*air:full)*dt,vn*rest));else{
    up=max(0,min(min(down,sink)-vn,most_))                                      // the air alone only lets you down gently
    const left=need-up,weight=g*k*r*dt;if(!off&&left>0){                          // gravity makes climbing heavier, never dead; moving stays free of light
      const a=min(left,weight),paid=a>0?bill(a):0,part=a>0?paid/a:1,more=min(left-a,max(0,most_-up))*part;up+=paid+more
      if(part>=1&&left-a-more>0){const extra=climbs?max(full*heavy,30*heavy)*dt:(F.most-1)*weight;up+=bill(min(left-a-more,extra))}}}
  return v.map((c,i)=>c+e[i]+n[i]*up)
}

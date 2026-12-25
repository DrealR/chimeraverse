import {keep as keep_} from './kept.mjs'
// The laws of the fight. Each one is a single line, because the player can open
// the glass and read the very line that just decided a blow.
//
// Units are metres, seconds, kilograms and joules. Light is slow in this world,
// so the effects of real relativity can be felt by a person flying.
import {blow,text} from './blow.mjs'
export const C=1200, AIR=343
export const laws=Object.freeze({
  weight:v=>1/Math.sqrt(1-(v/C)*(v/C)),
  speed:(push,mass)=>push/Math.hypot(mass,push/C),
  clock:v=>Math.sqrt(1-(v/C)*(v/C)),
  windup:tip=>tip/700,
  brace:age=>age<0?1:age<=.1?14:4,
  spring:age=>age<0?.25:age<=.1?.95:Math.max(.1,.45-age),
  push:(a,b,closing,spring)=>(1+spring)*closing*a*b/(a+b||1),
  hold:energy=>Math.min(.11,Math.sqrt(Math.max(0,energy))/32000),
  boom:(energy,distance)=>energy/(4*Math.PI*Math.pow(Math.max(1,distance),2)),
  heard:distance=>distance/AIR,
  seen:distance=>distance/C,
  cone:v=>v>AIR?Math.asin(AIR/v):Math.PI/2,
  beam:energy=>energy/C,
  pull:(strength,distance)=>strength*3e5/(distance*distance+144),
  tint:(v,ahead)=>Math.sqrt(1-(v/C)*(v/C))/(1-ahead*v/C),
  breach:(mass,block)=>mass/(mass+.12*block),
  blow
})
export const says=Object.freeze({
  weight:'The faster you go, the harder you are to turn, and the harder you hit.',
  speed:'Push as hard as you like. You get closer to light and never reach it.',
  clock:'Your own clock slows down when you go fast, so your guard comes back later.',
  windup:'A faster swing needs a longer wind-up. That is the tell to watch for.',
  spring:'A guard raised at the last moment springs the blow back. An old one soaks it.',
  brace:'A guard leans on the air behind you, so a blow moves you less.',
  push:'Both fighters get the same push, in opposite directions.',
  hold:'A big hit holds both clocks for a moment. Neither side gets a head start.',
  boom:'The shock wave spreads out, so twice as far away it is four times weaker.',
  heard:'You see it first. The boom gets to you later.',
  seen:'Light takes time too. From far off you see where they were.',
  cone:'Faster than sound, your own noise trails behind you in a cone.',
  beam:'Light is slow here, so light can push. It pushes the one who fired it too.',
  pull:'The well pulls hardest up close and lets go gently with distance.',
  tint:'What you fly toward turns blue. What you leave turns red.',
  breach:'Every block you smash takes some of your speed with it.',
  blow:'This rule alone decides how a blow ends. It is written in Rattle, and every pair of numbers it can be given has been checked.'
})
// The words a law is written in. The Rattle rule keeps its own promises above it.
export const wording=name=>name==='blow'?text:laws[name].toString()
export const body=({mass,v=[0,0,0]})=>{if(!(Math.hypot(...v)<C))throw new RangeError('nothing with weight reaches light');const w=laws.weight(Math.hypot(...v));return {mass,p:v.map(x=>x*mass*w)}}
export function velocity({mass,p}){const l=Math.hypot(...p);if(!l)return [0,0,0];const k=laws.speed(l,mass)/l;return p.map(x=>x*k)}
// Energy of motion, on top of the energy of simply being there.
export function energyOf({mass,p}){const l=Math.hypot(...p);return l*(l/(mass+Math.hypot(mass,l/C)))}
// Two bodies meet along the line n, pointing from a to b. Momentum is kept to
// the last digit. The energy that is let go is returned, so it has to go somewhere.
export function collide(a,b,line,spring,run=(name,...args)=>laws[name](...args)){
  const long=Math.hypot(...line);if(!(long>0&&long<Infinity))throw new RangeError('a blow needs a direction')
  const n=Math.abs(long-1)<1e-12?line:line.map(x=>x/long)
  const va=velocity(a),vb=velocity(b),closing=va.reduce((s,x,k)=>s+(x-vb[k])*n[k],0)
  if(!(closing>0))return {a,b,closing:0,push:0,loose:0}
  const heavy=x=>Math.hypot(x.mass,Math.hypot(...x.p)/C)
  const push=run('push',heavy(a),heavy(b),closing,spring)
  const A={...a,p:a.p.map((x,k)=>x-push*n[k])},B={...b,p:b.p.map((x,k)=>x+push*n[k])}
  return {a:A,b:B,closing,push,loose:energyOf(a)+energyOf(b)-energyOf(A)-energyOf(B)}
}
// The glass: a short memory of which law ran, with what, and what it answered.
// It keeps the function's own text, so what you read is what ran.
export function glass(size=24){
  const rows=[]
  return  keep_({rows,run(tick,name,...args){
    if(!Object.hasOwn(laws,name))throw new RangeError('no such law')
    const out=laws[name](...args)
    rows.push({tick,name,in:args,out,code:wording(name),says:says[name]})
    if(rows.length>size)rows.shift()
    return out
  }},()=>({set:[size],held:[rows]}),v_=>{[size]=v_})
}

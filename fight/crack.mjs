// A hit strong enough cracks the music. Everybody hears the same break, the song keeps its place, and it heals by itself.
export const FULL=4e7,EAR=60,FROM=.25,NOTHING=.85,HUSH=.55,HEAL=.9 // * all a body can hold (J), metres, where breaking starts, where it stops, seconds of nothing, seconds to heal
const {min,max,exp}=Math,good=n=>Number.isFinite(n)&&n>0
// How much of a hit somebody feels from where they stand, 0 to 1.
export const felt=(joules,metres)=>good(joules)?1-exp(-1.6*joules/FULL/(1+Math.pow((max(0,metres||0)/EAR),2))):0
export const whole=()=>Object.freeze({crack:0,t:-1e9,hush:-1e9})
const left=(s,t)=>s.crack*exp(-max(0,t-max(s.t,s.hush))/HEAL)
export function strike(s,{joules,metres,t}){const f=felt(joules,metres),now=left(s,t);if(f<=now)return s;return Object.freeze({crack:f,t,hush:f>=NOTHING&&t>s.hush+2?t+HUSH:s.hush})}
// What the song does now. skip is always 0: the song goes on underneath.
export function hear(s,t){const gap=t>=s.t&&t<s.hush&&s.crack>=NOTHING,c=left(s,t),deep=max(0,(c-FROM)/(1-FROM));return {gap,gain:gap?0:min(1,1-.35*c),cents:deep?-300*deep:0,cut:max(300,18000*Math.pow((1-deep),3)),skip:0}}

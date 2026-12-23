// Every Chimera is born with a voice, and it comes from the body: size sets how low, stuff sets how it rings.
// A feeling moves a voice and never turns it into somebody else's. Whatever crosses between two voices has to arrive whole.
import {BODIES} from '../powers/powers.mjs'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),between=(a,b,t)=>a*Math.pow((b/a),t)
// How firm a stuff is, from the measured numbers in the powers table: 0 is the lightest, 1 the hardest.
const HARD=Object.values(BODIES).map(b=>Math.log10(b.hard)),LOW=Math.min(...HARD),TOP=Math.max(...HARD)
const firm=body=>(Math.log10(BODIES[body].hard)-LOW)/(TOP-LOW)
// First guesses, to be moved by ear. How much of the sound is air, and how rough it is.
const AIRY={air:.9,fire:.6,sand:.7,water:.45,light:.15,lightning:.35,flesh:.25,wood:.2,ice:.1,stone:.12,metal:.05,rubber:.3}
const ROUGH={air:.05,fire:.65,sand:.8,water:.15,light:.03,lightning:.9,flesh:.1,wood:.35,ice:.2,stone:.55,metal:.08,rubber:.25}
// size 1 is a grown person, about 150 vibrations a second.
export function voice({body='flesh',size=1}={}){
  if(!Object.hasOwn(BODIES,body))throw new RangeError(`no such stuff: ${body}`)
  if(!(size>0&&Number.isFinite(size)))throw new RangeError('size must be above zero')
  const f=firm(body)
  return Object.freeze({body,size,low:clamp(150/Math.pow(size,.6),40,1000),bright:between(.6,1.8,f),ring:between(.05,4,f),breath:AIRY[body],rough:ROUGH[body],pace:clamp(1/Math.pow(size,.15),.6,1.4)})
}
// How far apart two voices are to the ear. 0 is the same voice.
export const apart=(a,b)=>Math.hypot(Math.log2(a.low/b.low)/3,Math.log2(a.bright/b.bright),Math.log2(a.ring/b.ring)/6,a.breath-b.breath,a.rough-b.rough)
export const FEEL=Object.freeze({calm:{low:1,pace:1,push:.5},glad:{low:1.06,pace:1.12,push:.65},afraid:{low:1.09,pace:1.25,push:.35},angry:{low:.95,pace:1.1,push:1},sad:{low:.95,pace:.8,push:.3},proud:{low:.97,pace:.9,push:.8}})
export function say(v,feel='calm',much=1){
  if(!Object.hasOwn(FEEL,feel))throw new RangeError(`no such feeling: ${feel}`)
  const f=FEEL[feel],m=clamp(+much||0,0,1);return{...v,low:v.low*Math.pow(f.low,m),pace:v.pace*Math.pow(f.pace,m),push:.5+(f.push-.5)*m}
}
// Did the meaning arrive? What was meant beside what was understood. Anything lost is asked about, never acted on.
const MUST=['act','who','not','many']
export function kept(meant,got){
  if(!meant||!got)return{ok:false,lost:[...MUST]}
  const same=k=>k==='not'?!!meant.not===!!got.not:k==='many'?(meant.many??1)===(got.many??1):(meant[k]??null)===(got[k]??null)
  const lost=MUST.filter(k=>!same(k));if(Math.abs((meant.how??.5)-(got.how??.5))>.35)lost.push('how')
  return{ok:!lost.length,lost}
}
// Anything can be spoken to. It does what it can, asks when it isn't sure, and says plainly what it can't do.
export function meet(thing,card,sure=.6){
  const can=[...(thing?.can??[])];if(!card?.act)return{can}
  if(!can.includes(card.act))return{cannot:card.act,can}
  if(!((card.sure??0)>=sure))return{ask:card.act}
  return card.not?{hold:card.act}:{do:card.act}
}
// The same thing said, for ears, eyes and hands, on the same beats. Light never beats faster than three a second.
export function forms(v,feel='calm',beats=2){
  const s=say(v,feel),gap=Math.max(1/3,.42/s.pace),n=clamp(Math.round(beats)||1,1,12)
  const each=f=>Array.from({length:n},(_,i)=>({at:i*gap,...f(i)}))
  return{sound:each(i=>({note:s.low*(i===n-1&&feel!=='afraid'?.94:1+.06*(i%2)),push:s.push,ring:s.ring})),light:each(()=>({body:v.body,push:s.push,fade:gap*.8})),touch:each(()=>({push:clamp(s.push,.1,1),long:clamp(.05+.05*Math.log2(1+v.size),.05,.3)}))}
}

// The simple ways of fighting. Every one of them is an ordinary press the arena already knows, so a person can do all of it too.
// Rule: a way gives nobody strength. It says from where it works, what it costs, and what an open eye sees it do.
import {price} from '../arena.mjs'
import {PUSH_PULSE} from '../will.mjs'
const way=(key,word,does,from,to,light)=>Object.freeze({key,word,does,from,to,light})
export const WAYS=Object.freeze(Object.fromEntries([
  way('cut','Cut','a quick blade, close up',0,34,0),
  way('ram','Ram','all your speed in one blow',38,170,0),
  way('hold','Hold','close a hand, then throw',0,80,0),
  way('beam','Beam','a line of light',22,190,price.beam),
  way('stone','Stone','the street gets up and flies',14,130,price.hurl),
  way('push','Push','send them into the next wall',4,70,PUSH_PULSE),
  way('step','Step','gone, and then behind them',45,210,price.step),
  way('well','Well','a weight that pulls all of them in',26,105,price.well)
].map(w=>[w.key,w])))
export const KEYS=Object.freeze(Object.keys(WAYS))
// What everybody has from the first second: a hit, a hand that takes hold and pulls, and a light. The arena gives them guard, boost and gathering as well.
export const BASICS=Object.freeze(['cut','hold','beam'])
// And everybody comes with one of these six. That is where they are special. Step and Well grow out of them (grow.mjs, ROOTS).
export const FIRST=Object.freeze(KEYS.slice(0,6))
export const BODIES=Object.freeze({light:Object.freeze({mass:330}),middle:Object.freeze({mass:400}),heavy:Object.freeze({mass:490})})
export const OUT=.34 // the share of a coat below which somebody is out of it: the arena's own number
export const RAM=220 // m/s two bodies close at. From here the arena itself counts speed as weight in the blow, so that is a ram

// Whose doing an event was, whom it was done to, and by which way. null: nobody can put it down to a way.
// `cast` remembers what each one last did that works from far off (a throw, a push), because the wall or the body they meet says it later.
export function credit(e,cast={},now=0){
  const by=e.by,to=e.to,lately=(k,s)=>now-(cast[k]?.[by]??-9)<s
  if(!(by>=0))return null
  switch(e.type){
    case 'hit': return {by,to,way:(e.rush??0)>=RAM&&(e.speed??0)>=RAM*.7?'ram':'cut',J:e.energy}
    case 'more': return e.part==='hit'?{by,to,way:'cut',J:e.energy??0}:null // one of your other two
    case 'soak': return {by:to,to:by,way:'guard',J:0}
    case 'spring': return {by:to,to:by,way:'guard',J:e.energy}
    case 'burn': return {by,to,way:'beam',J:e.energy}
    case 'pelt': return {by,to,way:'stone',J:0}
    case 'dive': case 'slam': return to>=0?{by,to,way:'hold',J:e.energy??0}:null
    case 'fling': return to>=0?{by,to,way:'hold',J:0}:null
    case 'bump': return {by,to:e.a===by?to:e.a,way:lately('push',1.3)&&!lately('fling',1.4)?'push':lately('fling',1.4)?'hold':'ram',J:e.energy}
    case 'will-push': return to>=0?{by,to,way:'push',J:0}:null
    case 'collapse': return {by,to:-1,way:'well',J:e.energy}
    default: return null
  }
}

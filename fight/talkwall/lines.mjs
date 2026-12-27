// A sentence can only begin with an event we know how to say. All the
// observations, including the grammatical subjects, come from that event.
import {script} from './voices.mjs'
export {script}
export const shape=line=>line.toLowerCase().replace(/[^a-z0-9]/g,'')

// present, past and the thing the witness is talking about
const turns={
  leap:['~ jumps','~ jumped','~’s jump'],
  takeoff:['~ takes flight','~ took off','~’s takeoff'],
  sonic:['~ breaks the sound barrier','~ broke the sound barrier','~’s burst of speed'],
  splash:['~ splashes in','~ splashed in','~’s splash'],
  touch:['~ lands','~ landed','~’s landing'],
  hit:['~ lands a blow','~ landed a blow','~’s strike'],
  bout:['~ enters a bout','~ joined a bout','~’s bout'],
  wake:['~ comes round','~ came round','~ waking up'],
  tear:['~ pulls a piece free','~ tore a piece free','~’s feat of strength'],
  calm:['~ leaves the fight','~ left the fight','the end of ~’s bout'],
  beam:['~ fires a beam','~ sent a beam','~’s beam'],
  mirror:['~ turns a beam back','~ turned a beam back','~’s reflected beam'],
  guard:['~ blocks a blow','~ blocked a blow','~’s guard'],
  seam:['two beams meet','two beams met','the meeting of two beams'],
  clash:['two blows meet','two blows met','the clash'],
  topple:['a wall tips over','a wall tipped over','the falling wall'],
  mend:['a piece slots back in','a piece went back in','the bit put back'],
  storm:['rain sweeps in','rain swept in','the rain in the square'],
  rescue:['~ brings % back safe','~ got % to safety','~ saving %'],
  lead:['~ leads % away','~ led % away','~ helping %'],
  home:['a home is whole again','a home was put right','the house put right'],
  house:['a new home goes up','a new home went up','the new house'],
  record:['~ sets a new mark here','~ flew faster this time','~’s new flight mark']
}
export const allKinds=Object.freeze(Object.keys(turns))
// Only the question needs this shorter form. The name and precise act are
// in the sentence above. Never pad the day with the same question renamed.
const subject={
  leap:'the jump',takeoff:'the takeoff',sonic:'that burst of speed',splash:'the splash',touch:'the landing',
  hit:'the blow',bout:'the bout',wake:'that moment',tear:'that loose piece',calm:'the end of the bout',
  beam:'the beam',mirror:'the returning beam',guard:'the guard',seam:'the seam of light',clash:'the clash',
  topple:'the falling wall',mend:'the repair',storm:'the rain',rescue:'the rescue',lead:'that bit of help',
  home:'the work on the house',house:'the new place',record:'the faster flight'
}

const occasion={
  hit:'danger',tear:'danger',topple:'danger',
  wake:'relief',rescue:'relief',lead:'relief',
  takeoff:'flight',sonic:'flight',record:'flight',
  bout:'contest',guard:'contest',beam:'contest',mirror:'contest',seam:'contest',clash:'contest'
}
export const opening=(name,kind)=>script[name]?.[occasion[kind]??'tell']
function tell(p,q){
  let turn=turns[q.kind]
  if(!turn)return null
  if(q.kind==='leap'&&q.air)turn=['~ kicks up in flight','~ leapt in midair','~’s midair leap']
  if(q.kind==='touch'&&q.wet)turn=['~ lands in water','~ landed in water','~’s wet landing']
  return p.replace(/[@*#]/,(key,i)=>{
    let x=turn['@*#'.indexOf(key)].replace('~',q.who).replace('%',q.other)
    if(!i||/[.?!] $/.test(p.slice(0,i)))x=x[0].toUpperCase()+x.slice(1)
    return x
  })
}
export function words(w,story,role='tell'){
  const p=script[w.name]
  if(!p||!Object.hasOwn(turns,story.kind))return null
  const s=role==='tell'?opening(w.name,story.kind):p[role]
  if(typeof s!=='string')return null
  if(role==='after')return s.replace('#',subject[story.kind])
  return role==='tell'?tell(s,story):s
}

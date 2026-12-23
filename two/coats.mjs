// What everybody wears, so nobody has to ask who is who. The first person is the sea, the second is violet, the rivals are embers.
//
// Rule: one light for each side of the story, on the coat, the sword, the mark over the head and the panel in the corner.
import {MATS} from '../fight/flesh/body.mjs'
import {PAINT} from '../fight/flesh/look.mjs'
import {coats as blocks} from '../fight/city.mjs'
export const hues=Object.freeze([[.30,1.65,1.75],[2.2,.62,.22],[1.5,.55,2.6],[1,1,1]].map(Object.freeze)) // in the order the picture keeps them: slot 0, 1, 2, 3
export const css=Object.freeze(['#4fe3ea','#b98cff','#ff8a4c']) // first, second, rivals
const wear=Object.freeze([
  {kind:'aster',figure:0,body:[.020,.050,.060],plate:[.012,.150,.165],sheet:[.014,.180,.200],skin:[.180,.100,.066],hair:[.60,.61,.63]},
  {kind:'oro',figure:1,body:[.040,.026,.075],plate:[.150,.045,.330],sheet:[.170,.050,.400],skin:[.260,.150,.095],hair:[.016,.010,.008]},
  {kind:'oro',figure:1,body:[.075,.018,.018],plate:[.270,.014,.016],sheet:[.235,.012,.014],skin:[.360,.212,.140],hair:[.030,.018,.013]},
  {kind:'aster',figure:0,body:[.060,.028,.010],plate:[.420,.130,.012],sheet:[.420,.120,.014],skin:[.085,.045,.028],hair:[.240,.150,.060]},
  {kind:'oro',figure:1,body:[.045,.012,.020],plate:[.200,.016,.045],sheet:[.240,.018,.050],skin:[.420,.270,.190],hair:[.300,.120,.035]}
])
const list=(who,last)=>['main','trim','light',last].map(part=>blocks[who][part])
// slot: which of the four lights is theirs.
export const slotOf=i=>i===0?0:i===1?2:1
export const wearOf=i=>wear[i]
export function coatOf(i){
  const w=wear[i],hue=hues[slotOf(i)],most=Math.max(...hue),own={body:w.body,plate:w.plate,sheet:w.sheet,skin:w.skin,lid:w.skin.map(v=>v*.9),hair:w.hair,brow:w.hair.map(v=>v*.55),light:hue.map(v=>v/most),boot:w.body}
  const uPaint=new Float32Array(MATS.length*8);MATS.forEach((m,k)=>{const p=[...PAINT[w.kind][m]];own[m]?.forEach((v,q)=>{p[q]=v});uPaint.set(p,k*8)})
  return {uPaint,uHue:own.light}
}
export const chipsOf=i=>i===1?list('chai','pale' in blocks.chai?'pale':'deep'):i===0?list('aster','pale'):list('oro','dark')

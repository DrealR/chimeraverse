// Which sign belongs to a move, on whatever is in somebody's hands now: a controller, the keys or a finger. Only looked up, never decided here.
// The controller's come from padmap.mjs. The keys and the touch buttons are the fight's own (play.mjs, index.html); a move without one has no sign.
import {move,buttonsOf,label} from './padmap.mjs'
export const KEYS=Object.freeze({jump:'Space',rise:'Space',drop:'C',boost:'Shift',run:'Shift',quick:'Arrow keys',heavy:'Z + arrow keys',guard:'F',charge:'G',beam:'1',well:'2',hurl:'3',step:'4',pull:'5',push:'6',slow:'I',hold:'K',again:'L',small:'Page Down',big:'Page Up',myself:'End',grab:'J',bear:'Z',ask:'R',give:'V',mend:'X',tag:'B',join:'N',view:'Y',world:'O',menu:'Esc',chat:'Enter'})
export const TOUCH=Object.freeze({jump:'Rise',rise:'Rise',drop:'Fall',quick:'Flick',guard:'Guard',charge:'Gather',beam:'Beam',well:'Well',hurl:'Hurl',step:'Step',pull:'Pull',push:'Push',grab:'Grab',bear:'Bear',ask:'Call',give:'Give',mend:'Mend',tag:'Tag',join:'Join',world:'Fly out'})
// device: 'play', 'box', 'keys' or 'touch'. from: the buttons it really came from, when that is known.
export function markOf(id,device,from){
  const m=move(id);if(!m)return null
  if(device==='play'||device==='box'){const buttons=from??buttonsOf(id);return {id,device,buttons:[...buttons],text:buttons.map(b=>label(b,device)).join(' + ')}}
  const text=(device==='touch'?TOUCH:KEYS)[id];return text?{id,device,buttons:[],text}:null
}
// Not a move of the body: nobody is told that these are running.
export const ASIDE=Object.freeze(['gear','force','sheet','menu','lock','chat','view','wish','before','after','powerSetNext','powerSetPrevious'])
// What the keys or a finger ask of the body in this step, by the same names. A controller says it itself.
const SAYS=[['guard',o=>o.guard],['charge',o=>o.gather],['bear',o=>o.bear],['boost',o=>o.boost],['rise',o=>o.move?.[1]>.5],['drop',o=>o.move?.[1]<-.5],['pull',o=>o.pull],['push',o=>o.push],['small',o=>o.small],['big',o=>o.big],['myself',o=>o.myself],
  ['heavy',o=>o.stroke&&o.bear],['quick',o=>o.stroke&&!o.bear],['grab',o=>o.grab||o.throw||o.call],['beam',o=>o.power==='beam'],['well',o=>o.power==='well'],['hurl',o=>o.power==='hurl'],['step',o=>o.power==='step'],['slow',o=>o.power==='slow'],['hold',o=>o.power==='hold'],['again',o=>o.power==='again']]
export const asksOf=out=>[...SAYS.filter(([,is])=>is(out)).map(([id])=>id),...(move(out.act)?[out.act]:[])]

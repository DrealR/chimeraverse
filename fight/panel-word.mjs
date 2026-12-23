// The words on the controls are actions too. Only an entire label asks for a change.
import {NAMES} from './ride.mjs'
const names=new Set(Object.values(NAMES).map(s=>s.toLowerCase()))
export function panelWord(text){
  const s=text.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ')
  const ask=/^(?:what does (?:the )?(.+?) (?:button )?do|what is (?:the )?(.+?) for|how do i (.+?))\??$/.exec(s)
  if(!ask&&s.endsWith('?'))return null
  const label=ask?(ask[1]||ask[2]||ask[3]):s.replace(/^please | please[.!]?$|[.!]$/g,'')
  const kind=names.has(label)?'camera':label==='beside me'?'dock':label==='chat'?'toggle':label==='✕'?'shut':null
  if(!kind)return null
  if(ask)return {kind:'how',what:kind}
  return kind==='shut'?{kind:'chat',show:false}:{kind}
}

// alive@1: who may speak, and when. Numbers in, a line out. No page, no clock of its own, no dice, nothing written back to the match.
//
// Rule 1, true: a line is only offered when its event has just happened to the one who says it. It starts WAIT after the event. An event older than OLD
//   is over: nothing is said, and nothing is saved up.
// Rule 2, one: one line stands at a time, as long as it takes to read (lasts), SHOW at most. Then SILENCE. Silence is the normal state.
// Rule 3, when not: before QUIET s of a round, while the caller says the glass belongs to something else (shut), and close to the last blow (hold).
// Rule 4, who: whoever cannot speak (can) or is on nobody's glass (seen) says nothing. One line for each seat in a round.
// Rule 5, again: the same line not twice in an HOUR of the show. The memory outlives the round; the caller keeps it.
// Rule 6, two at once: whoever has been silent longest, then the shorter line, then the order of the table.
export const ID='alive@1'
export const WAIT=.35      // s from the event to the first word
export const OLD=2         // s after which an event is over
export const SHOW=4        // s: the longest a line stands
export const lasts=say=>Math.max(1.8,Math.min(SHOW,.8+.06*String(say).length)) // s this one stands: .8 and .06 for each sign
export const SILENCE=12    // s of silence after it
export const QUIET=6       // s at the start of a round
export const HOUR=3600     // s of the show before the same line may be heard again
export const EACH=1        // lines for one seat in a round
export const ROW=16        // letters in a row. Two more where the row begins or ends a sentence: 'At last.' over 'A sensible street.' and not 'At last. A' over the rest
const {max,min}=Math

export const begin=()=>Object.freeze({past:Object.freeze({}),heard:Object.freeze([]),card:null,last:-Infinity,had:Object.freeze({})})
// What lasts from round to round. clock: s of the show.
export const remember=()=>({clock:0,lines:{},seats:{}})

// Two rows of about the same length, neither longer than ROW if there is a way. The end of a sentence is the better place to break.
export function rowsOf(say){
  const words=String(say).split(' ');let best=null
  for(let k=1;k<words.length;k++){
    const a=words.slice(0,k).join(' '),b=words.slice(k).join(' '),long=max(a.length,b.length),ends=/[.!?]$/.test(a),cost=long-(ends?4:0)+(long>ROW+(ends?2:0)?99:0)
    if(!best||cost<best.cost)best={cost,rows:[a,b]}
  }
  return Object.freeze(best?.rows??[String(say),''])
}

// What happened in this step. Only the newest OLD seconds are kept.
export function note(state,t,events,table){
  let {past,heard}=state
  if(heard.some(q=>t-q.t>OLD||q.t>t))heard=heard.filter(q=>t-q.t<=OLD&&q.t<=t)
  for(const e of Array.isArray(events)?events:[]){
    if(!e)continue
    for(const l of table){
      const a=l.on.after
      if(a&&a.events.includes(e.type)&&e[a.who]===l.seat&&e.by!==l.seat)past={...past,[l.id]:t}
      if(e.type!==l.on.event||e[l.on.who]!==l.seat)continue
      if(a&&!(past[l.id]<=t&&t-past[l.id]<=a.within))continue
      heard=[...heard,Object.freeze({id:l.id,t})]
    }
  }
  return past===state.past&&heard===state.heard?state:Object.freeze({...state,past,heard})
}

const longer=(a,b,seats)=>{ // is a before b?
  const x=seats[a.seat]??-Infinity,y=seats[b.seat]??-Infinity
  return x!==y?x<y:a.say.length<b.say.length
}
// The one line, or none. shut: nothing may stand now. hold: what stands may finish, nothing begins. can, seen: seat -> yes or no. gone: the one who
// speaks went out or was caught, so the line leaves early.
export function pick(state,{t,shut=false,hold=false,can,gone=()=>false,seen,memory},table){
  let card=state.card
  if(card&&(shut||t>=card.until||t<card.t))card=null
  if(card&&card.until-t>.2&&gone(card.by))card=Object.freeze({...card,until:t+.2})
  const same=()=>card===state.card?state:Object.freeze({...state,card})
  if(shut||hold||card||t<QUIET||!state.heard.length||t-state.last<SHOW+SILENCE&&t>=state.last)return same()
  let best=null
  for(const q of state.heard){
    const l=table.find(x=>x.id===q.id)
    if(!l||t<q.t+WAIT||t>q.t+OLD||(state.had[l.seat]??0)>=EACH||memory.clock-(memory.lines[l.id]??-Infinity)<HOUR)continue
    if(best&&!longer(l,best,memory.seats)||!can(l.seat,l)||!seen(l.seat))continue
    best=l
  }
  if(!best)return same()
  const [big,small]=rowsOf(best.say)
  card=Object.freeze({key:best.id+'@'+t,id:best.id,i:best.seat,by:best.seat,name:best.name,say:best.say,big,small,t,until:t+lasts(best.say)})
  return Object.freeze({...state,card,last:t,heard:Object.freeze([]),had:Object.freeze({...state.had,[best.seat]:(state.had[best.seat]??0)+1})})
}
export const fade=(c,t)=>max(0,min(1,(t-c.t)/.25,(c.until-t)/.5))

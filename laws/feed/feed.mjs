// Attention feeds a Chimera. What people give it decides what it becomes, never how strong it is.
// One person is one voice in each stretch of time, however much they type. No names are kept. Growth is never taken back.
// Telling an honest question from a cruel word is the caller's work: "I think this is wrong, why?" is curious, not harsh.
export const KINDS=Object.freeze(['warm','curious','teach','play','harsh','noise'])
const GROWS=['warm','curious','teach','play'],SLOW=90,CALM=60,SOME=8 // first guesses: seconds to grow, seconds to calm, voices for half the effect
const fine=v=>Math.round(v*1e9)/1e9
export const fresh=()=>({grown:Object.fromEntries(GROWS.map(k=>[k,0])),guard:0,strength:1})
/** One stretch of `seconds`, with bites [{who, kind}]. `who` is only used to count voices and is forgotten here. */
export function feed(state,bites,seconds){
  if(!(seconds>0)||!Number.isFinite(seconds))throw new RangeError('Say how many seconds went by.')
  const voices=new Map()
  for(const b of Array.isArray(bites)?bites:[]){if(b?.who===undefined)continue;const kind=KINDS.includes(b.kind)?b.kind:'noise';(voices.get(b.who)??voices.set(b.who,new Set()).get(b.who)).add(kind)}
  const share=Object.fromEntries(KINDS.map(k=>[k,0]))
  for(const said of voices.values())for(const k of said)share[k]+=1/said.size
  const pull=k=>share[k]/(share[k]+SOME),grown={}
  for(const k of GROWS)grown[k]=fine(1-(1-state.grown[k])*Math.exp(-pull(k)*seconds/SLOW))
  const hurt=pull('harsh')*(1-pull('warm')/2),rate=(1+2*pull('warm'))/CALM+hurt/20,rest=hurt/20/rate // drifts toward `rest`: hurt pushes up, time and warmth bring it down
  return {grown,guard:fine(rest+(state.guard-rest)*Math.exp(-rate*seconds)),strength:1}
}
/** What a viewer sees, in one line. */
export function face(s){
  const [k,v]=Object.entries(s.grown).sort((a,b)=>b[1]-a[1])[0]
  const look=v<.05?'still small':{warm:'glowing and open',curious:'bright eyed, reaching for things',teach:'steady, showing others how',play:'bouncing, full of tricks'}[k]
  return s.guard>.5?look+', but curled up behind its arms':s.guard>.2?look+', a little careful':look
}

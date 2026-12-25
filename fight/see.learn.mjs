// What the row at the bottom teaches, and when it stops. Pure: it is told how you stand and what you have done, and gives at most four moves.
//
// Rule: it goes by what you can do, not by the clock. Three good uses at the right moment and a move leaves the row (three is chosen).
// Rule: it comes back when its moment passes by often without it, when it keeps failing, or after a week away (all three numbers are chosen).
// Rule: only names of moves are written here. Which button that is, padmap.mjs knows.
export const MODES=Object.freeze(['learning','all','off'])
export const GOOD=3,LATE=8,FAILS=2,STALE=7*86400e3,MOST=4
const MOMENTS=Object.freeze({
  down:['out','guard'],held:['out','quick'],holding:['grab','quick','heavy','drop'],thing:['grab'],beams:['beam'],pouring:['beam'],
  coming:['guard'],headon:['guard','quick','heavy'],racing:['quick','heavy'],sent:['chase','boost'],threat:['guard','dodge'],dry:['charge','quick','dodge'],loose:['blade','grab'],close:['quick','heavy','grab','guard'],far:['beam','lock','charge','boost','jump','run']
})
const WORDS=Object.freeze({
  racing:{quick:'Hit on arrival',heavy:'Heavy hit on arrival'},headon:{quick:'Hit on arrival',heavy:'Heavy hit on arrival'},
  holding:{grab:'Throw them',quick:'Hit them',heavy:'Slam them',drop:'Take them down'},thing:{grab:'Throw it'},beams:{beam:'Push, let go to cool'},pouring:{beam:'Keep it pouring'},
  down:{guard:'Blast them away',out:'Break out'},held:{out:'Break free'},loose:{blade:'Call your blade',grab:'Hold: call it'}
})
// Somebody is on the way, or you are: a second and a half at the most. It is shown at once, whether you have learnt it or not.
export const URGENT=Object.freeze(['coming','headon','racing'])
export const wordFor=(at,id,name)=>WORDS[at]?.[id]??name
export function moment(q){
  if(!q||q.out)return 'none'
  if(q.coming&&!(q.down>0)&&!q.held)return q.racing&&!q.second?.length?'headon':'coming' // before everything you could do yourself, also with L2 held
  if(q.second?.length)return 'second'
  if(q.down>0)return 'down'
  if(q.held)return 'held'
  if(q.holding)return q.holding==='thing'?'thing':'holding'
  if(q.seam)return 'beams'
  if(q.drawing)return 'pouring'
  if(q.racing)return 'racing'
  if(q.sent)return 'sent'
  if(q.threat)return 'threat'
  if(q.charge<q.low)return 'dry'
  if(q.loose)return 'loose'
  return q.far<q.reach?'close':'far'
}
export const movesAt=q=>{const at=moment(q);return at==='second'?q.second:MOMENTS[at]??[]}
const learnt=(mem,id)=>(mem[id]?.n??0)>=GOOD
export function row(mem,mode,q,known=()=>true){
  if(mode==='off')return []
  const moves=movesAt(q).filter(known)
  return (mode==='all'||URGENT.includes(moment(q))?moves:moves.filter(id=>!learnt(mem,id))).slice(0,MOST)
}
const at=(mem,id)=>mem[id]??{n:0,away:0,bad:0,at:0},set=(mem,id,v)=>({...mem,[id]:v})
export const used=(mem,id,now)=>set(mem,id,{n:Math.min(GOOD,at(mem,id).n+1),away:0,bad:0,at:now})
export function failed(mem,id,now){
  const m=at(mem,id),bad=m.bad+1,back=bad>=FAILS&&m.n>=GOOD
  return set(mem,id,{...m,n:back?GOOD-1:m.n,bad:back?0:bad,at:m.at||now})
}
// A moment went by. Every move of it that you had learnt and did not use is that much farther away.
export function passed(mem,ids){
  let next=mem
  for(const id of ids){if(!learnt(next,id))continue;const m=next[id],away=m.away+1;next=set(next,id,away>=LATE?{...m,n:GOOD-1,away:0}:{...m,away})}
  return next
}
// What was kept on this computer, checked before it is believed.
export function fresh(kept,now){
  const out={},num=v=>Number.isFinite(v)&&v>=0?v:0
  for(const [id,m] of Object.entries(kept??{})){
    if(!/^[a-z]{2,8}$/.test(id)||!Number.isFinite(m?.n)||!Number.isFinite(m?.at))continue
    const n=Math.min(GOOD,num(m.n));out[id]={n:now-m.at>STALE?Math.min(n,GOOD-1):n,away:num(m.away),bad:num(m.bad),at:num(m.at)}
  }
  return out
}
// The open world: everybody starts small, and Super Atoms open the powers (climb.mjs says how many). Without `climb` everything is there.
const GIFTS=Object.freeze([['blade','the light blade'],['beam','the beam'],['hurl','throwing the city'],['wings','flying'],['step','the light step'],['well','the gravity well']])
const WINGED=['boost','rise','drop','chase']
const lacks=(climb,k)=>k==='wings'?!climb.wings:climb.atoms<(climb.needs[k]??0)
export function lockOf(climb,id){
  if(!climb)return null
  const k=WINGED.includes(id)?'wings':GIFTS.some(g=>g[0]===id)?id:null
  return k&&lacks(climb,k)?k:null
}
function toGo(climb,k){
  const n=(climb.needs[k]??0)-climb.atoms,name=GIFTS.find(g=>g[0]===k)[1]
  return n>0?`${name}: ${n} more Super Atom${n>1?'s':''}`:`${name}: yours now. Run, and hold jump`
}
const rest=climb=>climb.fighting?'':', or hold ↓ for everything'
export function nextLine(climb){
  if(!climb)return ''
  const g=GIFTS.find(([k])=>lacks(climb,k));return g?toGo(climb,g[0])+rest(climb):''
}
export function lockWords(climb,id){
  const k=lockOf(climb,id);if(!k)return ''
  const t=toGo(climb,k);return `Not yet. ${t[0].toUpperCase()}${t.slice(1)}${rest(climb)}`
}

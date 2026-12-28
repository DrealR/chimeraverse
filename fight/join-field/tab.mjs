// A numbered visitor may refresh while flying. Keep no key or ticket
// in the address, history or shared storage. Only the departing tab
// on pagehide can leave this short, single-use return for a reload.
// The keeper still decides whether a fighter is standing and reserved.
import {invitation} from './invite.mjs'

const shelf='chimera.field.return'
const who=word=>typeof word==='string'&&/^[a-f0-9]{20}$/.test(word)
function valid(page,q) {
  const here=page.location.href
  return q&&who(q.who)&&page.history.state?.fieldVisit===q.who&&
    typeof q.ticket==='string'&&/^[\w-]{22}$/.test(q.ticket)&&
    /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?\/fight\/\?open&field=30&watch$/.test(here)&&
    invitation(q.link)?.port&&q.link.split('#')[0]===here
}
export function putBack(page,q,t=Date.now()) {
  try{
    if(!valid(page,q))return false
    const {who,ticket,link}=q
    page.sessionStorage.setItem(shelf,JSON.stringify({t,who,ticket,link}))
    return true
  }catch{return false}
}
export function returning(page,t=Date.now()) {
  try{
    if(!who(page.history?.state?.fieldVisit))return null
    const raw=page.sessionStorage.getItem(shelf)
    if(!raw)return null
    page.sessionStorage.removeItem(shelf)
    if(raw.length>512||page.performance.getEntriesByType('navigation')[0]?.type!=='reload')return null
    const q=JSON.parse(raw)
    if(valid(page,q)&&Number.isSafeInteger(q.t)&&q.t<=t&&t-q.t<60000)return q
  }catch{} // A private browser may deny access even to this tab.
  return null
}

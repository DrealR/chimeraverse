// Stream Keeper · a plain, same-browser invite has no numbered server.
// Only a reload of a playing tab may try again. Open a new visitor, then
// ask the keeper for the old seat under exactly the ordinary joining rules.
// No network ticket, no controller, no identity and no old inputs cross over.
const key='chimera.field.window.1'
const stamp=w=>typeof w==='string'&&/^[a-f0-9]{20}$/.test(w)
const checked=(page,q)=>{
 if(!q||!stamp(q.mark)||page.history.state?.fieldWindow!==q.mark)return false
 const here=page.location.href
 return typeof here==='string'&&here.length<320&&
   /^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d{1,5})?\/(?:[\w.-]+\/)*fight\/\?open&field=30&watch$/.test(here)&&
   typeof q.link==='string'&&q.link.startsWith(here)&&/^#field=[A-Za-z0-9_-]{22}$/.test(q.link.slice(here.length))&&
   Number.isSafeInteger(q.seat)&&q.seat>=0&&q.seat<30&&Number.isSafeInteger(q.seed)&&Number.isSafeInteger(q.round)&&q.round>=0
}
export function putWindow(page,link,seat,round,seed,t=Date.now()){
 try{
   const q={mark:page.history.state?.fieldWindow,link,seat,round,seed,t}
   if(!checked(page,q))return false
   page.sessionStorage.setItem(key,JSON.stringify(q))
   return true
 }catch{return false}
}
export function fromWindow(page,t=Date.now()){
 try{
   if(!stamp(page.history?.state?.fieldWindow))return null
   const raw=page.sessionStorage.getItem(key)
   if(!raw)return null
   page.sessionStorage.removeItem(key)
   if(raw.length>560||page.performance.getEntriesByType('navigation')[0]?.type!=='reload')return null
   const q=JSON.parse(raw)
   if(!checked(page,q)||!Number.isSafeInteger(q.t)||q.t>t||t-q.t>=60000)return null
   return {link:q.link,windowSeat:{i:q.seat,seed:q.seed,round:q.round}}
 }catch{return null}
}
export function reclaim(previous,match,field){
 if(!previous||previous.seed!==match.seed||previous.round!==field.round||match.result||match.seat>=0)return -1
 const i=previous.i
 if(!match.s.f[i]||match.s.f[i].out)return -1
 for(const p of field.places.values())if(p.i===i)return -1
 return i
}

// The same keeper as the town. Each slot on its line has a pair of hands.
// The field decides which of the thirty, if any, that pair is playing.
import {makePeer,CATCH} from '../one-world/law.mjs'
import {PEOPLE, thin, heard, hands} from '../one-world/words.mjs'
import {counts} from '../one-world/whole.mjs'
import {arena} from '../arena.mjs'
import {games} from '../games/games.mjs'
import {mind} from '../games/mind.mjs'
import {bonds} from '../games/bond.mjs'
import {growth} from '../games/grow.mjs'
import {flight,roster} from '../games/ringside/pilots.mjs'
import {stay} from '../games/contact/stay.mjs'
import {assign,freeFrom,friendSeat} from './law.mjs'
import {borrow,remember,guided} from './hands.mjs'
import {readField as plans} from '../games/harbor/field.mjs'
import {readDraw} from '../games/harbor/read-draw.mjs'
import {wallTurns} from '../games/harbor/wall-turn.mjs'
import {footwork,riseTogether} from '../games/harbor/footwork.mjs'
import {drivers} from '../games/harbor/crew.mjs'
import {navigator as outlet} from '../games/harbor/outlet.mjs'
import {equip,familiar} from '../games/harbor/disciplines.mjs'
import {memory,edition} from './memory.mjs'
import {newField,readField} from './field.mjs'
import {bundle,unbundle} from './parcel.mjs'

let version
// Test the makers of the shared fight, independent of the keeper's
// current city, private person and seat. Do it once, only on sharing.
export const birth = () => version ??= 'field.1.'+edition([
  arena,games,mind,bonds,growth,flight,roster,stay,assign,freeFrom,friendSeat,borrow,
  remember,guided,plans,readDraw,wallTurns,footwork,riseTogether,drivers,outlet,equip,familiar,
  newField,readField,memory,bundle,unbundle,makePeer,heard,hands,openField
])+'~'+counts()
const asleep = 61000
const opening = 8000
const visitors=new Set(['hello','press','ask','gap','alive','bye'])
const keeper=new Set(['here','steps','copy','no','bye'])
const ready = peer => peer.state()==='keeper' || peer.state()==='in'

export function openField({id,owner=false,admitted=null,seed=1,round=1,field=null,way,now,
    say=()=>{}, before=()=>{},after=()=>{},change=()=>{},copies=null}) {
  let current = field ?? (owner ? newField({seed,round}) : null)
  const opened=now()
  let pending=null, closed=false, boss=null, lastCount=opened, retry=0, first=null, frameAt=null, reply=null
  // Sending a press is not yet a change of hands. Keep the local
  // choice until the keeper seals it, so Back can still undo a join.
  let choice=null,side=0
  let apart=null
  // The first drawing of a new district can be longer than a quiet
  // line. Count silence from the last fresh picture or fresh letter.
  // Redrawing an old step can never renew this, or the keeper's lease.
  let pictured=-1,shownAt=opened
  const quiet=t=>!owner&&t-Math.max(lastCount,shownAt)>=750
  // A copy can be outrun by hundreds of small step letters. Do not
  // offer a first hand against that past. Once in, keep the lens open
  // through the usual interruptions and keep Let go within reach.
  let landed=owner,watchers=false,reading=false
  const inReach=()=>!closed&&ready(peer)&&(landed||peer.behind()<=CATCH)
  const arrivals=new Map(),nextPicture=new Set()
  let lens=null,showing=false,rechecked=false,freshFor=80
  // One budget per new arrival. Keep accepting and queuing the
  // existing hands until the usual next seal can go out.
  const framing=()=>!!lens && lens.n===current.n && pending===null && now()<lens.until
  const world = {
    framing,
    // A release already at the keeper replaces this person's earlier
    // unsealed choices. It can never rewrite an agreed step.
    withdraw:(hands,mine)=>hands.some(([i,u])=>u?.seat===-1&&mine.includes(i)),
    copy(){
      if(now()<retry)return null
      try {
        const value=copies?.copy()??current.copy()
        if(retry){retry=0;say('in')}
        return value
      } catch(e) {
        retry=now()+200
        say('invalid',e.message)
        return null
      }
    },
    put(w,sum,n) {
      if(w?.n!==n) return false
      try {
        const got = readField(w,sum)
        if(current&&current.round!==got.round)pending=choice=null
        if(current&&pending===null&&choice!==null) {
          if(choice<0&&got.reserved(id)>=0)pending=-1
          else choice=null
        }
        current = got
        change(got)
        // A turn of the bell also changes the match. Only this path
        // has accepted a fresh copy with the keeper's full reading.
        if(apart!==null){
          const from=apart
          apart=null
          say('mended',{from,at:n})
        }
        return true
      } catch(e) { say('invalid',e.message); return false }
    },
    sum:kind=>kind==='whole' ? current.receipt() : current.mark(),
    nudge:()=>tick()
  }
  function send(m) {
    // The keeper still records every step. Until the first parcel
    // there is no other field to receive them.
    if(owner&&m.k==='steps'&&!watchers)return
    if(owner&&m.k==='copy')watchers=true
    if(owner&&m.k==='copy'&&!m.line.some(([id])=>id===m.to)){
      const t=now()
      for(const [who,v] of arrivals)if(t>=v.expires&&!m.line.some(([id])=>id===who))arrivals.delete(who)
      if(!arrivals.has(m.to)&&arrivals.size<PEOPLE){
        const v={n:m.n,w:m.w,until:t+1500,expires:t+opening}
        arrivals.set(m.to,v)
        if(m.line.length===1&&!current.places.size)first=v
      }
    }
    way.send(m)
  }
  const peer = makePeer({id, birth:birth(), bodies:PEOPLE, send, world,
    say(k,...v){
      if(k==='apart')apart=v[0]
      say(k,...v)
    },
    silent:Infinity, goneAfter:asleep, far:1050, live:true})
  const post=()=>peer.flush(now())
  const write=owner&&way.batch?()=>way.batch(post):post
  // The local door can tell us a visitor has arrived before their page
  // finishes loading. Send just the existing offer, never a seat or copy.
  function greet(to,fromDoor=false) {
    if(!owner||closed||typeof to!=='string'||!/^[a-z0-9]{6,24}$/.test(to))return
    const {w,r,base,line,n}=peer.view()
    // An authenticated tab can need a first drawing again on refresh.
    // An ordinary greeting on the wire never renews this allowance.
    if(fromDoor&&line.some(([who])=>who===to))arrivals.set(to,{w,n,expires:now()+opening})
    way.send({k:'here',id,w,r,n,b:base,line,birth:birth(),to})
  }
  const seat = ()=>current?.seat(id)??-1
  function close(why) {
    if (closed) return
    closed=true
    peer.leave(now())
    copies?.close()
    way.close()
    if (why) say(why)
  }

  function offerPicture(who,v,t,slow,allow=true){
    v.offered=current.n
    if(allow&&t<v.expires&&pending===null){
      if(!framing())lens={n:current.n,until:t+100,limit:t+200,waiting:new Set()}
      // Another visitor may have started this same picture a moment
      // ago. Nobody can move the original cap for the whole group.
      lens.until=slow?lens.limit:Math.max(lens.until,Math.min(lens.limit,t+100))
      lens.waiting.add(who)
      v.first=lens
    }
    // A late lens still gets a personal count, even without a hold.
    greet(who)
  }

  function hear(m) {
    if (closed || typeof m?.to==='string' && m.to!==id) return
    if (!(owner?visitors:keeper).has(m?.k))return
    if(!owner&&boss&&m.id!==boss.id)return
    // A visitor can ask again while the helper is still writing
    // that very visitor's letter. Leave fresh arrivals and sit alone.
    if(owner&&m.k==='ask'&&!m.sit&&m.w===peer.view().w&&m.birth===birth()&&copies?.writing?.(m.id))return
    const t=now()
    if (boss && m.w===boss.w && m.k==='bye' && heard(m,PEOPLE))return close('closed')
    const v=arrivals.get(m.id)
    if(v&&m.w===v.w&&(t<v.expires||m.k==='hello')){
      // A greeting from a lens ready to draw asks for this step.
      // Ordinary greetings, repairs and heartbeats cannot park it.
      if(m.k==='hello'&&m.frame===true&&!v.asked&&heard(m,PEOPLE)){
        v.asked=true
        // Do not offer a slow lens the last fraction of somebody
        // else's wait. Share the next actual step with it instead.
        if(m.slow===true&&t<v.expires&&framing()&&lens.limit-t<160)nextPicture.add(m.id)
        else offerPicture(m.id,v,t,m.slow===true)
        return
      }
      // The page can wake up after the first count has already passed.
      // Spend only the part it did not use. Never park a second hand,
      // revive a cancelled request, or renew an acknowledged drawing.
      if(m.k==='hello'&&m.frame===true&&v.offered!=null&&m.recheck===v.offered&&heard(m,PEOPLE)){
        const first=v.first
        v.offered=v.first=null
        if(t<v.expires&&first&&first===lens&&!v.drawing&&pending===null&&t<first.limit+400&&
           first.waiting.has(m.id)){
          const left=first.limit-first.until
          if(framing())first.until=first.limit
          else if(left>0)lens={n:current.n,until:t+left,limit:t+left,waiting:first.waiting}
        }
        greet(m.id)
        return
      }
      if(m.k==='alive' && m.n>=v.n && heard(m,PEOPLE)){
        v.awake=true
        if(m.drawing===true&&!v.drawing&&framing()&&m.n===lens.n&&lens.waiting.has(m.id)){
          v.drawing=true
          // If dressing the first pictures was expensive, budget the
          // rest of this same interval for the final drawing.
          lens.until=m.slow===true?lens.limit:Math.max(lens.until,Math.min(lens.limit,t+100))
        }
        if(m.seen===true&&lens&&m.n>=lens.n&&lens.waiting.delete(m.id)&&!lens.waiting.size)lens=null
      }
    }
    const at=peer.high(),seen=current
    peer.hear(m,t)
    if(frameAt!==null && m.k==='here' && m.to===id && m.w===boss?.w && m.id===boss.id && heard(m,PEOPLE))
      reply=m.n
    // Only a new step (or a checked copy) brings the picture back.
    // A repeated packet from before a gap is still the old fight.
    if(!owner&&(seen!==current||peer.high()>at))lastCount=seen===current?t:now()
    if (peer.state()==='look') {
      const offer = peer.offers().find(o=>o.same)
      if (offer) {boss=offer;peer.join(offer.w,t)}
      else if (peer.offers().length) close('other')
    }
  }
  function tick(input,away=false) {
    if (closed) return
    const t = now()
    // A greeting alone still expires in eight seconds. A complete
    // letter can already be in the reader's hands at that instant.
    // Let it finish, never indefinitely, and make the delay visible.
    if(!owner&&!current){
      const age=t-opened,arriving=peer.state()==='ask'&&way.receiving?.()
      if(age>opening&&(!arriving||age>opening+4000))return close('nobody')
      if(arriving){
        if(age>=5000&&!reading){reading=true;say('reading')}
        return
      }
    }
    if (!owner && t-lastCount>asleep)return close('lost')
    if (peer.state()==='look') {
      peer.look(t);return
    }
    const slot = peer.seats()[0], hands=[],choosing=owner&&pending!==null
    if(pending!==null&&pending>=0&&quiet(t))choice=pending=null
    if (!away && slot>=0 && (pending!==null||choice!==-1&&current?.reserved(id)>=0) && !quiet(t)) {
      const u = choice!==-1 && seat()>=0 && input ? {...input} : {}
      delete u.seat
      delete u.fieldRound
      delete u.fieldSide
      delete u.say
      delete u.stays
      delete u.own
      if (u.stroke) u.stroke=thin(u.stroke)
      if (pending!==null) {
        u.seat=pending
        if(pending>=0)u.fieldRound=current.round
        if(pending>=0&&side)u.fieldSide=side
        pending=null
      }
      hands[slot]=u
    }
    peer.tick(t,hands)
    for(let s; (s=peer.take());) {
      const old=current.match
      before(current)
      current.live(s,id)
      if(choice!==null){
        const b=s.line.find(p=>p[0]===id)?.[1]
        if(s.hands[b]?.seat===choice||old!==current.match)choice=pending=null
      }
      copies?.step(s)
      if (old!==current.match) change(current)
      peer.lived()
      after(current,s)
      if(nextPicture.size){
        const at=now()
        for(const who of nextPicture){
          const v=arrivals.get(who)
          if(v?.asked)offerPicture(who,v,at,true,!choosing)
        }
        nextPicture.clear()
      }
    }
    if(!landed&&peer.behind()===0&&peer.seats().length)landed=true
  }
  way.on(hear)
  if (owner) peer.share([0],opened,id,current.n)
  // Only a numbered door already checked both versions and identified
  // the keeper. The clock and roster still come from the checked copy.
  else if(typeof admitted==='string'&&admitted!==id&&/^[a-z0-9]{6,23}$/.test(admitted)) {
    boss={id:admitted,w:'w'+admitted}
    peer.join(boss.w,opened,admitted)
  }
  else peer.look(opened)
  return {
    id,peer,tick,greet,flush(){if(!closed){copies?.flush();write()}},
    get published(){return copies?.published??0},
    // Only a folded, empty watch may rest on the initial copy.
    get welcoming(){return !!first&&!first.awake&&current.n===first.n&&now()<first.until},
    get framing(){return framing()},
    frame(slow=false){
      if(!owner && !closed && boss && ready(peer)){
        frameAt=now()
        // Leave a fifth of the requested 100 or 200 ms for the
        // start of a drawing before asking for a newer count.
        freshFor=slow?160:80
        way.send({k:'hello',id,w:boss.w,frame:true,...(slow?{slow:true}:null)})
      }
    },
    get framed(){return frameAt!==null && (reply!==null ? current.n>=reply : now()-frameAt>=600)},
    currentFrame(){
      if(owner||closed||!boss||showing||rechecked||reply===null)return true
      if(current.n===reply&&now()-frameAt<freshFor)return true
      const recheck=reply
      rechecked=true;reply=null;frameAt=now()
      way.send({k:'hello',id,w:boss.w,frame:true,recheck})
      return false
    },
    showing(slow=false){
      if(!showing&&!owner&&!closed&&boss&&reply===current.n){
        showing=true
        way.send({k:'alive',id,w:boss.w,n:current.n,drawing:true,slow})
        return true
      }
      return false
    },
    seen(){if(!owner&&boss&&!closed&&ready(peer))way.send({k:'alive',id,w:boss.w,n:current.n,seen:true})},
    drew(){
      if(current.n>pictured&&peer.behind()===0){pictured=current.n;shownAt=now()}
    },
    get ready(){return inReach()},
    get quiet(){return quiet(now())},
    get field(){return current},
    get seat(){return seat()},
    get match(){return current?.match},
    get pending(){return pending},
    get choice(){return choice},
    take(i,withFriend=0) {
      if (!inReach() || apart!==null || quiet(now()) || current.match.result || choice!==null || current.reserved(id)>=0 ||
          !Number.isInteger(i) || !current.match.s.f[i]) return false
      if(!Number.isInteger(withFriend))return false
      if(withFriend&&friendSeat(withFriend,current.match.s.f,current.places,i)!==i)return false
      lens=null
      side=withFriend
      choice=pending=i
      return true
    },
    release() {
      if (closed || !ready(peer)) return false
      lens=null
      if(choice===-1)return true
      // A request that never left the page needs no matching letter.
      if(pending!==null&&pending>=0&&current.reserved(id)<0)choice=pending=null
      else choice=pending=-1
      return true
    },
    close:()=>close()
  }
}

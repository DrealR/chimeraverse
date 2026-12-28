// Emergent storylines for the Chimera Games: rivalries, grudges, comebacks, rescues,
// stolen knockouts, and being left alone — strictly from real blows and match events.
//
// Rule: pure law without drawing, network, or models. Same events and seed give the same story.
// Rule: a thread needs at least three real events before it is called anything.
// Rule: every line carries the exact ticks it stands on, and only live participants speak mid-match.
// Rule: feelings shift target pick up to 20% for a grudge and raise rescue odds for thanks. Never strength, never speed.
import {LINES,ARC_LINES,TONES,TEMPER_KEYS,MAX_WORDS,formatLine,pickEntry,pickLine,wordCount} from './lines.mjs'
export {LINES,ARC_LINES,TONES,TEMPER_KEYS,MAX_WORDS,formatLine,pickEntry,pickLine,wordCount}

const {min,max,exp,imul,hypot,floor}=Math

export const MIN_EVENTS=3       // real events required before a thread is named or speaks
export const STORY_GAP=8        // s between two story lines handed to the announcer
export const BLOW_CLEAR=.35     // s after a participant blow before that thread speaks (lets on-camera duels talk between strikes)
const GLOBAL_CLEAR=.75          // s after a global KO/fall/seam call before any story line speaks
export const HEAT_DECAY=.025    // per s exponential fade of thread heat and feelings
export const HEAT_MAX=5         // cap on thread heat
export const GRUDGE_CAP=.2      // max +20% target-pick bias from a grudge
export const GRUDGE_WINDOW=2    // s window per deterministic grudge roll so repeated choose() calls never compound or tunnel-vision
export const THANKS_CAP=1       // normalized ceiling on thanks strength
export const RESCUE_CAP=2.6     // max rescue priority bonus (stays below mind.mjs's +3 teammate grab bonus)
export const WORK_WINDOW=14     // s over which damage work counts for stolen-KO detection
export const SAVE_WINDOW=2.6    // s in which hitting an attacker counts as saving their target
export const COMEBACK_LOW=.5    // coat share below which hitting back against a real attacker counts as a comeback
export const COMEBACK_WINDOW=25 // s window for recent hit counts used in comeback checks
export const ABANDON_RANGE=110  // m within which an idle teammate could have stepped in
export const STOLEN_MIN_J=2e6   // minimum real work (J) required before claiming a stolen knockout
const BUSY_FOE_RANGE=55         // m within which a mate targeting another live foe is actively engaged
const GIVE_PINGPONG=12          // s during which returning light back does not manufacture a mutual Save
const DECAY_STEP=.5             // s batching interval for exponential heat decay
const THREAD_COOL=10            // s before the same thread speaks another mid-match line
const QUEUE_STALE=24            // s before an unspoken thread trigger expires
const EVENTS_KEEP=24            // max recent real events stored per thread
const QUEUE_MAX=8               // max queued thread triggers waiting for the announcer
const HOSTILE_WINDOW=10         // s during which recent hits mark two fighters as hostile for rescue checks
const SINGLE_TTL=30             // s before a cooled single-hit brush is pruned during a match
const BUILDUP_TTL=180           // s before a cooled 2-event buildup is pruned (preserves sprawling 30-fighter arcs)
const NAMED_TTL=90              // s before a cooled idle named thread is pruned during a match
const SINGLE_PRUNE_HEAT=.25     // heat floor below which an idle single-hit brush is pruned
const BUILDUP_PRUNE_HEAT=.15    // heat floor below which an idle 2-event buildup is pruned
const NAMED_PRUNE_HEAT=.35      // heat floor below which an idle named thread is pruned
const MAX_USED_TEMPLATES=24     // sliding window of recent templates for rotation
const MAX_USED_LINES=64         // sliding window of recent rendered lines
const PAIR_SHIFT=10             // fighter indices < 1024 pack into integer pair keys without string allocation
const PAIR_MASK=(1<<PAIR_SHIFT)-1
const ZERO_FEELING=Object.freeze({grudge:0,thanks:0})
const BLOW_TYPES=new Set(['hit','burn','dive','slam','bump','spring','fling','grab','clash','seam-open'])
const GLOBAL_CALLS=new Set(['out','win','knockout','floored','seam-open'])
const ANCHOR_BY_KIND=Object.freeze({steal:'stolen',comeback:'comeback',abandoned:'abandoned',rescue:'saved'})
const TAG_BY_KIND=Object.freeze({rivalry:'Rivalry',grudge:'Grudge',comeback:'Comeback',rescue:'Save',steal:'Stolen KO',abandoned:'Left alone'})

function keyOf(ids){
  const who=[]
  for(const raw of ids){
    if(Number.isInteger(raw)&&raw>=0&&!who.includes(raw))who.push(raw)
  }
  who.sort((a,b)=>a-b)
  if(who.length<2||who.length>3)return null
  return {key:who.join(':'),who}
}

const pairCode=(i,j)=>(i<<PAIR_SHIFT)|j
const canonCode=(a,b)=>a<b?((a<<PAIR_SHIFT)|b):((b<<PAIR_SHIFT)|a)
const ownerOfCode=code=>code>>>PAIR_SHIFT

function mix(...nums){
  let h=2166136261
  for(const n of nums){h=imul(h^(n|0),16777619);h^=h>>>13;h=imul(h,1540483477)}
  return (h^h>>>15)>>>0
}

function identityOf(p){
  if(!p||!p.name)return null
  if(p.own)return `own:${p.name}`
  if(p.pilot)return `pilot:${p.pilot}|${p.name}`
  return `${p.name}|${p.temper?.key??''}|${p.first??''}|${p.body??''}`
}

function distOf(a,b){
  if(!a?.x||!b?.x)return null
  return hypot(a.x[0]-b.x[0],a.x[1]-b.x[1],a.x[2]-b.x[2])
}

function blowEnergy(e){
  if(Number.isFinite(e.energy)&&e.energy>0)return e.energy
  if(e.type==='fling'||e.type==='dive'||e.type==='slam')return 5e5
  return 2e5
}

function recentHits(th,id,now){
  if(!th)return 0
  let n=0
  for(let k=th.events.length-1;k>=0;k--){
    const e=th.events[k]
    if(now-e.time>COMEBACK_WINDOW)break
    if(e.kind==='blow'||e.kind==='comeback'||e.kind==='ended'){
      if(e.by===id||((e.way==='clash'||e.way==='seam-open')&&e.to===id))n++
    }
  }
  return n
}

function classify(th){
  if(th.total<MIN_EVENTS||th.events.length<MIN_EVENTS)return null
  const recent=th.events.slice(-8)
  const tail6=th.events.slice(-6)
  let rStolen=0,rComeback=0,rAbandoned=0,rSaved=0,rEnded=0
  for(const e of recent){
    if(e.kind==='stolen')rStolen++
    else if(e.kind==='comeback')rComeback++
    else if(e.kind==='abandoned')rAbandoned++
    else if(e.kind==='saved')rSaved++
    else if(e.kind==='ended')rEnded++
  }
  const hasTail=k=>tail6.some(e=>e.kind===k)
  if(rStolen>=1&&hasTail('stolen'))return 'steal'
  if(rAbandoned>=1&&hasTail('abandoned'))return 'abandoned'
  if(rSaved>=1&&rSaved>=rEnded+rComeback){
    const sb=th.savedBy
    const betrayed=sb&&recent.some(e=>e.tick>sb.tick&&(e.kind==='blow'||e.kind==='comeback'||e.kind==='ended')&&((e.by===sb.by&&e.to===sb.to)||(e.by===sb.to&&e.to===sb.by)))
    if(!betrayed)return 'rescue'
  }
  if((rComeback>=1&&hasTail('comeback'))||(th.comebackBy&&tail6.some(e=>e.tick===th.comebackBy.tick&&e.kind==='ended')))return 'comeback'
  if(th.who.length===2){
    const a=th.byWho.get(th.who[0])??0,b=th.byWho.get(th.who[1])??0
    if(a>=1&&b>=1)return 'rivalry'
    return 'grudge'
  }
  if(rStolen>=1)return 'steal'
  if(rAbandoned>=1)return 'abandoned'
  if(rSaved>=1&&rSaved>=rEnded)return 'rescue'
  return rEnded>=1||th.counts.ended>=1?'grudge':'rivalry'
}

export function anchorTicks(th){
  if(!th)return []
  const needAnchor=ANCHOR_BY_KIND[th.kind]
  const keep=[]
  const primary=needAnchor?th.anchors?.get?.(needAnchor):null
  if(primary)keep.push(primary)
  const ended=th.endedBy?th.anchors?.get?.('ended'):null
  if(ended&&!keep.some(a=>a.tick===ended.tick&&a.kind===ended.kind&&a.by===ended.by&&a.to===ended.to))keep.push(ended)
  if(th.anchors)for(const a of th.anchors.values()){
    if(!keep.some(x=>x.tick===a.tick&&x.kind===a.kind&&x.by===a.by&&x.to===a.to))keep.push(a)
  }
  keep.sort((a,b)=>a.tick-b.tick)
  const ticks=keep.map(a=>a.tick)
  const tail=th.events??[]
  for(let k=Math.max(0,tail.length-MIN_EVENTS);k<tail.length&&ticks.length<MIN_EVENTS;k++){
    if(!ticks.includes(tail[k].tick))ticks.push(tail[k].tick)
  }
  ticks.sort((a,b)=>a-b)
  return ticks
}

export function stories({s=null,people=[],seed=1,left=null,prior=null}={}){
  const threads=new Map()
  const threadsByPair=new Map()     // canonCode(a,b) -> 2-fighter Thread (zero-allocation hot lookup)
  const namedByPair=new Map()       // canonCode(a,b) -> Set<Thread> for O(1) feeling lookup
  const grudgeRaw=new Map()         // pairCode(i,j) -> 0..1.5
  const thanksRaw=new Map()         // pairCode(i,j) -> 0..1.5
  const activeGrudge=new Set()      // pairCode(i,j) currently active (grudgeOf(i,j) > 0)
  const activeThanks=new Set()      // pairCode(i,j) currently active (thanksOf(i,j) > 0)
  const grudgeOwners=new Map()      // fighter i -> count of activeGrudge entries (exact O(1))
  const thanksOwners=new Map()      // fighter i -> count of activeThanks entries (exact O(1))
  const lastBlowOf=new Map()        // i -> time of last real blow involving i
  const lastHitPair=new Map()       // pairCode(i,j) -> time i last struck j
  const lastGivePair=new Map()      // pairCode(by,to) -> time of last recorded light give (blocks mutual ping-pong)
  const work=new Map()              // victim -> [{by,tick,time,J}]
  const trouble=new Map()           // victim -> {by,tick,time,kind,held,J}
  const troubleByAttacker=new Map() // attacker -> Map<victim, entry> for O(k) rescue()
  const prevSide=new Map()          // fighter i -> side snapshot before current step's leader-fall reassignment
  const fellRecorded=new Set()
  const fallingThisTick=new Set()   // reused across hear() calls
  const touched=new Set()           // reused across hear() calls (zero per-tick Set allocation)
  const partedThisTick=new Set()    // reused across hear() calls
  const savedSet=new Set()          // reused across hear() calls
  const endedThisRound=[]           // [{by,to,byId,toId,byName,toName,byOwn,toOwn,tick}]
  const pending=[]                  // [{thread,queuedAt,queuedTick,heat}] — built fresh at take() time
  const announced=[]
  const usedLines=new Set()
  const usedTemplates=new Set()
  let lastTime=null,lastDecay=null,lastTick=-1,lastGlobalCall=-999,lastAnnounced=-999,lineSeq=0,cachedBetween=null,curF=s?.f??null

  const syncSides=fList=>{
    if(!fList)return
    for(const f of fList){
      if(f&&Number.isInteger(f.i)&&Number.isInteger(f.side))prevSide.set(f.i,f.side)
    }
  }
  syncSides(s?.f)

  const nameOf=i=>people[i]?.name??curF?.[i]?.name??s?.f?.[i]?.name??`Fighter ${i+1}`
  const temperOf=i=>{
    const p=people[i]
    const k=p?.voice??p?.meta?.voice??p?.temper?.key
    return Object.hasOwn(LINES,k)?k:'open'
  }
  const isOut=i=>!!(curF?.[i]?.out??s?.f?.[i]?.out)
  const coatOf=i=>{
    if(!left)return 1
    const f=curF?.[i]??s?.f?.[i]
    if(f){const v=left(f);if(Number.isFinite(v))return v}
    const v=left(i)
    return Number.isFinite(v)?v:1
  }
  const incOwner=(owners,i)=>owners.set(i,(owners.get(i)??0)+1)
  const decOwner=(owners,i)=>{
    const n=(owners.get(i)??0)-1
    if(n<=0)owners.delete(i)
    else owners.set(i,n)
  }
  const setActive=(set,owners,code,on)=>{
    if(on){if(!set.has(code)){set.add(code);incOwner(owners,ownerOfCode(code))}}
    else{if(set.delete(code))decOwner(owners,ownerOfCode(code))}
  }
  const syncFeelingDir=(i,j)=>{
    const k=pairCode(i,j)
    const scale=heatScale(i,j)
    const gOn=(grudgeRaw.get(k)??0)>0&&(scale>0||priorEnded.has(pairCode(j,i)))
    const tOn=(thanksRaw.get(k)??0)>0&&scale>0
    setActive(activeGrudge,grudgeOwners,k,gOn)
    setActive(activeThanks,thanksOwners,k,tOn)
  }
  const syncPair=(a,b)=>{syncFeelingDir(a,b);syncFeelingDir(b,a)}
  const addGrudge=(i,j,amt)=>{
    if(i===j||i<0||j<0)return
    const k=pairCode(i,j)
    grudgeRaw.set(k,min(1.5,(grudgeRaw.get(k)??0)+amt))
    syncFeelingDir(i,j)
  }
  const addThanks=(i,j,amt)=>{
    if(i===j||i<0||j<0)return
    const k=pairCode(i,j)
    thanksRaw.set(k,min(1.5,(thanksRaw.get(k)??0)+amt))
    syncFeelingDir(i,j)
  }
  const clearThanks=(i,j)=>{
    const k=pairCode(i,j)
    if(thanksRaw.delete(k))setActive(activeThanks,thanksOwners,k,false)
  }
  const setTrouble=(victim,entry)=>{
    const prev=trouble.get(victim)
    if(prev&&prev.by!==entry.by){
      const m=troubleByAttacker.get(prev.by)
      if(m){m.delete(victim);if(!m.size)troubleByAttacker.delete(prev.by)}
    }
    trouble.set(victim,entry)
    let m=troubleByAttacker.get(entry.by)
    if(!m){m=new Map();troubleByAttacker.set(entry.by,m)}
    m.set(victim,entry)
  }
  const clearTrouble=victim=>{
    const prev=trouble.get(victim)
    if(!prev)return
    trouble.delete(victim)
    const m=troubleByAttacker.get(prev.by)
    if(m){m.delete(victim);if(!m.size)troubleByAttacker.delete(prev.by)}
  }

  // Carry over who ended whom from previous round(s), matched strictly by identity (or non-player bot name when !prior.strict).
  // `used` marks the one-shot comeback payback consumed while keeping the initial grudge active until a named thread takes over or payback KO lands.
  const priorEnded=new Map() // pairCode(killer, victim) -> {round, tick, byName, toName, used}
  const priorRound=Number.isInteger(prior?.round)?prior.round:1
  if(prior?.ended?.length){
    const strictCarry=!!prior.strict
    const byId=new Map()
    const byBotName=new Map()
    for(let i=0;i<people.length;i++){
      const p=people[i]
      const id=identityOf(p)
      if(id)byId.set(id,i)
      if(!strictCarry&&p?.name&&!p.own)byBotName.set(p.name,i)
    }
    for(const e of prior.ended){
      let bi=-1,ti=-1
      if(e.byId&&e.toId&&byId.has(e.byId)&&byId.has(e.toId)){
        bi=byId.get(e.byId);ti=byId.get(e.toId)
      }else if(!strictCarry&&!e.byOwn&&!e.toOwn&&e.byName&&e.toName&&byBotName.has(e.byName)&&byBotName.has(e.toName)){
        bi=byBotName.get(e.byName);ti=byBotName.get(e.toName)
      }
      if(Number.isInteger(bi)&&Number.isInteger(ti)&&bi>=0&&ti>=0&&bi!==ti){
        const pk=pairCode(bi,ti)
        priorEnded.set(pk,{round:priorRound,tick:Number.isInteger(e.tick)?e.tick:-1,byName:e.byName??nameOf(bi),toName:e.toName??nameOf(ti),used:false})
        addGrudge(ti,bi,.5)
      }
    }
  }

  function indexNamed(th){
    if(th.indexed||!th.kind)return
    th.indexed=true
    const w=th.who
    for(let a=0;a<w.length;a++){
      for(let b=a+1;b<w.length;b++){
        const pk=canonCode(w[a],w[b])
        let set=namedByPair.get(pk)
        if(!set){set=new Set();namedByPair.set(pk,set)}
        set.add(th)
        syncPair(w[a],w[b])
      }
    }
  }

  function unindexNamed(th){
    if(!th.indexed)return
    th.indexed=false
    const w=th.who
    for(let a=0;a<w.length;a++){
      for(let b=a+1;b<w.length;b++){
        const pk=canonCode(w[a],w[b])
        const set=namedByPair.get(pk)
        if(set){set.delete(th);if(!set.size)namedByPair.delete(pk)}
      }
    }
  }

  function makeThread(key,who){
    const th={
      key,who:Object.freeze(who),heat:0,total:0,events:[],
      anchors:new Map(),
      counts:{blow:0,ended:0,comeback:0,saved:0,stolen:0,abandoned:0},
      byWho:new Map(),endedBy:null,savedBy:null,stolenBy:null,abandonedBy:null,comebackBy:null,
      lastTick:-1,lastTime:-999,lastSpoke:-999,spokenCount:0,kind:null,indexed:false
    }
    threads.set(key,th)
    if(who.length===2)threadsByPair.set(canonCode(who[0],who[1]),th)
    return th
  }

  function deleteThread(k,th){
    unindexNamed(th)
    threads.delete(k)
    if(th.who.length===2)threadsByPair.delete(canonCode(th.who[0],th.who[1]))
    const w=th.who
    for(let a=0;a<w.length;a++){
      for(let b=a+1;b<w.length;b++){
        const u=w[a],v=w[b],pc=canonCode(u,v)
        if(!namedByPair.has(pc)){
          if(!priorEnded.has(pairCode(v,u)))grudgeRaw.delete(pairCode(u,v))
          if(!priorEnded.has(pairCode(u,v)))grudgeRaw.delete(pairCode(v,u))
          thanksRaw.delete(pairCode(u,v))
          thanksRaw.delete(pairCode(v,u))
        }
        syncPair(u,v)
      }
    }
  }

  function getPairThread(a,b){
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<0||b<0||a===b)return null
    const pc=canonCode(a,b)
    let th=threadsByPair.get(pc)
    if(th)return th
    const lo=a<b?a:b,hi=a<b?b:a
    return makeThread(`${lo}:${hi}`,[lo,hi])
  }

  function getThread(ids){
    if(ids.length===2)return getPairThread(ids[0],ids[1])
    const k=keyOf(ids)
    if(!k)return null
    if(k.who.length===2)return getPairThread(k.who[0],k.who[1])
    let th=threads.get(k.key)
    if(!th)th=makeThread(k.key,k.who)
    return th
  }

  function decay(dt,now){
    if(!(dt>0))return
    const factor=exp(-HEAT_DECAY*dt)
    if(threads.size){
      for(const [k,th] of threads){
        th.heat*=factor
        if(th.heat<1e-6)th.heat=0
        const idle=now-th.lastTime
        if(!th.kind){
          if(th.total<2&&th.heat<SINGLE_PRUNE_HEAT&&idle>SINGLE_TTL)deleteThread(k,th)
          else if(th.total>=2&&th.heat<BUILDUP_PRUNE_HEAT&&idle>BUILDUP_TTL)deleteThread(k,th)
        }else if(th.heat<NAMED_PRUNE_HEAT&&idle>NAMED_TTL){
          deleteThread(k,th)
        }
      }
    }
    if(grudgeRaw.size){
      for(const [k,v] of grudgeRaw){
        const nv=v*factor
        if(nv<1e-5){grudgeRaw.delete(k);setActive(activeGrudge,grudgeOwners,k,false)}
        else grudgeRaw.set(k,nv)
      }
    }
    if(thanksRaw.size){
      for(const [k,v] of thanksRaw){
        const nv=v*factor
        if(nv<1e-5){thanksRaw.delete(k);setActive(activeThanks,thanksOwners,k,false)}
        else thanksRaw.set(k,nv)
      }
    }
    if(activeGrudge.size){
      for(const code of activeGrudge){
        if(!(grudgeOf(code>>>PAIR_SHIFT,code&PAIR_MASK)>0))setActive(activeGrudge,grudgeOwners,code,false)
      }
    }
    if(activeThanks.size){
      for(const code of activeThanks){
        if(!(thanksOf(code>>>PAIR_SHIFT,code&PAIR_MASK)>0))setActive(activeThanks,thanksOwners,code,false)
      }
    }
    if(trouble.size){
      for(const [victim,tr] of trouble){
        if(now-tr.time>SAVE_WINDOW)clearTrouble(victim)
      }
    }
    if(work.size){
      for(const [victim,list] of work){
        let drop=0
        while(drop<list.length&&now-list[drop].time>WORK_WINDOW)drop++
        if(drop===list.length)work.delete(victim)
        else if(drop>0)list.splice(0,drop)
      }
    }
    if(lastHitPair.size){
      for(const [k,t] of lastHitPair){
        if(now-t>HOSTILE_WINDOW)lastHitPair.delete(k)
      }
    }
    if(lastGivePair.size){
      for(const [k,t] of lastGivePair){
        if(now-t>GIVE_PINGPONG)lastGivePair.delete(k)
      }
    }
  }

  function activePairOf(th){
    const who=th.who
    if(who.length===2)return [who[0],who[1]]
    // For 3-fighter threads, pick the pair from the latest real event involving two members so who[2] is never ignored.
    for(let k=th.events.length-1;k>=0;k--){
      const e=th.events[k]
      if(who.includes(e.by)&&who.includes(e.to)&&e.by!==e.to)return [e.by,e.to]
      if(e.by2>=0&&who.includes(e.by2)&&who.includes(e.to)&&e.by2!==e.to)return [e.by2,e.to]
      if(e.other>=0&&who.includes(e.by)&&who.includes(e.other)&&e.by!==e.other)return [e.by,e.other]
    }
    const sorted=[...who].sort((x,y)=>(isOut(x)?1:0)-(isOut(y)?1:0)||(th.byWho.get(y)??0)-(th.byWho.get(x)??0)||x-y)
    return [sorted[0],sorted[1]]
  }

  function pickSpeakerAndTone(th,{between=false,replyTo=null,seen=null,speakerSeen=null}={}){
    const who=th.who
    const canSpeak=id=>id>=0&&who.includes(id)&&(between||!isOut(id))
    const valid=c=>c&&canSpeak(c.by)&&who.includes(c.to)&&c.by!==c.to&&(!seen||(seen(c.by)&&seen(c.to)))&&(!speakerSeen||speakerSeen(c.by))
    const pickPair=(...list)=>{for(const c of list)if(valid(c))return c;return null}

    if(replyTo){
      const by=replyTo.to,to=replyTo.by
      if(!canSpeak(by)||!who.includes(to)||by===to||(seen&&(!seen(by)||!seen(to)))||(speakerSeen&&!speakerSeen(by)))return null
      const tk=temperOf(by)
      const outBy=isOut(by),behind=outBy||coatOf(by)<.45
      // Keep between-round replies on the same honest arc role so steals/abandonments/rescues never invent a duel.
      if(th.kind==='steal'&&th.stolenBy){
        const isFinisher=by===th.stolenBy.finisher
        const tone=isFinisher?(behind?'respect':(tk==='careful'?'tease':'gloat')):'grudge'
        const role=isFinisher?(behind?'finisherLow':'finisher'):'worker'
        return {by,to,tone,arc:'steal',role}
      }
      if(th.kind==='abandoned'&&th.abandonedBy){
        const isLeft=by===th.abandonedBy.left||by===th.abandonedBy.left2
        const role=isLeft?'left':(th.abandonedBy.voluntary?'walked':'leaver')
        return {by,to,tone:isLeft?'grudge':'respect',arc:'abandoned',role}
      }
      if(th.kind==='comeback'&&th.comebackBy){
        const isRiser=by===th.comebackBy.by
        const isPayback=th.comebackBy.priorRound>=0&&coatOf(by)>COMEBACK_LOW
        const tone=isRiser?(outBy?'grudge':(th.endedBy?.by===by?'gloat':'grudge')):(behind?'losing':'respect')
        const role=isRiser?(outBy?'riserOut':(isPayback?'payback':'riser')):'foe'
        return {by,to,tone,arc:'comeback',role}
      }
      if(th.kind==='rescue'&&th.savedBy){
        const isSaved=by===th.savedBy.to
        return {by,to,tone:isSaved?'thanks':'respect',arc:'rescue',role:isSaved?'saved':'savior'}
      }
      if(th.endedBy&&((by===th.endedBy.by&&to===th.endedBy.to)||(by===th.endedBy.to&&to===th.endedBy.by))){
        const isWinner=by===th.endedBy.by
        const tone=isWinner?(behind||tk==='kind'||tk==='careful'?'respect':'gloat'):(tk==='proud'||tk==='alone'?'grudge':'losing')
        const role=isWinner?(behind?'winnerLow':'winner'):'fallen'
        return {by,to,tone,arc:'ended',role}
      }
      let tone='respect'
      if(replyTo.tone==='gloat')tone=behind&&(tk==='kind'||tk==='careful')?'losing':'grudge'
      else if(replyTo.tone==='tease')tone=tk==='kind'||tk==='careful'?'respect':'grudge'
      else if(replyTo.tone==='grudge')tone=outBy?'respect':(behind?(tk==='proud'||tk==='wild'||tk==='alone'?'grudge':'respect'):(tk==='proud'||tk==='wild'||tk==='alone'?'gloat':'tease'))
      else if(replyTo.tone==='thanks')tone='respect'
      else if(replyTo.tone==='losing')tone=behind?'respect':(tk==='proud'||tk==='wild'?'gloat':'respect')
      else tone=behind?'respect':(tk==='wild'||tk==='proud'?'tease':'respect')
      const rArc=tone==='grudge'?'grudge':'rivalry'
      const rRole=tone==='grudge'?'hunting':tone==='losing'?'trail':tone==='respect'?'even':(behind?'even':'lead')
      return {by,to,tone,arc:rArc,role:rRole}
    }

    const flip=mix(seed,th.lastTick,th.total,th.spokenCount,between?19:3)&1
    if(th.kind==='steal'&&th.stolenBy){
      const {worker,worker2,finisher}=th.stolenBy
      const workers=worker2>=0?[worker,worker2]:[worker]
      const finBehind=isOut(finisher)||coatOf(finisher)<.45
      const pairs=[]
      for(const w of workers){
        const c0={by:w,to:finisher,tone:'grudge',arc:'steal',role:'worker'}
        const c1={by:finisher,to:w,tone:finBehind?'respect':(temperOf(finisher)==='careful'?'tease':'gloat'),arc:'steal',role:finBehind?'finisherLow':'finisher'}
        if(flip===0)pairs.push(c0,c1)
        else pairs.push(c1,c0)
      }
      return pickPair(...pairs)
    }
    if(th.kind==='comeback'&&th.comebackBy){
      const {by,to,priorRound:pr}=th.comebackBy
      const outBy=isOut(by)
      const isPayback=pr>=0&&coatOf(by)>COMEBACK_LOW
      const rRole=outBy?'riserOut':(isPayback?'payback':'riser')
      const c0={by,to,tone:outBy?'grudge':(th.endedBy?.by===by?'gloat':(temperOf(by)==='wild'&&!isPayback?'tease':'grudge')),arc:'comeback',role:rRole}
      const c1={by:to,to:by,tone:isOut(to)||coatOf(to)<.45?'losing':'respect',arc:'comeback',role:'foe'}
      return flip===0?pickPair(c0,c1):pickPair(c1,c0)
    }
    if(th.kind==='abandoned'&&th.abandonedBy){
      const {leaver,leaver2,left:left1,left2,voluntary}=th.abandonedBy
      const leavers=leaver2>=0?[leaver,leaver2]:[leaver]
      const lefts=left2>=0?[left1,left2]:[left1]
      const pairs=[]
      for(const ab of lefts){
        for(const lv of leavers){
          const c0={by:ab,to:lv,tone:'grudge',arc:'abandoned',role:'left'}
          const c1={by:lv,to:ab,tone:'respect',arc:'abandoned',role:voluntary?'walked':'leaver'}
          if(flip===0)pairs.push(c0,c1)
          else pairs.push(c1,c0)
        }
      }
      return pickPair(...pairs)
    }
    if(th.kind==='rescue'&&th.savedBy){
      const {by:savior,to:saved}=th.savedBy
      const c0={by:saved,to:savior,tone:'thanks',arc:'rescue',role:'saved'}
      const c1={by:savior,to:saved,tone:'respect',arc:'rescue',role:'savior'}
      return flip===0?pickPair(c0,c1):pickPair(c1,c0)
    }
    if(th.endedBy&&who.includes(th.endedBy.by)&&who.includes(th.endedBy.to)){
      const {by,to}=th.endedBy
      const tk=temperOf(by)
      const winBehind=isOut(by)||coatOf(by)<.45
      const c0={by,to,tone:winBehind||tk==='kind'||tk==='careful'?'respect':'gloat',arc:'ended',role:winBehind?'winnerLow':'winner'}
      const c1={by:to,to:by,tone:temperOf(to)==='proud'||temperOf(to)==='alone'?'grudge':'losing',arc:'ended',role:'fallen'}
      const p=flip===0?pickPair(c0,c1):pickPair(c1,c0)
      if(p)return p
    }
    const [a,b]=activePairOf(th)
    const ha=th.byWho.get(a)??0,hb=th.byWho.get(b)??0
    const ca=coatOf(a),cb=coatOf(b)
    const outA=isOut(a),outB=isOut(b)
    const lead=outA!==outB?(outA?b:a):(ha!==hb?(ha>hb?a:b):(ca>=cb?a:b))
    const trail=lead===a?b:a
    const leadBehind=isOut(lead)||coatOf(lead)<.45
    const trailBehind=isOut(trail)||coatOf(trail)<.45
    const leadTone=leadBehind?'respect':(th.kind==='grudge'?(temperOf(lead)==='proud'||temperOf(lead)==='wild'?'gloat':'tease'):(temperOf(lead)==='careful'||temperOf(lead)==='kind'?'respect':'tease'))
    const trailTone=trailBehind?'losing':(th.kind==='grudge'?'grudge':'respect')
    if(th.kind==='grudge'){
      const c0={by:trail,to:lead,tone:trailTone,arc:trailBehind?'rivalry':'grudge',role:trailBehind?'trail':'hunting'}
      const c1={by:lead,to:trail,tone:leadTone,arc:'rivalry',role:leadBehind?'even':'lead'}
      return flip===0?pickPair(c0,c1):pickPair(c1,c0)
    }
    if(!isOut(trail)&&coatOf(trail)<.48&&flip===1)return pickPair({by:trail,to:lead,tone:'losing',arc:'rivalry',role:'trail'},{by:lead,to:trail,tone:leadTone,arc:'rivalry',role:leadBehind?'even':'lead'})
    if(Math.abs(ha-hb)<=1&&Math.abs(ca-cb)<.2&&!outA&&!outB){
      const c0={by:flip?b:a,to:flip?a:b,tone:'respect',arc:'rivalry',role:'even'}
      const c1={by:flip?a:b,to:flip?b:a,tone:'respect',arc:'rivalry',role:'even'}
      return pickPair(c0,c1)
    }
    return pickPair({by:lead,to:trail,tone:leadTone,arc:'rivalry',role:leadBehind?'even':'lead'},{by:trail,to:lead,tone:trailTone,arc:'rivalry',role:trailBehind?'trail':'even'})
  }

  function tagOf(th){
    if(th.kind==='comeback'&&th.comebackBy?.priorRound>=0)return 'Payback'
    if(th.kind==='abandoned'&&th.abandonedBy?.voluntary)return 'Split'
    return TAG_BY_KIND[th.kind]??'Rivalry'
  }

  function buildLine(th,{time,tick,between=false,replyTo=null,seen=null,speakerSeen=null}={}){
    if(!th||!th.kind||th.events.length<MIN_EVENTS)return null
    const pick=pickSpeakerAndTone(th,{between,replyTo,seen,speakerSeen})
    if(!pick||!th.who.includes(pick.by)||!th.who.includes(pick.to)||pick.by===pick.to)return null
    if(!between&&isOut(pick.by))return null
    const tk=temperOf(pick.by)
    const targetName=nameOf(pick.to)
    const entry=pickEntry({temper:tk,tone:pick.tone,arc:pick.arc,role:pick.role,targetName,seed,count:++lineSeq,used:usedLines,usedTemplates})
    const needAnchor=ANCHOR_BY_KIND[th.kind]
    const keepAnchors=[]
    const primaryAnchor=needAnchor?th.anchors.get(needAnchor):null
    if(primaryAnchor)keepAnchors.push(primaryAnchor)
    const endedAnchor=th.endedBy?th.anchors.get('ended'):null
    if(endedAnchor&&!keepAnchors.some(a=>a.tick===endedAnchor.tick&&a.kind===endedAnchor.kind&&a.by===endedAnchor.by&&a.to===endedAnchor.to)){
      keepAnchors.push(endedAnchor)
    }
    keepAnchors.sort((a,b)=>a.tick-b.tick)
    let list=th.events.slice(-8)
    const missing=keepAnchors.filter(a=>!list.some(e=>e.tick===a.tick&&e.kind===a.kind&&e.by===a.by&&e.to===a.to))
    if(missing.length){
      list=[...missing,...th.events.slice(-(8-missing.length))]
    }
    const ticks=Object.freeze(list.map(e=>e.tick))
    const proof=Object.freeze(list.map(e=>Object.freeze({
      tick:e.tick,kind:e.kind,by:e.by,to:e.to,
      ...(e.by2>=0?{by2:e.by2}:null),
      ...(e.other>=0?{other:e.other}:null),
      ...(e.priorRound>=0?{priorRound:e.priorRound,priorTick:e.priorTick}:null)
    })))
    return {
      raw:entry.raw,
      line:Object.freeze({
        id:`story-${th.key}-${lineSeq}`,
        thread:th.key,
        kind:th.kind,
        tag:tagOf(th),
        who:th.who,
        by:pick.by,
        to:pick.to,
        speaker:nameOf(pick.by),
        target:targetName,
        temper:tk,
        tone:pick.tone,
        say:entry.line,
        ticks,
        proof,
        heat:+th.heat.toFixed(3),
        tick:Number.isInteger(tick)?tick:th.lastTick,
        time:Number.isFinite(time)?time:th.lastTime,
        between
      })
    }
  }

  function hear(events=[],told=[],ctx=null){
    curF=ctx?.f??s?.f??null
    const tick=Number.isInteger(ctx?.tick)?ctx.tick:(Number.isInteger(s?.tick)?s.tick:lastTick+1)
    const time=Number.isFinite(ctx?.time)?ctx.time:(Number.isFinite(s?.time)?s.time:(lastTime??0))
    if(lastDecay===null)lastDecay=time
    else if(time-lastDecay>=DECAY_STEP){decay(time-lastDecay,time);lastDecay=time}
    lastTime=time
    lastTick=tick
    if((events?.length||0)+(told?.length||0)===0)return
    cachedBetween=null

    touched.clear()
    partedThisTick.clear()
    fallingThisTick.clear()
    for(const raw of events??[]){
      if(raw&&(raw.type==='out'||raw.type==='win')){const v=raw.to??raw.i;if(v>=0)fallingThisTick.add(v)}
    }
    for(const e of told??[]){
      if(e&&e.type==='fall'&&e.to>=0)fallingThisTick.add(e.to)
    }
    const isAlreadyOut=id=>fellRecorded.has(id)||(!!curF?.[id]?.out&&!fallingThisTick.has(id))
    const fighterCount=Math.max(people.length,curF?.length??0)

    // Use pre-step side snapshot when available so leader-fall reassignment in games.mjs never hides teammates.
    const sideBefore=i=>prevSide.has(i)?prevSide.get(i):(curF?.[i]?.side??-1)
    const sameSideNow=(a,b)=>!!(curF?.[a]&&curF?.[b]&&curF[a].side===curF[b].side)
    const sameSideBefore=(a,b)=>{
      const sa=sideBefore(a),sb=sideBefore(b)
      return sa>=0&&sa===sb
    }

    const pushEvent=(ids,ev,heatAdd,extra=null)=>{
      const th=getThread(ids)
      if(!th)return null
      for(let k=th.events.length-1;k>=0;k--){
        const prev=th.events[k]
        if(prev.tick===ev.tick&&prev.kind===ev.kind&&prev.by===ev.by&&prev.to===ev.to)return null
      }
      const entry={
        tick:ev.tick,time:ev.time,kind:ev.kind,by:ev.by,to:ev.to,
        by2:ev.by2??-1,other:ev.other??-1,way:ev.way??null,
        ...(ev.priorRound>=0?{priorRound:ev.priorRound,priorTick:ev.priorTick}:null)
      }
      th.events.push(entry)
      if(th.events.length>EVENTS_KEEP)th.events.shift()
      th.total++
      if(Object.hasOwn(th.counts,ev.kind))th.counts[ev.kind]++
      if((ev.kind==='blow'||ev.kind==='comeback'||ev.kind==='ended')&&ev.by>=0&&th.who.includes(ev.by)){
        th.byWho.set(ev.by,(th.byWho.get(ev.by)??0)+1)
      }
      if(ev.kind==='ended'){
        th.endedBy={by:ev.by,to:ev.to,tick:ev.tick,time:ev.time}
        th.anchors.set('ended',entry)
        if(extra?.comeback){th.counts.comeback++;th.comebackBy={by:ev.by,to:ev.to,tick:ev.tick,time:ev.time,priorRound:ev.priorRound??-1};th.anchors.set('comeback',entry)}
      }
      else if(ev.kind==='comeback'){th.comebackBy={by:ev.by,to:ev.to,tick:ev.tick,time:ev.time,priorRound:ev.priorRound??-1};th.anchors.set('comeback',entry)}
      else if(ev.kind==='saved'){th.savedBy={by:ev.by,to:ev.to,other:ev.other??-1,tick:ev.tick,time:ev.time};th.anchors.set('saved',entry)}
      else if(ev.kind==='stolen'){th.stolenBy={worker:ev.by,worker2:ev.by2??-1,finisher:ev.to,victim:ev.other??-1,tick:ev.tick,time:ev.time};th.anchors.set('stolen',entry)}
      else if(ev.kind==='abandoned'){const vol=!!extra?.voluntary;th.abandonedBy={leaver:ev.by,leaver2:vol?-1:(ev.other??-1),left:ev.to,left2:vol?(ev.other??-1):-1,voluntary:vol,tick:ev.tick,time:ev.time};th.anchors.set('abandoned',entry)}
      const wasCold=th.heat<=.05
      th.heat=min(HEAT_MAX,th.heat+heatAdd)
      th.lastTick=max(th.lastTick,ev.tick)
      th.lastTime=max(th.lastTime,ev.time)
      th.kind=classify(th)
      if(th.kind){
        if(!th.indexed)indexNamed(th)
        else if(wasCold&&th.heat>.05){
          const w=th.who
          for(let a=0;a<w.length;a++)for(let b=a+1;b<w.length;b++)syncPair(w[a],w[b])
        }
      }
      touched.add(th)
      return th
    }

    const recordGive=(by,to,evTick,evTime)=>{
      if(!(by>=0)||!(to>=0)||by===to||isAlreadyOut(by)||isAlreadyOut(to))return
      const reverseAt=lastGivePair.get(pairCode(to,by))??-999
      if(evTime-reverseAt<GIVE_PINGPONG)return
      if(pushEvent([by,to],{tick:evTick,time:evTime,kind:'saved',by,to},.75)){
        lastGivePair.set(pairCode(by,to),evTime)
        addThanks(to,by,.55)
      }
    }

    const recordWork=(victim,attacker,evTick,evTime,J)=>{
      let list=work.get(victim)
      if(!list){list=[];work.set(victim,list)}
      let drop=0
      while(drop<list.length&&evTime-list[drop].time>WORK_WINDOW)drop++
      if(drop>0)list.splice(0,drop)
      const prev=list.at(-1)
      if(prev&&prev.by===attacker&&prev.tick===evTick){prev.J+=J;return}
      list.push({by:attacker,tick:evTick,time:evTime,J})
    }

    const workDoneBy=(victim,attacker,evTime)=>{
      const list=work.get(victim)
      if(!list)return 0
      let sum=0
      for(const w of list){
        if(w.by===attacker&&evTime-w.time<=WORK_WINDOW)sum+=w.J
      }
      return sum
    }

    const recordFall=(victim,killer,way,evTick,evTime)=>{
      if(!(victim>=0)||fellRecorded.has(victim))return
      fellRecorded.add(victim)
      lastGlobalCall=max(lastGlobalCall,evTime)
      lastBlowOf.set(victim,evTime)
      const victimSide=sideBefore(victim)
      if(killer>=0&&killer!==victim&&!sameSideBefore(killer,victim)){
        lastBlowOf.set(killer,evTime)
        endedThisRound.push({
          by:killer,to:victim,
          byId:identityOf(people[killer]),toId:identityOf(people[victim]),
          byName:nameOf(killer),toName:nameOf(victim),
          byOwn:!!people[killer]?.own,toOwn:!!people[victim]?.own,
          tick:evTick
        })
        const pair=getPairThread(killer,victim)
        const rVictimHits=recentHits(pair,victim,evTime)
        const rKillerHits=recentHits(pair,killer,evTime)
        const victimDealt=workDoneBy(killer,victim,evTime)
        const sustainedKO=rKillerHits>=2||coatOf(killer)<=COMEBACK_LOW
        const pk=pairCode(victim,killer)
        const priorInfo=priorEnded.get(pk)
        const blowoutKO=coatOf(killer)>=.75&&coatOf(victim)<.5&&rVictimHits<2
        const revengeKO=!!(priorInfo&&!priorInfo.used&&sustainedKO&&!blowoutKO)
        if(priorInfo){priorEnded.delete(pk);syncPair(victim,killer)}
        const wasBehind=revengeKO||(rVictimHits>=rKillerHits+2&&coatOf(killer)<.75&&coatOf(killer)<=coatOf(victim)+.05)||(coatOf(killer)<=COMEBACK_LOW&&(rVictimHits>=2||victimDealt>=4e6))
        pushEvent([killer,victim],{
          tick:evTick,time:evTime,kind:'ended',by:killer,to:victim,way,
          ...(revengeKO?{priorRound:priorInfo.round,priorTick:priorInfo.tick}:null)
        },wasBehind?1.5:1.2,{comeback:wasBehind})
        addGrudge(victim,killer,.95)
        clearThanks(victim,killer)

        // Check if non-teammate other(s) did most of the real damage work on victim before killer took the last blow.
        const list=(work.get(victim)??[]).filter(w=>evTime-w.time<=WORK_WINDOW)
        const byAttacker=new Map()
        let totalJ=0
        for(const w of list){
          if(sameSideBefore(w.by,victim)||sameSideNow(w.by,victim))continue
          const cur=byAttacker.get(w.by)??{J:0,n:0,ticks:[]}
          cur.J+=w.J;cur.n++;cur.ticks.push(w)
          byAttacker.set(w.by,cur)
          totalJ+=w.J
        }
        const workers=[]
        let othersJ=0,othersN=0
        for(const [att,st] of byAttacker){
          if(att===killer||att===victim)continue
          if(sameSideBefore(att,killer)||sameSideNow(att,killer))continue
          workers.push({att,st})
          othersJ+=st.J
          othersN+=st.n
        }
        workers.sort((a,b)=>b.st.J-a.st.J||b.st.n-a.st.n||a.att-b.att)
        const killerJ=byAttacker.get(killer)?.J??0
        const top=workers[0],second=workers[1]
        const singleWorker=top&&top.st.n>=2&&top.st.J>=STOLEN_MIN_J&&totalJ>0&&top.st.J>=killerJ*1.5&&top.st.J/totalJ>=.45
        const multiWorker=top&&second&&othersN>=2&&othersJ>=STOLEN_MIN_J&&totalJ>0&&othersJ>=killerJ*1.5&&othersJ/totalJ>=.55&&top.st.J>=STOLEN_MIN_J*.35&&second.st.J>=othersJ*.25
        if(singleWorker||multiWorker){
          const useTwo=multiWorker&&!singleWorker
          const threadIds=useTwo?[top.att,second.att,killer]:[top.att,killer,victim]
          const workBlows=useTwo
            ?[...top.st.ticks.slice(-3),...second.st.ticks.slice(-3)].sort((a,b)=>a.tick-b.tick)
            :top.st.ticks.slice(-6)
          for(const w of workBlows){
            pushEvent(threadIds,{tick:w.tick,time:w.time,kind:'blow',by:w.by,to:victim},.25)
          }
          pushEvent(threadIds,{tick:evTick,time:evTime,kind:'stolen',by:top.att,to:killer,other:victim,by2:useTwo?second.att:-1,way},1.05)
          addGrudge(top.att,killer,.85)
          if(useTwo)addGrudge(second.att,killer,.65)
        }
      }
      // Check if nearby, able-bodied, unengaged teammates left victim alone when victim fell.
      const vf=curF?.[victim]
      if(vf&&victimSide>=0){
        const mates=curF.filter(f=>f&&f.i!==victim&&!f.out&&!partedThisTick.has(canonCode(f.i,victim))&&(sideBefore(f.i)===victimSide||f.side===vf.side))
        const idleMates=mates.filter(m=>{
          if((m.down??0)>0||m.heldBy?.length||m.hold?.to>=0||m.act?.live||m.draw)return false
          if(m.target===killer)return false
          if((lastBlowOf.get(m.i)??-999)>=evTime-SAVE_WINDOW)return false
          const dVictim=distOf(m,vf)
          if(dVictim!==null&&dVictim>ABANDON_RANGE)return false
          const otherFoe=m.target>=0?curF[m.target]:null
          if(otherFoe&&!otherFoe.out&&otherFoe.side!==m.side){
            const dFoe=distOf(m,otherFoe)
            if(dFoe!==null&&dFoe<BUSY_FOE_RANGE)return false
          }
          return true
        })
        if(idleMates.length){
          const blamed=idleMates.slice(0,2)
          const ids=[victim,...blamed.map(m=>m.i)]
          if(pushEvent(ids,{tick:evTick,time:evTime,kind:'abandoned',by:blamed[0].i,to:victim,other:blamed[1]?.i??-1},.85,{voluntary:false})){
            for(const m of blamed)addGrudge(victim,m.i,.5)
          }
        }
      }
      clearTrouble(victim)
      work.delete(victim)
    }

    // Phase A: Non-fall arena events (record blows/work/trouble on this tick before falls resolve)
    const fallbackOuts=[]
    for(const raw of events??[]){
      if(!raw||!raw.type)continue
      const evTick=Number.isInteger(raw.tick)?raw.tick:tick
      const evTime=typeof raw.at==='number'&&Number.isFinite(raw.at)?raw.at:time
      const e=fighterCount===2&&(raw.by===0||raw.by===1)&&raw.to===undefined&&['hit','spring','soak','burn','win'].includes(raw.type)?{...raw,to:1-raw.by}:raw

      if(GLOBAL_CALLS.has(e.type))lastGlobalCall=max(lastGlobalCall,evTime)
      if(e.type==='out'||e.type==='win'){
        fallbackOuts.push({e,evTick,evTime})
        continue
      }
      if(e.type==='give'){
        recordGive(e.by,e.to,evTick,evTime)
        continue
      }
      if(e.type==='clash'||e.type==='seam-open'){
        if(e.by>=0&&e.to>=0&&e.by!==e.to&&!sameSideNow(e.by,e.to)&&!isAlreadyOut(e.by)&&!isAlreadyOut(e.to)){
          lastBlowOf.set(e.by,evTime);lastBlowOf.set(e.to,evTime)
          lastHitPair.set(pairCode(e.by,e.to),evTime);lastHitPair.set(pairCode(e.to,e.by),evTime)
          clearTrouble(e.by);clearTrouble(e.to)
          clearThanks(e.by,e.to);clearThanks(e.to,e.by)
          const th=pushEvent([e.by,e.to],{tick:evTick,time:evTime,kind:'blow',by:e.by,to:e.to,way:e.type},.65)
          if(th)th.byWho.set(e.to,(th.byWho.get(e.to)??0)+1)
        }
        continue
      }
      if(e.type==='grab'){
        if(e.by>=0&&e.to>=0&&e.by!==e.to&&!sameSideNow(e.by,e.to)&&!isAlreadyOut(e.by)&&!isAlreadyOut(e.to)){
          lastBlowOf.set(e.by,evTime);lastBlowOf.set(e.to,evTime)
          lastHitPair.set(pairCode(e.by,e.to),evTime)
          clearTrouble(e.by)
          clearThanks(e.to,e.by)
          setTrouble(e.to,{by:e.by,tick:evTick,time:evTime,kind:'grab',held:true,J:0})
          pushEvent([e.by,e.to],{tick:evTick,time:evTime,kind:'blow',by:e.by,to:e.to,way:'hold'},.35)
        }
        continue
      }
      // Stray pebbles ('pelt') are excluded from BLOW_TYPES so they never silence the announcer,
      // wipe owed thanks, fabricate stranger rescues, or count as real blows.
      if(!BLOW_TYPES.has(e.type))continue

      let actor=e.by,target=e.to
      if(e.type==='spring'){actor=e.to;target=e.by}
      else if(e.type==='bump'){target=e.a===e.by?e.to:e.a}
      if(!(actor>=0)||!(target>=0)||actor===target||sameSideNow(actor,target)||isAlreadyOut(actor)||isAlreadyOut(target))continue

      lastBlowOf.set(actor,evTime)
      lastBlowOf.set(target,evTime)
      lastHitPair.set(pairCode(actor,target),evTime)
      clearTrouble(actor)
      clearThanks(target,actor)
      const J=blowEnergy(e)
      recordWork(target,actor,evTick,evTime,J)
      setTrouble(target,{by:actor,tick:evTick,time:evTime,kind:e.type,held:false,J})

      // Check whether actor just saved a third live fighter who is genuinely held or in danger from target.
      // Non-teammate rescues require an active hold or downed victim (never incidental blows on a low-coat stranger).
      savedSet.clear()
      const hostileTo=victim=>{
        if(sameSideNow(actor,victim))return false
        if(curF?.[actor]?.target===victim)return true
        if((lastHitPair.get(pairCode(actor,victim))??-999)>=evTime-HOSTILE_WINDOW)return true
        if((lastHitPair.get(pairCode(victim,actor))??-999)>=evTime-HOSTILE_WINDOW)return true
        if((grudgeRaw.get(pairCode(victim,actor))??0)>=.15||(grudgeRaw.get(pairCode(actor,victim))??0)>=.15)return true
        return false
      }
      const heldTarget=curF?.[target]?.hold?.to
      if(heldTarget>=0&&heldTarget!==actor&&heldTarget!==target&&!curF[heldTarget]?.out&&!hostileTo(heldTarget))savedSet.add(heldTarget)
      const targetVictims=troubleByAttacker.get(target)
      if(targetVictims){
        for(const [victim,tr] of targetVictims){
          if(victim===actor||victim===target||savedSet.has(victim)||curF?.[victim]?.out)continue
          if(evTime-tr.time>SAVE_WINDOW)continue
          if(hostileTo(victim))continue
          const stillHeld=curF?(curF[target]?.hold?.to===victim||!!curF[victim]?.heldBy?.includes(target)):tr.held
          const ally=sameSideNow(actor,victim)
          const inDanger=ally?(stillHeld||(curF?.[victim]?.down??0)>0||coatOf(victim)<.45):(stillHeld||(curF?.[victim]?.down??0)>0)
          if(inDanger)savedSet.add(victim)
        }
      }
      for(const victim of savedSet){
        const added=pushEvent([actor,victim],{tick:evTick,time:evTime,kind:'saved',by:actor,to:victim,other:target},.85)
        if(added)addThanks(victim,actor,.55)
      }

      // Check whether actor is making a real comeback (windowed recent hits) or sustained cross-round payback (never on one opening tap).
      const existing=threadsByPair.get(canonCode(actor,target))
      const actorHits=existing?.byWho.get(actor)??0
      const rActorHits=recentHits(existing,actor,evTime)
      const rTargetHits=recentHits(existing,target,evTime)
      const targetDealt=workDoneBy(actor,target,evTime)
      const heavy=e.type==='burn'||e.type==='dive'||e.type==='slam'||e.type==='fling'||e.type==='spring'
      const pk=pairCode(target,actor)
      const priorInfo=priorEnded.get(pk)
      const sustainedPayback=rActorHits>=2||(heavy&&rActorHits>=1)||coatOf(actor)<=COMEBACK_LOW
      const revengeHit=!!(priorInfo&&!priorInfo.used&&sustainedPayback&&!(coatOf(actor)>=.85&&coatOf(target)<.5))
      if(revengeHit)priorInfo.used=true
      const recentCb=existing?.comebackBy&&existing.comebackBy.by===actor&&evTime-existing.comebackBy.time<COMEBACK_WINDOW
      const isComeback=(
        revengeHit||
        (!recentCb&&rTargetHits>=rActorHits+2&&coatOf(actor)<.75&&coatOf(actor)<=coatOf(target)+.05)||
        (!recentCb&&coatOf(actor)<=COMEBACK_LOW&&rTargetHits>=rActorHits&&(rTargetHits>=2||targetDealt>=4e6))
      )
      if(pushEvent([actor,target],{
        tick:evTick,time:evTime,kind:isComeback?'comeback':'blow',by:actor,to:target,way:e.type,
        ...(revengeHit?{priorRound:priorInfo.round,priorTick:priorInfo.tick}:null)
      },isComeback?.85:heavy?.6:.4)){
        if(actorHits+1>=2||heavy)addGrudge(target,actor,heavy?.28:.18)
        if(isComeback)addGrudge(actor,target,.2)
      }
    }

    // Phase B: Games news events (`told`), authoritative over raw arena `out`
    for(const e of told??[]){
      if(!e||!e.type)continue
      const evTick=Number.isInteger(e.tick)?e.tick:tick
      const evTime=typeof e.at==='number'&&Number.isFinite(e.at)?e.at:time
      if(e.type==='fall'){
        recordFall(e.to,e.by,e.way??null,evTick,evTime)
      }else if(e.type==='end'){
        lastGlobalCall=max(lastGlobalCall,evTime)
      }else if(e.type==='part'&&e.by>=0&&Array.isArray(e.from)&&e.from.length){
        const from=e.from.filter(j=>Number.isInteger(j)&&j>=0&&j!==e.by).slice(0,2)
        if(!from.length)continue
        for(const m of from)partedThisTick.add(canonCode(e.by,m))
        if(e.why==='left alone'){
          const added=pushEvent([e.by,...from],{tick:evTick,time:evTime,kind:'abandoned',by:from[0],to:e.by,other:from[1]??-1},.85,{voluntary:false})
          if(added)for(const m of from)addGrudge(e.by,m,.55)
        }else{
          const added=pushEvent([e.by,...from],{tick:evTick,time:evTime,kind:'abandoned',by:e.by,to:from[0],other:from[1]??-1},.8,{voluntary:true})
          if(added)for(const m of from)addGrudge(m,e.by,.5)
        }
      }else if(e.type==='pair'){
        if(e.kind==='given'&&e.by>=0&&e.to>=0&&e.by!==e.to){
          recordGive(e.by,e.to,evTick,evTime)
        }else if(e.by>=0&&e.with>=0&&e.by!==e.with&&e.to>=0){
          // Non-given pair events (beam, held, caught) only count as a rescue when a partner is genuinely in danger from e.to.
          const inDangerFrom=(id,foe)=>{
            const f=curF?.[id]
            if(f?.out)return false
            if(f?.heldBy?.includes(foe))return true
            const tr=trouble.get(id)
            return !!(tr&&tr.by===foe&&evTime-tr.time<=SAVE_WINDOW&&((f?.down??0)>0||coatOf(id)<.45))
          }
          const dA=inDangerFrom(e.by,e.to),dB=inDangerFrom(e.with,e.to)
          if(dA!==dB){
            const saved=dA?e.by:e.with,savior=dA?e.with:e.by
            if(pushEvent([savior,saved],{tick:evTick,time:evTime,kind:'saved',by:savior,to:saved,other:e.to},.7)){
              addThanks(saved,savior,.45)
            }
          }
        }
      }
    }

    // Phase C: Fallback arena `out`/`win` events when not already handled by authoritative `told` `fall`
    for(const {e,evTick,evTime} of fallbackOuts){
      const victim=e.type==='out'?(e.to??e.i):e.to
      const killer=e.by??-1
      if(victim>=0)recordFall(victim,killer,e.way??null,evTick,evTime)
    }

    // Update side snapshot after all events/bonds/falls on this step have resolved.
    syncSides(curF)

    // Phase D: Queue lightweight thread triggers (line is built fresh at take() time so it never goes stale).
    for(const th of touched){
      if(!th.kind||th.events.length<MIN_EVENTS||th.heat<.7)continue
      if(time-th.lastSpoke<THREAD_COOL)continue
      if(!th.who.some(id=>!isOut(id)))continue
      const idx=pending.findIndex(q=>q.thread===th.key)
      if(idx>=0){
        pending[idx].queuedAt=time;pending[idx].queuedTick=tick;pending[idx].heat=th.heat
      }else{
        pending.push({thread:th.key,queuedAt:time,queuedTick:tick,heat:th.heat})
        if(pending.length>QUEUE_MAX){
          pending.sort((a,b)=>(threads.get(b.thread)?.heat??b.heat)-(threads.get(a.thread)?.heat??a.heat)||a.queuedTick-b.queuedTick)
          pending.length=QUEUE_MAX
        }
      }
    }
  }

  function heatScale(i,j){
    const set=namedByPair.get(canonCode(i,j))
    if(!set)return 0
    let bestHeat=0
    for(const th of set){
      if(th.heat>.05&&th.heat>bestHeat)bestHeat=th.heat
    }
    return bestHeat>0?min(1,bestHeat/1.4):0
  }

  function grudgeOf(i,j){
    const raw=grudgeRaw.get(pairCode(i,j))
    if(!(raw>0))return 0
    const scale=heatScale(i,j)
    if(scale>0)return min(1,raw*scale)
    // Carried cross-round revenge keeps a mild grudge active until a named thread takes over or payback KO lands.
    if(priorEnded.has(pairCode(j,i)))return min(.5,raw)
    return 0
  }

  function thanksOf(i,j){
    const raw=thanksRaw.get(pairCode(i,j))
    if(!(raw>0))return 0
    const scale=heatScale(i,j)
    return scale>0?min(THANKS_CAP,raw*scale):0
  }

  function feeling(i,j){
    if(i===j||i<0||j<0)return ZERO_FEELING
    const g=grudgeOf(i,j),t=thanksOf(i,j)
    if(g===0&&t===0)return ZERO_FEELING
    return {grudge:g,thanks:t}
  }

  // Up to 20% more likely to pick a grudge target; deterministic per-window roll so repeated choose() calls
  // never compound past 20% and never perturb mind.mjs's own RNG stream. Never alters speed or strength.
  function grudge(i,list,bestId=-1){
    if(!grudgeOwners.has(i))return null
    let pick=null,most=0
    for(const o of list){
      if(!o||o.i===bestId||o.i===i)continue
      const g=grudgeOf(i,o.i)
      if(g>most){most=g;pick=o}
    }
    if(!pick||!(most>0))return null
    const chance=min(GRUDGE_CAP,most*GRUDGE_CAP)
    const now=max(0,lastTime??s?.time??0)
    const slot=floor(now/GRUDGE_WINDOW)
    const roll=mix(seed,i+1,pick.i+1,slot+1)/4294967296
    return {foe:pick,chance,pick:roll<chance}
  }

  // Extra priority to attack whoever is holding or threatening someone i owes thanks to (indexed by attacker, capped below teammate grab bonus).
  function rescue(i,o,fList=curF??s?.f){
    if(!thanksOwners.has(i)||!namedByPair.size||!o||o.i===i)return 0
    let bonus=0
    const held=o.hold?.to
    if(held>=0&&held!==i){
      const th=thanksOf(i,held)
      if(th>0)bonus+=2.6*th
    }
    const tgt=o.target
    if(tgt>=0&&tgt!==i&&tgt!==held){
      const th=thanksOf(i,tgt)
      if(th>0){
        const f=fList?.[tgt]
        if(f?.down>0||f?.heldBy?.includes(o.i)||coatOf(tgt)<.45)bonus+=1.6*th
      }
    }
    const attMap=troubleByAttacker.get(o.i)
    if(attMap&&lastTime!==null){
      for(const [victim,tr] of attMap){
        if(victim===i||victim===o.i||victim===held||fList?.[victim]?.out)continue
        if(lastTime-tr.time>SAVE_WINDOW)continue
        const vf=fList?.[victim]
        const stillHeld=vf?(o.hold?.to===victim||!!vf.heldBy?.includes(o.i)):tr.held
        const inDanger=stillHeld||(vf?.down??0)>0||coatOf(victim)<.45
        if(!inDanger)continue
        const th=thanksOf(i,victim)
        if(th>0)bonus+=1.4*th
      }
    }
    // Slight reluctance to target someone you directly owe thanks to.
    const direct=thanksOf(i,o.i)
    if(direct>0)bonus-=direct*.8
    return max(-.8,min(RESCUE_CAP,bonus))
  }

  function rememberUsed(raw,say){
    if(say){
      if(usedLines.has(say))usedLines.delete(say)
      else if(usedLines.size>=MAX_USED_LINES)usedLines.delete(usedLines.values().next().value)
      usedLines.add(say)
    }
    if(raw){
      if(usedTemplates.has(raw))usedTemplates.delete(raw)
      else if(usedTemplates.size>=MAX_USED_TEMPLATES)usedTemplates.delete(usedTemplates.values().next().value)
      usedTemplates.add(raw)
    }
  }

  const hasGrudge=i=>grudgeOwners.has(i)
  const hasThanks=i=>thanksOwners.has(i)
  const ready=(time=lastTime??0,busy=false)=>!busy&&pending.length>0&&(lastAnnounced<0||time-lastAnnounced>=STORY_GAP-1e-9)&&(time-lastGlobalCall>=GLOBAL_CLEAR-1e-9)

  // Announcer queue: at most one story line every 8s, never over a blow's own call, built fresh for live speakers only.
  // Optional `seen(id)` checks whether fighter `id` is currently in frame: when supplied, requires both speaker and
  // target to be in frame so off-screen chatter never leaks into the current shot.
  function take({time=lastTime??0,busy=false,focus=-1,seen=null}={}){
    if(!pending.length||busy)return null
    if(lastAnnounced>=0&&time-lastAnnounced<STORY_GAP-1e-9)return null
    if(time-lastGlobalCall<GLOBAL_CLEAR-1e-9)return null

    for(let k=pending.length-1;k>=0;k--){
      const q=pending[k],th=threads.get(q.thread)
      if(!th||!th.kind||th.events.length<MIN_EVENTS||th.heat<.35||time-q.queuedAt>QUEUE_STALE||!th.who.some(id=>!isOut(id))){
        pending.splice(k,1)
      }
    }
    if(!pending.length)return null

    const rawSeen=typeof seen==='function'?seen:null
    const seenMemo=rawSeen?new Map():null
    const checkSeen=rawSeen?(id=>{let v=seenMemo.get(id);if(v===undefined){v=!!rawSeen(id);seenMemo.set(id,v)}return v}):null
    while(pending.length){
      let bestIdx=-1,bestScore=-1
      for(let k=0;k<pending.length;k++){
        const q=pending[k],th=threads.get(q.thread)
        if(!th)continue
        if(th.who.some(id=>time-(lastBlowOf.get(id)??-999)<BLOW_CLEAR-1e-9))continue
        let visBonus=0
        if(checkSeen){
          if(th.who.length===2){
            if(!checkSeen(th.who[0])||!checkSeen(th.who[1]))continue
          }else if(!pickSpeakerAndTone(th,{between:false,seen:checkSeen})){
            continue
          }
          visBonus=2.5
        }
        const score=th.heat+visBonus+(focus>=0&&th.who.includes(focus)?.4:0)
        if(score>bestScore||(score===bestScore&&bestIdx>=0&&q.queuedTick<pending[bestIdx].queuedTick)){
          bestScore=score;bestIdx=k
        }
      }
      if(bestIdx<0)return null
      const [chosen]=pending.splice(bestIdx,1)
      const th=threads.get(chosen.thread)
      if(!th)continue
      const built=buildLine(th,{time,tick:lastTick,between:false,seen:checkSeen})
      if(!built)continue
      th.lastSpoke=time
      th.spokenCount++
      rememberUsed(built.raw,built.line.say)
      lastAnnounced=time
      announced.push(built.line)
      return built.line
    }
    return null
  }

  // Between rounds: two fighters from the hottest named thread may trade one line each.
  // When `seen` is passed, prefers a thread where both speakers pass `seen`. When `speakerSeen` is also
  // supplied and no two-speaker pair matches (e.g. a solo Harbor podium winner), falls back to a live
  // visible speaker's closing line without ever letting an eliminated or off-screen fighter speak.
  function between({seen=null,speakerSeen=null}={}){
    const rawSeen=typeof seen==='function'?seen:null
    const rawSpeaker=typeof speakerSeen==='function'?speakerSeen:null
    if(!rawSeen&&!rawSpeaker&&cachedBetween)return cachedBetween
    const live=named()
    if(!live.length){if(!rawSeen&&!rawSpeaker)cachedBetween=Object.freeze([]);return Object.freeze([])}
    const memo=fn=>{if(!fn)return null;const m=new Map();return id=>{let v=m.get(id);if(v===undefined){v=!!fn(id);m.set(id,v)}return v}}
    const checkSeen=memo(rawSeen)
    const checkSpeaker=rawSpeaker===rawSeen?checkSeen:memo(rawSpeaker)
    const fList=curF??s?.f
    const ranked=[...live].sort((a,b)=>{
      const upA=fList?a.who.some(i=>fList[i]&&!fList[i].out)?1:0:0
      const upB=fList?b.who.some(i=>fList[i]&&!fList[i].out)?1:0:0
      return (b.heat+upB*.5)-(a.heat+upA*.5)||b.lastTick-a.lastTick||a.key.localeCompare(b.key)
    })
    const tryPick=(sFn,spFn)=>{
      for(const top of ranked){
        const first=buildLine(top,{time:lastTime??0,tick:lastTick,between:true,seen:sFn,speakerSeen:spFn})
        if(!first)continue
        rememberUsed(first.raw,first.line.say)
        const second=buildLine(top,{time:lastTime??0,tick:lastTick,between:true,replyTo:first.line,seen:sFn,speakerSeen:spFn})
        if(second)rememberUsed(second.raw,second.line.say)
        return Object.freeze(second?[first.line,second.line]:[first.line])
      }
      return null
    }
    let out=(checkSeen||!checkSpeaker)?tryPick(checkSeen,null):null
    if(!out&&checkSpeaker)out=tryPick(null,checkSpeaker)
    out??=Object.freeze([])
    if(!rawSeen&&!rawSpeaker)cachedBetween=out
    return out
  }

  function named(){
    const out=[]
    for(const th of threads.values()){
      if(th.kind&&th.events.length>=MIN_EVENTS)out.push(th)
    }
    out.sort((a,b)=>b.heat-a.heat||b.lastTick-a.lastTick||a.key.localeCompare(b.key))
    return out
  }

  function carry({strict=false}={}){
    return Object.freeze({
      round:(prior?.round??0)+1,
      strict:!!strict,
      ended:Object.freeze(endedThisRound.map(e=>Object.freeze({...e})))
    })
  }

  const pendingView=()=>pending.map(q=>{
    const th=threads.get(q.thread)
    return Object.freeze({thread:q.thread,kind:th?.kind??null,who:th?.who??Object.freeze([]),heat:+(th?.heat??q.heat).toFixed(3),queuedAt:q.queuedAt,queuedTick:q.queuedTick})
  })

  return {
    hear,
    feeling,
    grudgeOf,
    thanksOf,
    hasGrudge,
    hasThanks,
    ready,
    grudge,
    rescue,
    take,
    between,
    named,
    carry,
    get threads(){return [...threads.values()]},
    get pending(){return pendingView()},
    get log(){return announced.slice()},
    get announcer(){return {take,between,get pending(){return pendingView()},get log(){return announced.slice()},gap:STORY_GAP}}
  }
}

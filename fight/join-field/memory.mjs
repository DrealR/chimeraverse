// The keeper knows how to move a running arena. A storm over thirty fighters
// can have a leader growing on every step. Give each one a local maker first,
// so its die, branches and remaining work have names on the receiving side.
// Only numbers travel. The grow function always comes from our own aura.
import {told, writers} from '../kept.mjs'
import {bolt, caps} from '../aura.mjs'
import {seam} from '../seam.mjs'
import {makeWhole} from '../one-world/whole.mjs'
import {TABLES} from '../one-world/tables.mjs'
import {shore} from '../games/ashore/law.mjs'

const whole = makeWhole({told, hidden:writers})
export const edition=rules=>whole.made(whole.births(rules))
// A beam still in flight and one fired after arrival share the same style.
const tables=TABLES
const fixed=new WeakSet(whole.births(tables).names.keys())

// The tables belong to *every* arena on this page. Check their identities
// and their entries even for an arrival that will later fail its reading.
// Never give the writer a chance to change or freeze a shared row.
function protect(copy) {
  const rows=copy.rows.map((q,i)=>{
    const local=copy.it[i]
    if(!fixed.has(local))return q
    if(q.c!==undefined || q.d==='rule')return {c:true}
    const keys=Object.keys(local), values=q.l??q.v
    if(values?.length!==keys.length || !q.l&&keys.some((k,j)=>k!==q.k[j]) ||
        values.some((v,k)=>!Object.is(copy.un(v),local[keys[k]])))throw new Error('Another table of moves')
    return {c:true}
  })
  return {...copy,rows}
}

function withMakers(birth,bolts,seams) {
  if (!bolts.length&&!seams.length) return birth
  const names = new Map(birth.names), by = new Map(birth.by)
  const name = (o, w) => { names.set(o,w); by.set(w,o) }
  bolts.forEach((q,i) => {
    name(q, 'bolt'+i)
    name(q.grow, 'grow'+i)
  })
  // Two beams can meet after the beginning. Their joint ledger,
  // waiting events and forces are held by this one local seam.
  seams.forEach((it,i)=>{
    const key='seam'+i
    name(it,key)
    for(const [k,f] of Object.entries(it))if(typeof f==='function')name(f,key+'/'+k)
    told(it)[0].held.forEach((v,j)=>name(v,key+'/held'+j))
  })
  return {names,by}
}

function recipe(q) {
  const [from,out,size,reach,lures,seed,most] = told(q)[0].set
  return {from,out,size,reach,lures,seed,most}
}

// Only the law goes through. The stage adds a lens, a scoreboard and a
// different follow choice to each page, none of which can affect a step.
export function memory(g, clock, places, walk=false) {
  // The drivers remember where the rooftops stood *before* the first
  // crater. Restoring the streets first would teach them a different town.
  const roots = [g.a, g.step, g.people, clock, places, ...tables]
  if(!walk)roots.push(shore(g.s.grid))
  const birth = whole.births(roots,walk)
  // Walking in, let the original pilots make their map at precisely
  // the usual time. Its only contents are two independent typed arrays.
  // At Share, give that same map its usual root number and its children
  // the same paths as a guest who made the whole list at once.
  function more(limit){
    if(!birth.more)return false
    if(birth.more(limit))return true
    delete birth.more
    return false
  }
  function open(){
    if(!walk)return
    more()
    const map=shore(g.s.grid),coast=whole.births([...Array(roots.length),map])
    roots.push(map)
    for(const [name,o] of coast.by){birth.by.set(name,o);birth.names.set(o,name)}
    walk=false
  }
  const pilots = told(g.step)[0].held[5]
  return {
    more,open,
    // The local understudy of Kite already has momentum, a mind and
    // learned moves. Keep all three. No personal name or skin goes out.
    veil() {
      const i=g.own, p=g.people[i]
      const {held,set}=told(g.a)[0]
      for (const f of [p,g.s.f[i],held[0].seats[i],set[3][i]]) f.name='Kite'
      p.own=false
      p.shade=true
      g.own=-1
    },
    fingerprint: () => whole.sum(roots),
    // At play, read each fighter during each second and all the streets
    // between the keeper's five-second checks. A late arrival carries the
    // count so far. Copies and explicit readings still use the entire graph.
    count() {
      const {n}=clock, turn=n>>>2, s=g.s
      if(n%4===0) {
        const i=turn%s.f.length
        clock.count=whole.sum([clock.count,n,places,s.grid.cells,s.f[i],g.tally[i],
          g.people[i],g.hands[i],g.grow.who[i],g.stats[i],pilots[i],g.bond.open],turn)
      } else if(n%4===2) {
        clock.count=whole.sum([clock.count,n,s.loose,s.beams,s.wells,s.phase,s.slabs.length,
          s.slabs.length?s.slabs[turn%s.slabs.length]:null,g.result],turn)
      }
    },
    pack() {
      const bolts = g.a.feel()?.bolts ?? []
      const seams=g.s.seams.map(q=>q.it)
      const p = whole.pack(roots,withMakers(birth,bolts,seams))
      if (!p) throw new Error('Unfinished field copy at '+whole.why())
      return {rows:p.rows, bolts:bolts.map(recipe),seams:seams.length}
    },
    read(w) {
      if (!Array.isArray(w.bolts) || w.bolts.length > caps.bolts) throw new Error('Too many bolts')
      // Include finished seams still lingering in the picture. Only a
      // small count comes across. No outside maker is accepted.
      const n=w.seams??0
      if(!Number.isInteger(n)||n<0||n>128)throw new Error('Too many seams')
      const seams=Array.from({length:n},()=>seam()),kept=seams.map(q=>({...q}))
      const b = withMakers(birth,w.bolts.map(bolt),seams)
      whole.put(protect(whole.check(w,roots,b)))
      if(g.s.seams.length!==n)throw new Error('Missing seam')
      seams.forEach((it,i)=>{
        const q=g.s.seams[i],sides=told(it)[0].set[1]
        if(q.it!==it||!Number.isInteger(sides)||sides<2||sides>4||sides!==q.sides||
          sides!==it.s.side.length||Object.keys(kept[i]).some(k=>kept[i][k]!==it[k]))
          throw new Error('Another seam')
      })
    }
  }
}

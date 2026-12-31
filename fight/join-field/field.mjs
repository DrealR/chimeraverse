import {GROUND,movementRevision,movementWords} from '../games/harbor/steps.mjs'
// One local match per window. The keeper supplies numbered hands. Nothing
// here knows whose window draws it or how long a picture took.
import {games,MOST} from '../games/games.mjs'
import {together} from '../clash/fight.mjs'
import {AIR,TABLES} from '../kit.mjs'
import {venue} from '../games/harbor/circuit.mjs'
import {worlds} from '../voyage.mjs'
import {STEP} from '../arena.mjs'
const f64=new Float64Array(1),u32=new Uint32Array(f64.buffer)
function check(s){
  let n=2166136261;const put=v=>{f64[0]=v;n=Math.imul(n^u32[0],16777619);n=Math.imul(n^u32[1],16777619)}
  put(s.tick);put(s.time);put(s.round??0);put(s.lift?1:0);put(s.slabs?.length??0);put(s.loose?.n??0)
  for(const b of s.beams??[]){put(b.head);put(b.energy);put(b.dir[0]);put(b.dir[1]);put(b.dir[2])}
  for(const w of s.wells??[])for(const v of w.at)put(v)
  for(const f of s.f){for(let k=0;k<3;k++){put(f.x[k]);put(f.v[k])}put(f.charge??0);put(f.down??0);put(+f.guard||0);put(f.within??-1);put(f.hold?1:0);put(f.act?1:0)}
  return n>>>0
}
import {pack,unpack,PEOPLE} from '../one-world/words.mjs'
import {assign} from './law.mjs'
import {memory} from './memory.mjs'
import {beginnings} from './hands.mjs'
import {unbundle} from './parcel.mjs'

export const REST = Math.round(16 / STEP)
export const REPLAY = 600
const valid = (v,lo,hi) => Number.isSafeInteger(v) && v >= lo && v <= hi
const requireThat = ok => { if (!ok) throw new Error('Not a field of ours') }
// A copy may remember momentum and scars. The local cast decides which
// name, body, pilot and suit can occupy each place, even for a valid sum.
const identity=p=>[p.name,p.body,p.mass,p.first,p.pilot,p.model,p.own,p.shade,p.skin,
  p.chassis?.kind,p.chassis?.index,p.chassis?.rig]
function changes(log) {
  const lines=[]
  for(let i=0;i<log.length;i++) {
    const line=log[i].line, previous=lines.at(-1)?.[1]
    if(!previous || line!==previous && JSON.stringify(previous)!==JSON.stringify(line))lines.push([i,line])
  }
  return lines
}
const roster=line=>Array.isArray(line) && line.length<=PEOPLE &&
  line.every(p=>Array.isArray(p) && p.length===2 && typeof p[0]==='string' &&
    /^[a-z0-9]{6,24}$/.test(p[0]) && valid(p[1],-1,PEOPLE-1)) &&
  new Set(line.map(p=>p[0])).size===line.length &&
  new Set(line.filter(p=>p[1]>=0).map(p=>p[1])).size===line.filter(p=>p[1]>=0).length

// Only local rule switches can cross the door. Include them in the whole
// reading too, so even a change that takes effect later is detected now.
function rulesOf({routing,contest,mediumRevision,walls,powers,gear=0,wary=0,bed=0,apart=0,townfolk=0,quarters=0,ground=0,takeover=0,town,place}){
  movementRevision(ground)
  requireThat(valid(routing,0,1)&&valid(contest,0,2)&&valid(mediumRevision,0,1)&&
    valid(walls,0,2)&&valid(powers,0,2)&&TABLES.includes(gear)&&valid(wary,0,1)&&valid(bed,0,1)&&valid(apart,0,1)&&valid(townfolk,0,1)&&valid(quarters,0,1)&&valid(takeover,0,3)&&valid(place,0,0xffffffff)&&
    (town==='breakwater'||worlds.some(w=>w.key===town)))
  // The table of things is only seen: it is named when it is not 0, so a field from before it keeps its old words.
  return {routing,contest,mediumRevision,walls,powers,...(gear?{gear}:null),wary,bed,apart,...(townfolk===1?{townfolk}:null),...(quarters===1?{quarters}:null),...movementWords(ground),takeover,town,place}
}
export function matchAt(seed,round,name,rules) {
  const stop=venue(round), port=worlds[stop===3?0:stop]
  return games({seed, show:true, many:MOST, routing:1,contest:2,takeover:3,mediumRevision:1,walls:2,powers:2,gear:AIR,wary:1,quarters:rules==null?1:0,ground:rules==null?GROUND:0,bed:1,apart:1,
    town:stop===3?'breakwater':port.key, place:port.seed, ...rules,
    own:name?{name}:null})
}

function beginning(match,round,start,walk=false) {
  const clock = {n:start, seed:match.seed, round, start, rest:0, count:0, ...rulesOf(match)}
  const places = new Map()
  return {clock,places,archive:memory(match,clock,places,walk)}
}

// Only name the objects of the starting field here. The local fight
// stays untouched and no door exists until its player chooses to share.
export function prepare(match,round,walk=false) {
  const book=beginning(match,round,0,walk)
  const more=limit=>{
    if(!walk)return false
    if(book.archive.more(limit))return true
    beginnings.delete(match.step)
    walk=false
    return false
  }
  if(walk)beginnings.set(match.step,more)
  return Object.assign(()=>{
    more()
    book.archive.open()
    return newField({match,book,round,shadow:match.own>=0})
  },{more})
}

export function newField({seed=1,round=1,shadow=false,start=0,
    match=matchAt(seed,round,shadow?'Kite':null),book=beginning(match,round,start)}={}) {
  const {clock,places}=book
  let archive=book.archive, watched=match.s.tick, log = watched>REPLAY||match.tape.length ? null : []
  if (shadow) archive.veil()
  clock.n=start+match.s.tick
  clock.rest=match.result ? match.s.tick-match.result.tick : 0
  // A late spectator needs to know a hand has already played this
  // round. They do not need the private tape to keep the same standings.
  clock.exhibition=match.tape.length>0
  const seat = id => {
    const p = places.get(id)
    return p && !p.until ? p.i : -1
  }
  function live(s, here) {
    if (s.n !== clock.n+1) throw new Error('Missing a step')
    clock.n = s.n
    if (match.result && clock.rest >= REST) {
      const {routing,contest,mediumRevision,walls,powers,gear,wary,bed,apart,townfolk=0,quarters=0,ground=0,takeover}=match
      match = matchAt(++clock.seed, ++clock.round,null,{routing,contest,mediumRevision,walls,powers,gear,wary,bed,apart,townfolk,quarters,ground,takeover})
      Object.assign(clock,rulesOf(match))
      clock.start = s.n-1
      clock.rest = 0
      clock.count = 0
      clock.exhibition = false
      shadow = false
      watched = 0
      places.clear()
      log = []
      archive = memory(match,clock,places)
    }
    // Even a fresh district or an arrival mid-beam uses common rounding.
    // The solo watch preceding these orders retains its original arithmetic.
    together.add(match.s)
    if (log && watched+log.length < REPLAY) log.push({hands:Array.from({length:PEOPLE},(_,i)=>s.hands[i]??null), words:s.words??[], line:s.line})
    else log = null
    if (match.result) {
      match.rest()
      clock.rest++
    } else if(!clock.exhibition&&!places.size&&!s.hands.some(u=>u?.seat>=0)){
      // Before the first hand, let exactly the ordinary thirty fly.
      // Keep their original memory and never make an empty crew.
      match.step()
    } else {
      const playing = assign(places,s,match.s.f,clock.round)
      if(playing.size)clock.exhibition=true
      playing.here = seat(here)
      match.step(null,playing)
      for (const [id,p] of places) if (match.result || match.s.f[p.i].out) places.delete(id)
      playing.here = seat(here)
    }
    archive.count()
  }
  function copy({packed=false}={}) {
    const {seed,round,n,start} = clock
    const data = !packed && log && match.s.tick===watched+log.length
      ? {watched, presses:pack(log), lines:changes(log)}
      : archive.pack()
    return {world:{seed,round,n,start,shadow,...rulesOf(match),...data}, sum:archive.fingerprint()}
  }
  // Local helper only. No hand has flown and the keeper has not
  // sealed the first step. The short watch has no orders to copy yet.
  function opening(){
    if(!log||log.length||clock.start||clock.n!==watched||clock.exhibition||match.result)return
    return {seed:clock.seed,round:clock.round,shadow,watched,...rulesOf(match),check:check(match.s)}
  }
  function load(w,sum) {
    if (w.rows) {
      const cast=match.people.map(identity)
      archive.read(w)
      requireThat(typeof clock.exhibition==='boolean')
      match.exhibition=clock.exhibition
      requireThat(match.people.length===MOST && cast.every((before,i)=>{
        const after=identity(match.people[i])
        return before.every((v,j)=>Object.is(v,after[j])) && match.s.f[i].name===before[0]
      }))
      log = null
    } else {
      const steps=unpack(w.presses,PEOPLE)
      requireThat(steps && valid(w.watched,0,REPLAY) && steps.length+w.watched===w.n-w.start &&
        w.n-w.start<=REPLAY && Array.isArray(w.lines) && w.lines.length<=steps.length)
      watched=w.watched
      for(let i=0;i<watched;i++){match.step();clock.n++}
      let line=null,change=0
      for (let j=0;j<steps.length;j++) {
        if(w.lines[change]?.[0]===j) {
          line=w.lines[change++][1]
          requireThat(roster(line))
        }
        requireThat(line)
        live({...steps[j],line,n:clock.n+1})
      }
      requireThat(change===w.lines.length)
    }
    requireThat(Object.entries(rulesOf(match)).every(([k,v])=>clock[k]===v&&w[k]===v) &&
      match.s.grid.town===match.town && clock.seed===w.seed && clock.round===w.round && clock.n===w.n &&
      clock.start===w.start && valid(clock.rest,0,REST) && match.s.tick===clock.n-clock.start &&
      places.size<=PEOPLE && roster([...places].map(([id],i)=>[id,i])) &&
      new Set([...places.values()].map(p=>p.i)).size===places.size &&
      [...places.values()].every(p=>valid(p.i,0,MOST-1)&&!match.s.f[p.i].out&&
        (p.until===0||valid(p.until,clock.n+1,clock.n+60*120))) && match.s.f.length===MOST &&
      match.s.f.every((f,i)=>f.i===i && [...f.x,...f.v,f.charge].every(Number.isFinite)) &&
      archive.fingerprint()===sum)
  }
  return {
    live,copy,opening,load,seat,places,
    reserved:id=>places.get(id)?.i??-1,
    fingerprint:()=>archive.fingerprint(),
    mark:()=>check(match.s),
    receipt:()=>(check(match.s)^clock.count)>>>0,
    get match(){return match}, get n(){return clock.n},
    get round(){return clock.round}, get rest(){return clock.rest}
  }
}

// Always restore into a fresh fight. Even a failed copy cannot spoil the
// match the visitor is still looking at.
export function readField(w,sum) {
  requireThat(w && valid(w.seed,1,0x7fffffff) && valid(w.round,1,1e7) &&
    valid(w.n,0,0xffffffff) && valid(w.start,0,w.n) && valid(sum,0,0xffffffff))
  const shadow=w.shadow===true
  const match=matchAt(w.seed,w.round,shadow?'Kite':null,rulesOf(w))
  const field = newField({match,round:w.round,start:w.start,shadow})
  field.load(unbundle(w),sum)
  return field
}

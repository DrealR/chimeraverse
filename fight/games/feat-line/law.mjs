// feat-line@1: the fastest flight of a round, said once beside the body that made it.
// Numbers in, numbers out. No page, no clock, no match: the caller feeds one frame a step and reads what comes back.
//
// Rule 1, a flight: one unbroken stretch where a body, on its own, goes faster than FLOOR. Its speed is the way actually travelled over the time,
//   both from the same samples that the line shows. A stretch shorter than MIN_TIME is not a flight.
// Rule 2, whose speed: a body that is out, fused, down, knocked, thrown or held is not flying on its own, and a jump of position (a respawn, a crossing,
//   a step beyond any body's speed) is no flight. What a throw or a jump gave stays out until the body has been under FLOOR once.
// Rule 3, when: a line is offered only for a flight that beats the best SEEN so far by BEAT, GAP seconds after the last line, never in a beam clash,
//   never two at once. SEEN, what one camera saw: a flight counts for that camera's best only if the body was on its glass for at least SEEN of the way
//   it flew. A flight the camera did not see shows nothing and raises nothing: the next seen flight that beats the best seen shows, even if it is slower.
//   A line that is held back (a clash, a line already up) waits for as long as its body stays on the glass, and is dropped when it leaves, or when a faster
//   flight has been seen since. The round's true fastest, seen or not, is kept apart (fast, top) for the end of the round.
// Rule 4, where: place names come from the caller's `places`; with no name the place is left out, never made up.
// Rule 5, agreement: the shown number must fit the shown way and time to rounding, or nothing is shown.
//
// Rule: it only reads. The law never changes the arguments it is given and has no memory but the state it returns.
export const ID='feat-line@1'
// Picked from real rounds: the whole rounds of thirty that were probed (82, 74 and 76 s) and the 84,334 own samples of the first. Own speed there has its
// median at 48 m/s, its 9th tenth at 226 and its top at 1032. 150 m/s (540 km/h) is the fastest fifth of own samples (19 %): at that floor a round holds
// 16, 24 and 15 flights of at least a second; at 100 it holds 27, 41 and 25, where an ordinary fast pass already counts as a flight.
export const FLOOR=150     // m/s a body goes faster than, on its own, to be in a flight
export const MIN_TIME=1    // s a stretch lasts to be a flight (the median flight there is 1.3 s)
export const JUMP=2500     // m/s: a step that implies more is a jump of position (the fastest own step in those rounds is 1032)
export const STEP_MAX=.1   // s between two samples of one body; more and the stretch is broken (a step is 1/120 s)
export const BEAT=1.05     // a line must beat the round's best by 5 %
export const GAP=12        // s between two lines
export const SHOW=2.5      // s a line stands
export const SEEN=.6       // share of a flight's way that was on the glass for the camera to have seen the flight
const {hypot,round,abs}=Math
const fin=v=>typeof v==='number'&&Number.isFinite(v)
const point=x=>Array.isArray(x)&&x.length>=3&&fin(x[0])&&fin(x[1])&&fin(x[2])
const word=s=>typeof s==='string'?s.replace(/[\u0000-\u001f\u007f]/g,'').replace(/[<>"&]/g,' ').replace(/\s+/g,' ').trim().slice(0,40):''

export const begin=()=>Object.freeze({v:1,who:Object.freeze([]),best:0,by:-1,top:null,last:-Infinity,card:null,hold:null,fast:0,fastBy:-1,named:false,n:0})

// What is shown: whole metres a second, whole metres, tenths of a second.
export const shownOf=f=>({speed:round(f.speed),way:round(f.way),time:round(f.time*10)/10})
// The shown number agrees with the shown way and time when some way and time that round to them give a speed that rounds to it.
export function agrees({speed,way,time}){
  if(![speed,way,time].every(fin)||speed<=0||way<=0||time<=.05)return false
  return speed+.5>=(way-.5)/(time+.05)&&speed-.5<=(way+.5)/(time-.05)
}
// "The pier to The Harbor Light", "From the pier", "To The Harbor Light", "Around the pier"; nothing for no name.
export function sayPlaces(a,b){
  const x=word(a),y=word(b);if(!x&&!y)return ''
  const up=s=>s[0].toUpperCase()+s.slice(1)
  if(x&&y)return x===y?'Around '+x:up(x)+' to '+y
  return x?'From '+x:'To '+y
}
const named=(places,x)=>{try{const n=places?.(x);return typeof n==='string'?n:null}catch{return null}}
const clock=t=>(round(t*10)/10).toFixed(1)
// The line for one flight, or nothing when its numbers do not agree. flight: {i,t0,t,way,time,speed,from,to}
export function cardOf(f,places=()=>null){
  if(!f||!fin(f.speed)||!fin(f.way)||!fin(f.time)||!fin(f.t)||!Number.isInteger(f.i))return null
  const sh=shownOf(f);if(!agrees(sh))return null
  const where=sayPlaces(named(places,f.from),named(places,f.to)),core=`${sh.way} m in ${clock(sh.time)} s`
  return Object.freeze({i:f.i,by:f.i,t:f.t,until:f.t+SHOW,speed:f.speed,shown:Object.freeze(sh),big:`${sh.speed} m/s`,small:where?`${where}, ${core}`:core,
    to:f.to,from:f.from})
}

const idle=Object.freeze({prev:null,armed:true,run:null})
// One body, one frame: the body's new record and the flight it closed, if any.
function body(rec,t,b,seen){
  // The fighter reuses its coordinates. The record keeps its own copy
  // without cloning the full body object for every lens on every step.
  const now={t,x:[b.x[0],b.x[1],b.x[2]],own:b.own===true&&b.here!==false}
  const p=rec.prev
  let run=rec.run,done=null,armed=rec.armed
  const close=()=>{if(run){const time=run.t1-run.t0;if(time>=MIN_TIME)done={i:b.i,t0:run.t0,t:run.t1,way:run.way,time,speed:run.way/time,from:run.from,to:run.to,seen:run.way>0?run.seen/run.way:0};run=null}}
  if(!p){return {rec:{prev:now,armed:now.own?armed:false,run:null},done:null}}
  const dt=t-p.t
  if(!(dt>0)||dt>STEP_MAX){close();return {rec:{prev:now,armed:false,run:null},done}}
  const d=hypot(b.x[0]-p.x[0],b.x[1]-p.x[1],b.x[2]-p.x[2]),v=d/dt
  const ok=now.own&&p.own&&b.jumped!==true&&v<=JUMP
  if(!ok){close();armed=false}
  else if(v>FLOOR){
    const sd=seen?d:0
    if(run)run={...run,way:run.way+d,seen:run.seen+sd,t1:t,to:now.x}
    else if(armed)run={t0:p.t,t1:t,way:d,seen:sd,from:p.x,to:now.x}
  }else{close();armed=true}
  return {rec:{prev:now,armed,run},done}
}

// state, frame -> {state, flights (closed this step), card (new line, or null)}
// frame: {t, clash, bodies:[{i, x:[x,y,z], own, here, jumped, seen}]}   seen: the body is on this camera's glass. places: x -> name | null
// Unspecified lens keeps the public per-body seen flag. An explicit null
// lens sees nothing. A live lens supplies its current set of body IDs.
const visible=(b,lens)=>lens===undefined?b.seen===true:lens?.has(b.i)===true
export function feed(state,frame,places=()=>null,lens){
  const same={state:state&&typeof state==='object'&&state.v===1?state:begin(),flights:[],card:null}
  const s=same.state
  if(!frame||typeof frame!=='object'||!fin(frame.t)||!Array.isArray(frame.bodies))return same
  const who=s.who.slice(),flights=[]
  for(const b of frame.bodies){
    if(!b||typeof b!=='object'||!Number.isInteger(b.i)||b.i<0||b.i>=64)continue
    if(!point(b.x)){const r=who[b.i];if(r)who[b.i]={prev:null,armed:false,run:null};continue}
    const out=body(who[b.i]??idle,frame.t,b,visible(b,lens))
    who[b.i]=out.rec;if(out.done)flights.push(out.done)
  }
  let {best,by,top,last,card,hold,fast,fastBy,named:was,n}=s,offer=null,want=null
  // A caption can already be up as a new clash starts. Retire it
  // immediately, without losing the record or replaying the old line.
  if(card&&(frame.clash||frame.t>=card.until))card=null
  for(const f of flights.sort((a,b)=>b.speed-a.speed)){
    const c=cardOf(f,places);if(!c)continue       // numbers that do not agree: this flight is not counted at all
    n++
    if(f.speed>fast){fast=f.speed;fastBy=f.i;top=c}     // the round's true fastest, seen or not
    if(!(f.seen>=SEEN))continue                          // not seen by this camera: shows nothing, raises nothing
    const beats=f.speed>=best*BEAT
    if(f.speed>best){best=f.speed;by=f.i}
    if(beats&&!want)want=c
  }
  if(want&&(!hold||want.speed>=hold.card.speed))hold=Object.freeze({card:want})
  if(hold&&hold.card.speed<best)hold=null     // a faster flight has been seen since: it is no longer the one to show
  if(hold){const b=frame.bodies.find(q=>q&&q.i===hold.card.i);if(!b||!visible(b,lens)||b.here===false)hold=null}   // the body left the glass: dropped
  if(hold&&!card&&!frame.clash&&frame.t-last>=GAP){offer=Object.freeze({...hold.card,t:frame.t,until:frame.t+SHOW});hold=null}
  if(offer){card=offer;last=offer.t}
  return {state:Object.freeze({v:1,who:Object.freeze(who),best,by,top,fast,fastBy,last,card,hold,named:was,n}),flights,card:offer}
}

// The round's fastest flight as one line, for whoever asks (the stream may ask every frame). name: i -> the name the public picture uses.
export function lineOf(state,{name}={}){
  const s=state&&typeof state==='object'&&state.v===1?state:null
  if(!s||!s.top)return null
  let who='';try{who=word(name?.(s.fastBy))}catch{who=''}
  return who?`Fastest flight: ${who}, ${s.top.big}, ${s.top.small}`:null
}
// The end of the round: that line, said once. {state, line}
export function end(state,opts={}){
  const s=state&&typeof state==='object'&&state.v===1?state:null
  if(!s||s.named)return {state:s??begin(),line:null}
  const line=lineOf(s,opts)
  return line?{state:Object.freeze({...s,named:true}),line}:{state:s,line:null}
}

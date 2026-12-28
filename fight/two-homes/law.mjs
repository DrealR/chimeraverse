import {armour,exposure,spring} from './weather.mjs'
import {inHand,goods,align} from './parcels.mjs'
import {weightError} from './keeps.mjs'
import {cargoKey,assembleLoads,planFor,finishLoads} from './expedition.mjs'
import {ports,arriveAt,checkMap,fairway,clearPass,makeRoutes,countRoutes,choose,route as chosenRoute,requestLift,clearSignals} from './atlas.mjs'
import {countVisits,keepVoice,reply} from './accord.mjs'
import {assemble,answer,works,serve,spent,ruins,workMass,countSquare} from './square.mjs'
import {NAMES} from '../wishes/law.mjs'
import {night,lend,fingerprint} from './watch.mjs'
import {receive,putAboard,unload,tagMine,recover,settle,scatter} from './cargo.mjs'
import {flyLanterns} from './lantern.mjs'
import {COUNT,homeSide,homeSlot,middle,foot,bearing,reached,sail,where,newDay,pace,passTime} from './sky.mjs'
// Two Homes — Pure deterministic 120 Hz law.
// Two round worlds, ten on each side, one gap to cross, one life carried home.
//
// Strict laws (checked by red-first tests):
//   1. No body stands up far from an intact own Heart or intact own Cradle Ship, and always with real light given.
//   2. Metal, stone, and light are strictly conserved to the gram and joule in non-negative real pools (zero free energy).
//   3. Every match ends cleanly, with one short line told strictly from real events.
//   4. Same seed and same player presses replay the exact same match bit for bit.
import {
  worlds,height,voyage,
  LAYER,
  stepWayCost,
  crackTick,CRACK_WHITE,CRACK_APART,
  PLANET_WORLD_J,bodyTakes,
  TOLL,tollThin,tollSpeed,
  STEP,FULL,MASS,price,
  C,relBody,relVelocity,energyOf,collide,clashLaws,
  INTAKE,CHARGE_MOVING,CHARGE_WAKE,CHARGE_SHUT,
  knocked,DOWNED_FALL,DOWNED_REST,
  LINK,TOUCH,shareLaws,STREAM,
  dealCast,lots,ARMOUR_OUT
} from './reuse.mjs'
import {
  buildPlanetState,regrowPlanet,defaultKin,loadPlanetSpec,groundHeightAt,
  STONE_BLOCK_KG,METAL_BLOCK_KG,LIGHT_VEIN_J,PLANET_PLAY_RADIUS
} from './spec.mjs'
import {roster} from './stories.mjs'
import {makeGifts} from './gifts.mjs'
import {compass} from './horizon.mjs'
import {makeBook} from './book.mjs'
import {makeLessons} from './lessons.mjs'
import {cradleNext,knownPlan,strategies} from './yard.mjs'
export const wantsCradle=(s,side,p)=>cradleNext(s,side,p,CONSTS)
import {makePilots,JOBS,evaluateWish} from './pilots.mjs'

const {hypot,min,max,abs,sqrt,atan2,cos,sin,floor,round,PI}=Math

// ---- Physical & balance constants (SI: metres, kilograms, seconds, joules)
export const SIDE_SIZE=10
export const TOTAL_FIGHTERS=SIDE_SIZE*2
export const MIN_MATCH_S=360           // 6 min target lower band
export const MAX_MATCH_S=720           // 12 min hard ceiling
export const REVIVE_RANGE=14           // m from intact Heart or Cradle Ship required to stand up
export const REVIVE_LIGHT=1.0e7        // 10 MJ transferred to stand a beaten fighter back up
export const BODY_GLOW_RANGE=300       // m within which a downed body glows faintly for its own side
export const HIDE_MIN_DIST=310         // m from own heart for a carried enemy to be genuinely outside 300 m glow
export const CARRY_GRAB_RANGE=6.5      // m on planet to pick up a downed body
export const SPACE_GRAB_RANGE=12       // m closest approach in open space to catch a drifting body as you pass (arm 6.5 m + the wake you ride in)
export const BREAK_WARN_S=20           // s warning to everybody before a planet breaks (interruptible)
export const PLANET_BREAK_COST=PLANET_WORLD_J*5.384615384615385 // 1.4e8 J (140 MJ), far more than taking light
export const HEART_SIPHON_RATE=4.5e6   // J/s siphoned from enemy heart per attacker
export const HEART_DAMAGE_RATE=0.0105  // heartHp/s per attacker at heart (capped per planet)
export const BREAK_POUR_RATE=7.4e6     // J/s max pour rate per attacker into planet break (real light only!)
export const PLANET_GATHER_SCALE=0.14  // scales charge.mjs INTAKE (12 MJ/s -> 1.68 MJ/s open door on foot)
export const ATOM_RESERVE_INIT=8.0e8   // 800 MJ finite ambient Super Atom reservoir (strictly >= 0, never conjured)
export const REVIVE_DELAY_S=DOWNED_REST*5 // 3.5 s beaten body settle time before standing up
export const OVERLOAD_BURN_RATE=1.8e6  // J/s extra burn when one vessel holds pooled light above FULL
export const MAX_IDLE_S=8              // s max idle time for any standing pilot

// Ships (60-120 s of work for 4 builders; cradle costs more metal & more time)
export const SHIP_SEATS=6
export const SHIP_CARGO_KG=3000
export const SHIP_METAL_KG=METAL_BLOCK_KG*6       // 3768 kg (6 steel blocks)
export const SHIP_STONE_KG=STONE_BLOCK_KG*6       // 1296 kg (6 stone blocks)
export const SHIP_FUEL_J=3.8e7                    // 38 MJ
export const SHIP_MIN_LAUNCH_FUEL=2.2e7           // 22 MJ minimum to cross
export const SHIP_WORK_S=296                      // 74 s for 4 builders (+ ~18 s mining = ~92 s)
export const CRADLE_METAL_KG=METAL_BLOCK_KG*9     // 5652 kg (9 steel blocks — 50% more metal)
export const CRADLE_STONE_KG=STONE_BLOCK_KG*9     // 1944 kg (9 stone blocks)
export const CRADLE_FUEL_J=4.8e7                  // 48 MJ
export const CRADLE_WORK_S=396                    // 99 s for 4 builders (+ ~20 s mining = ~119 s)

// Crossings (35 to 70 s)
export const SOLO_LAUNCH_MIN=3.2e7                // 32 MJ to launch solo across the gap
export const SOLO_BASE_CROSS_S=45                 // s base solo crossing
export const SHIP_BASE_CROSS_S=52                 // s base standard ship crossing
export const CRADLE_BASE_CROSS_S=58               // s base cradle ship crossing
export const SOLO_CRUISE_BURN_W=4.4e5             // W at cruise for a 400 kg body: holding a lone body on the way, paid per stretch of way (~20 MJ a crossing)
export const SHIP_CRUISE_BURN_W=3.8e5             // W ship fuel burn -> ~20 MJ per crossing

// Combat (joined to arena.mjs / clash.mjs / planet/last.law.mjs)
export const canHurry=f=>f.charge>1e6
export const BEAM_COST=price.beam*0.25            // 3.5 MJ per tactical light beam
export const STRIKE_CD=1.10
export const BEAM_CD=2.45
export const MINE_TIME_S=2.0
export const STRIKE_REACH=10                      // m a blow reaches, on the ground and in the open alike (one physics)
export const BEAM_REACH=52                        // m a beam reaches, on the ground and in the open alike

// The way between the worlds (voyage.mjs arch). Out there the space itself carries you (planet/way-out.mjs rule 2),
// so nobody turns round or stops: your own push only sets how fast you ride it, between drifting and hurrying.
export const RATE_DRIFT=1/68                      // slowest ride: a whole crossing in 68 s at most
export const RATE_FAST=1/37                       // fastest ride: a whole crossing in 37 s at least
export const SHIP_WAIT_S=7.5                      // s a docked crew waits for the last seats before it goes (or gets out)

const CONSTS=Object.freeze({
  REVIVE_RANGE,REVIVE_LIGHT,BODY_GLOW_RANGE,HIDE_MIN_DIST,CARRY_GRAB_RANGE,SPACE_GRAB_RANGE,
  BREAK_WARN_S,PLANET_BREAK_COST,
  SHIP_SEATS,SHIP_CARGO_KG,SHIP_METAL_KG,SHIP_STONE_KG,SHIP_FUEL_J,SHIP_MIN_LAUNCH_FUEL,
  SHIP_WORK_S,CRADLE_METAL_KG,CRADLE_STONE_KG,CRADLE_FUEL_J,CRADLE_WORK_S,
  SOLO_LAUNCH_MIN,BEAM_COST,LINK,CORRIDOR_M:58000,PLANET_PLAY_RADIUS,
  STRIKE_REACH,BEAM_REACH,SHIP_WAIT_S,
})

const dist3=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const clamp=(x,lo,hi)=>x<lo?lo:x>hi?hi:x

// Pre-sample the real voyage.mjs 3D arch between two planets for O(1) deterministic lookup.
function buildArchTable(pA,pB,samples=256){
  const from=[pA.top[0],pA.top[1]+38,pA.top[2]]
  const to=[pB.top[0],pB.top[1]+38,pB.top[2]]
  const arc=voyage(from,to,{seconds:50,start:80,end:80})
  const pts=new Float64Array((samples+1)*3)
  const hA=new Float64Array(samples+1)
  const hB=new Float64Array(samples+1)
  for(let k=0;k<=samples;k++){
    const u=k/samples
    const q=arc.at(u*50)
    pts[k*3]=q.x[0];pts[k*3+1]=q.x[1];pts[k*3+2]=q.x[2]
    hA[k]=max(0,height(pA,q.x))
    hB[k]=max(0,height(pB,q.x))
  }
  const dx=to[0]-from[0],dz=to[2]-from[2],fl=hypot(dx,dz)||1
  const right=[-dz/fl,0,dx/fl]
  const high=pts.slice()
  let surveyed=null
  return {
    station(u){const k=3*round(u*samples);return [high[k],high[k+1],high[k+2]]},
    fit(planets){
      surveyed=planets
      pts.set(high)
      for(let i=3;i<planets.length;i++)fairway(pts,planets[i])
      let span=0
      for(let k=0;k<=samples;k++){
        const p=pts.subarray(k*3,k*3+3)
        hA[k]=max(0,height(pA,p));hB[k]=max(0,height(pB,p))
        if(k)span+=dist3(p,pts.subarray(k*3-3,k*3))
      }
      this.totalM=span
    },
    totalM:arc.total,
    heading:arc.heading,
    right,
    sample(u,lat=0,alt=0,out=[0,0,0]){
      const uc=clamp(u,0,1)*samples
      const i=min(samples-1,floor(uc)),f=uc-i,i0=i*3,i1=(i+1)*3
      out[0]=pts[i0]+(pts[i1]-pts[i0])*f+right[0]*lat
      out[1]=pts[i0+1]+(pts[i1+1]-pts[i0+1])*f+alt
      out[2]=pts[i0+2]+(pts[i1+2]-pts[i0+2])*f+right[2]*lat
      return surveyed?clearPass(surveyed,out):out
    },
    heights(u,out=[0,0]){
      const uc=clamp(u,0,1)*samples
      const i=min(samples-1,floor(uc)),f=uc-i
      out[0]=hA[i]+(hA[i+1]-hA[i])*f
      out[1]=hB[i]+(hB[i+1]-hB[i])*f
      return out
    }
  }
}

// Tape helper for bit-for-bit replay of player presses (zero per-tick JSON serialization!).
function checkInput(seat,raw,total,crew=homeSide){
  if(raw?.cargo!==undefined&&(seat<0||total!==COUNT||!['take','throw'].includes(raw.cargo)))throw RangeError('invalid cargo action')
  if(raw?.course!==undefined&&(seat<0||total!==COUNT||!Number.isInteger(raw.course)||raw.course< -1||raw.course>=ports.length))throw RangeError('invalid course')
  if(raw?.welcome!==undefined&&(total!==COUNT||seat<0||!['join','stay','return','kindle'].includes(raw.welcome)))throw RangeError('invalid invitation')
  if(raw?.vote!==undefined&&(![0,1].includes(raw.vote?.side)||!NAMES.includes(raw.vote?.kind)||
     (seat>=0&&crew&&crew(seat)!==raw.vote.side)||total!==COUNT))throw RangeError('invalid morning vote')
  if(raw?.lean!==undefined&&(![0,1,-1].includes(raw.lean)||(raw.lean&&raw.raise!==true)))throw RangeError('invalid brace')
  if(raw?.raise!==undefined&&(typeof raw.raise!=='boolean'||(seat<0&&raw.raise)))throw RangeError('invalid share')
  if(!Number.isInteger(seat)||seat<-1||seat>=total)throw new RangeError('invalid seat')
  if(raw?.plan!==undefined&&(seat<0||!knownPlan(raw.plan)))throw new RangeError('invalid crew plan')
  if(raw?.wish!==undefined){
    const id=raw.wish?.id,job=raw.wish?.job
    if(seat<0||!Number.isInteger(id)||id<0||id>=total||id===seat||
       crew&&crew(id)!==crew(seat)||!(job==='auto'||JOBS.includes(job)))throw RangeError('invalid crew wish')
  }
  if(raw?.seat!==undefined&&raw.seat!==seat)throw new RangeError('seat mismatch')
  if(raw?.move!==undefined&&(!Array.isArray(raw.move)||raw.move.length!==3||!raw.move.every(Number.isFinite)))throw new RangeError('invalid move')
}
function makeTapeReader(tape,total){
  if(!Array.isArray(tape))throw new TypeError('expected a tape')
  let prev=0
  for(const [t,seat,input] of tape){
    if(!Number.isSafeInteger(t)||t<=prev)throw new RangeError('tape ticks must increase')
    checkInput(seat,input,total,total===COUNT&&t>108000?null:homeSide)
    prev=t
  }
  let k=0,now={seat:-1,input:null}
  return tick=>{
    while(k<tape.length&&tape[k][0]<=tick){
      now={seat:tape[k][1],input:tape[k][2]}
      k++
    }
    return now
  }
}

function sameRawInput(a,b){
  if(a===b)return true
  if(!a||!b)return false
  if(a.course!==b.course||a.cargo!==b.cargo)return false
  if(a.welcome!==b.welcome)return false
  if(a.vote?.side!==b.vote?.side||a.vote?.kind!==b.vote?.kind)return false
  if(a.plan!==b.plan||a.wish?.id!==b.wish?.id||a.wish?.job!==b.wish?.job)return false
  const am=a.move,bm=b.move
  if((am?am[0]:0)!==(bm?bm[0]:0)||(am?am[1]:0)!==(bm?bm[1]:0)||(am?am[2]:0)!==(bm?bm[2]:0))return false
  return !!a.boost===!!b.boost&&!!a.strike===!!b.strike&&!!a.beam===!!b.beam&&
    !!a.guard===!!b.guard&&!!a.gather===!!b.gather&&!!a.grab===!!b.grab&&
    !!a.give===!!b.give&&!!a.build===!!b.build&&!!a.siphon===!!b.siphon&&
    !!a.breakPlanet===!!b.breakPlanet&&!!a.launch===!!b.launch&&
    !!a.raise===!!b.raise&&(a.lean||0)===(b.lean||0)&&!!a.poolLight===!!b.poolLight&&!!a.acceptHand===!!b.acceptHand&&
    !!a.dropBody===!!b.dropBody&&!!a.deposit===!!b.deposit&&!!a.launchSolo===!!b.launchSolo
}

function copyRawInput(raw){
  if(!raw)return null
  const out={}
  if(Array.isArray(raw.move))out.move=[+raw.move[0]||0,+raw.move[1]||0,+raw.move[2]||0]
  if(raw.plan!==undefined)out.plan=raw.plan
  if(raw.course!==undefined)out.course=raw.course
  if(raw.cargo!==undefined)out.cargo=raw.cargo
  if(raw.vote)out.vote={side:raw.vote.side,kind:raw.vote.kind}
  if(raw.wish)out.wish={id:raw.wish.id,job:raw.wish.job}
  if(raw.boost)out.boost=true
  if(raw.strike)out.strike=true
  if(raw.beam)out.beam=true
  if(raw.guard)out.guard=true
  if(raw.gather)out.gather=true
  if(raw.grab)out.grab=true
  if(raw.give)out.give=true
  if(raw.build)out.build=true
  if(raw.siphon)out.siphon=true
  if(raw.breakPlanet)out.breakPlanet=true
  if(raw.launch)out.launch=true
  if(raw.welcome)out.welcome=raw.welcome
  if(raw.raise)out.raise=true
  if(raw.lean)out.lean=raw.lean
  if(raw.poolLight)out.poolLight=true
  if(raw.acceptHand)out.acceptHand=true
  if(raw.dropBody)out.dropBody=true
  if(raw.deposit)out.deposit=true
  if(raw.launchSolo)out.launchSolo=true
  return out
}

export function createMatch({
  seed=1,
  sky=null,lessons=null,forever=false,atlas=false,
  planets=null,
  doctrines=['balanced','balanced'],
  kin=null,
  seat=-1,
  tape=null,
}={}){
  if(!Number.isInteger(seed))throw new RangeError('seed must be an integer')


  const paths=forever||atlas||planets?.[2]?.key==='cinder'&&planets?.[2]?.role==='contested'
  if(paths&&sky===null)sky=seed
  const total=paths?COUNT:TOTAL_FIGHTERS
  if(!Number.isInteger(seat)||seat<-1||seat>=total)throw new RangeError('seat out of range')
  const lot=lots((seed^0x2a71e9)>>>0)
  const planetSpecs=Array.isArray(planets)&&planets.length>=2
    ? planets
    : [
      {...worlds[0],role:'home',yardAt:[34,2,0]},
      {...worlds[1],role:'home',yardAt:[-34,2,0]},
    ]
  const planetStates=planetSpecs.map((spec,idx)=>buildPlanetState(spec,idx,seed))
  const arch=buildArchTable(planetStates[0],planetStates[1])
  if(paths&&planetStates.length===2)planetStates.push(buildPlanetState(middle(arch),2,seed))
  if(paths&&planetStates[2].key!=='cinder')throw RangeError('Choose the Cinder route')
  if(paths)planetStates[2].worldIndex=2
  if(atlas)while(planetStates.length<ports.length){
    const index=planetStates.length
    planetStates.push(buildPlanetState(arriveAt(arch,index),index,seed))
  }
  if(paths&&planetStates.length>3){
    checkMap(arch,planetStates)
    arch.fit(planetStates)
    for(const p of planetStates)if(p.index>=3)p.worldIndex=3
  }
  if(sky!==null)for(const p of planetStates)compass(p)
  const kinProfiles=[
    defaultKin(kin?.[0]??null),
    defaultKin(kin?.[1]??null),
  ]

  // Deal 20 named Chimeras using games/cast.mjs
  const stories=sky===null?null:roster(sky)
  const dealt=dealCast(sky??seed,total)
  const fighters=[]
  const sides=[0,1].map(sideId=>({
    id:sideId,
    name:planetStates[sideId].name,
    homePlanet:sideId,
    doctrine:doctrines[sideId]??'balanced',
    kin:kinProfiles[sideId],
    roster:[],
    pooledLight:false,
    acceptedHand:false,
    handOffered:false,
    shipsBuilt:0,
    cradlesBuilt:0,
    soloCrossings:0,
    shipCrossings:0,
    revives:0,
    bodiesHidden:0,
    lightStolenJ:0,
  }))

  for(let i=0;i<total;i++){
    const side=homeSide(i)
    const slot=homeSlot(i)
    const outpost=i>=TOTAL_FIGHTERS
    // Two members of each exploring party are already at the wells.
    const site=paths&&planetStates.length>3&&slot>=13?3+side:2
    const p=planetStates[outpost?site:side]
    const angle=(slot/SIDE_SIZE)*2*PI+side*0.4
    const lx=p.heartAt[0]+cos(angle)*14+(outpost?(side?32:-32):0)
    const lz=p.heartAt[2]+sin(angle)*14
    const ly=groundHeightAt(p,lx,lz)
    const kinP=kinProfiles[side]
    const baseMass=round(dealt[i].mass*kinP.massScale)
    const cap=FULL*kinP.chargeCapScale
    const startCharge=1.2e7
    const f={
      i,slot,side,
      name:stories?.[i]?.name??dealt[i].name,
        hero:stories?.[i]??null,uses:0,since:-1,until:0,nextGift:0,reach:0,aim:-1,contact:null,
      temper:dealt[i].temper,body:dealt[i].body,
      first:dealt[i].first,
      kin:kinP,
      mass:baseMass,
      cap,
      charge:startCharge,
      door:0,            // charge.mjs gathering door (0..1)
      armour:1.0,
      fatigue:0,
      downTime:0,
      stagger:0,         // brief knockdown stagger from downed.mjs knocked()
      state:'up',        // 'up' | 'down' | 'carried' | 'aboard'
      zone:'planet',     // 'planet' | 'space'
      planet:p.index,
      ...(paths?{fromMiddle:false}:{}),
      localPos:[lx,ly,lz],
      worldPos:[p.top[0]+lx,p.top[1]+ly,p.top[2]+lz],
      v:[0,0,0],
      face:[cos(angle),0,sin(angle)],
      u:side===0?0:1,
      u0:side===0?0:1,   // where along the way this body was at the start of the tick (for passes and catches)
      destPlanet:1-side,
      spaceLat:(slot-4.5)*4.5,
      spaceAlt:(slot%3-1)*3.5,
      crossStartedAt:-1,
      legFromPlanet:false, // true only on a leg that began by leaving a planet (a real crossing)
      launching:false,     // lifting off toward the foot of the way
      wantBeam:false,      // in the open: beam ready to fire at whoever we pass within reach
      wantStrike:false,    // in the open: a blow ready for whoever we pass within reach
      carry:{stoneKg:0,metalKg:0},
      carryingBody:-1,
      carriedBy:-1,
      shipId:-1,
      hidden:false,
      vessel:false,
      mineNode:-1,
      mineProgress:0,
      attackCd:0,
      beamCd:0,
      strikeAnim:0,      // >0 while swinging (for stage.mjs combat pose)
      _wasGrab:false,    // edge-trigger body grab/drop while allowing held mining
      guarding:false,
      guardAge:-1,       // >=0 while holding guard (for clash.mjs laws.spring)
      gathering:false,
      siphoning:false,
      breaking:false,
      idleTime:0,
      maxIdleTime:0,
      downs:0,
      timesDown:0,
      revivesGiven:0,
      revivesGot:0,
      lastActionAt:0,
    }
    fighters.push(f)
    sides[side].roster.push({
      id:i,
      name:f.name,
      job:slot<4?'build':slot<6?'gather':slot<8?'guard':'cross',
      target:null,
      wish:null,
      accepted:false,
      refusedWhy:null,
    })
  }

  // Exact initial conservation totals (strictly finite, non-negative pools!)
  let initStone=0,initMetal=0,initLight=ATOM_RESERVE_INIT
  for(const p of planetStates){
    initStone+=p.groundStoneKg+p.stockpile.stoneKg
    initMetal+=p.groundMetalKg+p.stockpile.metalKg
    initLight+=p.groundLightJ+p.heartLightJ+p.stockpile.lightJ
  }
  for(const f of fighters)initLight+=f.charge

  const s={
    seed,sky,arrows:[],
    tick:0,
    time:0,
    seat,
    planets:planetStates,
    sides,
    fighters,
    ships:[],
    motes:[],
    arch,
    // Strictly conserved finite ambient Super Atom reservoir (never negative, never prints free energy!)
    atom:{reserveJ:ATOM_RESERVE_INIT,drawnJ:0,returnedJ:0},
    wreckage:{stoneKg:0,metalKg:0},
    initial:Object.freeze({stoneKg:initStone,metalKg:initMetal,lightJ:initLight}),
    events:[],
    stepEvents:[],
    stats:{
      midAirFights:0,
      firstShipLaunchAt:-1,
      firstMidAirAt:-1,
      firstCarryHomeAt:-1,
      planetBreaks:0,
      planetBreakAttempts:0,
      planetBreaksStopped:0,
      soloCrossingsCompleted:0,
      shipCrossingsCompleted:0,
      crossingTimes:[],
      otherLegTimes:[],  // legs that did not begin by leaving a planet (turned home with a body, thrown off a broken world)
      shipBuildTimes:[],
      cradleBuildTimes:[],
      maxIdleS:0,
    },
    result:null,
    summary:'',
  }

  if(paths)s.stats.day=newDay(planetStates)
  if(paths&&planetStates.length>3)s.stats.day.routes=makeRoutes(planetStates,total)
  function discover(){
    if(!paths||planetStates.length>=ports.length)return false
    const extra=[]
    const initial={...s.initial}
    for(let i=planetStates.length;i<ports.length;i++){
      const p=buildPlanetState(arriveAt(arch,i),i,seed)
      p.worldIndex=3;compass(p)
      initial.stoneKg+=p.groundStoneKg
      initial.metalKg+=p.groundMetalKg
      initial.lightJ+=p.groundLightJ
      extra.push(p)
    }
    checkMap(arch,[...planetStates,...extra])
    const day=s.stats.day
    planetStates.push(...extra)
    arch.fit(planetStates)
    for(const f of s.fighters)if(f.zone==='space')syncWorldPos(f)
    for(const a of s.ships)if(a.zone==='space')syncShipWorldPos(a)
    for(const a of day.arks)if(a.zone==='space')arch.sample(a.u,0,0,a.worldPos)
    s.initial=Object.freeze(initial)
    if(!day.routes)day.routes=makeRoutes(planetStates,total)
    else day.routes.keys=planetStates.map(p=>p.key)
    day.dispatch=extra.map(p=>p.name).join(' and ')+(extra.length===1?' is':' are')+' in sight'
    day.since=s.time
    return true
  }
  if(stories)s.lessons=makeLessons(s,lessons)
  const gifts=stories?makeGifts(s,{step:STEP,terrain:groundHeightAt,returnToAtom,giveLight,damage:damageFighter,emit}):null
  const pilots=makePilots(s,{doctrines,seed,consts:{...CONSTS,get CORRIDOR_M(){return arch.totalM}}})
  const tapeLog=[]
  const tapeRead=tape?makeTapeReader(tape,total):null
  let lastRequest=null,lastTapeSeat=-99,lastTapeInput=null,lastMidAirAt=-99
  const hScratch=[0,0]
  // Reusable normalized player intent (zero allocation per tick!)
  const playerIt={
    move:[0,0,0],boost:false,strike:false,beam:false,guard:false,gather:false,
    mine:false,deposit:false,build:false,grabBody:-1,dropBody:false,giveTo:-1,
    launchSolo:false,boardShip:-1,launchShip:-1,siphon:false,breakPlanet:false,
    poolLight:false,acceptHand:false,target:-1,targetShip:-1,
  }

  // Keep small exchanges beside the large shared reserve over many days.
  // Subtracting the previous rounding error on the next transfer preserves
  // yields that would otherwise fall between adjacent floating point values.
  function transfer(j){
    const a=s.atom
    if(!paths||!j||j===-a.reserveJ){
      a.reserveJ+=j
      if(j&&paths)a.tail=0
      return
    }
    const net=j-(a.tail??0),next=a.reserveJ+net
    a.tail=next-a.reserveJ-net
    a.reserveJ=next
  }
  function returnToAtom(joules){
    if(joules>0){
      transfer(joules)
      s.atom.returnedJ+=joules
    }
  }

  function drawFromAtom(want){
    const got=min(max(0,want),s.atom.reserveJ)
    transfer(-got)
    s.atom.drawnJ+=got
    return got
  }

  function emit(type,data={}){
    const ev={type,tick:s.tick,t:round(s.time*100)/100,...data}
    s.stepEvents.push(ev)
    s.events.push(ev)
    if(s.events.length>2000)s.events.shift()
    return ev
  }

  function effectiveMass(f){
    let m=f.mass+f.carry.stoneKg+f.carry.metalKg
    if(f.carryingBody>=0)m+=fighters[f.carryingBody].mass
    const w=paths&&inHand(goods(s),f.i)
    if(w){
      m+=ports[w.origin].mass
      for(const i of w.unit.ids)if(i!==f.i)m+=fighters[i].mass
    }
    return m
  }

  function syncWorldPos(f){
    if(f.zone==='planet'){
      const p=s.planets[f.planet]
      f.worldPos[0]=p.top[0]+f.localPos[0]
      f.worldPos[1]=p.top[1]+f.localPos[1]
      f.worldPos[2]=p.top[2]+f.localPos[2]
    }else{
      arch.sample(f.u,f.spaceLat,f.spaceAlt,f.worldPos)
    }
  }

  function syncShipWorldPos(sh){
    if(sh.zone==='planet'){
      const p=s.planets[sh.planet]
      sh.worldPos[0]=p.top[0]+sh.localPos[0]
      sh.worldPos[1]=p.top[1]+sh.localPos[1]
      sh.worldPos[2]=p.top[2]+sh.localPos[2]
    }else{
      arch.sample(sh.u,sh.spaceLat,sh.spaceAlt,sh.worldPos)
    }
  }

  // ---- Places on the way between the worlds, read straight from the arch (never from a stale worldPos).
  const spA=[0,0,0],spB=[0,0,0],spC=[0,0,0],spD=[0,0,0]
  // Real metres between two things out in the open, each with its own place along the way, side and height.
  function spaceDist(a,b){
    arch.sample(a.u,a.spaceLat,a.spaceAlt,spA)
    arch.sample(b.u,b.spaceLat,b.spaceAlt,spB)
    return dist3(spA,spB)
  }
  // Closest two things came during this tick, each moving in a straight line from where it was (u0) to where it is (u).
  // Out here the way carries bodies kilometres a second, so a pass is caught in the tick it happens, not sampled past.
  function passGap(a,b){
    const a0=Number.isFinite(a.u0)&&abs(a.u-a.u0)<=0.002?a.u0:a.u
    const b0=Number.isFinite(b.u0)&&abs(b.u-b.u0)<=0.002?b.u0:b.u
    arch.sample(a0,a.spaceLat,a.spaceAlt,spA);arch.sample(a.u,a.spaceLat,a.spaceAlt,spB)
    arch.sample(b0,b.spaceLat??0,b.spaceAlt??0,spC);arch.sample(b.u,b.spaceLat??0,b.spaceAlt??0,spD)
    const rx=spA[0]-spC[0],ry=spA[1]-spC[1],rz=spA[2]-spC[2]
    const dx=spB[0]-spD[0]-rx,dy=spB[1]-spD[1]-ry,dz=spB[2]-spD[2]-rz
    const dd=dx*dx+dy*dy+dz*dz
    const t=dd>1e-9?clamp(-(rx*dx+ry*dy+rz*dz)/dd,0,1):0
    return hypot(rx+dx*t,ry+dy*t,rz+dz*t)
  }
  // Put a body or ship somewhere on the way without a pass being read across the jump.
  function placeOnWay(o,u){o.u=u;o.u0=u}

  function dropCarriedBody(host,offsetX=1.2){
    if(host.carryingBody<0)return null
    const held=fighters[host.carryingBody]
    host.carryingBody=-1
    if(!held)return null
    held.state='down'
    held.carriedBy=-1
    held.zone=host.zone
    held.planet=host.planet
    placeOnWay(held,host.u)
    held.spaceLat=host.spaceLat+1.5
    held.spaceAlt=host.spaceAlt
    if(host.zone==='planet'){
      const p=s.planets[host.planet]
      const lx=host.localPos[0]+offsetX,lz=host.localPos[2]
      held.localPos[0]=lx
      held.localPos[1]=max(groundHeightAt(p,lx,lz),host.localPos[1])
      held.localPos[2]=lz
    }
    syncWorldPos(held)
    return held
  }

  // Strict Red-First Rule #1: A beaten body can ONLY stand up within REVIVE_RANGE of its own
  // intact Heart or intact Cradle Ship, AND only when real light is given!
  function tryRevive(fighterId,reviverId=-1){
    return reviveHere(fighterId,reviverId,null)
  }
  // Only the physical trip back to this heart can unlock a lantern transfer.
  function reviveHere(fighterId,reviverId,lantern){
    const f=fighters[fighterId]
    if(!f||f.state!=='down')return {ok:false,why:'not-down'}
    const side=f.side,home=s.planets[s.sides[side].homePlanet]
    let anchor=null,sourceBank=null

    // Check intact own Heart on same planet
    if(f.zone==='planet'&&f.planet===home.index&&!home.broken&&home.heartAlive){
      if(dist3(f.localPos,home.heartAt)<=REVIVE_RANGE){
        anchor='heart'
        sourceBank=home
      }
    }
    // Check intact own Cradle Ship on the same planet, or out in the open within the same reach (real metres, all three ways)
    if(!anchor){
      for(let k=0;k<s.ships.length;k++){
        const sh=s.ships[k]
        if(sh.side!==side||sh.destroyed||!sh.built||!sh.hasCradle)continue
        if(sh.zone!==f.zone)continue
        const d=f.zone==='planet'
          ? (sh.planet===f.planet?dist3(f.localPos,sh.localPos):1e9)
          : spaceDist(f,sh)
        if(d<=REVIVE_RANGE){
          anchor='cradle'
          sourceBank=sh
          break
        }
      }
    }
    if(!anchor)return {ok:false,why:'far-from-heart-or-cradle'}

    // Light MUST really be given by a standing teammate!
    let giver=reviverId>=0?fighters[reviverId]:lantern
    if(giver&&(giver.side!==side||giver.state!=='up'||giver.i===f.i))giver=null
    if(!giver)return {ok:false,why:'needs-giver'}
    if(distanceHere(f,giver)>LINK)return {ok:false,why:'giver-out-of-reach'}
    if(f.downTime<REVIVE_DELAY_S&&!giver.vessel)return {ok:false,why:'just-fell'}

    const keep=shareLaws.arrive(0.85) // close teammates keep ~86% of transferred light
    const ownGive=min(giver.charge,REVIVE_LIGHT)
    let bankGive=0
    if(ownGive<REVIVE_LIGHT){
      const needMore=REVIVE_LIGHT-ownGive
      if(anchor==='heart'&&sourceBank.heartLightJ>=needMore){bankGive=needMore;sourceBank.heartLightJ-=bankGive}
      else if(anchor==='cradle'&&sourceBank.cradleLightJ>=needMore){bankGive=needMore;sourceBank.cradleLightJ-=bankGive}
    }
    const sent=ownGive+bankGive
    if(sent<REVIVE_LIGHT*0.4||ownGive<1e6){
      if(bankGive>0){if(anchor==='heart')sourceBank.heartLightJ+=bankGive;else sourceBank.cradleLightJ+=bankGive}
      return {ok:false,why:'not-enough-light-given'}
    }
    giver.charge-=ownGive
    const arrived=sent*keep
    returnToAtom(sent-arrived)
    if(!lantern)giver.revivesGiven++

    const room=max(0,f.cap-f.charge)
    const kept=min(room,arrived)
    f.charge+=kept
    returnToAtom(arrived-kept)
    f.armour=0.88
    f.fatigue=0.15
    f.state='up'
    f.downTime=0
    f.stagger=0
    f.hidden=false
    f.carriedBy=-1
    f.revivesGot++
    if(f.zone==='space'){f.crossStartedAt=s.time;f.legFromPlanet=false} // standing up out here starts a new leg
    s.sides[side].revives++
    emit('revive',{who:f.i,by:giver.i,side,anchor,joules:round(kept),at:[...f.worldPos]})
    return {ok:true,anchor,sent,arrived:kept}
  }

  // Voluntary light transfer between teammates (used for pooling light or refueling a mate).
  function distanceHere(a,b){
    if(a.zone!==b.zone)return Infinity
    if(a.zone==='space')return spaceDist(a,b)
    return a.planet===b.planet?dist3(a.localPos,b.localPos):Infinity
  }
  // An explicit gift reaches a fallen friend first. A standing friend
  // takes surplus only if nobody in reach needs to get back on their feet.
  function receiver(f,pool){
    let id=-1,best=Infinity
    for(const mate of fighters){
      if(mate===f||mate.side!==f.side||!(mate.state==='up'||(!pool&&mate.state==='down')))continue
      const d=distanceHere(f,mate)
      if(d>LINK)continue
      const score=d+(mate.state==='up'?LINK+1:0)
      if(score<best){id=mate.i;best=score}
    }
    return id
  }
  function giveLight(fromId,toId,amount,bondR=0.75){
    if(!Number.isFinite(amount)||amount<=0||!Number.isFinite(bondR)||bondR<0||bondR>1)return {ok:false}
    const a=fighters[fromId],b=fighters[toId]
    if(!a||!b||a.i===b.i||a.side!==b.side||a.state!=='up'||b.state!=='up'||distanceHere(a,b)>LINK)return {ok:false}
    const sent=min(a.charge,amount)
    if(sent<=0)return {ok:false}
    const keep=shareLaws.arrive(bondR)
    const arrived=sent*keep
    a.charge-=sent
    const room=max(0,b.cap-b.charge)
    const kept=min(room,arrived)
    b.charge+=kept
    returnToAtom(sent-kept)
    return {ok:true,sent,arrived:kept}
  }

  // Damage a fighter using clash.mjs / planet/last.law.mjs / downed.mjs laws!
  function damageFighter(target,attacker,armourDmg,hitEnergyJ,isBeam=false,incoming=null){
    if(target.state!=='up')return
    const spring=clashLaws.spring(target.guardAge)
    const brace=gifts&&attacker&&!incoming?gifts.brace(target,isBeam):1
    const guardScale=(target.guarding?(target.guardAge<=0.12?0.22:0.44):1.0)*brace
    const tiredScale=target.charge<8e6?1.15:1.0
    const reachedJ=isBeam?bodyTakes(hitEnergyJ):hitEnergyJ
    const dmg=armourDmg*guardScale*tiredScale*(paths&&goods(s)?armour(s,target):1)
    target.armour=max(0,target.armour-dmg)

    // Real momentum-conserving knockback via clash.mjs collide() on planet strikes!
    let impactJ=reachedJ
    if(attacker&&target.zone==='planet'&&(incoming||(attacker.zone==='planet'&&target.planet===attacker.planet))){
      const from=incoming??attacker.localPos
      if(gifts?.rear(target,from))target.stagger=max(.58,target.stagger)
      const dx=target.localPos[0]-from[0],dy=target.localPos[1]+(incoming?2:0)-from[1],dz=target.localPos[2]-from[2]
      const d=hypot(dx,dy,dz)
      if(d>1e-3){
        const line=[dx/d,dy/d,dz/d]
        const strikeSpd=isBeam?26:min(C*0.18,hypot(attacker.v[0],attacker.v[1],attacker.v[2])+55)
        const bA=relBody({mass:effectiveMass(attacker),v:[line[0]*strikeSpd,line[1]*strikeSpd,line[2]*strikeSpd]})
        const bB=relBody({mass:effectiveMass(target),v:target.v})
        const res=collide(bA,bB,line,spring)
        if(!isBeam)impactJ=max(reachedJ,min(1.2e7,energyOf(bA)))
        if(res.push>0){
          const vB=relVelocity(res.b)
          const k=target.guarding?0.45*brace:0.75
          target.v[0]=clamp(vB[0]*k,-120,120)
          target.v[1]=clamp(max(vB[1]*k,isBeam?3:6),-80,80)
          target.v[2]=clamp(vB[2]*k,-120,120)
        }
      }
    }

    // Knockdown stagger via downed.mjs knocked(reachedJ, armour)
    const koS=knocked(impactJ*guardScale,target.armour)
    if(koS>0)target.stagger=max(target.stagger,min(0.65,koS*0.28))

    // Interrupt planet breaking if hit!
    if(target.breaking&&target.zone==='planet'){
      const p=s.planets[target.planet]
      if(p.breaking&&p.breaking.by===target.i&&dmg>0.05){
        stopPlanetBreak(p,'interrupted',attacker?attacker.i:-1)
      }
    }
    if(target.armour<=ARMOUR_OUT){
      knockDown(target,attacker,reachedJ)
    }
  }

  function knockDown(f,by,hitEnergyJ){
    if(f.state!=='up')return
    f.state='down'
    f.downTime=0
    f.stagger=0
    f.armour=min(f.armour,ARMOUR_OUT)
    f.timesDown++
    f.guarding=false;f.guardAge=-1;f.gathering=false;f.door=0;f.siphoning=false;f.breaking=false;f.launching=false
    f.v[0]*=0.25;f.v[2]*=0.25
    // Drop any body they were carrying cleanly!
    dropCarriedBody(f,1.5)
    // Cancel any planet break they led
    if(f.zone==='planet'){
      const p=s.planets[f.planet]
      if(p.breaking&&p.breaking.by===f.i){
        stopPlanetBreak(p,'breaker-downed',by?by.i:-1)
      }
    }
    // Spill real light mote using share.mjs laws.knock (strictly conserved!)
    const spillFrac=shareLaws.knock(max(1e6,hitEnergyJ))
    const spilled=f.charge*spillFrac
    if(spilled>2e5&&s.motes.length<48){
      f.charge-=spilled
      s.motes.push({
        joules:spilled,
        zone:f.zone,
        planet:f.planet,
        localPos:[f.localPos[0]+(lot.next()-0.5)*3,max(2,f.localPos[1]),f.localPos[2]+(lot.next()-0.5)*3],
        u:f.u,
        spaceLat:f.spaceLat+(lot.next()-0.5)*4,
        spaceAlt:f.spaceAlt,
        age:0,
        from:f.i,
      })
    }
    if(by&&by.side!==f.side)by.downs++
    emit('down',{who:f.i,by:by?by.i:-1,side:f.side,zone:f.zone,planet:f.planet,u:round(f.u*100)/100,at:[...f.worldPos],energy:round(hitEnergyJ)})
  }

  function stopPlanetBreak(p,why,byId=-1){
    if(!p.breaking)return
    const br=p.breaking
    returnToAtom(br.investedJ)
    s.stats.planetBreaksStopped++
    emit('planet-break-stopped',{planet:p.index,by:byId,attacker:br.by,why,investedJ:round(br.investedJ),at:[p.top[0]+p.heartAt[0],p.top[1]+p.heartAt[1],p.top[2]+p.heartAt[2]]})
    p.breaking=null
  }

  function shatterPlanet(p){
    const br=p.breaking
    p.broken=true
    p.brokenAt=s.time
    p.heartAlive=false
    p.heartHp=0
    // Strictly conserve every remaining block and joule on the broken planet!
    if(paths)ruins(s,p)
    s.wreckage.stoneKg+=p.groundStoneKg+p.stockpile.stoneKg
    s.wreckage.metalKg+=p.groundMetalKg+p.stockpile.metalKg
    returnToAtom(p.groundLightJ+p.heartLightJ+p.stockpile.lightJ+(br?br.investedJ:0))
    p.groundStoneKg=0;p.stockpile.stoneKg=0
    p.groundMetalKg=0;p.stockpile.metalKg=0
    p.groundLightJ=0;p.heartLightJ=0;p.stockpile.lightJ=0
    for(let n=0;n<p.nodes.length;n++)p.nodes[n].mined=true

    // Real fracture direction from attacker's approach (NOT hardcoded [0,1,0]!)
    let hx=0.35,hy=0.88,hz=0.32
    const breaker=br&&br.by>=0?fighters[br.by]:null
    if(breaker){
      const dx=breaker.worldPos[0]-p.at[0],dy=breaker.worldPos[1]-p.at[1],dz=breaker.worldPos[2]-p.at[2]
      const ox=dx+breaker.face[0]*p.R*0.35,oy=dy,oz=dz+breaker.face[2]*p.R*0.35
      const l=hypot(ox,oy,oz)||1
      hx=ox/l;hy=oy/l;hz=oz/l
    }
    const hole=[hx,hy,hz],out=[-hx,-hy,-hz]
    p.crack={
      age:CRACK_WHITE,
      mend:null,
      given:0,
      by:br?br.by:-1,
      J:br?br.investedJ:PLANET_BREAK_COST,
      hole,
      out,
    }
    p.breaking=null
    s.stats.planetBreaks++
    emit('planet-broken',{planet:p.index,name:p.name,by:p.crack.by,side:br?br.side:-1,at:[...p.top],energy:PLANET_BREAK_COST})

    // Shockwave (planet/toll.mjs tollThin + tollSpeed + TOLL.guard) pushes everybody on the broken planet into space!
    for(let i=0;i<fighters.length;i++){
      const f=fighters[i]
      if(f.zone==='planet'&&f.planet===p.index&&f.state!=='aboard'){
        const dFromCenter=hypot(f.worldPos[0]-p.at[0],f.worldPos[1]-p.at[1],f.worldPos[2]-p.at[2])
        const share=tollThin(dFromCenter,p.R)
        const waveJ=TOLL.own*share*(f.guarding?TOLL.guard:1)
        const kickSpd=tollSpeed(waveJ*TOLL.speed,f.mass)
        if(f.state==='up'){
          const dmg=min(0.32,(waveJ/TOLL.life)*0.32)
          f.armour=max(ARMOUR_OUT+0.05,f.armour-dmg)
        }
        f.zone='space'
        placeOnWay(f,foot(p.index,.02))
        f.destPlanet=p.index>=2?f.side:1-p.index
        f.crossStartedAt=s.time
        f.legFromPlanet=false // thrown off, not a crossing anybody chose
        f.spaceAlt=clamp(f.spaceAlt+kickSpd*0.06,-30,40)
        syncWorldPos(f)
      }
    }
    // Launch any built ships docked on the broken planet into space; unfinished hulls become wreckage!
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.destroyed||sh.zone!=='planet'||sh.planet!==p.index)continue
      if(sh.built){
        sh.zone='space'
        placeOnWay(sh,foot(p.index,.02))
        sh.destPlanet=p.index>=2?sh.side:1-p.index
        sh.crossStartedAt=s.time
        sh.legFromPlanet=false
        sh.landing=false
        syncShipWorldPos(sh)
      }else{
        destroyShip(sh,-1,'planet-broke')
      }
    }
  }

  function destroyShip(sh,byId=-1,why='destroyed'){
    if(sh.destroyed)return
    sh.destroyed=true
    // Strict conservation of hull metal, stone, cargo, fuel, and cradle light!
    s.wreckage.metalKg+=sh.metalKg+sh.cargo.metalKg
    s.wreckage.stoneKg+=sh.stoneKg+sh.cargo.stoneKg
    returnToAtom(sh.fuelJ+sh.cradleLightJ+sh.cargo.lightJ)
    if(paths){
      scatter(s.stats.day,sh,sh.cargo,sh.fromCinder??null)
      sh.fromCinder=null
    }
    sh.metalKg=0;sh.stoneKg=0;sh.cargo.metalKg=0;sh.cargo.stoneKg=0
    sh.fuelJ=0;sh.cradleLightJ=0;sh.cargo.lightJ=0
    // Eject crew into open space or onto the planet with shock damage
    for(let c=0;c<sh.crew.length;c++){
      const f=fighters[sh.crew[c]]
      f.state='up'
      f.shipId=-1
      f.zone=sh.zone
      f.planet=sh.planet
      placeOnWay(f,sh.u)
      f.spaceLat=sh.spaceLat+(c-2)*3
      f.spaceAlt=sh.spaceAlt
      f.destPlanet=sh.destPlanet
      f.crossStartedAt=s.time
      f.legFromPlanet=false
      f.localPos[0]=sh.localPos[0]+(c-2)*3
      f.localPos[2]=sh.localPos[2]+(c%2)*3
      f.localPos[1]=sh.zone==='planet'?groundHeightAt(s.planets[sh.planet],f.localPos[0],f.localPos[2])+1:2
      syncWorldPos(f)
      damageFighter(f,byId>=0?fighters[byId]:null,0.22,6e6)
    }
    sh.crew.length=0
    emit('ship-destroyed',{ship:sh.id,side:sh.side,by:byId,why,zone:sh.zone,u:round(sh.u*100)/100,at:[...sh.worldPos],energy:1.2e7})
  }

  // Start a new ship at a planet's shipyard using REAL stockpiled stone & metal.
  function startShip(p,sideId,wantCradle){
    const needMetal=wantCradle?CRADLE_METAL_KG:SHIP_METAL_KG
    const needStone=wantCradle?CRADLE_STONE_KG:SHIP_STONE_KG
    if(p.stockpile.metalKg<needMetal||p.stockpile.stoneKg<needStone)return null
    p.stockpile.metalKg-=needMetal
    p.stockpile.stoneKg-=needStone
    if(paths)spent(s,p)
    const lx=p.yardAt[0]+(s.ships.length%3-1)*8
    const lz=p.yardAt[2]+(sideId?6:-6)
    const sh={
      id:s.ships.length,
      side:sideId,
      hasCradle:wantCradle,
      built:false,
      destroyed:false,
      workDone:0,
      workNeed:wantCradle?CRADLE_WORK_S:SHIP_WORK_S,
      progress:0,
      startedAt:s.time,
      builtAt:-1,
      metalKg:needMetal,
      stoneKg:needStone,
      hullHp:1.0,
      fuelJ:0,
      cradleLightJ:0,
      cargo:{stoneKg:0,metalKg:0,lightJ:0},
      crew:[],
      zone:'planet',
      planet:p.index,
      localPos:[lx,groundHeightAt(p,lx,lz)+1.2,lz],
      worldPos:[0,0,0],
      u:p.index===0?0:1,
      u0:p.index===0?0:1,
      destPlanet:p.index>=2?sideId:1-p.index,
      spaceLat:(s.ships.length%3-1)*12,
      spaceAlt:5+(s.ships.length%2)*6,
      crossStartedAt:-1,
      legFromPlanet:false,
      fireCd:0,
      landing:false,
      landAt:[0,0],
      lastCrossS:0,
      waitTime:0,
      landedAt:-1,
    }
    syncShipWorldPos(sh)
    s.ships.push(sh)
    emit('ship-started',{ship:sh.id,side:sideId,hasCradle:wantCradle,planet:p.index,at:[...sh.worldPos]})
    return sh
  }

  // Step one fighter's intent in the law.
  function payFlight(f,load,bill){
    if(!load||load.unit.ids.length===1){
      const paid=min(f.charge,bill)
      f.charge-=paid;returnToAtom(paid)
      return
    }
    const hands=load.unit.ids,share=bill/hands.length
    let rest=bill
    for(const i of hands){
      const mate=fighters[i],paid=min(mate.charge,share)
      mate.charge-=paid;rest-=paid;returnToAtom(paid)
    }
    for(const i of hands){
      if(rest<=0)break
      const mate=fighters[i],paid=min(mate.charge,rest)
      mate.charge-=paid;rest-=paid;returnToAtom(paid)
    }
  }
  function applyFighter(f,it,dt,load){
    // Hand holds, healing and guard are separate inputs. An empty attack
    // cannot become a gift, a boarding edge or a second load later this tick.
    if(load)it={...it,strike:false,beam:false,mine:false,build:false,grabBody:-1,
      boardShip:-1,siphon:false,breakPlanet:false,raise:false,deposit:false}
    const hands=load?load.unit.ids.length:1
    if(paths&&(f.carryingBody>=0||f.carry.metalKg>0||f.carry.stoneKg>0)&&(it.strike||it.beam)){
      it={...it,strike:false,beam:false}
    }
    f.attackCd=max(0,f.attackCd-dt)
    f.beamCd=max(0,f.beamCd-dt)
    f.strikeAnim=max(0,f.strikeAnim-dt)
    f.stagger=max(0,f.stagger-dt)
    f.guarding=false;f.gathering=false;f.siphoning=false;f.breaking=false
    f.wantBeam=false;f.wantStrike=false

    // Downed bodies fall under real gravity and rest on the ground (never standing up without light given at heart/cradle)
    if(f.state==='down'){
      f.downTime+=dt
      f.door=max(0,f.door-dt/CHARGE_SHUT)
      if(f.zone==='space'){syncWorldPos(f);return}
      if(f.zone==='planet'){
        const p=s.planets[f.planet]
        const floorY=groundHeightAt(p,f.localPos[0],f.localPos[2])
        f.v[0]*=0.92;f.v[2]*=0.92
        f.v[1]-=DOWNED_FALL*p.gravity*dt
        f.localPos[0]=f.localPos[0]+f.v[0]*dt
        f.localPos[1]=f.localPos[1]+f.v[1]*dt
        f.localPos[2]=f.localPos[2]+f.v[2]*dt
        const r=hypot(f.localPos[0],f.localPos[2])
        if(r>PLANET_PLAY_RADIUS){const k=PLANET_PLAY_RADIUS/r;f.localPos[0]*=k;f.localPos[2]*=k}
        if(f.localPos[1]<=floorY){f.localPos[1]=floorY;f.v[1]=0}
        syncWorldPos(f)
      }
      return
    }
    if(f.state==='carried'){
      f.downTime+=dt
      const host=paths&&f.carriedBy<-1?s.stats.day.arks[-2-f.carriedBy]:fighters[f.carriedBy]
      if(!host||host.state!=='up'){
        if(host&&host.carryingBody===f.i)host.carryingBody=-1
        f.state='down';f.carriedBy=-1
        return
      }
      f.zone=host.zone;f.planet=host.planet;placeOnWay(f,host.u)
      // Carried cleanly across the shoulders / beside carrier (no torso clipping!)
      f.localPos[0]=host.localPos[0]-host.face[2]*0.9
      f.localPos[1]=host.localPos[1]+2.25
      f.localPos[2]=host.localPos[2]+host.face[0]*0.9
      f.spaceLat=host.spaceLat;f.spaceAlt=host.spaceAlt+2.0
      syncWorldPos(f)
      return
    }
    if(f.state==='aboard'){
      const sh=s.ships[f.shipId]
      if(!sh||sh.destroyed){f.state='up';f.shipId=-1;return}
      f.zone=sh.zone;f.planet=sh.planet;placeOnWay(f,sh.u)
      f.localPos[0]=sh.localPos[0];f.localPos[1]=sh.localPos[1];f.localPos[2]=sh.localPos[2]
      f.worldPos[0]=sh.worldPos[0];f.worldPos[1]=sh.worldPos[1];f.worldPos[2]=sh.worldPos[2]
      f.fatigue=max(0,f.fatigue-dt*0.18) // rested aboard ship!
      if(it.launchShip===sh.id&&sh.zone==='planet'&&sh.built&&!sh.landing&&sh.fuelJ>=SHIP_MIN_LAUNCH_FUEL){
        launchShip(sh,1-sh.planet)
      }
      // Sitting in a docked ship waiting for seats is waiting, and it counts (the ship goes, or lets them out, by SHIP_WAIT_S).
      if(sh.zone==='planet'&&!sh.landing&&!sh.lifting){
        f.idleTime+=dt
        if(f.idleTime>f.maxIdleTime)f.maxIdleTime=f.idleTime
        if(f.i!==s.seat&&f.idleTime>s.stats.maxIdleS)s.stats.maxIdleS=f.idleTime
      }else{
        f.idleTime=0
      }
      return
    }

    // Guard age tracking for clash.mjs spring()
    if(it.guard){
      f.guarding=true
      f.guardAge=f.guardAge<0?0:f.guardAge+dt
    }else{
      f.guardAge=-1
    }

    // Overload burn for a single vessel holding pooled light above FULL (Requirement 5)
    // (When actively pouring into a planet break, excess light vents into the break channel instead.)
    if(f.charge>FULL&&!it.breakPlanet){
      const burn=min(f.charge-FULL,OVERLOAD_BURN_RATE*(f.charge/FULL)*dt)
      f.charge-=burn
      returnToAtom(burn)
    }

    // Voluntary surrender / accept the hand ONLY when home is actually gone AND the other side has offered it!
    if(it.acceptHand&&!s.planets[s.sides[f.side].homePlanet].heartAlive&&s.sides[1-f.side].handOffered){
      s.sides[f.side].acceptedHand=true
      emit('accept-hand',{side:f.side,by:f.i,winner:1-f.side,at:[...f.worldPos]})
      return
    }

    // Pool light freely into one teammate when home is gone
    if(it.poolLight&&it.giveTo>=0&&!s.planets[s.sides[f.side].homePlanet].heartAlive){
      const champ=fighters[it.giveTo]
      if(champ&&champ.side===f.side&&champ.state==='up'&&f.charge>1e6){
        const sent=f.charge*0.92
        const keep=shareLaws.arrive(0.78)
        const arrived=sent*keep
        f.charge-=sent
        champ.cap=max(champ.cap,champ.charge+arrived)
        champ.charge+=arrived
        champ.vessel=true
        returnToAtom(sent-arrived)
        s.sides[f.side].pooledLight=true
        emit('pool-light',{from:f.i,to:champ.i,side:f.side,arrived:round(arrived),at:[...f.worldPos]})
        f.lastActionAt=s.time
        return
      }
    }

    let didSomething=false

    // ---- SPACE MOVEMENT, RESCUE, MOTE PICKUP & MID-AIR COMBAT
    if(f.zone==='space'){
      didSomething=true
      f.door=max(0,f.door-dt/CHARGE_SHUT)
      const mEff=effectiveMass(f)
      const dir=bearing(f)
      // The way carries you toward where you are going; nobody turns round out here (planet/way-out.mjs rule 2).
      // Your own push only sets the pace: push on (or boost, or reach for a body) to hurry, pull back to drift.
      const along=abs(it.move[0])>0.1?(it.move[0]*dir>0?1:-1):0
      const hurry=(along>0||it.boost||it.grabBody!==-1)&&canHurry(f)
      const massFactor=sqrt(MASS*hands/mEff)
      const chargeFactor=0.88+0.24*min(1,f.charge/FULL)
      let rate=(1/SOLO_BASE_CROSS_S)*massFactor*chargeFactor
      if(hurry)rate*=1.3
      if(along<0)rate*=0.6
      rate=clamp(rate,RATE_DRIFT,RATE_FAST)

      // Height above the world we left, before and after this tick (the climb out of its well is paid for real).
      const fromIdx=dir===1?0:1
      arch.heights(f.u,hScratch)
      const hDep0=hScratch[fromIdx]
      arch.sample(f.u,f.spaceLat,f.spaceAlt,spA)
      const wasX=spA[0],wasY=spA[1],wasZ=spA[2]
      f.u=sail(f,dir,rate*dt)
      const vLat=clamp(it.move[2]||0,-1,1)*20,vAlt=clamp(it.move[1]||0,-1,1)*20
      f.spaceLat=clamp(f.spaceLat+vLat*dt,-50,50)
      f.spaceAlt=clamp(f.spaceAlt+vAlt*dt,-40,45)
      // A body's own velocity is what it does against the carrying way: sideways and up or down. Blows read this.
      f.v[0]=arch.right[0]*vLat;f.v[1]=vAlt;f.v[2]=arch.right[2]*vLat
      syncWorldPos(f)
      arch.heights(f.u,hScratch)
      const hDep1=hScratch[fromIdx],hArr1=hScratch[1-fromIdx]
      const wayMps=hypot(f.worldPos[0]-wasX,f.worldPos[1]-wasY,f.worldPos[2]-wasZ)/dt

      // The bill, the same way games/tour.law.mjs bills a crossing: climb out of the well we left and drag in either air
      // (stepWayCost, no discount), plus the drive that holds a lone body on the way, paid per stretch of way.
      const source=f.planet>=3?f.planet:f.fromMiddle?2:fromIdx,target=f.destPlanet
      const fromP=s.planets[source],arrP=s.planets[target]
      const a1=source>=2?max(0,height(fromP,f.worldPos)):hDep1
      const a0=source>=2?max(0,height(fromP,[wasX,wasY,wasZ])):hDep0
      const b1=target>=2?max(0,height(arrP,f.worldPos)):hArr1
      const bill=stepWayCost({
        mass:mEff,fromMedium:fromP.medium,toMedium:arrP.medium,
        heightA:a1,heightB:b1,vyA:max(0,(a1-a0)/dt),speed:wayMps,dt,
      })
      const driveJ=SOLO_CRUISE_BURN_W*(mEff/MASS)*(rate*SOLO_BASE_CROSS_S)*dt
      payFlight(f,load,bill.totalJ+driveJ)
      f.fatigue=min(0.50,f.fatigue+dt*0.011)

      // Ready to fire at (or strike) whoever we pass this tick: the pass itself is read after everybody has moved.
      f.wantBeam=!!it.beam
      f.wantStrike=!!it.strike

      // Pick up spilled motes in open space when we pass within reach of them!
      for(let m=s.motes.length-1;m>=0;m--){
        const mt=s.motes[m]
        if(mt.zone!=='space')continue
        if(f.charge<f.cap&&passGap(f,mt)<=SPACE_GRAB_RANGE){
          const got=min(mt.joules,f.cap-f.charge)
          f.charge+=got;mt.joules-=got
          if(mt.joules<=1)s.motes.splice(m,1)
        }
      }

      // Catch a downed body adrift in space as we pass it (hands open: grabBody is one body, or -2 for whoever comes first)
      if(it.grabBody!==-1&&f.carryingBody<0&&f.kin.canCarry){
        let target=null,best=SPACE_GRAB_RANGE
        for(let j=0;j<fighters.length;j++){
          const o=fighters[j]
          if(o.i===f.i||o.state!=='down'||o.zone!=='space')continue
          if(it.grabBody>=0&&o.i!==it.grabBody)continue
          const gap=passGap(f,o)
          if(gap<=best){best=gap;target=o}
        }
        if(target){
          f.carryingBody=target.i
          target.state='carried'
          target.carriedBy=f.i
          target.hidden=false
          // Rescuing a teammate: turn for home. Turning round ends this crossing; the way back is its own leg.
          const homeIdx=s.sides[f.side].homePlanet
          if(target.side===f.side&&!s.planets[homeIdx].broken&&f.destPlanet!==homeIdx){
            f.destPlanet=homeIdx
            f.crossStartedAt=s.time
            f.legFromPlanet=false
            emit('turned-home',{who:f.i,side:f.side,carrying:target.i,u:round(f.u*100)/100,at:[...f.worldPos]})
          }
          emit('body-grabbed',{by:f.i,body:target.i,friendly:target.side===f.side,zone:'space',at:[...f.worldPos]})
        }
      }
      // A reachable friend has first call on the same hand. A debris catch
      // uses the whole segment we just flew so a fast pass still works.
      if(paths&&it.grabBody===-2&&recover(s,f,emit,passGap)){
        f.wantBeam=false;f.wantStrike=false
      }
      // Revive a mate at a Cradle Ship in space!
      if(it.giveTo>=0&&!it.poolLight){
        const mate=fighters[it.giveTo]
        if(mate&&mate.side===f.side&&mate.zone==='space'&&spaceDist(f,mate)<=LINK){
          if(mate.state==='down')tryRevive(mate.i,f.i)
          else if(mate.state==='up')giveLight(f.i,mate.i,STREAM*dt)
        }
      }
      if(it.dropBody&&f.carryingBody>=0){
        const held=dropCarriedBody(f,0)
        if(held&&held.side===f.side)tryRevive(held.i,f.i)
      }

      // Touchdown on destination planet: the way ends 38 m over its heart, and from there you come down under its weight.
      const arrived=reached(f)
      if(arrived){
        const dest=s.planets[f.destPlanet]
        const crossS=f.crossStartedAt>=0?s.time-f.crossStartedAt:SOLO_BASE_CROSS_S
        const real=f.legFromPlanet
        if(real){
          s.stats.soloCrossingsCompleted++
          s.stats.crossingTimes.push(round(crossS*10)/10)
        }else{
          s.stats.otherLegTimes.push(round(crossS*10)/10)
        }
        f.legFromPlanet=false
        if(!dest.broken){
          f.zone='planet'
          f.planet=dest.index
          // Same place as the last point of the way, now measured from the planet's top: no jump.
          f.localPos[0]=f.worldPos[0]-dest.top[0]
          f.localPos[1]=max(groundHeightAt(dest,f.worldPos[0]-dest.top[0],f.worldPos[2]-dest.top[2]),f.worldPos[1]-dest.top[1])
          f.localPos[2]=f.worldPos[2]-dest.top[2]
          f.v[0]=0;f.v[1]=0;f.v[2]=0
          syncWorldPos(f)
          if(f.carryingBody>=0){
            const held=fighters[f.carryingBody]
            held.zone='planet';held.planet=dest.index
            held.localPos[0]=f.localPos[0];held.localPos[1]=f.localPos[1]+2.2;held.localPos[2]=f.localPos[2]
            syncWorldPos(held)
          }
          emit(real?'landed-solo':'came-down',{who:f.i,side:f.side,planet:dest.index,seconds:round(crossS*10)/10,chargeLeft:round(f.charge),at:[...f.worldPos]})
        }else{
          // Nothing left to land on: ride the way back. That is a new leg, not a crossing anybody began from a planet.
          f.destPlanet=f.destPlanet>=2?f.side:1-f.destPlanet
          f.crossStartedAt=s.time
        }
      }
      f.lastActionAt=s.time
      return
    }

    // ---- ON PLANET: 3D FLIGHT, REAL GRAVITY, REAL VOXEL TERRAIN, ATMOSPHERE CEILING
    const p=s.planets[f.planet]
    const mEff=effectiveMass(f)
    const giftsOn=!!(gifts&&f.hero&&f.stagger<=0&&!f.launching)
    if(giftsOn&&it.guard&&f.hero.id==='scheherazade'&&s.tick%15===0&&gifts.share(f))didSomething=true
    const cover=paths&&goods(s)?exposure(s,f,groundHeightAt,dt,cost=>payFlight(f,load,cost)):1
    const speedScale=cover*pace(s,f)*sqrt(f.mass*hands/mEff)*(giftsOn?gifts.movement(f,it.move,it.boost):1)
    const moveLen=hypot(it.move[0],it.move[1],it.move[2])
    const floorY=groundHeightAt(p,f.localPos[0],f.localPos[2])
    const airborne=f.localPos[1]>floorY+0.45

    // Lift-off: fly in a straight line to the foot of the way and step onto it there (no jump).
    // A blow, running low, or pulling down (the seat's own no) ends it.
    if(f.launching&&(f.stagger>0||f.charge<SOLO_LAUNCH_MIN*0.85||(!paths&&f.planet>1)||(f.i===s.seat&&it.move[1]<-0.5)))f.launching=false
    if(f.launching){
      arch.sample(foot(f.planet),f.spaceLat,f.spaceAlt,spA)
      const dx=spA[0]-p.top[0]-f.localPos[0],dy=spA[1]-p.top[1]-f.localPos[1],dz=spA[2]-p.top[2]-f.localPos[2]
      const d=hypot(dx,dy,dz)
      const spd=f.kin.airSpeed*0.44*speedScale
      if(d<=max(4,spd*dt)){
        enterWay(f)
        return
      }
      const k=min(1,dt*6) // speeds up smoothly, never snaps
      f.v[0]+=(dx/d*spd-f.v[0])*k;f.v[1]+=(dy/d*spd-f.v[1])*k;f.v[2]+=(dz/d*spd-f.v[2])*k
      const climb=stepWayCost({mass:mEff,fromMedium:p.medium,toMedium:p.medium,heightA:max(0,f.localPos[1]),vyA:max(0,f.v[1]),speed:spd,dt})
      payFlight(f,load,climb.totalJ+1.4e5*dt)
      f.localPos[0]+=f.v[0]*dt;f.localPos[1]+=f.v[1]*dt;f.localPos[2]+=f.v[2]*dt
      const fl=groundHeightAt(p,f.localPos[0],f.localPos[2])
      if(f.localPos[1]<fl)f.localPos[1]=fl
      if(hypot(dx,dz)>0.5){f.face[0]=dx/hypot(dx,dz);f.face[1]=0;f.face[2]=dz/hypot(dx,dz)}
      syncWorldPos(f)
      f.idleTime=0;f.lastActionAt=s.time
      return
    }
    if(f.stagger<=0&&moveLen>0.05){
      const boosting=it.boost&&f.charge>1e6
      const baseSpd=(boosting?f.kin.airSpeed*0.44:f.kin.groundSpeed)*speedScale*(1-0.25*f.fatigue)
      const horizLen=hypot(it.move[0],it.move[2])
      if(horizLen>0.04){
        const nx=it.move[0]/horizLen,nz=it.move[2]/horizLen
        const hSpd=baseSpd*min(1,horizLen)
        f.v[0]+=(nx*hSpd-f.v[0])*min(1,dt*10)
        f.v[2]+=(nz*hSpd-f.v[2])*min(1,dt*10)
        if(giftsOn&&f.hero.id==='monkey'&&s.tick<f.until){
          const da=atan2(nz,nx)-atan2(f.face[2],f.face[0])
          const turn=clamp(atan2(sin(da),cos(da)),-9*dt,9*dt)/gifts.inertia(f)
          const heading=atan2(f.face[2],f.face[0])+turn
          f.face[0]=cos(heading);f.face[2]=sin(heading)
        }else{f.face[0]=nx;f.face[1]=0;f.face[2]=nz}
      }else{
        f.v[0]*=0.86;f.v[2]*=0.86
      }
      // Real vertical flight (Space / KeyC / PS5 rise & drop)!
      if(f.kin.canFly&&abs(it.move[1])>0.05){
        const vSpd=(boosting?f.kin.airSpeed*0.38:f.kin.groundSpeed*0.85)*speedScale
        const wantVy=it.move[1]*vSpd
        f.v[1]+=(wantVy-f.v[1])*min(1,dt*9)
        if(it.move[1]>0&&f.charge>1e5){
          const climbBill=stepWayCost({mass:mEff,fromMedium:p.medium,toMedium:p.medium,heightA:max(0,f.localPos[1]),vyA:max(0,f.v[1]),speed:hypot(f.v[0],f.v[1],f.v[2]),dt})
          const paid=min(f.charge,climbBill.totalJ)
          f.charge-=paid;returnToAtom(paid)
        }
      }else if(airborne){
        f.v[1]-=p.medium.fallG*dt
      }else{
        f.v[1]=0
      }
      if(boosting){
        const bCost=min(f.charge,1.4e5*dt)
        f.charge-=bCost;returnToAtom(bCost)
      }
      didSomething=true
    }else{
      const drag=max(0.75,1-p.medium.dragAt(max(0,f.localPos[1]))*120*dt)
      f.v[0]*=drag;f.v[2]*=drag
      if(airborne)f.v[1]-=p.medium.fallG*dt
      else f.v[1]=0
    }

    // Integrate 3D position against real voxel terrain & round planetary cap (420 m radius!)
    f.localPos[0]+=f.v[0]*dt
    f.localPos[1]+=f.v[1]*dt
    f.localPos[2]+=f.v[2]*dt
    const rad=hypot(f.localPos[0],f.localPos[2])
    if(rad>PLANET_PLAY_RADIUS){
      const k=PLANET_PLAY_RADIUS/rad
      f.localPos[0]*=k;f.localPos[2]*=k
    }
    const newFloor=groundHeightAt(p,f.localPos[0],f.localPos[2])
    if(f.localPos[1]<newFloor){
      f.localPos[1]=newFloor
      if(f.v[1]<0)f.v[1]=0
    }
    // Climbing past the real layers.mjs atmosphere edge (p.air * LAYER.out) with light enough to cross starts the lift-off.
    const ceiling=p.air*LAYER.out
    if(f.localPos[1]>=ceiling&&f.kin.canFly&&f.charge>=SOLO_LAUNCH_MIN&&(paths||f.planet<=1))f.launching=true
    if(f.localPos[1]>ceiling)f.localPos[1]=ceiling
    syncWorldPos(f)

    // Pick up nearby spilled light motes automatically!
    for(let m=s.motes.length-1;m>=0;m--){
      const mt=s.motes[m]
      if(mt.zone!=='planet'||mt.planet!==f.planet)continue
      if(dist3(f.localPos,mt.localPos)<=TOUCH&&f.charge<f.cap){
        const got=min(mt.joules,f.cap-f.charge)
        f.charge+=got;mt.joules-=got
        if(mt.joules<=1)s.motes.splice(m,1)
        didSomething=true
      }
    }

    // Gather light via charge.mjs door (drawn strictly from finite s.atom.reserveJ, NEVER conjured!)
    if(it.gather&&f.charge<f.cap&&s.atom.reserveJ>0){
      const wide=1-(1-CHARGE_MOVING)*min(1,moveLen)
      f.door=f.door>wide?max(wide,f.door-dt/CHARGE_SHUT):min(wide,f.door+dt/CHARGE_WAKE)
      const want=min(f.cap-f.charge,INTAKE*PLANET_GATHER_SCALE*f.door*dt*(paths&&goods(s)?spring(s,f):1))
      const got=drawFromAtom(want)
      if(got>0){
        f.charge+=got
        f.fatigue=max(0,f.fatigue-dt*0.07)
        f.gathering=true
        didSomething=true
      }
    }else{
      f.door=max(0,f.door-dt/CHARGE_SHUT)
    }

    // Mine a real block of stone, metal, or light crystal from the planet's voxel grid!
    if(paths&&(it.mine||it.grabBody===-2)&&recover(s,f,emit)){
      it={...it,mine:false,grabBody:-1,deposit:false}
      didSomething=true
    }
    if(it.mine&&it.target>=0){
      const nd=p.nodes[it.target]
      if(nd&&!nd.mined&&dist3(f.localPos,nd.localPos)<=7.5){
        if(f.mineNode!==nd.id){f.mineNode=nd.id;f.mineProgress=0}
        f.mineProgress+=dt*f.kin.gatherRate
        didSomething=true
        if(f.mineProgress>=MINE_TIME_S){
          nd.mined=true
          if(paths&&p.index===2)tagMine(s.stats.day,f.i,nd)
          // Remove block from real voxel grid so what is taken is missing afterwards (and updates rendered mesh!)
          p.grid.set(nd.gx,nd.gy,nd.gz,0)
          p.dirty.add(nd.idx)
          if(nd.kind==='stone'){
            p.groundStoneKg-=nd.stoneKg
            f.carry.stoneKg+=nd.stoneKg
          }else if(nd.kind==='metal'){
            p.groundMetalKg-=nd.metalKg
            f.carry.metalKg+=nd.metalKg
          }else if(nd.kind==='light'){
            p.groundLightJ-=nd.lightJ
            const room=max(0,f.cap-f.charge)
            const kept=min(room,nd.lightJ)
            f.charge+=kept
            const rem=nd.lightJ-kept
            if(rem>0){
              if(p.owner===f.side)p.stockpile.lightJ+=rem
              else returnToAtom(rem)
            }
            if(p.owner!==f.side)s.sides[f.side].lightStolenJ+=kept
            f.fatigue=max(0,f.fatigue-0.35)
          }
          f.mineNode=-1;f.mineProgress=0
          emit('mined',{by:f.i,planet:p.index,kind:nd.kind,mat:nd.mat&7,gx:nd.gx,gy:nd.gy,gz:nd.gz,at:[p.top[0]+nd.localPos[0],p.top[1]+nd.localPos[1],p.top[2]+nd.localPos[2]]})
        }
      }
    }

    // Deposit carried stone/metal into the planet's shipyard stockpile
    if(it.deposit&&(f.carry.stoneKg>0||f.carry.metalKg>0)&&dist3(f.localPos,p.yardAt)<=11){
      emit('delivered',{by:f.i,side:f.side,planet:p.index,stoneKg:f.carry.stoneKg,metalKg:f.carry.metalKg,at:[...f.worldPos]})
      p.stockpile.stoneKg+=f.carry.stoneKg
      p.stockpile.metalKg+=f.carry.metalKg
      if(paths){
        const day=s.stats.day
        receive(s,p,f.side,day.source[f.i],f.i,emit)
        day.source[f.i]=null
      }
      f.carry.stoneKg=0;f.carry.metalKg=0
      didSomething=true
    }

    // Build a ship (or cradle ship) at the shipyard!
    if(it.build&&f.kin.canBuild&&p.owner===f.side&&dist3(f.localPos,p.yardAt)<=12){
      let sh=null
      for(let k=0;k<s.ships.length;k++){
        const q=s.ships[k]
        if(q.side===f.side&&!q.destroyed&&!q.built&&q.zone==='planet'&&q.planet===p.index){sh=q;break}
      }
      if(!sh){
        const wantCradle=wantsCradle(s,f.side,p)
        // Pay the whole bill for the ordered hull before laying its keel.
        if(!wantCradle||(p.stockpile.metalKg>=CRADLE_METAL_KG&&p.stockpile.stoneKg>=CRADLE_STONE_KG)){
          sh=startShip(p,f.side,wantCradle)
        }
      }
      if(sh){
        sh.workDone+=dt*f.kin.buildRate
        sh.progress=min(1,sh.workDone/sh.workNeed)
        const fullTank=sh.hasCradle?CRADLE_FUEL_J:SHIP_FUEL_J
        if(giftsOn&&f.hero.id==='nemo')gifts.feed(f,sh,fullTank-sh.fuelJ)
        const fuelNeed=fullTank-sh.fuelJ
        if(fuelNeed>0){
          const takeStock=min(fuelNeed,p.stockpile.lightJ,6e6*dt)
          p.stockpile.lightJ-=takeStock;sh.fuelJ+=takeStock
          const stillNeed=fuelNeed-takeStock
          if(stillNeed>0&&p.heartLightJ>4e7){
            const takeHeart=min(stillNeed,p.heartLightJ-4e7,4e6*dt)
            p.heartLightJ-=takeHeart;sh.fuelJ+=takeHeart
          }
        }
        if(sh.hasCradle&&sh.cradleLightJ<REVIVE_LIGHT*2&&p.heartLightJ>5e7){
          const cTake=min(REVIVE_LIGHT*2-sh.cradleLightJ,p.heartLightJ-5e7,3e6*dt)
          p.heartLightJ-=cTake;sh.cradleLightJ+=cTake
        }
        if(sh.workDone>=sh.workNeed&&sh.fuelJ>=SHIP_MIN_LAUNCH_FUEL){
          sh.built=true
          sh.builtAt=s.time
          const buildS=round((sh.builtAt-sh.startedAt)*10)/10
          s.sides[f.side].shipsBuilt++
          if(sh.hasCradle){s.sides[f.side].cradlesBuilt++;s.stats.cradleBuildTimes.push(buildS)}
          else s.stats.shipBuildTimes.push(buildS)
          emit('ship-built',{ship:sh.id,by:f.i,side:f.side,hasCradle:sh.hasCradle,seconds:buildS,planet:p.index,at:[...sh.worldPos]})
        }
        didSomething=true
      }
    }

    // Grab a downed body (friend to rescue, or enemy to carry away & hide!)
    if(it.grabBody>=0&&f.carryingBody<0&&f.kin.canCarry){
      const target=fighters[it.grabBody]
      if(target&&target.state==='down'&&target.zone==='planet'&&target.planet===f.planet&&dist3(f.localPos,target.localPos)<=CARRY_GRAB_RANGE){
        f.carryingBody=target.i
        target.state='carried'
        target.carriedBy=f.i
        target.hidden=false
        emit('body-grabbed',{by:f.i,body:target.i,friendly:target.side===f.side,planet:f.planet,at:[...f.worldPos]})
        didSomething=true
      }
    }

    // Drop a carried body (at heart/cradle to revive, or > 310 m away to genuinely hide outside 300 m glow!)
    if(it.dropBody&&f.carryingBody>=0){
      const held=dropCarriedBody(f,1.0)
      if(held){
        if(held.side!==f.side){
          const foeHome=s.planets[s.sides[held.side].homePlanet]
          const distFromFoeHeart=held.planet===foeHome.index?dist3(held.localPos,foeHome.heartAt):999
          if(distFromFoeHeart>=HIDE_MIN_DIST){
            held.hidden=true
            s.sides[f.side].bodiesHidden++
            emit('body-hidden',{by:f.i,body:held.i,planet:f.planet,at:[...held.worldPos]})
          }
        }else{
          const res=tryRevive(held.i,f.i)
          if(res.ok&&s.stats.firstCarryHomeAt<0)s.stats.firstCarryHomeAt=s.time
        }
      }
      didSomething=true
    }

    // Give light directly to revive a downed mate at heart/cradle or recharge a mate
    if(it.giveTo>=0&&!it.poolLight){
      const mate=fighters[it.giveTo]
      if(mate&&mate.side===f.side&&mate.zone==='planet'&&mate.planet===f.planet&&dist3(f.localPos,mate.localPos)<=LINK){
        if(mate.state==='down'){
          tryRevive(mate.i,f.i)
        }else if(mate.state==='up'){
          giveLight(f.i,mate.i,STREAM*dt)
        }
        didSomething=true
      }
    }

    // Board a built friendly ship (cleanly handles carried body — no dangling carryingBody!)
    if(it.boardShip>=0){
      const sh=s.ships[it.boardShip]
      if(sh&&sh.side===f.side&&!sh.destroyed&&sh.built&&!sh.lifting&&!sh.landing&&sh.zone==='planet'&&sh.planet===f.planet&&sh.crew.length<SHIP_SEATS&&dist3(f.localPos,sh.localPos)<=12){
        // If carrying a downed mate, settle them beside the ship (and revive immediately if it's a Cradle Ship!)
        if(f.carryingBody>=0){
          const held=dropCarriedBody(f,1.0)
          if(held&&held.side===f.side&&sh.hasCradle){
            const res=tryRevive(held.i,f.i)
            if(res.ok&&s.stats.firstCarryHomeAt<0)s.stats.firstCarryHomeAt=s.time
          }
        }
        // Load carried stone/metal into ship cargo room!
        const roomKg=max(0,SHIP_CARGO_KG-sh.cargo.stoneKg-sh.cargo.metalKg)
        const mvMetal=min(roomKg,f.carry.metalKg);sh.cargo.metalKg+=mvMetal;f.carry.metalKg-=mvMetal
        const mvStone=min(roomKg-mvMetal,f.carry.stoneKg);sh.cargo.stoneKg+=mvStone;f.carry.stoneKg-=mvStone
        if(paths)putAboard(s.stats.day,f,sh,mvMetal,mvStone)
        sh.crew.push(f.i)
        f.state='aboard'
        f.shipId=sh.id
        f.launching=false
        didSomething=true
        return
      }
    }

    // Launch solo crossing: lift off toward the foot of the way (it rises 38 m over our own heart), then the way takes us.
    if(it.launchSolo&&f.kin.canFly&&f.charge>=SOLO_LAUNCH_MIN&&(paths||f.planet<=1)&&!f.launching){
      f.launching=true
      emit('lift-off',{who:f.i,side:f.side,from:f.planet,charge:round(f.charge),at:[...f.worldPos]})
      didSomething=true
    }

    // Siphon / attack enemy Heart (taking their light makes you stronger for real!)
    if(it.siphon&&p.owner!==f.side&&p.heartAlive&&!p.broken&&dist3(f.localPos,p.heartAt)<=22){
      const work=min(f.charge,7e5*dt)
      f.charge-=work;returnToAtom(work)
      const wall=paths&&works(s,p.index,'wall'),scale=wall?0.5:1
      const capLeft=max(0,1.2e7*dt*scale-(p._tickSiphon??0))
      const taken=min(p.heartLightJ,HEART_SIPHON_RATE*dt*scale,capLeft)
      p._tickSiphon=(p._tickSiphon??0)+taken
      p.heartLightJ-=taken
      const arrived=taken*0.85
      returnToAtom(taken-arrived)
      const room=max(0,f.cap-f.charge)
      const kept=min(room,arrived)
      f.charge+=kept
      const extra=arrived-kept
      if(extra>0){
        let myShip=null
        for(let k=0;k<s.ships.length;k++){
          const sh=s.ships[k]
          if(sh.side===f.side&&!sh.destroyed&&sh.zone==='planet'&&sh.planet===p.index){myShip=sh;break}
        }
        if(myShip)myShip.cargo.lightJ+=extra
        else returnToAtom(extra)
      }
      s.sides[f.side].lightStolenJ+=kept
      f.fatigue=max(0,f.fatigue-dt*0.12)
      const dmgCap=p.heartLightJ>0?0.017*dt:0.026*dt
      const dmgLeft=max(0,dmgCap*scale-(p._tickHeartDmg??0))
      const dHp=min(HEART_DAMAGE_RATE*dt*scale,dmgLeft)
      if(wall&&(dHp>0||taken>0)&&wall.tick!==s.tick){wall.tick=s.tick;serve(wall,1)}
      p._tickHeartDmg=(p._tickHeartDmg??0)+dHp
      p.heartHp=max(0,p.heartHp-dHp)
      f.siphoning=true
      didSomething=true
      if(p.heartHp<=0){
        p.heartAlive=false
        emit('heart-dark',{planet:p.index,name:p.name,by:f.i,side:f.side,at:[p.top[0]+p.heartAt[0],p.top[1]+p.heartAt[1],p.top[2]+p.heartAt[2]],energy:1.5e7})
      }
    }

    // Channel a Planet Break (REAL light only — ZERO free energy from atom! Needs 140 MJ from fighters & ships!)
    if(it.breakPlanet&&p.owner!==f.side&&!p.broken&&dist3(f.localPos,p.heartAt)<=24){
      const wantPour=BREAK_POUR_RATE*dt
      let pour=min(f.charge,wantPour)
      f.charge-=pour
      if(pour<wantPour){
        for(let k=0;k<s.ships.length&&pour<wantPour;k++){
          const sh=s.ships[k]
          if(sh.side!==f.side||sh.destroyed||sh.zone!=='planet'||sh.planet!==p.index)continue
          if(sh.cargo.lightJ>0){
            const extra=min(sh.cargo.lightJ,wantPour-pour)
            sh.cargo.lightJ-=extra;pour+=extra
          }
          if(pour<wantPour&&sh.fuelJ>0){
            const extra=min(sh.fuelJ,wantPour-pour)
            sh.fuelJ-=extra;pour+=extra
          }
        }
      }
      if(pour>0){
        if(!p.breaking){
          p.breaking={by:f.i,side:f.side,elapsed:0,warn:BREAK_WARN_S,investedJ:0,dryFor:0}
          s.stats.planetBreakAttempts++
          emit('planet-break-warn',{planet:p.index,name:p.name,by:f.i,side:f.side,warnSeconds:BREAK_WARN_S,at:[p.top[0]+p.heartAt[0],p.top[1]+p.heartAt[1],p.top[2]+p.heartAt[2]]})
        }
        if(p.breaking.side===f.side){
          p.breaking.investedJ+=pour
          p.breaking.dryFor=0
          p.breaking._pouredThisTick=true
          f.breaking=true
          didSomething=true
        }else{
          // Opposing side already breaking; return unspent pour back to fighter!
          f.charge+=pour
        }
      }
    }

    // Combat on planet
    if(f.guarding)didSomething=true
    if(f.stagger<=0&&it.target>=0&&!(paths&&(f.carryingBody>=0||f.carry.metalKg||f.carry.stoneKg))){
      const o=fighters[it.target]
      if(o&&o.side!==f.side&&o.state==='up'&&o.zone==='planet'&&o.planet===f.planet){
        const d=dist3(f.localPos,o.localPos)
        if(it.beam&&f.beamCd<=0&&giftsOn&&f.hero.id==='robin'&&gifts.arrow(f,o)){
          f.beamCd=BEAM_CD;didSomething=true
        }else if(it.beam&&f.beamCd<=0&&f.charge>=BEAM_COST&&d<=BEAM_REACH){
          f.charge-=BEAM_COST;returnToAtom(BEAM_COST);f.beamCd=BEAM_CD
          const dmg=f.vessel?0.14:0.10
          damageFighter(o,f,dmg,BEAM_COST,true)
          emit('beam',{by:f.i,to:o.i,zone:'planet',planet:f.planet,energy:BEAM_COST,from:[...f.worldPos],toPos:[...o.worldPos],at:[...o.worldPos]})
          didSomething=true
        }else if(it.strike&&f.attackCd<=0&&d<=17){
          const iron=giftsOn&&f.hero.id==='monkey'&&gifts.staff(f,o,d)
          if(iron||d<=STRIKE_REACH){
            if(giftsOn&&f.hero.id==='count')gifts.toll(f,o)
            f.attackCd=STRIKE_CD*(iron?gifts.inertia(f):1);f.strikeAnim=0.22
            const dmg=(f.vessel?0.075:0.050)*(1-0.25*f.fatigue)
            damageFighter(o,f,dmg,3.8e6,false)
            emit('hit',{by:f.i,to:o.i,zone:'planet',planet:f.planet,at:[...o.worldPos],energy:3.8e6})
            didSomething=true
          }
        }
      }
    }

    if(didSomething){
      f.idleTime=0
      f.lastActionAt=s.time
    }else{
      f.idleTime+=dt
      if(f.idleTime>f.maxIdleTime)f.maxIdleTime=f.idleTime
      if(f.i!==s.seat&&f.idleTime>s.stats.maxIdleS)s.stats.maxIdleS=f.idleTime
    }
  }

  // A ship lifts off from its dock toward the foot of the way and steps onto it there (stepShips): no jump.
  function launchShip(sh,destPlanet){
    if(sh.zone!=='planet'||sh.lifting||sh.landing||(!paths&&sh.planet>1))return
    sh.lifting=true
    sh.destPlanet=where(s,sh,destPlanet)
    sh.waitTime=0
    sh.landedAt=-1
    s.sides[sh.side].shipCrossings++
    if(s.stats.firstShipLaunchAt<0)s.stats.firstShipLaunchAt=s.time
    emit('launch-ship',{ship:sh.id,side:sh.side,hasCradle:sh.hasCradle,crew:sh.crew.length,from:sh.planet,to:sh.destPlanet,at:[...sh.worldPos],energy:6e6})
  }

  // A ship that has come off the way glides down to its landing place, then its crew steps out rested.
  function touchDown(sh,dest){
    sh.landedAt=s.time
    if(dest.owner===sh.side){
      dest.stockpile.stoneKg+=sh.cargo.stoneKg
      dest.stockpile.metalKg+=sh.cargo.metalKg
      dest.stockpile.lightJ+=sh.cargo.lightJ
      if(paths)unload(s,dest,sh,emit)
      sh.cargo.stoneKg=0;sh.cargo.metalKg=0;sh.cargo.lightJ=0
    }else if(sh.cargo.lightJ>0&&sh.fuelJ<SHIP_FUEL_J){
      // Stolen light in the hold becomes the fuel home.
      const mv=min(sh.cargo.lightJ,SHIP_FUEL_J-sh.fuelJ)
      sh.cargo.lightJ-=mv;sh.fuelJ+=mv
    }
    for(let c=0;c<sh.crew.length;c++){
      const f=fighters[sh.crew[c]]
      f.state='up';f.shipId=-1;f.zone='planet';f.planet=dest.index
      f.localPos[0]=sh.localPos[0]+cos(c*1.05)*5
      f.localPos[2]=sh.localPos[2]+sin(c*1.05)*5
      f.localPos[1]=groundHeightAt(dest,f.localPos[0],f.localPos[2])
      f.fatigue=0 // arrived rested!
      f.idleTime=0
      syncWorldPos(f)
    }
    const landedCount=sh.crew.length
    sh.crew.length=0
    sh.waitTime=0
    emit('landed-ship',{ship:sh.id,side:sh.side,hasCradle:sh.hasCradle,crew:landedCount,planet:dest.index,seconds:round(sh.lastCrossS*10)/10,at:[...sh.worldPos]})
  }

  // Everybody in a docked ship gets out (it cannot go, or it waited long enough with nobody else coming).
  function letOut(sh,dest){
    for(let c=0;c<sh.crew.length;c++){
      const f=fighters[sh.crew[c]]
      f.state='up';f.shipId=-1;f.zone='planet';f.planet=dest.index
      f.localPos[0]=sh.localPos[0]+cos(c*1.05)*5
      f.localPos[2]=sh.localPos[2]+sin(c*1.05)*5
      f.localPos[1]=groundHeightAt(dest,f.localPos[0],f.localPos[2])
      f.idleTime=0
      syncWorldPos(f)
    }
    if(sh.crew.length)emit('crew-out',{ship:sh.id,side:sh.side,crew:sh.crew.length,why:'no-fuel',at:[...sh.worldPos]})
    sh.crew.length=0
    sh.waitTime=0
  }

  // A flyer steps onto the way at its foot over the home heart: a real crossing begins here.
  function enterWay(f){
    const from=f.planet,destIdx=where(s,f,1-from)
    f.zone='space'
    placeOnWay(f,foot(from))
    if(paths)f.fromMiddle=from===2
    f.destPlanet=destIdx
    if(s.stats.day?.routes)s.stats.day.routes.aim[f.i]=-1
    f.crossStartedAt=s.time
    f.legFromPlanet=true
    f.launching=false
    s.sides[f.side].soloCrossings++
    syncWorldPos(f)
    emit('launch-solo',{who:f.i,side:f.side,from,to:destIdx,charge:round(f.charge),at:[...f.worldPos]})
    f.idleTime=0
    f.lastActionAt=s.time
  }

  function stepShips(dt){
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.destroyed||!sh.built)continue
      if(sh.zone==='planet'){
        const p=s.planets[sh.planet]
        // Lifting off: straight to the foot of the way at 30 m/s, paid from fuel, then onto the way.
        if(sh.lifting){
          const footU=foot(sh.planet)
          arch.sample(footU,sh.spaceLat,sh.spaceAlt,spA)
          const dx=spA[0]-p.top[0]-sh.localPos[0],dy=spA[1]-p.top[1]-sh.localPos[1],dz=spA[2]-p.top[2]-sh.localPos[2]
          const d=hypot(dx,dy,dz),spd=30
          const burn=min(sh.fuelJ,SHIP_CRUISE_BURN_W*dt)
          sh.fuelJ-=burn;returnToAtom(burn)
          if(d<=max(4,spd*dt)){
            sh.zone='space'
            placeOnWay(sh,footU)
            sh.lifting=false
            sh.legFromPlanet=true
            sh.crossStartedAt=s.time
          }else{
            sh.localPos[0]+=dx/d*spd*dt;sh.localPos[1]+=dy/d*spd*dt;sh.localPos[2]+=dz/d*spd*dt
          }
          syncShipWorldPos(sh)
          continue
        }
        // Landing: glide from the end of the way down to the landing place at 16 m/s.
        if(sh.landing){
          const gx=sh.landAt[0],gz=sh.landAt[1],gy=groundHeightAt(p,gx,gz)+1.2
          const dx=gx-sh.localPos[0],dy=gy-sh.localPos[1],dz=gz-sh.localPos[2]
          const d=hypot(dx,dy,dz),spd=16
          if(d<=max(0.5,spd*dt)){
            sh.localPos[0]=gx;sh.localPos[1]=gy;sh.localPos[2]=gz
            sh.landing=false
            syncShipWorldPos(sh)
            touchDown(sh,p)
          }else{
            sh.localPos[0]+=dx/d*spd*dt;sh.localPos[1]+=dy/d*spd*dt;sh.localPos[2]+=dz/d*spd*dt
            syncShipWorldPos(sh)
          }
          continue
        }
        // Refuel docked ship when on its own planet with stockpile or heart reserve!
        if(p.owner===sh.side&&!p.broken){
          const fuelNeed=(sh.hasCradle?CRADLE_FUEL_J:SHIP_FUEL_J)-sh.fuelJ
          if(fuelNeed>0){
            const takeStock=min(fuelNeed,p.stockpile.lightJ,5e6*dt)
            p.stockpile.lightJ-=takeStock;sh.fuelJ+=takeStock
            const rem=fuelNeed-takeStock
            if(rem>0&&p.heartLightJ>4e7){
              const takeH=min(rem,p.heartLightJ-4e7,3e6*dt)
              p.heartLightJ-=takeH;sh.fuelJ+=takeH
            }
          }
          // Unload any cargo brought home into the home shipyard stockpile!
          if(sh.cargo.stoneKg>0||sh.cargo.metalKg>0||sh.cargo.lightJ>0){
            p.stockpile.stoneKg+=sh.cargo.stoneKg
            p.stockpile.metalKg+=sh.cargo.metalKg
            p.stockpile.lightJ+=sh.cargo.lightJ
            if(paths)unload(s,p,sh,emit)
            sh.cargo.stoneKg=0;sh.cargo.metalKg=0;sh.cargo.lightJ=0
          }
        }
        if(sh.crew.length>0)sh.waitTime+=dt
        // A full ship can leave early. After SHIP_WAIT_S the crew departs even with empty seats.
        // nobody sits in a docked ship longer than that. If it cannot go (fuel short), they get out and do something else.
        const home=s.planets[s.sides[sh.side].homePlanet]
        const homeAlive=!home.broken&&home.heartAlive
        if(sh.fuelJ>=SHIP_MIN_LAUNCH_FUEL&&sh.crew.length>0){
          const fullCrew=sh.crew.length>=SHIP_SEATS
          const timedOut=sh.waitTime>=SHIP_WAIT_S
          const evac=!homeAlive&&sh.waitTime>=5
          if(fullCrew||timedOut||evac){
            launchShip(sh,1-sh.planet)
          }
        }else if(sh.crew.length>0&&sh.waitTime>=SHIP_WAIT_S){
          letOut(sh,p)
        }else if(p.owner!==sh.side&&!sh.hasCradle&&sh.crew.length===0&&sh.landedAt>=0&&s.time-sh.landedAt>28&&homeAlive&&sh.fuelJ>=SHIP_MIN_LAUNCH_FUEL*0.75){
          // Unoccupied non-cradle transport returns home automatically to pick up the next wave & deliver cargo!
          launchShip(sh,s.sides[sh.side].homePlanet)
        }
        continue
      }

      // In space: ride the way across in 44..66 s (inside 35-70 s), paying real ship fuel. Nothing out here slows a ship
      // below drifting; fights are passes, read in stepMeetings after everybody has moved.
      sh.fireCd=max(0,(sh.fireCd??0)-dt)
      const baseMass=sh.metalKg+sh.stoneKg
      let crewMass=0
      for(let c=0;c<sh.crew.length;c++)crewMass+=fighters[sh.crew[c]].mass
      const totalMass=baseMass+sh.cargo.metalKg+sh.cargo.stoneKg+crewMass
      const baseS=sh.hasCradle?CRADLE_BASE_CROSS_S:SHIP_BASE_CROSS_S
      const massFactor=sqrt(baseMass/max(baseMass,totalMass,1))
      const rate=clamp((1/baseS)*massFactor,max(RATE_DRIFT,1/66),1/44)
      const dir=bearing(sh)

      sh.u=sail(sh,dir,rate*dt)
      const burn=min(sh.fuelJ,SHIP_CRUISE_BURN_W*dt)
      sh.fuelJ-=burn;returnToAtom(burn)
      syncShipWorldPos(sh)

      // Arrival: come off the way where it ends, 38 m over the heart, and glide down to land (stepShips, landing).
      const arrived=reached(sh)
      if(arrived){
        const dest=s.planets[sh.destPlanet]
        const crossS=sh.crossStartedAt>=0?s.time-sh.crossStartedAt:baseS
        if(sh.legFromPlanet){
          s.stats.shipCrossingsCompleted++
          s.stats.crossingTimes.push(round(crossS*10)/10)
        }else{
          s.stats.otherLegTimes.push(round(crossS*10)/10)
        }
        sh.legFromPlanet=false
        if(!dest.broken){
          sh.zone='planet'
          sh.planet=dest.index
          sh.lastCrossS=crossS
          sh.localPos[0]=sh.worldPos[0]-dest.top[0]
          sh.localPos[1]=sh.worldPos[1]-dest.top[1]
          sh.localPos[2]=sh.worldPos[2]-dest.top[2]
          const a=(sh.id*1.9)%(2*PI)
          if(!sh.landAt)sh.landAt=[0,0]
          sh.landAt[0]=cos(a)*34;sh.landAt[1]=sin(a)*34
          sh.landing=true
          syncShipWorldPos(sh)
        }else{
          // Destination broken: ride the way back (a new leg) as a nomad ship.
          sh.destPlanet=sh.destPlanet>=2?sh.side:1-sh.destPlanet
          sh.crossStartedAt=s.time
        }
      }
    }
  }

  // ---- Meetings in the open. Two things pass each other at kilometres a second; whoever is ready fires or strikes
  // when the pass comes within reach (BEAM_REACH, STRIKE_REACH, the same reach as on the ground). Only a blow that
  // lands counts as a fight halfway, and only out on the way (not in the first or last tenth of it).
  function foughtOnWay(u,at,data){
    if(u<0.1||u>0.9)return
    if(s.time-lastMidAirAt<=12)return
    lastMidAirAt=s.time
    s.stats.midAirFights++
    if(s.stats.firstMidAirAt<0)s.stats.firstMidAirAt=s.time
    emit('mid-air-clash',{...data,u:round(u*100)/100,at:[...at],energy:8e6})
  }

  function hitShip(sh,byF,hull,energy,from){
    sh.hullHp=max(0,sh.hullHp-hull)
    emit('ship-hit',{by:byF?byF.i:-1,ship:sh.id,hullHp:round(sh.hullHp*100)/100,u:round(sh.u*100)/100,from:from?[...from]:undefined,toPos:[...sh.worldPos],at:[...sh.worldPos],energy})
    if(sh.hullHp<=0)destroyShip(sh,byF?byF.i:-1,'intercepted')
  }

  function stepMeetings(){
    // Flyers who are ready
    for(let i=0;i<fighters.length;i++){
      const f=fighters[i]
      if(f.state!=='up'||f.zone!=='space'||(!f.wantBeam&&!f.wantStrike))continue
      for(let j=0;j<fighters.length;j++){
        const o=fighters[j]
        if(o.side===f.side||o.state!=='up'||o.zone!=='space')continue
        const gap=passGap(f,o)
        if(f.wantBeam&&f.beamCd<=0&&f.charge>=BEAM_COST&&gap<=BEAM_REACH){
          f.charge-=BEAM_COST;returnToAtom(BEAM_COST);f.beamCd=BEAM_CD
          damageFighter(o,f,f.vessel?0.14:0.10,BEAM_COST,true)
          emit('beam',{by:f.i,to:o.i,zone:'space',u:round(f.u*100)/100,energy:BEAM_COST,from:[...f.worldPos],toPos:[...o.worldPos],at:[...o.worldPos]})
          foughtOnWay(f.u,o.worldPos,{by:f.i,to:o.i})
        }else if(f.wantStrike&&f.attackCd<=0&&gap<=STRIKE_REACH){
          f.attackCd=STRIKE_CD;f.strikeAnim=0.22
          damageFighter(o,f,(f.vessel?0.075:0.050)*(1-0.25*f.fatigue),3.8e6,false)
          emit('hit',{by:f.i,to:o.i,zone:'space',u:round(f.u*100)/100,at:[...o.worldPos],energy:3.8e6})
          foughtOnWay(f.u,o.worldPos,{by:f.i,to:o.i})
        }
        if(f.state!=='up')break
      }
      if(f.state!=='up')continue
      for(let k=0;k<s.ships.length;k++){
        const sh=s.ships[k]
        if(sh.side===f.side||sh.destroyed||sh.zone!=='space')continue
        const gap=passGap(f,sh)
        if(f.wantBeam&&f.beamCd<=0&&f.charge>=BEAM_COST&&gap<=BEAM_REACH){
          f.charge-=BEAM_COST;returnToAtom(BEAM_COST);f.beamCd=BEAM_CD
          foughtOnWay(f.u,sh.worldPos,{by:f.i,ship:sh.id})
          hitShip(sh,f,0.14,BEAM_COST,f.worldPos)
        }else if(f.wantStrike&&f.attackCd<=0&&gap<=STRIKE_REACH){
          f.attackCd=STRIKE_CD;f.strikeAnim=0.22
          foughtOnWay(f.u,sh.worldPos,{by:f.i,ship:sh.id})
          hitShip(sh,f,0.068,3.5e6,null)
        }
      }
    }
    // Crewed ships fire their light (paid from fuel) at enemy flyers and ships they pass
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.destroyed||sh.zone!=='space'||sh.crew.length===0||(sh.fireCd??0)>0||sh.fuelJ<BEAM_COST)continue
      let fired=false
      for(let j=0;j<fighters.length&&!fired;j++){
        const o=fighters[j]
        if(o.side===sh.side||o.state!=='up'||o.zone!=='space')continue
        if(passGap(sh,o)<=BEAM_REACH){
          sh.fuelJ-=BEAM_COST;returnToAtom(BEAM_COST);sh.fireCd=BEAM_CD
          damageFighter(o,null,0.10,BEAM_COST,true)
          emit('beam',{by:-1,ship:sh.id,side:sh.side,to:o.i,zone:'space',from:[...sh.worldPos],toPos:[...o.worldPos],at:[...o.worldPos],energy:BEAM_COST})
          foughtOnWay(sh.u,o.worldPos,{ship:sh.id,to:o.i})
          fired=true
        }
      }
      for(let q=0;q<s.ships.length&&!fired;q++){
        const osh=s.ships[q]
        if(osh===sh||osh.destroyed||osh.side===sh.side||osh.zone!=='space')continue
        if(passGap(sh,osh)<=BEAM_REACH){
          sh.fuelJ-=BEAM_COST;returnToAtom(BEAM_COST);sh.fireCd=BEAM_CD
          foughtOnWay(sh.u,osh.worldPos,{shipA:sh.id,shipB:osh.id})
          hitShip(osh,null,0.14,BEAM_COST,sh.worldPos)
          fired=true
        }
      }
    }
  }

  function stepPlanetsAndMotes(dt){
    for(let idx=0;idx<s.planets.length;idx++){
      const p=s.planets[idx]
      // Advance fracture wedges via planet/crack.mjs, but HOLD shattered (age < APART-0.5) so a broken planet
      // never silently heals on screen while still broken in the law! (Regrowth only happens afterwards!)
      if(p.crack&&p.crack.age<CRACK_APART-0.5){
        crackTick(p.crack,dt)
        if(p.crack.age>=CRACK_APART-0.5){
          p.crack.age=CRACK_APART-0.5
          p.crack.mend=null
        }
      }
      if(p.breaking){
        const br=p.breaking
        if(br._pouredThisTick){
          br._pouredThisTick=false
          br.dryFor=0
          br.elapsed+=dt
          if(br.elapsed>=br.warn&&br.investedJ>=PLANET_BREAK_COST){
            shatterPlanet(p)
          }
        }else{
          br.dryFor+=dt
          if(br.dryFor>=0.45){
            stopPlanetBreak(p,'channel-lost',-1)
          }
        }
      }
    }
    // Age spilled motes; expired motes return honestly to the Super Atom!
    for(let m=s.motes.length-1;m>=0;m--){
      const mt=s.motes[m]
      mt.age+=dt
      if(mt.age>24){
        returnToAtom(mt.joules)
        s.motes.splice(m,1)
      }
    }
  }

  function sideStatus(sideId){
    const home=s.planets[s.sides[sideId].homePlanet]
    let up=0,aboard=0,down=0
    for(let i=0;i<fighters.length;i++){
      const f=fighters[i]
      if(f.side!==sideId)continue
      if(f.state==='up')up++
      else if(f.state==='aboard')aboard++
      else down++
    }
    let cradleAlive=false
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.side===sideId&&!sh.destroyed&&sh.built&&sh.hasCradle){cradleAlive=true;break}
    }
    const heartAlive=!home.broken&&home.heartAlive
    const canRevive=(heartAlive||cradleAlive)&&up>0
    return {up,aboard,standing:up+aboard,down,canRevive,heartAlive,cradleAlive}
  }

  // All the light a side really holds right now: its fighters, its own heart and yard (if the planet stands), its ships.
  function sideLightJ(sideId){
    let J=0
    for(let i=0;i<fighters.length;i++)if(fighters[i].side===sideId)J+=fighters[i].charge
    if(paths)J+=s.stats.day.watch?.[sideId]?.charge??0
    const home=s.planets[s.sides[sideId].homePlanet]
    if(!home.broken)J+=home.heartLightJ+home.stockpile.lightJ
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.side===sideId&&!sh.destroyed)J+=sh.fuelJ+sh.cradleLightJ+sh.cargo.lightJ
    }
    return J
  }

  // The stronger side holds out its hand once the other side's home is dark and it has twice as many standing.
  // Only then can the other side take it (applyFighter, acceptHand). The offer is an event everybody sees.
  function offerHands(){
    for(let w=0;w<2;w++){
      const sw=s.sides[w],foe=s.sides[1-w]
      if(sw.handOffered||foe.acceptedHand)continue
      const foeHome=s.planets[foe.homePlanet]
      if(foeHome.heartAlive&&!foeHome.broken)continue
      const me=sideStatus(w),them=sideStatus(1-w)
      if(them.standing>0&&me.standing>=2*them.standing){
        sw.handOffered=true
        emit('offer-hand',{side:w,to:1-w,standing:[me.standing,them.standing]})
      }
    }
  }

  function buildSummaryLine(winner,reason,st0,st1){
    const winName=winner>=0?s.sides[winner].name:'Both homes'
    const loseId=winner>=0?1-winner:-1
    const loseName=loseId>=0?s.sides[loseId].name:''
    const parts=[]
    if(reason==='accepted-hand'){
      parts.push(`With home gone, ${loseName} took ${winName}'s hand`)
    }else if(s.stats.planetBreaks>0){
      let brokenName=loseName
      for(let e=0;e<s.events.length;e++)if(s.events[e].type==='planet-broken'){brokenName=s.events[e].name;break}
      parts.push(`${brokenName} broke and ${winName} prevailed`)
    }else if(reason==='time-dusk'){
      const mj=id=>round(sideLightJ(id)/1e6)
      if(winner>=0){
        parts.push(`${winName} held more light at dusk (${mj(winner)} MJ against ${mj(loseId)} MJ)`)
      }else{
        parts.push(`Dusk was too close to call (${mj(0)} MJ against ${mj(1)} MJ, within 1%)`)
      }
    }else if(winner>=0){
      const loseHome=s.planets[s.sides[loseId].homePlanet]
      parts.push(loseHome.heartAlive?`${winName} put down the last of ${loseName}`:`${winName} took ${loseName}'s heart`)
    }else{
      parts.push('Both homes fell together')
    }
    if(s.stats.midAirFights>0)parts.push(`after ${s.stats.midAirFights===1?'a clash':s.stats.midAirFights+' clashes'} halfway`)
    const totalRevives=s.sides[0].revives+s.sides[1].revives
    if(totalRevives>0)parts.push(`${totalRevives} revival${totalRevives===1?'':'s'}`)
    return parts.join(', ')+'.'
  }

  function checkEnd(){
    const st0=sideStatus(0),st1=sideStatus(1)
    let winner=-1,reason=''

    if(s.sides[0].acceptedHand){winner=1;reason='accepted-hand'}
    else if(s.sides[1].acceptedHand){winner=0;reason='accepted-hand'}
    else if(st0.standing===0&&st1.standing===0){
      winner=st0.heartAlive&&!st1.heartAlive?0:st1.heartAlive&&!st0.heartAlive?1:-1
      reason='mutual-fall'
    }else if(st0.standing===0){
      // Nobody standing on side 0 -> nobody left and nobody can give light to stand anyone up!
      winner=1;reason=st0.heartAlive?'none-left':'no-home-no-one-left'
    }else if(st1.standing===0){
      winner=0;reason=st1.heartAlive?'none-left':'no-home-no-one-left'
    }else if(s.time>=MAX_MATCH_S){
      // Dusk at 12 minutes with both sides still standing: the side holding more real light wins (fighters, heart,
      // yard and ships, every joule counted in audit()). Taking their light is what tips it. Never fakes 'accepted-hand'.
      const l0=sideLightJ(0),l1=sideLightJ(1)
      winner=abs(l0-l1)<=0.01*max(l0,l1,1)?-1:(l0>l1?0:1)
      reason='time-dusk'
    }

    if(reason){
      s.summary=buildSummaryLine(winner,reason,st0,st1)
      s.result=Object.freeze({
        winner,
        reason,
        time:round(s.time*100)/100,
        tick:s.tick,
        summary:s.summary,
        standing:[st0.standing,st1.standing],
        midAirFights:s.stats.midAirFights,
        planetBreaks:s.stats.planetBreaks,
        revives:[s.sides[0].revives,s.sides[1].revives],
      })
      emit('end',{winner,reason,summary:s.summary})
    }
  }

  // Exact conservation audit (Red-first #2): verifies zero metal, stone, or light came from nowhere,
  // and that every energy reservoir (including s.atom.reserveJ) is strictly non-negative!
  function audit(){
    let stoneKg=s.wreckage.stoneKg,metalKg=s.wreckage.metalKg,lightJ=s.atom.reserveJ
    let minPoolJ=s.atom.reserveJ
    if(paths&&s.stats.day.quays){
      const built=workMass(s)
      stoneKg+=built.stoneKg;metalKg+=built.metalKg
    }
    if(paths)for(const a of s.stats.day.arks){
      stoneKg+=a.stoneKg;metalKg+=a.metalKg;lightJ+=a.charge
      minPoolJ=min(minPoolJ,a.charge)
    }
    if(paths&&s.stats.day.watch)for(const g of s.stats.day.watch){
      metalKg+=g.metalKg;stoneKg+=g.stoneKg;lightJ+=g.charge+g.emberJ
      minPoolJ=min(minPoolJ,g.charge,g.emberJ)
    }
    for(const p of s.planets){
      stoneKg+=p.groundStoneKg+p.stockpile.stoneKg
      metalKg+=p.groundMetalKg+p.stockpile.metalKg
      lightJ+=p.groundLightJ+p.heartLightJ+p.stockpile.lightJ+(p.breaking?p.breaking.investedJ:0)
      if(p.heartLightJ<minPoolJ)minPoolJ=p.heartLightJ
      if(p.groundLightJ<minPoolJ)minPoolJ=p.groundLightJ
      if(p.stockpile.lightJ<minPoolJ)minPoolJ=p.stockpile.lightJ
    }
    for(const f of fighters){
      stoneKg+=f.carry.stoneKg
      metalKg+=f.carry.metalKg
      lightJ+=f.charge
      if(f.charge<minPoolJ)minPoolJ=f.charge
    }
    for(const sh of s.ships){
      stoneKg+=sh.stoneKg+sh.cargo.stoneKg
      metalKg+=sh.metalKg+sh.cargo.metalKg
      lightJ+=sh.fuelJ+sh.cradleLightJ+sh.cargo.lightJ
      if(sh.fuelJ<minPoolJ)minPoolJ=sh.fuelJ
      if(sh.cradleLightJ<minPoolJ)minPoolJ=sh.cradleLightJ
      if(sh.cargo.lightJ<minPoolJ)minPoolJ=sh.cargo.lightJ
    }
    for(const a of s.arrows){lightJ+=a.energy;minPoolJ=min(minPoolJ,a.energy)}
    for(const mt of s.motes){
      lightJ+=mt.joules
      if(mt.joules<minPoolJ)minPoolJ=mt.joules
    }
    return {
      ...(goods(s)?{treasureErrKg:weightError(goods(s))}:{}),
      stoneErrKg:abs(stoneKg-s.initial.stoneKg),
      metalErrKg:abs(metalKg-s.initial.metalKg),
      lightErrJ:abs(lightJ-s.initial.lightJ),
      minPoolJ,
      stoneKg,metalKg,lightJ,
      initial:s.initial,
    }
  }

  // Deterministic 32-bit state hash for bit-for-bit replay verification.
  function stateHash(){
    let h=0x811c9dc5
    const mix=v=>{h=Math.imul(h^(v|0),0x01000193)>>>0}
    mix(s.tick)
    for(let i=0;i<fighters.length;i++){
      const f=fighters[i]
      mix(round(f.worldPos[0]*10));mix(round(f.worldPos[1]*10));mix(round(f.worldPos[2]*10))
      mix(round(f.charge/100));mix(round(f.armour*1000));mix(f.state.charCodeAt(0));mix(f.planet)
    }
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      mix(round(sh.worldPos[0]*10));mix(round(sh.hullHp*1000));mix(round(sh.fuelJ/100))
    }
    for(let p=0;p<s.planets.length;p++){
      const pl=s.planets[p]
      mix(round(pl.heartHp*1000));mix(round(pl.heartLightJ/100));mix(pl.broken?1:0)
    }
    if(stories){
      mix(s.sky)
      for(const f of fighters)if(f.hero){mix(f.uses);mix(f.until);mix(f.nextGift);mix(f.aim)}
      for(const a of s.arrows){mix(a.by);mix(a.to);mix(a.t);for(const x of [...a.at,...a.v])mix(round(x*1000))}
    }
    if(paths){fingerprint(s,mix);countSquare(s,mix);countVisits(s,mix);countRoutes(s,mix)}
    mix(round(s.atom.reserveJ/100))
    return h>>>0
  }

  // Seam for two-minds: suggest an order into a side's roster list.
  // The pilot still decides themselves whether to accept it!
  function suggestOrder(sideId,fighterId,wish){
    const side=s.sides[sideId]
    if(!side)return {ok:false,why:'no-side'}
    const entry=side.roster.find(r=>r.id===fighterId)
    if(!entry)return {ok:false,why:'no-fighter'}
    entry.wish=wish?{job:wish.job,target:wish.target??null,at:s.time}:null
    const f=fighters[fighterId]
    if(!entry.wish){entry.accepted=false;entry.refusedWhy=null;return {ok:true,accepted:false,why:null}}
    const ev=evaluateWish(s,f,entry.wish,{...CONSTS,CORRIDOR_M:arch.totalM})
    entry.accepted=ev.accepted;entry.refusedWhy=ev.why
    if(ev.accepted){entry.job=entry.wish.job;entry.target=entry.wish.target}
    return {ok:true,accepted:ev.accepted,why:ev.why}
  }

  // Convert a raw player input object into a clean fighter intent (reuses playerIt, zero allocation!).
  function normalizePlayerInput(f,raw){
    const it=playerIt
    it.move[0]=0;it.move[1]=0;it.move[2]=0
    it.boost=false;it.strike=false;it.beam=false;it.guard=false;it.gather=false
    it.mine=false;it.deposit=false;it.build=false;it.grabBody=-1;it.dropBody=false;it.giveTo=-1
    it.launchSolo=false;it.boardShip=-1;it.launchShip=-1;it.siphon=false;it.breakPlanet=false
    it.raise=false;it.lean=0;it.give=false;it.poolLight=false;it.acceptHand=false;it.target=-1;it.targetShip=-1
    if(!raw||typeof raw!=='object')return it
    if(Array.isArray(raw.move)&&raw.move.length===3){
      it.move[0]=clamp(Number(raw.move[0])||0,-1,1)
      it.move[1]=clamp(Number(raw.move[1])||0,-1,1)
      it.move[2]=clamp(Number(raw.move[2])||0,-1,1)
    }
    it.boost=!!raw.boost;it.strike=!!raw.strike;it.beam=!!raw.beam;it.guard=!!raw.guard
    it.gather=!!raw.gather;it.siphon=!!raw.siphon;it.breakPlanet=!!raw.breakPlanet
    it.raise=raw.raise===true;it.lean=raw.lean||0;it.give=!!raw.give;it.poolLight=!!raw.poolLight;it.acceptHand=!!raw.acceptHand
    it.launchSolo=!!raw.launchSolo;it.dropBody=!!raw.dropBody;it.build=!!raw.build
    it.deposit=!!raw.deposit

    const grabEdge=!!raw.grab&&!f._wasGrab
    f._wasGrab=!!raw.grab

    if(f.zone==='planet'){
      const p=s.planets[f.planet]
      if(raw.grab){
        if(grabEdge&&f.carryingBody>=0){it.dropBody=true}
        else if(f.carryingBody<0){
          let bodyId=-1
          if(grabEdge){
            for(let j=0;j<fighters.length;j++){
              const o=fighters[j]
              if(o.state==='down'&&o.zone==='planet'&&o.planet===f.planet&&dist3(f.localPos,o.localPos)<=CARRY_GRAB_RANGE){bodyId=o.i;break}
            }
          }
          if(bodyId>=0)it.grabBody=bodyId
          else{
            if(paths)it.grabBody=-2
            let nodeId=-1
            for(let n=0;n<p.nodes.length;n++){
              const nd=p.nodes[n]
              if(!nd.mined&&dist3(f.localPos,nd.localPos)<=7.5){nodeId=nd.id;break}
            }
            if(nodeId>=0){it.mine=true;it.target=nodeId}
            else if(f.carry.stoneKg>0||f.carry.metalKg>0)it.deposit=true
          }
        }
      }
      if(raw.give)it.giveTo=receiver(f,it.poolLight)
      if(raw.launch){
        let shipId=-1
        for(let k=0;k<s.ships.length;k++){
          const q=s.ships[k]
          if(q.side===f.side&&!q.destroyed&&q.built&&!q.lifting&&!q.landing&&q.zone==='planet'&&q.planet===f.planet&&q.crew.length<SHIP_SEATS&&dist3(f.localPos,q.localPos)<=12){shipId=q.id;break}
        }
        if(f.state==='aboard')it.launchShip=f.shipId
        else if(chosenRoute(s,f)>=0&&f.kin.canFly)it.launchSolo=true
        else if(shipId>=0)it.boardShip=shipId
        else it.launchSolo=true
      }
      if(it.strike||it.beam){
        let best=-1,bd=1e9
        for(let j=0;j<fighters.length;j++){
          const o=fighters[j]
          if(o.side===f.side||o.state!=='up'||o.zone!=='planet'||o.planet!==f.planet)continue
          const d=dist3(f.localPos,o.localPos);if(d<bd){bd=d;best=j}
        }
        it.target=best
      }
    }else{
      // In the open: tap to let go of a body you carry; hold to catch whatever body you pass within reach.
      if(grabEdge&&f.carryingBody>=0)it.dropBody=true
      else if(raw.grab&&f.carryingBody<0)it.grabBody=-2
      if(raw.give)it.giveTo=receiver(f,it.poolLight)
      if(it.strike||it.beam){
        let best=-1,bd=1e9
        for(let j=0;j<fighters.length;j++){
          const o=fighters[j]
          if(o.side===f.side||o.state!=='up'||o.zone!=='space')continue
          const du=abs(f.u-o.u);if(du<bd){bd=du;best=j}
        }
        it.target=best
        let bestS=-1,bdS=1e9
        for(let k=0;k<s.ships.length;k++){
          const sh=s.ships[k]
          if(sh.side===f.side||sh.destroyed||sh.zone!=='space')continue
          const du=abs(f.u-sh.u);if(du<bdS){bdS=du;bestS=k}
        }
        it.targetShip=bestS
      }
    }
    return it
  }

  const crewOf=i=>fighters[i]?.side
  function step(playerInput=null){
    if(s.result)return s.result
    if(!tapeRead&&playerInput)checkInput(playerInput.seat??s.seat,playerInput,total,crewOf)
    s.stepEvents.length=0
    s.tick++
    s.time=s.tick*STEP
    for(let p=0;p<s.planets.length;p++){s.planets[p]._tickSiphon=0;s.planets[p]._tickHeartDmg=0}

    // Handle tape replay or record player presses compactly with ZERO JSON.stringify per tick!
    let activeInput=null
    if(tapeRead){
      const rec=tapeRead(s.tick)
      s.seat=rec.seat
      activeInput=rec.input
      if(paths&&activeInput!==lastRequest)checkInput(s.seat,activeInput,total,crewOf)
    }else if(s.seat>=0||lastTapeSeat>=0||playerInput?.seat!==undefined||lastTapeInput?.vote||playerInput?.vote){
      if(playerInput?.seat!==undefined)s.seat=playerInput.seat
      const curIn=s.seat>=0||playerInput?.vote?playerInput:null
      if(s.seat!==lastTapeSeat||!sameRawInput(curIn,lastTapeInput)){
        lastTapeSeat=s.seat
        lastTapeInput=copyRawInput(curIn)
        tapeLog.push([s.tick,s.seat,lastTapeInput])
      }
      activeInput=lastTapeInput
    }

    // A route is a single press on the pilot's tape. Keep the hull we
    // paid for, even when the next launch will have a different purpose.
    if(activeInput?.plan!==undefined&&s.seat>=0){
      const f=fighters[s.seat],side=s.sides[f.side],next=strategies[activeInput.plan]
      if(side.doctrine!==next&&f.state==='up'&&f.zone==='planet'&&!f.launching&&
         f.planet===side.homePlanet&&s.planets[f.planet].heartAlive){
        side.doctrine=next
        emit('crew-plan',{by:f.i,side:f.side,plan:activeInput.plan})
        if(s.tick!==1&&s.tick%15!==0)pilots.assignSideJobs(f.side)
      }
    }
    // A request is an edge. Even if it was the last press on tape, a
    // refusal must be allowed to stand without asking 120 times a second.
    if(activeInput?.wish&&activeInput!==lastRequest){
      const f=fighters[s.seat],{id,job}=activeInput.wish,t=fighters[id]
      if(f?.state==='up'&&t.state==='up'&&t.zone==='planet'&&t.planet===t.side&&t.side===f.side){
        const reply=suggestOrder(f.side,id,job==='auto'?null:{job})
        if(!reply.accepted&&reply.why)suggestOrder(f.side,id,null)
        emit('crew-wish',{by:f.i,to:id,job,accepted:reply.accepted,why:reply.why})
      }
    }
    if(paths&&s.seat>=0)keepVoice(s)
    if(paths&&activeInput?.vote&&activeInput!==lastRequest)answer(s,s.seat,activeInput.vote,emit)
    if(paths&&activeInput?.grab&&activeInput!==lastRequest)requestLift(s,fighters[s.seat],emit)
    if(paths&&activeInput?.cargo&&activeInput!==lastRequest)cargoKey(s,fighters[s.seat],activeInput.cargo,groundHeightAt,emit)
    if(paths&&activeInput?.course!==undefined&&activeInput!==lastRequest)choose(s,fighters[s.seat],activeInput.course,emit)
    if(paths&&activeInput?.welcome&&activeInput!==lastRequest)reply(s,s.seat,activeInput.welcome,emit,returnToAtom)
    lastRequest=activeInput
    const mem=pilots.step(s.seat)
    const hauls=paths&&goods(s)
    if(hauls)assembleLoads(s,groundHeightAt,emit)
    // Where everybody was along the way when this tick began (passes and catches are read between u0 and u).
    for(let i=0;i<fighters.length;i++)fighters[i].u0=fighters[i].u
    for(let k=0;k<s.ships.length;k++)s.ships[k].u0=s.ships[k].u
    for(let i=0;i<fighters.length;i++){
      const f=fighters[i]
      const load=hauls&&inHand(hauls,i)
      if(load&&load.unit.ids[0]!==i)continue
      const it=i===s.seat?normalizePlayerInput(f,activeInput):
        (hauls&&planFor(s,f,groundHeightAt,SOLO_LAUNCH_MIN))||mem[i].intent
      if(paths&&!load&&it.raise)lend(s,f,it,emit)
      applyFighter(f,it,STEP,load)
      if(load&&load.unit?.ids)align(s,load,groundHeightAt,syncWorldPos)
    }
    if(s.arrows.length)gifts.fly()
    stepShips(STEP)
    stepMeetings()
    stepPlanetsAndMotes(STEP)
    offerHands()
    if(paths){
      passTime(s,emit)
      night(s,emit,drawFromAtom,returnToAtom)
      assemble(s,emit,drawFromAtom)
      const day=s.stats.day
      if(day.fall.length)settle(day,s.planets,STEP,groundHeightAt,DOWNED_FALL)
      flyLanterns(s,STEP,emit,returnToAtom,(i,a)=>reviveHere(i,-1,a),drawFromAtom)
      clearSignals(s)
      if(hauls)finishLoads(s,STEP,groundHeightAt,syncWorldPos,emit)
    }
    else checkEnd()
    if(paths&&s.stats.day.welcome)for(const e of s.stepEvents){
      if(e.type!=='guest-joined'&&e.type!=='guest-returned')continue
      pilots.mem[e.who].nextDecide=s.tick+1
      pilots.assignSideJobs(0);pilots.assignSideJobs(1)
    }
    if(stories)s.lessons.observe()
    return s.result
  }

  function run(seconds,inputFn=null){
    const ticks=max(0,round(seconds/STEP))
    for(let k=0;k<ticks&&!s.result;k++){
      step(inputFn?inputFn(s.tick,s):null)
    }
    return s.result
  }

  // Requirement 7: Afterwards, any broken planet grows back as a new one with a scar and one line of history.
  function regrowBroken(){
    const line=s.summary||buildSummaryLine(s.result?.winner??-1,s.result?.reason??'ended',sideStatus(0),sideStatus(1))
    return s.planets.map(p=>p.broken?regrowPlanet(p,line,seed):p.spec)
  }

  return {
    s,
    step,
    run,
    suggestOrder,
    tryRevive,
    giveLight,
    drawFromAtom,
    audit,
    stateHash,
    regrowBroken,
    discover,
    summaryLine:()=>s.summary,
    book:stories?makeBook({s,lot,pilots,stateHash,audit,
      last:()=>({lastMidAirAt,lastTapeSeat,lastTapeInput}),
      recallLast(data){
        lastMidAirAt=data.lastMidAirAt
        lastTapeSeat=data.lastTapeSeat
        lastTapeInput=data.lastTapeInput
        lastRequest=lastTapeInput
      },
    }):null,
    tape:tapeLog,
    get result(){return s.result},
    get seat(){return s.seat},
    setSeat(i){if(Number.isInteger(i)&&i>=-1&&i<total)s.seat=i},
    get events(){return s.stepEvents},
  }
}

// STEP is the arena's own 1/120 s, handed on so the block and its tests read one clock.
export {JOBS,evaluateWish,STEP}

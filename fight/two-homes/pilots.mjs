import {gatherRound} from './square.mjs'
import {bearing,bell} from './sky.mjs'
// Pilots with six jobs: gather, build, guard, cross, carry, search.
// Decided strictly from what each pilot can see (their planet, ships/flyers in open space,
// and the 300 m faint glow of downed teammates) plus their side's shortages.
//
// Seam for two-minds: every side keeps one small `roster` list where a leader's wishes
// can enter (`entry.wish`). Pilots weigh a wish against immediate danger and may say no.
//
// Rule: pilots never mutate physics state (positions, masses, joules). Zero hot-loop allocations.
import {cradleNext,crewPlan} from './yard.mjs'
import {giftReady} from './gifts.mjs'
import {lots,FULL} from './reuse.mjs'

const {hypot,min,max,abs,cos,sin,PI}=Math
export const JOBS=Object.freeze(['gather','build','guard','cross','carry','search'])

const dist3=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const clampUnit=x=>x<-1?-1:x>1?1:x
const setDirTo=(out,a,b)=>{
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],l=hypot(dx,dy,dz)
  if(l>1e-5){out[0]=dx/l;out[1]=dy/l;out[2]=dz/l}
  else{out[0]=0;out[1]=0;out[2]=0}
}

// Evaluate whether a pilot accepts a leader's wish from `side.roster`.
// A person can always say no when carrying a mate, under close attack, or lacking light to cross.
export function evaluateWish(s,f,wish,consts){
  if(!wish||!JOBS.includes(wish.job))return {accepted:false,why:'unknown job'}
  if(f.carryingBody>=0&&wish.job!=='carry')return {accepted:false,why:'carrying a fallen mate'}
  if(wish.job==='cross'&&f.zone==='planet'&&f.charge<consts.SOLO_LAUNCH_MIN*0.7){
    let hasReadyShip=false
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.side===f.side&&sh.zone==='planet'&&sh.planet===f.planet&&sh.built&&!sh.destroyed){hasReadyShip=true;break}
    }
    if(!hasReadyShip)return {accepted:false,why:'too low on light to cross'}
  }
  if(f.zone==='planet'){
    for(let j=0;j<s.fighters.length;j++){
      const o=s.fighters[j]
      if(o.side!==f.side&&o.state==='up'&&o.zone==='planet'&&o.planet===f.planet&&dist3(o.localPos,f.localPos)<18&&wish.job!=='guard'&&wish.job!=='cross'){
        return {accepted:false,why:'under close attack'}
      }
    }
  }
  return {accepted:true,why:null}
}

function makeSummaryObj(sideId){
  return {
    sideId,homeIdx:sideId,foeIdx:1-sideId,home:null,foe:null,homeAlive:true,
    standing:0,foeStanding:0,downOnHome:0,downAway:0,hiddenMissing:0,
    gatherers:0,builders:0,guards:0,crossers:0,carriers:0,searchers:0,
    foesOnHome:0,foesInSpace:0,foeShipsInSpace:0,myOnFoe:0,myInSpace:0,
    buildingShip:null,readyShip:null,activeCradle:null,myShipsAlive:0,
  }
}

// Guard patrol watchpoints around a planet's heart and shipyard (real perimeter stations, no tiny idle circles).
const GUARD_RING=Object.freeze([
  [48,0,0],[34,0,34],[0,0,48],[-34,0,34],[-48,0,0],[-34,0,-34],[0,0,-48],[34,0,-34]
])

export function makePilots(s,{doctrines=['balanced','balanced'],seed=1,consts}){
  const lot=lots((seed^0x51a7c3)>>>0)
  const summaries=[makeSummaryObj(0),makeSummaryObj(1)]
  const goalScratch=[0,0,0]

  // Per-fighter lightweight memory (zero per-tick allocations).
  const mem=s.fighters.map((f,i)=>({
    searchAngle:(i*2.399963)%(2*PI),
    searchRadius:150+(i%4)*55, // sweeps 150..315 m so searchers genuinely reach >300 m hidden bodies!
    patrolIdx:i%GUARD_RING.length,
    nextDecide:0,
    intent:{
      move:[0,0,0],boost:false,strike:false,beam:false,guard:false,gather:false,
      mine:false,deposit:false,build:false,grabBody:-1,dropBody:false,giveTo:-1,
      launchSolo:false,boardShip:-1,launchShip:-1,siphon:false,breakPlanet:false,
      poolLight:false,acceptHand:false,target:-1,targetShip:-1,
    }
  }))

  function clearIntent(it){
    it.move[0]=0;it.move[1]=0;it.move[2]=0
    it.boost=false;it.strike=false;it.beam=false;it.guard=false;it.gather=false
    it.mine=false;it.deposit=false;it.build=false;it.grabBody=-1;it.dropBody=false
    it.giveTo=-1;it.launchSolo=false;it.boardShip=-1;it.launchShip=-1
    it.raise=false;it.siphon=false;it.breakPlanet=false;it.poolLight=false;it.acceptHand=false
    it.target=-1;it.targetShip=-1
    return it
  }

  // What a fighter can physically see right now: downed teammates glow faintly within 300 m!
  // Because the planet cap is 420 m radius, a body hidden at 355 m is genuinely invisible from the Heart!
  function canSeeDownedMate(f,mate){
    if(mate.state!=='down'||mate.side!==f.side)return false
    if(mate.zone!==f.zone)return false
    if(f.zone==='planet'&&mate.planet!==f.planet)return false
    const d=f.zone==='planet'?dist3(f.localPos,mate.localPos):abs(f.u-mate.u)*consts.CORRIDOR_M
    return d<=consts.BODY_GLOW_RANGE
  }

  function findNearestEnemyOnPlanet(f,pIdx){
    let best=-1,bestD=1e9
    for(let j=0;j<s.fighters.length;j++){
      const o=s.fighters[j]
      if(o.side===f.side||o.state!=='up'||o.zone!=='planet'||o.planet!==pIdx)continue
      const d=dist3(f.localPos,o.localPos)
      if(d<bestD){bestD=d;best=j}
    }
    return best
  }

  function findNearestDownedEnemyOnPlanet(f,pIdx){
    let best=-1,bestD=1e9
    for(let j=0;j<s.fighters.length;j++){
      const o=s.fighters[j]
      if(o.side===f.side||o.state!=='down'||o.hidden||o.zone!=='planet'||o.planet!==pIdx)continue
      const d=dist3(f.localPos,o.localPos)
      if(d<bestD){bestD=d;best=j}
    }
    return best
  }

  function findNearestEnemyInSpace(f){
    let best=-1,bestDu=1e9
    for(let j=0;j<s.fighters.length;j++){
      const o=s.fighters[j]
      if(o.side===f.side||o.state!=='up'||o.zone!=='space')continue
      const du=abs(f.u-o.u)
      if(du<bestDu){bestDu=du;best=j}
    }
    return best
  }

  function findNearestEnemyShipInSpace(f){
    let best=-1,bestDu=1e9
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.side===f.side||sh.destroyed||sh.zone!=='space')continue
      const du=abs(f.u-sh.u)
      if(du<bestDu){bestDu=du;best=k}
    }
    return best
  }

  // Refresh pre-allocated side summary in-place (zero allocations!).
  function refreshSummary(sideId){
    const sum=summaries[sideId]
    const homeIdx=s.sides[sideId].homePlanet
    const foeIdx=s.sides[1-sideId].homePlanet
    const home=s.planets[homeIdx],foe=s.planets[foeIdx]
    sum.homeIdx=homeIdx;sum.foeIdx=foeIdx;sum.home=home;sum.foe=foe
    sum.homeAlive=!home.broken&&home.heartAlive
    sum.standing=0;sum.foeStanding=0;sum.downOnHome=0;sum.downAway=0;sum.hiddenMissing=0
    sum.gatherers=0;sum.builders=0;sum.guards=0;sum.crossers=0;sum.carriers=0;sum.searchers=0
    sum.foesOnHome=0;sum.foesInSpace=0;sum.foeShipsInSpace=0;sum.myOnFoe=0;sum.myInSpace=0
    sum.buildingShip=null;sum.readyShip=null;sum.activeCradle=null;sum.myShipsAlive=0

    for(let i=0;i<s.fighters.length;i++){
      const f=s.fighters[i]
      if(f.side===sideId){
        if(f.state==='up'||f.state==='aboard'){
          sum.standing++
          if(f.zone==='planet'&&f.planet===foeIdx)sum.myOnFoe++
          if(f.zone==='space')sum.myInSpace++
          const r=s.sides[sideId].roster[f.slot]
          if(r.job==='gather')sum.gatherers++
          else if(r.job==='build')sum.builders++
          else if(r.job==='guard')sum.guards++
          else if(r.job==='cross')sum.crossers++
          else if(r.job==='carry')sum.carriers++
          else if(r.job==='search')sum.searchers++
        }else if(f.state==='down'){
          if(f.zone==='planet'&&f.planet===homeIdx)sum.downOnHome++
          else sum.downAway++
          if(f.hidden)sum.hiddenMissing++
        }
      }else{
        if(f.state==='up'||f.state==='aboard')sum.foeStanding++
        if(f.state==='up'){
          if(f.zone==='planet'&&f.planet===homeIdx)sum.foesOnHome++
          else if(f.zone==='space')sum.foesInSpace++
        }
      }
    }
    for(let k=0;k<s.ships.length;k++){
      const sh=s.ships[k]
      if(sh.destroyed)continue
      if(sh.side!==sideId){
        if(sh.zone==='space')sum.foeShipsInSpace++
        continue
      }
      sum.myShipsAlive++
      if(sh.hasCradle&&sh.built)sum.activeCradle=sh
      if(!sh.built&&sh.zone==='planet'&&sh.planet===homeIdx)sum.buildingShip=sh
      if(sh.built&&sh.zone==='planet'&&sh.planet===homeIdx&&!sum.readyShip&&sh.crew.length<consts.SHIP_SEATS&&!sh.lifting&&!sh.landing&&sh.fuelJ>=consts.SHIP_MIN_LAUNCH_FUEL)sum.readyShip=sh
    }
    return sum
  }

  // Assign jobs for one side based on shortages, sight, and doctrine ('balanced'|'solo'|'ship'|'cradle').
  function assignSideJobs(sideId){
    const sum=refreshSummary(sideId)
    const doc=s.sides[sideId].doctrine??doctrines[sideId]??'balanced'
    const roster=s.sides[sideId].roster
    const finalPush=s.time>460
    const nextIsCradle=cradleNext(s,sideId,sum.home,consts)
    const minMetal=nextIsCradle?consts.CRADLE_METAL_KG:consts.SHIP_METAL_KG
    const minStone=nextIsCradle?consts.CRADLE_STONE_KG:consts.SHIP_STONE_KG
    const needsShip=sum.homeAlive&&!sum.buildingShip&&!sum.readyShip&&sum.myShipsAlive<(doc==='solo'?1:3)&&
      (nextIsCradle||(sum.home.groundMetalKg+sum.home.stockpile.metalKg>=minMetal&&
      sum.home.groundStoneKg+sum.home.stockpile.stoneKg>=minStone))
    const shipBoarding=!!sum.readyShip&&(doc!=='solo'||sum.readyShip.hasCradle)
    // Send a scout straight away. The wing drills for as long as four
    // builders need to assemble a hull, then departs on its own clock.
    // Only our clock, the state of our own home and a visible launch
    // can release it. No reading the other side's stockpile or seed.
    const scout=doc==='solo'&&s.time<consts.SHIP_WORK_S/4&&!sum.foeShipsInSpace&&sum.homeAlive
    const wantBuilders=shipBoarding?0:doc==='solo'
      ? (s.time>125&&sum.homeAlive&&(sum.buildingShip||needsShip)?2:0)
      : crewPlan(doc)
        ? (sum.homeAlive&&(sum.buildingShip||needsShip)?4:0)
        : (sum.homeAlive&&(sum.buildingShip||needsShip)?(s.time<190?4:3):0)
    const wantGatherers=shipBoarding?1:doc==='solo'
      ? (scout||sum.homeAlive&&!finalPush&&s.time>125?1:0)
      : (sum.homeAlive&&!finalPush?(sum.buildingShip||needsShip?2:1):0)
    const wantGuards=!sum.homeAlive?0:scout?
      max(0,sum.standing-wantGatherers-1):sum.foesOnHome>0
      ? (crewPlan(doc)&&(sum.buildingShip||needsShip)?min(sum.standing,max(3,min(5,sum.foesOnHome))):min(sum.standing,max(3,sum.foesOnHome)))
      : sum.home.breaking
        ? sum.standing
        : finalPush?1:(shipBoarding?2:(doc==='solo'?1:3))
    const wantCarriers=sum.downOnHome>0&&(sum.homeAlive||sum.activeCradle)?min(2,sum.downOnHome):0
    const wantSearchers=(sum.hiddenMissing>0||sum.downAway>0)&&!finalPush?1:0

    let nGather=0,nBuild=0,nGuard=0,nCarry=0,nSearch=0
    for(let k=0;k<roster.length;k++){
      const entry=roster[k],f=s.fighters[entry.id]
      if(f.i===s.seat||f.state!=='up')continue

      // Respect leader wish from two-minds if present and accepted by the pilot!
      if(entry.wish){
        const ev=evaluateWish(s,f,entry.wish,consts)
        entry.accepted=ev.accepted
        entry.refusedWhy=ev.why
        if(ev.accepted){
          entry.job=entry.wish.job
          entry.target=entry.wish.target??null
          if(entry.job==='gather')nGather++
          else if(entry.job==='build')nBuild++
          else if(entry.job==='guard')nGuard++
          else if(entry.job==='carry')nCarry++
          else if(entry.job==='search')nSearch++
          continue
        }
      }else{
        entry.accepted=false;entry.refusedWhy=null
      }

      if(f.carryingBody>=0){entry.job='carry';nCarry++;continue}
      if(f.zone==='space'){entry.job='cross';continue}
      if(f.zone==='planet'&&f.planet===sum.foeIdx){
        let mateHere=-1
        for(let j=0;j<s.fighters.length;j++){
          if(canSeeDownedMate(f,s.fighters[j])){mateHere=j;break}
        }
        let hasCradleHere=false
        for(let q=0;q<s.ships.length;q++){
          const sh=s.ships[q]
          if(sh.side===sideId&&!sh.destroyed&&sh.built&&sh.hasCradle&&sh.zone==='planet'&&sh.planet===sum.foeIdx){hasCradleHere=true;break}
        }
        if(mateHere>=0&&hasCradleHere&&nCarry<2){entry.job='carry';entry.target=mateHere;nCarry++;continue}
        entry.job='cross';entry.target=sum.foeIdx;continue
      }

      if(!sum.homeAlive){
        if(sum.activeCradle){entry.job='cross';entry.target=sum.activeCradle.id;continue}
        entry.job='cross';entry.target=sum.foeIdx;continue
      }

      if(sum.home.breaking){entry.job='guard';entry.target=sum.home.breaking.by;nGuard++;continue}

      if(nCarry<wantCarriers){
        let mateId=-1
        for(let j=0;j<s.fighters.length;j++){
          if(canSeeDownedMate(f,s.fighters[j])){mateId=j;break}
        }
        if(mateId>=0){entry.job='carry';entry.target=mateId;nCarry++;continue}
      }
      if(nSearch<wantSearchers){entry.job='search';entry.target=null;nSearch++;continue}
      if(nGuard<wantGuards){entry.job='guard';entry.target=null;nGuard++;continue}
      if(nBuild<wantBuilders){entry.job='build';entry.target=sum.buildingShip?sum.buildingShip.id:null;nBuild++;continue}
      if(nGather<wantGatherers&&(sum.home.groundMetalKg>0||sum.home.groundStoneKg>0||sum.home.groundLightJ>0)){
        entry.job='gather';entry.target=null;nGather++;continue
      }
      entry.job='cross';entry.target=sum.readyShip?sum.readyShip.id:sum.foeIdx
    }
  }

  function engageEnemy(f,o,it){
    it.target=o.i
    const d=dist3(f.localPos,o.localPos)
    setDirTo(it.move,f.localPos,o.localPos)
    it.boost=d>20&&f.charge>4e6
    if(f.hero&&giftReady(s,f)){
      if(f.hero.id==='monkey'&&d<=17&&f.attackCd<=0){it.strike=true;return it}
      if(f.hero.id==='robin'&&d>=12&&d<=68&&f.beamCd<=0){it.beam=true;return it}
      if(f.hero.id==='beowulf'&&d<9&&o.attackCd<.08&&f.guardAge<.25){it.guard=true;return it}
    }
    if(d<9){
      if(o.attackCd<0.15&&f.armour<0.6&&lot.yes(0.35))it.guard=true
      else it.strike=true
    }else if(d<46&&f.charge>=consts.BEAM_COST&&lot.yes(0.32)){
      it.beam=true
    }
    return it
  }

  // Produce deterministic intent for fighter `f` on the current tick (zero allocations!).
  // At the night bell crews call a voluntary truce. No teleport, invulnerability
  // or free stand-up. Each pilot still has to fly both legs under their own power.
  function nightWatch(f,it,homeIdx,home){
    if(f.zone==='space'){it.move[0]=bearing(f);return true}
    const fly=()=>{
      if(!f.kin.canFly)return false
      if(f.charge>=consts.SOLO_LAUNCH_MIN+2e6)it.launchSolo=true
      else it.gather=true
      return true
    }
    const yard=s.planets[homeIdx].yardAt
    if(f.planet===homeIdx&&(f.carry.metalKg||f.carry.stoneKg)){
      if(dist3(f.localPos,yard)<9)it.deposit=true
      else setDirTo(it.move,f.localPos,yard)
      return true
    }
    if(f.carryingBody>=0){
      const held=s.fighters[f.carryingBody]
      if(held.side!==f.side){it.dropBody=true;return true}
      if(f.planet!==homeIdx)return fly()
      if(!home.heartAlive)return false
      if(dist3(f.localPos,home.heartAt)>consts.REVIVE_RANGE*.72)setDirTo(it.move,f.localPos,home.heartAt)
      else if(f.charge<1e7)it.gather=true
      else {it.dropBody=true;it.giveTo=held.i}
      return true
    }
    if(f.planet!==homeIdx&&f.planet!==2)return fly()
    if(f.planet===2&&(f.carry.stoneKg||f.carry.metalKg))return fly()
    let fallen=null,d=Infinity,far=false
    for(const o of s.fighters){
      if(o.side!==f.side||o.state!=='down'||o.zone!=='planet')continue
      if(o.planet===2)far=true
      if(o.planet!==f.planet||!f.kin.canCarry)continue
      const r=dist3(o.localPos,f.localPos)
      if(r<d){fallen=o;d=r}
    }
    if(fallen){
      it.gather=f.charge<3.5e7
      if(d<=consts.CARRY_GRAB_RANGE)it.grabBody=fallen.i
      else setDirTo(it.move,f.localPos,fallen.localPos)
      return true
    }
    if(f.planet===2)return fly()
    // A crew can still lend on the walk to its ship. People and freight
    // come first. Neither an empty battery nor an empty yard holds the crew.
    const g=s.stats.day.watch?.[f.side],store=home.stockpile
    const at=dist3(f.localPos,home.heartAt)
    if(g?.emberJ>0&&home.heartAlive&&at<=15&&f.charge>=9e6&&
       (f.charge>=20e6||s.time%600>=565)&&store.stoneKg>=6&&store.metalKg>=12&&
       !(g.by.find(b=>b.i===f.i)?.mj>=12)){
      it.raise=true
      return true
    }
    if(far&&home.heartAlive)return fly()
    if(at>9)setDirTo(it.move,f.localPos,home.heartAt)
    else it.guard=true
    it.gather=f.charge<FULL*.92
    return true
  }

  function thinkFighter(f,sum){
    const m=mem[f.i],it=clearIntent(m.intent)
    if(f.state==='down'||f.state==='carried')return it

    const sideId=f.side
    const homeIdx=sum.homeIdx,foeIdx=sum.foeIdx
    const home=sum.home
    const doc=s.sides[sideId].doctrine??doctrines[sideId]??'balanced'
    const entry=s.sides[sideId].roster[f.slot]
    const job=entry.job

    // If aboard a ship, wait for full 6-seat load (or timeout / home gone) then launch!
    if(f.state==='aboard'){
      const sh=s.ships[f.shipId]
      if(!sh||sh.destroyed)return it
      if(sh.zone==='planet'&&sh.planet===homeIdx){
        const wantCrew=min(consts.SHIP_SEATS,max(2,sum.standing-(sum.homeAlive?2:0)))
        if((sh.crew.length>=wantCrew||sh.waitTime>consts.SHIP_WAIT_S-0.5||!sum.homeAlive)&&sh.fuelJ>=consts.SHIP_MIN_LAUNCH_FUEL){
          it.launchShip=sh.id
        }
      }
      return it
    }

    // ---- WHEN HOME IS GONE (Requirement 5): nomad cradle, pool light into one vessel, or accept the hand
    if(s.stats.day?.phase==='Night'&&nightWatch(f,it,homeIdx,home))return it
    if(s.stats.day?.phase==='Morning'&&gatherRound(s,f,it,setDirTo))return it
    if(!sum.homeAlive){
      if(sum.activeCradle&&sum.activeCradle.zone==='planet'&&sum.activeCradle.planet===f.planet&&sum.activeCradle.crew.length<consts.SHIP_SEATS){
        const d=dist3(f.localPos,sum.activeCradle.localPos)
        if(d<11){it.boardShip=sum.activeCradle.id;return it}
        setDirTo(it.move,f.localPos,sum.activeCradle.localPos);it.boost=true;return it
      }
      if(!sum.activeCradle){
        const sideObj=s.sides[sideId]
        if(!sideObj.pooledLight&&sum.standing>=2){
          let champ=null,champScore=-1,matesHere=0
          for(let j=0;j<s.fighters.length;j++){
            const o=s.fighters[j]
            if(o.side===sideId&&o.state==='up'&&o.zone===f.zone&&o.planet===f.planet){
              matesHere++
              const sc=o.armour+o.charge/FULL
              if(sc>champScore){champScore=sc;champ=o}
            }
          }
          if(matesHere>=2&&champ&&f.i!==champ.i&&f.charge>4e6){
            const d=f.zone==='planet'?dist3(f.localPos,champ.localPos):abs(f.u-champ.u)*consts.CORRIDOR_M
            if(d<=consts.LINK){it.poolLight=true;it.giveTo=champ.i;return it}
            if(f.zone==='planet'){setDirTo(it.move,f.localPos,champ.localPos);it.boost=true;return it}
          }
        }
        if(s.sides[1-sideId].handOffered&&s.time>=360&&sum.standing<=2&&sum.foeStanding>=sum.standing*2&&(sideObj.pooledLight||(sum.standing===1&&f.charge<8e6&&f.armour<0.65))){
          it.acceptHand=true;return it
        }
      }
    }

    // ---- SPACE BEHAVIOUR: the way carries everybody toward where they are going, so a pilot only chooses the pace
    // (move[0] with or against the way = hurry or drift) and lines up sideways and in height (move[2], move[1]) for a pass.
    if(f.zone==='space'){
      const dir=bearing(f)
      // Carrying a mate: an own cradle ship close by on the way? Line up with it and set the body into its cradle.
      if(f.carryingBody>=0){
        const body=s.fighters[f.carryingBody]
        if(body.side===sideId){
          for(let k=0;k<s.ships.length;k++){
            const sh=s.ships[k]
            if(sh.side!==sideId||sh.destroyed||!sh.built||!sh.hasCradle||sh.zone!=='space')continue
            if(abs(sh.u-f.u)>0.02||sh.destPlanet!==f.destPlanet)continue
            it.move[2]=clampUnit((sh.spaceLat-f.spaceLat)/6)
            it.move[1]=clampUnit((sh.spaceAlt-f.spaceAlt)/6)
            it.move[0]=(sh.u-f.u)*dir>0?dir:-dir
            if(dist3(f.worldPos,sh.worldPos)<=consts.REVIVE_RANGE*0.8){
              it.dropBody=true
              if(f.charge>=consts.REVIVE_LIGHT*0.5)it.giveTo=body.i
            }
            return it
          }
        }
        return it // ride home: the law turned us for home when we caught them
      }
      const enemyId=findNearestEnemyInSpace(f)
      const enemyShipId=findNearestEnemyShipInSpace(f)
      // Catch a downed teammate adrift ahead of us (we cannot turn back for one behind): line up and hold our hands open.
      const enemyDu=enemyId>=0?abs(s.fighters[enemyId].u-f.u):1
      if(enemyDu>0.03){
        for(let j=0;j<s.fighters.length;j++){
          const m8=s.fighters[j]
          if(m8.side!==sideId||m8.state!=='down'||m8.zone!=='space')continue
          const ahead=(m8.u-f.u)*dir
          if(ahead<-0.0005||ahead>0.03)continue
          it.grabBody=m8.i
          it.move[2]=clampUnit((m8.spaceLat-f.spaceLat)/5)
          it.move[1]=clampUnit((m8.spaceAlt-f.spaceAlt)/5)
          return it
        }
      }
      // Both sides see each other coming: line up for the pass and have light ready to fire as it comes.
      if(enemyId>=0){
        const o=s.fighters[enemyId],du=abs(o.u-f.u)
        if(du<0.2){
          it.target=o.i
          it.move[2]=clampUnit((o.spaceLat-f.spaceLat)/10)
          it.move[1]=clampUnit((o.spaceAlt-f.spaceAlt)/10)
          it.move[0]=dir // hurry into it
          if(f.charge>=consts.BEAM_COST*1.5)it.beam=true
          else it.strike=true
          return it
        }
      }
      if(enemyShipId>=0){
        const sh=s.ships[enemyShipId],du=abs(sh.u-f.u)
        if(du<0.2){
          it.targetShip=sh.id
          it.move[2]=clampUnit((sh.spaceLat-f.spaceLat)/10)
          it.move[1]=clampUnit((sh.spaceAlt-f.spaceAlt)/10)
          if(f.charge>=consts.BEAM_COST*1.5)it.beam=true
          else it.strike=true
          return it
        }
      }
      // A free flyer can trade time for company. Catch the front of the
      // wing, or coast if someone on this passage is just behind. Use only
      // visible bodies on our route. Neither charge nor position is assigned.
      if(doc==='solo'&&f.destPlanet!==homeIdx){
        let back=0,front=0
        for(const mate of s.fighters){
          if(mate.side!==sideId||mate.zone!=='space'||mate.state!=='up'||mate.carryingBody>=0||mate.destPlanet!==f.destPlanet)continue
          const d=(mate.u-f.u)*dir
          if(abs(d)>.26)continue
          back=min(back,d);front=max(front,d)
        }
        if(front+back<-.003)it.move[0]=-dir
        if(front+back> .003)it.move[0]=dir
      }
      return it // cruise
    }

    // ---- PLANET BEHAVIOUR
    const p=s.planets[f.planet]
    const onHome=f.planet===homeIdx
    const onFoe=f.planet===foeIdx
    const foeNearId=findNearestEnemyOnPlanet(f,f.planet)
    const foeNear=foeNearId>=0?s.fighters[foeNearId]:null
    const foeNearD=foeNear?dist3(f.localPos,foeNear.localPos):1e9
    // Five pathfinders from each home guard the seam. Others work the ore or
    // fetch the fallen. A carrier must get home before picking another fight.
    if(s.stats.day&&onHome&&(f.carry.stoneKg>0||f.carry.metalKg>0)&&s.stats.day.source[f.i]){
      if(dist3(f.localPos,p.yardAt)<9)it.deposit=true
      else setDirTo(it.move,f.localPos,p.yardAt)
      return it
    }
    if(s.stats.day&&f.planet===2){
      if(f.carryingBody>=0||f.carry.stoneKg>0||f.carry.metalKg>0){
        if(f.charge>=consts.SOLO_LAUNCH_MIN+1.5e6)it.launchSolo=true
        else it.gather=true
        return it
      }
      const ferry=f.slot%5===0||f.slot%5===1||job==='gather'
      const watch=f.slot%5===4||job==='carry'
      if(watch){
        let down=null,best=Infinity
        for(const o of s.fighters){
          if(o.side!==f.side||o.state!=='down'||o.zone!=='planet'||o.planet!==2)continue
          const d=dist3(o.localPos,f.localPos)
          if(d<best){down=o;best=d}
        }
        if(down){
          if(best<=consts.CARRY_GRAB_RANGE)it.grabBody=down.i
          else setDirTo(it.move,f.localPos,down.localPos)
          it.gather=f.charge<consts.SOLO_LAUNCH_MIN+1.5e6
          return it
        }
      }
      if(foeNear&&(foeNearD<11||!ferry&&foeNearD<62))return engageEnemy(f,foeNear,it)
      if(ferry){
        const kind=f.slot%2===0?'metal':'stone'
        let best=null,d=Infinity
        for(const n of p.nodes)if(!n.mined&&n.kind===kind){
          const score=dist3(f.localPos,n.localPos)
          if(score<d){d=score;best=n}
        }
        if(best){
          it.gather=f.charge<consts.SOLO_LAUNCH_MIN+2e6
          if(d<=6.5){it.mine=true;it.target=best.id}
          else setDirTo(it.move,f.localPos,best.localPos)
          return it
        }
      }
      if(foeNear&&foeNearD<=95)return engageEnemy(f,foeNear,it)
      if(!foeNear&&f.i<20&&bell(s.time).name==='Evening'&&f.charge>=consts.SOLO_LAUNCH_MIN){it.launchSolo=true;return it}
      if(dist3(f.localPos,p.heartAt)>12)setDirTo(it.move,f.localPos,p.heartAt)
      else it.guard=true
      it.gather=f.charge<FULL*.95
      return it
    }


    // 1. CARRYING A BODY (friend home to revive, or foe > 310 m away to genuinely hide outside 300 m glow!)
    if(f.carryingBody>=0){
      const body=s.fighters[f.carryingBody]
      if(body.side===sideId){
        let cradle=null
        for(let k=0;k<s.ships.length;k++){
          const sh=s.ships[k]
          if(sh.side===sideId&&!sh.destroyed&&sh.built&&sh.hasCradle&&sh.zone==='planet'&&sh.planet===f.planet){cradle=sh;break}
        }
        const dest=onHome&&home.heartAlive?home.heartAt:cradle?cradle.localPos:null
        if(dest){
          const d=dist3(f.localPos,dest)
          if(d<=consts.REVIVE_RANGE*0.75){
            it.dropBody=true
            if(f.charge>=consts.REVIVE_LIGHT*0.5)it.giveTo=body.i
            return it
          }
          setDirTo(it.move,f.localPos,dest);it.boost=d>20;return it
        }
        it.dropBody=true;return it
      }else{
        // Carrying an ENEMY body: take them > 310 m away (355 m!) from their heart so they are genuinely hidden outside 300 m glow!
        const hideAngle=(f.i*2.1+1.3)%(2*PI)
        const hideR=consts.HIDE_MIN_DIST+45
        goalScratch[0]=cos(hideAngle)*hideR;goalScratch[1]=2;goalScratch[2]=sin(hideAngle)*hideR
        const d=dist3(f.localPos,goalScratch)
        if(d<14){it.dropBody=true;return it}
        setDirTo(it.move,f.localPos,goalScratch);it.boost=d>28;return it
      }
    }

    // A story is told when someone within earshot is low on light.
    // Keep the original job and move. A carrier or a threatened pilot
    // keeps both hands free and cannot give the same light a second time.
    if(f.hero?.id==='scheherazade'&&foeNearD>12&&giftReady(s,f)){
      for(const mate of s.fighters)if(mate.i!==f.i&&mate.side===f.side&&mate.zone==='planet'&&
          mate.planet===f.planet&&mate.state==='up'&&mate.charge<8e6&&dist3(f.localPos,mate.localPos)<24){
        it.guard=true;break
      }
    }

    // 2. CARRY JOB: pick up a visible downed teammate within 300 m glow, or revive one at heart/cradle
    if(job==='carry'){
      for(let j=0;j<s.fighters.length;j++){
        const m8=s.fighters[j]
        if(m8.side!==sideId||m8.state!=='down'||m8.zone!=='planet'||m8.planet!==f.planet)continue
        const nearHeart=onHome&&home.heartAlive&&dist3(m8.localPos,home.heartAt)<=consts.REVIVE_RANGE
        let nearCradle=false
        for(let k=0;k<s.ships.length;k++){
          const sh=s.ships[k]
          if(sh.side===sideId&&!sh.destroyed&&sh.built&&sh.hasCradle&&sh.zone==='planet'&&sh.planet===f.planet&&dist3(m8.localPos,sh.localPos)<=consts.REVIVE_RANGE){nearCradle=true;break}
        }
        if(nearHeart||nearCradle){
          const d=dist3(f.localPos,m8.localPos)
          if(d<=consts.LINK&&f.charge>=consts.REVIVE_LIGHT*0.4){it.giveTo=m8.i;return it}
          if(f.charge<consts.REVIVE_LIGHT*0.6){it.gather=true;return it}
          setDirTo(it.move,f.localPos,m8.localPos);it.boost=d>18;return it
        }
      }
      let targetMate=null,bestD=1e9
      for(let j=0;j<s.fighters.length;j++){
        const m8=s.fighters[j]
        if(!canSeeDownedMate(f,m8))continue
        const d=dist3(f.localPos,m8.localPos)
        if(d<bestD){bestD=d;targetMate=m8}
      }
      if(targetMate){
        if(bestD<=consts.CARRY_GRAB_RANGE){it.grabBody=targetMate.i;return it}
        setDirTo(it.move,f.localPos,targetMate.localPos);it.boost=bestD>18;return it
      }
      // Nothing to carry right now -> actively guard, charge up, or patrol watchpoints
      if(foeNear)return engageEnemy(f,foeNear,it)
      if(f.charge<FULL*0.9)it.gather=true
      const wp=GUARD_RING[m.patrolIdx]
      goalScratch[0]=p.heartAt[0]+wp[0];goalScratch[1]=2;goalScratch[2]=p.heartAt[2]+wp[2]
      if(dist3(f.localPos,goalScratch)<14)m.patrolIdx=(m.patrolIdx+1)%GUARD_RING.length
      setDirTo(it.move,f.localPos,goalScratch)
      return it
    }

    // 3. SEARCH JOB: sweep the outer ring (150..360 m) to find hidden teammates outside the 300 m home glow!
    if(job==='search'){
      for(let j=0;j<s.fighters.length;j++){
        const m8=s.fighters[j]
        if(canSeeDownedMate(f,m8)){
          const d=dist3(f.localPos,m8.localPos)
          if(d<=consts.CARRY_GRAB_RANGE){it.grabBody=m8.i;return it}
          setDirTo(it.move,f.localPos,m8.localPos);it.boost=d>18;return it
        }
      }
      goalScratch[0]=cos(m.searchAngle)*m.searchRadius;goalScratch[1]=14;goalScratch[2]=sin(m.searchAngle)*m.searchRadius
      if(dist3(f.localPos,goalScratch)<26){
        m.searchAngle+=1.05
        m.searchRadius=m.searchRadius>330?160:m.searchRadius+55
      }
      setDirTo(it.move,f.localPos,goalScratch);it.boost=f.charge>1.4e7
      return it
    }

    // 4. GUARD JOB: stop planet breaks, fight raiders, hide downed foes, intercept ships, or patrol perimeter stations
    if(job==='guard'&&onHome){
      if(p.breaking){
        const br=s.fighters[p.breaking.by]
        if(br&&br.state==='up'&&br.zone==='planet'&&br.planet===f.planet){
          return engageEnemy(f,br,it)
        }
      }
      if(foeNear)return engageEnemy(f,foeNear,it)
      const downFoeId=findNearestDownedEnemyOnPlanet(f,f.planet)
      if(downFoeId>=0){
        const o=s.fighters[downFoeId],d=dist3(f.localPos,o.localPos)
        if(d<85){
          if(d<=consts.CARRY_GRAB_RANGE){it.grabBody=o.i;return it}
          setDirTo(it.move,f.localPos,o.localPos);it.boost=d>18;return it
        }
      }
      // Pick one interceptor from the actual home watch. Three guards can
      // see the same launch in one decision tick. Keep the others at home.
      if(sum.foeShipsInSpace>0&&sum.guards>=2&&f.charge>=consts.SOLO_LAUNCH_MIN&&!crewPlan(doc)&&
        !sum.myInSpace&&!s.fighters.some(o=>o.side===sideId&&o.launching)&&
        s.fighters.filter(o=>o.side===sideId&&o.state==='up'&&o.zone==='planet'&&o.planet===homeIdx&&o.carryingBody<0).length>2&&
        s.sides[sideId].roster.find(r=>{
          const mate=s.fighters[r.id]
          return r.job==='guard'&&mate.state==='up'&&mate.zone==='planet'&&mate.planet===homeIdx&&mate.charge>=consts.SOLO_LAUNCH_MIN
        })?.id===f.i){
        it.launchSolo=true;return it
      }
      // Patrol real perimeter watch stations while charging up
      if(f.charge<FULL*0.85)it.gather=true
      const wp=GUARD_RING[m.patrolIdx]
      goalScratch[0]=p.heartAt[0]+wp[0];goalScratch[1]=2;goalScratch[2]=p.heartAt[2]+wp[2]
      if(dist3(f.localPos,goalScratch)<14)m.patrolIdx=(m.patrolIdx+1)%GUARD_RING.length
      setDirTo(it.move,f.localPos,goalScratch)
      return it
    }

    // 5. GATHER JOB: mine real stone/metal/light blocks and carry them to shipyard
    if(job==='gather'&&onHome){
      if(foeNear&&foeNearD<18)return engageEnemy(f,foeNear,it)
      if(f.carry.stoneKg>0||f.carry.metalKg>0){
        const d=dist3(f.localPos,p.yardAt)
        if(d<=9){it.deposit=true;return it}
        setDirTo(it.move,f.localPos,p.yardAt);return it
      }
      const wantMetal=p.stockpile.metalKg<consts.CRADLE_METAL_KG
      const wantStone=p.stockpile.stoneKg<consts.CRADLE_STONE_KG
      const wantKind=wantMetal&&p.groundMetalKg>0?'metal':wantStone&&p.groundStoneKg>0?'stone':p.groundLightJ>0?'light':p.groundMetalKg>0?'metal':'stone'
      let bestNode=null,bestD=1e9
      for(let n=0;n<p.nodes.length;n++){
        const nd=p.nodes[n]
        if(nd.mined||nd.kind!==wantKind)continue
        const d=dist3(f.localPos,nd.localPos)
        if(d<bestD){bestD=d;bestNode=nd}
      }
      if(!bestNode){
        for(let n=0;n<p.nodes.length;n++){
          const nd=p.nodes[n]
          if(nd.mined)continue
          const d=dist3(f.localPos,nd.localPos)
          if(d<bestD){bestD=d;bestNode=nd}
        }
      }
      if(bestNode){
        if(bestD<=6.5){it.mine=true;it.target=bestNode.id;return it}
        setDirTo(it.move,f.localPos,bestNode.localPos);return it
      }
      if(doc!=='solo'&&f.charge>=consts.SOLO_LAUNCH_MIN){it.launchSolo=true;return it}
      if(f.charge<FULL*0.95)it.gather=true
      const wp=GUARD_RING[m.patrolIdx]
      goalScratch[0]=p.heartAt[0]+wp[0];goalScratch[1]=2;goalScratch[2]=p.heartAt[2]+wp[2]
      if(dist3(f.localPos,goalScratch)<14)m.patrolIdx=(m.patrolIdx+1)%GUARD_RING.length
      setDirTo(it.move,f.localPos,goalScratch)
      return it
    }

    // 6. BUILD JOB: assemble a ship (or cradle ship) at the shipyard!
    if(job==='build'&&onHome){
      if(foeNear&&foeNearD<20)return engageEnemy(f,foeNear,it)
      // Nemo draws from the same reserve on the walk for ore. Waiting until
      // the keel is laid leaves the tank full before he can afford to help.
      if(f.hero?.id==='nemo'&&f.charge<FULL*.6&&!sum.readyShip)it.gather=true
      if(f.carry.stoneKg>0||f.carry.metalKg>0){
        const d=dist3(f.localPos,p.yardAt)
        if(d<=9){it.deposit=true;return it}
        setDirTo(it.move,f.localPos,p.yardAt);return it
      }
      const building=sum.buildingShip
      const wantCradle=!building&&cradleNext(s,sideId,p,consts)
      const needMetal=building?0:(wantCradle?consts.CRADLE_METAL_KG:consts.SHIP_METAL_KG)
      const needStone=building?0:(wantCradle?consts.CRADLE_STONE_KG:consts.SHIP_STONE_KG)
      if(!building&&(p.stockpile.metalKg<needMetal||p.stockpile.stoneKg<needStone)){
        const wantKind=p.stockpile.metalKg<needMetal?'metal':'stone'
        let bestNode=null,bestD=1e9
        for(let n=0;n<p.nodes.length;n++){
          const nd=p.nodes[n]
          if(nd.mined||nd.kind!==wantKind)continue
          const d=dist3(f.localPos,nd.localPos)
          if(d<bestD){bestD=d;bestNode=nd}
        }
        if(bestNode){
          if(bestD<=6.5){it.mine=true;it.target=bestNode.id;return it}
          setDirTo(it.move,f.localPos,bestNode.localPos);return it
        }
      }
      const canAffordShip=!!building||(p.stockpile.metalKg>=needMetal&&p.stockpile.stoneKg>=needStone)
      if(!canAffordShip){
        // Deposits spent or waiting on another miner: charge up or cross to support teammates!
        if(f.charge>=consts.SOLO_LAUNCH_MIN){it.launchSolo=true;return it}
        if(f.charge<FULL*0.95)it.gather=true
        const wp=GUARD_RING[m.patrolIdx]
        goalScratch[0]=p.heartAt[0]+wp[0];goalScratch[1]=2;goalScratch[2]=p.heartAt[2]+wp[2]
        if(dist3(f.localPos,goalScratch)<14)m.patrolIdx=(m.patrolIdx+1)%GUARD_RING.length
        setDirTo(it.move,f.localPos,goalScratch)
        return it
      }
      const d=dist3(f.localPos,p.yardAt)
      if(d<=10){
        it.build=true
        if(f.charge<FULL*0.5)it.gather=true
        return it
      }
      setDirTo(it.move,f.localPos,p.yardAt);return it
    }

    // 7. CROSS JOB on home planet: board ready ship (up to 6 crew!) or charge & launch solo!
    if(onHome){
      if(foeNear&&foeNearD<26)return engageEnemy(f,foeNear,it)
      if(sum.readyShip&&sum.readyShip.crew.length<consts.SHIP_SEATS&&(doc!=='solo'||sum.readyShip.hasCradle)){
        const d=dist3(f.localPos,sum.readyShip.localPos)
        if(d<=11){
          if(f.charge<FULL*0.72&&sum.readyShip.crew.length===0){it.gather=true;return it}
          it.boardShip=sum.readyShip.id;return it
        }
        setDirTo(it.move,f.localPos,sum.readyShip.localPos);it.boost=d>20;return it
      }
      if(crewPlan(doc)&&sum.buildingShip&&sum.buildingShip.progress>0.50&&s.time<500){
        const d=dist3(f.localPos,p.yardAt)
        if(d<=10){it.build=true;if(f.charge<FULL*0.8)it.gather=true;return it}
        setDirTo(it.move,f.localPos,p.yardAt);return it
      }
      const flyWithWing=doc==='solo'&&sum.homeAlive&&!sum.foesOnHome
      const ready=flyWithWing?min(f.cap,consts.SOLO_LAUNCH_MIN+6e6):consts.SOLO_LAUNCH_MIN
      if(f.charge>=consts.SOLO_LAUNCH_MIN){
        if(flyWithWing&&f.charge<ready&&s.atom.reserveJ>0){it.gather=true;return it}
        it.launchSolo=true;return it
      }
      // Mine a nearby light crystal vein if close (fast real 8 MJ boost!), else open charge door!
      if(p.groundLightJ>0&&f.charge<consts.SOLO_LAUNCH_MIN-4e6){
        let bestNode=null,bestD=38
        for(let n=0;n<p.nodes.length;n++){
          const nd=p.nodes[n]
          if(nd.mined||nd.kind!=='light')continue
          const d=dist3(f.localPos,nd.localPos)
          if(d<bestD){bestD=d;bestNode=nd}
        }
        if(bestNode){
          if(bestD<=6.5){it.mine=true;it.target=bestNode.id;return it}
          setDirTo(it.move,f.localPos,bestNode.localPos);return it
        }
      }
      it.gather=true
      return it
    }

    // 8. ON ENEMY PLANET: steal light crystals, fight defenders, hide downed foes >310 m away, siphon heart, or coordinate 140 MJ break!
    if(onFoe){
      if(f.charge<1.5e7&&p.groundLightJ>0&&(!foeNear||foeNearD>20)){
        let bestNode=null,bestD=1e9
        for(let n=0;n<p.nodes.length;n++){
          const nd=p.nodes[n]
          if(nd.mined||nd.kind!=='light')continue
          const d=dist3(f.localPos,nd.localPos)
          if(d<bestD){bestD=d;bestNode=nd}
        }
        if(bestNode){
          if(bestD<=6.5){it.mine=true;it.target=bestNode.id;return it}
          setDirTo(it.move,f.localPos,bestNode.localPos);it.boost=bestD>18;return it
        }
      }
      // One hand can draw from an undefended part of the heart. Let the
      // other hand parry. Siphoning costs work and leaves less light there.
      if(p.heartAlive&&dist3(f.localPos,p.heartAt)<=20&&f.charge<12e6)it.siphon=true
      if(doc==='solo'&&p.heartAlive&&sum.myOnFoe>=2){
        // Crossers look back at the heart to pick the same exposed target.
        // A rescue in progress matters more than a fresh guard on the rim.
        let mark=null,score=Infinity
        for(const o of s.fighters){
          if(o.side===f.side||o.state!=='up'||o.zone!=='planet'||o.planet!==f.planet)continue
          const range=dist3(f.localPos,o.localPos)
          if(range>consts.BEAM_REACH)continue
          const cost=o.armour*38+dist3(o.localPos,p.heartAt)+(o.carryingBody>=0?-16:0)
          if(cost<score){score=cost;mark=o}
        }
        if(mark)return engageEnemy(f,mark,it)
      }
      if(foeNear&&foeNearD<(p.heartAlive?46:180)){
        return engageEnemy(f,foeNear,it)
      }
      const downFoeId=findNearestDownedEnemyOnPlanet(f,f.planet)
      if(downFoeId>=0){
        const o=s.fighters[downFoeId],d=dist3(f.localPos,o.localPos)
        if(d<22&&(!foeNear||foeNearD>30)){
          if(d<=consts.CARRY_GRAB_RANGE){it.grabBody=o.i;return it}
          setDirTo(it.move,f.localPos,o.localPos);return it
        }
      }
      if(p.heartAlive&&!p.broken){
        const dH=dist3(f.localPos,p.heartAt)
        if(dH<=20){
          // Join an active friendly planet break if we have real light!
          if(p.breaking&&p.breaking.side===sideId&&f.charge>1e6){it.breakPlanet=true;return it}
          // Start a planet break ONLY when our team on this planet actually holds >= 140 MJ of real light!
          if(s.time>240&&sum.myOnFoe>=4&&p.heartHp<0.55&&f.charge>=2.8e7){
            let teamJ=0
            for(let j=0;j<s.fighters.length;j++){
              const m8=s.fighters[j]
              if(m8.side===sideId&&m8.state==='up'&&m8.zone==='planet'&&m8.planet===f.planet)teamJ+=m8.charge
            }
            if(teamJ>=consts.PLANET_BREAK_COST&&lot.yes(0.28)){it.breakPlanet=true;return it}
          }
          it.siphon=true;return it
        }
        setDirTo(it.move,f.localPos,p.heartAt);it.boost=dH>24;return it
      }
      if(foeNear)return engageEnemy(f,foeNear,it)
      // No enemies left on this planet -> fly back across space to finish remaining foes!
      if(f.charge>=consts.SOLO_LAUNCH_MIN){it.launchSolo=true;return it}
      it.gather=true
      return it
    }

    // Fallback (e.g. third contested planet seam)
    if(foeNear)return engageEnemy(f,foeNear,it)
    if(f.charge<FULL*0.95)it.gather=true
    const wp=GUARD_RING[m.patrolIdx]
    goalScratch[0]=p.heartAt[0]+wp[0];goalScratch[1]=2;goalScratch[2]=p.heartAt[2]+wp[2]
    if(dist3(f.localPos,goalScratch)<14)m.patrolIdx=(m.patrolIdx+1)%GUARD_RING.length
    setDirTo(it.move,f.localPos,goalScratch)
    return it
  }

  // Decide intents for all non-player fighters. Refreshes summaries & job allocations at 8 Hz (every 15 ticks).
  function step(playerSeat=-1){
    if(s.tick%15===0||s.tick===1){
      assignSideJobs(0)
      assignSideJobs(1)
    }
    for(let i=0;i<s.fighters.length;i++){
      const f=s.fighters[i]
      if(i===playerSeat)continue
      if(s.tick>=mem[i].nextDecide||f.idleTime>0.4){
        mem[i].nextDecide=s.tick+12+(i%5)
        thinkFighter(f,summaries[f.side])
      }
    }
    return mem
  }

  return {step,mem,assignSideJobs,summaries,lot}
}

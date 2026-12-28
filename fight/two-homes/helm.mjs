import {goods,inHand} from './parcels.mjs'
import {taskAt} from './finder.mjs'
import {ports} from './ports.mjs'
import {dispatch} from './atlas.mjs'
import {signed,homeSide,evening,canReturn,cold} from './accord.mjs'
import {forecast} from './watch.mjs'
import {MJ,share,station} from './stand.mjs'
import {where,progress} from './sky.mjs'
// Helm · what can this pilot actually do from here?
import {crewPlan} from './yard.mjs'
import {giftReady} from './gifts.mjs'
import {canHurry,wantsCradle,CRADLE_METAL_KG,CRADLE_STONE_KG,SOLO_LAUNCH_MIN,SHIP_METAL_KG,SHIP_STONE_KG,SHIP_SEATS,REVIVE_RANGE,
  CARRY_GRAB_RANGE,BEAM_REACH,STRIKE_REACH,SHIP_MIN_LAUNCH_FUEL,BEAM_COST,REVIVE_DELAY_S} from './law.mjs'
import {LINK} from './reuse.mjs'
const {round,atan2,hypot,sin,cos,max,min,ceil}=Math
export const mj=j=>Math.floor(j/1e5)/10
const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const actions=Object.freeze({
  venture:['Lift','Z','Z','KeyZ'], hurl:['Throw','2','2','Digit2'],
  raise:['Raise','U','L1 + ↓','KeyU'],
  gather:['Gather','G','L2','KeyG'], launch:['Launch','O','→','KeyO'], strike:['Strike','↑','□','ArrowUp'],
  beam:['Beam','1','R1','Digit1'], guard:['Guard','F','L1','KeyF'], rise:['Rise','Space','×','Space'],
  fall:['Descend','C','○','KeyC'], fetch:['Carry','J','R2','KeyJ'], give:['Give','V','↑','KeyV'],
  build:['Build','X','←','KeyX'], drain:['Siphon','R','↓','KeyR'], accept:['Join them','H','L1 + ↓','KeyH'],
  break:['Break','K','L2 + R1','KeyK'], boost:['Boost','Shift','L3','ShiftLeft']
})
export function heading(point,frame,aspect){
  if(!point||!frame||!(aspect>0))return null
  const {eye,f,r,fov}=frame
  const q=point.map((v,i)=>v-eye[i])
  const up=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]
  const dot=a=>a[0]*q[0]+a[1]*q[1]+a[2]*q[2]
  const forward=dot(f),l=dot(r),h=dot(up),wide=Math.tan(fov*.5)*max(.01,forward)
  let x=l/(wide*aspect),y=-h/wide
  if(forward<=0){x=(l<0?-1:1)*2;y=.1}
  const scale=max(1,Math.abs(x)/.76,Math.abs(y)/.49)
  return {x:50+50*x/scale,y:49+50*y/scale,edge:scale>1,angle:atan2(y,x)}
}
export function worldPoint(p,at,offset=3){
  return [p.top[0]+at[0],p.top[1]+at[1]+offset,p.top[2]+at[2]]
}
const near=(all,test,metric)=>{
  let best=null,d=Infinity
  for(const it of all)if(test(it)){
    const gap=metric(it)
    if(gap<d){best=it;d=gap}
  }
  return {value:best,d}
}
export const loaded=(s,me)=>!!s.stats.day&&(!!inHand(goods(s),me.i)||me.carryingBody>=0||me.carry.stoneKg>0||me.carry.metalKg>0)
export function quickActions(s,me,q){
  if(me.state==='down'||me.state==='carried')return q.hail?['fetch']:[]
  if(me.state==='aboard')return [q.act]
  const hands=loaded(s,me)
  if(q.haul)return [...new Set([q.act,'venture',me.zone==='planet'&&'hurl','guard'].filter(Boolean))].slice(0,3)
  if(q.party)return [...new Set([q.act,'venture',q.act==='gather'?'launch':'guard','rise'].filter(Boolean))].slice(0,3)
  const others=q.act==='strike'||q.act==='beam'||me.zone==='space'
    ?['guard',!hands&&me.charge>=BEAM_COST&&'beam',!hands&&'strike',me.zone==='space'&&canHurry(me)&&'boost','rise','fall']
    :['rise',q.act==='gather'?'launch':'gather','guard']
  return [...new Set([q.act,...others].filter(Boolean))].slice(0,3)
}
export function course(s,me,plan='fly'){
  const world=s.planets[me.planet],home=s.planets[s.sides[me.side].homePlanet]
  const dest=s.planets[where(s,me,1-me.planet)],held=s.fighters[me.carryingBody],here=me.zone==='planet'
  const nearShip=near(s.ships,q=>q.side===me.side&&!q.destroyed&&q.zone==='planet'&&q.planet===me.planet&&q.built&&!q.lifting&&!q.landing&&q.crew.length<SHIP_SEATS,q=>distance(q.localPos,me.localPos))
  const docked=nearShip.value&&nearShip.d<=12&&here
  const inShip=me.state==='aboard'?s.ships[me.shipId]:null
  const crossing=inShip??me
  const yard=distance(world.yardAt,me.localPos),heart=distance(world.heartAt,me.localPos)
  const atYard=yard<=12,atHeart=heart<=REVIVE_RANGE
  const cargo=me.carry.metalKg+me.carry.stoneKg
  const canFly=me.charge>=SOLO_LAUNCH_MIN&&me.kin.canFly
  const self=o=>o.i!==me.i&&o.zone===me.zone&&(!here||me.planet===o.planet)
  const spatial=o=>distance(o.worldPos,me.worldPos)
  const rival=near(s.fighters,o=>self(o)&&o.side!==me.side&&o.state==='up',spatial)
  const friend=near(s.fighters,o=>self(o)&&o.side===me.side&&o.state==='down',spatial)
  const salvage=s.stats.day&&!cargo&&!held&&!inShip?near(s.stats.day.fall,q=>q.zone===me.zone&&(!here||q.planet===me.planet),
    q=>here?distance(me.localPos,q.localPos):distance(me.worldPos,q.at)):null
  const lift=()=>show('Recover '+round(salvage.value.metalKg+salvage.value.stoneKg)+' kg','fetch',
    here?(salvage.d<=6?'Pick up the load.':'Get within 6 m to pick it up.'):'Hold as you pass within 6 m. Catch it to turn home.',
    salvage.value.at,'Crate',salvage.d)
  const show=(title,act,tip,at=null,label='',d=0,more={})=>({title,act,tip,at,label,d,home:home.name,
    launch:inShip?'Depart':docked?'Board':canFly?'Launch':'Fly out',...more})
  const mark=(at,h=3)=>worldPoint(world,at,h)
  if(me.state==='down'||me.state==='carried'){
    const lift=s.stats.day?.arks?.[-2-me.carriedBy]
    if(lift?.carryingBody===me.i){
      const dock=s.planets[lift.side]
      const remaining=lift.zone==='space'?Math.abs(lift.u-lift.side)*s.arch.totalM:0
      const tip=remaining>0?(remaining/1000).toFixed(1)+' km to '+dock.name:
        lift.planet!==lift.side?'Leaving '+s.planets[lift.planet].name+' for '+dock.name+'.':
        dock.heartAlive?'The lantern is bringing you to the heart.':'Waiting for the heart to relight.'
      const u=progress({destPlanet:lift.side,planet:lift.planet,u:lift.u})
      return show(lift.side===me.side?'Your lantern has you':dock.name+' has you',null,tip,null,'',0,{progress:u})
    }
    const rescue=dispatch(s,me),call=rescue?.state
    if(call==='Coming'){
      const lamp=s.stats.day.arks[me.side]
      const distanceM=distance(lamp.worldPos,me.worldPos)
      return show('Your lantern is coming',null,(distanceM>999?(distanceM/1000).toFixed(1)+' km':round(distanceM)+' m')+' away  ·  Watch a friend while you wait.')
    }
    if(call==='Sent')return show('Signal received',null,rescue.tip)
    if(call==='Call')return show('Down on '+world.name,'fetch','Call your own lantern here, or watch a friend.',null,'',0,{hail:true})
    const bearer=s.fighters[me.carriedBy]
    return show(bearer?bearer.name+' is carrying you':'You fell in '+(here?world.name:'the crossing'),null,
      bearer?'Reach a heart or cradle to stand again.':
      s.fighters.some(o=>o.side===me.side&&(o.state==='up'||o.state==='aboard'))?
        'Watch a friend. A rescue can bring you back.':
        s.stats.day?.arks[me.side]?.built&&!home.broken?'Your crew is down. Watch for a rescue lantern.':'Your crew is down. Watch the crossing.')
  }
  const task=taskAt(s,me,{show,mark,world,home,canFly,yard})
  if(task)return task
  if(!home.heartAlive&&s.sides[1-me.side].handOffered)return show('They offered you a place','accept','Accept their hand or keep fighting with your crew.')
  if(me.launching||inShip?.lifting)return show('Leaving '+world.name,me.launching?'fall':null,
    me.launching?'Descend to cancel before you reach the crossing.':'The crew is lifting off.')
  if(!here){
    const target=s.planets[crossing.destPlanet],u=progress(crossing)
    const text=target.name+'  ·  '+Math.floor(u*100)+'%'
    if(inShip)return show(text,null,inShip.crew.length+' aboard  ·  '+mj(inShip.fuelJ)+' MJ of fuel',null,'',0,{progress:u})
    const w=inHand(goods(s),me.i)
    if(w)return show(text,'guard',ports[w.origin].treasure+' aboard. Guard the crossing or drop it.',null,'',0,{progress:u,pack:'Drop',haul:true})
    if(friend.d<110&&!held)return show('Reach '+friend.value.name,'fetch','Hold as you pass. Catch them to turn for home.',friend.value.worldPos,'Rescue',friend.d,{progress:u})
    if(salvage?.d<185)return lift()
    if(loaded(s,me)&&rival.d<480)return show(text,'guard',
      'Hands full. Guard the crossing as '+rival.value.name+' passes.',rival.value.worldPos,'Rival',rival.d,{progress:u})
    if(rival.d<480)return show('Incoming  ·  '+rival.value.name,me.charge>=BEAM_COST?'beam':'guard',
      'Hold as you pass. Beams reach '+BEAM_REACH+' m.',rival.value.worldPos,'Rival',rival.d,{progress:u})
    if(!canHurry(me))return show(text,'guard','Coasting. Steer left or right. Gather light after landing.',null,'',0,{progress:u})
    return show(text,'boost',held?'Bring '+held.name+' home.':'Push forward to hurry. Pull back to save light.',null,'',0,{progress:u})
  }
  if(inShip){
    if(inShip.landing)return show('Arriving at '+world.name,null,'The crew will step ashore together.')
    return show(inShip.crew.length+' aboard  ·  '+mj(inShip.fuelJ)+' MJ','launch',
      inShip.fuelJ<SHIP_MIN_LAUNCH_FUEL?'Needs '+mj(SHIP_MIN_LAUNCH_FUEL)+' MJ of fuel.':'Launch now or wait for the crew.')
  }
  if(held){
    const cradle=near(s.ships,q=>q.side===held.side&&q.hasCradle&&q.built&&!q.destroyed&&q.zone==='planet'&&q.planet===me.planet,q=>distance(me.localPos,q.localPos))
    if(held.side!==me.side)return show('Carrying '+held.name,'fetch','Release them here.')
    if(cradle.d<=(world===home&&home.heartAlive?heart:Infinity)&&cradle.value)
      return show('Carry '+held.name+' to the cradle','fetch',cradle.d<=REVIVE_RANGE?'Let go to give light.':'Fly to the cradle before letting go.',mark(cradle.value.localPos),'Cradle',cradle.d)
    if(world===home&&home.heartAlive)return show('Bring '+held.name+' home','fetch',
      atHeart?'Release at the heart to give light.':'Fly to the heart before letting go.',mark(home.heartAt,8),'Heart',heart)
    return show('Take '+held.name+' back',canFly?'launch':'gather',
      canFly?'Leave for '+home.name+'.':'Gather 32 MJ before liftoff.')
  }
  const next=s.planets[s.stats.day?.routes?.aim[me.i]]
  if(next&&next!==world&&!next.broken&&!cargo)return show('Bound for '+next.name,canFly?'launch':'gather',
    canFly?'Launch to begin the crossing. Change course in Worlds.':'Hold to gather '+mj(SOLO_LAUNCH_MIN)+' MJ before launch.',null,'',0,{launch:'Launch'})
  if(!cargo&&evening(s.time)&&signed(s,me.i)){
    const birth=s.planets[homeSide(me.i)]
    if(world===birth&&!world.broken){
      if(heart>15)return show('Back on '+birth.name,'gather','Reach your birth heart to choose.',mark(world.heartAt,7),'Heart',heart)
      if(cold(s,me)||canReturn(s,me))return show('Home on '+birth.name,'gather','Your crew is still '+home.name+'.')
      if(!world.heartAlive)return show('The heart went dark again','guard','You have given your spark. The crew can try again at dawn.')
    }
    if(world!==birth&&!birth.broken&&me.kin.canFly&&(dest===birth||dest?.index===2)){
      const tip=dest===birth?'Fly empty to return. A full load goes to '+home.name+'.':'Cross through '+dest.name+' with empty hands.'
      return show('Visit '+birth.name+(dest===birth?'':' via Cinder'),canFly?'launch':'gather',tip)
    }
  }
  if(friend.d<=LINK&&world===home&&home.heartAlive&&distance(friend.value.localPos,home.heartAt)<=REVIVE_RANGE){
    return show('Help '+friend.value.name,'give',friend.value.downTime<REVIVE_DELAY_S?'Let them settle, then give light.':'Give light at the heart to revive them.',mark(friend.value.localPos),'Revive',friend.d)
  }
  if(friend.d<=CARRY_GRAB_RANGE||plan==='rescue'&&friend.d<300)
    return show('Bring '+friend.value.name+' home','fetch',friend.d<=CARRY_GRAB_RANGE?'Pick them up.':'Get within 6 m to carry them.',mark(friend.value.localPos),'Rescue',friend.d)
  const reach=me.hero?.id==='monkey'&&giftReady(s,me)?17:STRIKE_REACH
  if(!loaded(s,me)&&rival.d<=BEAM_REACH&&(!crewPlan(plan)||rival.d<=reach)){
    const a=rival.d<=reach?'strike':me.charge>=BEAM_COST?'beam':'guard'
    return show('Face '+rival.value.name,a,a==='strike'?(rival.d>STRIKE_REACH?'Your staff reaches them. Strike now.':'Close enough to strike.'):a==='guard'?'Block, then gather light.':'Fire now, or close to 10 m to strike.',mark(rival.value.localPos,5),'Rival',rival.d)
  }
  if(salvage?.d<=40)return lift()
  if(s.stats.day&&cargo&&world!==home)return show(round(cargo)+' kg for '+home.name,canFly?'launch':'gather',
    canFly?'Launch. Unload at your home yard.':'Hold to gather '+mj(SOLO_LAUNCH_MIN)+' MJ for the crossing.')
  if(s.stats.day&&cargo&&world===home)return show('Deliver '+round(cargo)+' kg','fetch',yard<=11?'Unload at the yard.':'Choose To yard to walk over and unload.',mark(world.yardAt),'Yard',yard)
  if(s.stats.day&&me.planet===2){
    if(!cargo){
      const vein=near(world.nodes,n=>!n.mined&&n.kind!=='light',n=>distance(me.localPos,n.localPos))
      if(vein.value)return show('Carry '+vein.value.kind+' to '+home.name,'fetch',
        vein.d<=7.5?'Hold to mine  ·  '+Math.floor(100*me.mineProgress/2)+'%':'Reach the seam. Get within 7 m.',mark(vein.value.localPos),'Mine',vein.d)
    }
    if(docked)return show('Board for '+dest.name,'launch','Carry the load aboard.',mark(nearShip.value.localPos),'Ship',nearShip.d)
    return show((cargo?round(cargo)+' kg for ':'Return to ')+dest.name,canFly?'launch':'gather',
      canFly?'Launch. Unload at your home yard.':'Hold to gather '+mj(SOLO_LAUNCH_MIN)+' MJ for the crossing.')
  }
  if(world!==home&&world.heartAlive)return show('Take light from '+world.name,'drain',
    heart<=22?'Hold to draw light from their heart.':'Reach the heart. Get within 22 m.',mark(world.heartAt,7),'Heart',heart)
  if(s.stats.day&&world===home&&!cargo&&home.heartAlive){
    const front=forecast(s,me.side)
    if(front&&!front.g.done){
      const {g,seconds,stats}=front,at=mark(home.heartAt,6),paid=station(g,me.i)
      const load=front.enough?'Ready':Math.ceil((g.emberJ-stats.catchJ)/1e5)/10+' MJ short'
      const heading='Ember '+front.where+'  ·  '+ceil(seconds)+' s  ·  '+load
      const free=share(s,g,me,{raise:true})
      if(heart>15)return show(heading,'rise','Return to your heart to lend light.',at,'Heart',heart)
      if(free)return show(heading,'raise','Lend '+free+' MJ. Keep at least 8 MJ.',at,'Heart',heart)
      if(paid){
        const mine=paid.aim===g.heading?'Braced '+front.where:'Lean '+front.where
        return show(paid.role+'  ·  '+paid.mj+' MJ  ·  '+mine,'raise',heading,at,'Heart',heart,{bracing:true,topUp:paid.mj<12})
      }
      if(home.stockpile.metalKg<12||home.stockpile.stoneKg<6)return show(heading,'gather','The yard needs more stone and metal.',at,'Heart',heart,{night:true})
      if(me.charge<9*MJ)return show(heading,'gather','Gather 9 MJ to lend one.',at,'Heart',heart,{night:true})
    }
  }
  if(docked)return show('A ship is ready','launch','Board for a rested crossing with up to six.',mark(nearShip.value.localPos),'Ship',nearShip.d)
  if(cargo>0)return show('Deliver '+round(cargo)+' kg','fetch',yard<=11?'Unload at the yard.':'Choose To yard to walk over and unload.',mark(world.yardAt),'Yard',yard)
  if(crewPlan(plan)||!me.kin.canFly){
    if(nearShip.value)return show('Catch the ship','launch','Move within 12 m to board.',mark(nearShip.value.localPos),'Ship',nearShip.d)
    const hull=s.ships.find(q=>q.side===me.side&&!q.destroyed&&!q.built)
    const rescue=hull?.hasCradle??wantsCradle(s,me.side,world)
    const vessel=rescue?'cradle ship':'ship'
    const metal=rescue?CRADLE_METAL_KG:SHIP_METAL_KG,stone=rescue?CRADLE_STONE_KG:SHIP_STONE_KG
    const need=world.stockpile.metalKg<metal?'metal':world.stockpile.stoneKg<stone?'stone':''
    if(need&&!hull){
      const rock=near(world.nodes,n=>!n.mined&&n.kind===need,n=>distance(me.localPos,n.localPos))
      if(rock.value)return show('Mine '+need+' for the '+vessel,'fetch',rock.d<=7.5?'Hold to mine  ·  '+round(me.mineProgress/2*100)+'%':'Get within 7 m. Hold to mine.',mark(rock.value.localPos),need==='metal'?'Metal':'Stone',rock.d)
    }
    return show(hull?(rescue?'Cradle':'Hull')+'  ·  '+Math.floor(hull.progress*100)+'%':'Build a '+vessel,'build',atYard?'Hold to join the crew at work.':'Go to the yard. Four builders are faster.',mark(world.yardAt,4),'Yard',yard)
  }
  if(plan==='rescue')return show('Guard the heart','gather','Gather light and watch for a fallen friend.',mark(home.heartAt,7),'Heart',heart)
  if(!canFly)return show('Gather '+mj(SOLO_LAUNCH_MIN)+' MJ to fly','gather',
    s.atom.reserveJ>0?'Hold to gather light. Stand still to fill faster.':'The sky is empty. Mine a light vein.',null,'',0,{progress:me.charge/SOLO_LAUNCH_MIN})
  return show('Fly to '+dest.name,'launch','Fly now, or keep gathering for the fight.')
}

import {goods,inHand,closest,placement,walkingWith} from './parcels.mjs'
import {groundHeightAt} from './spec.mjs'
// The yard button drives the same movement and deposit requests as a pilot.
// No warp, extra fuel, remote deposit or hand-off to the computer pilot.
import {course} from './helm.mjs'
export function yardWalk(){
  let trip=null,pressed=false,eaten=false,approach=null
  function clear(){trip=approach=null;pressed=eaten=false}
  function steer(s,me,raw,plan,blocked=false){
    const down=!!raw.grab,tap=down&&!pressed
    pressed=down
    if(!down)eaten=false
    const moving=Math.hypot(...raw.move)>.14
    const busy=blocked||raw.launch||raw.strike||raw.beam||raw.guard||raw.gather||raw.raise||raw.give||raw.build||raw.siphon||raw.breakPlanet
    const p=s.planets[me.planet]
    const cargo=me.carry.stoneKg+me.carry.metalKg
    const can=me.state==='up'&&!me.launching&&me.zone==='planet'&&!p.broken&&p.index===s.sides[me.side].homePlanet&&cargo>0&&me.carryingBody<0
    if(trip&&(busy||!can||trip.who!==me.i||trip.place!==p.index))trip=null
    // A second press or any manual motion takes the wheel immediately.
    // The approach ends within the reach of a hand. Lifting is a new choice.
    if(approach&&(busy||moving||tap||raw.cargo==='throw'||me.stagger>0||me.state!=='up'||me.launching||
        me.zone!=='planet'||approach.who!==me.i||approach.planet!==p.index||raw.course!==undefined))approach=null
    if(raw.cargo==='take'&&approach){approach=null;delete raw.cargo;return raw}
    if(raw.cargo==='take'&&!moving&&!busy&&goods(s)&&me.zone==='planet'&&me.state==='up'&&
       !cargo&&me.carryingBody<0&&!me.launching&&me.stagger<=0){
      const target=inHand(goods(s),me.i),near=closest(s,me,groundHeightAt)
      const task=course(s,me,plan)
      if(target&&me.planet===me.side&&task.haul){
        approach={who:me.i,planet:me.planet,home:true,origin:target.origin,best:Infinity,since:s.time}
        delete raw.cargo
      }else if(!target&&near&&near.gap>8&&task.party&&task.at){
        approach={who:me.i,planet:me.planet,home:false,origin:near.w.origin,best:Infinity,since:s.time}
        if(walkingWith(goods(s),me.i))delete raw.cargo
      }
    }
    if(approach){
      const q=approach.home?{planet:p.index,pos:p.yardAt}:
        placement(s,goods(s).lots[approach.origin],groundHeightAt)
      if(!q||q.planet!==p.index||(approach.home&&!inHand(goods(s),me.i))||s.time-approach.since>2.4){
        approach=null;return raw
      }
      const delta=q.pos.map((x,j)=>x-me.localPos[j]),d=Math.hypot(...delta)
      if(d<(approach.home?11:4.2)){approach=null;return raw}
      if(d<approach.best-.65){approach.best=d;approach.since=s.time}
      raw.move=delta.map(x=>x/Math.max(5,d))
      return raw
    }
    if(tap&&trip){trip=null;eaten=true}
    else if(tap&&can&&!busy){
      const aim=course(s,me,plan)
      if(aim.label==='Yard'&&aim.act==='fetch'){
        eaten=true
        if(aim.d<=11)raw.deposit=true
        else if(!moving)trip={who:me.i,place:p.index,best:aim.d,since:s.time}
      }
    }
    if(eaten)raw.grab=false
    if(!trip)return raw
    const [x,y,z]=p.yardAt.map((v,i)=>v-me.localPos[i])
    const d=Math.hypot(x,y,z),r=Math.hypot(x,z)
    if(d<=11){raw.deposit=true;trip=null;return raw}
    if(moving||me.stagger>0){trip=null;return raw}
    if(d<trip.best-.75){trip.best=d;trip.since=s.time}
    if(s.time-trip.since>2.4){trip=null;return raw}
    const div=Math.max(6,r)
    raw.move=[x/div,me.kin.canFly&&y< -6?-0.65:0,z/div]
    return raw
  }
  return {clear,steer,finish(){trip=approach=null},get on(){return !!(trip||approach)}}
}

export function unloaded(e,s){
  const p=s.planets[e.planet],kg=Math.round(e.stoneKg+e.metalKg)
  const lamp=s.stats.day?.arks[e.side]
  if(!lamp||e.planet!==e.side||lamp.built)return kg+' kg delivered to '+p.name
  const left=[]
  if(lamp.stoneKg<108)left.push(Math.ceil(108-lamp.stoneKg)+' kg stone')
  if(lamp.metalKg<156)left.push(Math.ceil(156-lamp.metalKg)+' kg metal')
  return kg+' kg delivered  ·  Lantern needs '+left.join(' + ')
}

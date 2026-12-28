// Show actions at the hands or the landmark they affect.
import {goods,inHand,walkingWith,closest,beacon} from './parcels.mjs'
import {lift} from './keeps.mjs'
import {ports} from './ports.mjs'
import {groundHeightAt} from './spec.mjs'
import {conditions} from './weather.mjs'
export function taskAt(s,f,{show,mark,world,home,canFly,yard}){
 const a=goods(s)
 if(!a||f.state!=='up'||f.launching)return null
 const w=inHand(a,f.i),party=walkingWith(a,f.i),room=s.stats.day.routes
 const next=room.aim[f.i]
 if(w){
   const count=w.unit.ids.length,p=ports[w.origin]
   const load=p.treasure+' · '+p.mass+' kg'+(count>1?' / '+count+' hands':'')
   if(f.zone==='space')return null
   if(f.planet===f.side)return show(load,'venture','Bring it within '+beacon(s,f.side)+' m of your yard.',
     mark(world.yardAt,5),'Yard',yard,{pack:'To yard',haul:true})
   const hazard=conditions(s,f,groundHeightAt)
   return show(load,canFly?'launch':'gather',hazard?hazard.name+' · move beyond the warning ring.':
     canFly?'Launch for '+home.name+'. Your hands are full.':'Gather 32 MJ. Carry it home or pass it.',null,'',0,{pack:'Drop',haul:true})
 }
 if(f.zone!=='planet'||f.carryingBody>=0||f.carry.stoneKg||f.carry.metalKg)return null
 // A chosen route home takes precedence over nearby cargo. The helm's
 // launch action must be reachable by touch even beside a sleeping heart.
 if(next===f.side&&next!==f.planet&&!s.planets[next].broken&&!party)
   return show('Home to '+home.name,canFly?'launch':'gather',
     canFly?'Launch to return to '+home.name+'.':'Gather light for the crossing.',null,'',0,
     {liftHint:'Return to '+home.name+'.'})
 if(next>=0&&next!==f.planet&&next!==f.side&&!s.planets[next].broken){
   const p=ports[next],n=lift(a.lots[next],6)
   const liftHint=p.treasure+' needs '+n+(n===1?' hand.':' hands.')
   const tip=party?party.ids.length+' setting out · '+liftHint:
     canFly&&n===1?'Launch now. You can lift the '+p.treasure.toLowerCase()+' alone.':
     liftHint+(canFly?' Call a crew or launch solo.':'')
   return show('Bound for '+p.name,canFly?'launch':'gather',tip,null,'',0,
     {pack:party?'Leave crew':'Call crew',party:true,liftHint})
 }
 const q=closest(s,f,groundHeightAt)
 if(!q&&party?.leg==='return'&&f.planet!==f.side)return show(
   'Escort '+ports[party.origin].treasure.toLowerCase(),canFly?'launch':'gather',
   'A crewmate has it. Cover the flight to '+home.name+'.',null,'',0,{pack:'Leave crew',party:true})
 if(!q||q.gap>85&&!party||f.planet===f.side&&q.gap>20)return null
 if(f.planet<3&&!party&&q.gap>13)return null
 const p=ports[q.w.origin],n=lift(q.w,6),inRange=q.gap<=8
 const hazard=conditions(s,f,groundHeightAt)
 const tip=hazard?hazard.name+' · guard or step out of the ring.':
    inRange?n>1?'Lift together with '+(n-1)+(n===2?' friend.':' friends.'):'Lift it here. Bring it to your home yard.':
    'Come within 8 m'+(n>1?' with '+n+' hands.':'.')
 return show(p.treasure+' · '+p.mass+' kg',hazard?.active?'guard':inRange?'venture':null,tip,mark(q.point,2),
   p.treasure,q.gap,{pack:inRange?'Lift':party?'Approach':'Call crew',party:true})
}

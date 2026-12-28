// The force round a fighter, the same in the city and in a duel as in the field: fire that burns with what they do, and the shield where a blow lands.
import {makeAura} from './games/aura/look.mjs'
import {makeShield} from './games/shield/look.mjs'
import {shelter} from './games/blades/light.mjs'
const FULL=4e7,SEEN=320
export function makeForce(){
 const aura=makeAura(),shield=makeShield();let guards=new WeakMap(),on=false
 return {
  get count(){return aura.count},
  begin(view,{calm=false,time=0}={}){const base=view.old??view;on=!!base.gl?.createShader&&!shield.dead;shield.begin(calm);aura.begin(calm);base.shield=on?b=>{aura.draw(b,time);shield.draw(b,time)}:null},
  hear(events,where,time){shield.hear(events,where,time)},
  /** at: where the fighter is in the fight. base: where this city stands in the world that is drawn. */
  body(view,f,{at,base=[0,0,0],eye,hue,time,dt,grid}){
   if(!on||f.within>=0||eye&&Math.hypot(at[0]-eye[0],at[1]-eye[1],at[2]-eye[2])>SEEN)return 0
   const x=at.map((v,k)=>v+base[k]),k=shelter(guards.get(f)??guards.set(f,{}).get(f),f.guard>=0&&!f.out,time)
   if(!f.out)shield.add(f,{at:x,open:k*k*(3-2*k),hue,time,share:f.charge/FULL,size:f.size??1})
   return aura.add(view,f,{at:x,ground:at,hue,time,dt,grid,whole:1,near:true})}
 }
}

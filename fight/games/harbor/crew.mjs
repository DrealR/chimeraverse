// Keep the original Breakwater controller. It asks for ordinary arena input.
// No hit, steering impulse or beam is awarded by the model or the stage.
import {remember} from '../../join-field/hands.mjs'
import {navigator} from './outlet.mjs'
import {captain,choices} from './captains.mjs'
import {fitShifter,shiftControl} from './city-shifter.mjs'
import {machines} from './machines.mjs'
import {styles} from './rush-motion.mjs'
import {V,unit,size,mul} from './rise-vector.mjs'
const vec=a=>V(...a)
const house=[
 ['Chai','beam','Counterfire',.66,.61],
 ['Mei','cut','Close pursuit',.45,.91],
 ['Ra','ram','Fast entry',.35,.94],
 ['Wizard','stone','Throw city',.8,.65]
]
export function arrivals(p,i){
 if(i>=16&&i<19)return captain(p,i)
 if(i>=12&&i<16){
   const [name,first,trait,care,bold]=house[i-12]
   return {...p,name,first,skin:name.toLowerCase(),temper:{...p.temper,first,care,bold},
     meta:Object.freeze({...p.meta,kind:'Spark City · local',trait})}
 }
 if(i>=3&&i<8){
   const index=Math.max(0,i-4),m=machines[index],rig=index&1?'vesper':'kestrel'
   const chassis=Object.freeze({rig,index,kind:'shift'})
   const fit={mass:p.mass*(index===2?1.1:1),mind:{}}
   fitShifter(fit,rig,0)
   return {...p,first:'beam',temper:{...p.temper,first:'beam'},name:i===3?'Mo Shift':m.name+' '+m.number,mass:fit.mass,chassis,
     meta:Object.freeze({...p.meta,chassis:i===3?'Harbor Shift':m.name,trait:m.trait})}
 }
 if(i>=8&&i<12||i>=19&&i<=21){
   const index=i>=19?i-18:i-8,m=styles[index]
   return {...p,name:m.name+(i>=19?' II':''),first:'cut',temper:{...p.temper,first:'cut'},mass:p.mass*m.mass,chassis:Object.freeze({kind:'rush',index}),
     meta:Object.freeze({...p.meta,chassis:'Rush',tool:m.tool,trait:m.power})}
 }
 return p
}
export function drivers(people,stats,{STEP,FULL,BOOST,CRUISE}){
 const bypass=people.map(p=>people.length===30&&p.pilot==='Breakwater'&&!p.own&&p.chassis?.kind==='shift'?navigator(STEP):null)
 const carriers=people.map(({chassis:h},i)=>{
   if(h?.kind!=='shift')return null
   const body={mind:{},mass:1}
   fitShifter(body,h.rig,0)
   stats[i].morph=body.morph
   return body
 })
 return remember((s,i,foe,input)=>{
    const body=carriers[i],f=s.f[i],h=people[i].chassis
    if(!h||f.out||!foe||foe.out)return input
    const v=vec(f.v),p=vec(f.x),target=vec(foe.x),delta=V(target.x-p.x,target.y-p.y,target.z-p.z)
    const dir=unit(delta),gap=size(delta)
    input=choices(h,input,{f,foe,s,gap,dir,FULL})
    if(h.kind==='drake')return input
    if(!body){
      if(f.down>0||f.hold||f.heldBy.length||input.power)return input
      // The original Rush styles keep their reach, speed and cadence. Even a
      // bloom is one player's swing in the arena, never ten free hit events.
      const spec=styles[h.index],beat=s.time/(spec.span+spec.delay),cycle=beat%1
      const arc=h.index===0?(cycle<.28?.28:0):h.index===1?.64:h.index===2?Math.floor(beat)%2?-.53:.53:.23
      const steer=gap<18&&gap>3?unit(V(dir.x+dir.z*arc,dir.y,dir.z-dir.x*arc)):vec(input.move)
      const stride=Math.min(1,spec.drive*(gap<5?.5:1)),swing=gap<spec.reach+2&&cycle<.24&&!input.guard
      const flip=(h.index===2&&Math.floor(beat)%2?-1:1)
      return {...input,move:[steer.x*stride,steer.y*stride,steer.z*stride],stroke:swing?[[0,1.4,0],[.05*flip,0,.11]]:input.stroke}
    }
    Object.assign(body,{p,v,look:vec(f.face),charge:f.charge/FULL,alive:true,
      held:f.heldBy[0]??-1,hold:f.hold?.to??-1,stun:s.time+Math.max(0,f.down||0),
      support:f.onFoot||(s.grid.district?f.x[1]>=s.grid.cell&&f.x[1]<=s.grid.cell+3.8&&s.grid.get(Math.floor(f.x[0]/s.grid.cell+s.grid.X/2),0,Math.floor(f.x[2]/s.grid.cell+s.grid.Z/2)):f.x[1]<=3.4)?0:-2,move:!!f.act,veil:!!f.step,fireAt:s.time+Math.max(0,f.wait||0),drained:f.charge<1e6})
    body.mind.seen={p:target}
    const floor=s.grid.district?s.grid.cell:6,scale=floor/6,row=180*scale
    const onDrive=s.grid.district&&s.time<9&&Math.abs(p.z+row)<13*scale&&Math.abs(target.z+row)<20*scale&&gap>25&&Math.abs(p.y-floor-2.7)<2.8
    body.route=onDrive?V(p.x+Math.sign(target.x-p.x)*Math.min(49,Math.abs(target.x-p.x)),floor+2.7,p.z+Math.max(-5,Math.min(5,(target.z-p.z)*.18))):null
    // Follow the avenue before turning onto a target. A short rolling waypoint
    // lets Breakwater's own folding, torque and braking set the pace.
    const home=f.home[0]+54*scale,direction=Math.sign(home),along=(p.x+54*scale)*direction
    const run=s.grid.district&&s.time<5.4*scale&&along>14&&Math.abs(p.z+row)<14*scale&&p.y<floor+7&&p.y>=floor&&gap>18
    if(run)body.route=V(p.x-direction*48,floor+2.75,f.home[2])
    const c={velocity:mul(vec(input.move),input.boost?BOOST:CRUISE),look:dir,
      action:input.power??(input.stroke?'cut':input.grab?'grab':null)}
    if(run){c.velocity=V(-direction*44,0,(f.home[2]-p.z)*2);c.look=V(-direction,0,0)}
    const lift=bypass[i]?.(s,f,foe)
    if(lift){
      body.route=vec(lift.point)
      c.velocity=mul(vec(lift.axis),CRUISE);c.look=vec(lift.axis);c.action=null
    }
    shiftControl({tick:s.tick,hz:1/STEP,t:s.time},body,c)
    const m=body.morph
    if(body.held>=0||body.hold>=0||body.stun>s.time||body.move||body.veil)return input
    const lock=m.form!=='Walker'||s.tick<m.until
    const a=c.velocity,boost=size(a)>CRUISE||!!lift?.into,cap=boost?BOOST:CRUISE
    const result={...input,move:[a.x/cap,a.y/cap,a.z/cap],boost,
      power:c.action==='beam'?'beam':lock||!c.action?null:input.power,
      stroke:lock?null:input.stroke,grab:lock?false:input.grab,
      gather:input.gather||f.charge<16e6&&!lock&&!input.stroke}
    return lift?{...result,liftout:true,choice:lift.into?'breach':'route',stroke:null,
      grab:false,guard:false,power:null,pull:false,push:false,gather:!lift.into}:result
 },bypass)
}

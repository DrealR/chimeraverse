// Original Harbor walkers and Rush silhouettes. Position, attack and momentum
// come only from the arena. The paint path has no access to the input queue.
import {drawLight,crossings,warm} from '../blades/light.mjs'
import {lean,bendJoints,NONE} from '../contact/look.mjs'
import {limbs,whole,posed} from '../limbs/moves.mjs'
import {fallen,sheds,reach} from '../wreck/look.mjs'
import {motion,sole,movingFrame,centreOf} from '../harbor/suspension.mjs'
import {axle} from './suspension.mjs'
import {shop} from './rush-plates.mjs'
import {uniformFor} from './foundry.mjs'
import {bones,sketch,styles} from './rush-motion.mjs'
import {kits,machinePaint,drake,harborHelp} from './outfit.mjs'
import {metal} from './metal.mjs'
import {frameAt,clamp} from './casting.mjs'
import {machines} from './machines.mjs'
const {hypot,atan2,sin,cos,min,max}=Math
const rgb=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]
const colors=machines.map(m=>rgb(parseInt(m.color.slice(1),16)))
const rigCache=new WeakMap()
const point=o=>[o.x,o.y,o.z]
const other=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
export function pose(f,h,x,time,grid=null,now=time,calm=false,opponent=undefined){
 let a=rigCache.get(f)
 if(!a){
   a={kind:h.index,kit:h.design?h:null,suit:h.suit,pilot:f.i,id:f.i,lastTaken:-5,rig:bones(h.index),bankSide:1,sway:0,size:1,serial:0,side:1,
      gait:0,stagger:0,alive:true,out:Infinity,begin:-5,duration:styles[h.index].span,broken:Array(10).fill(false)}
   rigCache.set(f,a)
 }
 const b=motion(f,x,time,grid,null,h.index)
 if(a.time===time)return a.rig
 const act=f.act
 if(act&&(a.act!==act||a.left!==act.left)){
   a.serial++;a.side=a.serial%2?1:-1;a.alt=!!(a.serial%3===0)
 }
 if(act){
   const lead=max(.04,act.ready||.2),age=act.age??0
   const part=act.live?.46+.21*(1-Math.exp(-max(0,age-lead)*9)):min(.46,.46*age/lead)
   a.begin=time-part*a.duration
 }
 // Do not play a damaging strike just for drifting past another fighter.
 if(!act&&a.act)a.begin=time-.66*a.duration
 a.left=act?.left;a.act=act
 if(f.out&&a.alive){a.out=time;a.alive=false}
 if(!f.out&&!a.alive){a.out=Infinity;a.alive=true}
 if(f.down>.05){a.stagger=time+.12;a.lastTaken=time}
 const ground=b.floor,air=b.flight
 const soleY=ground==null?x[1]-2.05:max(x[1]-2.05,ground+.015)
 const side=(f.i&1)?-1:1
 Object.assign(a,{time,x:x[0],y:soleY,z:x[2],vx:f.v[0],vy:f.v[1],vz:f.v[2],yaw:b.yaw,
   smooth:true,visualVX:b.vx,visualVZ:b.vz,footYaw:b.footYaw,flinch:b.hit,gait:b.gait,
   lean:b.lean+.16*air*side,brace:b.brace,sway:b.bank+.26*air*b.pulse,
   heightAbove:air,flight:air,settle:b.load,groundY:ground,walk:b.foot,bankSide:side})
 const speed=hypot(...f.v),thrust=air*clamp(speed/38)*(calm?.5:1)
 a.glide={armed:thrust,thrust,lead:side,wave:b.pulse,bank:b.bank,skid:b.lean,fold:clamp(-b.vy/30),brake:b.load}
 sole(a,b,time)
 sketch(a,time)
 const impact=lean(f,now,b.yaw,calm)
 const banking=thrust?{...impact,pitch:impact.pitch+thrust*(.48-.4*b.vy/(speed||1)),roll:impact.roll+thrust*b.roll}:impact
 bendJoints(a.rig,x,b.yaw,banking)
 if(!act?.live)for(const beam of a.rig.beams)beam.live=false
 // Keep the grip and length fixed when turning the leading blade into contact.
 if(opponent&&act?.live&&h.index!==1){
   const edge=a.rig.beams.find(e=>e.lit&&e.live)
   if(edge){
     const delta=opponent.map((q,i)=>q-point(edge.base)[i]),d=hypot(...delta)
     const blade=point(edge.tip).map((q,i)=>q-point(edge.base)[i]),length=hypot(...blade)
     if(d>.01&&d<length+2){
       const weight=now-f.contactAt<.08?1:.65
       const dir=blade.map((v,i)=>v*(1-weight)+weight*length*delta[i]/d),scale=length/(hypot(...dir)||1)
       for(const [i,key] of ['x','y','z'].entries())edge.tip[key]=edge.base[key]+scale*dir[i]
     }
   }
 }
 return a.rig
}
function rush(view,f,h,x,time,fine,grid,now=time,opponent=undefined){
 const r=pose(f,h,x,time,grid,now,false,opponent),c=rgb(h.suit?.lit??styles[h.index].light),lit=f.out?.08:f.act?.live?2.8:1.2
 const line=(a,b,w,k=1)=>view.glow(point(a),point(b),w,9,c[0]*k,c[1]*k,c[2]*k,.9)
 const plate=(p,w,id=5,t=0)=>view.cube(p.x,p.y,p.z,w,0,sin(t*.5),0,cos(t*.5),id,0,115+f.i,3)
 const rail=(a,b,w)=>{
   const n=fine?min(7,Math.ceil(hypot(a.x-b.x,a.y-b.y,a.z-b.z)/(w*.9))):2
   for(let j=0;j<n;j++){const k=j/n
     plate({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,z:a.z+(b.z-a.z)*k},w,j===0?3:5,.55)}
   line(a,b,w*.32,.44*lit)
 }
 const yaw=atan2(f.face[0],f.face[2])
 rail(r.belt,r.chest,.57);plate(r.chest,.83,3,yaw);rail(r.chest,r.neck,.42);plate(r.top,.61,5,yaw)
 const visor=k=>({x:r.top.x+.321*sin(yaw)+k*cos(yaw),y:r.top.y+.035,z:r.top.z+.321*cos(yaw)-k*sin(yaw)})
 line(visor(-.246),visor(.246),.106,lit*2)
 for(const {hip,knee,ankle,toe} of r.feet){rail(r.belt,hip,.32);rail(hip,knee,.35);rail(knee,ankle,.32);rail(ankle,toe,.29)}
 for(const {base,joint,hand} of r.arms){rail(base,joint,.24);rail(joint,hand,.21);plate(hand,.26,3,yaw)}
 for(const b of r.beams)if(b.lit&&!f.out){
   line(b.base,b.tip,b.live?.24:.145,lit*1.65)
   view.glow(point(b.base),point(b.tip),.046,9,2.35,2.25,2.1,.96)
 }
}
const embers=new WeakMap() // how warm each body glows, kept beside the body, never in it
export function castHarbor({g,at,view,eye,follow,foe,time,full,phone,shown=[],pen=null}){
 if(!view.gl||!view.cube||!view.gl.getParameter)return
 const ready=metal(view.gl),tailor=shop(view.gl)
 const list=[],steel=[]
 for(const f of g.s.f){
   const i=f.i,h=uniformFor(g.people[i])
   if(!h)continue
   const x=at[i],distance=hypot(x[0]-eye[0],x[1]-eye[1],x[2]-eye[2])
   const hero=i===follow||i===foe||shown.includes(i)
   if(f.out&&!hero&&g.result&&g.final&&g.seat<0&&g.bell?.kind==='break'){full.add(i);continue}
   if(f.out&&!hero&&distance>reach(f,g))continue
   if(h.kind==='drake'){
     if(ready?.hulls['surge-drake']){const from=list.length;drake(list,view,f,x,time);fallen({f,g,list,from,hulls:ready.hulls,view,distance,phone,x});full.add(i)}
     continue
   }
   if(h.kind==='rush'){
     if(phone&&!hero&&distance>95)continue
     if(tailor){
       const r=pose(f,h,x,time,g.s.grid,g.s.time,g.calm,g.show&&g.many===30?(at[f.act?.at]??null):undefined),a=rigCache.get(f)
       const lod=f.out?2:hero?(phone?1:0):distance<37?1:2
       list.push({i,x,rush:a,lod,time,distance});sheds({f,g,entry:list.at(-1),view,distance,phone,x})
       if(!f.out){
         const c=rgb(a.suit?.lit??styles[a.kind].light)
         for(const b of r.beams)if(b.lit){
            const base=point(b.base),tip=point(b.tip),size=r.scale??1
            drawLight(pen??view,{base,tip,body:x,hue:c,eye,time:g.s.time,size,hot:b.live,n:r.beams.length,d:distance,wet:clamp((-x[1]-1)/10),calm:g.calm,phone,hero:hero,lamp:hero&&b===r.beams[0],memory:b.arc??=[]})
            if(distance<120&&steel.length<40)steel.push({i,base,tip,hue:c,size})
         }
       }
     }else rush(view,f,h,x,time,hero||distance<38,g.s.grid,g.s.time,g.show&&g.many===30?(at[f.act?.at]??null):undefined)
     full.add(i);continue
   }
   if(!ready)continue
   const m=g.stats[i].morph,v=hypot(...f.v),rig=h.rig,c=i===3?[.43,1,.8]:machinePaint[h.index-2]??colors[h.index]
   const scale=.90,drive=motion(f,x,time,g.s.grid,m,h.index)
   const more=o=>!o||o.poses>25,able=more(ready.hulls[rig])&&more(ready.hulls[kits[h.index]])?limbs(f,drive,m,g.s.time):null // only a body that has the fighting poses may be asked for them
   const all=whole(f,g.s.time,g.calm),yaw=drive.yaw+all.spin,bent=lean(f,g.s.time,drive.yaw,g.calm),pitch=drive.pitch+bent.pitch+bent.turn+all.flip,roll=drive.roll+bent.roll
   const heat=f.out?0:warm(embers.get(f)??embers.set(f,{}).get(f),clamp(.28+.5*m.wing+.24*(f.act?1:0)),g.s.time)
   const pivot=scale*(2.35*(1-m.car-m.wing)+.72*m.car+(rig==='vesper'?2.52:1.25)*m.wing)
   const frame=posed(able,movingFrame(able?{...drive,reach:0}:drive,f,m,frameAt))
   const spring=(1-m.wing-m.car)*(.068*Math.cos(drive.gait*2)*drive.foot-.15*drive.load+.066*drive.pulse*drive.flight)
   const base=axle(g.s.grid,x,m.car,scale)
   const centre=centreOf(base,pivot,pitch,yaw,roll,spring),from=list.length
   list.push({i,x:bent===NONE?centre:centre.map((q,k)=>q+bent.shift[k]),rig,angles:[pitch,yaw,f.out?-1.57:roll],pivot,scale,frame,tint:c,heat})
   const coat=kits[h.index]
   if(coat&&ready.hulls[coat]&&(hero||distance<(phone?64:170)))list.push({...list.at(-1),rig:coat})
   fallen({f,g,list,from,hulls:ready.hulls,view,distance,phone,x})
   full.add(i)
   if(f.out||m.wing+m.car<.2)continue
   const ahead=[sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch)]
   for(const side of [-1,1]){
     const at=[x[0]+side*cos(yaw)*.86,centre[1]-.16,x[2]-side*sin(yaw)*.86]
     const from=at.map((a,k)=>a-ahead[k]*1.3)
     const to=from.map((a,k)=>a-ahead[k]*(.35+min(v/24,5)))
     view.glow(from,to,.08+.095*m.wing,9,c[0]*1.55,c[1]*1.55,c[2]*1.55,.84)
   }
 }
 if(steel.length>1)crossings(pen??view,g.s,steel,g.s.time,{calm:g.calm})
 if(ready)harborHelp(g,at,eye,view,list,phone,ready.hulls)
 return list
}

import {onOwnFeet} from './carriage.mjs'
import {eyes} from '../../own-bodies/plated.mjs'
import {ownBody} from '../../own-bodies/plated.mjs'
import {ownPlates} from '../../own-bodies/plates.mjs'
import {pushes} from '../../own-bodies/push.mjs'
import {wheel} from '../far.mjs'
import {cellAt} from '../camera.mjs'
import {pressure,kickBack,bankBack} from '../../clash/strike.mjs'
import {legend,carrying} from '../books/company.mjs'
import {wield} from '../books/figures.mjs'
// Original Harbor walkers and Rush silhouettes. Position, attack and momentum
// come only from the arena. The paint path has no access to the input queue.
import {drawLight,warm} from '../blades/light.mjs'
import {extension,lightHands} from '../blades/ignition.mjs'
import {approach,tuck,loaded,carry} from '../moving/sky-body.mjs'
import {finishBlade} from '../moving/connection.mjs'
import {transfer,exhaust,watch} from './support.mjs'
import {sizeOf,tall} from '../../size.mjs'
import {bank,lookDown,fit} from './air-turn.mjs'
import {articulate} from './articulation.mjs'
import {carve} from './carve.mjs'
import {bendJoints,NONE} from '../contact/look.mjs'
import {tilt as lean} from '../../own-bodies/blow.mjs' // the chain has taken over most of it
import {limbs,whole,posed} from '../limbs/moves.mjs'
import {fallen,sheds,reach} from '../wreck/look.mjs'
import {motion,sole,movingFrame,centreOf} from '../moving/stride.mjs'
import {axle} from './suspension.mjs'
import {shop,stamps,dress} from './rush-plates.mjs'
import {glacial,rememberSuit} from '../first-light/iron.mjs'
import {holding,outfit,strokeOf,blocks,meetings} from '../books/own-things.mjs'
import {uniformFor} from './foundry.mjs'
import {bones,sketch,styles} from './rush-motion.mjs'
import {kits,machinePaint,drake,harborHelp} from './outfit.mjs'
import {burn} from './engine-fire.mjs'
import {metal} from './metal.mjs'
import {frameAt,clamp} from './casting.mjs'
import {machines} from './machines.mjs'
const {hypot,atan2,sin,cos,min,max}=Math
const rgb=n=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]
const colors=machines.map(m=>rgb(parseInt(m.color.slice(1),16)))
const rigCache=new WeakMap()
const point=o=>[o.x,o.y,o.z]
const other=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k)
export function pose(f,h,x,time,grid=null,now=time,calm=false,opponent=undefined,lookAt=opponent,load=null){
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
 const low=2.05+tall(f),soleY=ground==null?x[1]-low:max(x[1]-low,ground+.015)
 a.gone=!!f.arms&&f.arms.holds[0]<0&&f.arms.holds[1]<0 // a blade that is somewhere else is not in the hand
 const side=(f.i&1)?-1:1
 Object.assign(a,{time,x:x[0],y:soleY,z:x[2],vx:f.v[0],vy:f.v[1],vz:f.v[2],yaw:b.yaw,
   size:sizeOf(f),smooth:true,visualVX:b.vx,visualVZ:b.vz,footYaw:b.footYaw,flinch:b.hit,gait:b.gait,
   lean:b.lean+.16*air*side,brace:b.brace,sway:b.bank+.26*air*b.pulse,
   heightAbove:air,flight:air,settle:b.load,groundY:ground,walk:b.foot,bankSide:side})
 const m=opponent!==undefined?approach(a,f,b,calm):null
 if(!m)a.glide=null
 sole(a,b,time)
 sketch(a,time)
 const impact=lean(f,now,b.yaw,calm)
 if(m)tuck(a,b)
 bendJoints(a.rig,x,b.yaw,m?loaded(m,b,impact):impact)
 let reach
 if(m){bank(a,b,f);carve(a,b,f);carry(a,b,x);transfer(a,b);reach=ownBody(a,b,f,x);watch(a,b,eyes(f,time,x,lookAt,b.yaw),lookDown);fit(a,b)}
 else {a.lookYaw=a.lookPitch=null;a.rig.jets=0;for(const leg of a.rig.feet)leg.soleYaw=null}
 if(!act?.live)for(const beam of a.rig.beams)beam.live=false
 if(opponent!==undefined){
   finishBlade(f,a.rig,h.index,now,opponent,reach)
   articulate(a.rig,time,b.reset)
   kickBack(a.rig,load)
 }
 return a.rig
}
function rush(view,g,f,h,x,time,fine,grid,now=time,opponent=undefined){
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
 lightHands(r,f,g)
 for(const b of r.beams){
   const open=extension(b)
   if(!open)continue
   const base=point(b.base),tip=other(base,point(b.tip),open)
   if(g.gear){const own=holding(g,f);if(!own?.light){if(own)blocks(view,own,base,tip,b.live,r.beams.indexOf(b));continue}}
   view.glow(base,tip,b.live?.24:.145,9,...c.map(v=>v*lit*1.65),.9)
   view.glow(base,tip,.046,9,2.35,2.25,2.1,.96)
 }
}
const embers=new WeakMap() // how warm each body glows, kept beside the body, never in it
export function castHarbor({g,at,view,eye,follow,foe,time,full,phone,shown=[],pen=null}){
 if(!view.gl||!view.cube||!view.gl.getParameter)return
 const ready=metal(view.gl),tailor=shop(view.gl)
 const list=[],steel=[]
 for(const f of (g.s.airPose??g.s).f){
   if(f.within>=0)continue
   const i=f.i,h=uniformFor(g.people[i])
   if(!h)continue
   const x=at[i],distance=hypot(x[0]-eye[0],x[1]-eye[1],x[2]-eye[2])
   const hero=i===follow||i===foe||shown.includes(i)
   if(f.out&&!hero&&g.result&&g.final&&g.seat<0&&g.bell?.kind==='break'){full.add(i);continue}
   if(f.out&&!hero&&distance>reach(f,g))continue
   // Keep only the actual fragments of a machine after the last hit.
   // The last live shell in Breakwater is keyed by identity.
   const wreck=!!(g.flight?.coasting&&f.out)
   if(wreck&&h.kind!=='rush'){
     if(ready)fallen({f,g,list,from:list.length,hulls:ready.hulls,view,distance,phone,x})
     continue
   }
   if(h.kind==='drake'){
     if(ready?.hulls['surge-drake']){const from=list.length;drake(list,view,f,x,time,ready.hulls['surge-drake'].source,g.calm);fallen({f,g,list,from,hulls:ready.hulls,view,distance,phone,x});full.add(i)}
     continue
   }
   if(h.kind==='rush'){
     if(phone&&!hero&&distance>95)continue
     if(tailor){
       const target=f.act?.at??f.target,lookAt=target!=null&&target!==i&&!g.s.f[target]?.out?at[target]??null:null
       const shell=f.out?rememberSuit(rigCache.get(f),f,stamps,dress):null
       const r=pose(f,h,x,time,g.s.grid,g.s.time,g.calm,g.show&&g.many===30?(at[f.act?.at]??null):undefined,lookAt,pressure(g.s,i,g.calm)),a=rigCache.get(f)
       const lod=f.out?2:hero?(phone?1:0):distance<37?1:2
       a.suit=glacial(g.people[i].name,h);a.legend=legend(g.people[i]);a.calm=!!g.calm;a.moon=!!a.legend&&carrying(g)===i;outfit(a,g,f)
       lightHands(r,f,g)
       list.push({i,x,rush:a,lod,time,distance});if(!sheds({f,g,entry:list.at(-1),view,distance,phone,x,shell})&&wreck)list.pop()
       if(!f.out){
         const c=rgb(a.suit?.lit??styles[a.kind].light)
         if(!a.legend&&!onOwnFeet(f))exhaust(view,a,c,distance,phone,g.calm,g.s.time) // people have no jets

         for(const b of a.legend?r.beams.slice(0,2):r.beams){
            const open=extension(b)
            if(!open||a.lone&&b!==r.beams[0])continue
            const own=a.legend?wield(a,r.beams.indexOf(b)):null;if(a.legend&&!own)continue // that hand holds a book, a bow, a shield
            const base=own?.base??point(b.base),end=own?.tip??point(b.tip),size=r.scale??1,tip=other(base,end,open)
            ;(a.ware?strokeOf(a.ware):drawLight)(pen??view,{base,tip,body:x,hue:c,eye,time:g.s.time,size,hot:b.live,n:own?1:r.beams.length,d:distance,wet:clamp((-x[1]-1)/10),calm:g.calm,phone,hero:hero,lamp:hero&&b===r.beams[0],memory:b.arc??=[],bare:!!own?.bare})
            if(distance<120&&steel.length<40)steel.push({i,base,tip,hue:c,size})
         }
       }
     }else if(!wreck)rush(view,g,f,h,x,time,hero||distance<38,g.s.grid,g.s.time,g.show&&g.many===30?(at[f.act?.at]??null):undefined)
     full.add(i);continue
   }
   if(!ready)continue
   const m=g.stats[i].morph,v=hypot(...f.v),rig=h.rig,c=i===3?[.43,1,.8]:machinePaint[h.index-2]??colors[h.index]
   const scale=.90,drive=motion(f,x,time,g.s.grid,m,h.index)
   const more=o=>!o||o.poses>25,able=more(ready.hulls[rig])&&more(ready.hulls[kits[h.index]])?limbs(f,drive,m,g.s.time):null // only a body that has the fighting poses may be asked for them
   const all=whole(f,g.s.time,g.calm),yaw=drive.yaw+all.spin,bent=bankBack(lean(f,g.s.time,drive.yaw,g.calm),pressure(g.s,i,g.calm),drive.yaw),pitch=drive.pitch+bent.pitch+bent.turn+all.flip,roll=drive.roll+bent.roll
   const heat=f.out?0:warm(embers.get(f)??embers.set(f,{}).get(f),clamp(.28+.5*m.wing+.24*(f.act?1:0)),g.s.time)
   const pivot=scale*(2.35*(1-m.car-m.wing)+.72*m.car+(rig==='vesper'?2.52:1.25)*m.wing)
   const frame=posed(able,movingFrame(able?{...drive,reach:0}:drive,f,m,frameAt))
   const spring=(1-m.wing-m.car)*(.068*Math.cos(drive.gait*2)*drive.foot-.15*drive.load+.066*drive.pulse*drive.flight)
   const base=axle(g.s.grid,x,m.car,scale)
   const centre=centreOf(base,pivot,pitch,yaw,roll,spring),from=list.length
   list.push({i,x:bent===NONE?centre:centre.map((q,k)=>q+bent.shift[k]),rig,angles:[pitch,yaw,f.out?-1.57:roll],pivot,scale,frame,tint:c,heat})
   const coat=kits[h.index]
   if(coat&&ready.hulls[coat]&&(hero||distance<(phone?64:170)))list.push({...list.at(-1),rig:coat})
   ownPlates(list,from,ready.hulls,f,drive,m,g.s.time,{calm:g.calm})
   fallen({f,g,list,from,hulls:ready.hulls,view,distance,phone,x})
   full.add(i)
   if(f.out||m.wing+m.car<.2)continue
   const ahead=[sin(yaw)*cos(pitch),-sin(pitch),cos(yaw)*cos(pitch)]
   for(const side of [-1,1]){
     const at=[x[0]+side*cos(yaw)*.86,centre[1]-.16,x[2]-side*sin(yaw)*.86]
     const from=at.map((a,k)=>a-ahead[k]*1.3)
     const to=from.map((a,k)=>a-ahead[k]*(.35+min(v/24,5)))
     burn(view,{f,side,from,to,ahead,part:m.wing+m.car,wing:m.wing,hue:c,distance,phone,calm:g.calm,time:g.s.time})
   }
 }
 if(steel.length>1||g.gear)list.push(...meetings(pen??view,g,steel,g.s.time,{calm:g.calm}))
 if(ready&&!g.flight)harborHelp(g,at,eye,view,list,phone,ready.hulls)
 pushes({g,at,view,eye,time:g.s.time,solid:g.s.grid?cellAt(g.s.grid):null,hue:wheel,phone,calm:g.calm})
 return list
}

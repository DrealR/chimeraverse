// The Games Keeper. A local pilot reads motion and contact, never the
// other hand's target, command queue, remaining energy or next action.
import {remember,guided} from '../../join-field/hands.mjs'
import {X,Y,Z} from '../../city.mjs'
import {DRAW} from '../../clashes.mjs'
import {HURL_LOOSE} from '../../will.mjs'
import {take_angle} from './angle-rule/laws.mjs'
import {radius,ceiling} from './coast.mjs'
import {WAYS} from '../ways.mjs'
import {readyAt} from './disciplines.mjs'
import {navigator} from './outlet.mjs'
import {sight} from './read-draw.mjs'
const {hypot,min,max}=Math
// Both the beam trace and the street search must see the same block
// as the collision solver. Free play keeps the small arena's own units.
export function terrain(grid,nearCell){
 const cell=grid.district?grid.cell:nearCell
 if(!(Number.isFinite(cell)&&cell>0))throw RangeError('Missing arena scale')
 const solid=(x,y,z)=>grid.get(Math.floor(x/cell+X/2),Math.floor(y/cell),Math.floor(z/cell+Z/2))
 return {cell,solid}
}
const gap=(a,b)=>hypot(a.x[0]-b.x[0],a.x[1]-b.x[1],a.x[2]-b.x[2])
// Hurl can lift loose matter or a piece of street. The pilot can see the
// debris, and samples the same spiral of cells as the hand. It never pops a
// cell or reserves it, so another fighter may still get there first.
export function material(s,f,solid,cell){
 if(s.aloft)return false
 const l=s.loose,[x,y,z]=f.x
 for(let i=(l?.n??0)-1;i>=0;i--){
   if(l.mode[i]||Math.abs(l.x[3*i+1]-y)>=HURL_LOOSE)continue
   if(Math.pow((l.x[3*i]-x),2)+Math.pow((l.x[3*i+1]-y),2)+Math.pow((l.x[3*i+2]-z),2)<Math.pow(HURL_LOOSE,2))return true
 }
 const bx=Math.floor(x/cell),by=Math.floor(y/cell),bz=Math.floor(z/cell)
 if(by-49>=Y||by+35<1||Math.abs(bx)>X/2+36||Math.abs(bz)>Z/2+36)return false
 // A sparse scan intentionally misses isolated blocks, particularly in a ruin.
 // No need for the entire destructive scan to decide to take a shot.
 for(const r of [2,6,12,19,26,34]){
   const bottom=max(1,by-r-14)
   for(let q=min(Y-1,by+r);q>=bottom;q-=4){
     for(let k=0;k<14;k+=2){
       const t=k/14*6.283+q
       if(solid((bx+Math.round(Math.cos(t)*r)+.5)*cell,(q+.5)*cell,
           (bz+Math.round(Math.sin(t)*r)+.5)*cell))return true
     }
   }
 }
 return false
}
function geometry(s,f,o,d){
 const x=o.x[0]-f.x[0],y=o.x[1]-f.x[1],z=o.x[2]-f.x[2]
 let crowd=1,near=0,mate=false,lane=true
 for(const b of s.f){
   if(b===o||b===f||b.out||b.within>=0)continue
   const i=b.x[0]-f.x[0],j=b.x[1]-f.x[1],k=b.x[2]-f.x[2]
   const t=(x*i+y*j+z*k)/(d*d)
   if(t>0&&t<1&&Math.pow((i-x*t),2)+Math.pow((j-y*t),2)+Math.pow((k-z*t),2)<25)lane=false
   if(Math.pow((i-x),2)+Math.pow((j-y),2)+Math.pow((k-z),2)<Math.pow(34,2)){
     if(b.side===f.side)mate=true
     else crowd++
   }
   if(b.side!==f.side&&i*i+j*j+k*k<Math.pow(22,2))near++
 }
 const closing=((f.v[0]-o.v[0])*x+(f.v[1]-o.v[1])*y+(f.v[2]-o.v[2])*z)/d
 return {crowd,mate,near,lane,closing}
}
// A distant or obscured mark is no reason to ignore an exposed
// rival crossing the same field of view. Prefer a charging rival over
// a stationary one. Never look through a wall or a nearby teammate.
function crossing(s,f,o,m,solid,cell){
 let best=null,value=-1
 const [a,b,c]=f.face
 for(const q of s.f){
   if(q===f||q===o||q.out||q.side===f.side||q.within>=0||q.guard>=0||q.draw||
     m.to===q.i&&m.last==='beam'&&m.chain>=2&&s.tick-m.at<=144)continue
   const x=q.x[0]-f.x[0],y=q.x[1]-f.x[1],z=q.x[2]-f.x[2],d2=x*x+y*y+z*z
   if(d2<Math.pow(38,2)||d2>Math.pow(165,2))continue
   const d=Math.sqrt(d2),front=(a*x+b*y+c*z)/d
   if(front<.54)continue
   const score=front+(q.gather?.59:0)+(q.hold?.36:0)-d/450
   if(score<=value)continue
   const scan=geometry(s,f,q,d)
   if(scan.near||!scan.lane||d-max(0,scan.closing)*DRAW<=22||!sight(f.x,q.x,solid,cell))continue
   best=q;value=score
 }
 return best
}
const free=f=>!!f&&!f.out&&!(f.within>=0)&&!(f.down>0)&&!f.step&&!f.hold&&!f.heldBy.length&&!f.upFrozen&&!f.act&&!f.draw&&!f.seam&&!f.grip&&!(f.guard>=0)
const offensive=Object.freeze({swing:'cut',grab:'hold','will-push':'push',beam:'beam',well:'well',step:'step',hurl:'stone'})
export function chooseWay({d,m,charge,can,hand,foe,lane,crowd,near,mate,closing,aloft,hasStone}){
 const canUse=k=>can(k)&&d>=WAYS[k].from&&d<=WAYS[k].to&&charge>=WAYS[k].light
 const repeat=m.last==='cut'&&m.chain>=2&&m.fresh
 if(d<23){
   const opening=m.last==='cut'&&m.fresh
   if(!repeat&&!(foe.guard>=0)&&!near&&!opening)return null
   if(canUse('push')&&m.last!=='push'&&(near||foe.act||!hand||repeat||m.care>.59||opening))return 'push'
   if(hand&&m.last!=='hold'&&d<18&&!foe.act?.live&&
      (foe.guard>=0||repeat||opening&&m.first==='hold'))return 'hold'
   return null
 }
 if(foe.draw&&canUse('beam'))return null // give the raised-hand reader its reaction time
 if(canUse('beam')&&lane&&m.last!=='beam'&&d>=35&&d<=156&&d-max(0,closing)*DRAW>19&&
    !foe.act&&!foe.draw&&foe.guard<0&&charge>=17.5e6)return 'beam'
 if(canUse('well')&&d<=83&&crowd>=2&&!mate&&m.last!=='well'&&closing<114)return 'well'
 // A draw takes time. Don't spend a beam if they can reach my hands
 // before it leaves. A second beam needs either a new rival or a gap
 // for both of us to recharge. There is never a third on the same read.
 if(lane&&canUse('beam')&&d-max(0,closing)*DRAW>19&&
    (m.last!=='beam'||!m.fresh||m.chain<2&&d>82)&&
    (foe.down>0||foe.hold||m.first==='beam'||d>61||repeat||closing<18))return 'beam'
 if(!aloft&&m.last!=='stone'&&closing<100&&
    (m.first==='stone'||foe.draw||foe.hold||foe.guard>=0||hypot(...foe.v)<57)&&canUse('stone')&&hasStone())return 'stone'
 if(canUse('step')&&m.last!=='step'&&closing<22&&d>52&&
    (foe.draw||closing< -24||foe.guard>=0||repeat))return 'step'
 if(canUse('push')&&m.last!=='push'&&closing>128&&d<42&&charge>5e6)return 'push'
 return null
}
// Cut an angle. Leave the exchange by thrust and let the other fighter
// chase. The destination is only a direction to fly, never a teleport.
function breakLine(f,o,m,solid,cell,t){
 const x=o.x[0]-f.x[0],z=o.x[2]-f.x[2],l=hypot(x,z)
 if(l<.25)return null
 const w=f.v[0]*z-f.v[2]*x,wing=w?(w>0?1:-1):m.care>.5?1:-1
 for(const side of [wing,-wing]){
   const dy=f.x[1]<10?.29:f.x[1]>48?-.09:.1
   const move=[(-x*.71+z*.59*side)/l,dy,(-z*.71-x*.59*side)/l]
   const to=f.x.map((a,j)=>a+move[j]*24)
   if(hypot(to[0],to[2])>radius(t)-12||to[1]>ceiling(t)-12)continue
   if(sight(f.x,to,solid,cell))return move
 }
 return null
}
// Drift across the shot line at a walk, matching the current bank if
// possible. If either side runs into a building, use the other shoulder.
// If the space is narrow, keep a pilot's original braking direction.
export function watchStep(f,o,a,m,solid,cell,t){
 const x=o.x[0]-f.x[0],z=o.x[2]-f.x[2],l=hypot(x,z)
 if(l>.25){
   const cross=f.v[0]*z-f.v[2]*x
   const sign=cross?Math.sign(cross):m.care>.5?1:-1
   for(const side of [sign,-sign]){
     const curve=[(.24*side*z-.085*x)/l,f.x[1]<13?.07:.01,(-.24*side*x-.085*z)/l]
     const target=f.x.map((p,k)=>p+curve[k]*58)
     if(hypot(target[0],target[2])<radius(t)-16&&target[1]<ceiling(t)-12&&sight(f.x,target,solid,cell))return curve
   }
 }
 return a.move.map(x=>x*.33)
}
export function readField(people,stats,solid,cell,grow,known,step=1/120){
 // The native mind opens the exchange. Let deliberate reads take a fraction
 // of a second. Eager pilots branch earlier, careful ones watch for a reply.

 const locals=people.flatMap((p,i)=>p.pilot==='Breakwater'&&!p.own?
   [{i,first:p.first,bold:p.temper?.bold??.5,care:p.temper?.care??.5,last:null,chain:0,at:-200,to:-1,fresh:false,next:0,start:readyAt(p),outlet:navigator(step),read:0,turn:null,again:0}]:[])
 const seat=new Map(locals.map(m=>[m.i,m]))
 function note(s){
   for(const e of s.events){
     const m=seat.get(e.by),way=offensive[e.type]
     if(!m||!way)continue
     const f=s.f[m.i],to=way==='cut'?(f.act?.at??f.target):e.to
     m.chain=way===m.last&&to===m.to&&s.tick-m.at<=144?min(255,m.chain+1):1
     m.last=way;m.to=to;m.at=s.tick
     if(way!=='cut')m.next=s.time+.24+m.care*.25
   }
 }
 function act(s,u,who){
   if(s.phase!=='fight')return
   for(const m of locals){
     const {i}=m,f=s.f[i],a=u[i],morph=stats[i]?.morph
     if(guided(who,i)||!a||a.liftout||f.out||morph&&(morph.form!=='Walker'||s.tick<morph.until)){m.turn=null;continue}
     // A fighter can cast during the last beat of a guard, even as it
     // drops. Check the available material before testing for a free hand.
     if(a.power==='hurl'&&!material(s,f,solid,cell)){
       u[i]={...a,power:null,choice:'seek'};m.turn=null;continue
     }
     if(f.draw){
       // Keep watching the original line while my hands are up. Do not
       // accept a different chase target one tick before release.
       const q=s.f[f.draw.at]
       if(q&&!q.out&&q.side!==f.side&&!(q.within>=0)&&!a.guard&&!a.throw&&!a.act&&
          !f.hold&&!f.heldBy.length&&!f.step&&!(f.down>0)&&!f.act&&!(f.within>=0)){
         u[i]={...a,target:q.i,move:[0,0,0],power:null,stroke:null,gather:false,boost:false,
           grab:undefined,push:false,pull:false,choice:'sight'}
       }
       m.turn=null;continue
     }
     if(!free(f)||a.guard||a.throw||a.act||a.grab||a.push||a.pull){m.turn=null;continue}
     if(a.power){m.turn=null;continue}
     const starts=a.stroke&&!(f.wait>0)
     if(s.time<m.start&&a.stroke)continue
     const o=s.f[a.target??f.target]
     if(!o||o.out||o===f||o.side===f.side||o.within>=0){m.turn=null;continue}
     const d=gap(f,o)
     // Break away from a dead end. Only ask after repeated real contact,
     // never during a close exchange, a team move or a committed power.
     if(!morph&&d>15&&!a.stays&&f.x[1]>=0){
       const lift=m.outlet(s,f,o)
       if(lift){
         const v=lift.into?.16:.61
         u[i]={...a,move:lift.axis.map(x=>x*v),boost:lift.into,stroke:null,
           gather:!lift.into,choice:lift.into?'press':'climb'}
         m.turn=null
         continue
       }
     }
     // If my own swing is already lined up with an opponent raising a
     // blade, finish it. Neither the angle change nor a shove should
     // cancel that read. Only the arena decides if the blades meet.
     if(starts&&d<=15&&o.act?.kind==='strike'&&!o.act.live&&
        !(m.last==='cut'&&m.chain>=2&&m.to===o.i&&s.tick-m.at<=144)){
       m.turn=null;continue
     }
     // A quiet approach is also a chance to gather. The light remains
     // visible to everyone, and any swing, hit or dodge can interrupt it.
     if(!a.stroke&&!a.gather&&!m.turn&&d>24&&d<320&&f.charge<29e6&&
        !o.draw&&!o.act?.live&&!o.hold&&!a.stays){
       // If they are not bearing down, ride a shorter arc to open
       // the charge fully. Still move at full speed when pursued.
       const coast=d>46&&d<175&&f.charge<17e6&&!a.boost&&hypot(...o.v)<75
       u[i]={...a,move:coast?a.move.map(x=>x*.43):a.move,gather:true,choice:'approach'}
     }
     if(s.time<m.start)continue
     if(s.time>=m.next&&s.tick>=(m.scan??0)&&d>38&&!a.stays&&!o.draw&&
        f.charge>=WAYS.beam.light&&grow.can(i,'beam')){
       m.scan=s.tick+12+Math.round(10*m.care)
       if(d>WAYS.beam.to||!sight(f.x,o.x,solid,cell)){
         const q=crossing(s,f,o,m,solid,cell)
         if(q){
           u[i]=known(i,{...a,target:q.i,move:watchStep(f,q,a,m,solid,cell,s.time),
             power:'beam',stroke:null,guard:false,boost:false,gather:false,choice:'crossing'})
           m.next=s.time+.38;m.turn=null
           continue
         }
       }
     }
     // A raised aura gives both hands a chance to gather. Don't rush
     // headlong down that line. Curve while they are busy, then commit
     // only if the field is still clear. Read light, never private charge.
     if(o.gather&&d>38&&d<181&&!o.act&&!o.hold&&!o.draw&&o.guard<0&&
        !a.stays&&s.time>=m.next&&grow.can(i,'beam')&&
        !(m.to===o.i&&m.last==='beam'&&m.chain>=2&&s.tick-m.at<=144)&&
        sight(f.x,o.x,solid,cell)){
       const line=geometry(s,f,o,d)
       if(line.lane&&!line.near&&d-max(0,line.closing)*DRAW>20){
         const loaded=f.charge>=WAYS.beam.light
         // A spent carrier can also cover the line if there is enough
         // time to replenish before the two bodies meet.
         const delay=(WAYS.beam.light-f.charge)/6e6+DRAW+.8
         if(loaded||line.closing<62&&d>52&&(f.charge>4e6||d-max(0,line.closing)*delay>32)){
           u[i]=known(i,{...a,target:o.i,move:watchStep(f,o,a,m,solid,cell,s.time),
             stroke:null,guard:false,boost:false,grab:undefined,gather:!loaded,
             power:loaded?'beam':null,choice:loaded?'answer':'pace'})
           if(loaded)m.next=s.time+.38
           m.turn=null
           continue
         }
       }
     }
     // The rival is slow, the lane is open and the last bit of light is
     // nearly in reach. Avoid spending it on a weak rush just before the
     // hands are ready. Any guard, closing rival or raised hand cancels.
     if(d>48&&d<158&&f.charge>=(d>83?7.5e6:10.5e6)&&f.charge<WAYS.beam.light&&
        grow.can(i,'beam')&&!o.draw&&!o.act&&!o.hold&&o.guard<0&&!a.stays&&
        hypot(...o.v)<70&&sight(f.x,o.x,solid,cell)){
       const check=geometry(s,f,o,d)
       // Even at half flow the light can arrive before contact. Leave
       // room to draw and a second to reopen an empty hand.
       const need=(WAYS.beam.light-f.charge)/6e6+DRAW+.8*max(0,1-(f.door??0))
       if(check.lane&&check.closing<40&&!check.near&&d-max(0,check.closing)*need>=26){
         u[i]={...a,move:watchStep(f,o,a,m,solid,cell,s.time),stroke:null,gather:true,boost:false,choice:'set'}
         m.turn=null
         continue
       }
     }
     if(!m.turn&&(s.time<m.next&&!(starts&&m.chain>=2&&m.last==='cut')||s.tick<m.read&&!starts))continue
     if(m.turn&&(s.time>m.turn.until||o.i!==m.turn.to||d>132||o.draw||
        o.act?.live&&s.time>=m.turn.release&&d<12||m.turn.bank&&f.charge>=m.turn.bank))m.turn=null
     if(!m.turn){
       m.read=s.tick+10
       if(!(d>1&&d<=210)||a.gather&&f.charge<12e6)continue
       m.fresh=m.to===o.i&&s.tick>=m.at&&s.tick-m.at<=144
       const spent=f.charge<(d>28&&a.stroke?15e6:8e6)&&d<=132&&!o.act?.live&&!(o.guard>=0)&&
         (d>27||m.last==='cut'&&m.fresh&&s.tick-m.at>=16)
       const flurry=m.fresh&&m.last==='cut'&&take_angle(m.chain,s.tick-m.at)&&d<=24&&
         !(m.first==='hold'&&f.handWait<=0)&&(!(o.guard>=0)||f.handWait>0)
       if((flurry||spent)&&s.time>=m.again&&!o.draw&&!o.hold&&!o.heldBy.length){
         const move=breakLine(f,o,m,solid,cell,s.time)
         if(move){
           const span=spent?1.89+.67*m.care:f.charge<14e6?1.65+.37*m.care:.52+.22*m.care
           m.turn={move,to:o.i,release:s.time+(d<23?.145+.055*m.care:0),
             bank:spent?16e6+2e6*m.care:0,until:s.time+span}
           m.again=s.time+.91+m.bold*.68
         }
       }
     }
     if(m.turn){
       const move=m.turn.move
       const release=s.time<m.turn.release&&d<23
       u[i]={...a,target:o.i,stroke:null,guard:false,power:null,grab:undefined,gather:!release,stays:false,
         boost:release,move:release?move:move.map(x=>x*(m.turn.bank?.31:.52)),choice:m.turn.bank?'bank':'break'}
       continue
     }
     m.fresh=m.to===o.i&&s.tick>=m.at&&s.tick-m.at<=144
     const way=chooseWay({m,foe:o,d,hand:f.handWait<=0,charge:f.charge,can:k=>grow.can(i,k),
       aloft:s.aloft,hasStone:()=>material(s,f,solid,cell),...geometry(s,f,o,d)})
     if(!way||!sight(f.x,o.x,solid,cell))continue
     const p=way==='hold'||way==='push'?null:way==='stone'?'hurl':way
     u[i]=known(i,{...a,target:o.i,stroke:null,guard:false,grab:way==='hold'?true:undefined,
       push:way==='push',power:p,gather:false,boost:way==='beam'?false:a.boost,choice:way})
     m.next=s.time+.38
   }
 }
 return remember({note,act},locals)
}

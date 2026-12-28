// A story can teach someone a move. Only the match can pay for it.
// No output here depends on a camera, an opened book, saved XP or a wall clock.
import {canAutoSpend} from '../will.mjs'
const {hypot,min,max,sqrt,round}=Math
const same=(f,o)=>o&&o.state==='up'&&o.zone==='planet'&&o.planet===f.planet
const enemy=(f,o)=>same(f,o)&&o.side!==f.side
const gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const point=(p,x)=>[x[0]+p.top[0],x[1]+p.top[1],x[2]+p.top[2]]
export function giftReady(s,f) {
 const bill=f.hero?.price
 return !!(Number.isFinite(f.charge)&&Number.isSafeInteger(bill)&&bill>0&&f.charge>=bill&&
   f.zone==='planet'&&f.state==='up'&&s.tick>=f.nextGift&&!f.launching&&
   (s.seat===f.i||canAutoSpend(f.charge,bill)))
}
function crossing(a,b,body){
 const x=body[0]-a[0],y=body[1]+2-a[1],z=body[2]-a[2]
 const vx=b[0]-a[0],vy=b[1]-a[1],vz=b[2]-a[2]
 const u=max(0,min(1,(vx*x+vy*y+vz*z)/(vx*vx+vy*vy+vz*vz||1)))
 return hypot(x-u*vx,y-u*vy,z-u*vz)<=1.5
}

export function makeGifts(s,{step,terrain,returnToAtom,giveLight,damage,emit}){
 const has=(f,id)=>f.hero?.id===id&&giftReady(s,f)
 const tag=(f,life,wait,what={})=>{
   f.since=s.tick
   f.until=s.tick+round(life/step)
   f.nextGift=s.tick+round(wait/step)
   f.uses++
   emit('gift',{by:f.i,side:f.side,hero:f.hero.id,price:f.hero.price,planet:f.planet,at:[...f.worldPos],...what})
 }
 const pay=(f,life,wait,what)=>{
   f.charge-=f.hero.price
   returnToAtom(f.hero.price);tag(f,life,wait,what)
 }
 const g={
   terrain,
   staff(f,o,d){
     if(!has(f,'monkey')||!enemy(f,o)||d>17||d<=0)return false
     f.reach=d;f.aim=o.i;f.contact=point(s.planets[o.planet],o.localPos)
     pay(f,.82,3.5,{to:o.i,reach:d});return true
   },
   // The arm unfolds a fixed mass. Its moment of inertia grows with the
   // square of the reach. This also changes how fast the owner can turn.
   inertia(f){
     if(f.hero?.id!=='monkey'||s.tick>=f.until)return 1
     return 1+.15*Math.pow(max(4,f.reach)/9,2)
   },
   movement(f,v,boost){
     if(!f.hero)return 1
     const id=f.hero.id
     if(id==='monkey')return 1/sqrt(g.inertia(f))
     if(id==='creature'){
       const passenger=s.fighters[f.carryingBody]
       if(passenger?.side!==f.side||passenger.state!=='carried')return 1
       if(hypot(...v)>.05&&has(f,id))pay(f,2,6,{to:passenger.i})
       return s.tick<f.until?1.24:1
     }
     if(id==='achilles'&&boost){
       if(has(f,id)&&hypot(v[0],v[2])>.35){
         for(const o of s.fighters){
           if(!enemy(f,o))continue
           const dx=o.localPos[0]-f.localPos[0],dz=o.localPos[2]-f.localPos[2],d=hypot(dx,dz)
           if(d<60&&dx*v[0]+dz*v[2]>d*.65){pay(f,.66,5,{to:o.i});break}
         }
       }
       if(s.tick<f.until)return 1.25
     }
     return 1
   },
   rear(f,from){
     return f.hero?.id==='achilles'&&s.tick<f.until&&
       (from[0]-f.localPos[0])*f.face[0]+(from[2]-f.localPos[2])*f.face[2]<-.5
   },
   brace(f,beam){
     if(beam||!f.guarding||!has(f,'beowulf'))return 1
     pay(f,.45,3);return .44
   },
   share(f){
     if(!has(f,'scheherazade')||f.charge<8e6+f.hero.price)return false
     let recipient=null
     for(const o of s.fighters){
       if(o.i===f.i||o.side!==f.side||!same(f,o)||o.charge>=8e6||o.charge>=o.cap||gap(f.localPos,o.localPos)>24)continue
       if(!recipient||o.charge<recipient.charge)recipient=o
     }
     if(!recipient)return false
     const v=giveLight(f.i,recipient.i,f.hero.price)
     if(!v.ok)return false
     tag(f,.86,6,{to:recipient.i,arrived:v.arrived});return true
   },
   feed(f,ship,need){
     if(!has(f,'nemo')||ship.destroyed||ship.built||ship.planet!==f.planet||ship.zone!=='planet'||
       ship.side!==f.side||!(need>=f.hero.price))return false
     f.charge-=f.hero.price;ship.fuelJ+=f.hero.price
     tag(f,1.1,8,{ship:ship.id});return true
   },
   toll(f,o){
     if(!has(f,'count')||!enemy(f,o)||o.guarding||o.charge<=0||f.charge>=f.cap)return false
     const cost=f.hero.price,loss=min(o.charge,1.5e6),taken=min(loss*.75,f.cap-f.charge+cost)
     o.charge-=loss;f.charge+=taken-cost;returnToAtom(loss-taken+cost)
     tag(f,.6,4,{to:o.i,arrived:taken});return true
   },
   // Aim once. Gravity and velocity then decide, even if the archer falls.
   // Solve for flight time at fixed launch speed in the local tangent frame.
   arrow(f,o){
     if(!has(f,'robin')||!enemy(f,o))return false
     const p=s.planets[f.planet],down=p.medium.fallG,speed=104
     const a=[f.localPos[0],f.localPos[1]+2,f.localPos[2]]
     const dx=o.localPos[0]-a[0],dy=o.localPos[1]+2-a[1],dz=o.localPos[2]-a[2]
     const direct=hypot(dx,dy,dz)
     if(direct<.01||direct>72)return false
     let t=direct/speed
     for(let j=0;j<6;j++)t=hypot(dx+t*o.v[0],dy+t*o.v[1]+.5*down*t*t,dz+t*o.v[2])/speed
     if(!(t>0&&t<1.2))return false
     const v=[dx/t+o.v[0],dy/t+o.v[1]+.5*down*t,dz/t+o.v[2]]
     const u=speed/hypot(...v)
     for(let j=0;j<3;j++)v[j]*=u
     f.charge-=f.hero.price
     s.arrows.push({at:a,v,from:[...a],by:f.i,to:o.i,planet:f.planet,t:s.tick,energy:f.hero.price})
     tag(f,.6,2.45,{to:o.i});return true
   },
   fly(){
     for(let n=s.arrows.length-1;n>=0;n--){
       const a=s.arrows[n],p=s.planets[a.planet],f=s.fighters[a.by],o=s.fighters[a.to]
       const v=a.v,b=a.at,before=a.from
       for(let i=0;i<3;i++){before[i]=b[i];b[i]+=v[i]*step}
       b[1]-=p.medium.fallG*step*step/2;v[1]-=p.medium.fallG*step
       const lost=p.broken||s.tick-a.t>=round(1.25/step)||b[1]<=g.terrain(p,b[0],b[2])
       const hit=!lost&&o.state==='up'&&o.zone==='planet'&&o.planet===a.planet&&crossing(before,b,o.localPos)
       if(!hit&&!lost)continue
       returnToAtom(a.energy)
       if(hit)damage(o,f,.095,a.energy,true,before)
       emit(hit?'arrow-hit':'arrow-miss',{by:f.i,to:a.to,planet:a.planet,at:point(p,b),energy:a.energy})
       s.arrows.splice(n,1)
     }
   }
 }
 return g
}

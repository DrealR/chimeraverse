// Chai. The floor follows the whole harbour. Same run and jump law as the
// duel. A strike, open hand or quick step cannot push against empty air.
import {TABLE as T} from '../../numbers.mjs'
import {body,C} from '../../clash.mjs'
import {tall,wide,sizeOf} from '../../size.mjs'
const {max,min,hypot,floor,exp,abs}=Math
const legs=Object.freeze({
  2:[4,5],3:[8,4],8:[8,10],9:[6,9],10:[10,7],
  16:[4,8],17:[5,8],19:[8,9],20:[10,5],
  22:[8,12],23:[3,3],24:[6,6],25:[12,6],26:[4,6],27:[6,8]
})
export function walking(i,revision,level=1){
 if(revision<2)return false
 if(i>=22&&i<=27)return true
 if(revision===2)return false
 if(i===2)return level<6
 return Object.hasOwn(legs,i)
}
export function support(g,pos,r=1.45,plus=0){
 const c=g.cell,halfX=g.X/2,halfZ=g.Z/2,[x,y,z]=pos
 const soles=.55*r,stand=max(1.5,r+.02,2.2+plus)
 let top=1.5+plus,wet=true
 const high=min(g.Y-1,floor((y-r+.05)/c))
 for(let i=floor((x-soles)/c)+halfX;i<=floor((x+soles)/c)+halfX;i++)
 for(let j=floor((z-soles)/c)+halfZ;j<=floor((z+soles)/c)+halfZ;j++)
 for(let b=high;b>=max(0,high-2);b--){
   if(!g.get(i,b,j))continue
   const q=(b+1)*c+stand
   if(q>top&&q<=y+max(1.04,stand-r+.1)){top=q;wet=false}
   break
 }
 // At the centre of a new crater, do not stand on an invisible sea.
 const ix=floor(x/c)+halfX,iz=floor(z/c)+halfZ
 if(wet&&ix>=0&&ix<g.X&&iz>=0&&iz<g.Z&&g.pier?.[ix+iz*g.X]){top=stand;wet=false}
 return {y:top,wet}
}
export function legsOf(i){return legs[i]?.slice()??null}
export const footRecord=()=>({high:false,pushed:-10,land:-10,leapt:-10,wall:0,approach:0,grip:-10,mode:'run',ground:false,peak:0,charged:false,thrown:false,hang:0,brace:0})
export function track(s,f,o,u,dt,mark,say,carry=null){
 const [run,jump]=legs[f.i],i=f.i,w=wide(f),size=sizeOf(f),c=s.grid.cell
 const st=support(s.grid,f.x,w,tall(f))
 if(carry&&carry.y>st.y){st.y=carry.y;st.wet=false}
 const m=u.move,press=m[1]>.33||!!u.jump
 // The old pilot always asks for altitude. A runner uses an upward
 // request to climb a solid wall. Only a fresh hand or a committed
 // interception can jump. Running across open ground cannot generate lift.
 const up=!mark.automatic&&press
 const gap=f.x[1]-st.y
 let [vx,vy,vz]=f.v
 const carried=mark.thrown||vy>Math.max(33,T.jump(jump)+1)&&!mark.wall
 const landed=gap>=-1.12&&gap<.24&&vy<4&&mark.wall<=0,was=mark.ground
 if(landed){mark.hang=0;mark.thrown=false;mark.land=s.time;if(!was&&vy< -9)say('touch',f.x,{by:i,speed:-vy,wet:st.wet})}
 if(up&&!mark.high)mark.pushed=s.time
 mark.high=up
 const rush=f.act?.live&&o&&!o.out,step=f.step
 const target=step?.to??(rush?o.x:null)
 let dx=target?target[0]-f.x[0]:m[0],dz=target?target[2]-f.x[2]:m[2]
 const l=hypot(dx,dz),sp=hypot(vx,vz)
 if(l>.02){dx/=l;dz/=l}else{dx=0;dz=0}
 const pressing=l>.02
 // Impact, a throw or another body's pull may be faster than our run.
 // We never assign a position and the ground can't brake a falling body.
 const water=st.wet&&gap<.36
 const hurry=u.boost||!!target
 const limit=water?(i===26?56:i===24?43:24):hurry?T.run(run):T.jog(run)
 const speed=min(1,l)*limit
 const accel=water?98:landed?(pressing?T.accel(run):T.brake(run)):carried?20:up?40:26
 const ax=dx*speed-vx,az=dz*speed-vz,need=hypot(ax,az)
 const change=accel*dt
 if(need>.00001){
   const k=min(1,change/need)
   vx+=ax*k;vz+=az*k
 }
 const ahead=(dist,h)=>!!s.grid.get(floor((f.x[0]+dist*dx)/c)+s.grid.X/2,floor((f.x[1]+h)/c),floor((f.x[2]+dist*dz)/c)+s.grid.Z/2)
 const front=w+min(1.45,.7+sp*dt)
 const wall=pressing&&(ahead(front,.42)||ahead(front,-.74))
 const canClimb=!carried&&wall&&(press||target||mark.automatic)&&s.time-mark.grip>.16
 let on=landed,mode=water?'swim':on?'run':'fall'
 if(!target)mark.charged=false
 const reach=Math.pow(T.jump(jump),2)/(2*T.fall)
 const intercept=target&&!mark.charged&&target[1]>f.x[1]+3.5&&target[1]-f.x[1]<reach+4&&l<min(48,limit*.55)
 // At a sheer quay there is no room for a run-up. A swimmer pushing
 // against an actual lip can brace on the stone. A dry crater has the
 // same exit. Beyond reach, under an overhang or aloft there is no brace.
 const lip=landed&&canClimb&&ahead(front,2.4)&&!ahead(front,c+.4)&&!ahead(0,c+.4)
 mark.brace=lip?(mark.brace||0)+dt:0
 const jumpNow=s.time-mark.pushed<T.early||intercept&&(!mark.automatic||s.time-mark.leapt>3.5)
 if(mark.wall>0){
   if(wall&&mark.wall>3){
     mark.wall=max(0,mark.wall-T.fall*.7*dt)
     vy=mark.wall;vx=dx*3;vz=dz*3;on=false;mode='climb'
   }else{
     mark.wall=0;mark.grip=s.time;mark.land=-10
     vy=max(7,min(11,vy));vx=dx*min(24,limit);vz=dz*min(24,limit)
     on=false;mode='vault'
   }
 }else if(canClimb&&(mark.approach>20||mark.brace>=.12)&&ahead(front,2.4)&&vy<12){
   mark.wall=mark.brace>=.12?23:min(i===22?55:38,mark.approach*.82+(i===22?13:6))
   mark.brace=0
   vy=mark.wall;vx=dx*3;vz=dz*3;on=false;mode='climb'
   mark.land=-10;mark.approach=0;mark.pushed=-10
 }else if(jumpNow&&!carried&&(on||s.time-mark.land<T.late)&&s.time-mark.leapt>.25){
   vy=T.jump(jump)*(water?.75:1);mark.leapt=s.time;mark.charged=!!target
   mark.land=-10;mark.pushed=-10;on=false;mode='leap'
   say('leap',f.x,{by:i,speed:vy,wet:water})
 }else if(on){
   vy=max(-6,min(4,-gap*(gap<0?9:22)))
 }else if(st.wet&&gap<0){
   vy=min(24,max(3,-gap*3.8))
   mode='swim'
 }else{
   // Let the hit land. On the way up, a runner in the air cannot
   // correct the arc with jet thrust. Air resistance increases with
   // upward speed. A short glide still gives a landing choice.
   mark.hang+=dt
   mark.thrown=carried
   vy=max(-92,vy-T.fall*dt)
   if(carried&&vy>0){vy/=1+Math.max(0,vy-30)*.007*dt;mode='tumble'}
   else if(carried&&vy<=0)mode='fall'
   if(up&&vy<-T.sink&&mark.hang<1.7&&!carried){vy+=(-T.sink-vy)*(1-exp(-6*dt));mode='glide'}
   else if(vy>0&&!carried)mode='leap'
 }
 if(!mark.wall)mark.approach=max(landed?sp:0,mark.approach-65*dt)
 mark.ground=on;mark.mode=mode
 f.motion=mode==='leap'?'jump':mode
 if(on)mark.peak=0
 else mark.peak=max(mark.peak,gap)
 const v=[vx,vy,vz],vAbs=hypot(...v)
 f.p=body({mass:f.mass,v:vAbs<C?v:v.map(x=>x*(C*.999)/vAbs)}).p
 f.onFoot=f.afoot=on&&!water
 f.gliding=mode==='glide'
 f.stride={distance:(f.stride?.distance??0)+dt*(sp<.4?0:11*Math.tanh(sp/11))/size}
 return true
}

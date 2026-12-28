import {homeAt,MAX_CREW} from './accord.mjs'
// Ra · what one hand may give, how the hands agree, and what comes back.
// Stone and metal are a loan from the yard. Light goes where the load went.
import {stand_share} from './watch-share.mjs'

export const MJ=1e6,END=576,REACH=15
const CAP_MJ=180
const {min,max,hypot,cbrt,sqrt,floor,round,abs}=Math
const close=(a,b)=>abs(a-b)<1e-5
const quantity=x=>Number.isFinite(x)&&x>=0
export const posts=['Eyes','Feet','Left hand','Right hand']

export function body(mj){
 if(!quantity(mj)||mj>CAP_MJ)throw RangeError('At most 180 MJ')
 const scale=cbrt(mj/6)
 return {height:12*scale,kg:18*mj,frame:scale*scale,
   stride:1.3*sqrt(scale),jump:scale?3/scale:0}
}
export function invite(day,side,joules,direction){
 if(!quantity(joules)||joules>48*MJ)throw RangeError('Ember out of range')
 return {day,side,heading:direction,emberIn:joules,emberJ:joules,
   by:[],charge:0,inJ:0,stoneKg:0,metalKg:0,outJ:0,spentJ:0,backJ:0,
   blockedJ:0,lostJ:0,dent:0,done:false,foot:null}
}
export const station=(g,id)=>g.by.find(b=>b.i===id)
const gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
function ready(s,g,f,it){
 if(!g||g.done||!f||f.side!==g.side||s.fighters[f.i]!==f)return 0
 const p=s.planets[g.side],d=s.stats.day
 let mask=0
 if(it.raise===true)mask|=1
 if(d.phase==='Night'&&d.number===g.day&&s.time%600>=480&&s.time%600<END)mask|=2
 if(p.heartAlive&&!p.broken)mask|=4
 if(f.zone==='planet'&&f.planet===g.side&&gap(f.localPos,p.heartAt)<=REACH)mask|=8
 if(f.state==='up'&&f.carriedBy===-1&&f.carryingBody===-1&&f.carry.metalKg===0&&f.carry.stoneKg===0)mask|=16
 if(!it.strike&&!it.beam&&!it.guard&&!it.mine&&!it.give&&!it.poolLight&&!it.launchSolo&&!it.gift&&!(it.giveTo>=0))mask|=32
 return mask
}
export function share(s,g,f,it){
 let mask=ready(s,g,f,it)
 if(!mask)return 0
 const rem=min(12-(station(g,f.i)?.mj||0),CAP_MJ-g.inJ/MJ),stock=s.planets[g.side].stockpile
 const metal=floor(stock.metalKg/12),stone=floor(stock.stoneKg/6)
 if(rem>0&&metal>0&&stone>0)mask|=64
 if(!quantity(f.charge))return 0
 const whole=stand_share(min(255,floor(f.charge/MJ)),mask)
 return whole?min(rem,whole,metal,stone):0
}
export function raise(s,g,f,it,emit){
 const mj=share(s,g,f,it)
 if(!mj){
   if(ready(s,g,f,it)!==63)return 0
   const b=station(g,f.i),aim=it.lean||g.heading
   if(b&&aim!==b.aim&&(aim===1||aim===-1)){
     b.aim=aim
     emit('brace',{by:f.i,planet:g.side,role:b.role,aim})
   }
   return 0
 }
 const p=s.planets[g.side],stock=p.stockpile
 let b=station(g,f.i)
 if(!b){
   b={i:f.i,mj:0,role:posts[g.by.length%4],aim:g.heading,at:s.time,backJ:0}
   g.by.push(b)
 }
 b.aim=it.lean===-1||it.lean===1?it.lean:g.heading
 b.mj+=mj;b.at=s.time
 g.stoneKg+=6*mj;stock.stoneKg-=6*mj
 g.metalKg+=12*mj;stock.metalKg-=12*mj
 g.inJ+=mj*MJ;f.charge-=mj*MJ;g.charge+=mj*MJ
 emit('stand',{by:f.i,planet:g.side,role:b.role,mj,total:g.inJ/MJ,at:p.top.map((v,i)=>v+p.heartAt[i])})
 return mj
}

// Longer bones carry an area of load. Taller bodies have more to carry.
// Each station speaks once by majority. A split station waits for agreement.
export function limits(g){
 const shape=body(g.inJ/MJ),roll=[0,0,0,0]
 for(const b of g.by)roll[posts.indexOf(b.role)]+=b.aim
 const braced=roll.filter(turn=>turn*g.heading>0).length
 const ceiling=floor(6*shape.frame*MJ)
 return {...shape,roll,braced,catchJ:min(g.charge,round(ceiling*braced/4))}
}

export function settle(s,g,back,emit){
 if(g.done)return
 const p=s.planets[g.side],hold=limits(g),hit=g.emberJ
 const safe=p.heartAlive&&!p.broken
 const block=safe?min(hold.catchJ,hit):0,through=hit-block
 g.blockedJ=block;g.emberJ=0;g.charge-=block;g.spentJ=block
 // The incoming light dissipates. A hit shakes loose an equal measure from the heart.
 g.lostJ=safe?min(p.heartLightJ,through):0
 p.heartLightJ-=g.lostJ
 const dent=safe?min(p.heartHp,(through-g.lostJ)/(240*MJ)):0
 g.dent=dent;p.heartHp-=dent
 if(safe&&p.heartHp<=0){
   p.heartAlive=false
   emit('heart-dark',{planet:p.index,name:p.name,by:-1,side:-1,at:p.top.map((v,i)=>v+p.heartAt[i]),energy:through})
 }
 let sum=0
 for(const b of g.by){
   const f=s.fighters[b.i],left=g.charge*b.mj*MJ/g.inJ
   b.backJ=f.state==='up'?max(0,min(f.cap-f.charge,left)):0
   f.charge+=b.backJ;sum+=b.backJ
 }
 g.backJ=sum
 back(hit+g.lostJ+g.inJ-sum)
 g.outJ=g.inJ;g.charge=0
 const yard=p.broken?s.wreckage:p.stockpile
 yard.stoneKg+=g.stoneKg;yard.metalKg+=g.metalKg
 g.stoneKg=g.metalKg=0
 g.done=true;g.foot=g.by.length?[g.heading*4,0,3]:null
 emit('kneel',{planet:g.side,held:block,hit,by:g.by.length,at:p.top.map((v,i)=>v+p.heartAt[i])})
}

export function validStand(s,g,side){
 if(!g||g.side!==side||!Number.isSafeInteger(g.day)||g.day<1||g.day>s.stats.day.number||
   ![1,-1].includes(g.heading)||typeof g.done!=='boolean'||!Array.isArray(g.by)||g.by.length>MAX_CREW)return false
 if(![g.emberIn,g.emberJ,g.inJ,g.charge,g.stoneKg,g.metalKg,g.blockedJ,g.lostJ,g.dent,g.outJ,g.spentJ,g.backJ].every(quantity)||g.emberIn>48*MJ||g.inJ>CAP_MJ*MJ)return false
 const seen=new Set()
 let mj=0,paid=0
 for(const b of g.by){
   if(!b||!Number.isSafeInteger(b.i)||seen.has(b.i)||!s.fighters[b.i]||
     (s.stats.day.welcome?homeAt(s,b.i,b.at):s.fighters[b.i].side)!==side||
     b.role!==posts[seen.size%4]||![1,-1].includes(b.aim)||!Number.isInteger(b.mj)||b.mj<1||b.mj>12||
     !quantity(b.at)||b.at>s.time||b.at<(g.day-1)*600+480||b.at>=(g.day-1)*600+END||
     !quantity(b.backJ)||b.backJ>b.mj*MJ)return false
   mj+=b.mj;paid+=b.backJ;seen.add(b.i)
 }
 if(g.inJ!==mj*MJ||!close(paid,g.backJ)||g.inJ!==g.outJ+g.charge||g.backJ+g.spentJ>g.inJ+.00001)return false
 const when=(g.day-1)*600
 if(!g.done)return g.day===s.stats.day.number&&s.time>=when+480&&s.time<when+END&&
   g.emberIn===g.emberJ&&g.outJ===0&&g.charge===g.inJ&&g.stoneKg===6*mj&&g.metalKg===12*mj&&
   g.backJ===0&&g.spentJ===0&&g.blockedJ===0&&g.lostJ===0&&g.dent===0&&g.foot===null
 if(g.emberJ+g.charge+g.metalKg+g.stoneKg!==0||g.outJ!==g.inJ||g.spentJ!==g.blockedJ||
   g.blockedJ>limits({...g,charge:g.inJ}).catchJ||g.blockedJ+g.lostJ+240*MJ*g.dent>g.emberIn+.001||
   s.time<when+END)return false
 for(const b of g.by)if(b.backJ>(g.inJ-g.spentJ)*b.mj/mj+.00001)return false
 return mj===0?g.foot===null:Array.isArray(g.foot)&&g.foot.length===3&&g.foot[0]===g.heading*4&&g.foot[1]===0&&g.foot[2]===3
}

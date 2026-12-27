// One decision per 14 or 15 ticks. The two fighters see the same snapshot.
export const name='Kestrel'
export const tip='Close on a diagonal. Let the first rush pass, turn, and strike while they spend light turning back.'
export const meta=Object.freeze({controller:'Diagonal approach'})
const add=(a,b,r=1)=>a.map((x,i)=>x+b[i]*r),mag=a=>Math.hypot(...a),dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0)
const unit=a=>a.map(x=>x/(mag(a)||1))
export function decide({me:m,foe:o,time,seed}){
 const d=add(o.x,m.x,-1),D=mag(d),n=unit(d),v=add(o.v,m.v,-1)
 const closing=-dot(n,v),side=((seed+Math.floor(time/1.85))%2?1:-1)
 const flank=unit([n[2]*side,Math.cos(time*2.7)*.34,-n[0]*side])
 const corner=unit(add(d,o.v,Math.min(.46,D/210)))
 const steer=(dir,boost,act={})=>{
   const move=unit(dir);if(m.x[1]<14&&move[1]<.12)move[1]=.37
   if(m.x[1]>108&&move[1]>-.12)move[1]=-.46
   return {move:unit(move),boost,guard:false,gather:false,grab:false,power:null,stroke:null,...act}
 }
 if(m.heldBy.length)return steer(add(flank,n,-1),true,{guard:true})
 if(m.holding>=0)return steer(add(n,[0,-1,0],1.5),true,{grab:time%.84<.38})
 if(m.down||m.stagger>.085)return steer(add(flank,n,-.8),true,{guard:true})
 const beam=m.charge>=15e6&&D>28&&D<220
 if(D<15)return steer(add(n,flank,.24),true,time%2<.33?{grab:true}:{stroke:'next'})
 if(beam&&(o.down||closing>25||mag(o.v)<21||time%2<.45))return steer(add(flank,n,.18),false,{power:'beam'})
 if(D<46&&closing>57&&!o.down)return steer(add(flank,n,-.26),true,{guard:true})
 if(m.charge<15e6&&D>48)return steer(add(flank,corner,D>125?.7:.06),false,{gather:true})
 return steer(add(corner,flank,D>60?.32:.1),true,D<39?{stroke:'next'}:{gather:m.charge<24e6})
}

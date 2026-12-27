// The original coats are carried on a Kestrel or Vesper rig. Their orders
// transform normal controller input only. Every shot, grab, block and throw
// must still be accepted by the same arena and paid for by this fighter.
const captains=[
  ['Gantry 81','hold',4,'kestrel','Crane grip',1.18,.57,.81],
  ['Caldera 86','beam',5,'vesper','Pressure volley',1.12,.64,.68],
  ['Surge Drake','beam',6,'drake','Bank and dive',.95,.45,.91]
]
export function captain(p,i){
 const [name,first,index,rig,trait,mass,care,bold]=captains[i-16]
 return {...p,name,first,mass:p.mass*mass*(index===6?1:1.31),
    chassis:Object.freeze({kind:index===6?'drake':'shift',index,rig}),
    temper:{...p.temper,first,care,bold},
    meta:Object.freeze({...p.meta,chassis:name,trait})}
}
export function choices(h,input,{f,foe,s,gap,dir,FULL}){
 if(f.down>0||f.heldBy.length||f.step||f.act||f.out)return input
 const legal=f.wait<=0&&!f.hold&&!input.gather
 if(h.kind==='drake'){
   if(!legal)return input
   const side=Math.floor(s.time/4)%2?1:-1
   const circle=gap<14?.47:.14
   const x=dir.x+dir.z*circle*side,y=dir.y+(gap>22&&f.x[1]<foe.x[1]+10?.34:0),z=dir.z-dir.x*circle*side
   const d=Math.max(1,Math.hypot(x,y,z))
   const beam=gap>=20&&gap<95&&f.charge>.64*FULL&&s.time%2.1<.31
   return {...input,move:[x/d,y/d,z/d],boost:gap>42||input.boost,guard:beam?false:input.guard,
      ...(beam?{power:'beam',stroke:null,grab:false}:null)}
 }
 if(h.kind!=='shift'||!legal||input.power)return input
 if(h.index===2&&f.onFoot&&gap<8&&foe.act)return {...input,guard:true,grab:false,stroke:null}
 if(h.index===4&&gap<4.5&&s.time%1.8<.58)return {...input,guard:false,stroke:null,grab:true}
 if(h.index===5&&gap>16&&gap<72&&f.charge>.73*FULL&&s.time%2.5<.41)return {...input,guard:false,stroke:null,grab:false,power:'beam'}
 return input
}

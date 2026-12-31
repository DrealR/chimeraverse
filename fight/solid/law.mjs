// Two bodies cannot be in one place, also when they go the same way at the same speed.
// Who meets head on is thrown back by the arena's own blow. This is the other half: whoever is carried along inside
// somebody else is eased out to the side, a little in every step, until both have room. Fast friends need the room of a car.
const {hypot,min,max}=Math
export const ROUND=2.4,LONG=5.6,WIDE=3.6,SLOW=12,FAST=28,EASE=9 // metres, metres, metres, m/s, m/s, and how fast somebody is eased out, m/s
const flat=v=>hypot(v[0],v[2])
// How much room this pair needs along its way and beside it. `same` = they belong together, so nobody wants to touch.
export function room(a,b,same){
  if(!same)return {long:ROUND,wide:ROUND,way:null}
  const x=a.v[0]+b.v[0],z=a.v[2]+b.v[2],l=hypot(x,z),pace=min(flat(a.v),flat(b.v)),k=l>1e-6?max(0,min(1,(pace-SLOW)/(FAST-SLOW))):0
  const with_=k>0&&(a.v[0]*b.v[0]+a.v[2]*b.v[2])>.5*flat(a.v)*flat(b.v)
  return with_?{long:ROUND+(LONG-ROUND)*k,wide:ROUND+(WIDE-ROUND)*k,way:[x/l,0,z/l]}:{long:ROUND,wide:ROUND,way:null}
}
// Where b has to go to give a room: a flat direction and how many metres are missing. null when both have room.
export function overlap(a,b,same,order=1){
  const d=[b.x[0]-a.x[0],b.x[1]-a.x[1],b.x[2]-a.x[2]];if(max(Math.abs(d[0]),Math.abs(d[1]),Math.abs(d[2]))>=LONG)return null
  const {long,wide,way}=room(a,b,same)
  if(!way){const l=hypot(...d);if(l>=ROUND)return null;const h=hypot(d[0],d[2]),need=Math.sqrt(max(0,ROUND*ROUND-d[1]*d[1]))-h;if(!(need>0))return null
    return {n:h>.05?[d[0]/h,0,d[2]/h]:[order,0,0],need}}
  const along=d[0]*way[0]+d[2]*way[2],side=[way[2],0,-way[0]],across=d[0]*side[0]+d[2]*side[2],left=1-Math.pow((along/long),2)-Math.pow((d[1]/wide),2)
  if(left<=0)return null
  const need=wide*Math.sqrt(left)-Math.abs(across);if(!(need>0))return null
  const s=Math.abs(across)>.05?Math.sign(across):order;return {n:[side[0]*s,0,side[2]*s],need}
}
// One step for everybody. free(x,n) says whether a body may stand there; meet(a,b,n) takes the speed out with which two friends still press together.
export function give(F,dt,{pals,busy,free,meet}){
  let eased=0
  for(let i=0;i<F.length;i++)for(let j=i+1;j<F.length;j++){
    const a=F[i],b=F[j];if(a.out||b.out||busy(a,b))continue
    const same=pals(i,j),o=overlap(a,b,same,(i+j)%2?1:-1);if(!o)continue
    const {n}=o,go=min(o.need,EASE*dt),m=a.mass+b.mass,to=(f,k)=>[f.x[0]+n[0]*k,f.x[1],f.x[2]+n[2]*k]
    let p=to(a,-go*b.mass/m),q=to(b,go*a.mass/m);const pa=free(p,a),qb=free(q,b)
    if(!pa&&!qb)continue
    if(!pa){p=a.x;q=to(b,go);if(!free(q,b))continue}else if(!qb){q=b.x;p=to(a,-go);if(!free(p,a))continue}
    a.x=p;b.x=q;eased++;if(same)meet(a,b,n)
  }
  return eased
}

import {shoulder} from '../../games/returning/space.mjs'
// The Games Keeper. Shorten the final, already smoothed camera arm.
// An eased camera can pass through a corner even when both endpoints of
// the ease were previously safe. Never steer the player or the lock target.
const {hypot,min,max,ceil,exp}=Math
const along=(a,d,t)=>[a[0]+d[0]*t,a[1]+d[1]*t,a[2]+d[2]*t]
export function guardLens(){
 let last=null,arm=0,escape=null
 return function limit(q,body,at,solid,dt){
  if(!q||!at||!body||!solid||q.detached){last=null;escape=null;return q}
  const v=q.eye.map((x,j)=>x-at[j]),range=hypot(...v)
  if(range<.001||!Number.isFinite(range)){last=null;return q}
  const axis=v.map(x=>x/range),dive=at[1]<0&&body.sea
  // Sample the actual lens as well as both sides of the near plane.
  // Start at the body. An earlier frame's valid eye can now be behind rubble.
  const blocked=(x,y,z)=>y<(dive?-47.9:Math.min(.15,at[1]))||solid(x,y,z)
  function obstructed(dist){
    const x=at[0]+axis[0]*dist,y=at[1]+axis[1]*dist,z=at[2]+axis[2]*dist
    return blocked(x,y,z)||blocked(x-.21,y,z)||blocked(x+.21,y,z)||blocked(x,y-.21,z)||blocked(x,y+.21,z)||blocked(x,y,z-.21)||blocked(x,y,z+.21)
  }
  const n=min(128,ceil(range/.38))
  let limit=range
  for(let i=1;i<=n;i++){
    const t=i*range/n
    if(!obstructed(t))continue
    let a=(i-1)*range/n,b=t
    for(let j=0;j<5;j++){
      const m=(a+b)/2
      if(obstructed(m))b=m;else a=m
    }
    limit=max(0,a-.08);break
  }
  // Contract on this frame. Ease back only once the obstruction is gone.
  if(last!==body){arm=range;escape=null}
  last=body
  arm=limit<=arm?limit:min(limit,arm+max(.002,range-arm)*(1-exp(-max(0,dt)*9)))
  // Crowded against two walls, contraction alone shows the fighter's
  // skull. Climb over a shoulder. Keep the same horizontal controls, lock
  // and FOV. Never touch the detached free camera. Prefer the last azimuth
  // until the main arm is actually usable, instead of alternating sides.
  if(q.f&&(arm<4.8||escape&&arm<6.5)){
   const facing=Math.atan2(-q.f[0],-q.f[2])
   escape=shoulder(at,blocked,facing,escape)
   if(escape){const {eye,f,r}=escape;return {...q,eye,f,r,contracted:true,shoulder:true}}
  }else escape=null
  if(range-arm<.015&&limit===range){arm=range;return q}
  const eye=along(at,axis,arm)
  return {...q,eye,contracted:true}
 }
}

// The Stream Keeper. In a crater the long camera arms can all be too big.
// Visit a direction once, remembering the longest complete view on the way.
// The obstacle check includes the whole near plane at the lens, tapering to
// a point at the fighter. Nobody changes what the fighter aims at or sees.
const range=[2.3,3.15,4.3,6,8.8]
const levels=[.46,.12,.81,-.24,1.14,.015,1.45,-.7,-1.16]
const angles=[0,.54,-.54,1.12,-1.12,1.65,-1.65,2.4,-2.4,Math.PI]
export function shoulder(at,blocked,facing,old){
 let best=null
 function tryArm(a,p,end,holding){
   const yaw=facing+a,c=Math.cos(yaw),s=Math.sin(yaw),v=Math.cos(p)
   const dx=s*v,dy=Math.sin(p),dz=c*v
   let start=0
   for(const d of range){
     const n=Math.ceil((d-start)/.32)
     for(let i=1;i<=n;i++){
       const t=start+(d-start)*i/n
       const x=at[0]+dx*t,y=at[1]+dy*t,z=at[2]+dz*t,r=Math.min(.27,t*.28)
       if(blocked(x,y,z)||blocked(x+r,y,z)||blocked(x-r,y,z)||
          blocked(x,y+r,z)||blocked(x,y-r,z)||blocked(x,y,z+r)||blocked(x,y,z-r))return false
     }
     if((!holding||d===end)&&(!best||best.d<d)){
       best={a,p,d,eye:[at[0]+dx*d,at[1]+dy*d,at[2]+dz*d],f:[-dx,-dy,-dz],r:[c,0,-s]}
     }
     if(d===end)return true
     start=d
   }
   return false
 }
 if(old&&tryArm(old.a,old.p,old.d,true))return best
 for(const p of levels)for(const a of angles)if(tryArm(a,p,8.8,false))return best
 return best
}

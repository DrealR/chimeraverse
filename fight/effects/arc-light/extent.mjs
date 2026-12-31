// The Games Keeper. The plane clipped by the graphics card must contain
// the whole coat. A short hold need not pay for the widest possible shot.
// The first expansion adds at most 1.20 times its local radius, limited
// by the available length. The shader's outer gate is in radii.
export function paintRadius(q){
 const {w,S,branch,a,b}=q
 const previous=Math.max(6.3*w+1.9,4*S.more[1])
 const gain=branch?.[3]
 if(!(gain>0))return previous
 const base=w*(1+S.grow)*(1+S.body[3])
 const extra=Math.min(1.2*base,Math.max(0,.185*(b-a)-base))
 let radius=base+extra*gain
 // Across the Street. Carry the second expansion into the scissor box.
 // Even on the descending part of lift the sum rises by at least .48
 // for each unit of radius. The largest possible input bounds the rim.
 const span=b-a
 if(span>8&&w>.75&&radius<.185*span){
   const rise=t=>t>=1?1:t*t*(3-2*t)
   const load=rise((span-8)/20)*rise((w-.75)/.37)*gain
   const lift=Math.min(.28*radius,Math.max(.05*radius,3.6-.52*radius))
   radius+=Math.min(.185*span-radius,lift*load)
 }
 const rim=radius*(S.coil[2]*1.35+.2)
 return Math.max(previous,rim+.03)
}

// The humanoid centre rides above the street. Lower just the transforming
// chassis so that the tyres, after the rig pivot, meet the surviving slab.
// Keep all impulses, launch height and flight in the authoritative frame.
export function axle(grid,x,car,scale){
 if(!grid.district||!(car>0))return x
 const {cell,X,Z}=grid,h=x[1]-cell
 if(h<0||h>5.5)return x
 const a=Math.floor(x[0]/cell+X/2),b=Math.floor(x[2]/cell+Z/2)
 if(!grid.get(a,0,b)||grid.get(a,1,b))return x
 const amount=Math.min(1,car)*Math.min(1,(5.5-h)/2)
 return [x[0],x[1]+(.72*scale-h)*amount,x[2]]
}

// Put the ankle in the street's frame during stance and in the hip's
// frame during swing. The old half-cycle contact demanded 2.61 m of travel
// from a bent pair of legs with less than two metres to spare.
import {can_plant} from './plant.rule.mjs'
const {abs,sin,PI,min,max,sqrt,floor}=Math
const turn=2*PI
export function arcStep(gait,j,stride,span){
 const cycle=gait/turn+.5*j
 const t=cycle-floor(cycle)-.5
 const h=min(.238,span/stride)
 const arc=min(255,floor(abs(t)*512))
 const room=floor(512*h)
 const down=!!can_plant(arc,room)
 if(down)return {down,distance:-t*stride,raise:0,dip:0}
 // At both ends of the swing, backward ankle velocity cancels the
 // body's forward velocity. Mid-swing clears the toe and recovers it.
 const s=t<0?t+1:t,u=min(1,max(0,(s-h)/(1-2*h)))
 const distance=span*(2*u*u*(3-2*u)-1)-(stride-2*span)*u*(1-u)*(1-2*u)
 const rise=Math.pow(sin(PI*u),1.45)
 return {down,distance,raise:rise*(.73-.29*u),dip:rise*.31*(1-u)}
}
export function runner(a,b,j,hip,s,nx,nz,fx,fz){
 const L=a.kind===3?5.65:a.kind===2?4.82:5.22
 const y=b.floor+.242*s
 const room=sqrt(max(0,Math.pow((1.944*s),2)-Math.pow((hip.y-y),2)))
 if(room<.28*s)return null
 const span=min(.70*s,max(.16*s,room-.19*s))
 const step=arcStep(b.gait,j,L,span)
 const width=(j?-1:1)*.145*s
 return {x:hip.x+nx*step.distance+fz*width,y:y+s*step.raise,
    z:hip.z+nz*step.distance-fx*width,bend:.103+step.dip,down:step.down}
}

// Look through the soles along the current velocity for less than half
// a second. Only a solid top under that future point can end a dive.
// The harbor has no solid top over the water. Never plant on its surface.
export function landingIn(grid,x,v){
 const [vx,vy,vz]=v,c=grid?.cell
 if(!grid?.district||!(c>0)||vy>=-12||x[1]<0)return Infinity
 const sole=x[1]-2.05
 const y0=min(grid.Y-1,floor(x[1]/c)-1)
 for(let j=y0;j>=0&&j>y0-24;j--){
   const t=max(0,(sole-(j+1)*c)/(-vy))
   if(t>.48)break
   const l=floor((x[0]+vx*t)/c)+grid.X/2,k=floor((x[2]+vz*t)/c)+grid.Z/2
   if(l>=0&&l<grid.X&&k>=0&&k<grid.Z&&grid.get(l,j,k))return t
 }
 return Infinity
}

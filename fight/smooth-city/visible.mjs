// The city across the water has already been laid on its planet. The gate
// subtracts the difference of two squared radii. That difference is linear
// in x and z, so a plane that misses all eight corners misses the whole box.
import {FAR} from '../layers.gate.mjs'

export function visible(m,b,move,low,bend=0){
  const u=move[0],v=move[2],a=b[0]-144+u,d=b[3]-144+u,c=b[2]-144+v,f=b[5]-144+v
  const far=FAR*FAR
  if(bend&&Math.max(a*a,d*d)+Math.max(c*c,f*f)>=far){
    const x=Math.max(0,a,-d),z=Math.max(0,c,-f)
    if(x*x+z*z<far)return true
    bend=0
  }
  // One bit for each plane. The intersection must be empty for a box to
  // reach the picture. Leave a small guard against rounding at the edge.
  let out=31
  for(let k=0;k<8&&out;k++){
    const x=k&1?d:a,z=k&4?f:c,h=b[k&2?4:1]+move[1]
    const y=(low===null?h:2*low-h)-bend*(u*(2*x-u)+v*(2*z-v))
    const w=m[3]*x+m[7]*y+m[11]*z+m[15]+.25
    const p=m[0]*x+m[4]*y+m[8]*z+m[12],q=m[1]*x+m[5]*y+m[9]*z+m[13]
    out&=(p>w?1:0)|(p< -w?2:0)|(q>w?4:0)|(q< -w?8:0)|(w<0?16:0)
  }
  return !out
}

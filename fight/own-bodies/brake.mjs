// A long, straight, sustained deceleration can be intentional even when a
// single step is stronger than the usual push. Only the pose can use this
// exception. Aim, stride, look direction and hit response keep the raw count.
import {steady_brake} from './rule/laws.mjs'

export function pull(p,t,d,x,y,z,v,i){
  if(!(d>9 && d<=16) || p.out || p.down>0 || p.act || p.heldBy?.length ||
    p.hold || p.flung || p.knock || p.struck?.time===t || p.step ||
    p.draw || p.seam || p.within>=0 || p.onFoot)return 0
  const speed=Math.sqrt(Math.pow(v[i],2)+Math.pow(v[i+1],2)+Math.pow(v[i+2],2))
  if(!(speed>=d))return 0
  return x*v[i]+y*v[i+1]+z*v[i+2] <= -.997*speed*d ? d : 0
}

export function brakeTo(t,n){
  // Cheap for ordinary motion. No look ahead on the player or end of a reel.
  if(n>=24 || !t?.brakes || t.left<24 || t.now<0)return n
  const {ring,N,i,now,brakes,width,slots}=t
  let prev=ring[((now%slots)*N+i)*width+7],start=0,run=0,miss=0
  for(let a=1;a<=24;a++){
    const k=((now+a)%slots)*N+i,j=ring[k*width+7],v=brakes[k]
    if(j!==prev){
      if(j!==prev+1 || !(v>0) || (run && (a!==start+run || Math.abs(v-brakes[((now+start)%slots)*N+i])>.15))){
        miss++
        break
      }
      if(!run)start=a
      run++
    }
    prev=j
  }
  return steady_brake(run,miss) ? 24 : n
}

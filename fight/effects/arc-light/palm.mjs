// The first push can arrive while the wrist is still turning. Never pull
// the straight column back through the pilot. Carry light over the outside
// of the turn from the drawn knuckle to the existing exit. No hit or lamp.
import {arc_budget} from './budget.mjs'
const {sin,cos,hypot,atan2,min,max,PI}=Math
const v3=p=>p?.length===3&&p.every(Number.isFinite)
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=(a,l)=>a.map(v=>v/l)
const cross=(a,b)=>a.map((_,i)=>a[(i+1)%3]*b[(i+2)%3]-a[(i+2)%3]*b[(i+1)%3])
const placed=(o,a,b,c,x,y,z)=>o.map((v,k)=>v+a[k]*x+b[k]*y+c[k]*z)
export function clearTurn(a,b,root,shell=.80){
  const d=sub(b,a),w=sub(root,a)
  const t=min(1,max(0,dot(d,w)/(dot(d,d)||1)))
  return hypot(w[0]-t*d[0],w[1]-t*d[1],w[2]-t*d[2])>=shell
}
export function palmTurn(q,l,knuckle,mouth,hue,phone=false,calm=false){
  const root=l?.points?.[0],end=l?.points?.[1],age=q?.age
  const faults=Number(calm!==false||!q||!!q.gone||!!q.over||q.fight?.front?.phase!=='hold'||q.fight?.step!==1||!!q.fight?.run)
      |Number(!Number.isFinite(age)||age<0||age>=.16)<<1
      |Number(!l||!!l.fixed||!!l.turn||(l.target!=null&&l.target>=0)||!(l.power>0&&Number.isFinite(l.power)))<<2
      |Number(!v3(knuckle)||!v3(root)||!v3(mouth)||!v3(end)||!v3(hue))<<3
  const paths=arc_budget(faults,phone===true?1:phone===false?2:0)
  if(!paths||!Array.isArray(q.lines)||q.lines.length!==2||!q.lines.includes(l))return []
  const other=q.lines[0]===l?q.lines[1]:q.lines[0]
  if(!other||other===l||other.id===l.id||!Number.isInteger(l.id)||l.id<0||!Number.isInteger(other.id)||other.id<0||
     ![0,1].includes(l.side)||other.side!==1-l.side||other.fixed||other.turn||(other.target!=null&&other.target>=0)||
     !Number.isFinite(other.power)||other.power<=0)return []
  const start=sub(knuckle,root),out=sub(mouth,root),aim=sub(end,root)
  const a=hypot(...start),b=hypot(...out),reach=hypot(...aim)
  // Only the actual short safety offset, along the true axis. A hand
  // already admitted by stem, a stale pooled wrist or a hit stays alone.
  if(!(a>=1&&a<=2.9&&Math.abs(b-1.7)<1e-4&&reach>=4&&dot(aim,out)>.99999*reach*b))return []
  const axis=unit(out,b),height=dot(start,axis)
  if(height>.50001)return []
  const side=start.map((v,k)=>v-height*axis[k]),offset=hypot(...side)
  if(offset<.7||height<-.78*a)return []
  const u=unit(side,offset),w=cross(axis,u),arc=atan2(offset,height)
  const gain=min(1,(.16-age)/.055)*min(1,Math.sqrt(l.power/2e6))
  const result=[]
  for(let path=0;path<paths;path++){
    const n=phone?5:path?6:9
    const points=[[...knuckle]]
    for(let j=1;j<n;j++){
      const t=j/n,swing=sin(PI*t),theta=arc*(1-t)
      const R=a+(b-a)*t+swing*(.21+.05*sin(5*PI*t+age*28))
      const z=swing*(path?.32:.05)*sin(PI*t+age*9)+.041*swing*sin(6*PI*t+age*15)
      points.push(placed(root,axis,u,w,cos(theta)*R,sin(theta)*R,z))
    }
    points.push([...mouth])
    const radius=path?.051:phone?.137:.11
    const tint=hue.map(v=>gain*(path?.49+.68*v:.88+1.9*v))
    for(let k=1;k<points.length;k++){
      if(!clearTurn(points[k-1],points[k],root,.80+radius))return []
      result.push([points[k-1],points[k],radius,0,...tint])
    }
  }
  return result
}

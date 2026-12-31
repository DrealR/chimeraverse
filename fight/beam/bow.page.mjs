// A beam that bends, drawn by whatever draws the straight one. The picture stays as it is: everything it puts beside the straight line from the hand
// is laid beside the bow at the same place along it. Where nothing bends it hands back the very same pen.
import {wayOf} from './flight.law.mjs'
import {endsOf} from '../one-width/one-width.mjs'
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export function bow(pen,{from,dir,far,wells,time}){
  if(!wells?.length)return pen
  const l=Math.hypot(...dir),d=dir.map(v=>v/l),way=wayOf({x:from,d,far:Math.min(420,far),wells,time});if(!way)return pen
  const lay=p=>{const q=sub(p,from),s=dot(q,d);if(!(s>0))return p;const w=way.at(s);return add(add(q,d,-s),w.p)}
  return {...pen,
    glow:(a,b,...more)=>{const p=lay(a);return pen.glow(p,a===b?p:lay(b),...more)},
    lamp:(p,...more)=>pen.lamp(lay(p),...more),
    ...(pen.shell?{shell:(p,...more)=>pen.shell(lay(p),...more)}:null),
    ...(pen.sheet?{sheet:q=>pen.sheet({...q,at:lay(q.at),axis:q.axis&&add(q.axis,sub(way.at(dot(sub(q.at,from),d)).d,d),dot(q.axis,d))})}:null),
    ...(pen.light?{light:q=>{let any=false;const n=way.pieces.length;way.pieces.forEach((c,i)=>{const a=Math.max(q.a??0,c.a),b=i===n-1?Math.max(c.b,q.b):Math.min(q.b,c.b);if(!(b-a>.05)||c.a>q.b)return;const last=i===n-1||q.b<=c.b
      any=pen.light({...q,from:add(c.p,c.d,-c.a),dir:c.d,a,b:last?q.b:b,head:last?q.head:false,ends:endsOf(q)&((c.a<=(q.a??0)+1e-6?1:0)|(last?6:0)),open:q.open})||any});return any}}:null)}
}

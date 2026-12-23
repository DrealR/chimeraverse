// Draw a shape and it becomes a cut. The shape chooses the move. The hand's own
// speed sets the force, so the world answers how you moved, not only what you drew.
//
// Fed by HALFLIGHT (Jason Michalas, MIT, commit 1a542a30), whose src/mouse.js reads a
// whole drawn stroke. There each move has a fixed damage. This reader is written
// fresh and adds time: energy is half of mass times speed squared.
//
// Points are [x, y, seconds] with y up, in any unit. A mouse, a finger, a stick,
// a tilted phone or a guitar bend can all make them.
import {strike,settle,EARTH} from './law.mjs'
export const shapes=Object.freeze(['tap','right','left','up','down','triangle','square','circle','zed'])
const {hypot,abs,min,max,round}=Math,gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
function check(path){
  if(!Array.isArray(path)||path.length<1||path.length>4096)throw new RangeError('a stroke has 1 to 4096 points')
  let last=-Infinity
  for(const p of path){
    if(!Array.isArray(p)||p.length!==3||!p.every(Number.isFinite))throw new TypeError('a point is x, y and seconds')
    if(p[2]<last)throw new RangeError('time runs forward')
    last=p[2]
  }
  // A shape has no size of its own, so an absurd one is only drawn smaller.
  const far=path.reduce((m,p)=>max(m,abs(p[0]),abs(p[1])),0)
  return far>1e6?path.map(p=>[p[0]/far,p[1]/far,p[2]]):path
}
function offLine(a,b,p){
  const x=b[0]-a[0],y=b[1]-a[1],t=max(0,min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)))
  return hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y)
}
// Keep only the points a straight edge cannot explain.
function corners(P,slack){
  const keep=new Set([0,P.length-1]),stack=[[0,P.length-1]]
  while(stack.length){
    const [i,j]=stack.pop();let far=slack,at=-1
    for(let k=i+1;k<j;k++){const d=offLine(P[i],P[j],P[k]);if(d>far){far=d;at=k}}
    if(at>0){keep.add(at);stack.push([i,at],[at,j])}
  }
  return [...keep].sort((a,b)=>a-b).map(i=>P[i])
}
// Law: a one-way cut is measured against its own longest straight reach, so turning it changes nothing.
// The directions are written out because sine and cosine round differently from chip to chip.
const compass=[[1,0],[.9807852804032304,.19509032201612825],[.9238795325112867,.3826834323650898],[.8314696123025452,.5555702330196022],[Math.SQRT1_2,Math.SQRT1_2]].flatMap(([c,s])=>[[c,s],[s,c],[-s,c],[-c,s]])
function reach(P,least){
  let far=least
  for(const [c,s] of compass){let lo=Infinity,hi=-Infinity;for(const p of P){const d=p[0]*c+p[1]*s;lo=min(lo,d);hi=max(hi,d)}far=max(far,hi-lo)}
  return far
}
export function read(drawn){
  const path=check(drawn)
  const first=path[0],end=path.at(-1),xs=path.map(p=>p[0]),ys=path.map(p=>p[1])
  const box=[min(...xs),min(...ys),max(...xs),max(...ys)],w=box[2]-box[0],h=box[3]-box[1],span=max(w,h),seconds=end[2]-first[2]
  if(![w,h,seconds].every(Number.isFinite))throw new RangeError('that drawing is too large to measure')
  if(!span)return {shape:'tap',speed:0,seconds,box}
  // Length is measured along the corners, so a shaky hand is not a fast one.
  const bend=corners(path,.075*span);let length=0
  for(let i=1;i<bend.length;i++)length+=gap(bend[i],bend[i-1])
  const speed=length/span/max(seconds,1e-3),out=(shape,pace=speed)=>({shape,speed:pace,seconds,box})
  if(gap(first,end)<.3*span&&min(w,h)>.35*span){
    // A closed loop: start it at its farthest point, so no corner hides the join.
    const mid=[(box[0]+box[2])/2,(box[1]+box[3])/2],turn=path.reduce((a,p,i)=>gap(p,mid)>gap(path[a],mid)?i:a,0)
    const ring=[...path.slice(turn),...path.slice(1,turn+1)],n=corners(ring,.095*span).length-1
    if(n===3)return out('triangle')
    // A circle and a square both simplify to four. The square fills its box.
    let area=0;for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length];area+=a[0]*b[1]-b[0]*a[1]}
    return out(abs(area)/2/(w*h)>.89?'square':'circle')
  }
  if(bend.length===4&&min(w,h)>.35*span){
    const [a,b,c,d]=bend
    if((b[0]-a[0])*(d[0]-c[0])>0&&(b[0]-a[0])*(c[0]-b[0])<0)return out('zed')
  }
  const x=end[0]-first[0],y=end[1]-first[1]
  return out(abs(x)>=abs(y)?(x>0?'right':'left'):y>0?'up':'down',length/reach(bend,max(span,gap(first,end)))/max(seconds,1e-3))
}
// One blade for every player: mass in kilograms, reach in metres, and a tip
// speed no arm can pass. Speed is counted in stroke-widths, never in pixels, so
// a phone, a big screen and a stick carry the same force.
export const steel=Object.freeze({mass:1.2,reach:2,top:34})
export function blade(stroke,sword=steel){
  const speed=min(sword.top,stroke.speed*sword.reach)
  return {speed,energy:.5*sword.mass*speed*speed}
}
// Lay the stroke over a wall of blocks facing the player and cut along it.
export function cut(g,path,{sword=steel,gravity=EARTH}={}){
  const stroke=read(path),{speed,energy}=blade(stroke,sword),[x0,y0,x1,y1]=stroke.box,span=max(x1-x0,y1-y0)||1
  const side=min(g.X,g.Y)*.72,ox=g.X/2-(x0+x1)/2/span*side,oy=g.Y/2-(y0+y1)/2/span*side,seen=new Set(),marks=[]
  const steps=max(1,round(side*1.5))
  for(let i=1;i<path.length||i===1;i++){
    const a=path[i-1],b=path[i]??a
    for(let k=0;k<=steps;k++){
      const t=k/steps,x=round((a[0]+(b[0]-a[0])*t)/span*side+ox),y=round((a[1]+(b[1]-a[1])*t)/span*side+oy)
      if(seen.has(x+','+y))continue
      seen.add(x+','+y)
      let z=0;while(z<g.Z&&!g.get(x,y,z))z++
      if(z<g.Z)marks.push({x,y,z,at:a[2]+(b[2]-a[2])*t-path[0][2]})
    }
  }
  const hits=[],done=new Set(),share=marks.length?energy/marks.length:0
  for(const m of marks)for(const s of strike(g,{x:m.x,y:m.y,z:m.z,energy:share})){
    const i=g.at(s.x,s.y,s.z);if(done.has(i))continue
    done.add(i);hits.push({...s,at:m.at+s.at})
  }
  hits.sort((a,b)=>a.at-b.at)
  return {...stroke,tip:speed,energy,hits,broken:hits.length,...settle(g,hits,{gravity})}
}

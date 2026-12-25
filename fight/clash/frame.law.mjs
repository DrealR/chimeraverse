// Where the lens stands while two push their light at each other: beside them, so that both and the place where they meet are in the picture. Nobody leaves it.
// Pure numbers: the same moment gives the same picture. It knows no page and no fight.
//
//   frame({me,foe,at,size,step,blast,tx,ty,side,rise,turn})  → {eye,yaw,tilt,far}
//
// Rule: closer with each step, wide for the blast. How close is not a number somebody chose: it is the nearest place from which all of them still fit.
// Rule: two who stand far apart are seen from behind the shoulder of the one who plays, and not from the side: from the side both would be dots.
const {hypot,min,max,atan2,asin,sin,cos,abs}=Math,clip=(v,a,b)=>max(a,min(b,v))
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=(a,o=[0,0,1])=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:o},dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
export const ROOM=Object.freeze([1.7,1.48,1.3]),WIDE=2.1,BODY=2.4 // how much wider than need be in step 1, 2 and 3, and for the blast; m around a body
export const IN=.5,OUT=.75,HELD=.75 // s to get there and to go back; s it stays wide after the blast
export const forward=(yaw,tilt)=>[sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt)],right=yaw=>[cos(yaw),0,sin(yaw)]
export const looks=f=>({yaw:atan2(f[0],-f[2]),tilt:asin(clip(f[1],-1,1))})
// How far round behind the one who plays, rad: nothing when they are close, most of the way when they are far apart.
export const round=gap=>.16+.95*clip((gap-45)/150,0,1)
// Is a ball in the picture, and how much room is left around it? 1 touches the edge, more is outside.
export function fills(eye,yaw,tilt,tx,ty,x,size){
  const f=forward(yaw,tilt),r=right(yaw),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],d=sub(x,eye),z=dot(d,f);if(z<=size+.5)return 99
  return max((abs(dot(d,r))+size)/(z*tx),(abs(dot(d,u))+size)/(z*ty))
}
export function frame({me,foe,at,size=2,step=1,part=0,blast=false,tx,ty,side=1,rise=.12,turn=null}){
  const line=sub(foe,me),gap=len(line),flat=unit([line[0],0,line[2]],[1,0,0]),across=[-flat[2]*side,0,flat[0]*side],q=turn??round(gap)
  const from=unit([across[0]*cos(q)-flat[0]*sin(q),rise,across[2]*cos(q)-flat[2]*sin(q)]),look=from.map(v=>-v),{yaw,tilt}=looks(look),all=[[me,BODY],[foe,BODY],[at,min(size,.5*gap+2)]]
  const k=step+clip(part,0,1)-1,i=min(1,Math.floor(k)),room=blast?WIDE:ROOM[i]+(ROOM[i+1]-ROOM[i])*clip(k-i,0,1) // it closes in as the light grows, and never jumps
  // The middle of the picture, seen from there, and then the nearest place from which it all fits.
  let mid=add(me,line,.5),far=1500
  const fit=D=>{const eye=add(mid,from,D);return max(...all.map(([x,b])=>fills(eye,yaw,tilt,tx,ty,x,b)))*room}
  for(let turns=0;;turns++){let near=4;far=3000;for(let n=0;n<24;n++){const D=(near+far)/2;if(fit(D)<=1)far=D;else near=D}
    if(turns===4)break
    const r=right(yaw),f=forward(yaw,tilt),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],eye=add(mid,from,far),on=(a,s)=>all.map(([x,b])=>{const d=sub(x,eye),z=dot(d,f);return (dot(d,a)+s*b)/z})
    for(const a of [r,u])mid=add(mid,a,far*.5*(max(...on(a,1))+min(...on(a,-1))))}
  return {eye:add(mid,from,far),yaw,tilt,far}
}
// Which of the places round them sees them all, with no wall between. free(a,b): 0 to 1, how much of the way is open.
export const PLACES=Object.freeze([[1,.12],[-1,.12],[1,.38],[-1,.38],[1,.8],[-1,.8]].map(Object.freeze))
export function choose(o,free,first=1){
  let best=null;for(const [k,rise] of PLACES){const side=k*first,q=frame({...o,side,rise}),sees=min(free(q.eye,o.me),free(q.eye,o.foe),free(q.eye,o.at));if(!best||sees>best.sees+.02)best={side,rise,sees};if(sees>=1)break}
  return best
}

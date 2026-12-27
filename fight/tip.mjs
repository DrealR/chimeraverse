// Down and up at speed: you tip, and your speed goes with you.
//
// Rule: down kept pressed while you fly tips your path down, the longer the steeper, as far as straight down. Up kept pressed tips it up the same way.
// Rule: let go and it levels out in a curve. Nothing is braked: what you were fast before, you are fast after, and it carries you on as long as you lean that way.
// Rule: it is the same whether you boost, fill yourself with light or do neither, and it asks for no light. The world pulls, or it holds you back.
// Rule: the stick still says where you go over the ground, and the look says how level is level.
// Law: along the path a world gives g times how steep you go, and takes it back on the way up. A stretched body has little air to push away.
// Law: a turn costs a push, so the faster you are the wider it is, and close over the ground it is as tight as you can.
// Mass: the numbers below, chosen by eye.
export const DIVE=Object.freeze({
  leans:.2,             // how far a stick has to lean to say where
  climb:130,fast:90,held:.2,      // m/s, s: with the stick let go: from this speed on, and after this long. Slower or shorter it is what it always was
  tips:[1.2,3.4],grows:.5, // rad/s at once, and at the most after so many seconds
  levels:1.7,           // rad/s when you let go
  push:2500,            // m/s2 that a turn may ask for
  aside:320,least:1.1,  // m/s2 and rad/s: how the stick turns you meanwhile
  air:14000,            // m on which the air takes your speed while you are stretched out
  lifts:.4,frees:.7,    // how much of your own weight you feel on the way up, while a boost carries you and without one
  speeds:300,           // m/s2 up to your walking pace in the air, if you began slower
  ebbs:.04,             // 1/s: how the speed that is left over goes, once you are level again
  near:3,done:.03       // m over the ground that you aim for, rad that count as level
})
const {min,max,hypot,asin,sin,cos,abs,atan2,PI}=Math,D=DIVE
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2]),mad=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const flat=(a,n)=>{const v=mad(a,n,-dot(a,n)),l=len(v);return l>1e-6?[v.map(c=>c/l),l]:[null,0]}
/** What hands ask of the way: -1 down, 1 up, 0 neither. on: the names that are held. */
export const tipOf=on=>Array.isArray(on)?on.includes('drop')?-1:on.includes('rise')?1:0:0
/** How fast the path tips after t seconds, rad/s at this speed. */
export const rate=(t,speed)=>min(D.tips[0]+(D.tips[1]-D.tips[0])*min(1,max(0,t)/D.grows),D.push/max(speed,1))
const C=1200,dear=v=>1/Math.sqrt(1-min(.97,v*v/(C*C))) // near light every push does less
/** How fast it levels, with so many metres left under you and the path at e (rad, below 0 is down). */
export const levels=(e,speed,room)=>min(D.push/max(speed,1),max(D.levels,e<0?1.2*speed*(1-cos(e))/max(room,1):0))
/** One step of the path. v, n: m/s and which way is up. to: the angle you want, turn: rad/s. way: where over the ground, or null. along: m/s2 along the path. Returns the new speed as a vector. */
export function bend({v,n,to,turn,way=null,ahead,along=0,least=0,push=0,dt}){
  let s=len(v);const e=s>1?asin(max(-1,min(1,dot(v,n)/s))):0,[h,l]=flat(v,n);let a=l>max(.5,s*.05)?h:flat(ahead,n)[0]??way
  if(!a)return {v,e,ahead}
  if(way){const c=dot(a,way),x=dot(cross(a,way),n),w=atan2(x,c),most=max(D.least,D.aside/max(s,1))*dt,q=max(-most,min(most,w)),b=cross(n,a);a=a.map((k,i)=>k*cos(q)+b[i]*sin(q))}
  const e_=e+max(-turn*dt,min(turn*dt,to-e));s=max(0,s+along*dt);if(s<least)s=min(least,s+push*dt)
  return {v:a.map((k,i)=>(k*cos(e_)+n[i]*sin(e_))*s),e:e_,ahead:a}
}
// ------------------------------------------------------------- in the open world
export function divesOf({s,G,S,T,say,steered,walk=()=>T.cruise,place=null,g=()=>90,MASS=400}){
  const free=(f,q)=>q.fly&&!q.swim&&!q.sunk&&steered(f.i)&&!s.lift&&!(f.down>0)&&!f.heldBy.length&&!f.step&&!f.seam&&!f.out&&!(f.within>=0)&&!f.act?.live&&!(f.fist?.reel>0)&&!q.pull?.dive&&!(f.grip?.piece)
  // What somebody who tips does in this step, or null. After pace(): it knows what a boost gives.
  function drive(f,u,dt){
    const q=G[f.i],asks=u.tips??0;let t=q.tip??null
    if(!asks&&!t)return null
    if(!free(f,q)){q.tip=null;return null}
    const sp=len(f.v),[way,l]=flat(u.move,[0,1,0]),leans=l>=D.leans
    // Keep the normal rising diagonal while getting up to speed. Once a turn
    // has started it can finish even when gravity brings us below the threshold.
    const rising=asks>0&&!t?.way&&sp<D.climb&&dot(f.v,place?.(f)?.n??[0,1,0])>sp*.6
    if(asks>0&&!t?.way&&(sp<D.fast||rising)){q.tip=null;return null}
    if(asks){if(!t||t.way!==asks){const waits=t&&!t.way&&!t.since?t.waits:0;if(!leans&&(sp<D.fast||waits<D.held)&&!(t?.way)){q.tip={way:0,waits:waits+dt,since:0,ahead:f.face};return null}
        q.tip=t={way:asks,waits,since:0,ahead:len(f.v)>5?f.v:way??f.face};if(f.fist)f.fist.dodge=null;say('tip',f.x,{by:f.i,way:asks,speed:sp})}
    }else if(!t.way&&!(t.since>0)){q.tip=null;return null}else if(t.way){t=q.tip={...t,way:0,since:0}}
    const p=place?.(f)??{n:[0,1,0],h:f.x[1],w:null},own=p.w?g(p.w,p.h):90;if(!(own>9)){q.tip=null;return null} // no world here: there is no down
    const n=p.n,since=t.since+dt,look=leans&&!asks?asin(max(-1,min(1,dot(u.move,n)/max(len(u.move),1e-9)))):0
    const e=sp>1?asin(max(-1,min(1,dot(f.v,n)/sp))):0,to=t.way?t.way*PI/2:look,turn=t.way?rate(since,sp):levels(e,sp,p.h-D.near)
    const pace=walk(f),boost=!!u.boost&&len(q.base??[0,0,0])>0,away=way&&sp>1&&dot(flat(u.move,n)[0]??n,f.v)<-.3*sp
    if(t.level&&(boost||!leans||away||sp<pace*1.25)){q.tip=null;return null} // carried on until you want something else
    const gear=boost?max(0,len(q.base)-sp)/dt:0,feels=max(0,own-(S.pulled?.[f.i]??0))*(e>0?boost?D.lifts:D.frees:1)
    const r=bend({v:f.v,n,to,turn,way:leans?flat(u.move,n)[0]:null,ahead:t.ahead,along:gear-sin(e)*feels-(gear>0?0:sp*sp/D.air)-(t.level?D.ebbs*(sp-pace):0),least:pace,push:D.speeds,dt})
    if(!t.way&&!t.level&&(abs(r.e-to)<D.done||since>4)){say('level',f.x,{by:f.i,speed:len(r.v)});q.tip={way:0,waits:0,since,ahead:r.ahead,level:true}}else q.tip={...t,since,ahead:r.ahead}
    return {want:r.v,pull:2600*dear(sp)*f.mass/MASS}
  }
  return {drive}
}

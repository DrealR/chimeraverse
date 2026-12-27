// The way between worlds, for a fight that does not stop for it. The sky is an arena with
// nothing in it, and it travels. The laws in there are the very same ones: this file only
// hands the two of them over, and says when it is time to go.
//
// Rule: what they have when they leave is what they arrive with. Armour, light, wins and the
// round go across as they are, and momentum is read again from the frame they move into.
import {MIDDLE,BOUND} from './arena.mjs'
import {C,AIR,body,laws,velocity} from './clash.mjs'
import {roam} from './rattle/laws.mjs'
export {MIDDLE,BOUND,roam}
const {hypot,floor,min,max}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
export const LEAST=15,LONG=45 // s in one world, as the rule in rattle/src/lib.rt says them
export const OUT=145,OVER=170 // m: over every roof there is, and where a fight comes in on the next world
export const ways=Object.freeze(['stay','throw','round','time'])

// Law of the moving frame: the same body, its momentum read by someone who flies at `u`.
export function seen({mass,p},u){
  const v=len(u);if(!v)return [...p];if(!(v<C))throw new RangeError('no frame rides with light')
  const w=laws.weight(v);return add(p,u,(w-1)*dot(p,u)/(v*v)-w*hypot(mass,len(p)/C))
}
// Whole seconds in one byte, for the rule.
export const whole8=t=>{if(!Number.isFinite(t))throw new RangeError('a time is a number');return max(0,min(255,floor(t+1e-9)))}
// Which of the things that just happened is a reason to go: 1 a throw faster than sound, 2 a new round, 3 both.
export function cause(events,s){
  let n=0;for(const e of events){const f=e.type==='hit'?s.f[1-e.by]:e.type==='spring'?s.f[e.by]:null;if(f&&len(f.v)>AIR)n|=1;if(e.type==='ready')n|=2}
  return n
}
// Over the roofs, in one place each, and no two beams holding: now they can go.
export const clear=s=>s.f.every(f=>f.x[1]>OUT&&!f.step)&&!s.seams?.length

const plain=['charge','guard','guardWait','down','wait','wantGuard','shape','combo','sore','out','handWait','pause','hurtBy','bitten','ground','door','gather','brink','wasAct','sonic','pin','push'],stamps=['lastBreak','lastSlam','lastDrive','lastBurst','braced']
// Hand the fight from one arena to the other. `by` is added to every place, `frame` is how fast
// the new arena moves, seen from the old one. Clocks differ, so every time is told as an age.
export function carry(from,to,{by=[0,0,0],frame=[0,0,0]}={}){
  const a=from.s,b=to.s,grips=a.holds.filter(h=>h.to>=0&&!h.piece);for(const h of grips){a.holds.splice(a.holds.indexOf(h),1);a.f[h.by].hold=null;a.f[h.to].heldBy=a.f[h.to].heldBy.filter(i=>i!==h.by)}
  from.drop();to.drop();const dirt=from.covers?.();if(dirt)a.f.forEach(dirt.bare) // what a wall left on them stays behind
  const late=b.time-a.time,put=x=>add(x,by)
  if(from.might()&&to.might())from.might().hand(to)
  a.f.forEach((f,i)=>{const g=b.f[i]
    g.mass=f.mass // weight goes with the body, even when neither arena has arms
    for(const k of plain)g[k]=f[k];for(const k of stamps)g[k]=f[k]===undefined?undefined:f[k]+late
    g.x=put(f.x);g.p=seen(f,frame);g.v=velocity(g);g.face=[...f.face];g.armour.cells.set(f.armour.cells);g.trail=f.trail.map(p=>[...put(p),p[3]]);g.was=f.was&&put(f.was)
    g.chips=f.chips.map(c=>({...c,cell:{...c.cell},x:put(c.x),v:add(c.v,frame,-1),still:false}))
    g.act=f.act&&{...f.act};g.draw=f.draw&&{...f.draw};g.tilt=f.tilt;if(f.bulk&&g.bulk)[f.bulk,g.bulk]=[g.bulk,f.bulk];g.step=f.step&&{to:put(f.step.to),until:f.step.until+late};g.flung=f.flung&&{...f.flung,until:f.flung.until+late};g.stung=g.rub=-1
    // What stays behind is an empty place, not a second fighter.
    Object.assign(f,{x:[...f.home],p:[0,0,0],v:[0,0,0],charge:0,door:0,brink:0,gather:false,guard:-1,down:0,act:null,draw:null,step:null,flung:null,chips:[],trail:[],was:null,out:false});delete f.braced})
  if(from.arms()&&to.arms())from.arms().hand(to.arms(),{put,frame,late})
  const speed=v=>len(frame)?velocity({mass:1,p:seen(body({mass:1,v}),frame)}):[...v]
  from.climb?.()?.hand(to.climb?.());from.more?.()?.hand(to.more?.(),{put,speed});from.clock?.()?.hand(to.clock?.())
  b.wins.splice(0,b.wins.length,...a.wins);b.round=a.round;b.easy=a.easy;b.phase=a.phase;b.phaseAt=a.phaseAt+late;b.winner=a.winner;b.hold=a.hold;b.pace=a.pace;if(a.linger)b.linger=a.linger;b.minds=[...a.minds];b.lift=false;b.shocks=[];b.events=[]
  if(b.aloft)b.aloft.reach=max(BOUND,...b.f.map(g=>len(add(g.x,b.aloft.at,-1)))) // whoever is far out is brought in, not yanked in
  b.beams=a.beams.map(q=>({...q,from:put(q.from),born:q.born+late}));b.wells=a.wells.map(w=>({...w,at:put(w.at),born:w.born+late}))
  a.beams=[];a.wells=[];a.phase='fight';a.hold=0;a.lift=false;a.minds=a.minds.map(()=>false);from.forget();to.forget()
  for(const h of grips){b.holds.push(h);b.f[h.by].hold=h;b.f[h.to].heldBy.push(h.by)}
}

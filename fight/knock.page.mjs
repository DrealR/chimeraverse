// What a hard hit leaves behind in the picture: a dark track where somebody slid, dust thrown up on the way, and a burst where they met a wall.
// Rule: it hears what the fight says (`scrape` and `crash` in arena.mjs) and never writes to it. How dark and how much is `leaves(speed)`, nothing else.
// Rule: nothing here flashes. The marks lie on the ground for TRACK s and fade. Mass: the grains, chosen for the eye.
import {leaves} from './knock.mjs'
const {hypot,min,max,random,PI,cos,sin}=Math
export const TRACK=7,DUST=Object.freeze([.70,.63,.54]),MARK=Object.freeze([.055,.045,.04]),KINDS=Object.freeze({1:[.75,.88,.95],2:[.52,.36,.24],3:[.82,.78,.70],4:[.60,.42,.22],5:[.52,.55,.60],6:[.64,.60,.55]})
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],fine=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
export function makeKnockShow({calm=false,phone=false,puff=()=>{},spark=()=>{},near=()=>0,feel=()=>{},sound=()=>{},r=random}={}){
  const few=phone?.5:1,heard=new Map() // when somebody's slide was last heard
  const any=k=>(r()-.5)*k
  function scrape(e,s,me){
    const k=leaves(e.speed);if(!(k>0)||!fine(e.at)||!fine(e.way))return
    const l=hypot(...e.way)||1,w=e.way.map(v=>v/l),side=[-w[2],0,w[0]],c=KINDS[e.mat]??DUST
    for(const o of [-.34,.34])puff(add(add(e.at,side,o+any(.1)),[0,.06,0]),[0,0,0],.34+.22*k,.02,TRACK,MARK,.30+.34*k) // two heels, two lines
    for(let i=0;i<(calm?1:1+2*k)*few;i++)puff(add(e.at,side,any(1.2)),add([any(2),1.4+2.4*k*r(),any(2)],w,-2-7*k),.5+.5*k,2.6+2*k,.7+.6*k,c,.20+.14*k)
    if(!calm)for(let i=0;i<4*k*few;i++)spark(add(e.at,side,any(1)),add([any(6),3+6*r()*k,any(6)],w,5*k),.3+.3*r(),.05,c.map(v=>v*1.2),.6,20)
    const was=heard.get(e.by)??-9;if(!(s.time-was<.28&&s.time>=was)){heard.set(e.by,s.time);sound({type:'land',mat:e.mat??6,energy:0,by:e.by,at:e.at,speed:min(40,8+e.speed*.5)})}
    if(e.by===me&&!calm)feel(0,.10+.14*k)
  }
  function crash(e,s,me){
    if(!e.knocked||!fine(e.at)||!fine(e.way))return
    const k=min(1,max(0,(e.speed-10)/60)),c=KINDS[e.mat]??DUST,n=e.way,u=Math.abs(n[1])>.5?[1,0,0]:[0,1,0],v=[u[1]*n[2]-u[2]*n[1],u[2]*n[0]-u[0]*n[2],u[0]*n[1]-u[1]*n[0]],at=add(e.at,n,-1.2),m=Math.round((calm?6:9+9*k)*few)
    for(let i=0;i<m;i++){const a=(i+r()*.5)/m*2*PI,o=add(u.map(q=>q*cos(a)),v,sin(a));puff(add(at,o,.6),add(o.map(q=>q*(5+13*k)),n,1.5+3*r()),.6+.7*k,3+4*k,.6+.6*k,c,.24+.12*k)} // it runs out along the wall, away from where they hit
    if(!calm)for(let i=0;i<(8+22*k)*few;i++)spark(at,add([any(16),any(16)+4,any(16)],n,8+22*k*r()),.35+.5*r(),.05,c.map(q=>q*1.3),.8,20)
    const far=near(e.at);if(!calm)feel(e.by===me?.18+.3*k:0,(e.by===me?.3+.45*k:.22*k)*max(0,1-far/160))
  }
  return {hear(events,s,me=0){for(const e of events){if(e?.type==='scrape')scrape(e,s,me);else if(e?.type==='crash')crash(e,s,me)}}}
}

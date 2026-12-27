// The promises a match has to keep, looked at every step. The first time one is broken it is written down as one line that
// plays the same thing again: `games <how many> <seed> <tick>`.
//
// Rule: a watcher never changes the match. It only reads.
import {FULL,STEP,EDGE,ROOF} from '../arena.mjs'
import {CELL,X,Z} from '../city.mjs'
import {INTAKE} from '../charge.mjs'
import {STREAM} from '../friends.mjs'
const {hypot,floor,max,abs}=Math
export const WRONG=Object.freeze({
  crash:'the match stops',number:'a body has no place any more',light:'light came from nowhere',debt:'somebody has less than no light',brim:'somebody holds more light than fits',
  blocks:'stones are lost or made',stone:'a body sits inside stone',under:'a body fell through the world',away:'a body left the city',stuck:'somebody wants to go and cannot',quiet:'nobody has touched anybody for a long time',planted:'somebody has to stand still to do something',
  long:'the match does not end',slow:'the law takes too long for one picture'})
export const SLOW=5   // ms of the law for one step. Two of them fit in a picture at sixty a second with time left to draw
// Everything somebody can do with their hands. All of it is done on the wing: a still stick beside any of these is a broken promise.
const DOES=['stroke','guard','power','grab','push','pull','gather','throw','act']
const PAID=new Set(['hit','soak','spring','clash'])
export function watch(g,{found=()=>{}}={}){
  const {s,a}=g,n=s.f.length,seen=new Set(),was=s.f.map(f=>f.charge),inside=new Float32Array(n),pin=s.f.map(f=>({x:[...f.x],at:0})),stones=a.blocks()
  let last=0,motes=0,lent=new Set() // whose light is in the air under another's name: a raised guard turned it round
  const bad=(kind,i,more={})=>{if(seen.has(kind))return;seen.add(kind);found({kind,what:WRONG[kind],who:i,tick:s.tick,time:s.time,line:`games ${n} ${g.seed} ${s.tick}`,...more})}
  // The most light somebody can have come by in this step, from what the arena says happened. Less is always fine.
  function may(f,u){
    let J=(f.gather?INTAKE*STEP:0)+1
    for(const e of s.events){const me=e.by===f.i||e.to===f.i;if(PAID.has(e.type)&&me)J+=e.energy*.3+(e.type==='spring'?5e6:e.type==='clash'?2e6:0)
      if(e.type==='bare'&&e.by===f.i)J+=7e6
      // The light of one of your other two: home to you, or to whoever catches it on the way.
      if(e.type==='more'&&(e.part==='caught'?e.to===f.i:(e.part==='in'||e.part==='back')&&e.by===f.i))J+=e.energy??0
      // Two lights that meet are no longer in the air: both hands get back what they had paid, and hold the seam with it from then on.
      if(e.type==='seam-open'&&(me||lent.has(f.i)||s.events.some(m=>m.type==='mirror'&&m.to===f.i)))J+=e.energy/2
      if(['catch','sip','mote','glow','release','scatter','drink','give','repay','home'].includes(e.type))J+=e.energy??4e6}
    for(const o of s.f)if(o.giving===f.i)J+=STREAM*STEP*1.5
    if(motes||s.call)J+=3e6 // light on the ground, there for whoever touches it
    return J+g.gave(f.i)
  }
  return function look(u=[]){
    if(s.phase!=='fight')return seen
    for(const f of s.f){const i=f.i
      if(!Number.isFinite(f.x[0]+f.x[1]+f.x[2]+f.v[0]+f.v[1]+f.v[2]+f.charge)){bad('number',i);continue}
      const up=f.charge-was[i];was[i]=f.charge
      if(f.charge<-1)bad('debt',i,{J:f.charge});if(f.charge>max(FULL,f.cap??0)+1)bad('brim',i,{J:f.charge})
      if(up>may(f))bad('light',i,{J:Math.round(up),said:s.events.filter(e=>e.by===i||e.to===i).map(e=>e.type).join(' ')})
      if(f.x[1]<-2)bad('under',i,{y:f.x[1]});if(abs(f.x[0])>EDGE+60||abs(f.x[2])>EDGE+60||f.x[1]>ROOF+60)bad('away',i,{x:f.x.map(Math.round)})
      const hard=s.grid.get(floor(f.x[0]/CELL+X/2),floor(f.x[1]/CELL),floor(f.x[2]/CELL+Z/2));inside[i]=hard&&!f.out&&f.x[1]>0?inside[i]+STEP:0;if(inside[i]>1)bad('stone',i,{x:f.x.map(Math.round)})
      if(u[i]&&i!==g.seat&&!f.out&&f.down<=0&&!f.heldBy.length&&!u[i].boost&&hypot(...u[i].move)<=.3){const does=DOES.filter(k=>u[i][k]);if(does.length)bad('planted',i,{does:does.join()})}
      const w=u[i],p=pin[i],wants=w&&!f.out&&f.down<=0&&!f.heldBy.length&&!f.hold&&!f.act&&!f.draw&&!f.gather&&!w.guard&&hypot(...w.move)>.6
      if(!wants||hypot(f.x[0]-p.x[0],f.x[1]-p.x[1],f.x[2]-p.x[2])>2){p.x=[...f.x];p.at=s.time}else if(s.time-p.at>2.5)bad('stuck',i,{x:f.x.map(Math.round),move:w.move})}
    motes=s.motes?.length??0
    lent.clear();for(const b of s.beams)if(b.payer!==undefined)lent.add(b.payer)
    if(s.events.some(e=>PAID.has(e.type)||e.type==='burn'||e.type==='grab'||e.type==='pelt'))last=s.time
    if(s.time-last>25)bad('quiet',-1)
    if(s.tick%1200===0||g.result){const now=a.blocks();if(now!==stones)bad('blocks',-1,{had:stones,has:now})}
    if(g.result?.over==='long')bad('long',-1)
    return seen
  }
}

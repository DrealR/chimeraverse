import {keep as keep_} from './kept.mjs'
// Speed has gears. You pick up by yourself; at the top of a gear the next one opens, and one more click takes it. Too early never stops you.
//
// Rule: shift(), below. It does not know whether you walk, swim or fly: it gets a row of numbers and a walking pace, and that is all.
//   A ship, or a way of moving somebody else thinks of, is one more row.
// Mass: the rows, chosen by feel. Nothing in here reads a clock or rolls a die: the same steps give the same gears.
import {shifts} from './gear-laws.mjs'
import {quick,nimble} from './size.mjs'
const {min,max,hypot,sqrt,log,PI}=Math,len=a=>hypot(...a),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],mix=(a,b,k)=>a+(b-a)*k

// tops: how many times the walking pace each gear reaches, the walk itself first. push: how fast it gets there, in walking paces a second.
// turn: degrees a second at a walk and at the top of the last gear. price: share of your light a second, free for now in every row.
export const ROWS=Object.freeze({
  foot: {tops:[1,2,3.5,6],    push:[0,7,1.55,1.5], turn:[540,70],price:[0,0,0,0]},
  water:{tops:[1,1.9,3.3,5.6],push:[0,2.6,1.2,1.15],turn:[330,55],price:[0,0,0,0]},
  air:  {tops:[1,2,3.3,5],    push:[0,6,1.7,1.7],   turn:[320,80],price:[0,0,0,0]}
})
// One body: does it change by itself, how many gears has it earned, how well does it pick up. For now everybody has the same.
export const PERSON=Object.freeze({auto:true,gears:3,pickup:1})
export const WHEN=Object.freeze({
  share:.9,hold:.35,   // the next gear opens once you hold this share of your top for this many seconds
  shuts:.84,           // and shuts again below this share
  late:.3,             // s: a click this much too early still counts, if the gear opens by then
  own:.25,clean:.25,   // s: by itself it goes in this long after opening. A click of your own within this time never drops the pull
  dip:.4,dips:.3,      // s, share: a later click costs you this: so long, only so much of your pull
  carried:1.1,         // from one ground to another you only come out in a higher gear if you are this much faster than yours can go there
  keeps:.7,slack:.1,   // a gear falls when you are this much slower than where it began, for so many seconds
  apart:.12,           // s: two clicks closer than this are one
  lets:.25,            // s: let go of the run and press again within this, and it was a click
  pass:2.3,            // walking paces: from here on a quick blow is a hit in passing
  ahead:.34            // s: at speed you may ask for a blow this much earlier
})
export const fresh=()=>({gear:0,near:0,open:-1,held:0,asked:-1,dip:0,below:0,row:null,floors:[0],last:9})
const fits=(row,walk,speed,most)=>{let g=1;while(g<most&&speed>=row.tops[g]*walk)g++;return g}
const floorsOf=(q,row,walk)=>{q.floors=row.tops.map((_,g)=>g<2?0:WHEN.keeps*WHEN.share*row.tops[g-1]*walk)}
// waits: both feet are off the ground for a moment. Nothing new opens and nothing is lost.
// One step. Returns what happened, as a list of names: 'opened' 'early' 'clean' 'late' 'itself' 'fell'.
export function shift(q,{runs,click=false,speed,row,walk,blind=false,waits=false,dt},who=PERSON){
  const W=WHEN,most=min(who.gears,row.tops.length-1),said=[];q.last+=dt;q.dip=max(0,q.dip-dt)
  if(!runs){Object.assign(q,fresh(),{last:q.last});return said}
  const press=click&&q.last>=W.apart-1e-9;if(press)q.last=0
  const began=!q.gear;if(began||q.row!==row){const g=fits(row,walk,speed,most);q.gear=began||g<q.gear||speed>row.tops[q.gear]*walk*W.carried?g:q.gear;q.row=row;q.held=0;q.open=-1;q.below=0;q.asked=-1;floorsOf(q,row,walk)} // you start, or the ground under you changes: the speed you have says which gear that is
  const full=speed/(row.tops[q.gear]*walk),next=q.gear<most
  if(blind||!next){q.held=0;q.open=-1;q.asked=-1}
  else{
    if(q.open>=0){if(full<W.shuts&&!waits){q.open=-1;q.held=0}else q.open+=dt}
    else if(!waits){q.held=full>=W.share?q.held+dt:0;if(q.held>=W.hold-1e-9){q.open=0;said.push('opened')}}
    if(press&&!began)q.asked=0;else if(q.asked>=0){q.asked+=dt;if(q.asked>W.late+1e-9){q.asked=-1;said.push('early')}}
    const open=q.open>=0,due=who.auto&&q.open>=W.own-1e-9,to=shifts(most*16+q.gear,(q.asked>=0?1:0)+(open?2:0)+(due?4:0))
    if(to>q.gear){
      const mine=q.asked>=0,clean=q.open<=W.clean+1e-9;said.push(!mine?'itself':clean?'clean':'late');q.dip=mine&&!clean?W.dip:0
      q.gear=to;q.held=0;q.open=-1;q.asked=-1;q.below=0;floorsOf(q,row,walk)
    }
  }
  if(!waits&&q.gear>1&&speed<q.floors[q.gear]){q.below+=dt;if(q.below>=W.slack-1e-9){while(q.gear>1&&speed<q.floors[q.gear])q.gear--;q.below=0;q.held=0;q.open=-1;said.push('fell')}}else q.below=0
  q.near=q.gear>=most?0:q.open>=0?1:min(.98,.7*min(1,speed/(W.share*row.tops[q.gear]*walk))+.28*q.held/W.hold);return said
}
export const topOf=(q,row,walk)=>row.tops[max(1,q.gear)]*walk
// How hard this gear pulls at this speed, m/s²: all of it up to nine tenths of the top, then less and less.
export function pullOf(q,row,walk,speed,who=PERSON){
  const g=max(1,q.gear),top=row.tops[g]*walk;return row.push[g]*walk*who.pickup*(q.dip>0?WHEN.dips:1)*min(1,max(.05,(top-speed)/((1-WHEN.share)*top)))
}
// The faster, the wider: radians a second.
export function turnOf(row,walk,speed){const [a,b]=row.turn,top=row.tops.at(-1);return a*Math.pow(min(max(speed/walk,1),top),(log(b/a)/log(top)))*PI/180}
// What the speed between two bodies does to a blow. Running into it makes it worse, running away softens it. The first few m/s are only footwork.
export const forceOf=between=>{const v=Math.sign(between)*max(0,Math.abs(between)-10);return min(2.6,max(.6,1+v/60))}

// ------------------------------------------------------------- in the open world: whose feet, whose wings
export function cogsOf({s,T,G,S,say,steered}){
  const Q=s.f.map(fresh),who=s.f.map(()=>({...PERSON})),had=s.f.map(()=>({gear:false,boost:false,again:false,latch:false,since:9,rest:0,scale:1,air:false,turned:9,runs:false,aims:0}))
  const row=f=>Q[f.i].row??ROWS.foot,walk=f=>(row(f)===ROWS.air?T.boost(S.atoms[f.i])/2*had[f.i].scale:T.jog(S.atoms[f.i]))*quick(f)
  const speedOf=f=>G[f.i].fly?len(f.v):hypot(f.v[0],f.v[2]),goes=f=>!!f&&steered(f.i)&&Q[f.i].gear>0
  S.gear=s.f.map(()=>null)
  // Once a step, before anybody moves. It answers with the same wishes, and whether you run.
  function read(f,w){
    const i=f.i,q=Q[i],h=had[i],g=G[i],dt=1/120,j=w.jobs;if(!steered(i)||s.lift||s.aloft){Object.assign(q,fresh());h.runs=h.latch=false;S.gear[i]=null;return w}
    if(typeof w.auto==='boolean')who[i].auto=w.auto
    // A plain down press ends the old run. Only a fresh boost can turn it into a plunge.
    const air=!!g.fly,down=air&&!w.boost&&!j?.gear&&(j?.drop||w.move[1]<-.5&&hypot(w.move[0],w.move[2])<.2)
    const stick=!down&&(air?len(w.move):hypot(w.move[0],w.move[2]))>.1;if(air!==h.air){h.air=air;h.turned=0}else h.turned+=dt
    const gear=!!j?.gear,again=!!w.again,click=gear&&!h.gear||w.boost&&!h.boost||again&&!h.again&&h.turned>.2 // however it was asked for, it is one click
    h.since=w.boost?0:h.since+dt;h.latch=stick&&(h.latch||gear);h.gear=gear;h.again=again;h.boost=!!w.boost;h.rest=max(0,h.rest-dt)
    const runs=h.runs=stick&&h.rest<=0&&(w.boost||h.latch||q.gear>0&&h.since<WHEN.lets),legs=!air&&!g.on,k=f.fist
    const on=air?ROWS.air:legs?q.row??ROWS.foot:g.wet?ROWS.water:ROWS.foot,blind=f.down>0||k.reel>0||!!k.dodge||!!k.rush||!!f.hold&&!(air&&f.hold.to>=0)||f.heldBy.length>0||!!f.step
    const before=q.row;q.row??=on;const pace=(on===ROWS.air?T.boost(S.atoms[i])/2*h.scale:T.jog(S.atoms[i]))*quick(f);q.row=before
    const was=q.gear,said=shift(q,{runs,click:click&&runs,speed:speedOf(f),row:on,walk:pace,blind,waits:legs,dt},who[i])
    if(runs&&on.price[q.gear]>0)f.charge=max(0,f.charge-on.price[q.gear]*4e7*dt)
    const old=S.gear[i],now=S.gear[i]={gear:q.gear,near:q.near,of:min(who[i].gears,on.tops.length-1),auto:who[i].auto,open:q.open>=0,opened:old?.opened??-9,early:old?.early??-9,taken:old?.taken??-9,speed:speedOf(f),walk:pace}
    for(const e of said){if(e==='opened')now.opened=s.time;else if(e==='early')now.early=s.time;else if(e!=='fell')now.taken=s.time;say(e==='opened'||e==='early'?e:'gear',f.x,{by:i,gear:q.gear,from:was,near:q.near,how:e})}
    // With the stick centred a boost can catch a fall without starting a gear.
    return runs===!!w.boost||g.pull?.dive&&w.boost&&!stick?w:{...w,boost:runs}
  }
  return  keep_({read,Q,who,goes,
    top:f=>goes(f)?topOf(Q[f.i],row(f),walk(f)):null,
    // On your feet: how hard they push now. Up to a walk the first steps are as quick as ever.
    push:(f,speed)=>goes(f)?speed<walk(f)?T.accel(S.atoms[f.i])*nimble(f)*(row(f)===ROWS.water?.6:1)*(1-.5*speed/walk(f)):pullOf(Q[f.i],row(f),walk(f),speed,who[f.i]):null,
    turn:(f,speed)=>goes(f)&&speed>walk(f)?turnOf(row(f),walk(f),speed)*nimble(f):null,
    // Nobody stops dead from a sprint: the faster you were, the longer you roll out.
    roll:(f,speed)=>steered(f.i)?mix(1,.42,min(1,max(0,speed/(T.jog(S.atoms[f.i])*quick(f))-2)/3.5)):1,
    // In the air: how fast you want to be one step from now, on the way to the top of this gear. thin: how much further every gear goes up here. lean: how far the stick is pushed.
    air(f,thin,lean=1){
      const h=had[f.i];h.scale=thin;if(!goes(f)||Q[f.i].row!==ROWS.air)return null
      const v=len(f.v),w=walk(f),top=min(T.fast,topOf(Q[f.i],ROWS.air,w))*min(1,lean/.9);h.aims=top;return v>=top?max(top,v-top*.9/120):min(top,max(v,w*.9)+pullOf(Q[f.i],ROWS.air,w,v,who[f.i])/120)
    },
    aims:f=>had[f.i].aims, // the speed all of that is on the way to
    bends:(f,own)=>{if(!goes(f)||Q[f.i].row!==ROWS.air)return own;const v=len(f.v);return min(own,max(200,v*turnOf(ROWS.air,walk(f),v)*nimble(f)))},
    // Is this a body that hits in passing? How much sooner may it ask?
    fast:f=>goes(f)&&speedOf(f)>=WHEN.pass*T.jog(S.atoms[f.i])*quick(f)*(G[f.i].fly?1.6:1),
    ahead:f=>goes(f)?max(0,speedOf(f)-20)*WHEN.ahead:0,
    between:(from,to,o)=>dot(from,to)-dot(o.v,to),force:forceOf,
    // Everything you had went into one blow, or came back to you: you stand, and begin again from there.
    spent(f){const h=had[f.i];Object.assign(Q[f.i],fresh());h.latch=false;h.rest=.3;h.since=9}
  },()=>({set:[s,T,G,S,say,steered],held:[Q,who,had]}),v_=>{[s,T,G,S,say,steered]=v_})
}

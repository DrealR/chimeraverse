// Round the world, and round again. Inside a world, straight on is the way home.
//
// Rule: nothing with weight reaches this world's light (C, 1200 m/s), so nobody RUNS at 9400. Your own speed stays your own. Keep a boost
//       straight on and the way itself goes along with you, more and more: that is what carries you round. In space it always did (T.tide).
// Rule: the way only carries over open sea. Near the town it lets go, softly, and between the houses you have your own speed and nothing else.
//       So nobody is ever carried through a wall, and you see the town come.
// Rule: the world is round, so straight on ends where you began. On the way back the way leans a little toward that spot, never more than `lean`.
// Rule: letting go, turning hard, a blow that knocks you: the way lets go of you, and the count starts over.
// Rule: a wall in the way costs you speed and not the count, as long as you go on: `waits` seconds to be fast again.
// Rule: light is asked for at the start of a round. Once it has begun you are brought all the way round, so nobody is left out at sea.
// Rule: steer up in the air and the way climbs with you, at the angle you fly. So a world low in the sky can still be reached: you go out through the top.
//       Down, a jump or a knock is only your own. Above the top the way lets go of you along your flight, within `falls` seconds.
// Mass: the numbers here. No clock and no dice: it counts steps.
export const LAPS=Object.freeze({
  fast:9400,          // m/s, your own and the way together
  grows:3,falls:1,    // s until it carries all it can, and until it has let go again
  gear:2,least:55,    // the gear and the m/s of your own from which it begins
  town:160,open:1500, // m from the middle of the town where it lets go, and how far out from there it carries all of it
  level:.8,           // how level you have to go: straight up is the way out of the world
  hard:.42,lag:.6,    // a turn is hard when you are this far (rad) from where you were heading `lag` s ago
  waits:2.5,          // s
  lean:.05,           // at most this share of the way goes sideways, toward the spot you began at
  needs:1.5e6,price:.25e6, // J: with less light a round does not begin, and what it takes a second. A round is a little over 1e6, a full body has 40e6
  brings:1000,        // m/s: the most a blow gets out of it
  shore:2600          // m from the town: on foot you are told here that it comes
})
const {hypot,min,max,atan2,abs,PI,sqrt}=Math,L=LAPS,clip=v=>max(0,min(1,v)),ease=v=>(v=clip(v),v*v*(3-2*v))
export const fresh=()=>({t:0,gone:0,n:0,dir:null,from:null,home:false,told:false,slow:0})
// How much the way carries, m/s, at a place `out` metres from the middle of the town, after t seconds, for a body with `own` m/s. The beginning is soft: a short boost stays what it was.
export const carries=(t,out,own)=>max(0,L.fast-own)*Math.pow(clip(t/L.grows),3)*ease((out-L.town)/L.open)
const turned=(a,b)=>abs(atan2(a[0]*b[1]-a[1]*b[0],a[0]*b[0]+a[1]*b[1]))
// One step of one body. x: [x,z] from the middle of the town. v: its own [x,z] speed. on: their hands keep it up and nothing holds them. fast: level, and quick enough. R: of the world.
// Back comes how far the way carries it now, [x,z], and whether a lap is full. q changes.
export function run(q,{x,v,on,fast=on,dt,R}){
  const own=hypot(v[0],v[1]),h=own>1e-6?[v[0]/own,v[1]/own]:null,out=hypot(x[0],x[1])
  const over=()=>{q.gone=0;q.n=0;q.from=null;q.home=q.told=false}
  q.slow=on&&!fast?q.slow+dt:0;if(q.slow>L.waits)on=false
  if(on&&fast&&h){
    if(!q.dir)q.dir=h;else{const k=min(1,dt/L.lag),d=[q.dir[0]+(h[0]-q.dir[0])*k,q.dir[1]+(h[1]-q.dir[1])*k],l=hypot(d[0],d[1])||1;q.dir=[d[0]/l,d[1]/l]}
    if(turned(q.dir,h)>L.hard){on=false;over()}
  }
  if(!on||!fast||!h){if(!on)over();q.t=max(0,q.t-dt*L.grows/L.falls);if(q.t===0)q.dir=null;if(on&&q.gone)q.gone+=own*dt;if(!h||!q.t)return {move:[0,0],way:0,lap:false}}
  else{q.from??=[x[0],x[1]];if(out>L.town)q.t=min(L.grows,q.t+dt)}
  const way=carries(q.t,out,own);let step=way*dt,move=[h[0]*step,h[1]*step]
  if(on&&fast&&q.home&&step>0){ // on the way back: a little toward where you began
    const d=[q.from[0]-x[0],q.from[1]-x[1]],ahead=d[0]*h[0]+d[1]*h[1],side=-d[0]*h[1]+d[1]*h[0]
    if(ahead>step){const s=max(-L.lean*step,min(L.lean*step,side*step/max(step,ahead-L.open)));move=[move[0]-h[1]*s,move[1]+h[0]*s]}
  }
  if(step>0&&out>L.town){ // never a step into the town
    const a=Math.pow(move[0],2)+Math.pow(move[1],2),b=x[0]*move[0]+x[1]*move[1],c=out*out-Math.pow(L.town,2),k=b*b-a*c;if(b<0&&k>0){const t=(-b-sqrt(k))/a;if(t<1){move=[move[0]*max(0,t),move[1]*max(0,t)];step*=max(0,t)}}
  }
  let lap=false;if(on&&fast){q.gone+=step+own*dt;const round=2*PI*R;if(q.gone>=round*(q.n+1)){q.n++;q.home=false;lap=true}}
  return {move,way,lap}
}
// ------------------------------------------------------------- in the open world
// How fast somebody really comes along, their own speed and the way together, m/s. For the picture.
export function sped(S,f){const w=S?.way?.[f.i]??0,h=hypot(f.v[0],f.v[2]);return w>0&&h>0?[f.v[0]*(1+w/h),f.v[1],f.v[2]*(1+w/h)]:f.v}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
// All it remembers lies in G[i].lap, S.laps (full rounds) and S.way (m/s the way carries now), so a moment can be put back whole.
export function lapsOf({s,G,S,R,say,cogs,steered}){
  S.laps=s.f.map(()=>0);S.way=s.f.map(()=>0);S.gone=s.f.map(()=>0);S.full=s.f.map(()=>0);S.took=s.f.map(()=>0);const of=f=>G[f.i].lap??=fresh(),still=f=>{G[f.i].lap=fresh();S.laps[f.i]=0;S.way[f.i]=0;S.gone[f.i]=0}
  // Only somebody's own hands: the computer fighter stays where it lives.
  function may(f,u,q){
    if(!G[f.i].inside||!steered(f.i)||f.out||s.lift||!u?.boost||!(hypot(u.move[0],u.move[2])>.3))return false
    return !(f.down>0||f.hold||f.heldBy.length||f.seam||f.step||f.draw||f.wind||f.last)&&(q.gone>0||f.charge>=L.needs)
  }
  const quick=f=>{const flat=hypot(f.v[0],f.v[2]);return (cogs.Q[f.i]?.gear??0)>=L.gear&&flat>=L.least&&flat>=hypot(flat,f.v[1])*L.level}
  function brings(f,by){ // somebody, and everything that hangs on them
    f.x=add(f.x,by);f.was=null;f.trail=f.trail.map(t=>[...add(t,by),t[3]]);for(const c of f.chips)c.x=add(c.x,by)
    for(const b of s.beams)if(b.by===f.i)b.from=add(b.from,by);for(const a of S.loose)if(a.to===f.i)a.x=add(a.x,by)
  }
  function leaves(f,q,dt){
    const t=max(0,q.t-dt*L.grows/L.falls),own=hypot(...f.v);if(!t||own<1e-6){if(q.t||q.n||q.gone||S.way[f.i])still(f);return}
    G[f.i].lap={...fresh(),t};S.laps[f.i]=0;const way=S.way[f.i]=carries(t,1e9,own);brings(f,f.v.map(v=>v/own*way*dt))
  }
  return {
    step(dt,hands){for(const f of s.f){
      const q=of(f);if(f.jumped===s.tick||f.out){still(f);continue}
      if(!G[f.i].inside){leaves(f,q,dt);continue}
      const u=hands[f.i],on=may(f,u,q),fast=quick(f);if((!on||!fast&&!q.gone)&&!(q.t>0)){if(q.n||q.gone||S.way[f.i])still(f);continue}
      const {move,way,lap}=run(q,{x:[f.x[0],f.x[2]],v:[f.v[0],f.v[2]],on,fast,dt,R}),own=hypot(f.v[0],f.v[2]),up=on&&G[f.i].fly&&u.move[1]>.1&&f.v[1]>0?f.v[1]/own*hypot(move[0],move[1]):0;S.way[f.i]=way;S.laps[f.i]=q.n;if(!q.gone||!(q.began>=0))q.began=s.time;S.gone[f.i]=q.gone
      if(way>50&&on){const v=min(L.brings,own+way);f.brought={v,way:[f.v[0]/own*v,0,f.v[2]/own*v],at:s.time}} // what a blow out of a round weighs (weight.mjs): it holds for a moment after
      if(way>0&&on){const J=min(f.charge,L.price*dt*min(1,q.t/L.grows));f.charge-=J;if(s.atom)s.atom.home+=J}
      if(move[0]||move[1])brings(f,[move[0],up,move[1]])
      if(on&&f.onFoot&&q.home&&!q.told&&hypot(f.x[0],f.x[2])<L.shore){q.told=true;say('shore',f.x,{by:f.i})}
      if(lap){q.told=false;S.full[f.i]++;S.took[f.i]=s.time-q.began;q.began=s.time;say('lap',f.x,{by:f.i,n:q.n});if(f.charge<L.needs)still(f)}
    }},
    // The far side of the world is where the way home begins (layers.mjs says when).
    hears(events){for(const e of events)if(e.type==='layer'&&e.how==='round')of(s.f[e.by]).home=true}
  }
}

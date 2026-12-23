// What the world does for somebody once their rule is awake. Fifteen ways to bend it, one for each thing a hand can do.
//
//   bend(scene,{did,me,friend,foe,share},push,ledger)
//
// scene is {f, loose, dt, solid?}: the arena's own bodies and stones. push is {to,by,J}, the push one body just
// took, or null. Whatever changes hands leaves one place and lands in another: a push is felt by two, the ground
// is one of them, light is paid by the one whose rule it is, and what is left over goes home to the Super Atom.
// ledger is {ground, paid, home, heat, ahead}. Every bend writes in it, so the books can be read by anybody.
//
// Rule: everything here. Mass: none.
import {CELL} from './city.mjs'
import {materialOf} from './law.mjs'
import {velocity,energyOf} from './clash.mjs'
import {INTAKE} from './share.mjs'
import {weldOf} from './gift.mjs'
const {sqrt,min,max,floor}=Math,hypot=(x,y,z)=>sqrt(x*x+y*y+z*z) // a root is the same on every machine
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],times=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?times(a,1/l):[0,0,0]},apart=(a,b)=>len(sub(b.x,a.x))
const FULL=4e7
export const LEAN=3e5,POWER=INTAKE       // N the world leans with at a whole share, W it may spend doing it: what a body can take in
export const FAR=150,CLOSE=60,ROUND=40   // m light presses, m a hold or a gift reaches, m stone and stillness reach
export const SLIP=.4,MENDS=6             // how much of a foe’s second can change hands, plates a second the world sets by itself: half of what hands do
export const STONES=24,EACH=12,FLIES=110 // stones moved at once, stones or plates a second at a whole share, m/s a stone is sent at
export const flows=Object.freeze(['guard','stand','leave','spare','strike','fling']) // these wait for a push. The others act while the moment lasts.
export const ledger=n=>({ground:[0,0,0],paid:0,home:0,heat:0,ahead:Array(n).fill(0),off:0})
const kilos=(L,n)=>materialOf(L.id[n]&7).density*CELL*CELL*.02 // a city block is a thin box, as in the arena

// One plate goes home to its own body, and the one who does it pays for the heat of the weld.
export function plate(me,o,near=CLOSE){
  let n=-1,best=near;o.chips.forEach((c,i)=>{const l=len(sub(c.x,o.x));if(l<best){best=l;n=i}});if(n<0)return 0
  const c=o.chips[n],heat=weldOf(c.id);if(me.charge<heat)return 0
  me.charge-=heat;o.chips.splice(n,1);o.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id);return heat
}
// The nearest loose stones, nearest first, kept in order as they are found.
const stones=(s,at,r,most=STONES,fit=null)=>{
  const L=s.loose,out=[],far=[];if(!L)return out
  for(let n=0;n<L.n;n++){
    if(L.mode[n]===1)continue
    const j=n*3,dx=L.x[j]-at[0],dy=L.x[j+1]-at[1],dz=L.x[j+2]-at[2],l=dx*dx+dy*dy+dz*dz
    if(!(l<r*r)||out.length===most&&!(l<far[most-1])||fit&&!fit(n))continue
    let k=out.length===most?most-1:out.length;for(;k>0&&far[k-1]>l;k--){far[k]=far[k-1];out[k]=out[k-1]}far[k]=l;out[k]=n
  }
  return out
}
const stone=(L,n)=>{const m=kilos(L,n),j=n*3;return {mass:m,loose:true,p:body(m,[L.v[j],L.v[j+1],L.v[j+2]]),put(p){const v=velocity({mass:m,p});L.v[j]=v[0];L.v[j+1]=v[1];L.v[j+2]=v[2]}}}
const body=(m,v)=>{const l=hypot(...v)/1200,w=1/Math.sqrt(max(1e-12,1-l*l));return v.map(x=>x*m*w)}
const who=f=>({mass:f.mass,p:f.p,put(p){f.p=p;f.v=velocity(f)}})
// Law: a push has two ends. Move as much of it as the payer can afford, and send home what is left over.
// parts is [[thing or null for the ground, push]], and the pushes add up to nothing.
// Loose stone never pays: what it loses goes home. The arena lets a jammed stone pile up speed it never spends.
function shift(parts,me,L,most=Infinity){
  // This runs for every bend of every step, so it weighs in place. `energyOf`, written out: same sums, same order.
  const N=parts.length,had=new Float64Array(N),can=min(me.charge,most);let pay=0,back=0
  const weigh=(m,x,y,z)=>{const l=Math.hypot(x,y,z);return l*(l/(m+Math.hypot(m,l/1200)))}
  const bill=k=>{pay=0;back=0;for(let n=0;n<N;n++){const q=parts[n][0];if(!q)continue;const J=parts[n][1],e=weigh(q.mass,q.p[0]+J[0]*k,q.p[1]+J[1]*k,q.p[2]+J[2]*k)-had[n];if(q.loose&&e<0)back-=e;else pay+=e}return pay}
  for(let n=0;n<N;n++){const q=parts[n][0];if(q)had[n]=energyOf(q)}
  let k=1;if(bill(1)>can){let lo=0,hi=1;for(let i=0;i<40;i++){const m=(lo+hi)/2;if(bill(m)>can)hi=m;else lo=m}k=lo}
  if(!(k>1e-6))return null
  bill(k);const cost=pay;L.home+=back;let sum=0;for(const [q,J] of parts){if(q)q.put(q.p.map((v,i)=>v+J[i]*k));else for(let i=0;i<3;i++)L.ground[i]+=J[i]*k;sum=max(sum,len(J)*k)}
  if(cost>0){me.charge=max(0,me.charge-cost);L.paid+=cost}else L.home-=cost
  return {push:sum,joules:cost,k}
}
const still=(q,v,k)=>{const u=velocity(q);return [0,1,2].map(i=>(v[i]-u[i])*q.mass*k)}

// The fifteen. Each is one line of what moves, from whom, to whom.
const does={
  // The push goes back where it came from. The ground is what you brace on.
  guard:(s,h,me,_,foe,J)=>[[who(me),times(J,-h)],[who(foe),times(J,-h)],[null,times(J,2*h)]],
  // The push meant for them comes to you.
  stand:(s,h,me,a,_,J)=>[[who(a),times(J,-h)],[who(me),times(J,h)]],
  // The push that follows you goes into the ground.
  leave:(s,h,me,_,foe,J)=>[[who(me),times(J,-h)],[null,times(J,h)]],
  // No push passes between you and your foe. The ground takes it, whichever of you it was meant for.
  spare:(s,h,me,_,foe,J,to)=>[[who(to),times(J,-h)],[null,times(J,h)]],
  // Your push goes deeper: what is left in you goes into them.
  strike:(s,h,me,_,foe,J)=>[[who(foe),times(J,h)],[who(me),times(J,-h)]],
  // The push goes on into the next one.
  fling:(s,h,me,_,foe,J)=>{let next=null,near=ROUND;for(const o of s.f)if(o!==foe&&o.side!==me.side&&!o.out){const l=apart(o,foe);if(l<near){near=l;next=o}}return next&&[[who(foe),times(J,-h)],[who(next),times(J,h)]]},
  // Light presses your foe away, and you feel it lean on you.
  beam:(s,h,me,_,foe)=>{if(apart(me,foe)>FAR)return null;const J=times(unit(sub(foe.x,me.x)),LEAN*h*s.dt);return [[who(foe),J],[who(me),times(J,-1)]]},
  // Everything leans toward you: your foe, and the loose stone.
  well:(s,h,me,_,foe)=>{const parts=[],sum=[0,0,0],lean=(q,x,F)=>{const J=times(unit(sub(me.x,x)),F*h*s.dt);parts.push([q,J]);for(let i=0;i<3;i++)sum[i]-=J[i]};if(foe&&apart(me,foe)<FAR)lean(who(foe),foe.x,LEAN);for(const n of stones(s,me.x,ROUND))lean(stone(s.loose,n),[...s.loose.x.slice(n*3,n*3+3)],kilos(s.loose,n)*60);return parts.length?[...parts,[who(me),sum]]:null},
  // Your foe cannot leave your side: two bodies share one speed, more and more.
  grab:(s,h,me,_,foe)=>{if(apart(me,foe)>CLOSE)return null;const m=me.mass*foe.mass/(me.mass+foe.mass),a=velocity(me),b=velocity(foe),J=[0,1,2].map(i=>(b[i]-a[i])*m*min(1,h*8*s.dt));return [[who(me),J],[who(foe),times(J,-1)]]},
  // The ground lets go of you.
  rise:(s,h,me)=>{const J=[0,LEAN*h*s.dt,0];return [[who(me),J],[null,times(J,-1)]]},
  // Everything near you slows to your pace, and the ground takes the rest.
  still:(s,h,me,_,foe)=>{const k=min(1,h*6*s.dt),v=velocity(me),parts=[],sum=[0,0,0],slow=q=>{const J=still(q,v,k);parts.push([q,J]);for(let i=0;i<3;i++)sum[i]-=J[i]};for(const o of s.f)if(o!==me&&o.side!==me.side&&!o.out&&apart(o,me)<ROUND)slow(who(o));for(const n of stones(s,me.x,ROUND))slow(stone(s.loose,n));return parts.length?[...parts,[null,sum]]:null}
}
// Now and then: `EACH` a second at a whole share. A window tells how long it has been open.
const due=(s,w,each=EACH)=>w.since===undefined||floor(w.since*each*w.share+1e-6)!==floor((w.since-s.dt)*each*w.share+1e-6)
export function bend(s,w,push,L){
  const h=min(1,max(0,w.share)),me=s.f[w.me],a=w.friend>=0?s.f[w.friend]:null,foe=w.foe>=0?s.f[w.foe]:null,did=w.did;if(!(h>0)||!me||me.out)return null
  const out=(r,to)=>r&&{did,me:w.me,to,push:r.push??0,joules:r.joules??0}
  if(flows.includes(did)){
    if(!push||!(len(push.J)>0))return null
    const to=s.f[push.to],by=push.by>=0?s.f[push.by]:null;if(!by||by.side===to.side)return null
    const mine=did==='guard'||did==='leave'?to===me:did==='stand'?to===a&&a!==me:did==='spare'?to===me||by===me:by===me
    if(!mine)return null
    // One push is one push. Whoever comes second finds what the first one left.
    const pool=did==='strike'?'more':'left',left=push[pool]??1,k=h*left,parts=k>0&&does[did](s,k,me,a,to===me?by:to,push.J,to),r=parts&&shift(parts,me,L);if(!r)return null
    push[pool]=left-k*r.k;return out(r,did==='stand'?w.friend:to===me?push.by:push.to)
  }
  if(did==='give'){if(!a||a===me||a.out||apart(me,a)>CLOSE)return null;const n=min(INTAKE*h*s.dt,me.charge,FULL-a.charge);if(!(n>0))return null;me.charge-=n;a.charge+=n;return out({joules:n},w.friend)}
  if(did==='mend'){if(!a||a===me||a.out||apart(me,a)>CLOSE||!due(s,w,MENDS))return null;const heat=plate(me,a);if(!heat)return null;L.heat+=heat;return out({joules:heat},w.friend)}
  if(did==='step'){ // the moment is yours before it is theirs: seconds pass from their clock to yours, and light pays for them
    const cost=POWER*h*s.dt,t=SLIP*h*s.dt;if(!foe||foe.out||apart(me,foe)>FAR||me.charge<cost)return null;me.charge-=cost;L.home+=cost
    for(const [f,k] of [[me,t],[foe,-t]]){const x=f.x.map((v,i)=>v+f.v[i]*k);if(!s.solid?.(x))f.x=x;for(const c of ['wait','guardWait'])if(f[c]>0)f[c]=max(0,f[c]-k);if(f.act)f.act.age=max(0,f.act.age+k);L.ahead[f.i]+=k}
    return out({joules:cost},w.foe)
  }
  if(did==='hurl'){
    if(!foe||foe.out||apart(me,foe)>FAR||!due(s,w)||!s.loose)return null
    const Q=s.loose,[n]=stones(s,me.x,ROUND,1,n=>hypot(Q.v[n*3],Q.v[n*3+1],Q.v[n*3+2])<60&&Q.mode[n]===0);if(n===undefined)return null
    const q=stone(Q,n),d=sub(foe.x,[...Q.x.slice(n*3,n*3+3)]),t=len(d)/FLIES,J=sub(body(q.mass,times(unit(d.map((v,i)=>v+foe.v[i]*t+(i===1?8.3*t*t:0))),FLIES)),q.p),r=shift([[q,J],[who(me),times(J,-1)]],me,L)
    if(!r)return null;Q.age[n]=.03;Q.by[n]=w.me;return out(r,w.foe)
  }
  if(!foe&&(did==='beam'||did==='grab')||foe?.out&&did!=='rise'&&did!=='still')return null
  const parts=does[did](s,h,me,a,foe);return parts&&out(shift(parts,me,L,POWER*h*s.dt),did==='rise'||did==='still'?w.me:w.foe)
}
// The whole scene, counted: every push and every joule in it.
export function books(s){
  const push=[0,0,0];let energy=0;const add=(m,p)=>{energy+=energyOf({mass:m,p});for(let i=0;i<3;i++)push[i]+=p[i]};for(const f of s.f){add(f.mass,f.p);energy+=f.charge}
  const L=s.loose;if(L)for(let n=0;n<L.n;n++){const q=stone(L,n);add(q.mass,q.p)}
  return {push,energy}
}

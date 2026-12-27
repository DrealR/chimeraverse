// Flying as a swimmer moves. A push comes and goes like a breath, and a turn swings the speed you have round to where you point.
//
// Law: the push grows and fades in the body's own time, it is never switched on or off. So a hand that comes in small steps still gives one round way.
// Law: what is needed sideways turns you and does no work, so it takes none of your speed. Only somebody who wants back the way they came brakes.
// Rule: the last bit is taken softly, and then you have exactly what you asked for: the same top, the same dead stop.
// Rule: whatever is quicker than flying (a dodge, a step, a lunge, a blow, a fall, feet, water) does not come through here, and the plan begins again from what you have after it.
//
// All it remembers is {v,a,push,owed,at}: the speed it planned, the push it is in, all it gave with it, what the breath still owes, and the step it did that on. Plain numbers, made new each step, so a moment can be put back whole.
// Everything in here counts in speed times weight (laws.weight): there, a push does the same at a walk and near the top speed.
import {laws,C} from './clash.mjs'
export const SMOOTH=Object.freeze({
  breath:[.0125,.022], // s: how fast a push comes from rest, and how fast it goes
  calm:[60,300],// m/s: between these two speeds that difference goes away. Fast, the very first step already shows
  soon:16,      // 1/s: how hard it still goes for the last bit
  owes:.5,      // times your push: what the breath kept back at the start, you get back this fast, and then no more. So you are as fast as if it had been switched on
  keel:1.45,    // times your push that air can hold you with sideways
  swings:[.25,.6], // share of the speed you want from which a turn is a swing, and from which it is nothing else
  lifts:10,     // times the share of the speed you want by which you still have to rise: over a tenth of it, it is a climb
  sinks:.3,     // pointing down by more than this share, nobody holds you back from falling faster (as in fall.mjs)
  back:.5,      // cosine: up to 120 degrees off you keep all your speed, and straight back you brake for all of it
  lost:12,      // m/s: so far off the plan, something else has moved you
  rest:.01,     // m/s: this close you are there
  over:4        // m/s²: a push smaller than this has run out
})
const {hypot,exp,min,max,acos,sqrt}=Math,Z=[0,0,0],len=a=>hypot(a[0],a[1],a[2]),add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const ease=k=>(k=max(0,min(1,k)),k*k*(3-2*k)),cut=(a,most)=>{const l=len(a);return l>most?mul(a,most/l):a}
// n: which way is up, where a world has you. There you push with all you have to the side, and with as much again up or down, and one never waits for the other.
const parts=(a,n)=>{const up=mul(n,dot(a,n));return [add(a,up,-1),up]},cap=(a,most,n)=>n?(([side,up])=>add(cut(side,most),cut(up,most)))(parts(a,n)):cut(a,most),reach=(way,n)=>n?1/max(...parts(way,n).map(len),.5):1 // reach: how much more than one push both of them make that way
export const heavy=v=>mul(v,laws.weight(min(C*.99,len(v)))),light=u=>mul(u,1/sqrt(1+dot(u,u)/C/C)) // there and back
// How much of the speed you want you keep while it lies c (a cosine) off your way.
export const keeps=(c,back=SMOOTH.back)=>c>=0?1:c>-back?1-ease(-c/back)*.5:.5-1.5*ease((-c-back)/(1-back))
// The push somebody would like at this moment. u: what they have. goal: what they want. own: what they push with, up and down: how fast they may win and lose speed along their way.
// n: up, where a world has you (see parts). yours: 1, the way is yours and you swing round. 0, a world has you: nobody swings a fall round into a climb, so there you brake and start again, as ever, and only a small turn is a swing, out of the one push you have. asks: the speed asked for in this very step, on the way to goal.
export function wants(u,goal,{own,up=own,down=own,arm=1,yours=1,asks=len(goal),n=null},S=SMOOTH){
  const V=len(u),W=len(goal),straight=cap(mul(add(goal,u,-1),S.soon),own*arm,n)
  if(!(W>1e-6))return cap(straight,down,n) // let go, and the water does the rest, no harder than it did
  if(!(V>1e-6))return cap(straight,up*arm,n)
  const way=mul(u,1/V),c=max(-1,min(1,dot(way,goal)/W)),side=add(mul(goal,1/W),way,-c),s=len(side),on=ease((V/(yours*W+(1-yours)*asks)-S.swings[0])/(S.swings[1]-S.swings[0]))*(yours+(1-yours)*ease((c-.3)/.5))
  const off=acos(c),turn=s>1e-6?mul(side,min(own*S.keel,S.soon*V*(c>0?off:s*1.5707963))/s):Z
  const along=max(-down,min(up*arm,S.soon*(max(W*c,min(V,W*keeps(c)))-V))) // round a turn you keep what you have, and you win speed only as far as you point there. Else a wall you lean on would shoot you out sideways
  const round=add(turn,way,along),one=yours<1?add(mul(round,yours),cap(round,own*arm,n),1-yours):round
  return add(mul(straight,1-on),one,on)
}
// The same where a world has you. Up and down is between you and the world: you rise only as fast as it is paid for, and fall as fast as it pulls. Speed turned that way would be lost.
// So you swing round to the side alone, and rise and sink beside it with a push of its own. Far out, where your way is your own again, only a climb is like that.
// While a boost runs out, or a fall makes you faster, asks is more than goal: what the world gives you goes where you point, and all of it runs out as it did.
export function climbs(u,goal,{n=null,...how},S=SMOOTH){
  const {own,down=own,arm=1,yours=1}=how,W=len(goal),k=n&&W>1e-6?1-yours*(1-ease(dot(add(goal,u,-1),n)/W*S.lifts)):0,swung=()=>wants(u,goal,{...how,n},S);if(!(k>0))return swung()
  const asks=max(W,how.asks??W),[side,up]=parts(u,n),[flat,high]=parts(mul(goal,asks/W),n),most=own*arm,h=dot(high,n),sinks=h<-S.sinks*asks
  const out=min(down,S.soon*(asks-W))/asks,ahead=ease(1+(len(side)/max(len(u),1e-9)-len(flat)/asks)*S.lifts) // ahead: 1, you go to the side as much as you point there, or more. Less, and what the fall gives you goes there first
  const rise=min(sinks?0:most,max(-most,S.soon*(h-dot(up,n)))-(sinks?0:h*out)),D=add(add(wants(side,flat,{...how,down:own,asks:len(flat)},S),flat,-out*ahead),n,rise)
  return k<1?add(mul(D,k),swung(),1-k):D
}
// The same push for one step, along the round way and not along its chord: sideways does no work, so not even a rounding may win speed by it. Nearly at rest there is no way yet, and it is a plain push.
export function moved(u,a,dt){
  const e=add(u,a,dt),V=len(u),l=len(e);if(!(V>1e-6)||!(l>1e-6))return e
  const on=max(0,V+dot(a,u)/V*dt),free=1-ease(V/12);return mul(e,sqrt(on*on+max(0,l*l-on*on)*free)/l)
}
// The push you are in turns round with you. Left behind, it would point ahead for a moment after every corner and win you speed. Nearly at rest there is no way to turn with.
export function turned(a,u,to){
  const V=len(u),l=len(to);if(!(V>1e-6)||!(l>1e-6))return a;const p=mul(u,1/V),q=mul(to,1/l),c=1+dot(p,q),h=add(p,q);if(c<1)return a
  return add(mul(a,1-ease(V/12)),add(add(a,h,-dot(a,h)/c),q,2*dot(a,p)),ease(V/12))
}
// No more than you have: your push in all, and along your way no more than this moment gives you. a: what the plan alone would take.
function fair(push,a,u,{own,up}){
  const V=len(u),most=max(up,V>1e-6?dot(a,u)/V:0),along=V>1e-6?dot(push,u)/V:0,p=along>most?add(push,u,(most-along)/V):push,l=len(p),all=max(own,len(a));return l>all?mul(p,all/l):p
}
// One step of it. was: what it remembers, or null. v: the speed they have now. want: the speed they are after. Answers with the next plan and what push it takes.
export function smooth({was,v,want,own,up,down,dt,tick,yours=1,asks=want,n=null},S=SMOOTH){
  const have=heavy(v),goal=heavy(want),now=len(heavy(asks)),fresh=!was||was.at!==tick-1||len(add(was.v,v,-1))>S.lost
  let u=have,a=Z;if(!fresh){a=was.a;const far=S.soon*len(add(goal,have,-1))/max(own,1e-9);let off=add(heavy(was.v),have,-1);const up=n?dot(off,n):0;if(up>0&&dot(goal,n)<-S.sinks*len(goal))off=add(off,n,-up);u=add(have,cut(off,own*dt+1),1-ease(far*2-1))} // near what you want you hold it against whatever pulls at you. Far from it all your push goes there, and a world may bend your way. Pointing down, you let it pull
  // Speeding up with all you have: what the breath kept back so far, and is about to.
  let D=climbs(u,goal,{own,up,down,yours,asks:now,n},S);const V=len(u),slow=yours<1||V<=len(goal)*S.swings[0],d=slow?mul(D,1/max(len(D),1e-9)):mul(u,1/V),all=slow?min(own,up)*reach(d,n):up,needs=dot(D,d),full=needs>all*.98&&all>0&&len(goal)>0,kept=full&&!fresh?was.owed:0
  const arm=full?1+max(-S.owes,min(S.owes,(kept+(needs-dot(a,d))*dt)/(all*dt))):1;if(full)D=climbs(u,goal,{own,up,down,arm,yours,asks:now,n},S)
  const [in_,out]=S.breath,k=1-exp(-dt/(len(D)>len(a)?in_+(out-in_)*ease((len(u)-S.calm[0])/(S.calm[1]-S.calm[0])):out));a=add(a,add(D,a,-1),k)
  let next=moved(u,a,dt);if(len(add(goal,next,-1))<S.rest&&len(a)<S.rest*S.soon*2){next=goal;a=Z}
  const on=turned(a,u,next)
  let plan=next===goal?[...want]:light(next)
  // Whatever pulls at you meanwhile is held against with the push you have, and never with a second one on top of it.
  const takes=mul(add(heavy(plan),have,-1),1/dt),push=fair(takes,a,have,{own,up:up*max(1,arm)}),owed=full?kept+(needs-dot(a,d))*dt:0;if(push!==takes)plan=light(add(have,push,dt))
  return {want:plan,push:len(push),keep:{v:plan,a:on,push,owed,at:tick}}
}
// Where a world or an open wing decides what happens to you next, there is no plan. Only the last push still runs out, in the same breath. want: where they would be a step from now without it. steers: somebody steers through it, and what the wings give comes and goes in a breath too.
// Nothing left of it: null, and the world is exact again.
export function fades({was,v,want,dt,tick,steers=false},S=SMOOTH){
  const have=heavy(v),now=mul(add(heavy(want),have,-1),1/dt),old=was?.push&&was.at===tick-1?was.push:steers?now:null;if(!old)return null
  const a=mul(add(old,now,-1),exp(-dt/S.breath[1]));if(!steers&&!(len(a)>S.over))return null
  const push=add(now,a),next=light(moved(have,push,dt));return {want:next,push:len(push),keep:{v:next,a,push,owed:0,at:tick}}
}

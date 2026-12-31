// Two people push against each other through their light. This is the whole of what decides it: who gains, how it climbs, and what goes off at the end.
// Same numbers in, same numbers out. It knows no page, no clock and no dice. The joules themselves are kept by seam.mjs; here they are only read, and asked for.
//
//   lead   where the two lights meet: 0 halfway, -1 in the hands of side 0, +1 in the hands of side 1
//   press  a hand that lets go and presses again, or pours in more (L2). It moves the place at once, and it costs light
//   hold   a hand that only stays on it. It keeps the place where it is, and no more
//   grip   how much a hand is on it. A press keeps it for half a second, so a rhythm is never worse than a hand that only holds
const {min,max,exp,abs,sqrt,PI}=Math,clip=(v,a,b)=>max(a,min(b,v))
export const FULL=54e6      // J in it when it goes off. Three steps, a third each: two who hold need five seconds for it, two who press less than four
export const HOLD=.42       // of a steady push: what a hand that stays on it pays, whatever it does
export const PRESS=1.5e6    // J a full press puts in
export const POURS=.1       // s in which it goes in
export const MOVE=.13       // how far a full press moves the place, in halves of the way between the two
export const EASE=.03       // s: two thirds of that move are done
export const READY=.75      // s until a hand has its full press again. Hammering is worth less than the beat
export const KEEPS=.5       // s a grip lasts after the hand has let go
export const GIVES=.55      // how fast the place goes to somebody whose hands are not on it, in halves a second
export const ALONE=2.5      // that much faster when nobody at all is left on a side
export const EVEN=.14       // nearer to the middle than this at the end: nobody has lost
export const REACH=.86      // as good as in their hands
export const HARD=1.4       // this much lean is a press
export const BEGINS=.12     // s a hand is on it before its presses count: the press that began the beam is not one
export const TAIL=.15       // how much of what was already on its way when they met comes in at once. The rest comes by and by
export const clearsAt=size=>1.15*size+2.5 // m a body keeps between itself and the light, as long as nothing is behind it

export const fresh=(lead=0)=>({lead:clip(lead,-REACH,REACH),go:0,step:1,part:0,flow:0,jolt:null,press:null,hands:{},power:[0,0],grips:[0,0],blast:null})
const hand=()=>({age:0,down:false,pour:false,ready:1,grip:1,kept:KEEPS,gives:0,flash:0,push:0})
// How well a press meets the breath of the light: 1 as it breathes in, never nothing.
export const meets=cue=>.45+.55*Math.pow(clip(cue,0,1),2)
export const gripOf=push=>clip((push-.7)/.7,0,1)
// One step. hands: [{id,side,push,pour,cue,charge}]. energy: J in the light now. Returns what happened: [{type:'press',id,side,hard} | {type:'step',step}].
// The fractional power can round differently on two engines. For a
// shared step, the same x to the three halves uses only * and sqrt.
export function struggle(q,hands,energy,dt,shared=false){
  const news=[],on=[0,0],glow=[1,1],here=[0,0];for(const h of hands)if(!h.leaving)here[h.side]++
  for(const h of hands){
    const m=q.hands[h.id]??=hand(),down=h.push>=HARD,pour=!!h.pour,able=clip(h.charge/PRESS,0,1)
    m.ready=min(1,m.ready+dt/READY);m.gives=max(0,m.gives-dt/POURS);m.flash*=exp(-dt/.3)
    if(able>.02&&(down&&!m.down||pour&&!m.pour)&&m.age>BEGINS){const hard=(shared?m.ready*sqrt(m.ready):Math.pow(m.ready,1.5))*meets(h.cue)*able;m.ready=0;m.gives=1;m.push=hard;m.flash=max(m.flash,hard);q.go+=(h.side?-1:1)*MOVE*hard*(h.weight??1);q.press={side:h.side,by:h.id,hard,ago:0,new:true};news.push({type:'press',id:h.id,side:h.side,hard})}
    m.down=down;m.pour=pour;m.age+=dt // the press that began the beam is not one
    const g=gripOf(h.push)*(h.charge>1e4?1:0);if(g>=m.grip){m.grip=g;m.kept=KEEPS}else if((m.kept-=dt)<=0)m.grip+=(g-m.grip)*(1-exp(-dt/.25))
    const k=(1-(h.lost??0))*(h.weight??1);on[h.side]+=m.grip*k;glow[h.side]*=1-clip((.55*m.grip+.45*m.flash)*k,0,1) // what somebody in the way took is not at the front
  }
  for(const id of Object.keys(q.hands))if(!hands.some(h=>String(h.id)===id))delete q.hands[id]
  const step=q.go*(1-exp(-dt/EASE));q.go-=step
  q.lead=clip(q.lead+step+GIVES*(here[0]&&here[1]?1:ALONE)*(on[0]-on[1])/(on[0]+on[1]+.3)*dt,-1,1)
  q.power=glow.map(v=>1-v);q.grips=on;if(q.press){if(q.press.new)delete q.press.new;else q.press.ago+=dt}if(q.jolt!==null)q.jolt+=dt
  const now=energy/(FULL/3);q.flow+=((energy-(q.had??energy))/dt-q.flow)*(1-exp(-dt/.4));q.had=energy
  if(q.step<3&&now>=q.step){q.step++;q.jolt=0;news.push({type:'step',step:q.step})}
  q.part=clip(now-(q.step-1),0,1);return news
}
// J a second this hand puts in beside its steady push.
export const extra=(q,id)=>{const m=q.hands[id];return m?.gives>0?m.push*PRESS/POURS:0}
// Is it time? Full, or in somebody's hands.
export const over=(q,energy)=>energy>=FULL||abs(q.lead)>=REACH
export const lost=q=>abs(q.lead)<EVEN?null:q.lead>0?1:0
export const until=(q,energy)=>q.flow>1e5?max(0,FULL-energy)/q.flow:null

// ---- the end. Everything that is in it goes off: half as a blow through air, stone and bodies, half as light.
export const HALF=.5,THROWN=.05,GAVE=.006,TOP=150 // of the blow: what the one who lost gets, and what the winner gets; and the fastest anybody is thrown, m/s
export const parts=energy=>{const shock=energy*HALF;return {shock,light:energy-shock}}
// J of the blow that go into a body as speed. Even: both get half of a loser's.
export const bodyGets=(shock,side,lose,mass)=>min(shock*(lose===null?THROWN/2:side===lose?THROWN:GAVE),.5*mass*TOP*TOP)
export const speedOf=(J,mass)=>sqrt(2*J/mass)
// Anybody else, by how much of the ball of air they stand in the way of.
export const othersGet=(shock,far,mass)=>min(shock*min(THROWN/2,1.6/(4*PI*max(1,far*far))),.5*mass*TOP*TOP)
// ---- the city. Each block takes what reaches its face, and breaks if that is as much as it is tough. What it took is gone from the blow.
export const WAVE=343,MOST=70,LEFT=700 // m/s; the most blocks one blow sets loose in a step; places left free in the air for everything else
export const faceGets=(shock,far,cell)=>shock/(4*PI*max(cell*cell,far*far))*cell*cell
export const breaksAt=(tough,cell)=>6*cell*cell*tough
export const reachOf=(shock,tough=54)=>min(70,sqrt(shock/(4*PI*6*tough)))

// The law of a beam. Only numbers: no fight, no picture, no clock, no dice.
//
// There is one light in a body, and everything comes out of it. Filling up is the game's own `gather`. This is what goes out.
// Rule: a tap is a small quick blast. Held, it is a thin beam that keeps pouring and costs every moment.
// Rule: gather, then keep the beam down as well: your light runs into your hands while you fly. Let go and all of it leaves. Nobody holds it for long.
// Rule: the same light does the same work, however it is spent. A style only says on what: pushing, biting, going through, or shining past.
const {min,max,hypot,acos,sin,cos,floor}=Math
export const PRICE=14e6,DRAW=.35,GAIN=2.4 // the fight's own: J a quick beam costs, s it gathers, and what one joule of yours is worth once it flies
export const TAP=7e6      // J of a small quick blast
export const LOAD=3.4e7   // J two hands can hold. Nearly all that a full body has, so full hands leave you dark
export const WIND=2.5     // s from empty hands to full, when the light is there
export const SHAKE=1.5    // s that arms can hold full hands. They tremble, and then it goes by itself
export const HOME=.7      // s it takes to run back into the body when nothing comes of it
export const OUT=2e7      // W that leave full hands, so a full one leaves for most of a second
export const BARE=7e6     // W of the thin beam that pours straight out of the body
export const HANDS=1.9e7  // W: no more than this gets out of one friend's hand and into your beam
export const FEED=7e6   // W that a full body adds to a push where two beams meet. Half full adds half, and empty adds nothing
export const TAIL=1.3e7   // W of what was already on its way when they met. It goes in whether you push or not, and then it is gone
export const PACE=360,DART=800 // m/s: the big one is heavy and you see it come. The small one is quick
export const SLIDE=42,RIVAL=1.3e7 // m/s the meeting place goes at most, and the W between two pushes that make it go that fast
export const PULSE=.36    // s between full lengths leaving the hands. joins in pour.light limits visible flashes on arrival.
export const TURN=1.15    // rad/s that hands can follow somebody while it pours
export const SLOW=.22     // of your walking speed while it pours
export const QUICK=1.5    // a small blast needs that much less time to gather than the beam of before
// How fast you can still turn with that much in your hands, rad/s. Nothing helps you aim.
export const turns=load=>2.6*(1-.75*clip(load,0,1))

const clip=(v,a,b)=>max(a,min(b,v)),num=(v,a,b,other)=>typeof v==='number'&&Number.isFinite(v)?clip(v,a,b):other
// ---- styles. One row each, one law. push, bite, through and shine are shares of the light that arrives, and they always make one.
//   from     where it leaves the body: both hands, one finger, the eyes
//   wide     how thick it is beside the wave
//   ready    how long it gathers beside the wave: this is how soon it arrives, for all light flies equally fast
//   push     moves whoever it meets      bite   breaks plates      through   goes on behind them      shine   lost as brightness
//   guard    how much of the bite and of what goes through gets past a guard
//   wall     how little of it a wall takes
//   turn     how fast the hands, or the eyes, can follow
export const STYLES=Object.freeze(Object.fromEntries([
  {name:'wave',from:'hands',wide:1,ready:1,push:.5,bite:.5,through:0,guard:0,wall:1,turn:1},
  {name:'needle',from:'finger',wide:.26,ready:1.7,push:.1,bite:.45,through:.45,guard:.8,wall:4,turn:.55},
  {name:'eyes',from:'eyes',wide:.3,ready:.45,push:.06,bite:.44,through:.1,guard:.25,wall:1.6,turn:1.8}
].map(q=>[q.name,Object.freeze({...q,shine:max(0,1-q.push-q.bite-q.through)})])))
const PLACES=['hands','finger','eyes'],known=n=>typeof n==='string'&&Object.hasOwn(STYLES,n)?STYLES[n]:null,made=new WeakMap()
// A name, or a row a card brings along. Whatever is missing is the wave's. Whatever is out of bounds is brought back in, and nobody gets more than the light they paid.
export function styleOf(q){
  if(!q||typeof q!=='object')return known(q)??STYLES.wave
  if(q===STYLES.wave||q===STYLES.needle||q===STYLES.eyes)return q
  const old=made.get(q);if(old)return old
  const w=known(q.like)??STYLES.wave,share=['push','bite','through'].map(k=>num(q[k],0,1,w[k])),all=max(1,share[0]+share[1]+share[2])
  const row=Object.freeze({name:typeof q.name==='string'&&/^[a-z][a-z -]{0,18}$/.test(q.name)?q.name:'own',from:PLACES.includes(q.from)?q.from:w.from,wide:num(q.wide,.15,2,w.wide),ready:num(q.ready,.4,3,w.ready),
    push:share[0]/all,bite:share[1]/all,through:share[2]/all,shine:max(0,1-(share[0]+share[1]+share[2])/all),guard:num(q.guard,0,1,w.guard),wall:num(q.wall,.5,6,w.wall),turn:num(q.turn,.3,2.5,w.turn)})
  made.set(q,row);return row
}
// What J joules that arrive are spent on. A guard turns what it stops into light that sprays off it.
export function spends(q,J,guarded){
  const through=q.through*(guarded?q.guard:1),bite=q.bite*(guarded?.15+.85*q.guard:1),push=q.push*(guarded?.5:1)
  return {push:J*push,bite:J*bite,through:J*through,shine:J*max(0,1-push-bite-through)}
}
// ---- where the light is
export const inHands=f=>{const was=min((f.load??0)*LOAD,f.charge);return f.draw?max(was,min(f.charge,PRICE*clip(f.draw.age/DRAW,0,1))):was}
export const inBody=f=>f.charge-inHands(f)
// Turn a direction toward another one, and never by more than `most`, rad.
export function follows(d,want,most){
  const c=clip(d[0]*want[0]+d[1]*want[1]+d[2]*want[2],-1,1),a=acos(c);if(a<=most)return [...want]
  let s=[want[0]-d[0]*c,want[1]-d[1]*c,want[2]-d[2]*c],l=hypot(...s);if(l<1e-6){s=Math.abs(d[1])<.9?[-d[0]*d[1],1-d[1]*d[1],-d[2]*d[1]]:[1-d[0]*d[0],-d[0]*d[1],-d[0]*d[2]];l=hypot(...s)}
  return d.map((v,k)=>v*cos(most)+s[k]/l*sin(most))
}
// ---- the grains. Rule: one grain is always the same light, so a count of them is a count of joules.
export const GRAIN=6e5,TRAVEL=.38,MOST=26 // J; s down an arm; seen at once
export const stream=()=>({in:0,sent:0,left:[]})
// Say how many joules have gone into the hands so far. Gives back how many grains set off just now.
export function runs(q,joules,time){
  q.in=max(q.in,joules);const n=floor(q.in/GRAIN)-q.sent;if(n<=0)return 0
  for(let i=0;i<min(n,4);i++)q.left.push({t:time-i*.02,arm:(q.sent+i)&1});q.sent+=n;while(q.left.length>MOST)q.left.shift();return n
}
export const running=(q,time)=>q.left.map(g=>({u:(time-g.t)/TRAVEL,arm:g.arm})).filter(g=>g.u>=0&&g.u<=1)
// Where two beams meet. The place goes toward whoever pushes less, as fast as the difference between them.
export const slides=(mine,theirs)=>SLIDE*clip((mine-theirs)/RIVAL,-1,1)

// What a wall takes out of a beam, for every block (2 m) it goes through. Harder stuff takes more. A thin beam meets less of it.
export const WALL=2.4e6 // J, for stone
export const soaks=(style,hard)=>WALL*Math.sqrt(Math.sqrt(max(.5,hard)/60))/style.wall // 60 J/m2: how tough stone is

// ---- two beams that push on each other for long learn from each other. Each side pushes in a rhythm of its own, faster the harder it pushes.
// These are two swings on one beam: each pulls the other a little into its own time (Huygens saw it with two clocks in 1665, Kuramoto wrote it down).
// The bond between them grows while both keep pushing, and goes when one of them eases off.
export const ONE=.985,GROWS=.8,PULLS=1,EVEN=1.2e7 // how close is one; how fast the bond grows; the least push that lets it grow; W that count as a push of 1
export const swing=()=>({apart:2.4,bond:0,r:0,at:0,stays:0}),joined=q=>q.stays>.4 // s they have to stay together before they are one
export function learn(q,a,b,dt){ // a and b: how hard each side pushes, 0 to 2
  q.bond=clip(q.bond+(min(a,b)>=PULLS?GROWS:-.5)*dt,0,1.6);q.apart+=(2*Math.PI*.42*(a-b)-2*q.bond*sin(q.apart))*dt;q.at+=2*Math.PI*(.9+.2*(a+b))*dt
  q.r=(1+cos(q.apart))/2*min(1,q.bond);q.stays=q.r>=ONE?q.stays+dt:0;return q
}
// How much a lead still counts when they are this close.
export const counts=r=>1-.75*r*r

// ---- a miss. Part of it stays on the ground where it landed, as grains, for whoever gathers there first.
export const LIES={part:.4,life:8,near:5,join:4,most:12} // the share that stays; s it glows; m from which you can gather it; m within which two of them are one; how many at once

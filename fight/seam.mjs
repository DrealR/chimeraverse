import {lines as frontLines} from './clash/takeover.light.mjs'
import {keep as keep_} from './kept.mjs'
// The beam clash. A beam is a body: a stream of light with power, momentum and a
// note. Where beams meet they make a seam, a real place with a weight and a speed.
//
// Units are metres, seconds, kilograms, joules and hertz. Nothing here draws, waits
// or rolls dice. Every joule is drawn from somebody's charge and is always in one of
// these places: in flight, in the seam, in a pusher's hot hands, or gone as light,
// warm air or the burst. `ledger()` adds them up.
import {C,laws as world} from './clash.mjs'
const {hypot,sqrt,exp,sin,cos,atan2,min,max,abs,floor,ceil,round,log2,PI}=Math,TAU=2*PI
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const len=a=>hypot(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=(a,other=[0,0,1])=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:other}
const clip=(v,a,b)=>max(a,min(b,v)),num=(v,a,b,other)=>typeof v==='number'&&Number.isFinite(v)?clip(v,a,b):other
// The 100 km limit on a single ray or vector is independent of the origin.
// At 1200 m/s two hours of flight cover 8,640 km. Leave room for the starting planet.
const FAR=1e5,MAP=1e7
const triple=(v,limit)=>Array.isArray(v)&&v.length===3&&[0,1,2].every(i=>Object.hasOwn(v,i)&&Number.isFinite(v[i])&&abs(v[i])<=limit)
const spot=v=>triple(v,FAR),place=v=>triple(v,MAP)
const need=(ok,what)=>{if(!ok)throw new RangeError(what)}
const within=(v,a,b)=>typeof v==='number'&&Number.isFinite(v)&&v>=a&&v<=b

// Rule: the numbers that decide a clash. Everything a player feels follows from them.
export const RATED=8e6      // W, a steady lean that a body can hold all day
export const HARD=2         // the hardest push, in steady leans
export const HANDS=1.6e6      // J of waste heat a pusher's hands can hold
export const CROWD=40       // leaners on one seam
export const SAFE=250       // J on a square metre that a window still survives
const COOL=.8,RHO=1.2,LEAK=.25,HELD=1e6,BODY=1.2,TOWN=150
const THROAT=.4,DISC=2,LOCK=4,TORQUE=4e4,ARMS=60,QUICK=30,STRIDE=4,LOST=600

// The laws, one line each, so the glass can show the very line that ran.
export const seamLaws=Object.freeze({
  spread:(width,far)=>width*Math.sqrt(1+Math.pow((far/(120*width*width)),2)),
  chorus:(sum,cross,r)=>sum>0?1+r*cross/sum:1,
  caught:(gain,open)=>1-Math.exp(-gain*open),
  press:(energy,mirrored,C)=>energy*(1+mirrored)/C,
  heavy:(air,energy,C)=>air+energy/(C*C),
  size:energy=>2*Math.cbrt(1+energy/1e6),
  hum:(size,energy)=>Math.sqrt(4.2*(101325+energy/(4*Math.PI*Math.pow(size,3)))/1.2)/(2*Math.PI*size),
  beat:hum=>Math.max(.7,Math.min(3.6,hum/16)),
  waste:push=>.05+.1*Math.max(0,push-1),
  hot:(hz,heat)=>hz*(1+.04*heat*heat),
  holds:squeeze=>1e6+2.2*squeeze,
  strain:(energy,holds)=>.9*(Math.min(2,energy/holds)-.75),
  facing:(near,size)=>.5*(1-near/Math.hypot(near,size)),
  back:lack=>.5*lack,
  vents:both=>.9*both,
  breaks:energy=>Math.sqrt(energy/(4*Math.PI*250)),
  bends:(pull,C)=>2*pull/C
})
export const seamSays=Object.freeze({
  spread:'A thin beam opens up sooner. A wide one stays together for longer.',
  chorus:'Beams that hold one chord add up to more than their number. Beams out of tune only stand side by side.',
  caught:'The seam has a narrow throat. Light that misses it flies past and is lost.',
  press:'Light pushes. Light that is thrown back pushes twice.',
  heavy:'The seam weighs what it holds. The longer it lasts, the heavier it gets.',
  size:'Eight times the energy makes it twice as wide.',
  hum:'It rings like a bubble. A big one rings low.',
  beat:'It breathes four octaves under its own hum. Push as it breathes in and you push hardest.',
  waste:'Push too hard and the extra stays in your hands as heat.',
  hot:'Hot hands play sharp. One hothead can spoil the chord.',
  holds:'Only being squeezed from both sides keeps it in one piece.',
  strain:'Too much inside and too little squeeze, and it starts to tear. You always feel that first.',
  facing:'The closer you are when it goes, the more of it finds you.',
  back:'When it tears it runs to whoever is holding least. Never let go alone.',
  vents:'Tip it together and it opens on the far side. What was inside shines away into the sky.',
  breaks:'The blast thins out as it spreads. High enough up, not one window breaks.',
  bends:'Gravity bends light, and by twice as much as Newton thought.'
})
const L=seamLaws

// ---------------------------------------------------------------- one beam
// Rule: a beam is power moving one way at the speed of light. Its push is power over C.
export function beam({id=0,from=[0,0,0],aim=[0,0,1],power=RATED,width=1,hz=146.83,phase=0}={}){
  need(place(from)&&spot(aim)&&len(aim)>1e-9,'a beam needs a place and a direction')
  need(within(power,0,1e12),'power in watts');need(within(width,.3,12),'a width of 0.3 to 12 metres');need(within(hz,20,4000),'a note of 20 to 4000 hertz');need(within(phase,-1e6,1e6),'a phase')
  return {id,from:[...from],aim:unit(aim),spin:[0,0,0],power,width,hz,phase}
}
export const thrust=b=>mul(b.aim,L.press(b.power,0,C))
export const inside=(b,length)=>b.power*length/C // J in that many metres of beam
export const widen=(b,width)=>beam({...b,width:num(width,.3,12,b.width)})

// Rule: a beam turns like a pole made of light. More power or more length is harder to swing.
export const swing=(power,far)=>TORQUE/(ARMS+power*Math.pow(far,3)/(3*Math.pow(C,3)))
export function steer(b,want,dt,far=60){
  need(spot(want)&&len(want)>1e-9,'a direction to turn to');need(within(dt,0,.05),'a short step');need(within(far,0,1e4),'a length')
  const t=unit(want),axis=cross(b.aim,t),s=len(axis),angle=atan2(s,dot(b.aim,t)),top=swing(b.power,far)
  const way=s>1e-9?mul(axis,1/s):angle>1?unit(cross(b.aim,abs(b.aim[1])<.9?[0,1,0]:[1,0,0])):[0,0,0]
  const goal=mul(way,min(QUICK*angle,sqrt(2*top*angle))),gap=sub(goal,b.spin),g=len(gap),spin=add(b.spin,gap,g>top*dt?top*dt/g:1)
  const w=len(spin),turn=w*dt;let aim=b.aim
  if(turn>1e-12){const k=mul(spin,1/w),c=cos(turn),z=sin(turn);aim=unit(add(add(mul(b.aim,c),cross(k,b.aim),z),k,dot(k,b.aim)*(1-c)))}
  return {...b,aim,spin}
}
// Rule: a well pulls light sideways by 2g, so a beam falls toward it and never gains or loses energy.
export function fall(x,d,wells,step){
  let turn=[0,0,0]
  for(const w of wells){const g=sub(w.at,x),l=len(g);if(l>1e-6)turn=add(turn,g,world.pull(w.strength,l)/l)}
  const side=add(turn,d,-dot(turn,d));return unit(add(d,side,L.bends(step/C,C)),d)
}
export function path(b,wells=[],far=200,step=10){
  need(within(far,0,2000)&&within(step,1,100),'a length');let x=[...b.from],d=b.aim;const pull=wellsOf(wells),out=[[...x]]
  for(let gone=0;gone<far-1e-9;gone+=step){const s=min(step,far-gone);d=fall(x,d,pull,s);x=add(x,d,s);out.push([...x])}
  return out
}
const wellsOf=w=>Array.isArray(w)?w.slice(0,16).filter(h=>h&&place(h.at)).map(h=>({at:h.at,strength:num(h.strength,-20,20,1)})):[]
// Rule: parts share the power exactly. Fanning them out costs a push, and the one who splits it feels that push.
export function split(b,parts){
  need(Array.isArray(parts)&&parts.length>0&&parts.length<=CROWD,'one to forty parts')
  const total=parts.reduce((s,p)=>{need(p&&within(p.share,1e-6,1),'a share between 0 and 1');return s+p.share},0)
  const beams=parts.map((p,k)=>beam({...b,id:p.id??`${b.id}.${k}`,aim:p.aim??b.aim,power:b.power*p.share/total}))
  return {beams,push:sub(thrust(b),beams.reduce((s,x)=>add(s,thrust(x)),[0,0,0]))}
}
// Rule: joined beams keep their momentum. What pointed apart is lost as light. In tune they also come out tighter.
export function join(list){
  need(Array.isArray(list)&&list.length>0&&list.length<=CROWD,'one to forty beams')
  const push=list.reduce((s,b)=>add(s,b.aim,b.power),[0,0,0]),sum=list.reduce((s,b)=>s+b.power,0),power=len(push),v=voice(list),lead=list.reduce((a,b)=>b.power>a.power?b:a)
  const wide=sum>0?list.reduce((s,b)=>s+b.power*Math.pow(b.width,2),0)/sum:Math.pow(lead.width,2)
  return {beam:{...beam({...lead,aim:power>1e-9?unit(push):lead.aim,power,width:clip(sqrt(wide/v.gain),.3,12)}),phase:v.phase},lost:sum-power,r:v.r,gain:v.gain}
}
// Rule: the sum grows by the cross terms, times r, which says how well the notes hold together. It is Kuramoto's r counted
// over pairs, so strangers score 0 and not a lucky half. `held` is a note's own average against the one who calls the tune.
export function voice(list){
  let sum=0,root=0,a=0,b=0,own=0
  for(const x of list){const k=sqrt(x.power),[c,d]=x.held??[cos(x.phase),sin(x.phase)];sum+=x.power;root+=k;a+=k*c;b+=k*d;own+=x.power*(c*c+d*d)}
  const cross=max(0,root*root-sum),r=list.length<2||cross<=1e-9*sum?1:clip((a*a+b*b-own)/cross,0,1)
  return {sum,cross,r,phase:atan2(b,a),gain:L.chorus(sum,cross,r)}
}
// Rule: a mirror is pushed by the light coming in and again by the light going out. A mirror that gives way takes some of it as work,
// always its push times its speed. What it neither throws back nor is moved by warms it.
export function mirror(b,normal,{speed=0,keep=.9}={}){
  need(spot(normal)&&len(normal)>1e-9,'a mirror faces somewhere');need(within(speed,-.9*C,.9*C),'a mirror slower than light');need(within(keep,0,1),'a share between 0 and 1')
  let n=unit(normal);if(dot(n,b.aim)>0)n=mul(n,-1)
  const into=-dot(b.aim,n),give=speed*into/C,back=b.power*keep*(1-give)/(1+give),aim=add(b.aim,n,2*into),out={...b,aim:unit(aim),spin:[0,0,0],power:back}
  return {beam:out,push:sub(thrust(b),thrust(out)),work:b.power*keep-back+b.power*(1-keep)*give,heat:b.power*(1-keep)*(1-give)}
}
// Do two beams meet head on? The place where they do, or null. `reach` is how far each front has flown.
// Nearly opposite beams meet where the two fronts pass. Beams that cross at an angle meet where the lines come closest.
export function meet(a,b,reachA=400,reachB=400){
  need(within(reachA,0,FAR)&&within(reachB,0,FAR),'how far each front has flown')
  const d=dot(a.aim,b.aim);if(!(d<-.5))return null
  const w=sub(b.from,a.from),gap=dot(w,a.aim),q=1-d*d
  const touch=(x,y)=>{
    if(!(x>0&&y>0&&x<=reachA&&y<=reachB))return null
    const p=add(a.from,a.aim,x),o=add(b.from,b.aim,y),miss=len(sub(p,o))
    return miss<=L.spread(a.width,x)+L.spread(b.width,y)?{at:mul(add(p,o),.5),miss}:null
  }
  const x=gap*reachA/(reachA+reachB||1),front=touch(x,dot(sub(add(a.from,a.aim,x),b.from),b.aim))
  if(front||q<1e-6)return front
  return touch((gap-d*dot(w,b.aim))/q,(d*gap-dot(w,b.aim))/q)
}

// ---------------------------------------------------------------- notes
// Rule: simple ratios hold together. A note is measured from the nearest one, in beats a second.
const CHORD=[1,5/4,4/3,3/2,5/3,2].map(x=>log2(x))
export function beats(hz,root){if(!(hz>0&&root>0&&hz/root<Infinity&&hz/root>0))return 0;const x=log2(hz/root),o=x-floor(x);let near=9;for(const c of CHORD)if(abs(o-c)<abs(near))near=o-c;return hz*(1-Math.pow(2,-near))}

// ---------------------------------------------------------------- the seam
// A name made only of digits would read as a fighter's number, and one hand would drive two.
const named=id=>Number.isSafeInteger(id)&&id>=0||typeof id==='string'&&!/^\d+$/.test(id)&&/^[\p{L}\p{N}][\p{L}\p{N}_.-]{0,39}$/u.test(id)
export function seam({at=[0,60,0],sides=2}={}){
  need(place(at),'a seam is somewhere');need(Number.isSafeInteger(sides)&&sides>=2&&sides<=4,'two to four sides')
  const s={time:0,at:[...at],p:[0,0,0],v:[0,0,0],energy:0,air:0,size:L.size(0),phase:0,swell:.3,hum:0,beat:0,strain:0,holds:HELD,squeeze:0,flux:0,mean:0,shine:0,keeps:false,sparks:0,rain:0,led:0,peak:0,vent:0,way:[0,1,0],over:null,events:[],
    side:Array.from({length:sides},(_,i)=>({i,push:[0,0,0],spill:0,r:1,gain:1,phase:0,sum:0})),lean:[]}
  s.air=RHO*4/3*PI*Math.pow(s.size,3);s.hum=L.hum(s.size,0);s.beat=L.beat(s.hum)
  const book={drawn:0,wells:0,light:0,warm:0,burst:0};let gave=[0,0,0],gone=[0,0,0],glint=0
  const find=id=>s.lean.find(l=>l.id===id),say=(type,more={},to=s.events)=>to.length<200&&to.push({type,time:s.time,at:[...s.at],...more}),news=[] // who came and went between steps, told in the next one
  const shed=(e,d)=>{book.light+=e;gone=add(gone,d,e/C)} // light that leaves for good

  // Anyone may lean in at any time, on any side. Their note starts out of step and has to settle.
  function lean({id,side,from,hz=146.83,width=1,bond=.5}){
    need(named(id),'a name');need(Number.isSafeInteger(side)&&side>=0&&side<sides,'a side');need(place(from),'a place to stand')
    need(within(hz,20,4000),'a note of 20 to 4000 hertz');need(within(width,.3,12),'a width of 0.3 to 12 metres');need(within(bond,0,1),'a bond between 0 and 1')
    const old=find(id),turn=s.side[side],start=turn.sum>0?turn.phase+((hz*s.time)%1-.5)*1.4*PI:0
    if(old){Object.assign(old,{on:true,hz,bond,from:[...from]});if(old.side!==side)Object.assign(old,{side,lit:0,phase:start,held:[0,0],placed:false});old.body.width=width;say('join',{by:id,side},news);return old}
    if(s.lean.length>=CROWD)pass();need(s.lean.length<CROWD,'no room on this seam')
    const l={id,side,from:[...from],hz,bond,on:true,here:true,placed:false,slack:0,phase:start,push:0,heat:0,burnt:false,tilt:0,to:[0,1,0],lit:0,held:[0,0],trim:[0,0,0],flight:[],body:beam({id,from,aim:unit(sub(s.at,from)),width,hz}),spent:0,recoil:[0,0,0],cue:0}
    s.lean.push(l);say('join',{by:id,side},news);return l
  }
  // When it is full, the place of somebody who let go is passed on: the one with the coolest hands, once their light has landed. Hot hands wait.
  function pass(){
    let k=-1;s.lean.forEach((l,i)=>{if(!l.on&&!l.flight.length&&!l.lit&&!l.burnt&&l.heat<.15*HANDS&&(k<0||l.heat<s.lean[k].heat))k=i})
    if(k>=0){book.warm+=s.lean[k].heat;s.lean.splice(k,1)}
  }
  // The whole meeting goes along with a side it is driving back. The light of the others is as narrow at the end of that longer way as it was.
  function carry(way,side){
    need(spot(way),'a way to go');s.at=add(s.at,way)
    for(const l of s.lean)if(l.side!==side)l.slack=max(0,l.slack+dot(way,unit(sub(s.at,l.from))))
  }
  // Letting go stops the hand. The light already on its way still lands.
  function leave(id){const l=find(id);if(l?.on){l.on=false;say('leave',{by:id,side:l.side},news)}return !!l}
  // Changing sides only counts once you stand on the other side. Light has no opinion, only a direction.
  function turn(id,side,from){const l=find(id);need(l,'nobody by that name');return lean({id,side,from:from??l.from,hz:l.hz,width:l.body.width,bond:l.bond})}

  const middle=i=>{let w=0,c=[0,0,0];for(const l of s.lean)if(l.side===i&&(l.on||l.lit>0)){const k=l.lit+1;w+=k;c=add(c,l.from,k)}return w?mul(c,1/w):null}
  const weigh=()=>{s.v=mul(s.p,1/L.heavy(s.air,s.energy,C))}
  // What it holds beyond its own motion. Only that can shine away, so it never moves with more than it has.
  const loose=()=>max(0,s.energy-.5*dot(s.p,s.v))
  // A push does work on whatever it moves. The middle speed keeps that exact.
  const shove=J=>{const work=dot(J,add(s.v,J,.5/L.heavy(s.air,s.energy,C)));s.p=add(s.p,J);s.energy+=work;weigh();return work}

  function hand(l,h,dt,ends){
    l.fed=0
    l.spent=0;l.recoil=[0,0,0]
    const cooled=l.heat*(1-exp(-COOL*dt));l.heat-=cooled;book.warm+=cooled
    if(l.burnt&&l.heat<.15*HANDS){l.burnt=false;say('cool',{by:l.id})}
    if(h&&place(h.from))l.from=[...h.from]
    if(h&&h.width!==undefined)l.body.width=num(h.width,.3,12,l.body.width)
    if(h&&h.hz!==undefined)l.hz=num(h.hz,20,4000,l.hz)
    l.here=!!h
    const tilted=h&&spot(h.tilt)&&len(h.tilt)>1e-9;if(tilted)l.to=unit(h.tilt);l.tilt=clip(l.tilt+(tilted?dt:-dt)/.35,0,1)
    const toward=sub(s.at,l.from),far=len(toward),n=unit(toward);l.cue=.5+.5*cos(s.phase+TAU*s.beat*far/C)
    // You lean from the side you stand on. Once you have, a seam that is led off sideways does not cost you your place.
    l.placed||=ends.every((e,i)=>i===l.side||!e||dot(n,unit(sub(s.at,e)))<.5)
    let push=l.on&&h&&l.placed?num(h.push,0,HARD,0):0;if(l.burnt)push=min(push,.1)
    // The hand leads a moving seam and corrects by where its light last landed.
    const ahead=add(add(s.at,s.v,far/C+1/QUICK),l.trim),want=h&&spot(h.aim)&&len(h.aim)>1e-9?h.aim:sub(ahead,l.from)
    l.body=steer({...l.body,power:RATED*push},len(want)>1e-9?want:n,dt,min(far,400));l.body.from=l.from
    const pay=min(RATED*push*dt,h?.charge===undefined?Infinity:num(h.charge,0,1e12,0));l.push=push
    const more=l.on&&l.placed&&h?.more>0?min(num(h.more,0,1e9,0)*dt,max(0,num(h.charge,0,1e12,0)-pay)):0;l.fed=more
    if(!(pay+more>0))return
    const waste=pay*L.waste(push),e=pay-waste+more;l.heat+=waste;l.spent=pay+more;book.drawn+=pay+more
    const last=l.flight.at(-1);let q=last
    if(last&&last.gone<STRIDE){last.e+=e;last.t+=dt}else l.flight.push(q={x:[...l.from],d:l.body.aim,e,t:dt,gone:0}) // t is how long this piece took to leave, so C*t is its length
    l.recoil=mul(q.d,-e/C);gave=add(gave,q.d,e/C)
    if(l.heat>=HANDS&&!l.burnt){l.burnt=true;say('overheat',{by:l.id,side:l.side})}
  }
  // Everyone on a side hears the others and drifts toward the shared step. A stronger bond pulls harder. The first to lean calls the tune.
  function tune(dt){
    const slow=1-exp(-dt/.2)
    for(const a of s.side){
      const mine=s.lean.filter(l=>l.side===a.i&&(l.on||l.lit>0)),lead=mine.find(l=>l.on)??mine[0]
      a.r=a.gain=1;a.sum=0;if(!lead)continue
      const root=L.hot(lead.hz,lead.heat/HANDS),now=mine.filter(l=>l.lit>0)
      let w=0,x=0,y=0;for(const l of now){const k=sqrt(l.lit);w+=k;x+=k*cos(l.phase);y+=k*sin(l.phase)}
      const pull=w?TAU*LOCK*hypot(x,y)/w:0,mean=atan2(y,x);a.phase=w?mean:lead.phase
      for(const l of mine)l.phase=(l.phase+(TAU*beats(L.hot(l.hz,l.heat/HANDS),root)+pull*l.bond*sin(mean-l.phase))*dt)%TAU
      for(const l of mine){const d=l.phase-lead.phase;l.held=l===lead?[1,0]:[l.held[0]+(cos(d)-l.held[0])*slow,l.held[1]+(sin(d)-l.held[1])*slow]}
      const v=voice(now.map(l=>({power:l.lit,held:l.held})));a.sum=v.sum;a.r=v.r;a.gain=v.gain
    }
  }
  // Light arrives. Some misses the throat, some soaks in and some is thrown back.
  function land(l,q,miss,breath){
    if(s.keeps&&!(s.led>0)){const a=s.side[l.side];s.energy+=q.e;s.p=add(s.p,q.d,q.e/C);l.lit=q.e/q.t;a.push=add(a.push,q.d,q.e/.25);s.flux+=q.e;glint+=.5*q.e;return} // two who fight over it: all of it goes in, and it stays in (clash/)
    const a=s.side[l.side],width=L.spread(l.body.width,max(0,q.gone-l.slack)),open=THROAT*exp(1.3*breath)/Math.pow(width,2)
    const caught=q.e*L.caught(a.gain,open)*exp(-2*dot(miss,miss)/Math.pow(width,2)),past=q.e-caught;shed(past,q.d)
    // A tilted face is grazed, so it throws nearly all of it, and throws it aside instead of back.
    const k=l.tilt,back=(1-k)*.47*(1+breath)+k*.9,out=k>0?unit(add(mul(q.d,k-1),l.to,-k),mul(q.d,-1)):mul(q.d,-1)
    const soak=caught*(1-back),hit=caught*back,give=dot(s.v,q.d)/C,take=dot(s.v,out)/C,flung=hit*(1-give)/(1-take)
    s.energy+=soak+hit-flung;s.p=add(add(s.p,q.d,caught/C),out,-flung/C);shed(flung,out)
    l.lit=q.e/q.t;l.trim=add(l.trim,miss,-min(.5,7*q.t));const t=len(l.trim);if(t>12)l.trim=mul(l.trim,12/t)
    a.push=add(a.push,q.d,caught/.25);a.spill+=past*(1-k)/.25;s.flux+=q.e;glint+=past+flung
  }
  function fly(dt,wells,inWay){
    const step=C*dt,breath=s.swell*cos(s.phase)
    for(const l of s.lean){
      let arrived=false,keep=0
      for(const q of l.flight){
        if(wells.length){const d=fall(q.x,q.d,wells,step);gone=add(gone,sub(q.d,d),q.e/C);q.d=d}
        const along=dot(sub(s.at,q.x),q.d)
        // A body in the way takes its share out of this piece of light. It is warm now, and the front never gets it.
        if(inWay&&q.e>0){const J=q.e*inWay(l,q,min(step,max(0,along)+s.size));if(J>0){q.e-=J;book.warm+=J;gone=add(gone,q.d,J/C)}}
        if(along<step){
          // A piece of beam has a length, so it lands bit by bit and a moving seam feels a smooth push.
          const near=max(0,along),part=min(1,(step-near)/(C*q.t)),x=add(q.x,q.d,near);q.gone+=near
          land(l,{e:q.e*part,t:q.t*part,d:q.d,gone:q.gone},sub(x,s.at),breath);arrived=true;if(part>=1)continue
          q.e*=1-part;q.t*=1-part;q.x=x;l.flight[keep++]=q;continue
        }
        q.x=add(q.x,q.d,step);q.gone+=step
        if(q.gone>LOST){shed(q.e,q.d);continue}
        l.flight[keep++]=q
      }
      l.flight.length=keep;if(!arrived){l.lit*=exp(-dt/.05);if(l.lit<1)l.lit=0}
    }
  }
  // The light that misses the throat still holds the seam on the line between the two sides, like a bead in a beam.
  function trap(dt,ends){
    const live=ends.filter(Boolean);if(live.length<2||live.length>3)return
    const y=sub(s.at,live[0]);let off,slip
    if(live.length===2){const n=unit(sub(live[1],live[0]));off=add(y,n,-dot(y,n));slip=add(s.v,n,-dot(s.v,n))}
    else{const n=cross(sub(live[1],live[0]),sub(live[2],live[0]));if(len(n)<1e-6)return;const m=unit(n);off=mul(m,dot(y,m));slip=mul(m,dot(s.v,m))}
    const most=s.side.reduce((n,a)=>n+a.spill,0)/C;if(!(most>0))return
    const M=L.heavy(s.air,s.energy,C),k=.5*most,want=add(mul(off,-k),slip,-.8*sqrt(k*M)),f=len(want),J=mul(want,(f>most?most/f:1)*dt)
    book.light-=shove(J);gone=sub(gone,J)
  }
  function step(hands={},dt=1/120,wells=[],inWay=null){
    need(within(dt,1e-6,.05),'a short step');s.events=news.splice(0);s.sparks=0
    if(s.over){s.events=[];for(const l of s.lean){l.spent=0;l.recoil=[0,0,0]}return s}
    s.time+=dt;s.flux=0;glint=0
    const pull=wellsOf(wells),ends=s.side.map(a=>middle(a.i)),of=id=>hands instanceof Map?hands.get(id):hands&&typeof hands==='object'&&Object.hasOwn(hands,id)?hands[id]:null
    for(const a of s.side){a.push=mul(a.push,exp(-dt/.25));a.spill*=exp(-dt/.25)}
    for(const l of s.lean)hand(l,of(l.id),dt,ends)
    tune(dt);fly(dt,pull,inWay)
    s.mean+=(s.flux/dt-s.mean)*(1-exp(-dt/.6));s.swell=clip(s.swell+1.1*s.flux/max(1e6,s.mean)*cos(s.phase)+.8*(.3-s.swell)*dt,0,1)
    // It grows by what it holds, and the air it swallows was standing still.
    s.size=max(s.size*exp(-dt*.5),L.size(s.energy));s.air=max(s.air,RHO*4/3*PI*Math.pow(s.size,3));weigh()
    const leak=s.keeps?0:loose()*(1-exp(-LEAK*dt));glint+=leak;book.light+=leak;s.energy-=leak;s.p=add(s.p,s.v,-leak/Math.pow(C,2));gone=add(gone,s.v,leak/Math.pow(C,2));weigh()
    // Two sides that tip it the same way open it on the far side. The light that leaves pushes back a little.
    const both=agreed();s.vent=0
    if(both.share>0){const e=loose()*(1-exp(-L.vents(both.share)*dt));s.energy-=e;s.p=add(s.p,both.way,-e/C);shed(e,both.way);glint+=e;s.vent=e/dt;s.way=both.way;weigh()}
    if(both.share>.4){if(!s.led)say('together');s.led+=dt}else s.led=max(0,s.led-2*dt)
    s.peak=max(s.peak,s.energy)
    trap(dt,ends)
    // Only the light in it has weight. The hot air floats in the air around it.
    for(const w of pull){const g=sub(w.at,s.at),l=len(g);if(l>1e-6){const J=mul(g,s.energy/Math.pow(C,2)*world.pull(w.strength,l)/l*dt);book.wells+=shove(J);gone=sub(gone,J)}}
    const v=len(s.v),M=L.heavy(s.air,s.energy,C),drag=.5*RHO*DISC*PI*Math.pow(s.size,2)*v*dt/M,J=mul(s.p,1/(1+drag)-1);book.warm-=shove(J);gone=sub(gone,J)
    s.at=add(s.at,s.v,dt)
    s.hum=L.hum(s.size,s.energy);s.beat=L.beat(s.hum);s.phase=(s.phase+TAU*s.beat*dt)%TAU
    s.shine+=(glint/dt-s.shine)*(1-exp(-dt/.08))
    let sum=0,net=[0,0,0];for(const a of s.side){sum+=len(a.push);net=add(net,a.push)}
    s.squeeze=max(0,sum-len(net));s.holds=L.holds(s.squeeze);const before=s.strain;s.strain=s.keeps?0:clip(s.strain+L.strain(s.energy,s.holds)*dt,0,1)
    if(before<.3&&s.strain>=.3)say('warning')
    s.rain+=(14+180*Math.pow(s.strain,2)+s.shine/2e5)*dt;s.sparks=min(60,floor(s.rain));s.rain-=floor(s.rain)
    return end()
  }
  // How far every side agrees to tip it, and which way. One side alone counts for nothing, and neither do two that pull apart.
  function agreed(){
    let share=1,sides=0,way=[0,0,0]
    for(const a of s.side){let w=0,d=[0,0,0];for(const l of s.lean)if(l.side===a.i&&l.lit>0){w+=l.lit;d=add(d,l.to,l.lit*l.tilt)}if(w>0){sides++;share=min(share,len(d)/w);way=add(way,d,1/w)}}
    const l=len(way);return sides>1&&l>1e-6?{share:min(share,l/sides),way:mul(way,1/l)}:{share:0,way:s.way}
  }
  // It ends in one of four ways: it reaches somebody, it tears, it is led away, or it fades.
  function end(){
    if(s.one){const all=s.energy;s.over={how:'one',at:[...s.at],energy:all,side:null,shares:[],city:0,sky:0,reach:0,harm:0,time:s.time};book.light+=all;gone=add(gone,s.p);s.energy=0;s.p=[0,0,0];s.v=[0,0,0];for(const l of s.lean){for(const q of l.flight)shed(q.e,q.d);l.flight.length=0}return s} // the two lights became one (pour.law.mjs)
    let near=null;for(const l of s.lean)if(l.here&&len(sub(l.from,s.at))<=s.size&&(!near||len(sub(l.from,s.at))<len(sub(near.from,s.at))))near=l
    const gentle=s.led>=.5&&s.energy<max(2e5,.1*s.peak),quiet=gentle||s.energy<2e5&&s.time>.5&&s.lean.every(l=>!l.flight.length&&!l.lit)
    if(s.keeps){if(!quiet)return s;near=null}
    if(!near&&s.strain<1&&!quiet)return s
    const all=s.energy,shares=[],push=s.side.map(a=>len(a.push)),sum=push.reduce((a,b)=>a+b,0),top=max(...push),lack=push.map(x=>sum>1?(top-x)/sum:0),most=max(1,lack.reduce((a,b)=>a+b,0));let rest=all
    // It tears where it is held least, and runs back down that side's own beams. What is left goes every way at once.
    if(!quiet||near){const down=s.side.map(a=>s.lean.filter(l=>l.here&&l.side===a.i).length);for(const l of s.lean)if(l.here){
      const d=sub(l.from,s.at),gap=max(0,len(d)-s.size),e=min(rest,all*(L.facing(l===near?0:gap,BODY)+L.back(lack[l.side]/most)/down[l.side]));rest-=e
      shares.push({id:l.id,side:l.side,energy:e,push:mul(unit(d,mul(l.body.aim,-1)),e/C),reached:l===near||gap===0})}}
    const took=s.side.map(a=>shares.reduce((n,x)=>n+(x.side===a.i?x.energy:0),0)),worst=took.indexOf(max(...took)),lost=near?near.side:took[worst]>.15*all?worst:null
    const high=max(0,s.at[1]),wide=L.breaks(rest),city=rest*L.facing(high,TOWN),how=near?'reached':s.led>=.5?'away':quiet?'fade':'burst'
    s.over={how,at:[...s.at],energy:all,side:lost,shares,city,sky:rest-city,reach:wide,harm:PI*max(0,Math.pow(wide,2)-Math.pow(high,2)),time:s.time}
    book.burst+=all;gone=add(gone,s.p);s.energy=0;s.p=[0,0,0];s.v=[0,0,0]
    for(const l of s.lean){for(const q of l.flight)shed(q.e,q.d);l.flight.length=0} // the last of the light flies on
    say(how,{side:s.over.side,energy:all});return s
  }
  // Hands hold it where they hold it: what it would have moved with goes into them.
  function hold(at,dt){const v=sub(at,s.at).map(x=>clip(x/dt,-200,200));gone=add(gone,s.p);s.p=[0,0,0];s.at=[...at];s.v=v}
  // All of it at once, with the light that was still on its way.
  // Somebody stands in the ball itself: what they take is gone from it.
  function soak(J){J=min(max(0,J),s.energy);s.energy-=J;book.warm+=J;weigh();return J}
  // A winning front takes the packets in flight into the same account as close().
  function gather(){
    for(const l of s.lean){for(const q of l.flight){s.energy+=q.e;gone=add(gone,q.d,q.e/C)}l.flight.length=0}
    return s.energy
  }
  function spend(J){const paid=min(s.energy,max(0,J));book.burst+=paid;s.energy-=paid;return paid}
  function close(how,side){
    const all=gather()
    s.over={how,at:[...s.at],energy:all,side,shares:[],city:0,sky:0,reach:0,harm:0,time:s.time};book.burst+=all;gone=add(gone,s.p);s.energy=0;s.p=[0,0,0];s.v=[0,0,0];return s
  }
  // Every joule and every push, added up. `off` is what is missing, and should be nothing.
  function ledger(){
    let flight=0,heat=0,p=add(s.p,gone);for(const l of s.lean){heat+=l.heat;for(const q of l.flight){flight+=q.e;p=add(p,q.d,q.e/C)}}
    const given=book.drawn+book.wells,found=flight+s.energy+heat+book.light+book.warm+book.burst
    return {...book,flight,seam:s.energy,hands:heat,off:given-found,part:abs(given-found)/max(1,book.drawn),push:len(sub(gave,p)),gave:[...gave]}
  }
  // What the picture and the sound need, and nothing they could get wrong.
  function look(){
    const push=s.side.map(a=>len(a.push)),sum=push.reduce((a,b)=>a+b,0),core=max(0,s.shine)/(4*PI)
    return {at:[...s.at],speed:[...s.v],width:2*s.size,glow:1-exp(-s.shine/2e7),heat:1-exp(-s.energy/2e7),kelvin:round(sqrt(sqrt(core/5.670374e-8))),
      warp:1-exp(-s.energy/3e7),hum:s.hum,pitch:4*s.hum,beat:s.beat,breath:.5+.5*cos(s.phase),swell:s.swell,warning:s.strain,sparks:s.sparks,weight:L.heavy(s.air,s.energy,C),
      share:push.map(x=>sum>0?x/sum:1/sides),tune:s.side.map(a=>a.r),together:s.led>0,vent:s.vent,way:[...s.way],over:s.over,
      lines:s.contest?frontLines(s):s.lean.filter(l=>l.flight.length).map(l=>{const n=l.flight.length,every=max(1,ceil(n/30)),points=[[...l.from]];for(let i=n-1;i>=0;i-=every)points.push([...l.flight[i].x]);points.push([...s.at])
        return {id:l.id,side:l.side,points,width:l.body.width,power:l.push*RATED+(l.fed??0)*120,heat:l.heat/HANDS,burnt:l.burnt,tilt:l.tilt,cue:l.cue}})}
  }
  function print(){let h=2166136261;const put=v=>{h=Math.imul(h^(round(v*1e4)|0),16777619)>>>0};for(const v of [...s.at,...s.p,s.energy/1e3,s.phase,s.strain])put(v);for(const l of s.lean){put(l.heat/1e3);put(l.phase);put(l.lit/1e3)}return h}
  return  keep_({s,lean,leave,turn,carry,hold,close,gather,spend,soak,step,look,ledger,print},()=>({set:[at,sides,gave,gone,glint],held:[s,book,news]}),v_=>{[at,sides,gave,gone,glint]=v_})
}

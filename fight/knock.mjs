// Weight. What a blow and a throw do to both bodies, and what somebody does who flies because of it.
//
//   gives({a,b,way,push,lift,ground,brought})   one blow, two bodies → {a,b,held,gives}: the new ones, what the ground took, how much went over
//   throws({a,b,way,energy,ground,swing})   letting go of somebody or something: it leaves along `way`, and you go the other way
//   struck(v,mass,weight,work)          a body meets a piece of wall: how fast it goes on, how fast the piece flies
//   brakes(v,since,stick)               how hard wings may brake somebody who was knocked away, m/s²
//
// Rule: momentum before is momentum after. What one gets the other gives, and what feet or open wings hold is counted too (`held`).
// Rule: what you ran with before the wind-up counts (`brought`, m/s along the blow), once: the more of the two, never both. Your legs or wings took it
//       out of you on the way in, and they lean it back into the fist. So it stands in `held`, and you end where a blow from a stand leaves you.
// Rule: what you bring you give with your own weight, whole. What your arm adds leans on your feet, which hold three quarters, or on open wings, which hold two thirds.
// Rule: the faster two bodies meet, the more the armour gives way, so at the top they go on together (`springy`).
// Rule: whoever flies keeps most of their speed. The wings come back little by little, sooner for a hand that steers against it.
// Mass: the numbers in KNOCK. Chosen in play: how much the feet hold, how long the coming back takes, how far a swing gathers.
// The same for everybody. No page, no clock, no dice.
import {velocity,energyOf,C} from './clash.mjs'
const {hypot,min,max,sqrt,log,abs}=Math
export const KNOCK=Object.freeze({
  body:400,                      // kg: a push is given in m/s for a body of this weight
  springy:.6,soft:1000,          // how much comes back between two bodies, and m/s at which nothing does
  feet:.75,plant:4,              // what planted feet hold of what would push you back, and how much heavier they make you against what comes at you
  legs:10,spread:5,              // before a throw you set your whole body: how much more of you there is, on your feet and on open wings
  wings:3,lean:14,top:220,       // in a throw: open wings count for this much more of you, at most this much with something heavy, and m/s the arm adds at most
  back:2,least:10,               // an answered blow: all you brought is taken and given back to you (twice its momentum), and m/s on top
  rises:[.45,.2],                // a blow upwards out of a run: this much of the run carries them along, and this much lifts them
  fades:3,                       // 1/s: how fast a run is gone from whoever stands there and goes on winding up
  from:14,ends:8,longest:6,      // m/s with no say of your own: you are knocked. Below `ends` it is over, and after so many s
  arm:1.25,                      // how much harder than its bare number a heavy blow pushes
  air:.2,slides:30,heels:1.1,scrape:.35,   // 1/s lost to the air on the way, m/s² lost to the ground, 1/s more on heels that dig in, and the share of a bounce that goes into it
  coast:28,catch:120,drag:.7,comes:70,holds:600, // m/s²: wings with no hand on the stick, with one, with every m/s more, and what they win back every second
  on:12,goes:6,take:.35,most:130,// m/s that open a wall, that keep it open, how much of a piece has to be taken along, m/s it flies at most
  stop:.03,each:.0019,longStop:.12, // s: hit stop, with every m/s given, and at most
  bears:70,off:.3,ahead:.7,      // from this speed at them a heavy blow is a blow in full flight: this far off the line at most, asked at most so many s ahead
  weigh:.16,sway:.07,kick:24,    // how much a load slows you, how far you sway against it, and m/s a load pushes you back when you let go
  gather:20,runs:2.4,arc:60      // a swing: m/s for every rad/s, what of it is lost in a second, and its top
})
const K=KNOCK,add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],heavy=x=>hypot(x.mass,hypot(...x.p)/C)
const line=v=>{const l=Array.isArray(v)?hypot(...v):NaN;if(!(l>1e-9&&l<Infinity))throw new RangeError('a blow needs a direction');return v.map(x=>x/l)}
const spring=v=>1+K.springy*max(0,1-v/K.soft)

const came=(a,n,brought)=>{const now=max(0,dot(velocity(a),n));return {now,brings:max(now,brought)}}
export function gives({a,b,way,push=0,lift=0,ground=false,soft=false,brought=0}){
  const n=line(way),{now,brings}=came(a,n,brought),runs=dot(velocity(b),n),comes=max(0,-runs),A=heavy(a),B=heavy(b),plant=ground?K.plant:1,e=v=>soft?1:spring(v)
  const [along,rise]=lift>abs(push)?K.rises:[1,0],of=v=>{const w=max(0,v-max(0,runs));return e(w)*A*B/(A+B)*w}
  const all=of(brings),own=along*all,rest=along*e(comes)*A*plant*B/(A*plant+B)*comes,ran=min(along*(all-of(now)),A*(brings-now)) // ran: what your legs stopped of your run, and lean back into the blow
  const arm=push*K.body,stand=ground?K.feet:1-1/K.wings
  const up=lift>0?lift*K.body+rise*all+max(0,-b.p[1]):lift<0?lift*K.body-max(0,b.p[1]):0 // up and down it catches them first, and then sends them
  const holds=arm*stand+(ground?rest*K.feet:0)+ran,holdsUp=up*(ground&&up>0?1:stand),held=[0,-holdsUp,0].map((v,k)=>v-n[k]*holds)
  const over=n.map((v,k)=>v*(own+rest+arm)+(k===1?up:0)),A2={...a,p:a.p.map((v,k)=>v-over[k]-held[k])}
  return {a:A2,b:{...b,p:add(b.p,over)},held,gives:hypot(...over)}
}
// A guard raised in the instant it lands: what you brought is yours again, and more. Whoever answers leans into it.
export function answers({a,b,way,brought=0}){
  const n=line(way),{now,brings}=came(a,n,brought),J=a.mass*(brings*K.back+K.least),ran=a.mass*(brings-now)
  return {a:{...a,p:add(a.p,n,ran-J)},b:{...b,p:add(b.p,n,J*(1-K.feet))},held:n.map(v=>v*(J*K.feet-ran)),gives:J}
}
// Somebody was sent off by a rule of its own (a blade's third cut). What they got more is what you gave: `got` is their momentum after minus before.
export function returns({a,got,ground=false}){const k=1/(ground?K.plant:K.wings);return {a:{...a,p:add(a.p,got,-k)},held:got.map(v=>-v*(1-k)),gives:hypot(...got)}}
// The arm turns what you hold into the line you look along, and then pushes. It spends no more than `energy`, and a swing (m/s) is already in it.
export function throws({a,b,way,energy,ground=false,swing=0,top=K.top}){
  const n=line(way),plant=min(K.lean,(ground?K.legs:K.spread)*sqrt(max(1,b.mass/a.mass))),had=energyOf(a)+energyOf(b),turn=add(n.map(v=>v*hypot(...b.p)),b.p,-1)
  const a1={...a,p:add(a.p,turn,-1/plant)},b1={...b,p:add(b.p,turn)},A={mass:a.mass*plant,p:a1.p.map(v=>v*plant)}
  const other=J=>energyOf({...b1,p:add(b1.p,n,J)})-energyOf(b1),arm=J=>energyOf({mass:A.mass,p:add(A.p,n,-J)})-energyOf(A)+other(J),gain=J=>energyOf({...a1,p:add(a1.p,n,-J/plant)})-energyOf(a1)+other(J),cost=J=>max(0,arm(J),gain(J))
  let lo=0,hi=max(0,A.mass*b.mass/(A.mass+b.mass)*(top+swing-dot(add(velocity(b1),velocity(a1),-1),n)));if(cost(hi)>energy){for(let i=0;i<48;i++){const m=(lo+hi)/2;if(cost(m)>energy)hi=m;else lo=m}}else lo=hi
  const over=add(turn,n,lo),out={a:{...a,p:add(a.p,over,-1/plant)},b:{...b,p:add(b.p,over)}},paid=cost(lo)
  return {...out,held:over.map(v=>-v*(1-1/plant)),paid,heat:paid-(energyOf(out.a)+energyOf(out.b)-had),gives:hypot(...over)}
}
// A body meets one piece of wall. Too strong for it, and all of it goes into the wall. Else it takes a part of the piece along, and the piece gets what it lost.
export function struck(v,mass,weight,work){
  if(!(.5*mass*v*v>=work*1.5))return {through:false,speed:0,pieces:0,stays:mass*v}
  const w=v*mass/(mass+K.take*weight),speed=sqrt(max(0,w*w-2*work/mass)),pieces=min(K.most,mass*(v-speed)/weight);return {through:true,speed,pieces,stays:mass*(v-speed)-weight*pieces}
}
// Racing at them and asking for a heavy blow: do not stop in front of them, carry all of it into them. d: from you to them. v: how you close.
export function bears(d,v){const l=hypot(...d),to=dot(d,v)/max(l,1e-6),off=sqrt(max(0,dot(v,v)-to*to));return to>=K.bears&&off<=to*K.off&&l/to<K.ahead&&l>3}
export const brakes=(v,since,stick)=>(stick?K.catch+K.holds*max(0,since):K.coast+K.comes*max(0,since))+v*K.drag
export const stops=dv=>dv>0?min(K.longStop,K.stop+K.each*dv):0
export const load=(mine,its)=>its>0?1/(1+K.weigh*log(1+its/mine)):1
export const arc=(w,rate,dt)=>min(K.arc,max(0,min(w,K.arc)+(abs(rate)*K.gather-min(w,K.arc)*K.runs)*dt))
// From where it hangs to the place you look at, `far` m away along your look, with the fall in it. Gives m/s in three numbers, as fast as `speed`.
export function aims({eye,look,far,from,speed,g=0}){
  const d=add(add(eye,look,far),from,-1);let to=d;for(let i=0;i<5;i++){const t=hypot(...to)/max(1,speed);to=[d[0],d[1]+min(.5*g*t*t,.7*hypot(...d)),d[2]]}
  const l=hypot(...to);return l>1e-6?to.map(v=>v/l*speed):look.map(v=>v*speed)
}
// Which of these is nearest to where you look. Beside it counts for more than behind it, and nothing out of reach counts.
export function nearest(from,look,list,reach){let best=-1,least=Infinity;list.forEach((q,i)=>{const d=add(q.at,from,-1),l=hypot(...d);if(l>(q.reach??reach))return;const n=1-dot(d,look)/max(l,1e-6)+.03*l;if(n<least){least=n;best=i}});return best}
export const knocked=(was,{down,speed,held=false,free=false,since=0})=>held||free||since>K.longest?false:was?speed>K.ends:down>0&&speed>K.from
export const leaves=speed=>speed<=5?0:min(1,(speed-5)/40) // how much of a mark sliding at this speed leaves

import {keep as keep_} from './kept.mjs'
// Presence. The number is the energy somebody holds, in joules, and the world shows it before a blow
// lands: the floor bows, dust climbs, light leans, sound drops, and the weaker one is slower to stand.
// Then will, hardened over a fist, that breaks a guard. Then flight that gets better by flying.
// Lightning, stones, halo, cracks and hum are aura.mjs. This file starts where that one stops.
//
// Rule: every size, push and price comes from a law, in SI units, with the year it was written down.
// Mass: many grains of dust and many blocks of floor. The picture bakes them; this file only says how high and how deep.
// Reading: marks a choice made for this world, where physics leaves it open.
//
// This file never changes a fighter. It says what to add and what to take, and one ledger holds every joule.
import {materialOf} from './law.mjs'
import {C,AIR,body} from './clash.mjs'
import {BODY,EPS,HOLD,SHARE,WEIGHT,airAt,bend,caps,clockAt,depth,feel,pull} from './aura.mjs'
import {presence as behind,INTAKE} from './charge.mjs'
import {age8} from './blow.mjs'
import {pierce} from './presence-rattle/laws.mjs'
const {sqrt,cbrt,exp,log,abs,max,min,floor,hypot,PI,pow}=Math
const apart=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

// --- the door: finite, bounded, its own keys only
const own=(o,k)=>Object.hasOwn(o,k)?o[k]:undefined
function plain(o,what){if(!o||typeof o!=='object'||Array.isArray(o)||Object.hasOwn(o,'__proto__'))throw new TypeError(what+' must be a plain object');return o}
function num(v,lo,hi,what,otherwise){if(v===undefined&&otherwise!==undefined)return otherwise;if(typeof v!=='number'||!(v>=lo&&v<=hi))throw new RangeError(`${what} must be a number from ${lo} to ${hi}`);return v}

// --- the number, and what it weighs
// With your skin shut, only a leak of what you hold is felt. To bear on the world you hold a two-hundredth of your light outside your skin.
// It is still yours, and it burns down out there, so you pay for as long as you do it. Reading: a two-hundredth.
export const bearing=charge=>charge/200
// The charge that would show the same with the skin shut and the door closed. Give this to aura.mjs and the whole world answers to it.
export const shows=(charge,door=0,out=0)=>behind(charge,door)+out/SHARE
// Held light has weight: energy over light squared (Einstein, 1905). What pulls harder weighs more, in the same measure (Eötvös, 1890).
export const held=(charge,door=0,out=0)=>shows(charge,door,out)/(C*C)

// --- the ground bows
const SEA=1000,SKIN=.02,BENDS=.25 // kg/m³ under every floor. The arena's own two centimetres of floor. How much a plate narrows as it stretches
// A hovering body's whole weight reaches the ground, spread wider the higher it flies (Prandtl, 1923). What its fold lifts, its push presses back: that part cancels.
// A thin floor on water is stiff over a certain length, and bends beyond it (Hertz, 1884).
const span=(m,g)=>sqrt(sqrt(m.young*Math.pow(SKIN,2)*SKIN/(12*(1-Math.pow(BENDS,2)))/(SEA*g)))
// The hollow holds exactly the weight of water that the load weighs (Archimedes). `wide` is how far it spreads.
export function ground({load,high,mat=0,g=WEIGHT}){
  const m=mat?materialOf(mat):null,volume=load/(SEA*g),l=m?span(m,g):0,reach=l=>{const u=l?high/l:0;return high+1.1284*l/(1+.2*u+.12*u*u)}
  // Reading: a hollow gets at most half as deep as the body is high. After that it only widens.
  const slump=volume/(PI*high),wideOf=l=>sqrt(Math.pow(reach(l),2)+slump)
  // Bending pulls the underside of the floor apart. Past the strength of the stuff it cracks, and only the part that still holds is stiff.
  const stress=m?m.young*SKIN/(2*(1-BENDS))*3*volume/(2*PI*Math.pow(wideOf(l),2)*Math.pow(wideOf(l),2)):0,whole=m?min(1,m.strength/max(stress,1e-9)):1
  const wide=wideOf(l*sqrt(sqrt(whole)))
  return {volume,wide,deep:volume/(2*PI*wide*wide),crack:1-whole,work:.5*load*volume/(2*PI*Math.pow((high+wide),2))}
}
// How deep the floor lies at r metres from the middle.
export const dip=(q,r)=>{const d=q.wide*q.wide+r*r;return q.volume*q.wide/(2*PI*d*sqrt(d))}
// And how steep it is there, metres a metre. It falls toward the middle, so this is under zero.
export const slope=(q,r)=>{const d=q.wide*q.wide+r*r;return -3*r*q.volume*q.wide/(2*PI*d*d*sqrt(d))}

// --- the weaker one is slower to stand
export const LEGS=300-WEIGHT  // m/s² a body has left to stand up with, after carrying itself (the arena's own push)
export const SLOWEST=.5       // Reading: nobody is ever held down longer than twice as long
// You rise with what is left of your push under the pull you are in. Reading: your own light holds you up as hard as it would pull on others,
// so equals cancel and only the difference is felt. `one` and `others` are what aura's feel() says of each body.
export function rise(one,others){
  let net=0;for(const o of others){const d=apart(o.x,one.x);net+=max(0,pull(o,d)*o.clock*o.clock-pull(one,d)*one.clock*one.clock)}
  return max(SLOWEST,LEGS/(LEGS+net))
}

// --- dust climbs
export const FINE=5e-5 // m, a grain of dust
export const LOOSE=.2   // Reading: kg of it that lie loose on a square metre of floor. What is in the air came from there
// A grain that has touched the field is thrown up until the push on it, weaker the further it gets, is only its weight (Coulomb, 1785).
// So the column over a body is twice as tall for four times the light. `flow` is how much dust the paid lift can keep raising, kg a second.
export function column(one,{high,mat=0,g=WEIGHT,grain=FINE}){
  const field=min(one.breaks,one.edge),density=mat?materialOf(mat).density:SEA,foot=one.lift.grain>=grain?one.lift.dust:0
  if(!foot)return {foot:0,top:0,flow:0,murk:0}
  const top=min(caps.reach,high+one.size*sqrt(4.1055*EPS*field*one.edge/(density*g*grain)));return {foot,top,flow:one.paid.lift/(g*top),murk:1.5/(density*grain)} // murk: m² of shade in a kilogram of round grains
}
// How much light comes through the dust, 1 for all of it (Bouguer, 1729). `col` is what the keeper says of a column: {at, foot, tall, thick}.
// It is thickest at the foot and thins out to nothing at the top, for the grains leave with every strength up to the most. Reading: as many reach each height.
const NODES=[[-.8611363,.3478548],[-.3399810,.6521452],[.3399810,.6521452],[.8611363,.3478548]],REACH=1.8 // Gauss, 1814: four places on the ray are enough. Feet out to where the dust ends
export function haze({at,foot,tall,thick},from,way,far){
  if(!(foot>0&&tall>0&&thick>0))return 1
  const px=from[0]-at[0],py=from[1]-at[1],pz=from[2]-at[2],a=way[0]*way[0]+way[2]*way[2],b=px*way[0]+pz*way[2],c=px*px+pz*pz-REACH*REACH*foot*foot;let near=0,end=far
  if(a>1e-6){const q=b*b-a*c;if(q<=0)return 1;near=max(near,(-b-sqrt(q))/a);end=min(end,(-b+sqrt(q))/a)}else if(c>0)return 1
  if(abs(way[1])>1e-6){const u=-py/way[1],v=(tall-py)/way[1];near=max(near,min(u,v));end=min(end,max(u,v))}else if(py<0||py>tall)return 1
  if(!(end>near))return 1
  let sum=0;for(const [x,w] of NODES){const l=near+(end-near)*(.5+.5*x),X=px+way[0]*l,Z=pz+way[2]*l,s=sqrt(1-min(1,max(.02,(py+way[1]*l)/tall)));sum+=w*exp(-(X*X+Z*Z)/(foot*foot))*.5*log((1+s)/(1-s))}
  return exp(-1.041*thick*(end-near)*.5*sum) // the last bit of dust past the end is put back
}

// --- light leans
// Which way a ray goes on from `at` when it sets out along `way`. A shadow is a ray toward the sun, so a shadow leans too.
// A ray that starts past a body has only the last of its pull ahead of it, one that starts beside it has half.
export function turned(ones,at,way){
  const out=[...way]
  for(const one of ones){const d=one.x.map((v,k)=>v-at[k]),s=d[0]*way[0]+d[1]*way[1]+d[2]*way[2],side=d.map((v,k)=>v-way[k]*s),b=hypot(...side);if(!one.fold||b<1e-6)continue
    const turn=bend(one,b)*(1+s/sqrt(s*s+b*b+one.size*one.size))/2/b;for(let k=0;k<3;k++)out[k]+=side[k]*turn}
  const l=hypot(...out);return l===1?out:out.map(v=>v/l)
}

// The same laws for a shader. `lens` packs one body: [x, y, z, size, how strongly it bends]. All in the metres of the arena, no pictures read.
export const lens=one=>[...one.x,one.size,4*one.fold/(C*C*HOLD)]
export const glsl=`
float presence_k1(float x){
  if(x<=2.){float t=x*x/14.0625,u=x*x*.25,i=x*(.5+t*(.87890594+t*(.51498869+t*(.15084934+t*(.02658733+t*(.00301532+t*.00032411))))));
    return log(x*.5)*i+(1.+u*(.15443144+u*(-.67278579+u*(-.18156897+u*(-.01919402+u*(-.00110404-u*.00004686))))))/x;}
  float t=2./x;return exp(-x)/sqrt(x)*(1.25331414+t*(.23498619+t*(-.0365562+t*(.01504268+t*(-.00780353+t*(.00325614-t*.00068245))))));
}
// Where the ray goes on. one: the body and its size, k: how strongly it bends. Add the bodies one after another, then normalize once.
vec3 presence_lean(vec4 one,float k,vec3 at,vec3 way){
  vec3 d=one.xyz-at;float s=dot(d,way);vec3 side=d-way*s;float b=length(side);if(k<=0.||b<1e-6)return vec3(0);
  float q=sqrt(b*b+one.w*one.w);return side*(3.14159265*tanh(k*presence_k1(q/${HOLD.toFixed(1)})*b/q/3.14159265)*(1.+s/sqrt(s*s+q*q))*.5/b);
}
vec3 presence_turn(vec4 one,float k,vec3 at,vec3 way){return normalize(way+presence_lean(one,k,at,way));}
// How deep the floor lies at d metres from the middle, and its slope along x and z. pool: volume, wide.
vec3 presence_dip(vec2 pool,vec2 d){float q=pool.y*pool.y+dot(d,d),deep=pool.x*pool.y/(6.2831853*q*sqrt(q));return vec3(deep,-3.*deep/q*d);}
// How much light comes through the dust. foot: its middle on the ground and how wide, col: tall, thick.
float presence_dust(vec4 foot,vec2 col,vec3 from,vec3 way,float far){
  if(foot.w<=0.||col.x<=0.||col.y<=0.)return 1.;vec3 p=from-foot.xyz;float a=dot(way.xz,way.xz),b=dot(p.xz,way.xz),c=dot(p.xz,p.xz)-${(REACH*REACH).toFixed(4)}*foot.w*foot.w,near=0.,end=far;
  if(a>1e-6){float q=b*b-a*c;if(q<=0.)return 1.;q=sqrt(q);near=max(near,(-b-q)/a);end=min(end,(-b+q)/a);}else if(c>0.)return 1.;
  if(abs(way.y)>1e-6){float u=-p.y/way.y,v=(col.x-p.y)/way.y;near=max(near,min(u,v));end=min(end,max(u,v));}else if(p.y<0.||p.y>col.x)return 1.;
  if(end<=near)return 1.;
  vec4 l=near+(end-near)*(.5+.5*vec4(${NODES.map(n=>n[0]).join(',')})),X=p.x+way.x*l,Z=p.z+way.z*l,s=sqrt(1.-clamp((p.y+way.y*l)/col.x,.02,1.));
  return exp(-1.041*col.y*(end-near)*.5*dot(vec4(${NODES.map(n=>n[1]).join(',')}),exp(-(X*X+Z*Z)/(foot.w*foot.w))*.5*log((1.+s)/(1.-s))));
}
`

// --- sound drops
const GAS=AIR*AIR/1.4,LEVEL=101325 // J/kg that warm air has to resist a pull. Pa at sea level
// Air piles up in a fold until its own pressure holds the pull (Halley, 1686). An ear with more pressure outside than in is held tight and hears less, as in a dive
// (Terkildsen and Thomsen, 1959). Reading: two thousand pascals take twelve decibels, and no pressure takes more than twenty.
// `keep` is what is left of every sound but the hum itself. `pitch` is how low the strongest one is heard, by the two clocks. `inside` is the pressure the ear has got used to.
export function ears(ones,at,inside=0){
  let deep=0,most=0,pitch=1;const here=clockAt(ones,at)
  for(const one of ones){if(!one.fold)continue;const u=depth(one,apart(one.x,at))*one.clock*one.clock;deep+=u;if(u>most){most=u;pitch=one.clock/here}}
  const press=LEVEL*airAt(at[1])*(exp(deep/GAS)-1),drop=20*(1-exp(-abs(press-inside)/2200));return {press,drop,keep:pow(10,-drop/20),pitch}
}
// An ear that remembers what it got used to. The law keeps one for whoever asks; a page keeps its own, for where you look from is no business of the law.
export function listener(){let inside=0;return  keep_((ones,at,dt)=>{const heard=ears(ones,at,inside);inside+=(heard.press-inside)*(1-exp(-dt/SWALLOW));return heard},()=>({set:[inside],held:[]}),v_=>{[inside]=v_})}

// --- will, hardened over a fist
// A thin skin of your own light, packed over the fist while you wind up. Packing takes time, and the time is the tell.
const FIST=.02,ARMS=.12,THICK=.01,SPREAD=.25,TIGHT=6e9 // m² of a fist, m² of two crossed arms, m of skin. Reading: a guard spreads a quarter of what you hold. J/m³ that turn air to glass
// It costs what it holds. The charge is gone when you begin, whether the blow lands or not. Reading: a tenth of what you hold, a fifth at most.
export function harden(charge,share=.1){const cost=num(charge,0,1e18,'charge')*num(share,0,.2,'share');return {cost,time:cost/INTAKE}}
// Packed light presses outward with a third of its energy in each cubic metre (Boltzmann, 1884). That is how hard the skin is, in pascals.
export const pressure=(cost,area=FIST)=>cost/(3*area*THICK)
export const guardOf=charge=>pressure(charge*SPREAD,ARMS)
// The harder one goes through. A guard raised in the last tenth of a second braces 14 where a settled one braces 4, and the fist has to beat that too.
// The rule itself is written in Rattle, and every pair of numbers it can be given has been checked. Age is seconds since the guard went up, under 0 for none.
export function breaks(age,cost,charge){const over=cost>0?pressure(cost)/guardOf(charge):0;return pierce(age8(age),min(255,floor(over*32)))===1}
// Two bodies press on each other with one force, and the softer one takes more of the work: it goes as one over the root of how hard each is (Tabor, 1951).
// This is how many times deeper the same blow bites. A plain fist is as hard as the plate it meets, so it is exactly 1. It never reaches 2.
export function bites(cost,mat){const plate=materialOf(mat).strength,fist=sqrt(plate+pressure(cost)),soft=sqrt(plate);return cost>0?2*fist/(fist+soft):1}
// Packed light slows light (Kerr, 1875), so the skin over the fist turns from air to glass and its edge starts to shine (Fresnel, 1823). Reading: a very full one is window glass.
export function glassed(cost){const index=1+.52*(1-exp(-cost/(FIST*THICK)/TIGHT));return {index,rim:Math.pow(((index-1)/(index+1)),2)}}

// --- flight that gets better by flying
// To fly you throw air back. The push is the air you take hold of each second times how fast you throw it, and what that air carries off is lost (Rankine, 1865, and Froude, 1889).
// More air, thrown more gently, is the same push for less. That is all there is to learn. Practice never adds a watt: it leaves less of the bill in the wake.
const AIRY=1.2,DISC=PI*BODY*BODY,WIDEST=2,LEARN=180,PUSH=760,SPEEDS=[0,150,300] // kg/m³, m² a beginner takes hold of. Reading: a master, twice that, so nobody is ever out of reach. s of full push that teach two thirds. The arena's hardest push, m/s²
// How fast the air must leave, for a push F, when it already comes at you with a along the push and s across it (Glauert, 1926). Newton's own steps, always from above.
function washFor(F,a,s,K){let w=min(sqrt(F/K),a||s?F/(K*sqrt(a*a+s*s)):Infinity);for(let i=0;i<9;i++){const h=a+w,q=sqrt(h*h+s*s)||1e-9;w-=(K*w*q-F)/(K*(q+w*h/q))}return max(0,w)}
function washPaid(P,a,s,K){let w=min(cbrt(P/K),a||s?P/(K*max(a,1e-9)*sqrt(a*a+s*s)):Infinity);for(let i=0;i<9;i++){const h=a+w,q=sqrt(h*h+s*s)||1e-9;w-=(K*w*q*h-P)/(K*(q*h+w*h*h/q+w*q))}return max(0,w)}
// What a body has learned: three speeds, straight and turning, each in full pushes kept up for LEARN seconds. Plain numbers, so it can be saved.
export function flier(saved){
  if(saved===undefined)return {v:1,along:[0,0,0],turn:[0,0,0]}
  if(own(plain(saved,'a flight record'),'v')!==1)throw new RangeError('this flight record is from another version')
  const three=k=>{const l=own(saved,k);if(!Array.isArray(l)||l.length!==3)throw new TypeError(k+' must be three numbers');return [0,1,2].map(i=>num(l[i],0,20,k))}
  return {v:1,along:three('along'),turn:three('turn')}
}
// Which of the six this moment belongs to, as shares that add up to one.
function moment(v,push){
  const speed=hypot(...v),F=hypot(...push),a=F?(v[0]*push[0]+v[1]*push[1]+v[2]*push[2])/F:0,s=sqrt(max(0,speed*speed-a*a)),turn=speed>1e-9?s*s/(speed*speed)*min(1,speed/20):0,u=min(2,speed/SPEEDS[1])
  return {F,a:max(0,a),back:max(0,-a),s:a<0?speed:s,turn,at:[max(0,1-u),1-abs(1-u),max(0,u-1)]} // slowing down, the air that meets you does the work
}
const heldAir=(r,m)=>{let n=0;for(let i=0;i<3;i++)n+=m.at[i]*(r.along[i]*(1-m.turn)+r.turn[i]*m.turn);return n}
// The push a beginner would make here, in newtons, and what this body makes of the same bill. `gain` is how many times harder it pushes, exactly 1 for a first flight.
// All in watts: `power` is the bill, `useful` becomes speed, `wake` stays in the air, and `brake` is speed you give to the air when you push against your way.
export function wing(record,v,push,{air=1}={}){
  const m=moment(v,push),n=heldAir(record,m),area=DISC*(1+(WIDEST-1)*(1-exp(-n))),K=2*AIRY*air
  if(!m.F)return {gain:1,wash:0,area,power:0,useful:0,wake:0,brake:0}
  const first=washFor(m.F,m.a,m.s,K*DISC),power=m.F*(m.a+first);if(!n)return {gain:1,wash:first,area,power,useful:m.F*m.a,wake:m.F*first,brake:m.F*m.back}
  const wash=washPaid(power,m.a,m.s,K*area),F=power/(m.a+wash);return {gain:F/m.F,wash,area,power,useful:F*m.a,wake:F*wash,brake:F*m.back}
}
// You learn from your own push only, and only from what is more than holding yourself up. Being thrown, held or pulled teaches nothing. Each hour teaches less than the last (Heathcote, Brown and Mewhort, 2000).
export function practise(record,{v,push,mass,dt}){
  const m=moment(v,push),n=min(1,max(0,m.F/mass-WEIGHT)/PUSH)*dt/LEARN;if(!(n>0))return record
  return {v:1,along:record.along.map((x,i)=>min(20,x+n*m.at[i]*(1-m.turn))),turn:record.turn.map((x,i)=>min(20,x+n*m.at[i]*m.turn))}
}
// Top speed is where the drag, which grows as speed times speed, is as strong as the push. Today's top speed is a beginner's.
export function topSpeed(record,first=300){let t=first;const force=PUSH*400;for(let i=0;i<12;i++)t=first*sqrt(pushAt(record,t,first,force));return t}
function pushAt(record,t,first,force){const m=moment([t,0,0],[1,0,0]),n=heldAir(record,m);if(!n)return 1;const K=2*AIRY*DISC,power=force*(first+washFor(force,first,0,K));return power/(t+washPaid(power,t,0,K*(1+(WIDEST-1)*(1-exp(-n)))))/force}

// --- the keeper: many bodies, one step at a time, and one ledger
const three=(v,what,most=1e6)=>{if(!Array.isArray(v)||v.length!==3)throw new TypeError(what+' must be three numbers');return [0,1,2].map(i=>num(v[i],-most,most,what))}
const word=(v,what)=>{if(!(Number.isSafeInteger(v)||typeof v==='string'&&v.length>0&&v.length<=40))throw new TypeError(what+' is a whole number or a short word');return v}
const flag=(v,what)=>{if(v!==undefined&&typeof v!=='boolean')throw new TypeError(what+' is true or false');return v===true}
const earth=v=>v===undefined?{y:0,mat:0}:{y:num(own(plain(v,'floor'),'y'),-1e6,1e6,'floor height'),mat:floor(num(own(v,'mat'),0,7,'floor material',0))}
function guest(b,i){
  const v=three(own(plain(b,'a body'),'v')??[0,0,0],'v',C),mass=num(own(b,'mass'),1,1e6,'mass'),side=own(b,'side')
  return {id:word(own(b,'id')??i,'an id'),side:side===undefined?null:word(side,'a side'),x:three(own(b,'x'),'x'),p:body({mass,v}).p,mass,charge:num(own(b,'charge'),0,1e15,'charge'),door:num(own(b,'door'),0,1,'door',0),bear:flag(own(b,'bear'),'bear'),
    fist:num(own(b,'fist'),0,1e15,'fist',0),lift:max(0,three(own(b,'thrust')??[0,0,0],'thrust',1e12)[1])}
}
const LET=.12,CLIMB=12,SETTLE=1.4,SWALLOW=6,FLIERS=256 // s to let your light out or in. m/s that dust goes up, and down again (Stokes, 1851). s for an ear to get used to a press
// step(bodies, dt, {g, air, floor: one or a list, ear}) → frame. Take each body's `spend` from its charge (it can be under zero: that is your own light coming home),
// add its `push` to its momentum, and slow its time on the ground by `rise`. `felt` is aura's feel() of it.
// body {id, side, x, v, mass, charge, door 0..1, bear, fist J now packed over it (already taken from the charge), thrust N}.
export function presence(){
  const mem=new Map(),flights=new Map(),book={taken:0,lent:0,braked:0,motion:0,home:0},listen=listener();let frame={time:0,bodies:[],ears:ears([],[0,0,0])}
  const gone=m=>{book.home+=m.out+m.fist}
  function step(bodies,dt,world={}){
    num(dt,0,.1,'dt');if(!Array.isArray(bodies)||bodies.length>caps.bodies)throw new RangeError('at most '+caps.bodies+' bodies')
    const g=num(own(plain(world,'world'),'g'),1e-3,1e4,'g',WEIGHT),air=num(own(world,'air'),1,1e7,'air',820),under=own(world,'floor'),ear=own(world,'ear')===undefined?null:three(world.ear,'ear')
    const B=bodies.map(guest),floors=B.map((_,i)=>earth(Array.isArray(under)?under[i]:under)),here=new Set(B.map(b=>b.id));if(here.size<B.length)throw new RangeError('two bodies share an id')
    for(const [id,m] of mem)if(!here.has(id)){gone(m);mem.delete(id)}
    const M=B.map((b,i)=>{let m=mem.get(b.id);if(!m){m={out:0,fist:0,burn:0,load:null,fall:0,work:0,tall:0,foot:0,aloft:0,at:[b.x[0],0,b.x[2]],murk:0};mem.set(b.id,m)}
      if(b.fist!==m.fist){book.home+=m.fist;book.taken+=b.fist;m.fist=b.fist} // a fist is spent when it is gone, landed or not
      // Letting it out, or taking it back in. While you bear you also feed what burned off since, or it would never reach its share.
      const move=((b.bear?bearing(b.charge):0)-m.out)*(1-exp(-dt/LET))+(b.bear?m.burn:0);m.spend=move>0?min(move,b.charge):move;m.out+=m.spend;return m})
    const F=B.map((b,i)=>feel({x:b.x,charge:shows(b.charge,b.door,M[i].out),mass:b.mass},{g,air,floor:floors[i]}))
    // What is outside burns down as fast as it shines.
    const part=F.map((f,i)=>{const m=M[i],all=shows(B[i].charge,B[i].door,m.out),p=all>0?m.out/SHARE/all:0,burn=min(m.out,f.paid.total*p*dt);m.out-=burn;m.burn=burn;book.home+=burn;return p})
    // Its pull draws the others in, and they draw back as hard (Newton, 1687). Whatever speed that makes comes out of the light that made it.
    // Rule: every pull of a step acts at once, so it never matters who is first in the list. What a pull costs is its push times the mean speed it is made at,
    // and those costs add up to exactly the speed that was made. One that would cost more light than is outside pulls less.
    const pulls=[],push=B.map(()=>[0,0,0]),share=B.map(()=>1),heft=p=>i=>hypot(B[i].mass,hypot(...p(i))/C),was=heft(i=>B[i].p)
    B.forEach((b,i)=>{if(M[i].out>0)B.forEach((o,j)=>{if(i===j||b.side!==null&&b.side===o.side)return;const d=apart(b.x,o.x);if(d>HOLD*5||d<1e-6)return
      const J=o.mass*pull(F[i],d)*F[i].clock*F[i].clock*part[i]*dt;if(J>0)pulls.push({i,j,u:b.x.map((v,k)=>(v-o.x[k])/d),J,cost:0})})})
    for(let n=0;pulls.length&&n<8;n++){
      for(const p of push)p.fill(0)
      for(const {i,j,u,J} of pulls)for(let k=0;k<3;k++){const a=u[k]*J*share[i];push[j][k]+=a;push[i][k]-=a}
      const now=heft(i=>B[i].p.map((v,k)=>v+push[i][k])),mean=B.map((b,i)=>{const w=was(i)+now(i);return b.p.map((v,k)=>(2*v+push[i][k])/w)}),asks=B.map(()=>0)
      for(const q of pulls){q.cost=q.J*share[q.i]*q.u.reduce((a,v,k)=>a+v*(mean[q.j][k]-mean[q.i][k]),0);if(q.cost>0)asks[q.i]+=q.cost}
      let over=false;asks.forEach((a,i)=>{if(a>M[i].out*(1+1e-12)){over=true;share[i]*=M[i].out/a}});if(!over)break
    }
    for(const {i,cost} of pulls){if(cost>0){const paid=min(cost,M[i].out);M[i].out-=paid;book.motion+=cost;book.lent+=cost-paid}else{book.braked-=cost;book.home-=cost}}
    frame={time:frame.time+dt,bodies:B.map((b,i)=>{
      const m=M[i],f=F[i],high=max(.3,b.x[1]-floors[i].y),mat=floors[i].mat,light=held(b.charge,b.door,m.out),load=(b.mass+light)*g+b.lift
      // The floor follows the load as deep water does, once and without ringing: a wide hollow is slow.
      if(m.load===null)m.load=load;else{const k=sqrt(g/ground({load:max(0,m.load),high,mat,g}).wide),e=exp(-k*dt),d=m.load-load,c=m.fall+k*d;m.load=load+(d+c*dt)*e;m.fall=(m.fall-c*k*dt)*e}
      const q=ground({load:max(0,m.load),high,mat,g}),bill=frame.time>0&&m.seen?2*max(0,q.work-m.work):0;m.work=q.work;m.seen=true
      // A steady load does twice the work the hollow keeps. The rest runs off as waves, and so does the hollow when it fills. What stands behind the door presses on its own bill.
      const behindIt=held(b.charge,b.door)-held(b.charge),mine=min(bill*(1-behindIt/(b.mass+light)),max(0,b.charge-m.spend));m.spend+=mine;book.lent+=bill-mine;book.home+=bill
      const c=column(f,{high,mat,g});m.tall=c.top>m.tall?min(c.top,m.tall+CLIMB*dt):max(c.top,m.tall-SETTLE*dt);if(c.murk)m.murk=c.murk
      // Dust you raised stays where you raised it. New dust joins the old, and the keeper follows the middle of it all and how far it spreads.
      // Rule: dust covers at least the floor it came off, so it is never thicker than what lay there.
      const old=m.aloft*exp(-dt/(2*sqrt(2*max(.01,m.tall)/g))),fresh=min(c.flow*dt,max(0,LOOSE*PI*c.foot*c.foot-old)),all=old+fresh
      if(all>1e-9){const to=[0,1,2].map(k=>(m.at[k]*old+(k===1?floors[i].y:b.x[k])*fresh)/all),off=a=>Math.pow((a[0]-to[0]),2)+Math.pow((a[2]-to[2]),2);m.foot=sqrt(max(all/(PI*LOOSE),(old*(m.foot*m.foot+off(m.at))+fresh*(c.foot*c.foot+off(b.x)))/all));m.at=to}else m.foot=0
      m.aloft=all
      const others=F.filter((_,j)=>j!==i&&(b.side===null||B[j].side!==b.side));book.taken+=m.spend
      return {id:b.id,felt:f,out:m.out,spend:m.spend,push:push[i],rise:rise(f,others),load:m.load,floor:{...q,at:[b.x[0],floors[i].y,b.x[2]],mat},dust:{at:[...m.at],foot:m.foot,tall:m.tall,flow:c.flow,thick:m.foot&&m.tall?m.aloft*m.murk/(PI*m.foot*m.foot*m.tall):0}}
    }),ears:frame.ears}
    if(ear)frame.ears=listen(F,ear,dt)
    return frame
  }
  // One moment of a body's own flight: the push a beginner would make here, in newtons. Push `gain` times as hard. The bill is lent, as every flight is today, and it is written down.
  function fly(id,o){
    word(id,'an id');const v=three(own(plain(o,'a flight'),'v'),'v',C),push=three(own(o,'push'),'push',1e12),mass=num(own(o,'mass'),1,1e6,'mass'),dt=num(own(o,'dt'),0,.1,'dt'),high=num(own(o,'high'),-1e6,1e6,'high',0)
    const r=flights.get(id)??flier(),w=wing(r,v,push,{air:max(1e-6,airAt(high))});keep(id,practise(r,{v,push,mass,dt}))
    book.lent+=w.power*dt;book.motion+=w.useful*dt;book.braked+=w.brake*dt;book.home+=(w.wake+w.brake)*dt;return w
  }
  function keep(id,r){if(!flights.has(id)&&flights.size>=FLIERS)throw new RangeError('at most '+FLIERS+' fliers');flights.set(id,r)}
  // Somebody leaves for another keeper. What they hold outside their skin and over a fist goes with them, so these books give it back.
  function leave(id){const m=mem.get(id),q={out:m?.out??0,fist:m?.fist??0};mem.delete(id);book.taken-=q.out+q.fist;frame={...frame,bodies:frame.bodies.filter(b=>b.id!==id)};return q}
  return  keep_({step,fly,leave,get frame(){return frame},record:id=>flier(flights.get(id)),learn(id,saved){keep(word(id,'an id'),flier(saved))},
    // Joules. taken from charges and lent by the Super Atom and braked out of motion = held outside a skin or over a fist, turned into motion, and gone home as light, heat and waves.
    ledger(){let held=0;for(const m of mem.values())held+=m.out+m.fist;return {...book,held}}},()=>({set:[frame],held:[mem,flights,book,listen]}),v_=>{[frame]=v_})
}

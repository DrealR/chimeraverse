// How large somebody is. The same matter, packed tight or spread wide: the mass never changes, and neither does the push you carry.
//
// Rule: all the numbers of a size come from the law beside this (body-scale/): how fast you go, how quickly you turn and strike, how deep a
//   blow bites, how far it sweeps, how hard a step shakes the street, and what a change costs. Here they are only handed to the fight.
// Rule: a blow is still the push that is really carried (weight.mjs, knock.mjs). Only the arm's own part of it is packed or spread, once.
// Rule: whoever is at their own size is not touched by any of this. Every number is then exactly 1 and nothing is worked out.
// What it remembers is plain and lies on the fighter (`f.bulk`), so going back in time, a turned planet and a second window bring it along.
// No page, no clock and no dice.
import {bodyProfile,byteToScale,scaleToByte,scale_light_cost,scale_clearance_cap,scale_strike_factor,DEFAULT_TRANSITION_RATE,NATURAL_SCALE_BYTE as OWN} from './body-scale/index.mjs'
import {grow} from './size-rattle/laws.mjs'
import {why} from './lost.mjs'
const {min,max,abs,hypot,exp,sign,ceil,floor}=Math
export const SIZES=Object.freeze({
  least:.2,most:4,        // times your own size (README, "How small and how large")
  stand:2.2,wide:1.45,    // m, at your own size: from the soles to the middle (numbers.mjs `stand`), and how far from the middle a wall keeps you (arena.mjs)
  sea:1.5,                // m: how high the middle of somebody of their own size stays over the sea (climb.mjs)
  body:.875,              // m: how much of a blow's reach is the other one's body. Half of what two standing bodies keep between them (numbers.mjs, `apart`)
  rate:1.2,soft:11,       // a held button makes you exp(1.2) times larger each second, and the body follows this softly, 1/s. Chosen by feel
  unit:2.5e5,             // J for one unit of the law's cost: twice your size, or half of it, costs what a step costs (5e6)
  wet:.5,                 // from this share under water on, the water brings you back to your own size
  walk:12,                // m/s: the pace the law's own body has, for how hard a step lands
  law:Object.freeze(['6fd75809b99aac4713afe161f73b9ee64c1f4013be5fd31ded151379da0c0bd9','1549f939dc57d30ca4ab2310cb9ea980ec3f81e38ddb663c59293b5a062ed9f9','3a50ade22d9333eab7f2b293c827fef4ef65805463a3c4ddf4dfda85e200a16b'])
})
export const plain=()=>({at:1,aim:1,want:OWN,up:OWN,low:OWN,no:false,told:0,quick:1,turn:1,dense:1,sweep:1,shake:0})

// ---- what anybody may ask about a body
export const sizeOf=f=>f?.bulk?.at??1
export const quick=f=>f?.bulk?.quick??1,nimble=f=>f?.bulk?.turn??1   // times your own pace, and times your own quickness in a turn, a blow and a side step
export const tall=f=>{const k=sizeOf(f);return k===1?0:SIZES.stand*(k-1)} // m: how much higher your middle is than at your own size, with your feet where they are
export const wide=f=>SIZES.wide*sizeOf(f)
// How large something round is for whoever throws it at you: `base` is what the fight says for a body of its own size.
export const target=(f,base)=>{const k=sizeOf(f);return k===1?base:base+SIZES.wide*(k-1)}
// From one body to another, as a hand has to go. Somebody tall can be hit at any height, so as much as one is taller does not count.
export function between(a,b){
  const d=[b.x[0]-a.x[0],b.x[1]-a.x[1],b.x[2]-a.x[2]],over=SIZES.stand*abs(sizeOf(a)-sizeOf(b));if(over>0){const h=abs(d[1])-over;d[1]=h>1e-9?sign(d[1])*h:0}return d
}
// A reach the fight's tables give for two bodies of their own size, for these two: the arm is as long as whoever strikes, the rest is the other one's body.
export const span=(a,b,base)=>{const ka=sizeOf(a),kb=sizeOf(b);return ka===1&&kb===1?base:(base-SIZES.body)*ka+SIZES.body*kb}
// The same the other way round: how far it feels to the one who strikes, so that every number of the tables may stay as it is.
export function felt(a,b){
  const d=between(a,b),ka=sizeOf(a),kb=sizeOf(b);if(ka===1&&kb===1)return d
  const l=hypot(d[0],d[1],d[2]);if(l<1e-9)return d;const k=max(.05,(l-SIZES.body*kb)/ka+SIZES.body)/l;return [d[0]*k,d[1]*k,d[2]*k]
}
// Where a blow lands between two bodies: `share` of the way over, `high` above the middle. It is always somewhere on the smaller of the two.
export function meets(a,b,share,high=0){
  const ka=sizeOf(a),kb=sizeOf(b),d=between(a,b);if(ka===1&&kb===1)return [a.x[0]+d[0]*share,a.x[1]+d[1]*share+high,a.x[2]+d[2]*share]
  const k=min(1,share*2*ka/(ka+kb)),ks=min(ka,kb),y=(ka<=kb?a:b).x[1],to=a.x[1]+d[1]*k+high*ks;return [a.x[0]+d[0]*k,min(y+ks,max(y-ks,to)),a.x[2]+d[2]*k]
}
// One line of the table of blows, for whoever strikes. `whole` is the push it has at their own size: what kind of blow it is does not change with it.
export const sizedMove=(f,M)=>{const b=f.bulk;return !b||b.at===1?M:{...M,bite:M.bite*b.dense,push:M.push*b.sweep,lift:M.lift*b.sweep,whole:M.push}}
// How hard one step shakes the street: the law's tremor, as fast as it comes down.
export const shiver=(f,speed)=>{const b=f?.bulk;return b&&b.shake>0?b.shake*speed/SIZES.walk:0}

// ---- a round body and a square block. q: from the middle of the block to the middle of the body, R: how far the body reaches, half: half a block.
export function pushOut(q,R,half){
  const g=q.map(v=>sign(v)*max(0,abs(v)-half)),l=hypot(...g);if(l>=R)return null
  if(l>1e-9)return {n:g.map(v=>v/l),push:R-l}
  const a=[0,1,2].reduce((m,i)=>abs(q[i])>abs(q[m])?i:m,0),s=sign(q[a])||1;return {n:[0,1,2].map(i=>i===a?s:0),push:R+half-abs(q[a])} // its middle is in the block
}

// The numbers of a size, written down once, so that nobody has to work them out in the middle of a blow.
const notch=k=>min(200,max(1,scaleToByte(min(10,max(.05,k)))))
function numbers(b){
  if(b.at===1){Object.assign(b,{quick:1,turn:1,dense:1,sweep:1,shake:0});return b}
  const p=bodyProfile(b.at),n=notch(b.at);b.quick=p.speedScale;b.turn=p.agility;b.dense=scale_strike_factor(n,0)/100;b.sweep=scale_strike_factor(n,1)/100;b.shake=p.stepTremor;return b
}
// Somebody is put back to the size they had: your own way back in time (clocks.mjs), a new round.
export function putSize(f,k){const b=f.bulk;if(!b)return;b.at=abs(k-1)<1e-6?1:min(SIZES.most,max(SIZES.least,k));b.want=notch(b.at);b.aim=byteToScale(b.want);b.up=max(OWN,b.want);b.low=min(OWN,b.want);numbers(b)}

export function makeSizes({s,say,get,CELL,X,Z,machine=()=>false,wet=()=>0}){
  const half=CELL/2;for(const f of s.f)f.bulk=plain()
  // Push a round body out of whatever stands in it. What is left at the end says whether there is room.
  function settle(x,R,passes=6){
    let p=[...x],left=0
    for(let k=0;k<passes;k++){
      left=0;const lo=p.map((v,i)=>floor((v-R)/CELL+(i===0?X/2:i===2?Z/2:0))),hi=p.map((v,i)=>floor((v+R)/CELL+(i===0?X/2:i===2?Z/2:0)))
      for(let y=max(0,lo[1]);y<=hi[1];y++)for(let z=lo[2];z<=hi[2];z++)for(let i=lo[0];i<=hi[0];i++){
        if(!get(i,y,z))continue
        const o=meet(p,[i,y,z],R);if(!o)continue;left=max(left,o.push);p=p.map((v,a)=>v+o.n[a]*o.push)
      }
      if(left<.005)break
    }
    return {x:p,left}
  }
  // One block and one body. A block behind another block says nothing: the one in front of it does.
  function meet(p,c,R){
    const q=[p[0]-(c[0]+.5-X/2)*CELL,p[1]-(c[1]+.5)*CELL,p[2]-(c[2]+.5-Z/2)*CELL],o=pushOut(q,R,half);if(!o)return null
    for(let a=0;a<3;a++)if(abs(q[a])>half&&get(c[0]+(a===0?sign(q[0]):0),c[1]+(a===1?sign(q[1]):0),c[2]+(a===2?sign(q[2]):0)))return null
    return o
  }
  const R_=k=>SIZES.wide*k
  // Is there something under the feet? Then they stay where they are, whichever way you lie on it.
  const cell=x=>get(floor(x[0]/CELL+X/2),floor(x[1]/CELL),floor(x[2]/CELL+Z/2))
  const stands=f=>{const k=sizeOf(f),y=f.x[1]-SIZES.stand*k;return !!f.onFoot||y<SIZES.sea-SIZES.stand+.1||!!cell([f.x[0],y-.3,f.x[2]])}
  // Where this body would be at another size, or null when the town leaves no room for it there.
  function at(f,k){
    const b=f.bulk,on=stands(f),x=[f.x[0],on?f.x[1]+SIZES.stand*(k-b.at):f.x[1],f.x[2]],own=SIZES.sea+SIZES.stand*(b.at-1);let low=f.x[1]>=own-.06?SIZES.sea+SIZES.stand*(k-1):-1e9
    if(x[1]<low)x[1]=low;if(on)low=x[1];if(k<=b.at)return x
    const o=settle(x,R_(k)-.01),far=hypot(o.x[0]-x[0],o.x[1]-x[1],o.x[2]-x[2]);return o.left>.02||far>.6||o.x[1]<low-.02?null:o.x
  }
  const near=notch
  // The largest of the law's steps the town leaves room for, looking no further than the next two. 255: nothing in the way.
  function ceiling(f,to){const from=near(f.bulk.at);for(let n=from+1;n<=min(to,from+2);n++)if(!at(f,byteToScale(n)))return n-1;return 255}
  const inside=(f,most=.12)=>{const o=settle(f.x,R_(sizeOf(f)),1);return o.left>most}
  const free=f=>!(f.down>0||f.out||f.heldBy?.length||f.within>=0||f.joined||wet(f)>SIZES.wet||s.phase!=='fight')
  function pays(f,J){f.charge-=J;s.total.paid+=J;if(s.atom)s.atom.home+=J}
  // Holding the button moves what you want, one of the law's steps after another, each paid when it is asked for.
  function asks(f,b,to,dt){
    b.aim=min(SIZES.most,max(SIZES.least,b.aim*exp(to*SIZES.rate*dt)));const goal=near(b.aim)
    while(b.want!==goal){
      const way=sign(goal-b.want),next=b.want+way,out=next>OWN&&way>0||next<OWN&&way<0,J=out?scale_light_cost(next>OWN?max(OWN,b.up):min(OWN,b.low),next)*SIZES.unit:0
      const room=!(out&&way>0)||scale_clearance_cap(next,ceiling(f,next))>=next,got=grow(b.want,8|(way>0?2:1)|(room?16:0)|(f.charge>=J?32:0)) // size-rattle/: what may come next
      if(got===b.want){ // nothing is asked for and nothing is paid
        b.aim=byteToScale(b.want);if(!room){if(!(b.told&2)){b.told|=2;say('force-no',f.x,{by:f.i,code:9,move:'size'})}}else if(!b.no){b.no=true;say('force-no',f.x,{by:f.i,code:4,move:'size'})}return
      }
      pays(f,J);b.want=got;if(next>b.up)b.up=next;if(next<b.low)b.low=next;if(!(b.told&1)){b.told|=1;say('size',f.x,{by:f.i,to:to>0?'big':'small'})}
    }
  }
  function step(dt_,u=[]){
    for(const f of s.f){
      const b=f.bulk,w=u[f.i],may=free(f),dt=dt_*(f.clock??1),to=may&&w&&!machine(f)?(w.big===true?1:0)-(w.small===true?1:0):0;if(!to){b.no=false;b.told=0}
      if(!may||w?.myself===true&&!machine(f)){if(may&&b.want!==OWN)say('size',f.x,{by:f.i,to:'own'});else if(!may&&b.want!==OWN)say('size-lost',f.x,{by:f.i,why:why(f,wet(f)),size:b.at});b.want=grow(b.want,(may?8:0)|4);b.aim=1}else if(to&&!b.no)asks(f,b,to,dt);else if(!to)b.aim=byteToScale(b.want)
      if(b.want===OWN&&b.at===1){b.up=b.low=OWN;continue}
      let goal=b.want>near(b.at)||b.at<byteToScale(b.want)?scale_clearance_cap(b.want,ceiling(f,b.want)):b.want
      if(b.at>1&&hypot(...f.v)<20&&!(f.within>=0)&&inside(f,.3))goal=min(goal,max(1,near(b.at)-1)) // the town was put back where you stand: you give way
      const g=min(SIZES.most,max(SIZES.least,byteToScale(max(1,goal)))),d=g-b.at,most=DEFAULT_TRANSITION_RATE*dt;let k=abs(d)<.002?g:b.at+max(-most,min(most,d*(1-exp(-SIZES.soft*dt))))
      if(k!==b.at){let x=at(f,k);if(!x&&k>b.at){k=b.at;x=null}if(x)f.x=x;b.at=k;numbers(b)}
      const here=near(b.at);b.up=max(OWN,b.want,here);b.low=min(OWN,b.want,here) // paid for as long as you are that size, and no longer
    }
  }
  // A blow with a wide arm carries more of itself over, one with a small arm less: the arm's own share of the push that went over, once.
  // What the other one gets more is what you have less. f, o: after the blow. got: what it gave them along `line`. arm: the push the arm swung with.
  function sweeps(f,o,line,got,arm){
    const b=f.bulk;if(b.at===1)return;const J=(b.sweep-1)*max(0,min(got,arm));for(let k=0;k<3;k++){o.p[k]+=line[k]*J;f.p[k]-=line[k]*J}
  }
  return {step,inside,settle,sweeps,reset(){for(const f of s.f){const t=tall(f);if(t){f.x=[f.x[0],f.x[1]-t,f.x[2]];putSize(f,1)}Object.assign(f.bulk,plain())}},print(mix,h){for(const f of s.f)h=mix(mix(h,Math.round(f.bulk.at*1e6)),f.bulk.want);return h}}
}

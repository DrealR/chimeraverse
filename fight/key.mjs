// Light says whose moment it is. This file reads the fight and answers with
// lamps, one dimmer for the whole picture and a gate that keeps it safe to
// watch. It never changes the fight, and it owns no clock: time comes in.
// Rule: whose moment it is, how dark it gets and how often light may jump are small laws, below.
// Mass: the colours were taken from finished paintings of each world and are kept here by hand.
import {C} from './clash.mjs'
import {REACH} from './arena.mjs'
import {spring} from './voyage.mjs'
import {seamLaws} from './seam.mjs'
import {doing as doingRule,whose as whoseRule,gate as gateRule} from './key/laws.mjs'
const {hypot,max,min,abs,exp,sqrt}=Math
export const hours=Object.freeze(['orbit','dusk','night'])
const painted={
  'chat-portal':{orbit:'1a2a47 31425c 475872 33628f b2d7eb',dusk:'223247 435770 5982b1 7ca1c5 c9b8c8',night:'122646 21395f 33537c 4e729b 7380a2'},
  'lantern-reach':{orbit:'132032 17394b 33616d 517881 dad1cb',dusk:'262528 324b51 4c686d ab9fac f3cda3',night:'101e26 1d3846 2d4f5a 5e6d6b c69372'},
  'rattle':{orbit:'000000 231313 52231d 9f5442 f5b584',dusk:'261919 4f2e2e 703f38 c46646 eb9e60',night:'1a1821 242133 482b34 6d4641 a46d55'},
  'hall-of-echoes':{orbit:'1a1f3e 2c365a 4a4f74 978fbd c8b9e5',dusk:'282737 4c4862 9b7563 8284b2 a99ab8',night:'1a1c28 20243b 373a5c 544d73 6e668c'},
  'spark-city':{orbit:'0b1b2f 163248 29485c 596878 dbcbac',dusk:'1c232c 365081 4a4e5c 59719b ebb084',night:'0f192a 2e2b2d 233452 2f4d6a 4f6b7b'},
  'breakwater':{orbit:'071a27 113141 1e4a58 71949b ace7de',dusk:'10262d 1d444d 35565e 4e747b b5e3df',night:'121d26 1a2d38 1f3743 304d58 496975'},
  'north-pole':{orbit:'0c1729 224463 4e5f72 477b95 a7d2d9',dusk:'101c2c 27324c 516a81 90a6ac d2c0af',night:'0e1a29 1f364e 2f5060 4a837c 69b396'},
  'live-studio':{orbit:'18162b 292945 443d5d 866383 f7c5b7',dusk:'382c3e 754c46 99779c c48b9e edaa98',night:'1f1d2b 2d283c 3b3551 62424c 8e6766'},
  'super-atom-orbit':{orbit:'161b27 213045 2f4968 466887 81b2c3',dusk:'161d2b 293243 506981 6b8b9d dfd4bb',night:'111a2a 233348 3a566e 64818f 7e9aa0'}
}
// The fight's own names for its worlds. Bell Deep was never painted, so it borrows the
// nearest painting that no other fight world uses (0.23 away by eye, summed over sky, sea and glow).
const called={spark:'spark-city',lantern:'lantern-reach',bell:'super-atom-orbit',post:'spark-city'}
const own=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k)
// A lamp's colour is the paint's own colour at full strength. How strong it burns is said elsewhere.
export function lamp(hex){
  if(typeof hex!=='string'||!/^#[0-9a-f]{6}$/.test(hex))throw new RangeError('a paint is # and six letters or digits')
  const c=[1,3,5].map(k=>{const v=parseInt(hex.slice(k,k+2),16)/255;return v<=.04045?v/12.92:Math.pow(((v+.055)/1.055),2.4)}),top=max(...c)
  return Object.freeze(top?c.map(v=>v/top):[1,1,1])
}
export const same=(a,b)=>a.length===b.length&&a.every((v,k)=>abs(v-b[k])<1e-9)
const lean=c=>{const m=(c[0]+c[1]+c[2])/3;return c.map(v=>v-m)}
export const worlds=Object.freeze(Object.fromEntries(Object.entries(painted).map(([world,by])=>[world,Object.freeze(Object.fromEntries(hours.map(hour=>{
  const hex=Object.freeze(by[hour].split(' ').map(h=>'#'+h)),key=lamp(hex[4]),to=lean(key),along=h=>lean(lamp(h)).reduce((n,v,k)=>n+v*to[k],0)
  // The fill is the middle paint that leans furthest away from the key, so light and shade never share a colour.
  const fill=lamp(along(hex[2])<along(hex[3])?hex[2]:hex[3])
  return [hour,Object.freeze({world,hour,hex,key,fill,shade:lamp(hex[0])})]
})))])))
export function keyOf(world,hour='dusk'){
  const name=own(called,world)?called[world]:world
  if(!own(worlds,name)||!hours.includes(hour))throw new RangeError('no colour key for that world and hour')
  return worlds[name][hour]
}

// What a body is doing, read from its own state. The rule itself is in key/src/lib.rt.
export const acts=Object.freeze(['rest','guard','wind-up','strike','thrown'])
const place=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],unit=(a,or=[0,0,1])=>{const l=hypot(...a);return l>1e-6?a.map(v=>v/l):or}
const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2] // how bright a screen's red, green and blue look
const refuse=()=>{throw new RangeError('this fight cannot be read')}
export function doing(s,i){
  const f=s?.f?.[i];if(!f||!Number.isFinite(f.down)||!Number.isFinite(f.guard))refuse()
  if(f.out)return 0
  const hands=f.act?.live||f.step||f.seam||s.beams?.some(b=>b.by===i&&!b.done)?3:f.act||f.draw?2:f.guard>=0||f.gather?1:0
  return doingRule(min(255,max(0,Math.ceil(f.down*100-1e-6))),hands)
}
// The light plays between two bodies however many are in the fight: the one we follow and the one they face (-1 is nobody).
export function pairOf(s,hero=0){
  const n=s?.f?.length;if(!(n>1)||!Number.isInteger(hero)||hero<0||hero>=n)refuse()
  const t=s.f[hero].target;return [hero,Number.isInteger(t)&&t>=0&&t<n&&t!==hero?t:n===2?1-hero:-1]
}
// The light goes to the one with more at stake: thrown, then striking, then winding up, then guarding.
// Once the round is over and the city mends, it belongs to the winner. 0 is the one we follow, 1 the one they face, 2 nobody.
export function moment(s,hero=0){
  const pair=pairOf(s,hero),[a,b]=pair.map(i=>i<0?0:doing(s,i)),won=s.phase==='mend'?pair.findIndex(i=>i>=0&&(s.f[i].side??i)===s.winner):-1
  if(won>=0)return {whose:won,what:'rest'}
  return {whose:whoseRule(a,b),what:acts[max(a,b)]}
}

// A flash is a pair of opposite changes of a tenth of full brightness or more, the darker side under .8.
// This is the broadcast rule (WCAG 2.3.1). It answers with the most flashes found in any one second.
export function flashes(series,hz,{step=.1,dark=.8}={}){
  if(!Array.isArray(series)||!series.every(Number.isFinite)||!(hz>0)||!Number.isFinite(hz))throw new RangeError('a brightness series is finite numbers at a frame rate')
  let lo=series[0],hi=lo,way=0,worst=0;const marks=[]
  series.forEach((v,i)=>{
    lo=min(lo,v);hi=max(hi,v)
    if(way<=0&&v-lo>=step&&lo<dark){marks.push(i);way=1;hi=v}
    else if(way>=0&&hi-v>=step&&v<dark){marks.push(i);way=-1;lo=v}
  })
  for(const m of marks)worst=max(worst,marks.filter(n=>n>m-hz&&n<=m).length)
  return Math.ceil(worst/2)
}

// The biggest hits show themselves before they land: a blow at light speed, a beam on its way, a well
// about to close, held light about to burst, and the blow that could end the round. Everything else stays an
// ordinary moment, and so does a hit between two strangers.
export const LEAD=.2,LAST=12
const fallen=.34,whole=211 // the round ends when under 34% of the 211 armour cells are left (arena.mjs)
const left=f=>{let n=0;for(const c of f.armour.cells)if(c)n++;return n}
export function coming(s,hero=0){
  const pair=pairOf(s,hero),foe=i=>s.f[pairOf(s,i)[1]];let best=null;const call=(t,by,why)=>{if(t>=0&&t<=LEAD&&(!best||t<best.in))best={in:t,by,why}}
  if(s.phase!=='fight')return null
  for(const w of s.wells)if(pair.includes(w.by))call(w.born+w.life-s.time,w.by,'collapse')
  // Law: held light tears faster the more it holds beyond its squeeze, and bursts when the tear is whole.
  for(const q of s.seams??[])if(!q.gone&&q.it.s.lean.some(l=>pair.includes(l.id))){const h=q.it.s;call((1-h.strain)/seamLaws.strain(h.energy,h.holds),h.lean[0].id,'burst')}
  for(const b of s.beams)if(!b.done&&pair.includes(b.by)&&foe(b.by)){const o=foe(b.by).x,d=[0,1,2].map(k=>o[k]-b.from[k]),along=d[0]*b.dir[0]+d[1]*b.dir[1]+d[2]*b.dir[2],off=sqrt(max(0,Math.pow(d[0],2)+Math.pow(d[1],2)+Math.pow(d[2],2)-along*along));if(off<8)call((along-3.4-b.head)/C,b.by,'beam')}
  for(const i of pair){
    const f=s.f[i],o=foe(i);if(!f?.act?.live||!o)continue
    const d=[0,1,2].map(k=>o.x[k]-f.x[k]),gap=hypot(...d),shut=-[0,1,2].reduce((n,k)=>n+(o.v[k]-f.v[k])*d[k],0)/max(gap,1e-6),dash=f.step||o.step,fast=dash?max(shut,C*.86):shut
    if(fast<=1)continue;const t=(gap-REACH)/fast
    if(dash)call(t,f.i,'light step');else if(t<=LEAD&&left(o)-whole*fallen<=LAST)call(t,f.i,'last blow')
  }
  return best
}

// How long a flash is seen, and how much of it at each age. `given` is what the gate below allowed.
// Law: a whole flash is there at once and takes half a second to sink. A weakened one is no blink: it swells for an eighth of a second and sinks
// as slowly, so blows that follow each other fast keep one light going instead of a row of short ones.
export const lasts=(life,given=1)=>max(life,given<1?.7:.5)
export const seenAt=(age,life,given=1)=>age<0||age>=life?0:Math.pow((1-age/life),2)*(given<1?soft(min(1,age*8)):1)

// Everything is counted in steps of 1/120 s that people really see, not in the fight's own slowed time.
const HZ=120,FALL=7,DARK=.12,LIFT=48,RARE=300,LONG=54,FAINT=.1,BREATH=2,BIG=1000,SMALL=150,SPARK=.3,CROWD=HZ*.3,APART=HZ*1.1,RISE=.3,BREAKS=new Set(['last blow','burst','collapse'])
// Law: the key is as strong as the sun of its own world, nine tenths of it where it lands. The fill is a third of that.
// Law: the rim stands close behind the shoulder, so it draws the edge of a body and not a pool on the wall behind.
const SUN=[3.03,1.8,1.01],SET=.5,WILD=3,KEY=21.6,FILL=.28,RIM=.42,SLOW=50,SWIFT=120,LET=1/3,HOLD=60,QUIET=120
// The two bodies' own light. The first is teal, the second is ember.
export const coats=Object.freeze([Object.freeze([.17,.94,1]),Object.freeze([1,.28,.10])])
export const paintable=c=>place(c)&&c.every(v=>v>=0)&&c.some(v=>v>0)
const soft=k=>k*k*(3-2*k),lands=new Set(['hit','soak','spring','clash','burn','mirror','collapse','win','seam-burst','seam-reached'])
export function makeKey({world='spark',hour='dusk',calm=false}={}){
  let n=0,dim=1,near=false,pair=[0,1],whose=2,what='rest',held=2,since=-HOLD,joined=-9,given=1,rush=0,dark=null,climb=null,rested=-RARE,full=-APART,crowd=0,last=0,paint=keyOf(world,hour);const share=spring(.5,calm?4:9)
  let out=[] // each jump of light stays counted until one second after it is over
  const free=()=>{out=out.filter(t=>t.until+HZ>n);return out.length}
  const take=(ask,until)=>{const m=gateRule(free(),ask),got=[];for(let i=0;i<m;i++){const t={until};out.push(t);got.push(t)}return got}
  return {
    calm,get paint(){return paint},
    // The same lamps in another world: other colours, and the same count of flashes. A landing brings no fresh ones.
    move(world,hour='dusk'){paint=keyOf(world,hour)},
    get dim(){return dim},get glow(){return 1/dim},get whose(){return whose},get held(){return held},get what(){return what},get pair(){return pair},
    // One step of 1/120 s. `hero` is the body the camera follows.
    step(s,hero=0){
      n++;({whose,what}=moment(s,hero));pair=pairOf(s,hero)
      // Law: light is moved, never added. What one gains the other gives, and it stays half a second at least.
      if(whose!==held&&(what==='thrown'||n-since>=(whose===2?QUIET:HOLD))){held=whose;since=n}else if(whose===held&&held!==2)since=max(since,n-HOLD)
      const v=pair[held]>=0?hypot(...s.f[pair[held]].v):0;rush+=((v>SLOW?min(1,(v-SLOW)/(SWIFT-SLOW)):0)-rush)*.08
      share.step(held===2?.5:held===0?1:0,1/HZ)
      if(calm)return
      if(n%10===1)near=s.phase==='fight'&&(s.wells.length>0||s.seams?.length>0||pair.some(i=>i>=0&&left(s.f[i])-whole*fallen<=LAST)) // something big could come
      // Law: quiet makes loud. The light leaves in 7 steps, sooner if time is short, waits for the blow, and is whole again on the step it lands.
      const next=coming(s,hero),hit=s.events?.some(e=>lands.has(e.type)&&(!(e.by>=0)||pair.includes(e.by)||pair.includes(e.to)))
      // Law: what breaks a round, a held light or a well is led up to: the light climbs without a step back until it lands, nothing flashes on the way, and afterwards it sinks as softly.
      if(climb&&!climb.top){
        dim=1+RISE*soft(min(1,(n-climb.at)/climb.rise))
        if(hit||!next||n-climb.at>LONG){climb.top=dim;climb.let=rested=n;if(hit&&climb.took.length){joined=full=n;given=1;climb.took[0].until=n+HZ*.6}else out=out.filter(t=>t!==climb.took[0])}
      }else if(climb){const k=min(1,(n-climb.let)/LIFT);dim=climb.top+(1-climb.top)*soft(k);if(k===1)climb=null}
      else if(dark&&!dark.lift){
        dim=1-(1-DARK)*soft(min(1,(n-dark.at)/dark.fall))
        if(hit){dim=1;joined=full=n;given=1;dark.took[0].until=n;dark.took[1].until=n+HZ*.6;rested=n;dark=null}
        else if(!next||n-dark.at>LONG){dark.lift=n;dark.from=dim;dark.took[0].until=n+LIFT;out=out.filter(t=>t!==dark.took[1])}
      }else if(dark){const k=min(1,(n-dark.lift)/LIFT);dim=hit?1:dark.from+(1-dark.from)*soft(k);if(dim===1){rested=n;dark=null}}
      else if(!hit&&next&&BREAKS.has(next.why)&&next.in>=.03&&n-rested>=RARE){climb={at:n-1,rise:max(4,next.in*HZ),took:take(1,n+LONG+HZ*.6)};dim=1+RISE*soft(min(1,1/climb.rise))}
      else if(!hit&&next&&!BREAKS.has(next.why)&&next.in>=.03&&n-rested>=RARE){const took=take(2,n+LONG+LIFT);if(took.length){const fall=max(2,min(FALL,next.in*HZ*.6));dark={at:n-1,took,fall};dim=1-(1-DARK)*soft(min(1,1/fall))}}
    },
    // Where the lamps stand. `bodies` is the pair: where each is drawn, faces and which coat it wears. `eye` is the camera, `sun` is the
    // colour of the sun in this picture (red, green, blue). Five lamps at most.
    lamps(bodies,eye,sun=SUN){
      if(!place(eye)||!(bodies?.length===1||bodies?.length===2)||!bodies.every((b,i)=>place(b?.x)&&place(b?.face)&&paintable(b.coat??coats[i]))||!place(sun)||sun.some(v=>v<0))refuse()
      const out=[],strong=KEY*min(WILD,max(SET,luma(sun)))/luma(paint.key)
      bodies.forEach(({x,face,coat},i)=>{
        // Law: when the city goes dark the owner keeps three times its light. More than that would flood into glare.
        const mine=i?1-share.value:share.value,keep=strong*(1+(min(3,1/dim)-1)*max(0,mine*2-1)),to=unit(add(eye,x,-1)),f=unit(face),front=unit([0,1,2].map(k=>to[k]+f[k]*.6),f)
        let side=unit([f[2],0,-f[0]],[1,0,0]);if(side[0]*to[0]+side[2]*to[2]<0)side=side.map(v=>-v)
        // Law: the key lets go as its owner outruns the eye, or every wall they brush past would flash.
        const calmer=1-(1-LET)*rush,put=(name,at,power,color)=>{if(power>1)out.push({name,by:i,at,power,color})}
        put('key',add(add(add(x,front,2),side,1.2),[0,1,0],1.2),keep*mine*calmer,paint.key)
        put('fill',add(add(add(x,front,2),side,-2),[0,1,0],.2),keep*FILL*max(0,mine*2-1)*calmer,paint.fill)
        put('rim',add(add(x,to,-1.2),[0,1,0],2.2),keep*RIM*(.5+.5*mine),coat??coats[i])
      })
      return out
    },
    // Law: at most three jumps of light in any second, and an everyday hit is whole only 1.1 seconds after the last whole one: until then it is a dimmer one. The great ones never wait. Returns how much of a flash may be drawn.
    flash(e){
      const power=e?.power,life=e?.life??.22
      if(!Number.isFinite(power)||power<0||!Number.isFinite(life)||life<0)throw new RangeError('a flash has a power and a life')
      if(calm||dark||climb&&!climb.top)return FAINT // nothing breaks the dark, or the climb, but the blow
      if(power<SMALL){crowd*=exp(-(n-last)/CROWD);last=n;return SPARK/(1+crowd++)} // Law: small sparks share what light there is. A lone one keeps all of it, and a storm of them is not one big flash
      if(n-joined<=BREATH)return given
      if(!take(power>=BIG?1:near?3:0,n+life*HZ).length)return FAINT
      joined=n;given=power>=BIG||n-full>=APART?1:SPARK;if(given===1)full=n;return given
    }
  }
}

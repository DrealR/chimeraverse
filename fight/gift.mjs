// One act starts another: giving light, mending armour, taking a hit for somebody.
//
// Units are joules, kilograms, metres and seconds. share.mjs moves the light and carries
// the plates. This file decides who helps whom, what it cost them, and who saw it. Every
// function returns new objects and changes nothing it was given. `back` is the joules that
// went home to the Super Atom, so bodies + motes + back never grows.
//
// Rule: every line under `laws`. Nothing here is dense detail for the eye, so there is no
// Mass in this file. A picture can read acts (who, whom, cost, gen) and rings (who, when).
//
// An act rings in the one it helped and in those who saw it, as hard as it cost the giver.
// What rings in you can make you help the next one. An act that cost nothing rings in nobody.
import {FULL,INTAKE,LINK,FAR,HOLD,laws as shared,idOf,choose,breathe,give,mend,spill,bond,grow,fade,steer,shake} from './share.mjs'
import {wear,price,SHELL,BITE,SORE,MASS} from './arena.mjs'
import {C,velocity} from './clash.mjs'
import {makeGrid,strike,materialOf,count} from './law.mjs'
import {dice,hash} from './build.mjs'
import {word} from './gift-rattle/laws.mjs'
const {min,max,hypot,exp}=Math
export const NOTICE=.2,DASH=.86*C             // s before anybody can answer a swing they saw, m/s of the arena's own step
export const RING=12,OPEN=5                   // s an act can ring in somebody, how readily people answer (measured: one act starts one act near 9, and near 6 in a fight)
export const CROWD=1000,KEPT=600              // bodies at once, acts remembered
const ARM=30,HANDS=8,LONG=8,BESIDE=2,RINGS=40000,FRIENDS=4000 // m a hand carries, plates at once, s one act may take, m in front of a friend
const CUT=.022                                // the part of a blow that bites armour, the arena's own
const PLATE=wear().cell,KILOS=MASS/count(wear())
// Heat to weld one plate on again: a skin a tenth of a millimetre deep, all around, brought to melting.
// Handbook figures, rounded: J/kg K, K to go, J/kg to melt. Glass softens and has no melting step.
const SKIN=1e-4,HEAT={1:[840,800,0],4:[380,930,205e3],5:[490,1500,247e3]}

export const laws=Object.freeze({
  // How much of an act rings in somebody who only saw it, by metres. The one who was helped gets all of it.
  near:metres=>144/(144+metres*metres),
  // What is still ringing after so many seconds.
  wane:seconds=>Math.pow(Math.max(0,1-seconds/12),2),
  // The chance that what rings in you makes you act, if you can: how open people are, your own share of the steering, the dose.
  answer:(open,own,dose)=>1-Math.exp(-open*own*dose),
  // What to give so that both end level, when only the part `keep` arrives.
  level:(mine,yours,keep)=>mine>yours?(mine-yours)/(1+keep):0,
  // What an act cost, as a part of all the giver stood with.
  cost:(before,after)=>before>0?Math.min(1,Math.max(0,(before-after)/before)):0,
  // Heat for one plate: skin, density, warming and melting.
  weld:(cell,skin,density,warm,kelvin,melt)=>6*cell*cell*skin*density*(warm*kelvin+melt),
  // How many acts there are in the end for each one that starts alone, when every act starts R others.
  total:R=>R<1?1/(1-R):Infinity,
  // The chance that a chain ends by itself: the least q with q = e^(R(q-1)).
  dies:R=>{let q=0;for(let n=0;n<600;n++)q=Math.exp(R*(q-1));return q}
})
export const says=Object.freeze({
  near:'Up close you see all that it cost. Twelve metres away it is half as strong.',
  wane:'What you saw stays with you for twelve seconds, and most of it goes in the first few.',
  answer:'The more it cost them, the more likely you are to do the next one.',
  level:'You give until the two of you stand level. Then there is nothing left to even out.',
  cost:'A small gift from somebody with little rings as hard as a big one from somebody with a lot.',
  weld:'A plate goes back on with heat, and the one who mends it pays for the heat.',
  total:'When each act starts nine tenths of another, one act becomes ten. At one there is no last act.',
  dies:'Under one every chain ends. Over one some never do, until there is nothing left to even out.'
})

// ---- small checks at the door
const num=(n,what,low=0,high=1e12)=>{if(typeof n!=='number'||!(n>=low&&n<=high))throw new RangeError(what+' must be a number in range');return n}
const three=(v,what)=>{if(!Array.isArray(v)||v.length!==3)throw new TypeError(what+' needs three numbers');for(const n of v)num(n,what,-1e12);return v}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],gap=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const unit=a=>{const l=hypot(a[0],a[1],a[2]);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,0,1]}
const ways=f=>{const a=unit(f??[0,0,1]);return [a,[a[2],0,-a[0]]]} // ahead, and to the side, as the arena has them
function roll(bodies){ // everybody by name, once
  if(!Array.isArray(bodies)||bodies.length>CROWD)throw new RangeError('too many bodies at once')
  const at=new Map();bodies.forEach((b,k)=>{const id=idOf(b);if(at.has(id))throw new TypeError('two bodies with one name');num(b.charge,'charge');three(b.x,'place');at.set(id,k)});return at
}
const nameOf=id=>typeof id==='string'?id:idOf({id}) // body 0 is called #0, and both mean the same one
const place=(at,id)=>{const k=at.get(nameOf(id));if(k===undefined)throw new RangeError('nobody here has that name');return k}

// ---- what somebody stands with
export const weldOf=id=>{const [warm,kelvin,melt]=HEAT[id]??HEAT[4];return laws.weld(PLATE,SKIN,materialOf(HEAT[id]?id:4).density,warm,kelvin,melt)}
const WELD=[0,1,2,3,4,5,6,7].map(id=>id?weldOf(id):0)
export const LEAST=WELD[4]                    // one bronze plate: a difference smaller than this moves nobody
const worn=g=>{let n=0;if(g)for(const id of g.cells)n+=WELD[id&7];return n}
// Light and plates in joules. Light on loan still belongs to the one who lent it.
export function standing(b,pacts=[]){
  const id=idOf(b);let n=b.charge+worn(b.armour)
  for(const k of pacts){if(k.borrower===id)n-=k.owed;if(k.lender===id)n+=k.owed}
  return n
}

// ---- a blow, and where a plate belongs
const copy=g=>{const n=makeGrid(g.X,g.Y,g.Z,g.cell);n.cells.set(g.cells);return n}
// What a blow does to a body: some light falls out, plates come loose where it struck, and it pushes.
export function land(b,{joules,from,push=[0,0,0]},r){
  num(joules,'joules');three(from,'place');three(push,'push')
  const lost=spill(b,joules);let body=lost.body
  if(b.armour){
    const [w,h,d]=SHELL,g=b.armour,a=unit(add(from,b.x,-1)),[face,side]=ways(b.face),px=3-(a[0]*side[0]+a[2]*side[2])*3,py=6.5+a[1]*5+(r()-.5)*5,pz=a[0]*face[0]+a[1]*face[1]+a[2]*face[2]>0?d-1:0
    let at=null,best=1e9;for(let y=0;y<h;y++)for(let z=0;z<d;z++)for(let x=0;x<w;x++)if(g.get(x,y,z)){const q=hypot(x-px,y-py,(z-pz)*1.5);if(q<best){best=q;at={x,y,z}}}
    if(at){
      const broke=strike(g,{...at,energy:BITE*(1-exp(-joules*CUT/BITE))*max(.06,1-(b.sore??0)/SORE)}),armour=copy(g),chips=[...b.chips??[]]
      for(const c of broke){armour.set(c.x,c.y,c.z,0);chips.push({x:add(b.x,a,.8),v:[...b.v??[0,0,0]],id:c.id&7,cell:{x:c.x,y:c.y,z:c.z},age:0})}
      body={...body,armour,chips};if(b.sore!==undefined)body.sore=b.sore+broke.length
    }
  }
  if(push.some(v=>v)){const p=add(b.p,push);body={...body,p,v:velocity({mass:b.mass,p})}}
  return {body,mote:lost.mote}
}
// Where a plate belongs on somebody, now. The arena lays its plates out the same way.
export function homeOf(b,c){const [w,,d]=SHELL,[face,side]=ways(b.face);return add(add(add(b.x,side,(c.x-(w-1)/2)*.24),[0,1,0],(c.y-6)*.24),face,(c.z-(d-1)/2)*.24)}

// ---- the circle: what has been done, and what still rings
export function circle({seed=1,open=OPEN,watch=1}={}){
  if(!Number.isSafeInteger(seed))throw new TypeError('a whole number for a seed')
  return {seed,open:num(open,'open',0,1e6),watch:num(watch,'watch',0,1e3),tick:0,time:0,next:0,acts:[],rings:[],hands:[],bonds:[],pacts:[],back:0,healed:0}
}
// Something from outside rings in somebody: a viewer's gift, a story, a memory.
export function ring(w,id,dose){return {...w,rings:[...w.rings,{who:idOf({id}),act:null,dose:num(dose,'dose',0,1e3),at:w.time,why:null}]}}
const own=b=>num(b.open??1,'open',0,1e6)
const bondOf=(w,a,b)=>{const t=w.bonds.find(t=>t.pair.includes(a)&&t.pair.includes(b));return t?fresh(w,t):null}
const fresh=(w,t)=>{const {seen,...o}=t;return w.time>seen?fade(o,w.time-seen):o} // a bond is faded when it is looked at, which comes to the same
const holds=(w,id)=>w.bonds.filter(t=>t.pair.includes(id)).map(t=>fresh(w,t))
// The Wizard's share of somebody's steering.
export function grip(w,id){const k=w.pacts.find(k=>k.borrower===id);return k?steer(k,[0,0,0],[0,0,0],holds(w,id)).grip:0}

// ---- who to help, and how
// The one in reach who stands lowest and can take something, by the way that leaves them with most.
// A blow in the air comes first, when there is still time to get there.
export function help(w,bodies,id,{act=null,to=null,blows=[],at=roll(bodies),stand=null}={}){
  id=nameOf(id);if(to!==null)to=nameOf(to)
  const k=place(at,id),me=bodies[k],high=j=>stand?stand(j):standing(bodies[j],w.pacts),mine=high(k),none=why=>({plan:null,why})
  if(me.inside||w.hands.some(h=>h.by===id))return none('busy')
  for(const [n,b] of blows.entries())if((!act||act==='shield')&&!b.taken&&b.to!==id&&(to===null||b.to===to)&&at.has(b.to)){
    const j=at.get(b.to),way=gap(me.x,bodies[j].x)
    if(way<=FAR&&w.time>=b.since+NOTICE+gap(me.x,b.from)/C&&w.time+way/DASH<=b.lands&&me.charge>=price.step&&mine>high(j))return {plan:{act:'shield',by:id,to:b.to,blow:n,there:w.time+way/DASH,urgent:true},why:null}
  }
  const low=[];let lower=0
  for(let j=0;j<bodies.length;j++)if(j!==k&&(to===null||idOf(bodies[j])===to)){const n=high(j);if(mine-n<=2*LEAST)continue;lower++;if(gap(me.x,bodies[j].x)<=LINK)low.push([n,j])}
  if(!lower)return none('level');if(!(me.charge>LEAST&&mine>0))return none('spent');if(!low.length)return none('far')
  for(const [n,j] of low.sort((a,b)=>a[0]-b[0]||a[1]-b[1])){
    const b=bodies[j],you=idOf(b);if(b.shut)continue
    const t=bondOf(w,id,you),keep=shared.arrive(t?.r??0),light=act&&act!=='give'?0:keep*min(laws.level(mine,n,keep),me.charge,max(0,(b.cap??FULL)-b.charge)/keep)
    let plates=0;if(!act||act==='mend')for(const c of b.chips??[])if(!c.held&&gap(me.x,c.x)<=ARM)plates+=WELD[c.id&7]
    plates=min(plates,laws.level(mine,n,1),me.charge)
    if(max(light,plates)>=LEAST)return {plan:{act:light>=plates?'give':'mend',by:id,to:you,urgent:false},why:null}
  }
  return none('full')
}

// ---- one step of it, in a workshop of its own that nobody outside can see
function shop(w,bodies,blows=[],sees=()=>true){
  const s={...w,acts:[...w.acts],rings:w.rings,hands:[...w.hands],pacts:w.pacts,bonds:w.bonds},l=[...bodies],at=roll(l),news=[],motes=[],high=new Array(l.length).fill(NaN)
  const stand=k=>high[k]===high[k]?high[k]:high[k]=standing(l[k],s.pacts),put=(k,b)=>{l[k]=b;high[k]=NaN}
  const find=n=>{let a=0,b=s.acts.length-1;while(n!==null&&a<=b){const k=(a+b)>>1,m=s.acts[k].n;if(m===n)return k;if(m<n)a=k+1;else b=k-1}return -1},edit=(n,f)=>{const k=find(n);if(k>=0)s.acts[k]={...s.acts[k],...f(s.acts[k])}}
  const end=(n,why)=>edit(n,a=>({ends:{...a.ends,[why]:(a.ends[why]??0)+1}}))
  function begin(act,by,to,from){ // a new act, and the one it answers
    const k=find(from),up=k<0?null:s.acts[k],n=s.next++
    s.acts.push({n,act,by,to,at:s.time,ended:null,done:false,from:up?from:null,gen:up?up.gen+1:0,root:up?up.root:n,kids:0,rung:0,ends:{},spent:0,gain:0,cost:0,x:[...l[at.get(by)].x]})
    while(s.acts.length>KEPT)s.acts.shift();return n
  }
  function tellAll(n){ // the one who was helped, and everyone who saw it, when the light gets to them
    const k=find(n);if(k<0)return;const a=s.acts[k],g=at.get(a.by);if(g===undefined||!(a.cost>0))return
    const rings=[];for(let j=0;j<l.length;j++){if(j===g)continue;const id=idOf(l[j]),far=gap(l[g].x,l[j].x),friend=id===a.to;if(!friend&&(far>FAR||!sees(l[j],l[g])))continue
      const dose=a.cost*(friend?1:s.watch*laws.near(far));if(dose>0)rings.push({who:id,act:n,dose,at:s.time+far/C,why:null})}
    s.rings=s.rings.concat(rings);while(s.rings.length>RINGS){const old=s.rings.shift();end(old.act,'faded')}
    s.acts[k]={...a,rung:rings.length}
  }
  function start(plan,from=null){
    const n=begin(plan.act,plan.by,plan.to,from),k=at.get(plan.by),h={n,act:plan.act,by:plan.by,to:plan.to,from,had:stand(k),spent:0,gain:0,until:s.time+LONG}
    if(plan.act==='shield'){q.blows[plan.blow]={...q.blows[plan.blow],to:plan.by,taken:plan.to};put(k,{...l[k],charge:l[k].charge-price.step});s.back+=price.step;h.spent=price.step;h.there=plan.there;h.until=Infinity}
    s.hands.push(h);news.push({type:'start',n,act:plan.act,by:plan.by,to:plan.to})
  }
  function friends(h,worth){ // a deed makes two people friends, if both have a mind of their own here
    const a=l[at.get(h.by)],b=l[at.get(h.to)];if(!a||!b||!(own(a)>0&&own(b)>0)||a.shut||b.shut)return
    let t=bondOf(s,h.by,h.to);if(!t)t=bond(choose(a,'bond',b),choose(b,'bond',a)).bond;if(!t)return
    s.bonds=[...s.bonds.filter(o=>!(o.pair.includes(h.by)&&o.pair.includes(h.to))),{...grow(t,{by:h.by,to:h.to,worth:min(1,worth)}),seen:s.time}].slice(-FRIENDS)
    for(const k of s.pacts)if((k.borrower===h.to||k.borrower===h.by)&&at.has(k.lender)){ // and enough friends can break a loan
      const i=at.get(k.borrower),j=at.get(k.lender),r=shake(k,l[j],choose(l[i],'shake',l[j]),holds(s,k.borrower));if(!r.ok)continue
      put(i,plain(r.borrower,l[i]));put(j,r.lender);s.back+=r.back;s.pacts=s.pacts.filter(o=>o!==k);news.push({type:'freed',who:k.borrower,from:k.lender,left:k.owed-r.paid})
    }
  }
  function finish(h){
    s.hands=s.hands.filter(o=>o!==h);loosen(h)
    if(!(h.spent>0)){ // nothing came of it, so it never was an act
      s.acts=s.acts.filter(a=>a.n!==h.n);end(h.from,'missed');return
    }
    const cost=laws.cost(h.had,h.had-h.spent);edit(h.n,()=>({done:true,ended:s.time,spent:h.spent,gain:h.gain,cost}))
    end(h.from,'answered');edit(h.from,a=>({kids:a.kids+1}));friends(h,h.act==='mend'?.05*(h.set??0):h.gain/FULL);tellAll(h.n);news.push({type:'done',n:h.n,act:h.act,by:h.by,to:h.to,spent:h.spent,gain:h.gain,cost})
  }
  function loosen(h){const k=at.get(h.to);if(h.act==='mend'&&k!==undefined&&l[k].chips?.some(c=>c.held===h.by))put(k,{...l[k],chips:l[k].chips.map(c=>{if(c.held!==h.by)return c;const {held,...o}=c;return o})})}
  const q={s,l,at,blows:[...blows],news,motes,stand,put,find,edit,end,begin,tellAll,start,finish};return q
}
const plain=(n,was)=>{const {will,...o}=n;return was.will===undefined?o:{...o,will:was.will}} // a yes is said once, and not left lying about

function pour(q,h){ // light, as fast as they can drink, until both stand level
  const i=q.at.get(h.by),j=q.at.get(h.to);if(i===undefined||j===undefined)return true
  const a=q.l[i],b=q.l[j],t=bondOf(q.s,h.by,h.to),x=min(laws.level(q.stand(i),q.stand(j),shared.arrive(t?.r??0)),h.had-h.spent);if(b.shut||x<1||a.charge<1||(b.cap??FULL)-b.charge<1||gap(a.x,b.x)>LINK)return true
  const r=give(choose(a,'give',b),b,x,t);if(!r.ok)return false
  q.put(i,plain(r.from,a));q.put(j,r.to);q.s.back+=r.back;h.spent+=r.sent;h.gain+=r.arrived;return false
}
function carry(q,h,dt){ // plates, eight at a time, each to the place it broke from
  const i=q.at.get(h.by),j=q.at.get(h.to);if(i===undefined||j===undefined||q.l[j].shut)return true
  let me=q.l[i],you=q.l[j],armour=null,busy=0;const had=me.charge,left=[],room=laws.level(q.stand(i),q.stand(j),1);let owed=0
  for(const c of you.chips??[])if(c.held===h.by){busy++;owed+=WELD[c.id&7]}
  for(const c of you.chips??[]){
    const heat=WELD[c.id&7];let mineNow=c.held===h.by
    if(!mineNow&&!c.held&&busy<HANDS&&owed+heat<=min(room,me.charge)&&gap(me.x,c.x)<=ARM){mineNow=true;busy++;owed+=heat}
    if(!mineNow){left.push(c);continue}
    const r=mend(choose(me,'mend'),{x:c.x,v:c.v,kilos:KILOS,home:homeOf(you,c.cell),mat:c.id&7,cell:PLATE,of:h.to},dt,you)
    if(!r.ok||(r.set&&r.who.charge<heat)){busy--;const {held,...o}=c;left.push(o);continue}
    me=plain(r.who,me);q.s.back+=r.back;q.s.healed+=r.healed
    if(!r.set){left.push({...c,x:r.piece.x,v:r.piece.v,held:h.by,still:false});continue}
    me={...me,charge:me.charge-heat};q.s.back+=heat;h.gain+=heat;h.set=(h.set??0)+1;busy--;armour??=copy(you.armour);armour.set(c.cell.x,c.cell.y,c.cell.z,c.id&7)
  }
  h.spent+=had-me.charge;q.put(i,me);q.put(j,{...you,chips:left,...(armour?{armour}:{})});return busy===0
}
function strikeAll(q){ // blows that land now, on whoever is there
  const on=[]
  for(const [n,b] of q.blows.entries()){
    if(b.lands>q.s.time){on.push(b);continue}
    const k=q.at.get(b.to);if(k===undefined)continue
    const toss=()=>dice(hash(n,q.s.tick,q.s.seed)*4294967296),was=q.stand(k),r=land(q.l[k],b,toss()),h=b.taken&&q.s.hands.find(h=>h.act==='shield'&&h.by===b.to)
    if(h){const f=q.at.get(b.taken);if(f!==undefined)h.gain=q.stand(f)-standing(land(q.l[f],b,toss()).body,q.s.pacts)} // what the friend would have lost
    q.put(k,r.body);if(r.mote)q.motes.push(r.mote);q.news.push({type:'land',to:b.to,joules:b.joules});if(h){h.spent+=was-q.stand(k);q.finish(h)}
  }
  q.blows=on
}
function listen(q,dt){ // everything that rings gets its chance
  const {s}=q,r=dice(hash(s.tick,7,s.seed)*4294967296),stay=[],before=s.rings,danger=q.blows.some(b=>!b.taken);s.rings=[]
  for(const g of before){
    const k=q.at.get(g.who);if(k===undefined){q.end(g.act,'gone');continue}
    const age=s.time-g.at;if(age<=0){stay.push(g);continue}
    const open=s.open*own(q.l[k]),ask=()=>help(s,q.l,g.who,{blows:q.blows,at:q.at,stand:q.stand}),u=r();let why=g.why
    let here=null;if(danger&&open>0){here=ask();if(!here.plan?.urgent)here=null}
    const dose=open*g.dose*(laws.wane(max(0,age-dt))-(here?0:laws.wane(age)))
    if(u<dose&&u<laws.answer(1,1,dose)){ // the chance is never more than the dose, so most rings need no exp
      const h=here??ask();why=h.why
      if(h.plan){if(u<laws.answer(1,1-grip(s,g.who),dose)){q.start(h.plan,g.act);continue}why='held'}
    }
    if(here||age>=RING){q.end(g.act,why??'faded');continue}
    stay.push(why===g.why?g:{...g,why})
  }
  s.rings=stay.concat(s.rings)
}
const checked=blows=>{if(!Array.isArray(blows)||blows.length>CROWD)throw new RangeError('too many blows at once');for(const b of blows){idOf({id:b.to[0]==='#'?+b.to.slice(1):b.to});num(b.joules,'joules');three(b.from,'place');num(b.since,'time');num(b.lands,'time');if(b.push)three(b.push,'push')}return blows}
const done=q=>({w:q.s,bodies:q.l,blows:q.blows,motes:q.motes,news:q.news})
// One step for everybody. blows: [{to, joules, from, since, lands, push?}], and the ones still in the air come back.
export function step(w,bodies,dt,{blows=[],sees}={}){
  num(dt,'time',1e-6,.1);checked(blows);const q=shop({...w,tick:w.tick+1,time:w.time+dt},bodies.map(b=>b.sip===undefined?b:breathe(b,dt)),blows,sees)
  for(const old of w.hands){const h={...old};q.s.hands[q.s.hands.indexOf(old)]=h
    if(h.act==='shield'){const i=q.at.get(h.by),f=q.at.get(h.to);if(i===undefined){q.finish(h);continue}
      if(h.there<=q.s.time&&f!==undefined&&!h.stood){const b=q.blows.find(b=>b.taken===h.to&&b.to===h.by);if(b)q.put(i,{...q.l[i],x:add(q.l[f].x,unit(add(b.from,q.l[f].x,-1)),BESIDE)});h.stood=true}
      if(!q.blows.some(b=>b.taken&&b.to===h.by))q.finish(h);continue}
    if((h.act==='give'?pour(q,h):carry(q,h,dt))||q.s.time>=h.until)q.finish(h)
  }
  strikeAll(q);listen(q,dt);return done(q)
}

// ---- somebody's own choice
const loudest=(w,id)=>{let best=null,most=0;for(const g of w.rings)if(g.who===id&&g.act!==null&&w.time>=g.at){const n=g.dose*laws.wane(w.time-g.at);if(n>most){most=n;best=g}}return best}
const answers=(q,id)=>{const g=loudest(q.s,id);if(g)q.s.rings=q.s.rings.filter(o=>o!==g);return g?.act??null}
// Somebody helps because they chose to. It starts a chain, or carries on the one that rings loudest in them.
export function offer(w,bodies,id,{act=null,to=null,blows=[]}={}){
  if(act!==null&&!['give','mend','shield'].includes(act))throw new TypeError('no such act')
  id=nameOf(id);const q=shop(w,bodies,checked(blows)),h=help(q.s,q.l,id,{act,to,blows,at:q.at});if(!h.plan)return {ok:false,why:h.why,w,bodies,blows}
  q.start(h.plan,answers(q,id));return {ok:true,why:null,...done(q)}
}
// An act that was made somewhere else, by a player's own hand or by the fight. It only has to be told.
export function tell(w,bodies,{act,by,to,cost},{sees}={}){
  if(!['give','mend','shield'].includes(act))throw new TypeError('no such act');num(cost,'cost',0,1)
  by=nameOf(by);to=nameOf(to);const q=shop(w,bodies,[],sees);place(q.at,by);place(q.at,to);if(by===to)throw new TypeError('an act needs two')
  const from=answers(q,by),n=q.begin(act,by,to,from);q.edit(n,()=>({done:true,ended:q.s.time,cost}));q.end(from,'answered');q.edit(from,a=>({kids:a.kids+1}));q.tellAll(n);return done(q)
}
// The number to show. R is how many acts one act starts, over those that have rung out. Null means it is too soon to say.
// A chain that is over always comes to a little under one: every act in it but the first was started by another.
// To see it spread, ask about the last while: `since` leaves out acts that began before then.
export function tally(w,{since=-1}={}){
  num(since,'since',-1);const t={acts:0,over:0,kids:0,R:null,longest:0,most:0,ends:{},cost:0,spent:0,gain:0},family=new Map()
  for(const a of w.acts){
    if(a.at<since)continue
    let rang=0;for(const why in a.ends){rang+=a.ends[why];t.ends[why]=(t.ends[why]??0)+a.ends[why]}
    t.acts++;t.spent+=a.spent;t.gain+=a.gain;t.cost+=a.cost;t.longest=max(t.longest,a.gen);const n=(family.get(a.root)??0)+1;family.set(a.root,n);t.most=max(t.most,n)
    if(a.done&&rang===a.rung){t.over++;t.kids+=a.kids}
  }
  if(t.over)t.R=t.kids/t.over;if(t.acts)t.cost/=t.acts;return t
}
// What may be said about that number, by the rule in gift-rattle: 0 to 3, and the words for it.
export const WORDS=Object.freeze(['it is too soon to say','it is dying out','one act starts about one','it is spreading'])
export function told({kids,over}){
  for(const n of [kids,over])if(!Number.isSafeInteger(n)||n<0)throw new RangeError('two whole numbers are needed')
  const k=over>128?128/over:1;return word(min(255,Math.round(kids*k)),min(128,over)) // half a byte for one side leaves room to see the other grow past it
}

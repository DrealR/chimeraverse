// Shared energy: giving, joining, lending and mending between Chimeras.
//
// Units are joules, kilograms, metres and seconds. `p` is momentum in kg m/s.
// Every function returns new objects and changes nothing it was given. `back` is
// the joules that went home to the Super Atom in this act, and below zero it is
// what the Super Atom lent. So bodies + lights + back never changes.
//
// Rule: every line under `laws`. Nothing here is dense detail for the eye, so there
// is no Mass in this file. The picture and the sound read r, share, drive and spin.
//
// A yes is a body's own `will`, said with choose() and heard only from its own mind.
// Without it nobody gives, swaps, joins or borrows. A fight's knock is the one
// exception, and what it spills falls into the world, never into the striker.
import {C,energyOf,velocity,body as moving} from './clash.mjs'
import {materialOf} from './law.mjs'
import {BEAT} from './sound.mjs'
import * as clocks from './beat.mjs'
const {min,max,abs,hypot,sqrt,exp,cos,sin,PI,floor}=Math
export const FULL=4e7,TOUCH=4.6                 // the arena's own: a full charge, an arm's length
export const INTAKE=1.2e7,LINK=60,FAR=240       // J a body can take in each second, m a gift reaches, m a tag reaches
export const SMALL=8e4,SEATS=5000,MOST=1.6e8    // J a viewer holds, givers in one light, J one light can hold
export const HOLD=12,FADE=900,SLOW=.04,EAGER=.25 // the most a bond can hold, s it fades over, growth a second, growth in hand at the start
const SIP=INTAKE/4,TAG=6e3,NEAR=12,ARM=30,G=9.8*1.7,LIFT=300,HEAL=.35,WARM=800,MANY=8
const ACTS=['give','ask','tag','bond','merge','pact','call','repay','shake','mend']

export const laws=Object.freeze({
  // What arrives: the part in step comes whole, and half of the rest is thrown the wrong way.
  arrive:r=>(1+r*r)/2,
  // Kuramoto's r for two notes that pull on each other with strength `hold` while each one wanders.
  lock:(hold,slip)=>{let x=0,y=0;const k=hold/2;for(let n=30;n>0;n--){const u=n+k*x,v=k*y-slip,d=u*u+v*v;x=k*u/d;y=-k*v/d}return Math.hypot(x,y)},
  // How far two notes are, in semitones, from the nearest simple interval.
  slip:(a,b)=>{const s=Math.log2(Math.max(a,b)/Math.min(a,b)),o=s-Math.floor(s);return 12*Math.min(...[1,6/5,5/4,4/3,3/2,8/5,5/3,2].map(t=>Math.abs(o-Math.log2(t))))},
  // What one friend holds you with, once the rub between the notes is taken off.
  tie:(hold,slip)=>hold/Math.hypot(1,slip),
  // How hard a lender holds you: four for a full charge still owed.
  hand:owed=>owed/1e7,
  // His share of your steering, against your friends and your own will of two.
  grip:(hand,ties)=>hand/(hand+ties+2),
  // The part of a charge that a blow shakes loose. Never more than a fifth.
  knock:joules=>.2*(1-Math.exp(-joules/1e7))
})
export const says=Object.freeze({
  arrive:'Between strangers half of a gift is lost on the way. Between close friends almost all of it lands.',
  lock:'A bond is two notes finding one beat. It gets closer and closer to perfect and never arrives.',
  slip:'Notes that sit well together are easier to hold. Notes that rub can hold too, with more care.',
  tie:'What a friend holds you with is what you have done for each other.',
  hand:'The more you owe him, the harder he holds you.',
  grip:'He steers you by his share of all that holds you. Your own will is always part of it.',
  knock:'A hard blow shakes some light loose. It falls into the world and not into the hand that struck.'
})

// ---- small checks at the door
const num=(n,what,low=0,high=1e12)=>{if(typeof n!=='number'||!(n>=low&&n<=high))throw new RangeError(what+' must be a number in range');return n}
const three=(v,what)=>{if(!Array.isArray(v)||v.length!==3)throw new TypeError(what+' needs three numbers');for(const n of v)num(n,what,-1e12);return v}
const word=/^[\p{L}\p{N}][\p{L}\p{N} _.-]{0,39}$/u
function strict(id){
  if(Number.isSafeInteger(id)&&id>=0)return '#'+id // the arena's fighter 0 is #0, so no viewer's name can pass for it
  if(typeof id==='string'&&word.test(id)&&!(id in {}))return id
  throw new TypeError('a name of 1 to 40 letters, or a fighter number')
}
const named=v=>{if(typeof v!=='string')return strict(v);const l=v.split('+');if(l.length>MANY)throw new TypeError('too many names');for(const n of l)if(!/^#\d{1,15}$/.test(n))strict(n);return v}
export function idOf(b){if(!b||typeof b!=='object')throw new TypeError('a body is needed');return b.inside?b.inside.map(idOf).join('+'):strict(b.id??b.i)}
const leaves=b=>b.inside?b.inside.flatMap(leaves):[b],size=b=>leaves(b).length
const capOf=b=>num(b.cap??FULL,'cap',1),sipOf=b=>num(b.sip??SIP*size(b),'sip')
const account=b=>{const id=idOf(b);num(b.charge,'charge');capOf(b);return id}
const solid=b=>{const id=account(b);num(b.mass,'mass',1e-6);three(b.p,'momentum');three(b.x,'place');return id}
const room=b=>max(0,capOf(b)-b.charge),mouth=b=>{const n=min(room(b),sipOf(b));return n>1e-3?n:0} // under a thousandth of a joule is full
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const apart=(a,b)=>a.x&&b.x?len(sub(three(a.x,'place'),three(b.x,'place'))):Infinity
const no=(why,same={})=>({ok:false,why,back:0,...same})

// ---- a yes
// One mind speaks for one body. In a joined body each one inside speaks alone (`who`).
export function choose(b,act,other=null,who=b){
  if(!ACTS.includes(act))throw new TypeError('no such act')
  const by=typeof who==='string'?named(who):idOf(who),said={by,act,with:other===null?null:idOf(other)}
  return {...b,will:b.inside?[...[b.will??[]].flat().filter(w=>w.by!==by),said]:[said]}
}
function chose(b,act,other=null){
  const said=[b.will??[]].flat()
  return leaves(b).every(l=>{const id=idOf(l);return said.some(w=>w?.by===id&&w.act===act&&(other===null||w.with===other))})
}
// A body can take in only so much each second. Call once a step for each body.
export const breathe=(b,dt)=>{const n=size(b);return {...b,sip:min(SIP*n,sipOf(b)+INTAKE*n*num(dt,'time',0,1e6))}}

// ---- the bond: free on both sides, slow, and nobody's to own
// Rule: one bond, two readings. `r` is how much of a gift arrives, and grows with deeds and time. `pull` is how strongly two bodies
// draw each other into step, and grows only with work both have matched. Its sums are in beat.mjs. Either one ends both.
const tied=t=>Object.freeze({...t,r:laws.lock(t.hold,t.slip)}),worked=(t,work)=>Object.freeze({...t,work:Object.freeze({pots:Object.freeze([...work.pots]),shared:work.shared})})
const notes=b=>b.notes??(b.note==null?[]:[b.note])
function rub(a,b){let least=Infinity;for(const x of notes(a))for(const y of notes(b))least=min(least,laws.slip(num(x,'note',1,1e5),num(y,'note',1,1e5)));return least===Infinity?0:least}
export function bond(a,b){
  const m=idOf(a),n=idOf(b);if(m===n)return no('a bond needs two',{bond:null})
  if(!chose(a,'bond',n)||!chose(b,'bond',m)||a.shut||b.shut)return no('a bond needs a yes from both',{bond:null})
  return {ok:true,back:0,bond:worked(tied({pair:Object.freeze([m,n].sort()),hold:0,slip:rub(a,b),fresh:EAGER}),clocks.bond())}
}
const within=(t,m,n)=>m!==n&&t.pair.includes(m)&&t.pair.includes(n)
const rOf=(t,m,n)=>{if(!t)return 0;if(!within(t,m,n))throw new RangeError('that bond is between two others');return num(t.r,'r',0,1)}
// A deed makes a bond hold harder, up to the little it can grow each second.
export function grow(t,deed){
  if(!t||!deed)return t
  if(!within(t,named(deed.by),named(deed.to)))throw new RangeError('that deed was between two others')
  const rise=min(t.fresh,num(deed.worth,'worth',0,1));return tied({...t,hold:min(HOLD,t.hold+rise),fresh:t.fresh-rise})
}
// Work one of them did for the two: joules spent, less what somebody still holds. It waits until the other has matched it.
export function match(t,{by,joules,kept=0}){
  if(!t)return t
  const i=t.pair.indexOf(named(by));if(i<0)throw new RangeError('that work was done by somebody else');const w={pots:[...t.work.pots],shared:t.work.shared};clocks.work(w,i,joules,kept);return worked(t,w)
}
// How strongly their clocks pull into step, 0 to 1. Without a bond there is none.
export const pull=t=>t?clocks.we(t.work):0
// Left alone, a bond loses about two thirds of its hold, and of what was matched, in fifteen minutes.
export function fade(t,dt){
  if(!t)return t
  const k=exp(-num(dt,'time',0,1e6)/FADE);return worked(tied({...t,hold:t.hold*k,fresh:min(.5,t.fresh+SLOW*dt)}),{pots:t.work.pots.map(v=>v*k),shared:t.work.shared*k})
}
// Either one can go, at any time, at no price, without asking.
export function leave(t,who){if(!t.pair.includes(typeof who==='string'?named(who):idOf(who)))throw new RangeError('only the two in it can leave');return null}
// An answer counts when it comes from the other one, on the beat, within four beats.
export function answer(called,answered){
  const by=named(answered.by),to=named(called.by),gap=num(answered.at,'time')-num(called.at,'time');if(by===to||gap<.1||gap>BEAT*4.2)return null
  const on=Math.pow(max(0,cos(2*PI*gap/BEAT)),4);return on>1e-3?{act:'answer',by,to,worth:.1*on}:null
}

// ---- lend me your light
// The Super Atom takes the light back from one and lends it to the other, so the push
// of a real beam is left out here. The giver has less by all that was sent.
export function give(from,to,joules,t=null){
  const a=account(from),b=account(to);num(joules,'joules');const same={from,to,sent:0,arrived:0,deed:null}
  if(a===b)return no('a gift needs two',same)
  if(!chose(from,'give',b))return no('the giver has not offered',same)
  if(to.shut)return no('they would rather not take it',same)
  if(!(apart(from,to)<=LINK))return no('too far for a hand, so send it through a shared light',same)
  const r=rOf(t,a,b),keep=laws.arrive(r),most=mouth(to),sent=min(joules,from.charge,most/keep),arrived=min(most,sent*keep)
  if(!(arrived>0))return no(from.charge>0?'they cannot take in more yet':'there is nothing left to give',same)
  return {ok:true,from:{...from,charge:from.charge-sent},to:{...to,charge:to.charge+arrived,sip:sipOf(to)-arrived},sent,arrived,r,back:sent-arrived,deed:{act:'give',by:a,to:b,worth:min(1,arrived/FULL)}}
}
// A viewer is a small account with no body. The Super Atom lends its light.
export function viewer(name,note=null,charge=SMALL){const body={id:name,charge:num(charge,'charge',0,SMALL),cap:SMALL,note};idOf(body);if(note!=null)num(note,'note',1,1e5);return {body,back:-charge}}

// ---- one light from many hands
// The light stays the givers' own. The one who asked may lift it and never keeps it.
export function ask(holder,now){
  const id=account(holder);num(now,'time');if(!chose(holder,'ask'))return no('nobody asked',{light:null})
  return {ok:true,back:0,light:Object.freeze({for:id,at:three(holder.x,'place'),born:now,shares:Object.freeze([]),put:Object.freeze({})})}
}
const lit=s=>{if(!s||!Array.isArray(s.shares))throw new TypeError('a shared light is needed');return s}
const relight=(l,shares,put=l.put??{})=>Object.freeze({...l,shares:Object.freeze(shares),put:Object.freeze(put)})
// No one can put in more than a quarter of what they can hold, however often they give and however often it is spent. `put` remembers.
// gifts: [{from, joules, bond?, at?}]. `at` is the moment of the giving, never before the asking.
export function gather(light,gifts,now){
  lit(light);num(now,'time');if(!Array.isArray(gifts)||gifts.length>SEATS)throw new RangeError('too many gifts at once')
  const put={...light.put},born=num(light.born??0,'time'),shares=[...light.shares],seat=new Map(shares.map((s,k)=>[s.by,k])),hands=new Map();let held=shares.reduce((n,s)=>n+s.joules,0),took=0,refused=0,seats=Object.keys(put).length
  for(const g of gifts){
    const by=account(g.from),from=hands.get(by)??g.from,at=min(now,max(born,num(g.at??now,'time'))),k=seat.get(by),old=shares[k];num(g.joules,'joules');hands.set(by,from)
    const open=by!==light.for&&chose(from,'give',light.for)&&(by in put||seats<SEATS),joules=open?min(g.joules,from.charge,capOf(from)/4-(put[by]??0),MOST-held):0
    if(!(joules>0)){refused++;continue}
    // Given on the beat, it adds to the rest. A friend is in step even when the hand is late.
    const r=rOf(g.bond??null,by,light.for),turn=at/BEAT-floor(at/BEAT+.5),q=2*PI*turn*(1-r),lands=at+(from.x?len(sub(three(from.x,'place'),light.at)):FAR)/C
    const w=joules/(joules+(old?.joules??0)),s=Object.freeze({by,joules:joules+(old?.joules??0),lands:max(lands,old?.lands??0),step:[cos(q)*w+(old?.step[0]??0)*(1-w),sin(q)*w+(old?.step[1]??0)*(1-w)]})
    if(old)shares[k]=s;else{seat.set(by,shares.length);shares.push(s)}
    hands.set(by,{...from,charge:from.charge-joules});if(!(by in put)){put[by]=0;seats++}put[by]+=joules;held+=joules;took+=joules
  }
  return {ok:took>0,light:relight(light,shares,put),givers:[...hands.values()],took,refused,back:0}
}
// Joules that have arrived by now. Light sent from far away is still on its way.
export const ripe=(light,now)=>lit(light).shares.reduce((n,s)=>s.lands<=now?n+s.joules:n,0)
// Kuramoto's r for the whole crowd, 0 to 1: how well all the hands gave on one beat.
export function tight(light,now){let x=0,y=0,n=0;for(const s of lit(light).shares)if(s.lands<=now){x+=s.step[0]*s.joules;y+=s.step[1]*s.joules;n+=s.joules}return n?min(1,hypot(x,y)/n):0}
function draw(light,joules,now){ // everyone's share goes down by the same part
  const all=ripe(light,now),part=all>0?min(1,joules/all):0,shares=[],by=[];let taken=0
  for(const s of light.shares){if(s.lands>now||!part){shares.push(s);continue}const left=part===1?0:s.joules*(1-part);taken+=s.joules-left;by.push(s.by);if(left>0)shares.push(Object.freeze({...s,joules:left}))}
  return {light:relight(light,shares),taken,by}
}
// Lift the shared light into one act. What the crowd holds in step goes out, the rest scatters home.
export function use(light,holder,joules,now){
  const id=account(holder);num(joules,'joules');num(now,'time');lit(light);if(id!==light.for)return no('it was given to someone else',{light,joules:0,by:[]})
  const r=tight(light,now),d=draw(light,joules,now);if(!(d.taken>0))return no('no light has arrived yet',{light,joules:0,by:[]})
  const out=d.taken*laws.arrive(r);return {ok:true,light:d.light,joules:out,r,by:d.by,back:d.taken-out}
}
// Or drink from it, at the pace of any gift.
export function pour(light,holder,now){
  const most=mouth(holder),keep=laws.arrive(tight(light,num(now,'time'))),u=most>0?use(light,holder,most/keep,now):no('they cannot take in more yet',{light,joules:0,by:[]})
  if(!u.ok)return {...u,holder};const got=min(most,u.joules)
  return {...u,joules:got,back:u.back+u.joules-got,holder:{...holder,charge:holder.charge+got,sip:sipOf(holder)-got}}
}
// What was not used goes home. Anyone may take back their own share, at any time.
export function giveBack(light,givers){
  const seat=new Map(lit(light).shares.map(s=>[s.by,s.joules])),given={...light.put};let back=0
  const home=givers.map(g=>{const by=account(g),own=seat.get(by);if(own===undefined)return g;seat.delete(by);if(given[by]>own)given[by]-=own;else delete given[by];const put=min(own,room(g));back+=own-put;return {...g,charge:g.charge+put}})
  return {ok:true,light:relight(light,light.shares.filter(s=>seat.has(s.by)),given),givers:home,back}
}

// ---- tag team
// Two swap places and each keeps their own momentum. Distance costs, a bond makes it cheaper, and lifting the heavier one is paid too.
export function tag(a,b,t=null){
  const m=solid(a),n=solid(b),same={a,b};if(m===n)return no('a tag needs two',same)
  if(!chose(a,'tag',n)||!chose(b,'tag',m))return no('a tag needs a yes from both',same)
  const d=apart(a,b);if(!(d<=FAR))return no('too far to reach',same)
  const cost=TAG*d/laws.arrive(rOf(t,m,n)),lift=G*(a.mass-b.mass)*(b.x[1]-a.x[1]),need=cost+max(0,lift);if(a.charge+b.charge<need)return no('not enough light between you',same)
  const pays=min(a.charge,max(need/2,need-b.charge)) // half each, and the one who has more covers the other
  return {ok:true,a:{...a,x:[...b.x],charge:a.charge-pays},b:{...b,x:[...a.x],charge:max(0,b.charge-(need-pays))},back:cost+max(0,-lift),late:d/C}
}

// ---- pair moves
// An act is what a body is doing now, in numbers only:
// {by, at, way, joules, kilos=0 (0 is light), reach=0, since, until, kelvin=290, pull=0, hz}
function reading(o){
  const by=named(o.by),at=three(o.at,'place'),w=three(o.way,'way'),l=len(w),joules=num(o.joules,'joules'),kilos=num(o.kilos===undefined?0:o.kilos,'kilos',0,1e9),since=num(o.since,'time'),until=num(o.until,'time')
  const way=l>0?w.map(v=>v/l):[0,0,0],push=sqrt(Math.pow((joules/C),2)+2*kilos*joules) // light and stone answer to one formula
  return {by,at,way,p:way.map(v=>v*push),joules,kilos,since,until,reach:l>0?num(o.reach??0,'reach',0,1e4):0,kelvin:num(o.kelvin??290,'kelvin'),pull:num(o.pull??0,'pull',-1e9,1e9),hz:o.hz==null?null:num(o.hz,'note',1e-3,1e6)}
}
function meeting(a,b){ // the closest points of two straight paths
  const u=a.way.map(v=>v*a.reach),v=b.way.map(x=>x*b.reach),w=sub(a.at,b.at),A=dot(u,u),B=dot(u,v),D=dot(v,v),E=dot(u,w),F=dot(v,w),clip=x=>min(1,max(0,x)),den=A*D-B*B
  let s=den>1e-9*A*D&&A&&D?clip((B*F-D*E)/den):0;const q=D?clip((B*s+F)/D):0;s=A?clip((B*q-E)/A):0
  const x=add(a.at,u,s),y=add(b.at,v,q);return {x,y,at:add(x,y).map(k=>k/2),gap:len(sub(x,y))}
}
// Two friends' acts that meet in one place at one moment become one act. Momentum decides the rest:
// what still drives on drives on, and what cannot is loose at the meeting place, as heat, burst or whirl.
export function pair(first,second,t=null){
  const a=reading(first),b=reading(second),from=max(a.since,b.since),span=min(a.until,b.until)-from
  if(a.by===b.by||!(span>0))return null
  const m=meeting(a,b);if(m.gap>NEAR)return null
  const r=rOf(t,a.by,b.by),share=r*r*min(1,span/min(a.until-a.since,b.until-b.since));if(share<1e-3)return null
  const p=add(a.p,b.p).map(v=>v*share),l=len(p),kilos=share*(a.kilos+b.kilos),joules=share*(a.joules+b.joules),on=l>0?min(joules,energyOf({mass:kilos,p})):0,loose=joules-on
  const rest=(o,q)=>({...o,joules:q.joules*(1-share),kilos:q.kilos*(1-share),pull:q.pull*(1-share)})
  return {by:[a.by,b.by],at:m.at,way:l>0?p.map(v=>v/l):[0,0,0],p,joules:on,loose,kilos,drive:joules>0?on/joules:0,share,r,
    kelvin:kilos>0?(a.kilos*a.kelvin+b.kilos*b.kelvin)/(a.kilos+b.kilos)+loose/(kilos*WARM):null, // how hot, if the matter keeps all of it
    spin:add(cross(sub(m.x,m.at),a.p),cross(sub(m.y,m.at),b.p)).map(v=>v*share),pull:share*(a.pull+b.pull),beat:a.hz&&b.hz?abs(a.hz-b.hz):0,
    since:from,until:from+span,left:[rest(first,a),rest(second,b)]}
}
// Read what one arena fighter is doing now: a live strike, light in the air, a well. An open hand carries no blow.
export function doing(f,s){
  const out=[],by=f.i,q=f.act
  if(q?.live&&q.kind!=='grab'&&len(f.face)>0)out.push({by,at:[...f.x],way:[...f.face],joules:energyOf(moving({mass:f.mass,v:[q.tip,0,0]})),kilos:f.mass,reach:TOUCH,since:max(0,s.time-max(0,q.age-q.until+.95)),until:s.time+max(1/120,q.until-q.age)})
  for(const b of s.beams)if(b.by===by&&!b.done)out.push({by,at:add(b.from,b.dir,b.head),way:[...b.dir],joules:b.energy,reach:max(0,(b.far??420)-b.head),since:b.born,until:s.time+max(1/120,((b.far??420)-b.head)/C)})
  for(const w of s.wells)if(w.by===by)out.push({by,at:[...w.at],way:[0,0,0],joules:3.5e6,pull:1,since:w.born,until:w.born+w.life}) // the arena lets a well go with 3.5e6 J
  return out
}

// ---- two become one, and two again
const centre=(a,b)=>a.x.map((v,k)=>(a.mass*v+b.mass*b.x[k])/(a.mass+b.mass))
const quiet=b=>{const {will,...o}=b;return o}
// One body with the mass, momentum and charge of both. The motion they had against each other is kept inside as `stir`.
export function merge(a,b,t=null){
  const m=solid(a),n=solid(b),both=leaves(a).concat(leaves(b));if(m===n)return no('it takes two')
  if(!chose(a,'merge',n)||!chose(b,'merge',m))return no('both have to choose it')
  if(a.under||b.under)return no('a hand is still on one of you')
  if(both.length>MANY||new Set(both.map(idOf)).size<both.length)return no('no more can fit in one body')
  if(!(apart(a,b)<=TOUCH))return no('come close enough to touch')
  const mass=a.mass+b.mass,p=add(a.p,b.p),one={mass,p}
  return {ok:true,back:0,body:{id:m+'+'+n,x:centre(a,b),p,v:velocity(one),mass,charge:a.charge+b.charge,cap:capOf(a)+capOf(b),sip:sipOf(a)+sipOf(b),notes:[...notes(a),...notes(b)],stir:max(0,energyOf(a)+energyOf(b)-energyOf(one)),r:rOf(t,m,n),inside:[quiet(a),quiet(b)]}}
}
// Any one inside can end it alone. Untouched, both come back exactly. What changed since is shared out, and nothing is lost.
export function split(m,who){
  if(!m?.inside)throw new TypeError('only a joined body can part')
  solid(m);const id=typeof who==='string'?named(who):idOf(who);if(!leaves(m).some(l=>idOf(l)===id))throw new RangeError('only someone inside can part it')
  const [a,b]=m.inside,mass=a.mass+b.mass,was=a.charge+b.charge,X=sub(m.x,centre(a,b)),P=add(a.p,b.p),turned=m.p.some((v,k)=>v!==P[k])
  // Charge: spent together, both have less in the same part. Gained together, it fills the room each has.
  const ra=room(a),rb=room(b),ca=m.charge===was?a.charge:m.charge<was?a.charge*(m.charge/was):min(m.charge,a.charge+(m.charge-was)*(ra+rb>0?ra/(ra+rb):.5)),cb=m.charge===was?b.charge:m.charge-ca
  const sa=sipOf(a),sb=sipOf(b),sip=sa+sb>0?min(1,sipOf(m)/(sa+sb)):0
  let pa=a.p,pb=b.p
  if(turned){ // the push is shared by weight, and the stir inside sends them apart with the energy it kept
    const base=m.p.map(v=>v*(a.mass/mass)),q=sub(a.p,P.map(v=>v*(a.mass/mass))),at=k=>{const x=add(base,q,k);return [x,sub(m.p,x)]},E=energyOf(m)+(m.stir??0),over=k=>{const [x,y]=at(k);return energyOf({mass:a.mass,p:x})+energyOf({mass:b.mass,p:y})-E}
    let low=0,high=len(q)>1e-9?1:0;for(let i=0;high&&i<60&&over(high)<0;i++)high*=2;for(let i=0;high&&i<80;i++){const k=(low+high)/2;if(over(k)<0)low=k;else high=k}
    [pa,pb]=at(high)
  }
  const out=(o,p,charge,own)=>({...o,x:add(o.x,X),p:turned?p:o.p,v:turned?velocity({mass:o.mass,p}):o.v,charge,sip:own*sip})
  return {ok:true,back:0,a:out(a,pa,ca,sa),b:out(b,pb,cb,sb)}
}

// ---- the pact: at once, large, and with a hand on it
// A lender who has joined somebody is still in there, so the loan is still his. A word to the joined body reaches him.
const tidy=(k,lender,borrower)=>{if(!k||!(account(lender)&&leaves(lender).some(l=>idOf(l)===k.lender))||account(borrower)!==k.borrower)throw new RangeError('that pact is between two others')}
const told=(borrower,act,k,lender)=>chose(borrower,act,k.lender)||chose(borrower,act,idOf(lender))
const asks=(lender,act,k)=>[lender.will??[]].flat().some(w=>w?.by===k.lender&&w.act===act&&w.with===k.borrower)
export function pact(lender,borrower,joules){
  const m=account(lender),n=account(borrower);num(joules,'joules');const same={lender,borrower,pact:null};if(m===n)return no('a pact needs two',same)
  if(!chose(lender,'pact',n)||!chose(borrower,'pact',m))return no('a pact needs a yes from both',same)
  if(borrower.under||borrower.inside||lender.inside)return no('one hand at a time, on one body',same)
  const lent=min(joules,lender.charge);if(!(lent>0))return no('he has nothing to lend',same);const cap=capOf(borrower)
  return {ok:true,back:0,lender:{...lender,charge:lender.charge-lent},borrower:{...borrower,charge:borrower.charge+lent,cap:cap+lent,under:m},pact:Object.freeze({lender:m,borrower:n,lent,owed:lent,cap})}
}
function settle(k,lender,borrower,joules,over=false){ // loaned light goes home, and the borrowed room goes with it
  const paid=min(joules,k.owed,borrower.charge),put=min(paid,room(lender)),owed=k.owed-paid,done=over||!(owed>0)
  return {ok:done||paid>0,paid,back:paid-put,lender:{...lender,charge:lender.charge+put},borrower:{...borrower,charge:borrower.charge-paid,cap:done?k.cap:k.cap+owed,under:done?null:k.lender},pact:done?null:Object.freeze({...k,owed})}
}
// He can call it back at once, up to what is still owed.
export function call(k,lender,borrower,joules=k?.owed){tidy(k,lender,borrower);num(joules,'joules');return asks(lender,'call',k)?settle(k,lender,borrower,joules):no('he has not called it',{lender,borrower,pact:k,paid:0})}
// The borrower can pay it down at any time. Nothing is ever added to what is owed.
export function repay(k,borrower,lender,joules){tidy(k,lender,borrower);num(joules,'joules');return told(borrower,'repay',k,lender)?settle(k,lender,borrower,joules):no('the borrower has not offered',{lender,borrower,pact:k,paid:0})}
// What everyone else holds the borrower with. One friend counts once, by the strongest tie, alone or joined with others.
// Those joined hold with equal parts of one tie. The lender does not count, and neither does anyone while joined to him.
function ties(k,bonds){
  const best=new Map()
  for(const t of bonds??[]){
    if(!t||!t.pair.includes(k.borrower)||t.pair[0]===t.pair[1])continue // you are not your own friend
    const who=(t.pair[0]===k.borrower?t.pair[1]:t.pair[0]).split('+'),tie=laws.tie(num(t.hold,'hold',0,HOLD),num(t.slip,'slip'))/who.length;if(who.includes(k.lender))continue
    for(const w of who)best.set(w,max(tie,best.get(w)??0))
  }
  let n=0;for(const v of best.values())n+=v;return n
}
const short=v=>{const l=len(v);return l>1?v.map(x=>x/l):v}
// While it lasts he steers. own and his are the two ways to move, each at most 1 long. A longer one is cut to 1.
export function steer(k,own,his,bonds=[]){three(own,'way');if(!k)return {move:own,grip:0};own=short(own);his=short(three(his,'way'));const grip=laws.grip(laws.hand(k.owed),ties(k,bonds));return {move:own.map((v,i)=>v*(1-grip)+his[i]*grip),grip}}
// Friends who hold you harder than he does set you free. What is left of the loan goes home to him.
export function shake(k,lender,borrower,bonds=[]){
  tidy(k,lender,borrower);const same={lender,borrower,pact:k,paid:0};if(!told(borrower,'shake',k,lender))return no('the borrower has not chosen it',same)
  return ties(k,bonds)>laws.hand(k.owed)?settle(k,lender,borrower,k.owed,true):no('his hold is still the stronger one',same)
}

// ---- mending
// Carry a piece one step of the way home. The carrier pays the work, and what the piece stops with goes back.
// A closed crack lets out part of what it cost to open: 0.35 of it, the least the arena ever charged to break a block.
// piece: {x, v, kilos, home, mat, cell, of?, hands?}. `of` is whose armour it is, and then `owner` must be here.
export function mend(who,piece,dt,owner=null){
  const id=solid(who),q=piece;if(!q||typeof q!=='object')throw new TypeError('a piece is needed')
  num(dt,'time',1e-6,.1);num(q.kilos,'kilos',1e-9,1e9);num(q.cell,'cell',1e-3,100);three(q.x,'place');three(q.home,'home');three(q.v,'speed');const mat=materialOf(q.mat),of=q.of==null?null:named(q.of),same={who,piece,set:null,healed:0,deeds:[]}
  if(!chose(who,'mend'))return no('nobody chose to carry it',same)
  if(of&&of!==id&&(!owner||idOf(owner)!==of||owner.shut))return no('ask whose it is first',same)
  if(!(apart(who,q)<=ARM))return no('go closer to it',same)
  const d=sub(q.home,q.x),far=len(d),want=d.map(v=>v*min(6,40/max(1e-9,far))),turn=sub(want,q.v),l=len(turn),v=add(q.v,turn,l>LIFT*dt?LIFT*dt/l:1),x=add(q.x,v,dt),set=len(sub(q.home,x))<.2
  const was=moving({mass:q.kilos,v:q.v}),now=moving({mass:q.kilos,v:set?[0,0,0]:v}),p=add(who.p,sub(now.p,was.p),-1),me={mass:who.mass,p}
  const work=energyOf(now)-energyOf(was)+energyOf(me)-energyOf(who)+q.kilos*G*((set?q.home:x)[1]-q.x[1]);if(work>who.charge)return no('too heavy for the light you have left',same)
  const hands=[...new Set([...(q.hands??[]).map(named),id])].slice(-MANY),carrier={...who,p,v:velocity(me),charge:who.charge-max(0,work)},healed=set?HEAL*6*q.cell*q.cell*mat.toughness:0
  if(!set)return {ok:true,who:carrier,piece:{...q,x,v,hands},set:null,healed:0,back:max(0,-work),deeds:[]}
  const deed=(by,to)=>({act:'mend',by,to,worth:.05}),deeds=[...(of?hands.filter(h=>h!==of).map(h=>deed(h,of)):[]),...hands.filter(h=>h!==id&&h!==of&&id!==of).map(h=>deed(id,h))]
  return {ok:true,who:carrier,piece:null,set:{at:[...q.home],mat:mat.id,by:id,of},healed,back:max(0,-work)+healed,deeds}
}

// ---- an ordinary knock
// The one way light leaves without a yes: a blow spills a little, and it lies in the world for anyone.
export function spill(b,joules){const of=account(b),lost=b.charge*laws.knock(num(joules,'joules'));return {ok:lost>0,body:{...b,charge:b.charge-lost},mote:lost>0?{x:[...three(b.x,'place')],joules:lost,of}:null,back:0}}
export function pick(b,mote){
  account(b);num(mote.joules,'joules');const got=min(mote.joules,mouth(b));if(!(apart(b,mote)<=TOUCH)||!(got>0))return no('out of reach, or full for now',{body:b,mote})
  return {ok:true,body:{...b,charge:b.charge+got,sip:sipOf(b)-got},mote:mote.joules-got>0?{...mote,joules:mote.joules-got}:null,back:0}
}

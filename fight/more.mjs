// More of oneself. Your light is cut in three, and two more of you step out of you.
//
// Rule: where each of the two is and where it may go next is a small whole table (more-rattle: next). So is the cut (third, left):
//       the three shares are what you had, to the last whole joule, and what comes home is what was left of them.
// Rule: what they do costs them, out of their own share. A good blow makes one of them light, and the light runs home to you,
//       unless somebody catches it on the way. When you call them, what they did goes into your next heavy blow, paid with your own light.
// Rule: nobody is told which one is real. Whoever fights you means one of the three, and only the real one has a heartbeat (morelight.mjs).
// Everything it remembers is plain and in `s.twins`, made with the fight, so going back in time and going to space bring it along.
// Rule: changing places with one of them costs what the way costs (crossing.law.mjs), and with too little light you stay where you are.
// Mass: they weigh what you weigh. No page, no clock and no dice of the fight: a small number of its own, kept with the rest.
import {next,third,left} from './more-rattle/laws.mjs'
import {price} from './crossing.law.mjs'
import {body as moving,C} from './clash.mjs'
const {floor,min,max,abs,sqrt,hypot,exp}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const unit=(a,or=[0,0,1])=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:or},ease=k=>{k=min(1,max(0,k));return k*k*(3-2*k)}
export const IN=0,BORN=1,BESIDE=2,GOES=3,LIGHT=4,HOME=5
const sideOf=t=>t.side.length===2?[t.side[0],0,t.side[1]]:t.side // older moments kept only x and z
// A change of coordinates is not a push. Turn the spring's memory with the bodies.
export function turnTwins(q,put,turn){
  if(q.ran)q.ran=turn(q.ran)
  q.ahead=turn(q.ahead)
  for(const t of q.two)if(t.stage!==IN){
    t.x=put(t.x);t.v=turn(t.v);t.face=turn(t.face)
    if(t.stage===BORN)t.side=turn(sideOf(t))
  }
}
// The spring can ask for more than one light step after a sudden separation.
const limit=(v,dt=1)=>{const speed=len(v),most=C*dt*(1-1e-6);return speed>most?v.map(x=>x*most/speed):v}
export const MORE=Object.freeze({name:'Two more of you',home:'Come home',tells:'They step out of you, each with a third of your light, and fight beside you.',beat:'There will be three. Hit two back into light: only the real one has a heartbeat.',
  least:3e6,   // J: with less than this there is nothing to share
  born:.55,home_:1.3,light:3.2,rest:2.2, // s: stepping out, running home at most, light on its way at most, and a breath before the next time
  far:6.2,     // m: how near you they like to be
  waits:[.13,.27],goes:.62,lands:.2,     // s: a beat after your blow, how long theirs lasts, and when in it they arrive
  reach:4.6,cost:5e5,bite:.5,            // m, J out of their share, and how much of a blow it is
  pours:5e6,taps:1.5e6,                  // W and J: what each puts into your beam
  hold:.3,again:.6,                      // s, s: both sticks held this long trade places
  wins:6,most:.4,stays:8,top:1.7})       // your next heavy blow: J for each J they landed, at most this share of your light, for so long, and no faster than this
// Each of them fights in its own way. name: the hand of yours it stands at. turn: how far to its side it waits (half the angle's tangent). far: how near you. up: m over you in the air. comes: m over or under whoever it strikes.
export const MANNER=Object.freeze([Object.freeze({name:'Right',says:'goes in low',turn:.62,far:.9,up:-.7,comes:-1.5}),Object.freeze({name:'Left',says:'comes from above',turn:.98,far:1.1,up:1.7,comes:2.4})])
// A whole number is cut in three as on paper, byte by byte from the front. What is left over stays with you.
export function cut(J){let over=0,share=0;const n=floor(max(0,min(4294967295,J)));for(const k of [24,16,8,0]){const b=floor(n/Math.pow(2,k))%256;share=share*256+third(over,b);over=left(over,b)}return share}
const wave=t=>{const p=t-floor(t),q=p<.5?p*2:p*2-1,y=4*q*(1-q);return p<.5?y:-y},swing=([x,z],t)=>{const d=1+t*t,c=(1-t*t)/d,s=2*t/d;return [x*c-z*s,x*s+z*c]}
const one=k=>({k,stage:IN,t:0,x:[0,0,0],v:[0,0,0],face:[0,0,1],J:0,did:0,wait:-1,shape:'tap',hard:false,done:false,pop:false,thin:0,stuck:0,side:[1,0,0],pours:false,to:-1,shot:-999})
import {protect,clearLine} from './breakaway/breakaway.mjs'
export function makeMore({s,kinds,rescue=()=>false,seed=1,say,chip,solid,friends,shock,BITE=4.2e5,FULL=4e7}){
  const st=s.twins=s.f.map((f,i)=>({gift:kinds[i]==='reemy',none:!kinds[i]||!['reemy','deji','chai','mei','ra','wizard','aster','oro'].includes(kinds[i]),ask:false,asked:false,held:0,used:true,rest:0,trade:0,age:0,beat:0,seed:((seed>>>0)^Math.imul(i+1,0x9e3779b1))|1,
    ahead:[...f.face],was:false,hard:false,heavy:9,fist:0,fistFor:0,fistMove:null,beam:-1,sees:-1,sure:0,next:1.5,round:0,ran:null,two:[one(0),one(1)]}))
  const roll=q=>{let n=q.seed|0;n^=n<<13;n^=n>>>17;n^=n<<5;q.seed=n|0;return (n>>>0)/4294967296}
  const out=q=>q.two.some(t=>t.stage!==IN),beside=t=>t.stage===BESIDE||t.stage===GOES,body=t=>t.stage===BORN||t.stage===BESIDE||t.stage===GOES||t.stage===HOME
  const rivals=f=>s.f.filter(o=>o!==f&&!o.out&&!(o.within>=0)&&!friends(f,o)),near=(x,L)=>L.reduce((b,o)=>!b||len(sub(o.x,x))<len(sub(b.x,x))?o:b,null),meant=f=>{const o=f.target>=0?s.f[f.target]:null;return o&&!o.out&&!friends(f,o)?o:near(f.x,rivals(f))}
  const swings=f=>!!(f.act?.kind==='strike'&&f.act.live)||f.fist?.phase==='live'&&!!f.fist.move
  const pay=J=>{s.total.paid+=J}
  // Their light comes home. What does not fit into you goes back to where all light comes from.
  function give(f,t){const J=t.J;if(!(J>0)){t.J=0;return}const put=min(J,max(0,(f.cap??FULL)-f.charge));f.charge+=put;t.J=0;if(J>put){if(s.atom)s.atom.home+=J-put;else pay(J-put)}}
  // The floor under one of them who is on foot, as it is for you.
  function floorAt(x,y){for(let k=y;k>y-5;k-=1)if(solid([x[0],k,x[2]]))return (floor(k/2)+1)*2+2.2;return null}
  function split(f,q){
    const share=cut(f.charge),d=q.ahead=unit([f.face[0],0,f.face[2]],q.ahead);f.charge-=2*share
    for(const t of q.two){const [x,z]=swing([d[0],d[2]],t.k?-.9:.9);Object.assign(t,{t:0,x:[...f.x],v:[...f.v],face:[...f.face],J:share,did:0,wait:-1,done:false,pop:false,thin:.7,stuck:0,side:[x,0,z],pours:false,to:-1})}
    q.fallen=0;q.hitFor=0;for(const t of q.two){t.rescue=false;t.cover=0}q.round=(q.round|0)+1 // how often they have stepped out: each time they wear another turban (flesh/wraps/rule.mjs)
    q.age=0;q.rest=0;q.used=true;q.fist=q.fistFor=0;for(const r of s.f)if(!friends(f,r))forget(r)
    say('more',f.x,{by:f.i,part:'split',energy:share*2})
  }
  const forget=r=>{const e=st[r.i];if(e){e.sees=-1;e.sure=0;e.next=.25+.35*roll(e)}}
  function trade(f,q,move){
    if(q.trade>0||f.down>0||f.heldBy.length||f.hold||f.seam||f.within>=0||f.step&&false)return false
    const L=q.two.filter(beside);if(!L.length)return false;const o=meant(f)
    const t=L.reduce((b,t)=>{const v=len(move)>.35?dot(unit(sub(t.x,f.x)),unit(move)):o?-len(sub(t.x,o.x)):-t.k;return !b||v>b.v?{t,v}:b},null).t
    if(solid(t.x))return false
    const x=f.x,v=f.v,fee=price(len(sub(t.x,x)));if(f.charge<fee){say('more',f.x,{by:f.i,part:'poor',why:'trade'});return true}f.charge-=fee;pay(fee);q.trade=MORE.again
    f.x=[...t.x];f.v=limit([...t.v]);f.p=moving(f).p;t.x=[...x];t.v=[...v];f.trail=[];f.step=null;f.act=null;f.jumped=s.tick;t.thin=.3
    for(const r of s.f){const e=st[r.i];if(r.target===f.i&&!friends(f,r)){e.sees=e.sees===t.k?-1:e.sees<0?t.k:e.sees;e.sure=0}} // whoever meant you still looks at the same place
    say('more',f.x,{by:f.i,part:'trade',from:x,into:[...f.x],one:t.k});return true
  }
  // What each one asks for. The gift of this one is all here, so the other gifts never see the press.
  function hands(u,machine){
    for(const f of s.f){const q=st[f.i],w=u[f.i];let ask=w.own===true
      if(!q.gift){if(q.none&&ask&&!q.ask)say('more',f.x,{by:f.i,part:'sleeping'});q.ask=ask}
      else{
        q.heavy=w.jobs?.heavy?0:min(9,q.heavy+1/120);q.move=w.move?[...w.move]:[0,0,0]
        if(machine(f)){ask=false;const o=meant(f);q.next-=1/120;if(q.next<=0&&o&&s.phase==='fight'){q.next=.6+.9*roll(q);const far=len(sub(o.x,f.x)),did=q.two[0].did+q.two[1].did;ask=!out(q)?q.rest<=0&&f.charge>9e6&&far<70&&roll(q)<.5:did>6e5&&far<14&&roll(q)<.4;if(out(q)&&!ask&&far<9&&swings(o)&&roll(q)<.6)trade(f,q,[0,0,0])}}
        q.ask=ask;if(w.own===true)u[f.i]={...w,own:false}
      }
    }
    for(const r of s.f)mean(r,u,machine(r))
  }
  // Which of the three somebody means. A machine guesses, and is surer the longer it looks. A person means the one in front of the hand.
  function mean(r,u,machine){
    const e=st[r.i],f=r.target>=0?s.f[r.target]:null,q=f&&st[f.i];if(!q?.gift||friends(f,r)||!q.two.some(beside)){e.sees=-1;e.sure=0;return}
    const there=k=>k<0?f.x:q.two[k].x,far=k=>len(sub(there(k),r.x)),can=[-1,0,1].filter(k=>k<0||beside(q.two[k])),busy=r.act||r.draw||r.pour||r.wind||r.going
    if(!can.includes(e.sees))e.sees=-1
    if(!machine){if(busy)return;let b=e.sees,l=far(b)*.65;if(min(...can.map(far))<40)for(const k of can)if(far(k)<l){l=far(k);b=k}e.sees=b;return}
    e.next-=1/120;e.sure=min(1,e.sure+1/120/9)
    if(e.next<=0&&!busy){e.next=.7+1.1*roll(e);const k=roll(e)<.25+.6*e.sure?-1:can[min(can.length-1,floor(roll(e)*can.length))];e.sees=k}
    if(e.sees<0)return
    const w=u[r.i],to=unit(sub(there(e.sees),r.x)),real=unit(sub(f.x,r.x)),on=dot(w.move,real),move=add(add(w.move,real,-on),to,on),l=len(move),d=far(e.sees)
    u[r.i]={...w,move:l>1?move.map(v=>v/l):move}
    if(d<7&&!busy&&!w.stroke&&!w.job&&!(r.fist&&r.onFoot)&&!r.fist?.move&&r.wait<=0&&r.down<=0&&!r.heldBy.length&&!(r.fist?.reel>0)&&roll(e)<1/60)u[r.i].stroke={shape:roll(e)<.5?'right':'left',speed:9,seconds:.11,box:[0,-.2,1,0]}
  }
  // The one a fighter means, as the hands of the fight see it: a body like yours, or you.
  function sees(r,o){
    if(!(o.i>=0))return o;const q=st[o.i],k=st[r.i].sees;if(!q.gift||k<0||friends(o,r)||!beside(q.two[k]))return o
    const t=q.two[k],v=limit([...t.v]);return {i:-1,side:-1,x:[...t.x],v,...moving({mass:o.mass,v}),guard:-1,act:null}
  }
  // A heavy blow with what they did in it. The light for it is yours, and it is paid here.
  function extra(f,speed){const q=st[f.i],J=min(q.fist*MORE.wins,f.charge*MORE.most),E=.5*f.mass*speed*speed,k=min(MORE.top,sqrt(1+J/max(E,1))),used=(k*k-1)*E;q.fist=q.fistFor=0;if(!(used>0))return 1;const J_=min(used,f.charge);f.charge-=J_;pay(J_);say('more',f.x,{by:f.i,part:'one',energy:J_});return k}
  function fist(f,t){const q=st[f.i];if(!q.gift)return 1;q.hard=t.speed>=9.7||q.heavy<.7;if(!(q.fist>0)||!(q.hard||s.minds[f.i]))return 1;return extra(f,min(240,max(70,t.speed*13)))}
  // One of them strikes: from its own side, a beat after you.
  function land(f,q,t){
    const o=t.to>=0?s.f[t.to]:null;t.done=true;if(!o||o.out||o.within>=0||len(sub(o.x,t.x))>MORE.reach)return
    if(t.rescue&&(friends(f,o)||!clearLine(t.x,o.x,solid)))return
    const J=min(MORE.cost*(t.hard?1.8:1),t.J),k=J/MORE.cost;if(!(J>0))return;t.J-=J;pay(J)
    const way=unit(sub(o.x,t.x)),at=add(t.x,way,1.6),faces=dot(unit(o.face),way)<.2
    if(o.guard>=0&&faces||o.fist?.dodge){say('more',at,{by:f.i,to:o.i,part:'turned',one:t.k});t.v=add(t.v,way,-26);return}
    const chips=chip(o,BITE*MORE.bite*k,t.x,f.i,'push'),hit=J*.6;t.did+=hit;o.p=add(o.p,[way[0],way[1]+.12,way[2]],o.mass*(o.braced>s.time?2:5)*k)
    if(t.rescue){
      if(o.hold?.to===f.i)rescue(f,o,t.k)
      else if(o.fist&&o.braced<=s.time){o.fist.reel=Math.max(o.fist.reel,.14);o.fist.reelFor=Math.max(o.fist.reelFor,.14)}
    }
    say('more',at,{by:f.i,to:o.i,part:'hit',cover:!!t.rescue,one:t.k,shape:t.shape,energy:J,chips})
  }
  function struck(f,t){ // a good blow on one of them?
    if(t.stage===BORN&&t.t<.25||t.pop||t.stage===HOME&&t.t<.05)return false
    for(const r of rivals(f)){const d=len(sub(r.x,t.x)),mine=st[r.i].sees===t.k&&r.target===f.i
      if(r.act?.kind==='strike'&&r.act.live&&d<4.6&&(mine||d<len(sub(r.x,f.x))))return r
      if(r.fist?.phase==='live'&&!r.fist.hit&&d<3.1&&(mine||d<len(sub(r.x,f.x))))return r}
    for(const b of s.beams){if(b.done||b.by<0||friends(s.f[b.by],f))continue;const l=dot(sub(t.x,b.from),b.dir);if(l>-1&&l<b.head+2&&l>b.head-12&&len(sub(t.x,add(b.from,b.dir,l)))<3.2)return s.f[b.by]}
    return false
  }
  function step(dt){for(const f of s.f)if(st[f.i].gift)self(f,st[f.i],dt)}
  // Whoever is yours is carried by your real way: far out the space goes along with you, and with them just as much, in the same step.
  function along(from){s.f.forEach((f,i)=>{const q=st[i];if(!q.gift||f.x===from[i]||!out(q))return;const by=sub(f.x,from[i]);for(const t of q.two)if(t.stage!==IN)t.x=add(t.x,by)})}
  function self(f,q,dt){
    // Your push is theirs too. Only what throws you leaves them behind.
    const push=q.ran?sub(f.v,q.ran):null,l=push?len(push):0;q.ran=[...f.v];if(l>0&&l<=1500*dt&&!f.onFoot)for(const t of q.two)if(t.stage===BESIDE)t.v=add(t.v,push,.75)
    if(q.hitFor>0)q.hitFor=max(0,q.hitFor-dt)
    const press=q.ask&&!q.asked,over=!q.ask&&q.asked;q.asked=q.ask;q.rest=max(0,q.rest-dt);q.trade=max(0,q.trade-dt);q.age+=dt;q.beat+=dt
    if(q.fistFor>0){q.fistFor-=dt;if(q.fistFor<=0)q.fist=0}
    let asks=false,calls=false;const had=out(q),peace=s.phase==='mend',gone=f.within>=0
    if(press){q.held=0;q.used=!had
      if(!had){if(s.phase!=='fight'||f.out||gone||f.down>0||f.heldBy.length||q.rest>0)say('more',f.x,{by:f.i,part:'wait'});else if(f.charge<MORE.least)say('more',f.x,{by:f.i,part:'poor'});else{asks=true;split(f,q)}}}
    else if(q.ask&&!q.used){q.held+=dt;if(q.held>=MORE.hold){q.used=true;if(!trade(f,q,q.move??[0,0,0]))say('more',f.x,{by:f.i,part:'wait'})}}
    else if(over&&!q.used){q.used=true;calls=true}
    if(s.phase==='slow'||gone)calls=true
    const o=meant(f),now=swings(f),begins=now&&!q.was;q.was=now
    // Bare hands: a heavy one takes along what they did, as a blade does.
    const F=f.fist;if(F){if(F.move&&F.move!==q.fistMove&&q.fist>0&&!['jab','cross','knee','hook','pass'].includes(F.move))F.power=min(2.4,(F.power??1)*extra(f,120));q.fistMove=F.move??null}
    const flat=o&&len(sub(o.x,f.x))<60?unit([o.x[0]-f.x[0],0,o.x[2]-f.x[2]],q.ahead):unit([f.face[0],0,f.face[2]],q.ahead),k_=1-exp(-dt*1.6);q.ahead=unit(add(q.ahead,sub(flat,q.ahead),k_),flat)
    const pour=f.pour&&!f.pour.all?f.pour:f.pour,beam=s.beams.findLast?.(b=>b.by===f.i&&!b.done)??null,fresh=beam&&beam.born>q.beam;if(fresh)q.beam=beam.born
    for(const t of q.two){
      const defend=!calls&&protect(s,f,q,t,dt,solid)
      if(defend){
        t.rescue=true;t.hard=false;t.to=defend.i;t.shape=t.k?'right':'left';t.wait=t.k?.19:.055;t.cover=t.k?1.34:1.08
        say('more',t.x,{by:f.i,to:defend.i,part:'cover',one:t.k})
      }else if(!(t.rescue&&t.wait>=0)&&begins&&t.stage===BESIDE&&o&&len(sub(o.x,f.x))<16&&len(sub(o.x,t.x))<30){t.rescue=false;t.wait=MORE.waits[t.k];t.shape=f.act?.shape??'tap';t.hard=f.act?q.hard:!!F?.heavy;t.to=o.i}
      let go=false;if(t.wait>=0){t.wait-=dt;if(t.wait<0){t.wait=-1;go=t.stage===BESIDE&&t.J>0}}
      const r=t.stage!==IN&&t.stage!==LIGHT?struck(f,t):false,hurt=!!r||t.stage!==IN&&t.stage!==LIGHT&&f.out,D=len(sub(f.x,t.x))
      const long=[0,MORE.born,0,MORE.goes,MORE.light,MORE.home_][t.stage],there=t.stage===LIGHT?t.t>.4&&D<2.4:t.stage===HOME&&D<1.7
      const facts=(long&&t.t>=long?1:0)|(asks?2:0)|(go?4:0)|(calls?8:0)|(hurt?16:0)|(there?32:0),was=t.stage,to=next(was,peace?64:facts)
      if(to!==was){t.stage=to;t.t=0
        if(to===GOES)t.done=false
        if(to===LIGHT){q.fallen=(q.fallen??0)|(1<<t.k);t.rescue=false;const by=r||null,way=by?unit(sub(t.x,by.x)):[0,1,0];t.v=add(add(f.v,way,34),[0,1,0],16);t.wait=-1;t.pours=false;say('more',t.x,{by:f.i,to:by?.i??-1,part:'popped',one:t.k,energy:t.J,fallen:q.fallen})}
        if(to===IN){const J=t.J,lit=was===LIGHT;give(f,t);if(!lit){q.fist+=t.did}t.did=0;t.wait=-1;t.pours=false;say('more',f.x,{by:f.i,part:lit?'back':'in',one:t.k,energy:J})
          if(!out(q)){q.rest=MORE.rest;if(q.fist>0){q.fistFor=MORE.stays;say('more',f.x,{by:f.i,part:'home',energy:q.fist})}}}
      }
      t.t+=dt;if(t.stage!==IN){
        const from=t.x
        move(f,q,t,o,pour,dt)
        const by=sub(t.x,from),step=limit(by,dt)
        if(step!==by)t.x=add(from,step)
        if(t.stage===GOES&&!t.done&&t.t>=MORE.lands)land(f,q,t)
        t.v=limit(t.v)
      }
      if((peace||!out(q)&&q.fallen!==3&&!q.rest)&&q.fallen)q.fallen=0
      if(t.stage===LIGHT&&t.t>.35){const c=rivals(f).find(r=>len(sub(r.x,t.x))<3.4);if(c&&t.J>0){const J=min(t.J,max(0,(c.cap??FULL)-c.charge));c.charge+=J;t.J-=J;if(J>0)say('more',t.x,{by:f.i,to:c.i,part:'caught',one:t.k,energy:J})}}
      // Three beams are one: what they pour in is their own light.
      t.pours=false;if(t.stage===BESIDE&&t.J>0){
        if(pour&&pour.held!==undefined&&!f.wind){const J=min(t.J,MORE.pours*dt);t.J-=J;pour.held+=J;pour.paid+=J;if(s.pours)s.pours.paid+=J;t.pours=true;if(q.two.every(o=>o.pours)&&!pour.team){pour.team=true;say('more',f.x,{by:f.i,part:'team'})}}
        else if(fresh&&!beam.piece&&beam.paid>0){const J=min(t.J,MORE.taps);t.J-=J;beam.energy+=J*2.4;beam.paid+=J;if(s.pours){s.pours.paid+=J;s.pours.sent+=J}t.shot=s.tick}
      }
    }
  }
  function move(f,q,t,o,pour,dt){
    const side=t.k?-1:1,foot=!!f.onFoot;t.thin=max(0,t.thin-dt)
    if(t.stage===LIGHT){
      if(t.t<.35)t.v=t.v.map((v,k)=>f.v[k]+(v-f.v[k])*exp(-dt*5));else{const d=sub(f.x,t.x),l=len(d),v=min(150,22+130*(t.t-.35)),w=add(unit(d).map(k=>k*v),f.v);t.v=add(t.v,sub(w,t.v),1-exp(-dt*10));if(l<v*dt)t.x=[...f.x]}
      t.x=add(t.x,t.v,dt);return
    }
    let goal,w,vt=f.v,face=f.face
    if(t.stage===BORN){const e=ease(t.t/MORE.born),R=MORE.far*(.35+.65*e)*e;goal=add(f.x,sideOf(t),R);const k=1-exp(-dt*30);t.x=add(t.x,f.v,dt);t.v=[...f.v];const n=add(t.x,sub(goal,t.x),k);if(!solid(n)||solid(t.x))t.x=n;if(foot)stand(f,t);t.face=[...f.face];return}
    if(t.stage===HOME){goal=f.x;w=6+t.t*14;face=unit(sub(f.x,t.x),f.face)}
    else if(t.stage===GOES&&t.to>=0&&!t.done){const r=s.f[t.to],a=swing([q.ahead[0],q.ahead[2]],side*.62);goal=add(r.x,[-a[0]*2.7,foot?max(0,MANNER[t.k].comes):MANNER[t.k].comes,-a[1]*2.7]);vt=r.v;w=26;face=unit(sub(r.x,t.x),f.face)}
    else{
      // Loose and alive: each breathes to its own time, and they are never a line.
      const h=q.beat*.19+t.k*.37,hold=!!pour,M=MANNER[t.k],near=hold?.92:M.turn+.2*wave(h),R=hold?4.6:M.far*MORE.far*(1+.24*wave(h*1.7+.2)),[x,z]=swing([q.ahead[0],q.ahead[2]],side*near)
      goal=add(f.x,[x*R,foot?0:hold?.4+side*.3:M.up+.8*wave(h*1.3+.4*t.k),z*R]);w=t.stage===GOES?9:5.2;const far=t.to>=0&&t.stage===GOES?s.f[t.to]:null
      if(far)face=unit(sub(far.x,t.x),f.face);else if(pour)face=pour.dir;else if(o&&len(sub(o.x,t.x))<26)face=unit(sub(o.x,t.x),f.face)
    }
    // Drawn to its place like a weight on a soft spring, together with you.
    const n=1/Math.pow((1+w*dt),2),d=sub(t.x,goal),r=sub(t.v,vt),g=[0,1,2].map(k=>r[k]+d[k]*w),x=[0,1,2].map(k=>(d[k]+g[k]*dt)*exp(-w*dt)),v=[0,1,2].map(k=>(r[k]-w*g[k]*dt)*exp(-w*dt)),to=add(add(goal,vt,dt),x);t.v=add(vt,v)
    if(t.thin>0||!solid(to))t.x=to
    else{let y=t.x,free=false;for(const k of [0,2,1]){const p=[...y];p[k]=to[k];if(!solid(p)){y=p;free=true}else t.v[k]=f.v[k]*.2}t.x=y;t.stuck+=dt;if(t.stuck>.5||!free&&t.stuck>.25){t.thin=.6;t.stuck=0}}
    if(!solid(t.x))t.stuck=max(0,t.stuck-dt*.5)
    if(foot&&!(t.stage===GOES&&!t.done&&MANNER[t.k].comes>0))stand(f,t);else if(t.x[1]<2.2&&f.x[1]>=2.1)t.x[1]=2.2
    t.face=unit(add(t.face,sub(face,t.face),1-exp(-dt*14)),f.face)
  }
  function stand(f,t){const y=floorAt(t.x,f.x[1]+1)??f.x[1],k=y>f.x[1]+2.5||y<f.x[1]-9?f.x[1]:y;t.x[1]+=(k-t.x[1])*.2}
  // The same fight in another arena: they come along where they stand beside you.
  function hand(to,{put=x=>x,speed=v=>[...v]}={}){
    if(!to)return;const T=to.all();st.forEach((q,i)=>{const p=T[i];if(!p)return
      const {two,...rest}=q;for(const k in rest)p[k]=Array.isArray(rest[k])?[...rest[k]]:rest[k]
      two.forEach((t,k)=>{const c=p.two[k];for(const n in t)c[n]=Array.isArray(t[n])?[...t[n]]:t[n];c.x=put(t.x);if(t.stage!==IN)c.v=limit(speed(limit(t.v)));c.shot=-999});p.beam=-1;p.ran=null
      two.forEach((t,k)=>Object.assign(t,one(k)));q.asked=q.ask=false;q.used=true;q.fist=q.fistFor=0})
  }
  return {hands,step,along,sees,fist,hand,all:()=>st,owner:i=>s.f[i],
    out:i=>out(st[i]),bodies:i=>st[i].two.filter(body).length,
    look(i){const q=st[i],f=s.f[i];if(!q?.gift)return null;const has=out(q);return {kind:'reemy',brother:false,name:has?MORE.home:MORE.name,cost:MORE.least,stage:has?2:q.rest>0?3:0,share:has?1:q.rest>0?1-q.rest/MORE.rest:min(1,f.charge/MORE.least),ready:has||q.rest<=0&&f.charge>=MORE.least,poor:!has&&f.charge<MORE.least,bound:false,gift:q.fist>0,out:has,seen:false}},
    print(mix,h){for(const q of st)if(q.gift){h=mix(h,q.seed);for(const v of [q.fist,q.held,q.rest])h=mix(h,Math.round(v*1e3));for(const t of q.two){h=mix(h,t.stage);for(const v of [...t.x,t.J,t.t])h=mix(h,Math.round(v*1e3))}}return h}}
}

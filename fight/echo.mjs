// Your echo: the one you were some seconds ago, still on your way behind you.
//
// Hold the button of Again and it steps out of you. The longer you hold, the later it runs: one, three, ten seconds (echo.law.mjs).
// It goes where you really went and strikes where you really struck. Whoever stands there now feels it.
// Tap, and you go back to where it is. Hold again, and it comes home.
//
// Rule: it stands on held seconds, never on light (echo.law.mjs): it takes up to six out of your hand, one of them goes at once and one
//       more for each second it stands. A blow of it gives one second to whoever is struck, and that is a push like any other given second
//       (loaded.mjs). What is left comes back into your hand. Its blow also costs your light, like the one beside you.
// Rule: whoever aims means the nearer of you two, and the same goes for everybody, a person and a machine (rattle: means). It is not dice:
//       an echo looks like you and casts no light on the ground. Who looks at it long enough, or strikes through it, knows, and is not
//       taken in by it again. Nobody changes whom they mean in the middle of a blow.
// Rule: an echo cannot be hurt and stops nothing. It is only light.
// Everything it remembers is plain and in `s.tempo.st[i].late`, so going back in time and one more window bring it along.
// Mass: no page, no clock on the wall and no dice.
import {DELAYS,LONGEST,SLACK,chosen,borrow,pays,gives,ends,lateIn} from './echo.law.mjs'
import {means} from './echo-rattle/laws.mjs'
import {GRAIN} from './seconds.mjs'
import {PUSH} from './loaded.mjs'
const {min,max,hypot,exp,abs,floor}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const unit=(a,or=[0,0,1])=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:or}
export const OUT='late',YOU=0,ECHO=1,KNOWS=2
export const LATE=Object.freeze({name:'Echo',tells:'You, some seconds ago, still on your way. Whoever aims may take it for you.',
  most:6,opens:1,least:1.5,      // s it takes out of the hand, s that go at once, and s there must be
  falls:9,                       // how fast it falls back behind you, and further back while you hold on
  reach:4.2,hit:4.5e5,gives:1,   // m, J of your light for a blow, and s that whoever is struck is given
  near:.8,keeps:1.1,sees:60,     // it must be this much nearer than you to be meant, may be this much further off before it is not, and m
  looks:1.5,cone:.97,sight:.2})  // s somebody must look at it to know, how close to the middle of their look, and s a machine sees late
const SWINGS=1
export function makeEcho({s,T,st,at,oldest,bubble,chip,friends,pay,say,busy,BITE,STEP,AGAIN}){
  const books=()=>T.secs,held=i=>books().hand[i]/GRAIN
  // How many of the delays there is a way for.
  const way=q=>{let n=0;for(const d of DELAYS)if(s.time-d>=oldest(q))n++;return n}
  const rests=q=>q.again===0||q.again===3
  const can=(f,q)=>s.phase==='fight'&&!busy(f)&&rests(q)&&(!!q.late||held(f.i)>=LATE.least&&way(q)>0)
  const list=()=>s.f.map(()=>0)
  function goes(f,q,d){
    borrow(books(),f.i,LATE.most*GRAIN);pays(books(),f.i,LATE.opens*GRAIN)
    q.late={by:f.i,d,lag:0,lost:0,part:0,x:[...f.x],v:[...f.v],face:[...f.face],is:SWINGS,hit:true,shape:0,mean:list(),look:list()}
    say('again',f.x,{by:f.i,part:OUT,late:d,left:lateIn(books(),f.i)/GRAIN})
  }
  /** It comes home, and what is left of its seconds with it. part: what to say, or nothing. */
  function home(i,part){const q=st[i],e=q.late;if(!e)return;const n=ends(books(),i);q.late=null;if(part)say('again',e.x,{by:i,part,left:n/GRAIN})}
  // What the finger says. ask: the name of the power came in this step. Comes back: whether you go back now.
  function asks(f,q,w,ask,over){
    const down=w.late===true,press=down&&!q.held;q.held=down
    if(over){q.down=-1;home(f.i,'home');return ask}
    if(press&&can(f,q)){q.down=0;q.had=!!q.late;q.did=false}
    if(q.down<0)return ask
    if(!down){const tap=!q.did;q.down=-1;return tap}
    q.down+=STEP;const k=chosen(q.down,q.had?1:way(q));if(!k)return false
    if(q.had){if(!q.did){q.did=true;home(f.i,'home')}}
    else if(!q.did){if(!can(f,q)){q.down=-1;return false}q.did=true;goes(f,q,DELAYS[k-1])}
    else if(q.late&&DELAYS[k-1]>q.late.d){q.late.d=DELAYS[k-1];say('again',q.late.x,{by:f.i,part:'later',late:q.late.d})}
    return false
  }
  // ---- after everybody moved
  function step(f,q,dt){
    const e=q.late;if(!e)return
    if(s.phase!=='fight'||f.out||f.within>=0){home(f.i,'home');return}
    const k=bubble(e.x);e.lost+=dt*(1-k);const goal=e.d+e.lost;e.lag+=(goal-e.lag)*(1-exp(-dt*LATE.falls));if(abs(goal-e.lag)<1e-3)e.lag=goal
    const p=at(q,s.time-e.lag);if(!p||e.lag>LONGEST+SLACK-.5){home(f.i,'home');return}
    e.x=p.x;e.v=p.v;e.face=p.face;const swings=!!(p.is&SWINGS),there=goal-e.lag<.1
    if(swings&&!(e.is&SWINGS)){e.hit=false;e.shape^=1}e.is=p.is
    if(there&&swings&&!e.hit)strikes(f,e)
    e.part+=dt*GRAIN;const n=floor(e.part+1e-9);e.part-=n;pays(books(),f.i,n);if(!lateIn(books(),f.i)){home(f.i,'spent');return}
    for(const r of s.f)if(r!==f&&!r.out&&!(r.within>=0)&&!friends(f,r))believes(r,f,e,dt)
  }
  function strikes(f,e){
    let o=null,near=LATE.reach;for(const r of s.f){if(r===f||r.out||r.within>=0||friends(f,r))continue;const d=sub(r.x,e.x),l=len(d);if(l<near&&(l<2||dot(d,e.face)/l>.2)){near=l;o=r}}
    if(!o)return;e.hit=true;const way=unit(sub(o.x,e.x),e.face),x=add(e.x,way,1.4),faces=dot(unit(o.face),way)<.2
    if(o.guard>=0&&faces||o.fist?.dodge){say('again',x,{by:f.i,to:o.i,part:'turned',late:e.d});return}
    const J=pay(f,LATE.hit),S=gives(books(),f.i,o.i,LATE.gives*GRAIN)/GRAIN,chips=J>0?chip(o,BITE*AGAIN.bite*J/LATE.hit,e.x,f.i,'push'):0
    o.p=add(o.p,[way[0],way[1]+.15,way[2]],o.mass*S*PUSH.each*(o.braced>s.time?.3:1));say('again',x,{by:f.i,to:o.i,part:'hit',late:e.d,shape:e.shape?'right':'left',energy:J,count:S,chips})
  }
  // ---- whom somebody means: the same for the late one and for the one beside you
  const through=(r,x)=>{const l=len(sub(r.x,x));if(r.act?.kind==='strike'&&r.act.live&&l<4.6||r.fist?.phase==='live'&&!r.fist.hit&&l<3.1)return true
    for(const b of s.beams)if(!b.done&&b.by===r.i){const t=dot(sub(x,b.from),b.dir);if(t>-1&&t<b.head+2&&len(sub(x,add(b.from,b.dir,t)))<3.2)return true}return false}
  const inBlow=r=>!!r.act||!!r.draw||!!r.pour||!!r.wind||!!r.fist?.move&&r.fist.phase!=='idle'
  function believes(r,f,e,dt){
    const i=r.i,was=e.mean[i],d=sub(e.x,r.x),l=len(d),real=len(sub(f.x,r.x))
    if(was===ECHO&&e.look[i]<LATE.looks&&through(r,e.x)){e.look[i]=LATE.looks;say('again',e.x,{by:f.i,to:i,part:'through'})}
    else if(l<LATE.sees&&dot(d,r.ahead??r.face)>LATE.cone*l)e.look[i]+=dt
    e.mean[i]=means(was,(l<real*(was===ECHO?LATE.keeps:LATE.near)&&l<LATE.sees&&r.target===f.i?1:0)|(e.look[i]>=LATE.looks-1e-9?2:0)|(inBlow(r)?4:0))
  }
  const other=i=>st[i]?.late??st[i]?.echo??null
  /** What somebody has before them: the one they mean, or that one's echo, which has no more to it than a place and a way. */
  function sees(r,o){
    if(!(o?.i>=0))return o;const e=other(o.i);if(!e?.mean||e.mean[r.i]!==ECHO||friends(o,r))return o
    const v=e.v??[0,0,0];return {i:-1,side:-1,x:[...e.x],v:[...v],p:v.map(k=>k*o.mass),mass:o.mass,guard:-1,act:null}
  }
  /** The same for a machine, which sees everything a little late. rec: what it would have seen of the real one. */
  function seen(r,rec){
    if(!rec||!(rec.i>=0))return rec;const e=other(rec.i);if(!e?.mean||e.mean[r.i]!==ECHO||friends(s.f[rec.i],r))return rec
    const v=e.v??[0,0,0];return {...rec,x:add(e.x,v,-LATE.sight),v:[...v],live:false,guard:-1,draw:false,gather:false}
  }
  return {asks,step,home,believes,sees,seen,list,can:i=>can(s.f[i],st[i]),far:q=>q.late?q.late.lag:AGAIN.back,
    // A machine lets one out when it holds seconds and somebody strikes near it.
    minds(f,q){const o=f.target>=0?s.f[f.target]:null;return !!o&&!q.late&&held(f.i)>=LATE.least+.3&&can(f,q)&&(!!o.act||!!o.draw||!!o.pour||!!o.fist?.move)&&len(sub(o.x,f.x))<40},goes:(f,q)=>goes(f,q,DELAYS[0]),
    look(i){const q=st[i],e=q.late;return {out:!!e,late:e?e.lag:0,d:e?e.d:0,left:lateIn(books(),i)/GRAIN,can:can(s.f[i],q),down:max(0,q.down)}},
    print(m){for(const q of st)if(q.late){m(q.late.lag);m(q.late.part);q.late.x.forEach(m);q.late.mean.forEach(m);q.late.look.forEach(m)}}}
}

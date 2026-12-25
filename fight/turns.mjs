// A crowd that takes turns, and a manner of fighting for each of the family.
// Rule (turns-rattle, whole numbers): who may go at somebody now. At most two at once, only one of them from behind, and nobody while they are getting up.
// The rest wait where they can be seen. Hands that came in from outside are never touched, and a person fighting somebody takes one of the two places.
// Off unless an arena is opened with {owns}. No page, no clock, no chance of its own: the arena hands in its dice.
import {turn} from './turns-rattle/laws.mjs'
import {keep} from './kept.mjs'
const {hypot,min,max,ceil,abs,cos,sin,PI}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]},cap=(v,m=1)=>max(-m,min(m,v))
export const WAITING=0,GOING=1,RESTING=2
// Seconds: a turn, the rest after it, and the breath between two turns at the same one. A person gets a longer breath.
export const TIMES=Object.freeze({turn:[1.5,1.1],rest:[.6,.7],breath:.25,person:.7,back:.8})
// The first round begins on the street with hands: this long down there, then this long to rise. Whoever has a person high above them does not wait for it.
export const STREET=Object.freeze({hands:8,rise:12,high:16,y:2})
export const rising=t=>{const k=max(0,min(1,(t-STREET.hands)/STREET.rise));return k*k*(3-2*k)}
export const places=(foes,own=1)=>max(1,min(2,ceil(foes/max(1,own)/2)))
export const behind=(v,x)=>{const f=[v.face[0],0,v.face[2]],d=[x[0]-v.x[0],0,x[2]-v.x[2]],a=len(f),b=len(d);return a>1e-6&&b>1e-6&&(f[0]*d[0]+f[2]*d[2])/(a*b)<-.25}
// How each one fights when nobody is at the controls. near: metres from the other. up: metres above them. circle: how much they go round. boost: whether they fly hard at it.
// keeps: whether they back off hard when somebody comes too close. swing: the blow they like best. power: what they do with light instead of what a machine would have picked. wait: where they stand when it is not their turn.
export const MANNERS=Object.freeze({
  chai:Object.freeze({near:11,up:0,circle:.05,boost:true,swing:'down',power:'blow',wait:26}),            // straight in, and there she stays
  mei:Object.freeze({near:26,up:13,circle:1.25,boost:true,swing:'circle',power:'step',wait:46}),          // always going round, always above
  ra:Object.freeze({near:60,up:9,circle:.18,boost:false,keeps:true,swing:'up',power:'beam',shoots:42,wait:64}),      // far off and still, with a light in her hand
  reemy:Object.freeze({near:13,out:44,beat:1.7,up:3,circle:.45,boost:true,swing:'zed',power:null,wait:36}), // in, and out, and in
  deji:Object.freeze({near:9,up:-7,circle:0,boost:false,swing:'right',power:'hurl',wait:30}),             // walks at you from below, and throws the city
  wizard:Object.freeze({near:36,up:24,circle:.35,boost:false,keeps:true,swing:'triangle',power:'well',wait:52})       // high over everybody, and in no hurry
})
export const SWINGS=Object.freeze({up:[[0,0,0],[0,1,.14]],down:[[0,1,0],[0,0,.12]],right:[[0,0,0],[1,0,.16]],circle:Array.from({length:21},(_,k)=>[Math.cos(k/10*Math.PI),Math.sin(k/10*Math.PI),.2*k/20]),triangle:[[0,0,0],[.5,.9,.06],[1,0,.12],[0,0,.18]],zed:[[0,1,0],[1,1,.05],[0,0,.1],[1,0,.15]]})
export function makeTurns({s,kinds,friends,dice,read,price,solid=()=>false}){
  // Everybody is put down on the nearest open piece of street, facing the middle, before anybody has moved.
  const open=(x,z)=>{for(const y of [STREET.y-1,STREET.y,STREET.y+1.6])for(const [a,b] of [[0,0],[1.2,0],[-1.2,0],[0,1.2],[0,-1.2]])if(solid([x+a,y,z+b]))return false;return true}
  const down=f=>{for(let r=0;r<60;r+=1.5)for(let k=0;k<(r?12:1);k++){const x=f.x[0]+cos(k*PI/6)*r,z=f.x[2]+sin(k*PI/6)*r;if(open(x,z)&&s.f.every(o=>o===f||o.x[1]>STREET.y||hypot(o.x[0]-x,o.x[2]-z)>4)){f.x=[x,STREET.y,z];if(f.home)f.home=[...f.x];return}}}
  const many=s.f.length>2&&!s.climb;if(many)for(const f of s.f)down(f) // a duel begins where it always did, and so does a fight that has a climb of its own
  const st=s.f.map((f,i)=>({stage:WAITING,t:0,for:0,since:i*.01,at:-1,side:i%2?1:-1,swap:1+i*.31,look:i*.09,may:true,flown:false,calm:-1})),breath=s.f.map(()=>0),swings=Object.fromEntries(Object.entries(SWINGS).map(([k,v])=>[k,read(v)]))
  s.turns=st;let last=0
  keep(st,()=>({set:[last],held:[dice,breath]}),v=>{[last]=v}) // the dice, the clock and the breath between two turns go back with the fight
  const here=o=>!o.out&&!(o.within>=0),apart=(a,b)=>len(sub(a.x,b.x)),busy=f=>!!(f.act||f.draw||f.step||f.hold),stopped=f=>!here(f)||f.down>0||f.heldBy.length>0
  // How high to be: on the street at first, and more and more where they like it. Somebody who flies is followed at once.
  const lift=v=>!many||s.round>1||v.x[1]>STREET.high&&!!s.flown[v.i]?1:rising(s.time),level=(v,M)=>{const k=lift(v);return 1.5+(v.x[1]+M.up-1.5)*k}
  // Where somebody of this manner would rather be: `near` metres off, `up` above, going round.
  function drift(f,v,q,M,near){const d=sub(v.x,f.x),far=len(d),n=unit([d[0],0,d[2]]);return unit([n[0]*cap((far-near)/12)+n[2]*M.circle*q.side,cap((level(v,M)-f.x[1])/9,1.1),n[2]*cap((far-near)/12)-n[0]*M.circle*q.side])}
  function manner(f,v,q,h,M){
    if(busy(f)||f.heldBy.length||h.act||h.throw)return h
    const far=apart(f,v),beat=M.beat?(s.time/M.beat+f.i*.37)%1:0,near=M.out&&beat>.45?M.out:M.near,w=drift(f,v,q,M,near),out={...h,move:unit([0,1,2].map(k=>h.move[k]*.3+w[k])),boost:M.boost?far>near*1.3||M.circle>1:far>125||!!M.keeps&&far<near*.6}
    if(h.power&&h.power!=='step'){if(M.power==='blow'){out.power=null;out.stroke=swings[M.swing]}else if(M.power&&f.charge>=price[M.power]&&!(M.power==='step'&&far<24))out.power=M.power}
    else if(h.stroke){if(M.shoots&&far>M.shoots&&f.charge>=price.beam*1.1){out.stroke=null;out.power='beam'}else if(dice()<.6)out.stroke=swings[M.swing]}
    return out
  }
  // It is not their turn: no blow, no light, and a place to stand where the one in the middle can see them.
  function wait(f,v,q,h,M){
    if(busy(f)||f.heldBy.length||h.act)return h
    const far=apart(f,v),from=unit([f.x[0]-v.x[0],0,f.x[2]-v.x[2]]),face=unit([v.face[0],0,v.face[2]]),c=from[0]*face[0]+from[2]*face[2],turnTo=from[0]*face[2]-from[2]*face[0]
    const round=c<.2?(turnTo>=0?1:-1)*1.1:.22*q.side,w=drift(f,v,q,{...M,circle:0},M.wait),move=unit([w[0]+from[2]*round,w[1],w[2]-from[0]*round])
    return {...h,move:move.map(x=>x*(abs(far-M.wait)<10&&c>=.2?.45:1)),boost:far>M.wait+45,stroke:null,power:null,grab:null,gather:h.gather,bear:false,will:false}
  }
  // Hands first: feet on the street, no light thrown and nobody carried off.
  const street=(f,h,M)=>({...h,move:[h.move[0],cap((1.5-f.x[1])/9),h.move[2]],boost:false,power:null,grab:null,gather:false,stroke:h.power&&!h.stroke?swings[M?.swing??'right']:h.stroke})
  const plain=Object.freeze({near:28,up:4,circle:.4,boost:true,wait:40})
  return {st,
    // `machine(f)`: nobody is at the controls of this one.
    hands(u,machine){
      const dt=max(0,s.time-last);last=s.time;if(s.phase!=='fight'){for(const q of st)q.may=true;return}
      // One of many picks whoever has the fewest on them already, not only whoever is nearest.
      const on=s.f.map(()=>0);for(const f of s.f)if(here(f)&&f.target>=0)on[f.target]++
      for(const f of s.f){const q=st[f.i];if(!machine(f)||!here(f)||busy(f)||s.time<q.look)continue
        q.look=s.time+.55;let best=null,least=Infinity;for(const o of s.f){if(o===f||!here(o)||friends(o,f))continue;const worth=(apart(f,o)+18)*(1+.55*(on[o.i]-(o.i===f.target?1:0)))*(o.i===f.target?.72:1);if(worth<least){least=worth;best=o}}
        if(best&&best.i!==f.target){if(f.target>=0)on[f.target]--;f.target=best.i;on[best.i]++}}
      const after=s.f.map(()=>[]);for(const f of s.f){const v=f.target;if(here(f)&&v>=0&&here(s.f[v])&&!friends(s.f[v],f))after[v].push(f)}
      for(const v of s.f){const all=after[v.i],crowd=all.filter(machine);if(!all.length)continue
        if(all.length<2){const f=crowd[0];if(f){const q=st[f.i];if(q.stage!==GOING||q.at!==v.i){q.stage=GOING;q.t=0;q.for=TIMES.turn[0]+TIMES.turn[1]*dice()}q.at=v.i;q.may=true}continue}
        const room=places(s.f.filter(o=>!friends(o,v)).length,s.f.filter(o=>friends(o,v)).length),flown=all.filter(f=>!machine(f)&&apart(f,v)<70);let taken=min(room,flown.length),back=flown.filter(f=>behind(v,f.x)).length
        const step=(f,facts)=>{const q=st[f.i],now=turn(q.stage,facts);if(now!==q.stage){if(q.stage===GOING)breath[v.i]=s.time+(machine(v)?TIMES.breath:TIMES.person);q.stage=now;q.t=0;q.for=now===GOING?TIMES.turn[0]+TIMES.turn[1]*dice():now===RESTING?TIMES.rest[0]+TIMES.rest[1]*dice():0;if(now===WAITING)q.since=s.time}return now}
        for(const f of crowd){const q=st[f.i];if(q.at!==v.i){q.at=v.i;if(q.stage===GOING)step(f,16)}}
        for(const f of crowd){const q=st[f.i];if(q.stage!==GOING)continue
          const over=taken>=room&&!busy(f),long=q.t>q.for&&(!busy(f)||q.t>q.for+1.6);if(step(f,(long?4:0)|(stopped(f)||over?16:0))===GOING){taken++;q.may=true;if(behind(v,f.x)&&++back>1&&!busy(f))q.may=false}}
        const line=crowd.filter(f=>st[f.i].stage===WAITING&&!stopped(f)).sort((a,b)=>st[a.i].since-st[b.i].since||a.i-b.i)
        for(const f of crowd){const q=st[f.i];if(q.stage===GOING)continue
          const back_=behind(v,f.x),place=taken<room&&v.down<=0&&s.time>=breath[v.i]&&!(back_&&back>0);if(step(f,(place?1:0)|(f===line[0]?2:0)|(q.t>q.for?8:0)|(stopped(f)?16:0))===GOING){taken++;q.may=true;if(back_)back++;line.shift()}}
        for(const f of crowd)if(st[f.i].stage!==GOING)st[f.i].may=false
      }
      // A machine that gets its body back first takes a breath: no blow and no light in the moment a person let go.
      for(const f of s.f){const q=st[f.i],m=machine(f);q.t+=dt;if(m&&q.flown)q.calm=s.time+TIMES.back;q.flown=!m;if(!m||!here(f))continue
        if(s.time>q.swap){q.swap=s.time+1.1+1.8*dice();q.side=dice()<.5?-1:1}
        const v=f.target>=0?s.f[f.target]:null,M=MANNERS[kinds[f.i]],hush=h=>s.time<q.calm?{...h,stroke:null,power:null,grab:null,gather:false}:h;if(!v||!here(v)||friends(v,f)){u[f.i]=hush(u[f.i]);continue}
        u[f.i]=q.may?M?manner(f,v,q,u[f.i],M):u[f.i]:wait(f,v,q,u[f.i],M??plain);if(lift(v)<.15)u[f.i]=street(f,u[f.i],M);u[f.i]=hush(u[f.i])}
    },
    may:i=>st[i].may&&s.time>=st[i].calm,
    print(mix,h){for(const q of st)for(const v of [q.stage,q.t*1e3,q.at,q.side,q.look*1e3])h=mix(h,Math.round(v));return h}
  }
}

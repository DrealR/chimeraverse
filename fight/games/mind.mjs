import {keep} from '../kept.mjs'
// A small mind of rules for each of the thirty. It sees what anybody could see from where it floats, it takes a breath to notice,
// and it answers with the same presses a hand on a pad gives. No model, no wish to know what the others will press next.
//
// Rule: a mind never touches a body. It returns a press; the arena decides what comes of it.
import {WAYS} from './ways.mjs'
import {NEED} from './grow.mjs'
import {lots} from './dice.mjs'
const {hypot,min,max,PI,cos,sin}=Math
export const cuts=[[[0,0,0],[1,0,.1]],[[1,0,0],[0,0,.12]],[[0,0,0],[0,1,.1]],[[0,1,0],[0,0,.09]]]
export const heavy=[[0,1.4,0],[0,0,.11]]
const none=()=>({move:[0,0,0],boost:false,stroke:null,guard:false,power:null})
const to=(a,b)=>[b[0]-a[0],b[1]-a[1],b[2]-a[2]],unit=d=>{const l=hypot(...d);return l>1e-6?d.map(v=>v/l):[0,0,1]}
export const BEHIND=.25 // how often somebody notices what comes from behind them, beside what comes from in front
export const dome=R=>R*.75+30 // m the ring of light is high, over a circle that wide
export const TIME=.3 // s somebody needs to be sure of a guard
export const AGAIN=1.4 // s between two pushes, and between two pulls
export const AWAY=70 // m somebody keeps from a foe while they fill up
export const MEET=52 // m two lights need in front of them to become one before they strike
export const PAST=.75 // s somebody flies on after running into a foe
export const PLAIN=Object.freeze({cut:.22,hold:.2,beam:.2}) // how often somebody uses what everybody has, beside what they are good at
export const SPARE=6e6 // J somebody keeps back before they spend a light they are not good at

// The fast stones of this step, over 90 m/s and in nobody's hand: looked for once, and not once for every mind.
export function swiftOf(s){let at=-1,list=[];return keep(()=>{if(at===s.tick)return list;at=s.tick;list=[];const L=s.loose;for(let n=0,j=0;n<L.n;n++,j+=3){if(L.mode[n]!==0)continue;const x=L.v[j],y=L.v[j+1],z=L.v[j+2];if(x*x+y*y+z*z>8099&&hypot(x,y,z)>90)list.push(n)}return list},()=>({set:[at,list],held:[]}),v=>{[at,list]=v})}
export function mind(i,{s,grow,bond,left,temper,seed,ring,roofAt,swift=swiftOf(s)}){
  const lot=lots(seed^Math.imul(i+1,0x9e3779b1)),me=s.f[i],care=temper.care
  let at=lot.next()*.4,plan={kind:'circle'},aim=-1,look=0,guard=0,side=lot.yes(.5)?1:-1,turn=0,high=10+lot.next()*30,cut=0,off=0,pushed=0,pulled=0,busy=0,wanted=0,back=0,was=[...me.x],still=0,burst=0,tries=0,out=[0,1,0]
  const others=()=>s.f.filter(o=>o.i!==i&&!o.out&&o.within<0),foes=()=>others().filter(o=>o.side!==me.side&&!bond.calm(i,o.i))
  const facing=(a,b)=>{const d=unit(to(a.x,b.x));return a.face[0]*d[0]+a.face[1]*d[1]+a.face[2]*d[2]} // 1: a looks at b. -1: a has its back to b
  const sees=o=>facing(me,o)>-.1||lot.yes(BEHIND)
  const close=()=>temper.first==='cut'||temper.first==='ram' // who has to come near to do anything looks for a back
  const gapTo=o=>hypot(o.x[0]-me.x[0],o.x[1]-me.x[1],o.x[2]-me.x[2])
  // A mate who knows light as well. Two of those stay near each other, because only from near can two lights become one.
  const pal=()=>{if(!grow.knows(i,'beam'))return null;let best=null;for(const j of bond.mates(i))if(grow.knows(j,'beam')&&!s.f[j].out&&(!best||gapTo(s.f[j])<gapTo(best)))best=s.f[j];return best}
  // Whom to face. A mate in trouble first, then whoever is near, tired, or already busy with my side.
  function choose(list){
    const mates=bond.mates(i);let best=null,most=-1e9
    for(const o of list){
      const g=gapTo(o),grabs=o.hold?.to>=0&&s.f[o.hold.to].side===me.side,kept=o.heldBy.some(k=>s.f[k].side===me.side)
      const many=s.f.reduce((n,f)=>n+(f!==me&&!f.out&&f.side!==me.side&&f.target===o.i),0)
      const v=-g/70+(1-left(o))*(temper.kind?.3:1.1)+(grabs?3:0)+(kept?2.4:0)+(mates.some(j=>s.f[j].target===o.i)?.9:0)+(o.target===i?close()?-.2:.5:0)+(close()?-.55*facing(o,me):0)+(o.draw&&grow.knows(i,'ram')&&g>38&&g<150?1.2:0)-bond.trust(i,o.i)*1.4-.28*many-(bond.team(o.i).length-1)*(mates.length?.05:temper.alone?.45:.2)+(o.i===aim?.35:0)
      if(v>most){most=v;best=o}
    }
    return best
  }
  const few=()=>new Set(s.f.filter(o=>!o.out).map(o=>o.side)).size<4 // near the end nobody is too good for plain hands
  // Which way of the ones I have. Each works from somewhere, and a hand that has done it often picks it up more readily.
  function pick(o,g){
    const list=[],own=grow.ways(i),spare=me.charge,p=pal(),two=!!p&&p.charge>WAYS.beam.light&&gapTo(p)<50&&g>MEET
    for(const k of own){const w=WAYS[k],l=grow.knows(i,k);if(g<w.from||g>w.to||k==='push'&&s.time<pushed||spare<w.light+(k==='step'?1e6:0))continue
      if(k==='beam'&&p&&!two&&lot.yes(.96))continue // one light alone is worth less than two: wait until theirs is ready
      let v=1+.3*(l-1);if(k===temper.first)v*=1.7
      if(o.guard>=0)v*=k==='hold'?2.4:k==='cut'||k==='ram'?.35:k==='beam'?.6:1
      if(o.heldBy.some(j=>s.f[j].side===me.side))v*=k==='cut'||k==='ram'?3:.25
      if(o.down>0)v*=k==='ram'||k==='cut'||k==='beam'||k==='stone'?1.5:1
      if(k==='stone'&&(o.draw||o.hold||hypot(...o.v)<60))v*=2.2 // stones need a moment to arrive: best on somebody who is busy or slow
      if(k==='beam'&&two)v*=4
      if(k==='push'&&bond.mates(i).length)v*=1.2
      list.push([k,v])}
    // What everybody has. Near the end nobody is too good for it.
    if(!own.includes('cut')&&(g<16||g<40&&few()))list.push(['cut',(few()?1:PLAIN.cut)*(o.guard>=0?.3:1)])
    if(!own.includes('hold')&&g<WAYS.hold.to*.6&&me.handWait<=0)list.push(['hold',PLAIN.hold*(o.guard>=0?2.4:1)])
    if(!own.includes('beam')&&g>WAYS.beam.from&&g<WAYS.beam.to&&spare>WAYS.beam.light+SPARE)list.push(['beam',PLAIN.beam*(o.guard>=0?.6:1)])
    if(!list.length)return null
    // A blade on a raised guard comes back at you. Whoever takes care waits until it sinks.
    if(o.guard>=0&&g<40&&list.every(([k])=>k==='cut'||k==='ram')&&lot.yes(care))return null
    let r=lot.next()*list.reduce((n,l)=>n+l[1],0);for(const [k,v] of list)if((r-=v)<=0)return k
    return list[0][0]
  }
  // The faster it comes, the less often a hand is up in time.
  const soon=(o,g)=>{const d=unit(to(o.x,me.x)),v=(o.v[0]-me.v[0])*d[0]+(o.v[1]-me.v[1])*d[1]+(o.v[2]-me.v[2])*d[2];return min(1,g/max(1,v)/TIME)}
  // What an open eye catches: a blade already coming, a hand full of light, stones off the ground. Not always, and never at once.
  function danger(list){
    for(const o of list){const g=gapTo(o),mine=o.target===i||o.act?.at===i
      // Somebody who draws light flies at less than half their speed for it. All your speed is the answer to that.
      if(o.draw&&g>38&&g<150&&grow.knows(i,'ram')&&!me.act&&lot.yes(.35+.4*temper.bold)){plan={kind:'ram',to:o.i,since:s.time};aim=o.i;return true}
      if(!(o.act?.at===i||o.draw&&mine)||!sees(o))continue
      if(o.act?.kind==='strike'&&o.act.at===i&&g<90&&lot.yes(care*soon(o,g))){guard=max(guard,s.time+.18+g/420);return true}
      if(o.act?.kind==='grab'&&o.act.at===i&&g<40&&g>9&&lot.yes(care*.5)){plan={kind:'cut',to:o.i,since:s.time};return true}
      if(o.draw&&mine&&g<200&&lot.yes(care)){if(grow.knows(i,'step')&&me.charge>8e6&&g>40){plan={kind:'step',to:o.i,since:s.time};return true}guard=max(guard,s.time+.5);return true}
    }
    // Stones: up with the guard, or out of their way, across, whichever hand is free.
    const c=stones();if(c&&lot.yes(care)){if(me.guardWait<=0&&lot.yes(.5)){guard=max(guard,s.time+.32);return true}const q=unit([c[2],.35*side,-c[0]]).map(v=>v*side);plan={kind:'dodge',to:aim>=0?aim:list[0].i,since:s.time,d:q};return true}
    return false
  }
  // Stones on their way to me, less than a third of a second off.
  function stones(){
    const L=s.loose;if(!L)return null
    for(const n of swift()){const j=n*3;if(L.by[n]===i||s.f[L.by[n]]?.side===me.side)continue;const x=me.x[0]-L.x[j],y=me.x[1]-L.x[j+1],z=me.x[2]-L.x[j+2],d=hypot(x,y,z);if(d>45||d<2)continue
      const v=(x*(L.v[j]-me.v[0])+y*(L.v[j+1]-me.v[1])+z*(L.v[j+2]-me.v[2]))/d;if(v>70&&d/v<.33)return [x/d,y/d,z/d]}
    return null
  }
  function decide(){
    const list=foes();if(!list.length){plan={kind:'circle'};return}
    let near=1e9;for(const o of list)near=min(near,gapTo(o))
    if(danger(list))return
    // A mate draws light: whatever I was about to do, mine goes with it, and the two become one.
    if(plan.kind!=='grow'&&plan.kind!=='give'&&me.charge>WAYS.beam.light&&(grow.knows(i,'beam')||lot.yes(.5)))for(const j of bond.mates(i)){
      const q=s.f[j].draw,o=q&&s.f[q.at];if(!o||o.out||o.side===me.side||gapTo(s.f[j])>58||gapTo(o)<MEET-6||gapTo(o)>WAYS.beam.to)continue
      aim=o.i;plan={kind:'beam',to:aim,since:s.time};return}
    if(s.time>look||aim<0||s.f[aim].out||s.f[aim].side===me.side){const o=choose(list);aim=o?.i??-1;look=s.time+.7+lot.next()*.8}
    if(aim<0)return
    if(plan.to>=0&&plan.kind!=='circle'&&s.time-plan.since<(plan.kind==='ram'?1.6:plan.kind==='beside'?2.2:.9)&&!s.f[plan.to].out)return
    const o=s.f[aim],g=gapTo(o),mates=bond.mates(i),next=grow.next(i)
    // A mate about to fall gets light from a full hand, when nobody is close.
    if(near>30&&me.charge>15e6){const m=mates.find(j=>s.f[j].charge<4e6&&gapTo(s.f[j])<60&&!s.f[j].down);if(m>=0){plan={kind:'give',to:m,since:s.time};return}}
    if(next&&near>30&&s.time>busy){busy=s.time+3;if(me.charge<next.cost+1e6||me.charge>=next.cost){plan={kind:'grow',to:aim,since:s.time,cost:next.cost};return}}
    // Too far from my mate of light: back to them, before anything else.
    const p=pal();if(p&&gapTo(p)>46&&s.time>back){back=s.time+2.6;plan={kind:'beside',to:p.i,since:s.time};return}
    const need=p?WAYS.beam.light+1e6:4e6;if(me.charge<need&&near>22&&s.time>wanted){wanted=s.time+2.5;plan={kind:'fill',to:aim,since:s.time,most:max(need+3e6,9e6+lot.next()*9e6)};return}
    const way=pick(o,g);if(way&&lot.yes(.55+.35*temper.bold)){plan={kind:way,to:aim,since:s.time};return}
    plan={kind:'circle',to:aim,since:s.time}
  }
  // On the way in, and up goes a guard: whoever sees it in time turns off.
  function turned(o,g){if(o.guard<0||g>50||me.act||plan.sure)return false;if(!lot.yes(care)){plan.sure=true;return false}off=s.time+.4;plan={kind:'circle',to:o.i,since:s.time};return true}
  function go(o,want,boost,k=1){const d=to(me.x,o.x),l=hypot(...d)||1;return {move:d.map(v=>v/l*k*(l>want?1:-.5)),boost:boost&&l>want+16}}
  function circle(o,least=0){
    if(s.time>turn){side=lot.yes(.5)?1:-1;high=8+lot.next()*34;turn=s.time+.8+lot.next()*1.6}
    // From where its first way works, closer as the city gets smaller, and well away for a moment after a blow: in, and out again.
    const p=pal(),first=WAYS[temper.first],want=s.time<off?34:max(9,(p?88:min(60,first.from+(first.to-first.from)*.18))*min(1,.3+ring()/220),least),d=to(me.x,o.x),l=hypot(d[0],d[2])||1,a=min(.9,max(-.6,(l-want)*.03)),b=side*.55
    const far=p?gapTo(p):0,c=far>28?unit(to(me.x,p.x)).map(v=>v*min(1,(far-28)*.04)):[0,0,0]
    return {move:[(d[0]*a-d[2]*b)/l+c[0],(max(high,min(o.x[1],roof()-8))-me.x[1])*.04+c[1]*.5,(d[2]*a+d[0]*b)/l+c[2]],boost:l>want+40||far>90}
  }
  const roof=roofAt??(()=>dome(ring()))
  const inside=u=>{const r=hypot(me.x[0],me.x[2]),R=ring(),H=roof();if(r<R-6&&me.x[1]>3&&me.x[1]<H-6)return u;const k=r>R-6?1:0;return {...u,move:[u.move[0]*(1-k)-me.x[0]/(r||1)*k,me.x[1]<=3?.5:me.x[1]>H-6?-.8:u.move[1],u.move[2]*(1-k)-me.x[2]/(r||1)*k],boost:r>R+14||u.boost}}
  // Shut in by walls: a slow body cannot leave a room, a fast one goes through the wall. After half a second without a way out, burst.
  function free(u){
    if(hypot(me.x[0]-was[0],me.x[1]-was[1],me.x[2]-was[2])>2.5||hypot(...u.move)<.3&&!u.power&&!u.stroke||u.guard||u.gather||me.act||me.draw||me.down>0){was=[...me.x];still=s.time}
    if(s.time-still>.5&&!(s.time<burst)){burst=s.time+.55;still=s.time;tries++;const h=lot.next()*2*PI,home=unit([-me.x[0],0,-me.x[2]]);out=lot.yes(.5)?unit([cos(h),.5+lot.next(),sin(h)]):unit([home[0],.6,home[2]])}
    if(!(s.time<burst)){if(s.time>burst+1)tries=0;return u}
    // A second try in the same room: take a piece of the wall in the hand, and throw it away.
    const pry=tries>1&&s.tick%12===0,held=me.grip?.piece||me.hold
    return {...u,move:out,boost:true,guard:false,gather:false,stroke:null,power:null,...(tries>1?{target:undefined,aim:out}:null),...(pry?held?{throw:out}:{grab:true}:null)}
  }
  // Everything somebody does, they do on the wing. Where a press has no way of its own, it goes on the way the body is going.
  const uses=u=>u.stroke||u.guard||u.power||u.grab||u.push||u.pull||u.gather||u.throw||u.act
  const going=u=>{if(!uses(u)||hypot(...u.move)>.3)return u;const v=hypot(...me.v),flat=hypot(me.face[0],me.face[2]);return {...u,move:v>4?me.v.map(x=>x/v):flat>.3?[me.face[2]*side,.1,-me.face[0]*side]:[side,.1,0]}}
  return keep(function press(){return going(free(think()))},()=>({set:[at,plan,aim,look,guard,side,turn,high,cut,off,pushed,pulled,busy,wanted,back,was,still,burst,tries,out],held:[lot.next]}),v=>{[at,plan,aim,look,guard,side,turn,high,cut,off,pushed,pulled,busy,wanted,back,was,still,burst,tries,out]=v})
  function think(){
    if(me.out||s.phase!=='fight')return none()
    const u={...none(),target:aim>=0&&!s.f[aim].out&&s.f[aim].side!==me.side?aim:undefined}
    // In somebody's hands: pull away, and turn the hold round when it tires.
    const by=me.heldBy.find(k=>s.f[k].side!==me.side)
    if(by>=0){const d=unit(to(s.f[by].x,me.x));plan={kind:'circle'};return {...u,move:d,boost:me.charge>2e6,grab:s.tick%36===0,target:by}}
    if(me.hold?.to>=0&&s.f[me.hold.to].side!==me.side){
      const o=s.f[me.hold.to],m=bond.mates(i).filter(j=>gapTo(s.f[j])<75&&s.f[j].down<=0&&!s.f[j].heldBy.length).sort((a,b)=>gapTo(s.f[a])-gapTo(s.f[b]))[0]
      const age=me.hold.age
      if(m>=0){ // hold them still for a mate, then hand them over
        const f=s.f[m];if(age<1&&gapTo(f)<60)return {...u,target:o.i,move:unit(to(me.x,f.x)).map(v=>v*.4)}
        if(age>.25)return {...u,target:o.i,throw:unit(to(o.x,[f.x[0]+f.v[0]*.2,f.x[1]+f.v[1]*.2+2,f.x[2]+f.v[2]*.2]))}
      }
      if(age>.35&&foes().some(e=>e.i!==o.i&&gapTo(e)<110))return {...u,target:o.i,throw:true}
      if(me.x[1]<7||age>1.1)return {...u,target:o.i,throw:[me.face[0]*.4,-1,me.face[2]*.4]}
      return {...u,target:o.i,move:[0,-1,0],boost:true}
    }
    if(s.time>=at){at=s.time+.13+lot.next()*(.12+.16*(1-care));decide()}
    if(s.time<guard&&!me.act&&!me.draw&&!me.step){const o=aim>=0?s.f[aim]:null;return inside({...u,...(o?circle(o):null),boost:false,guard:true})}
    const o=plan.to>=0?s.f[plan.to]:null
    const mate=plan.kind==='give'||plan.kind==='beside';if(!o||o.out||!mate&&o.side===me.side){plan={kind:'circle'};if(aim>=0&&!s.f[aim].out)return inside({...u,...circle(s.f[aim])});return inside(u)}
    const g=gapTo(o),since=s.time-plan.since;if(!mate)u.target=o.i;else if(plan.kind==='beside'&&aim>=0&&!s.f[aim].out)u.target=aim
    switch(plan.kind){
      case 'beside': if(since>2.2||g<26||o.side!==me.side){plan={kind:'circle',to:aim,since:s.time};return inside(u)}return inside({...u,...go(o,0,true)})
      case 'give': if(since>1.2||g>70||me.charge<9e6){plan={kind:'circle'};return u}return inside({...u,...go(o,14,true),act:'give',mate:o.i})
      case 'grow': case 'fill': {
        const close=foes().some(e=>gapTo(e)<(plan.kind==='grow'?20:26)||e.act?.at===i),done=plan.kind==='fill'?me.charge>=plan.most:!grow.next(i)
        if(close||done||since>4){plan={kind:'circle',to:aim,since:s.time};return inside({...u,...circle(o)})}return inside({...u,...circle(o,AWAY),boost:false,gather:true})}
      case 'cut': if(turned(o,g))return inside({...u,...circle(o)});if(me.wait<=0&&!me.act&&!me.down&&g<24)u.stroke=cuts[cut++&3];if(u.stroke&&(!lot.yes(.5+.2*grow.knows(i,'cut')))){off=s.time+.5+care;plan={kind:'circle',to:o.i,since:s.time}}return inside({...u,...go(o,5,true)})
      case 'ram': {const d=unit(to(me.x,o.x)),shut=(me.v[0]-o.v[0])*d[0]+(me.v[1]-o.v[1])*d[1]+(me.v[2]-o.v[2])*d[2]
        if(me.act)return {...u,...go(o,0,true)};if(turned(o,g))return inside({...u,...circle(o)});if(shut>150&&g<shut*.34||g<16){u.stroke=heavy;off=s.time+.7+care;plan={kind:shut>150?'past':'circle',to:o.i,since:s.time,d:[d[0],max(d[1],.12),d[2]]}}return {...u,...go(o,0,true)}}
      // Through, and out on the other side with the speed that is left.
      case 'past': if(since>PAST){plan={kind:'circle',to:o.i,since:s.time};return inside({...u,...circle(o)})}return inside({...u,move:plan.d,boost:true})
      // Too far to take hold of: pull them a little nearer first, on the way in.
      case 'hold': if(g>34&&g<WAYS.hold.to&&s.time>pulled&&me.charge>SPARE&&since<.12){if(since>.05)pulled=s.time+AGAIN;return {...u,...go(o,0,true),pull:true}}
        if(!me.act&&me.handWait<=0&&g<(grow.knows(i,'hold')>1?34:24)){u.grab=true;plan={kind:'circle',to:o.i,since:s.time}}return {...u,...go(o,0,true)}
      case 'push': pushed=s.time+AGAIN;if(since>.16||g>75){const go_=since>.16&&bond.mates(i).length===0&&grow.ways(i).includes('ram')&&g<150;plan={kind:go_?'ram':'circle',to:o.i,since:s.time}}return inside({...u,...circle(o),push:true})
      case 'beam': case 'stone': case 'well': {const power=PRESS[plan.kind];plan={kind:'circle',to:o.i,since:s.time};return inside({...u,...circle(o),power})}
      case 'step': plan={kind:'cut',to:o.i,since:s.time};return {...u,...go(o,0,true),power:'step'}
      case 'dodge': if(since>.4){plan={kind:'circle',to:o.i,since:s.time};return inside({...u,...circle(o)})}return inside({...u,move:plan.d,boost:true})
      default: if(since>.9)plan={kind:'circle',to:aim,since:s.time};return inside({...u,...circle(o)})
    }
  }
}
const PRESS=Object.freeze({beam:'beam',stone:'hurl',well:'well'})

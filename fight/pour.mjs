// A beam that is wound up, let go and poured, joined to the arena. The law is pour.law.mjs.
//
// What the hands say, each step, and nothing else is read here:
//   gather   true while the button that fills you is down (the game's own word)
//   pouring  true while the beam's button is down
//   power    'beam' on a tap, as always
//   along    a direction, if the hands have one, as with nobody to fight, when it is where you look. Left out: toward the one you fight, no faster than your arms can turn, and with no lead
// Both down: the light runs into your hands (f.wind). It goes when the beam's button comes up, when your arms give way, or when you are empty.
// What it keeps: f.wind {age,shake,dir}, f.load (0..1, how much of your light is in your hands), f.going, f.pour (while it leaves), f.beam (a style's name or a card's own row), s.pours (the book, in joules).
import {PRICE,DRAW,GAIN,TAP,LOAD,WIND,SHAKE,HOME,OUT,BARE,HANDS,FEED,TAIL,PACE,DART,slides,PULSE,TURN,turns,SLOW,QUICK,styleOf,follows,inHands,stream,runs,soaks,swing,learn,counts,joined,EVEN,LIES} from './pour.law.mjs'
import {INTAKE} from './charge.mjs'
import {can} from './climb.mjs'
import {sizeOf} from './size.mjs'
import {grown} from './grown.mjs'
import {swings,eager,leaves,TURNS,FAR} from './beam/aim.law.mjs'
const {min,max,hypot}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]}
const FULL=4e7 // J a body holds (arena.mjs)
const AIRED=.012 // the share of it that the air at your hands feels
// Light holds what it touches in its middle and pushes it along (as laser tweezers do), and what it burns off your front throws you back.
const THROWN=3,BRACED=1.6,CARRY=.4,MIDDLE=5,SLIP=.35 // how much harder than its bare light it throws you, and behind a guard; s the last landing goes on carrying; 1/s sideways speed lost in its middle; how far the stick must lean across it to slip out
const HIT=.5,AGAIN=.95 // s one landing throws you off; s after it in which the rest of the same pour cannot do it again

import {keep} from './kept.mjs'
export function makePour(w){
  const {s,say,foe,run,step:STEP,dice:r,shock=()=>{},mild=()=>false,last=null,round=()=>0}=w,book=s.pours={paid:0,sent:0,back:0,lost:0,lain:0,taken:0,faded:0},lies=s.lies=[]
  const own=[],blank=()=>({spent:false,left:-99,full:false,down:0,shaken:-99,seen:null,until:0,throwing:false,dodge:0,guard:false,way:[0,0,0],hold:0,answer:0,next:0,met:false}),mem=i=>own[i]??=blank()
  keep(book,()=>({set:[],held:[r,own]}),()=>{}) // the dice and what is known about each body go back with the fight
  for(const f of s.f){f.load=0;f.wind=f.going=f.pour=null;f.grains=stream()}
  const said=f=>w.hands()?.[f.i]??{},live=f=>s.phase==='fight'&&f.down<=0&&!f.out
  const ahead=(f,o)=>{const d=sub(o.x,f.x);return unit(add(d,o.v,run('seen',len(d))))}
  const empty=f=>{f.load=0;f.grains=stream()},may=f=>!s.climb||can('beam',s.climb.atoms[f.i]) // in the open world a beam is earned
  const at=f=>{const o=foe(f);return o.i>=0?{to:o.i}:null}

  // Before anyone moves: what the beam does to the rest of the body, and what a machine makes of all this.
  function hands(u,past){
    for(const f of s.f){
      if(s.minds[f.i]&&!s.flown?.[f.i])u[f.i]=mind(f,u[f.i],past)
      const m=mem(f.i),down=u[f.i].pouring===true;if(!down)m.spent=false
      if(down&&!may(f)||m.spent||s.time-m.left<.3&&!down)u[f.i]={...u[f.i],pouring:false,power:u[f.i].power==='beam'?null:u[f.i].power} // it went by itself, or just now: the same press does not begin another
      const x=u[f.i]
      if(!f.wind&&x.pouring===true&&x.gather&&live(f)&&!f.going&&!(f.pour?.all)&&!f.seam&&!f.hold&&!(f.within>=0)&&!f.call&&!f.heldBy?.length&&f.charge>1e6&&(!f.draw||f.draw.age<.2)&&may(f)){
        f.draw=null;stop(f,'more');f.act=null;f.wind={age:0,shake:0,dir:unit(f.face)};f.load=0;f.grains=stream();m.full=false;say('wind',f.x,{by:f.i,...at(f)})}
      if(f.wind){if(!down)goes(f);u[f.i]={...x,gather:false,guard:false,stroke:null,power:null,grab:null,throw:null}} // you may fly. Your arms are busy, and there is no guard
      else if(f.pour)u[f.i]={...x,move:x.move.map(v=>v*SLOW),boost:false,gather:false,guard:false,stroke:null,power:null,grab:null,throw:null} // both hands are busy: no guard and no dodge until it is out
      else if(f.seam&&x.pouring===true&&x.lean!==false)u[f.i]={...x,lean:max(x.lean??1,1.7)} // in a meeting, holding is the push
    }
    return u
  }
  // Let go. From here it only takes the arms coming forward.
  function goes(f){const w=f.wind;if(!w)return;if(last?.lets(f)){f.wind=null;f.grains=stream();const m=mem(f.i);m.left=s.time;m.spent=true;return}f.wind=null;const m=mem(f.i);m.left=s.time;m.spent=true;f.load=max(f.load,min(TAP,f.charge)/LOAD);f.going={dir:w.dir,since:s.time};f.draw={at:foe(f).i,age:DRAW*.8};say('let-go',f.x,{by:f.i,energy:f.load*LOAD})}

  function mind(f,x,past){
    const m=mem(f.i),o=f.target>=0?s.f[f.target]??foe(f):foe(f);if(!o||!(o.i>=0))return x // it sees the light at once, and its hands come after, as yours do
    if(f.draw&&!f.going&&!m.throwing){m.throwing=true;m.until=r()<.3?s.time+.35+.4+.5*r():0}
    if(!f.draw&&!f.pour&&!f.seam)m.throwing=false
    // A beam comes at you: step out of its way, or get behind your guard. Not at once, and not always.
    if(o.pour&&m.seen!==o.pour.n0){m.seen=o.pour.n0;m.dodge=r()<.75?s.time+.18+.3*r():0;m.guard=r()<.35;const d=unit(sub(f.x,o.x)),k=r()<.5?1:-1;m.way=unit([d[2]*k,.5*(r()-.3),-d[0]*k])}
    if(o.pour&&m.dodge&&s.time>m.dodge&&!f.pour&&!f.wind&&f.down<=0&&!f.seam)return m.guard?{...x,guard:true,stroke:null}:{...x,move:m.way,boost:true,stroke:null,gather:false,guard:false}
    if(f.seam)return {...x,pouring:(x.lean??1)>=1.4}
    // From far away, now and then, one of them runs its light into its hands, where you can see it. That is your moment: strike it, get out of the way, or do the same and meet it.
    const free=!f.draw&&!f.pour&&f.down<=0&&!f.hold&&!x.power&&f.charge>PRICE&&s.phase==='fight',gap=len(sub(o.x,f.x)),far=gap>38&&gap<170
    if(f.wind){
      if((o.going||o.pour?.all||last?.leaves(o))&&!m.answer)m.answer=s.time+.05+.12*r();if(gap<16||s.time>m.hold||m.answer&&s.time>m.answer){m.answer=0;return {...x,pouring:false}}
      return {...x,gather:false,pouring:true,power:null,stroke:null}
    }
    m.answer=0;if(mild(f.i))m.next=s.time+4;if(!m.next)m.next=s.time+3+5*r()
    const winds=t=>{m.hold=s.time+t;return {...x,gather:true,pouring:true,power:null,stroke:null,guard:false}}
    if(free&&far&&o.wind&&!m.met){m.met=true;if(r()<.65)return winds(3.6)}else if(!o.wind)m.met=false
    if(s.time>m.next){m.next=s.time+(free&&far?6+7*r():.5);if(free&&far&&r()<.7)return winds(.6+2*r())}
    return s.time<m.until&&f.charge>3e6?{...x,pouring:true}:x
  }
  // How much sooner or later than the wave this one is ready.
  const quick=f=>QUICK/styleOf(f.beam).ready*grown(f).ready
  const slow=f=>f.load>0?.5:.4
  const aim=f=>f.going?.dir??f.pour?.dir??(f.duo&&s.time<f.duo.until?null:said(f).along)??null // two who fire as one cross their light where they agreed
  // Hands that a person aims: they follow the look, at once and then with their weight. Light that leaves them has their speed as well, and goes on until something is in its way.
  const turned=(q,to,dt,e)=>{const n=swings({dir:q.dir,spin:q.spin},to,dt,e.eager,e.most);q.dir=n.dir;q.spin=n.spin},free=(f,b,v)=>{b.free=true;b.o=[...b.from];b.d0=[...b.dir];b.far=FAR;b.k=round(f.i);b.pace=leaves(v,f.v[0]*b.dir[0]+f.v[1]*b.dir[1]+f.v[2]*b.dir[2])}
  // What it takes at the least. Hands that are full have paid already.
  const least=f=>f.going?0:TAP*grown(f).holds
  // The moment it leaves: how much of you goes with it. The rest comes right behind.
  function takes(f){const k=grown(f).light,E=f.going?min(f.charge,f.load*LOAD,PRICE*k):min(f.charge,TAP*k);book.paid+=E;return E}
  function sent(f,b){
    const x=said(f),all=!!f.going,E=b.energy/GAIN,had=all?f.load*LOAD:0;b.paid=E;b.loaded=all?E:0;b.big=E/PRICE;b.how=styleOf(f.beam);b.n0=b.born;b.size=had/LOAD;b.wide=sizeOf(f);if(!b.duo&&b.also==null&&!b.crowd){b.pace=(all?PACE:DART)*grown(f).pace;if(x.along)free(f,b,b.pace)}book.sent+=E;f.going=null
    if(all||x.pouring===true)shock(add(f.x,b.dir,2.5),max(had,E)*GAIN*AIRED,f.i) // the air at your hands is pushed away, and it shakes what stands close
    if((all||x.pouring===true)&&live(f)){f.load=max(0,(had-E)/LOAD);f.pour={n0:s.time,dir:[...b.dir],how:b.how,held:0,rich:0,paid:E,wide:sizeOf(f),wait:PULSE*(all?.5:1),flow:all?thick(had):BARE/HANDS,far:0,age:0,...(all?{all:had}:null)};say('pour',f.x,{by:f.i,energy:max(E,had)})}else empty(f)
  }
  const thick=J=>.4+1.2*min(1,J/LOAD) // how thick the big one is
  // One more length of the same beam. It is a beam like any other: walls, water, guards and other beams treat it as one.
  function send(f,q){
    if(!(q.held>1))return
    const b={by:f.i,from:add(f.x,q.dir,2*sizeOf(f)),dir:[...q.dir],born:s.time,head:0,energy:q.held*GAIN,done:0,hit:false,big:q.held/PRICE,how:q.how,piece:true,paid:q.held,loaded:q.rich,n0:q.n0,wide:sizeOf(f),pace:(q.all?PACE:DART)*grown(f).pace};if(said(f).along)free(f,b,b.pace);s.beams.push(b)
    book.sent+=q.held;q.held=q.rich=0;q.wait=PULSE
  }
  function stop(f,why){
    const q=f.pour;if(!q)return;if(why!=='met'&&q.held>.1*TAP*PULSE)send(f,q);else{f.charge+=q.held;f.load=min(1,f.load+q.rich/LOAD);book.back+=q.held} // in a meeting it stays in the hands, or it would slip past and burn
    f.pour=null;f.poured={...q,over:s.time};say('poured',f.x,{by:f.i,energy:q.paid,why})
  }
  // A friend with a hand on your back gives as always (friends.mjs). What arrives goes on into the beam, no faster than it could leave their own hands.
  const helpers=f=>s.f.filter(o=>o.i!==f.i&&o.giving===f.i&&o.flow>0&&!o.pour&&live(o))
  const helped=f=>helpers(f).reduce((n,o)=>n+min(o.flow,HANDS),0)
  // Out it goes: everything the hands had, or a thin thread straight from the body for as long as it is held.
  function flows(f,x,dt){
    const q=f.pour,o=foe(f);q.age+=dt
    if(!live(f)||f.seam||!q.all&&x.pouring!==true||s.phase!=='fight')return stop(f,f.seam?'met':f.down>0?'hit':'let go')
    if(x.along)turned(q,x.along,dt,eager({age:q.age,all:!!q.all,thick:f.load,turn:q.how.turn}));else q.dir=follows(q.dir,o.i>=0?ahead(f,o):f.face,TURN*(q.all?.4:1)*q.how.turn*dt)
    const k=grown(f).light;q.wide=sizeOf(f);const J=min(q.all?min(OUT*k*dt,f.load*LOAD)+helped(f)*dt:(BARE*k+helped(f))*dt,f.charge);f.charge-=J;q.watt=J/dt;if(q.all){const mine=min(J,f.load*LOAD);f.load=max(0,f.load-mine/LOAD);q.rich+=mine}
    q.held+=J;q.paid+=J;book.paid+=J;if(!q.all)q.flow+=(min(1.4,J/dt/HANDS/k)-q.flow)*min(1,dt*6);f.p=add(f.p,q.dir,-run('beam',J*GAIN)*.5);f.face=[...q.dir]
    if((q.wait-=dt)<=0)send(f,q)
    if(q.all?f.load<=1e-6&&q.age>.3:f.charge<1)stop(f,q.all?'sent':'empty')
  }
  // In it goes. It is still your own light, only it is in your hands now, and your body is darker by just that much.
  function winds(f,x,dt){
    const w=f.wind,m=mem(f.i),o=foe(f),had=f.load*LOAD,room=max(0,f.charge-had),h=grown(f).holds,J=max(0,min((LOAD*h/WIND+helped(f))*dt,room,LOAD*h-had));w.age+=dt;f.load=min(1,(had+J)/LOAD)
    const want=o.i>=0?unit(sub(o.x,f.x)):f.face;if(x.along)turned(w,x.along,dt,{eager:TURNS.hands,most:TURNS.dash});else w.dir=follows(w.dir,want,turns(f.load)*styleOf(f.beam).turn*dt);f.face=[...w.dir]
    const all=last?.winds(f,dt);if(all){if(all==='go')goes(f);return}
    if(f.load>=.999*h){if(!m.full){m.full=true;say('loaded',f.x,{by:f.i,energy:f.load*LOAD})}w.shake+=dt;if(w.shake>=SHAKE)goes(f)}
    else if(room-J<1)goes(f) // the body is empty: it goes with what it has
  }
  // What is still in the hands goes off right there when somebody breaks it. It throws everybody apart who stands close, the one who struck as well.
  function burst(f,J){
    const k=Math.sqrt(min(1,J/LOAD)),d0=f.wind?.dir??f.pour?.dir??f.face;shock(f.x,J*GAIN*.02,f.i)
    for(const o of s.f){if(o.out||o.within>=0)continue;const d=sub(o.x,f.x),l=len(d);if(l>18)continue;const way=l>.1?unit(d):[...f.face].map(v=>-v),v=34*k*(1-l/24);o.p=add(o.p,o===f?[-d0[0],.4,-d0[2]]:way,o.mass*v*(o===f?.7:1));if(o!==f&&o.guard<0)o.down=max(o.down,.25*k)}
  }
  function step(dt){
    for(const f of s.f){
      const x=said(f),m=mem(f.i),J=f.load*LOAD
      if(f.down>m.down+.2&&(f.wind||f.pour||f.going)){const lost=min(f.charge,J);f.charge-=lost;book.paid+=lost;book.lost+=lost;s.atom.home+=lost;if(J>1e6){say('spilt',f.x,{by:f.i,energy:lost,off:true});burst(f,lost)}stop(f,'hit');f.wind=f.going=null;m.spent=true;empty(f)}
      m.down=f.down
      if(f.going&&!f.draw)f.going=null;if(f.going&&x.along)f.going.dir=[...x.along]
      if(f.wind&&(!live(f)||f.seam||f.hold||f.within>=0))f.wind=null
      if(f.wind)winds(f,x,dt)
      if(f.pour)flows(f,x,dt)
      f.load=min(f.load,f.charge/LOAD);if(!f.wind&&!f.pour&&!f.going&&!f.seam)f.load=max(0,f.load-dt/HOME)
      f.grains??=stream();if(f.load<=0&&!f.draw&&!f.pour){if(f.grains.in>0&&f.grains.left.length===0)f.grains=stream();else f.grains.left=f.grains.left.filter(g=>s.time-g.t<.5)}
      if(!f.pour){const now=inHands(f);if(now>f.grains.in)runs(f.grains,now,s.time);else if(now<f.grains.in*.5&&now<1e6)f.grains=stream()}
    }
    left(dt)
    for(const b of s.beams)if(b.how&&!b.done){const q=s.f[b.by]?.pour??s.f[b.by]?.poured;if(q&&q.n0===b.n0)q.far=max(q.far,b.head)}
  }
  // What hit nobody lies where it landed. Whoever gathers close by has it on top of what the world gives, so it goes twice as fast. What nobody takes goes home.
  function left(dt){
    for(const b of s.beams)if(b.how&&b.done&&b.done<5&&!b.fell){b.fell=true;if(b.struck||!(b.paid>0)||b.head>=(b.far??420)-1)continue
      const at=add(b.from,b.dir,max(0,b.head-1)),J=b.paid*LIES.part,o=lies.find(q=>len(sub(q.at,at))<LIES.join);book.lain+=J
      if(o){o.J+=J;o.born=s.time}else{lies.push({at,J,born:s.time,by:b.by,to:-1});if(lies.length>LIES.most){const q=lies.shift();book.faded+=q.J;s.atom.home+=q.J}}}
    for(const q of lies)q.to=-1
    for(const f of s.f){if(!f.gather||!(f.door>0)||!live(f))continue
      let can=min(INTAKE*f.door*dt,(f.cap??FULL)-f.charge);for(const q of lies){if(!(can>0))break;if(len(sub(q.at,f.x))>LIES.near+1)continue;const J=min(can,q.J);if(!(J>0))continue;if(!q.told){q.told=true;say('glean',q.at,{by:f.i,energy:q.J})}q.J-=J;can-=J;f.charge+=J;book.taken+=J;q.to=f.i}}
    for(let i=lies.length-1;i>=0;i--){const q=lies[i];if(q.J<=1||s.time-q.born>LIES.life){book.faded+=q.J;s.atom.home+=q.J;lies.splice(i,1)}}
  }
  // The open ground stops it as a wall does, and shakes.
  function floor(b,p){if(s.aloft||p[1]>0)return false;b.head-=p[1]/min(-.05,b.dir[1]);shock([p[0],0,p[2]],b.energy*.03,b.by);return true}
  // A block in its way: the J it takes, or null when it takes all that was left.
  function wall(b,hard){const J=soaks(b.how,hard);if(!(b.energy>J))return null;b.big=(b.big??1)*(1-J/b.energy);return J}
  // ---- when it lands. Everything a beam does to a body, spent the way its style says.
  function hits(b,o,guarded,whole){
    b.struck=true;const q=b.how,again=s.time-mem(o.i).shaken<AGAIN,big=b.big??1,at=s.f[b.by]?.pour;if(at&&at.n0===b.n0)at.far=b.head
    if(!guarded&&!again)mem(o.i).shaken=s.time
    if(q.push>.2)o.carried={dir:[...b.dir],until:s.time+CARRY,guard:guarded}
    return {push:q.push/.5*(q.push>.2?guarded?BRACED:THROWN:guarded?.5:1.7),down:guarded?0:again?o.down:HIT,stagger:!guarded&&!again,chips:guarded?max(6e4*q.bite/.5*big,whole*big*q.bite/.5*q.guard):whole*big*q.bite/.5}
  }
  // In the light nobody brakes against it. Whoever leans across it slips out. before: the momentum before this step's own wings and air.
  const inside=f=>!!f.carried&&s.time<f.carried.until&&f.carried.until-s.time<=CARRY+1e-6&&!f.out
  function carry(f,before,u,dt){
    const {dir,guard}=f.carried,dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],lost=dot(sub(f.p,before),dir)
    let p=lost<0?add(f.p,dir,-lost*(guard?.7:1)):f.p
    const m=u.move??[0,0,0],across=len(sub(m,dir.map(v=>v*dot(m,dir))))
    if(f.down>0||across<SLIP){const k=1-Math.exp(-dt*MIDDLE),side=sub(p,dir.map(v=>v*dot(p,dir)));p=add(p,side,-k)}
    return p
  }
  // What is left flies on behind them, if the style has any left. Never back into the same body.
  function on(b,o,guarded){const left=b.how.through*(guarded?b.how.guard:1);if(!(left>.02)||b.energy*left<4e5)return false;(b.past??=[]).push(o.i);b.left=(b.left??(b.paid??b.energy/2.4))*left;if(b.homePaid!=null)b.homePaid*=left;b.energy*=left;b.big*=left;return true}
  // ---- where two beams meet. What had been thrown comes back to the hands that threw it, and what was loaded is loaded again: now it feeds the push.
  function spare(b){
    const f=s.f[b.payer??b.by];if(!f||!b.paid)return;const again=c=>{f.load=min(1,f.load+(c.loaded??0)/LOAD);book.sent-=c.paid;book.back+=c.paid}
    again(b);for(const c of s.beams)if(c!==b&&c.piece&&c.by===f.i&&!c.done){c.done=9;f.charge+=c.paid;again(c)}
  }
  // What was on its way goes in first. After that you push with what is left in your body, and with whoever has a hand on your back.
  const more=f=>{const mine=max(0,f.charge-f.load*LOAD);return (f.load>0?TAIL:0)+(f.push>=1.3&&mine>1?FEED*(.15+.85*min(1,mine/FULL)):0)+(f.push>=1?helped(f):0)}
  // The place where they meet gives way to the harder push. It eases in and out, so an eye can follow it.
  function slide(q,dt){
    const on=q.it.s.lean.filter(l=>l.on&&l.placed),sides=[...new Set(on.map(l=>l.side))];if(sides.length!==2){q.goes=0;return}
    const of=k=>on.filter(l=>l.side===k),hard=k=>min(2,of(k).reduce((m,l)=>m+l.spent/dt,0)/EVEN),mean=k=>[0,1,2].map(n=>of(k).reduce((m,l)=>m+s.f[l.id].x[n],0)/of(k).length),watt=k=>of(k).reduce((m,l)=>m+l.spent/dt,0),[a,b]=sides,way=unit(sub(mean(b),mean(a)))
    learn(q.swing??=swing(),hard(a),hard(b),dt);if(joined(q.swing)&&q.it.s.energy>1e6)q.it.s.one=true // they are in one time: nobody wins, and the two lights are one
    q.goes=(q.goes??0)+(slides(watt(a),watt(b))-(q.goes??0))*min(1,dt/.18);q.goes*=1-(1-counts(q.swing.r))*min(1,dt/.18);if(Math.abs(q.goes)>.05)q.it.carry(way.map(v=>v*q.goes*dt),q.goes>0?b:a)
  }
  function fed(f,J){f.load=max(0,f.load-J/LOAD);book.paid+=J;book.sent+=J}
  const look=()=>book
  function clear(){for(const f of s.f){if(f.pour)book.back+=f.pour.held;f.wind=f.going=f.pour=null;f.poured=null;empty(f)}own.length=0;for(const q of lies){book.faded+=q.J;s.atom.home+=q.J}lies.length=0} // a new round fills everybody up again, so what was on its way out counts as come back
  return {inside,carry,helped,hands,step,quick,slow,aim,least,takes,sent,hits,on,spare,more,slide,wall,floor,fed,look,clear}
}

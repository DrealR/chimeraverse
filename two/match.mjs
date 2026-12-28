// One match: who stands where, how strong the rivals are, when a round ends, and who picks whom up.
//
// Rule: the fight itself is the law of fight/arena.mjs and nothing here changes a blow. This file turns two hands into what
//       two bodies ask for, 120 times a second, and it keeps the two of them near enough for one picture.
// Rule: friends cannot hurt each other. Who falls is picked up by a friend who stays near. Every body gets a little light
//       back by itself, the same for everyone. One button plays again.
// Rule: no clock ends a round. It ends when one side is beaten. After LATE seconds everybody's shell wears faster, a little more every
//       second and the same for all, so the shells give out before the people do.
// Rule: whoever plays can always play. A blow takes a player out of action for QUICK seconds at most, and for BREATH seconds after
//       that no blow does. It costs armour all the same. The rivals wait HEAD seconds before they come.
// Mass: none.
import {RULE} from '../fight/one-rule.mjs'
import {arena,price,STEP} from '../fight/arena.mjs'
import {mind} from '../fight/minds.mjs'
import {velocity} from '../fight/clash.mjs'
const {hypot,min,max,sin,cos,abs,PI}=Math
export const LATE=75,WEAR=45,NEARBY=24,LIFT=.7,CENTRE=Object.freeze([0,46,-46]),RING=72,TOP=88,APART=30,LEASH=52,TRICKLE=1.1e6,FILL=2.6e7,TOUGH=2.6,DRAG=3,FAST=70,QUICK=.32,BREATH=.6,HEAD=1
// People: who stands against you. wear: how much of their armour they put on. slow: they take their time (fight/ease.mjs).
export const levels=Object.freeze({
  easy:Object.freeze({rivals:2,slow:true,wear:.8,minds:null,tough:[4.6,3.4]}),
  fair:Object.freeze({rivals:2,slow:false,wear:1,minds:null,tough:[3.3,3.1]}),
  hard:Object.freeze({rivals:3,slow:false,wear:1,minds:Object.freeze(['hero','mei','ra']),tough:[4.1,2.8]})
})
export const modes=Object.freeze(['beside','versus'])
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),clamp=(v,a,b)=>max(a,min(b,v))
// A blow is a line drawn by a hand. A button draws one for you, another one each time, and the fourth is the heavy one.
const cuts=[[[0,0,0],[1,0,.115]],[[1,0,0],[0,0,.11]],[[0,0,0],[0,1,.10]],[[0,1,0],[0,0,.072]]]
const nobody=Object.freeze({move:[0,0,0]})
export function makeMatch({mode='beside',level='fair',seed=1,city}={}){
  if(!modes.includes(mode)||!levels[level])throw new RangeError('There is no such match')
  const how=levels[level],duel=mode==='versus',C=CENTRE,at=(x,y,z)=>[C[0]+x,C[1]+y,C[2]+z]
  // Seen from the water, the first player stands on the left and the second on the right, the rivals further in.
  const fighters=duel?[{name:'One',side:'one',mind:true,x:at(15,0,0)},{name:'Two',side:'two',mind:true,x:at(-15,0,0)}]
    :[{name:'One',side:'friends',mind:true,x:at(13,0,-16)},{name:'Two',side:'friends',mind:true,x:at(-13,0,-16)},...Array.from({length:how.rivals},(_,k)=>({name:'Rival '+(k+1),side:'rivals',mind:how.minds?mind(how.minds[k%how.minds.length],{side:2+k,seed:seed+k*77}):true,x:at((k-(how.rivals-1)/2)*-24,6,24)}))]
  const minds=fighters.map(f=>f.mind),a=arena({...RULE,seed,city,fighters,gentle:true}),s=a.s,full=s.f.map(f=>f.armour.cells.reduce((n,c)=>n+(c>0),0))
  const plates=f=>f.armour.cells.reduce((n,c)=>n+(c>0),0),rivals=s.f.filter(f=>f.side!==0&&!duel)
  // Who goes easy on you wears less. What was never put on is not missed: it does not come back when the city mends.
  const bare=(f,share)=>{const {cells}=f.armour,on=[];for(let i=0;i<cells.length;i++)if(cells[i])on.push(i);const off=on.length-Math.round(on.length*share);for(let k=0;k<off;k++){const i=on[(k*37+11)%on.length];cells[i]?cells[i]=0:0}}
  if(how.wear<1)for(const f of rivals)bare(f,how.wear)
  const worn=s.f.map(plates),people=[false,false],lift=s.f.map(()=>0),falls=s.f.map(()=>0),combo=s.f.map(()=>({n:0,at:-9})),chosen=s.f.map(()=>-1),refused=[-9,-9],deeds=[{},{}],dazed=[0,0],breath=[0,0]
  const hard=f=>duel?TOUGH:how.tough[f.side],worn_=t=>1+max(0,t-LATE)/WEAR
  for(const f of s.f)f.tough=hard(f) // how much of a blow a plate shrugs off, yours and theirs: this is what makes a round last a minute
  let phase='count',since=0,now=0,time=0,won=-1,tally=[0,0],want=false,picked=0,rounds=0
  const take=p=>{people[p]=true;s.minds[p]=false},leave=p=>{people[p]=false;s.minds[p]=minds[p]}
  const mate=i=>duel?-1:i===0?1:i===1?0:-1
  // Take plates off without a blow: for tests. They fly off and come home as any others do.
  function wound(i,n){const f=s.f[i],g=f.armour;let k=0;for(let y=0;y<g.Y&&k<n;y++)for(let z=0;z<g.Z&&k<n;z++)for(let x=0;x<g.X&&k<n;x++){const id=g.get(x,y,z);if(!id)continue;g.set(x,y,z,0);k++;const o=[(x-3)*.3,(y-6)*.24,(z-1.5)*.3];f.chips.push({x:[f.x[0]+o[0],f.x[1]+o[1],f.x[2]+o[2]],v:o.map((v,q)=>v*26+(q===1?9:0)),id,cell:{x,y,z,id},age:0})}f.bitten=true}
  const shatter=i=>wound(i,1e9)
  const canLift=i=>{const m=mate(i);return m>=0&&s.phase==='fight'&&s.f[m].out&&!s.f[i].out?m:-1}
  function rise(i,by){ // up again, with what of the armour lay nearest
    const f=s.f[i];f.out=false;f.down=.15;f.hurtBy=-1;f.flung=null;f.charge=max(f.charge,8e6);f.sore=60;falls[i]++;picked++
    const back=Math.round(worn[i]*max(.45,.8-.12*falls[i]))-plates(f);f.chips.sort((p,q)=>q.age-p.age).splice(0,max(0,back)).forEach(c=>f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id))
    f.p=[0,f.mass*16,0];s.events.push({type:'bond',tick:s.tick,at:[...f.x],by,to:i},{type:'pick',tick:s.tick,at:[...f.x],by,to:i})
  }
  function lifts(dt){
    if(duel)return
    for(const i of [0,1]){const f=s.f[i],m=s.f[mate(i)];if(!f.out||s.phase!=='fight'){lift[i]=0;continue}
      lift[i]=!m.out&&len(sub(m.x,f.x))<NEARBY?lift[i]+dt/(LIFT*(1+.45*falls[i])):max(0,lift[i]-dt*.7);if(lift[i]>=1){lift[i]=0;rise(i,m.i)}}
  }
  const homeward=f=>{const d=sub(f.home,f.x),l=len(d);return {move:l>1?d.map(v=>v/l*min(1,l/26)):[0,0,0]}}
  // What one hand asks of one body.
  function drive(i,h,yaw){
    const f=s.f[i],m=mate(i),pal=m>=0?s.f[m]:null,out={move:[0,0,0],boost:false,stroke:null,guard:false,power:null},[sx,sy]=h.stick,lean=hypot(sx,sy),dir=[sin(yaw)*sy+cos(yaw)*sx,0,-cos(yaw)*sy+sin(yaw)*sx]
    if(chosen[i]>=0){const o=s.f[chosen[i]];if(o.out||len(sub(o.x,f.x))>150)chosen[i]=-1}
    // Lean toward somebody as you press, and that is the one you mean.
    const mean=()=>{if(lean<.5)return;let best=-1,score=.55;for(const o of s.f){if(o.side===f.side||o.out)continue;const d=sub(o.x,f.x),l=hypot(d[0],d[2]);if(l<1||l>130)continue;const k=(d[0]*dir[0]+d[2]*dir[2])/l/lean-l/600;if(k>score){score=k;best=o.i}}if(best>=0)chosen[i]=best}
    const rival=s.f[chosen[i]>=0?chosen[i]:f.target]??null,gap=rival?len(sub(rival.x,f.x)):1e9,carried=f.heldBy.some(k=>s.f[k].side===f.side),free=f.down<=0&&!f.act&&f.wait<=0&&!f.step&&!f.heldBy.length
    if(f.course){out.move=f.course.slice();if(f.pathStep&&f.charge>=price.step)out.power='step';return out}
    // --- where to
    let [x,,z]=dir,y=(h.held.up?1:0)-(h.held.down?1:0);const boost=h.held.boost
    if(!y){let goal=f.x[1];if(pal?.out&&hypot(pal.x[0]-f.x[0],pal.x[2]-f.x[2])<70)goal=max(4,pal.x[1]+1.5);else if(rival&&!rival.out&&gap<140)goal=clamp(rival.x[1],10,105);y=clamp((goal-f.x[1])*(boost?.02:.06),-.75,.75)*(lean>.1||pal?.out?1:.6)}
    const o=!duel&&people[0]&&people[1]&&pal?pal:duel?s.f[1-i]:null
    if(o){const dx=f.x[0]-o.x[0],dz=f.x[2]-o.x[2],l=hypot(dx,dz);if(l>APART){const u=[dx/l,dz/l],k=x*u[0]+z*u[1],stop=clamp((l-APART)/(LEASH-APART),0,1);if(k>0){x-=u[0]*k*stop;z-=u[1]*k*stop}if(l>LEASH&&!o.out){const q=min(.8,(l-LEASH)/40);x-=u[0]*q;z-=u[1]*q}}}
    {const dx=f.x[0]-C[0],dz=f.x[2]-C[2],l=hypot(dx,dz);if(l>RING){const q=min(1.2,(l-RING)/20),u=[dx/l,dz/l],k=max(0,x*u[0]+z*u[1]);x-=u[0]*(k+q);z-=u[1]*(k+q)}}
    const l=hypot(x,y,z),k=l>1?1/l:1;out.move=[x*k,y*k,z*k];if(boost&&lean>.15){out.boost=true;out.move=out.move.map(v=>v*.52)} // half of what a body can do: more would leave the picture
    if(carried&&!boost)out.move=[0,0,0]
    // --- held light: push, or let it cool
    if(f.seam){out.lean=boost?1.7:.75}
    // --- the guard comes back up by itself for as long as it is held
    if(h.held.guard&&!f.seam)out.guard=!(f.guard<0&&f.wantGuard)
    // --- one thing at a time, in the order a hurried hand means them
    if(chosen[i]>=0)out.target=chosen[i]
    if(f.hold){if(h.take('grab',now)||h.take('strike',now)){const own=f.hold.to>=0&&s.f[f.hold.to].side===f.side;mean();out.throw=lean>.5&&!own?[dir[0],.06,dir[2]]:true;deed(i,'throw')}return out}
    if(h.asked('strike',now)&&free){h.take('strike',now);mean();const c=combo[i];c.n=now-c.at<1.5?(c.n+1)%4:0;c.at=now;out.stroke=h.flick?[[0,0,0],[h.flick[0],h.flick[1],.10]]:cuts[c.n];h.flick=null;if(chosen[i]>=0)out.target=chosen[i];deed(i,'strike')}
    else if(h.asked('grab',now)&&free&&f.handWait<=0){h.take('grab',now);const near=pal&&!pal.out&&!pal.hold?len(sub(pal.x,f.x)):1e9;out.grab=true
      if(near<16&&near<gap){out.target=m}else{mean();if(chosen[i]>=0)out.target=chosen[i];else if(rival&&gap<70)out.target=rival.i}deed(i,'grab')}
    else for(const p of ['beam','hurl','step','well'])if(h.asked(p,now)&&f.down<=0){h.take(p,now);mean();if(chosen[i]>=0)out.target=chosen[i];if(f.charge>=price[p]){out.power=p;deed(i,p)}else{refused[i]=now;s.told=true}break}
    if(h.held.guard&&f.guard>=0)deed(i,'guard')
    return out
  }
  const deed=(i,what)=>{deeds[i][what]=(deeds[i][what]??0)+1}
  // The machine that keeps you company comes to pick you up.
  const rescue=(i,m)=>{const f=s.f[i],o=s.f[m],d=sub([o.x[0],o.x[1]+1.5,o.x[2]],f.x),l=len(d);return {move:l>3?d.map(v=>v/l*min(1,l/14)):[0,0,0],boost:l>60}}
  function inputs(hands,yaw){
    if(phase!=='fight')return s.f.map(f=>homeward(f))
    return s.f.map((f,i)=>{if(i<2&&people[i])return f.out||!hands[i]?nobody:drive(i,hands[i],yaw);if(i<2&&!duel&&canLift(i)>=0&&people[canLift(i)])return rescue(i,canLift(i));return i>1&&since<HEAD?homeward(f):null})
  }
  // One picture has to hold everybody, so the bay is a bowl. A body that was thrown is slowed by the air sooner than in the open
  // game, and past the rim a wind carries it back, whoever it is. The wind changes where a body goes and never what a blow does.
  function bowl(f,dt){
    let [x,y,z]=f.p;const m=f.mass,v=hypot(x,y,z)/m;if(f.down>0&&v>40){const k=Math.exp(-dt*DRAG);x*=k;y*=k;z*=k}
    else if(v>FAST){const k=Math.exp(-dt*2*(v/FAST-1));x*=k;y*=k;z*=k}
    const dx=f.x[0]-C[0],dz=f.x[2]-C[2],l=hypot(dx,dz),over=l-RING;if(over>0){const u=[dx/l,dz/l],out=x*u[0]+z*u[1],k=(out>0?out*(1-Math.exp(-dt*9)):0)+m*dt*min(260,over*9);x-=u[0]*k;z-=u[1]*k}
    if(f.x[1]>TOP){if(y>0)y*=Math.exp(-dt*9);y-=m*dt*min(260,(f.x[1]-TOP)*7)}
    f.p=[x,y,z];f.v=velocity(f)
  }
  function steadied(){for(const i of [0,1]){const f=s.f[i];if(!people[i]||f.out){dazed[i]=breath[i]=0;continue}
    if(f.down>0){if(breath[i]>0)f.down=0;else{f.down=dazed[i]>0?min(f.down,dazed[i]-STEP):min(f.down,QUICK);dazed[i]=f.down;if(f.down<=1e-9){f.down=0;dazed[i]=0;breath[i]=BREATH}}}
    else if(dazed[i]>0){dazed[i]=0;breath[i]=BREATH}
    breath[i]=max(0,breath[i]-STEP)}}
  function step(hands=[],yaw=PI){
    now+=STEP;since+=STEP;const u=inputs(hands,yaw);s.easy=how.slow?1:0;const was=s.phase;a.step(u);if(s.phase==='fight'){for(const f of s.f)if(!f.heldBy.length)bowl(f,STEP);if(phase==='fight')steadied()}
    if(want&&s.phase!=='fight'){const told=s.events;for(let k=0;k<2&&s.phase!=='fight';k++){a.step(u);told.push(...s.events)}s.events=told} // somebody waits to play again: the city comes back three times as fast
    if(phase==='fight'){
      if(s.phase==='fight'){lifts(STEP);time+=STEP;const w=worn_(time);for(const f of s.f){f.tough=hard(f)/w;if(!f.out&&f.charge<FILL)f.charge=min(FILL,f.charge+TRICKLE*STEP)}}
      if(was==='fight'&&s.phase!=='fight'){phase='over';since=0;won=s.winner;if(won>=0)tally[won===0?0:1]++;want=false}
    }else if(phase==='over'){if(want&&s.phase==='fight'&&since>.8)start()}
    else if(since>(rounds?1.1:1.6)){phase='fight';since=0;s.events.push({type:'ready',tick:s.tick,at:[...C]})}
    return s
  }
  function start(){phase='count';since=0;time=0;for(const f of s.f)f.tough=hard(f);rounds++;want=false;lift.fill(0);falls.fill(0);chosen.fill(-1);a.forget();for(const f of s.f){f.charge=9e6;f.sore=0}}
  return {a,s,mode,level,duel,take,leave,step,wound,shatter,canLift,people,deeds,plates,full:i=>worn[i],share:i=>plates(s.f[i])/worn[i],again(){if(phase==='over')want=true},
    lift:i=>lift[i],refused:i=>now-refused[i],aim:i=>chosen[i]>=0?chosen[i]:s.f[i].target,mate,
    get phase(){return phase},get since(){return since},get now(){return now},get time(){return time},get won(){return won},get tally(){return tally},get want(){return want},get picked(){return picked},get rounds(){return rounds}}
}

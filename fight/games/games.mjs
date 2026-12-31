import {school} from './harbor/school.mjs'
import {movementRevision} from './harbor/steps.mjs'
import {lookRound} from './look-round.mjs'
import {callBack} from './returning/home.mjs'
// One match of the Chimera Games: up to thirty in one city, everybody for themselves until they find out better.
// The arena is the only physics. This file deals the cast, keeps the closing circle, reads what happened and says how it ended.
//
// Rule: the same seed and the same presses give the same match, on a page and without one.
import {keep} from '../kept.mjs'
import {borrow,beginnings} from '../join-field/hands.mjs'
import {rememberPair} from './moving/match-lens.mjs'
import {receipt} from './moving/connection.mjs'
import {trades} from './contact/law.mjs'
import {stay} from './contact/stay.mjs'
import {riseTogether} from './harbor/footwork.mjs'
import {wallTurns} from './harbor/wall-turn.mjs'
import {mediumOf} from './tour.law.mjs'
import {footing} from './moving/footing.mjs'
import {KIT,TABLES} from '../kit.mjs'
import {readyCoast,radius,placeFor,crewOf,ceiling,steer} from './harbor/coast.mjs'
import {roster,flight} from './ringside/pilots.mjs'
import {arena,still,STEP,price} from '../arena.mjs'
import {equip,familiar} from './harbor/disciplines.mjs'
import {readField,terrain} from './harbor/field.mjs'
import {readDraw} from './harbor/read-draw.mjs'
import {near} from '../skyline.mjs'
import {CELL as NEAR_CELL,X,Z} from '../city.mjs'
import {cast} from './cast.mjs'
import {BODIES,credit,WAYS} from './ways.mjs'
import {growth} from './grow.mjs'
import {bonds} from './bond.mjs'
import {mind,dome,swiftOf} from './mind.mjs'
import {lots} from './dice.mjs'
import {makeTownfolk} from './townfolk/law.mjs'
const {hypot,min,max,PI,cos,sin,floor}=Math
const NEEDS=Object.freeze({beam:'beam',hurl:'stone',well:'well',step:'step'}) // which way a power belongs to
export const MOST=30,TOWN='spark',LONG=240       // the most at once, the town, s after which something is wrong
export const WIDE=200,SMALL=46,CLOSES=[35,125]   // m the circle starts and ends at, and when it moves (s)
// What the city and the duel have switched on, and the thirty had not: slow, hold and again, small and big, a beam that keeps pouring, a blade you can let go.
export const EVERY=Object.freeze({tempo:true,sizes:true,pours:true,drops:Object.freeze({wrist:Infinity})}) // nobody loses a hand among thirty: half of them had, by the end of a round
export const GIFT='reemy'                       // the name the law knows the gift of your own Chimera by
export const LEAK=2.4e6                          // J/s a body outside the circle loses
export const TOUGH=1.5                           // how much more a coat takes than in a duel
export const ring=t=>WIDE-(WIDE-SMALL)*min(1,max(0,(t-CLOSES[0])/(CLOSES[1]-CLOSES[0])))

export function games({seed=1,many=MOST,seat=-1,town=TOWN,place=seed,looks=false,tape=null,options=null,land=null,own=null,show=false,swap=false,routing=0,takeover=0,contest=0,mediumRevision=0,walls=0,powers=0,gear=0,wary=0,bed=0,apart=0,townfolk=0,quarters=0,ground=0}={}){
  movementRevision(ground,show&&many===MOST)
  const manners=school(ground)
  if(quarters!==0&&!(quarters===1&&show&&many===MOST))throw RangeError("Unknown city revision")
  if(!Number.isInteger(seed)||!Number.isInteger(many)||many<2||many>MOST||seat<-1||seat>=many)throw new RangeError('A match needs a seed, two to thirty, and a seat among them')
  if(own&&!(typeof own.name==='string'&&own.name.trim()))throw new RangeError('Your own Chimera needs its name')
  // Your own Chimera takes the first place, with its name and the weight you know. What is special about it is its own gift: two more of itself,
  // paid out of its own light. So of the ways it begins with no more than what everybody has.
  const people=cast(show&&many===30?481:seed,many).map((p,i)=>show&&(!own||i!==2)?roster(i<2?{...p,mass:BODIES.middle.mass}:p,i,swap):own&&i===(show?2:0)?{...p,name:own.name.trim().slice(0,24),first:'cut',body:'middle',mass:BODIES.middle.mass,own:true,...(show?{temper:{...p.temper,first:'cut'}}:{})}:p),lot=lots(seed^0x7a11),turn=lot.next()*2*PI,large=show&&many===MOST,fresh=large?readyCoast(town,land,quarters):near(town,place).grid,grid=land?.cell===fresh.cell?land:fresh
  const rim=large?radius:ring,roof=t=>large?ceiling(t):dome(rim(t))
  if(grid!==fresh){grid.cells.set(fresh.cells);if(large)Object.assign(grid,{town,buildings:fresh.buildings,high:fresh.high,quarters,passages:fresh.passages,landmarks:fresh.landmarks,docks:fresh.docks,pier:fresh.pier})} // the same ground again, as good as new: a page keeps one picture of it
  const {solid,cell:CELL}=terrain(grid,NEAR_CELL)
  const clear=(x,y,z)=>{for(let q=-1;q<2;q++)for(let j=-1;j<3;j++)for(let r=-1;r<2;r++)if(solid(x+q*CELL,y+j*CELL,z+r*CELL))return false;return true}
  // Nobody begins in a corner between walls: of 24 ways to look, two in three are open for 12 m. There a fight can be seen, and left.
  const airy=(x,y,z)=>{let open=0;for(let q=0;q<12;q++)for(const t of [.2,.6]){const a=q*PI/6;let d=1;while(d<12&&!solid(x+sin(a)*cos(t)*d,y+sin(t)*d,z+cos(a)*cos(t)*d))d+=.75;open+=d>=12}return open>=16}
  const spot=k=>{if(large)return placeFor(k,seed,ground);const a=turn+k/many*2*PI;let r=k%2?118:88,y=16+(k*7%5)*8;while(!(clear(cos(a)*r,y,sin(a)*r)&&airy(cos(a)*r,y,sin(a)*r))&&y<150)y+=4;return [cos(a)*r,y,sin(a)*r]}
  const girth=i=>{const k=people[i]?.chassis?.kind;return k==='rush'?3:k?4.3:2.6} // m from middle to middle at which this one trades blows
  const clash=takeover===1||takeover===2||takeover===3||show&&many===MOST&&(contest===1||contest===2)
  const medium=large&&mediumRevision===1?mediumOf(town,{district:true}):null
  if(medium&&(medium.key!==town||grid.town!==town))throw RangeError('World and district disagree')
  if(!TABLES.includes(gear))throw RangeError('Unknown gear table')
  const geared=large&&show?gear:0 // what is seen in the hands. The fight itself never asks
  const every=large&&show&&(powers===1||powers===2) // a round written down before this keeps the rules it was fought by. the thirty: the same powers as in the city and the duel
  const a=arena({seed,city:grid,medium,...(bed===1?{bed:1}:null),...(apart===1?{apart:1}:null),...(clash?{beamContest:true,takeover,braced:takeover===1||takeover===2||takeover===3||contest===2}:null),...(walls===1||walls===2?{walls:true,shade:walls===2}:null),looks,turns:false,grabs:true,whole:true,might:true,force:true,wakes:true,dives:true,gentle:true,seas:large,trade:many>2?trades({girth}):null,...(own?{owns:people.map(p=>p.own?GIFT:null)}:null),...(every?EVERY:null),...options,manners,
    fighters:people.map((p,i)=>({name:p.name,side:i,mass:p.mass,note:p.note,x:spot(i),mind:false}))})
  const {s}=a,full=s.f.map(f=>f.armour.cells.reduce((n,c)=>n+(c>0),0)),coat=full.map(()=>1),left=f=>coat[f.i]
  for(const f of s.f){f.tough=TOUGH;f.target=many===2?1-f.i:-1;if(large)f.side=crewOf(f.i,ground)}
  const news=[],told=[],say=e=>{const x={...e,at:s.time};news.push(x);told.push(x)}
  if(townfolk!==0&&townfolk!==1)throw RangeError('Unknown townfolk revision')
  const townfolkNet=townfolk===1&&grid?.district?makeTownfolk({s,grid,seed,options}):null
  const grow=growth({s,first:people.map(p=>p.first),news:say})
  if(large&&show&&many===30)equip(people,grow)
  let who=seat,crew=null,record=null
  const bond=bonds({s,temper:people.map(p=>p.temper),ways:grow.ways,left,news:say,seat:i=>crew?.has(i)?i:who})
  const training=large&&show&&many===30?familiar(s,people,grow):grow
  const swift=swiftOf(s),minds=people.map((p,i)=>mind(i,{s,grow:training,bond,left,temper:p.temper,seed,ring:()=>rim(s.time),roofAt:()=>roof(s.time),swift}))
  const tour=show?flight({s,seed,people,coat,known,still}):null,dive=large&&show&&many===30?riseTogether():null
  const memo={push:{},fling:{},step:{}},last=people.map(()=>null),falls=[],tally=people.map(()=>({J:{},lands:{},downs:0,out:null,by:-1}))
  const mine=[],pairs={};let hands=[],held='',result=null,leaked=0,read=0
  // Who did what to whom, by which way, from what the arena says happened. Everything that grows or bonds starts here.
  function hear(){
    for(const raw of s.events){
      manners?.watch(raw,s.time)
      if(large&&show&&many===30){receipt(s,raw);rememberPair(s,raw)}
      // The two-body arena omits an unambiguous second seat. Restore it
      // for scoring without touching the arena or its original event.
      const e=many===2&&(raw.by===0||raw.by===1)&&raw.to===undefined&&['hit','spring','soak','burn','win'].includes(raw.type)?{...raw,to:1-raw.by}:raw
      if(many===2&&e.type==='win'&&e.to>=0&&s.f[e.to]?.out)fall(e)
      if(e.type==='will-push'&&e.to>=0)memo.push[e.by]=s.time
      if(e.type==='fling'&&e.to>=0)memo.fling[e.by]=s.time
      if(e.type==='step')memo.step[e.by]=s.time
      if(e.type==='out'){fall(e);continue}
      together(e)
      const c=credit(e,memo,s.time);if(!c||c.by===c.to||!s.f[c.by]||c.to>=0&&!s.f[c.to])continue
      if(c.to>=0&&s.f[c.by].side===s.f[c.to].side)continue
      if(c.to>=0){last[c.to]={by:c.by,way:c.way,at:s.time};if(e.type!=='will-push')bond.struck(c.by,c.to)
        if(e.type==='hit'||e.type==='burn'||e.type==='fling'||e.type==='bump'||e.type==='spring')grow.shaken(c.to)}
      if(!WAYS[c.way])continue
      const t=tally[c.by]
      // A step does nothing by itself. What lands right behind it is the step's doing as well.
      if(s.time-(memo.step[c.by]??-9)<1.2&&c.to>=0){delete memo.step[c.by];t.lands.step=(t.lands.step??0)+1;grow.deed(c.by,'step');grow.saw(c.to,'step',1)}
      t.J[c.way]=(t.J[c.way]??0)+(c.J??0);t.lands[c.way]=(t.lands[c.way]??0)+1
      if(e.type!=='pelt'||t.lands.stone%6===1)grow.deed(c.by,c.way)
      // The others see it: the one it met best of all, a mate better than a stranger, and nobody from across the town.
      if(e.type==='pelt'&&t.lands.stone%6!==1)continue
      for(const f of s.f)if(f.i!==c.by&&!f.out){const g=hypot(f.x[0]-e.at[0],f.x[1]-e.at[1],f.x[2]-e.at[2]);if(f.i===c.to)grow.saw(f.i,c.way,1);else if(g<60)grow.saw(f.i,c.way,s.f[f.i].side===s.f[c.by].side?.7:.25)}
    }
  }
  // What two did that one cannot: a blow or a throw on somebody a mate holds, two lights in one, light given, a body handed over.
  function together(e){
    const add=(kind,by,to,more={})=>{pairs[kind]=(pairs[kind]??0)+1;say({type:'pair',kind,by,to,...more})}
    if(e.type==='pair')add(e.kind??'blow',e.by,e.to??-1,{with:e.with??e.mate})
    if((e.type==='hit'||e.type==='burn')&&e.to>=0){const k=s.f[e.to].heldBy.find(j=>j!==e.by&&s.f[j].side===s.f[e.by]?.side);if(k>=0)add('held',e.by,e.to,{with:k})
      const t=s.f[e.to].flung;if(t&&t.until>s.time&&t.by!==e.by&&s.f[t.by].side===s.f[e.by].side)add('caught',e.by,e.to,{with:t.by})}
    if(e.type==='grab'&&e.to>=0){const t=s.f[e.to].flung;if(t&&t.until>s.time&&t.by!==e.by&&s.f[t.by].side===s.f[e.by].side)add('caught',e.by,e.to,{with:t.by})}
    if(e.type==='give')add('given',e.by,e.to??-1)
  }
  function fall(e){
    const i=e.to??e.i,by=last[i]&&s.time-last[i].at<6?last[i]:null,t=tally[i];if(t.out!==null)return
    t.out=s.time;t.by=by?.by??e.by??-1;t.way=by?.way??null;if(t.by>=0)tally[t.by].downs++
    bond.fell(i,t.by);falls.push({i,by:t.by,way:t.way,at:s.time,team:s.f.filter(f=>f!==s.f[i]&&f.side===s.f[i].side&&!f.out).map(f=>f.i)});say({type:'fall',by:t.by,to:i,way:t.way})
    if(s.f[i].side===i){const rest=s.f.filter(f=>f.i!==i&&f.side===i);if(rest.length){const side=rest.find(f=>!f.out)?.i??i;for(const f of rest)f.side=side}}
  }
  // Outside the circle, or over it, the night drinks your light. It goes home to where all light comes from, joule for joule.
  function circle(){const R=rim(s.time);for(const f of s.f)if(!f.out&&(hypot(f.x[0],f.x[2])>R||f.x[1]>roof(s.time)+6)){const J=min(f.charge,LEAK*STEP);f.charge-=J;s.atom.home+=J;leaked+=J}}
  // A hand on a pad can press anything. What everybody has always happens. What is special, and not learned yet, does not, and is told once in a while.
  // Whoever steps in finds a body that has been fighting, with next to no light left. It fills up as they arrive, the way it does when they
  // hold the button for it, until there is enough for a beam and a step, or they do something else with their hands.
  let sat=-1,fill=0
  function arrive(u,w){
    if(w!==sat){sat=w;fill=w>=0?s.time+3:0}
    const p=w>=0&&s.time<fill?u[w]:null,f=p&&s.f[w];if(!p||f.charge>=price.beam+price.step)return
    if(p.guard||p.stroke||p.power||p.grab||p.push||p.pull||p.act||p.bear){fill=0;return}
    u[w]={...p,gather:true}
  }
  function known(i,u){const out={...u};let no=null
    if(every&&(i===who||crew?.has(i)))return out // a person's hands have every power, whoever they sit in
    if(out.power&&!grow.can(i,NEEDS[out.power])){no=NEEDS[out.power];out.power=null}
    if(out.push&&!grow.knows(i,'push')){no='push';out.push=false}
    if(no&&!(s.time-(refused[no]??-9)<2.5)){refused[no]=s.time;say({type:'notyet',by:i,way:no,seen:grow.who[i].seen[no]??0})}
    return out}
  // After the end nobody fights any more. Stones land, light settles, and the arena puts back what it puts back.
  const lastFree=large?s.f.map(f=>f.x.slice()):null
  function rest(){
    told.length=0
    if(!large||!result){a.step(minds.map(()=>({...still})));return}
    // A winner is still a body. Bricks keep returning after the bell.
    // Preserve the incoming side of each contact just as we do in a round.
    for(const f of s.f){const q=lastFree[f.i];q[0]=f.x[0];q[1]=f.x[1];q[2]=f.x[2]}
    a.step(minds.map(()=>({...still})))
    if(!s.aloft){for(const f of s.f)footing(grid,f,lastFree[f.i]);if(townfolkNet)townfolkNet.step(STEP,s)}
  }
  const plans=large&&show&&many===30?readField(people,tour.stats,solid,CELL,grow,known,STEP):null
  const peel=plans&&routing===1?wallTurns(solid,CELL):null
  const readHands=large?readDraw(people,solid,CELL,price.beam,known):null
  const play=tape?tapes(tape):null,refused={}
  function step(input=null,shared=null){
    if(result)return result
    if(!s.tick)beginnings.get(step)?.()
    told.length=0;grow.gave.fill(0)
    let u0=null
    crew=shared
    if(crew)who=-1
    else if(play){const p=play(s.tick);who=p.seat;u0=p.input}
    else if(who>=0||input?.seat!==undefined){if(input?.seat!==undefined)who=input.seat
      const text=JSON.stringify([who,who>=0?press(input):null]);if(text!==held){held=text;mine.push([s.tick,...JSON.parse(text)])}u0=mine.length?mine.at(-1)[2]:null}
    const u=minds.map((m,i)=>crew?.has(i)?{...still,...known(i,crew.get(i))}:i===who?{...still,...known(i,u0??{})}:tour?tour.play(i,m):m())
    if(crew)borrow(crew,u,bond,mine,s.tick,record??=new Map())
    else if(who>=0&&u0?.join!==undefined&&u0.join!==null){const j=u0.join;if(u0.join!==read){if(j>=0)bond.ask(who,j);else if(j===-2)bond.leave(who,'your word')}}
    read=u0?.join??null
    // Whoever lost their blade calls it home as soon as nobody stands too close, as a person does with the same button.
    if(every&&powers===2){const D=a.arms();for(const f of s.f){if(crew?.has(f.i))continue;const call=callBack(D,f,who);if(call!==false)u[f.i]={...u[f.i],call}}}
    else if(every){const D=a.arms();for(const f of s.f)if(f.i!==who&&!crew?.has(f.i)&&!f.out&&(f.arms.calls>=0||D.wants(f)&&!D.armed(f)))u[f.i]={...u[f.i],call:true}}
    if(large)for(const f of s.f)if(f.i!==who&&!crew?.has(f.i))u[f.i]=steer(s,f,s.f[u[f.i]?.target??f.target],u[f.i],ground)
    if(many>2)stay(s,u,crew??who,{girth})
    if(plans)plans.act(s,u,crew??who)
    if(dive)dive(s,u,crew??who,manners?.walker)
    if(readHands)readHands(s,u,crew??who)
    if(peel)peel(s,u,crew??who,tour.stats)
    if(clash&&s.seams.length)for(const f of s.f)if(f.i!==who&&!crew?.has(f.i)&&!f.out&&f.seam)u[f.i]=a.clashInput(f.i,u[f.i])
    if(large)for(const f of s.f){const q=lastFree[f.i];q[0]=f.x[0];q[1]=f.x[1];q[2]=f.x[2]}
    if(every)arrive(u,who)
    if(wary===1)lookRound(s,u,i=>i===who||!!crew?.has(i))
    manners?.prepare(s,u,crew??who,grow)
    hands=u;a.step(u);if(townfolkNet&&!s.aloft)townfolkNet.step(STEP,s);if(plans)plans.note(s);if(large&&!s.aloft)for(const f of s.f)footing(grid,f,lastFree[f.i]);hear();grow.step(STEP,u);bond.step();circle()
    if(s.tick%10===0)for(const f of s.f)coat[f.i]=f.armour.cells.reduce((n,c)=>n+(c>0),0)/full[f.i]
    const win=s.events.some(e=>e.type==='win'),up=s.f.filter(f=>!f.out),one=win||up.every(f=>f.side===up[0].side)
    if(one||s.time>=LONG){result=Object.freeze({over:win?'last':one?'peace':'long',time:s.time,tick:s.tick,team:up.map(f=>f.i).sort((p,q)=>p-q),ways:up.map(f=>people[f.i].first),falls:falls.length});say({type:'end',team:result.team})}
    return result
  }
  const press=u=>{const {seat:_,...x}=u??{};return x}
  keep(step,()=>({set:[hands,result,leaked,record,sat,fill,read],held:[coat,news,told,grow,bond.step,minds,tour,memo,last,falls,tally,pairs,refused,plans,dive,readHands,peel,lastFree,swift,...(manners?[manners.rows]:[]),...(townfolkNet?[townfolkNet]:[])]}),v=>{[hands,result,leaked,record,sat,fill,read]=v})
  return {a,s,seed,many,people,place,show,swap,town,mediumRevision:medium?1:0,every,powers:every?powers:0,gear:geared,...(quarters?{quarters}:null),...(ground?{ground,manners}:null),thing:i=>geared?KIT[i]??null:null,routing:peel?1:0,takeover,contest:show&&many===MOST&&clash?contest:0,walls:walls===1||walls===2?walls:0,wary:wary===1?1:0,bed:bed===1?1:0,apart:apart===1?1:0,...(townfolkNet?{townfolk:1,townfolkState:()=>townfolkNet.state}:null),medium,stats:tour?.stats,own:own?(show?2:0):-1,grow,bond,step,rest,gave:i=>grow.gave[i],get hands(){return hands},news,falls,tally,ring:()=>rim(s.time),roof:()=>roof(s.time),left:i=>coat[i],tape:mine,pairs,get told(){return told},get seat(){return crew?.here??who},
    // step() is sealed at the verdict. Release the hand without inventing another tick or a tape input.
    releaseAfterBell(){if(result){who=-1;crew=null}},get result(){return result},get leaked(){return leaked}}
}
// The presses of a person, kept only where they change.
export const tapes=list=>{let k=0,now={seat:-1,input:null};return tick=>{while(k<list.length&&list[k][0]<=tick){now={seat:list[k][1],input:list[k][2]};k++}return now}}

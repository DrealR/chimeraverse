import {behind} from '../own-bodies/behind.mjs'
import {ownBodies} from '../own-bodies/first.mjs'
import {fromAddress} from './harbor/steps.mjs'
import {harborTime} from './onward/lookout.mjs'
import {label as bookName,openBook,introduction} from './books/company.mjs'
// The Games on the page: thirty in one city, and you among them, or beside one of them.
// The page lends its hands, its lens and its ears, and gets them back where they were. The match itself is games.mjs and knows no page.
//
// Rule: the law runs in whole steps. A picture that comes late gets fewer of them, never a different match.
import {landfall,nextExchange} from './last-fall/mark.mjs'
import {fieldPage} from '../join-field/page.mjs'
import {asked} from '../kit.mjs'
import {makeFalls} from './last-fall/law.mjs'
import {rotation,locked as ridingBeam} from './moving/rotation.mjs'
import {STEP} from '../arena.mjs'
import {canFly,depart,LAUNCH} from './moving/flight.mjs'
import {revealCoast} from './harbor/coast.mjs'
import {comeFrom} from './onward/picture.mjs'
import {SIGHT} from './onward/law.mjs'

// Keep the flight's moving origin. Only the ground swaps when the
// destination becomes nearer. Build the next field in spare slices.
export function crossingPort({from,to,route,grounds,view,quarters=1}){
 const slot=to===3?0:to,port=route?.[slot],left=from===3?0:from
 if(!port?.key||!port.top||!route[left]?.top||!view.work||from===to)return null
 const grid=revealCoast(to===3?'breakwater':port.key,grounds.get(to),slot,view,quarters)
 grounds.set(to,grid)
 const there={city:slot,grid},here={city:left,grid:grounds.get(from)}
 const range=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
 let done=false
 return (base,progress)=>{
   if(!done)done=!view.work(grid,6)
   const near=left===slot?progress>=.5:range(base,port.top)<range(base,route[left].top)
   return near?(done?there:null):here.grid?here:null
 }
}

import {entry} from './entry.mjs'
import {handHint} from './hand-hint.mjs'
import {arrows} from '../callpad.mjs'
import {choice,crossed,direction,pauseSquare} from './borrow.mjs'
import {cellAt} from './camera.mjs'
import {games,MOST} from './games.mjs'
import {makeStage} from './stage.mjs'
import {doorstep,makeTable} from './door.mjs'
import {inFrame} from './moving/exchange-scene.mjs'
import {makeWords,line,names} from './words.mjs'
import {WAYS} from './ways.mjs'
import {interval,nextDash} from './moving/interval.mjs'
import {circuit,venue,tour,EDITION,who} from './harbor/circuit.mjs'
import {spot} from './harbor/arena-sound.mjs'
import {makeTries} from './tries.mjs'
import {words as gift} from '../morelight.mjs'
import {vantage} from '../freelook.mjs'
import {hudPolicy} from '../clearview.law.mjs'
const {min,max,hypot,atan2,sin,cos,abs}=Math
// The first look: at whoever is nearest, turned aside as little as it takes to have no wall between the lens and your shoulders.
export const faces=(x,o,solid,aspect=1.6)=>vantage({hero:{x,v:[0,0,0],face:o.map((v,k)=>v-x[k])},foes:[{x:o,v:[0,0,0]}],solid:p=>solid(...p),low:0,aspect}).yaw
const NONE=new Set(),TAPS={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'in',ArrowUp:'in',KeyS:'all',ArrowDown:'all'} // a tap can be shorter than a picture
export const STEPS=4,OPENS=1.6,AGAIN=16,ALONE=12,STAYS=6 // steps of the law in one picture at most; s before it begins; s until the next one comes by itself; s without a hand before the eye chooses for itself; s it stays at least

// Whom to go to when you press left or right: the next one to that side of the lens.
export function beside(list,eye,yaw,from,way){let best=-1,least=9
  for(const {i,at} of list){if(i===from)continue;const a=atan2(at[0]-eye[0],-(at[2]-eye[2]))-yaw,off=atan2(sin(a),cos(a))*way,v=off>.02?off:off+2*Math.PI;if(v<least){least=v;best=i}}
  return best}
// Who is worth looking at: hurt and still fighting, busy with others, about to learn something. The one you see now keeps a small lead.
export function worth(g,now){let best=-1,most=-1e9;const t=g.s.time
  for(const f of g.s.f){if(f.out)continue;const near=g.s.f.reduce((n,o)=>n+(!o.out&&o!==f&&hypot(o.x[0]-f.x[0],o.x[1]-f.x[1],o.x[2]-f.x[2])<45),0),w=g.grow.who[f.i],v=near*.5+(1-g.left(f.i))*1.6+min(w.steps,7)*.5+(f.act?.live?1.5:0)+(f.draw||f.seam?2:0)+(w.kindle?1.2:0)+(g.bond.mates(f.i).length?.9:0)+min(4,g.tally[f.i].downs)*.56+(f.i===now?(g.many===MOST&&g.show?-1.2:.8):0)+.3*sin(t*.2+f.i*2)
    if(v>most){most=v;best=f.i}}
  return best}

export function makeGames(game){
  const params=new URLSearchParams(globalThis.location?.search??''),many=max(2,min(MOST,Number(params.get('many'))||MOST)),first=Number(params.get('games'))||1
  const words=makeWords(),door=doorstep(),table=makeTable({calm:game.calm}),stage=makeStage({phone:game.phone,calm:game.calm,town:game.town,airDesk:game.airDesk,airLevel:game.airLevel,alive:params.get('alive')==='0'?0:1})
  const grounds=new Map()
  let g=null,follow=-1,resume=null,count=0,acc=0,age=0,after=0,land=null,ready=false,auto=true,idle=0,since=0,pick=null,right=null,time=0,wind=0,joins=null,pressed=false,spent={law:0,draw:0,n:0},tap=null,wants=params.has('games'),inside=true,home=null,facing=null,locked=null,tries=null,list=0,ended=true,activeOwn=false;const cross=crossed() // inside: you are in it as yourself. home: how the town was looked at. facing: where to look first
  let field=params.has('ringside')?2:params.has('field')?MOST:0,matchNo=0
  const cup=circuit(),startHere=!params.has('city')&&!params.has('games')&&!params.has('ringside')
  const backTo=startHere&&(!field||params.has('circuit'))?cup.resume:null
  if(startHere&&(params.has('circuit')))field=MOST
  const explicitSeat=startHere&&params.has('circuit')&&(params.has('play')||params.has('watch')||params.has('legend'))
  let returning=explicitSeat&&backTo?{...backTo,play:false,queued:false}:backTo
  const showEntry=entry(take)
  function strip(open=false){
    showEntry({open,active:!!g,edition:EDITION,field:field===MOST,round:matchNo,seat:g?.seat??-1,
     game:g,shared:!!g&&friends.on,me:g?.seat>=0?bookName(g.people[g.seat]):g?.people[g.own]?.name||'your Chimera',queued:!!g&&promised===g,over:!!g?.result,out:!!g?.s.f[g.own]?.out,
     travel:!!trip,world:tour[g?.course]})
  }
  function reserve(on){
    if(field!==MOST||!g?.show||g.seat>=0||g.own<0)return false
    promised=on?g:null;g.reserved=on;tap=null;cup.standby();strip()
    return true
  }
  if(backTo){field=MOST;matchNo=backTo.round-1;count=backTo.seed-first}
  if(field)wants=true
  let promised=null,walkIn=0,trip=null
  const launchable=()=>!friends.on&&field===MOST&&canFly(g,matchNo,{auto,inside,pending:!!promised,routed:!!game.route})
  const falls=makeFalls(landfall),bodies=field===MOST&&ownBodies(params)
  const up=()=>g.s.f.filter(f=>!f.out).map(f=>({i:f.i,at:f.x}))
  let borrowed=-1
  const friends=fieldPage({game,leave,join:joinSeat,release:()=>rise(),watching:()=>follow,
    follow:k=>{if(typeof k==='number'){if(k<0)follow=-1;else to(k);auto=false;idle=0}else tap=k},
    before:()=>stage.before(),
    fall:name=>words.say([name+' fell. You’re watching. Choose another fighter when you like.',5],3),
    arrive(f){borrowed=-1;promised=null;tries=null;activeOwn=false;if(f.match!==(g?.live??g))begin(f)},
    after(){if(g.seat!==borrowed){borrowed=g.seat;if(borrowed>=0)sit(borrowed,true);else rise(true,true)}
      g.follow?.();after_();if(g.result&&!ended){game.release();finish('over')}}})
  function begin(shared){
    trip=null
    if(shared){finish('changed');matchNo=shared.round-1;inside=false}
    const initial=shared?null:returning;returning=null
    const taking=!shared&&field===MOST&&(initial?.play===true||g&&g===promised&&g.result&&g.seat<0)
    promised=null
    const stop=field===MOST&&game.route?venue(matchNo+1):0,planet=stop===3?0:stop,destination=game.route?.[planet],slot=field===MOST?stop:-1,down=g?.result?g.s.f.filter(f=>f.out).map(f=>f.i):[]
    land=shared?null:grounds.get(slot)??null
    const old=land?.cells.slice();g=shared?.match??games({seed:field===2?first+Math.floor(matchNo/2):first+count++,many:field||many,show:!!field,routing:field===MOST?1:0,wary:1,bed:1,apart:1,townfolk:(function openDoors(field,most,params) {
  if(field!==most)return 0
  if(params.has('townfolk'))return params.get('townfolk')==='0'?0:1
  return params.has('circuit')||params.has('field')?1:0
})(field,MOST,params),contest:2,takeover:3,gear:field===MOST?asked(params):0,quarters:field===MOST&&params.get('quarters')!=='0'?1:0,ground:fromAddress(params,field===MOST),mediumRevision:field===MOST?1:0,walls:2,powers:field===MOST?2:0,swap:field===2&&!!(matchNo%2),town:stop===3?'breakwater':destination?.key,place:destination?.seed??game.place,land,own:(inside&&!field||field===MOST)?{name:game.own()}:null});if(bodies&&!shared)g=behind(g,{hold:()=>friends.on});land=g.s.grid;grounds.set(slot,land);if(field)matchNo++
    if(field){cup.begin(g,matchNo,stop);g.planet=planet;g.port=destination;g.scene=game.districts?.[planet]}else cup.clear()
    if(old){const changed=new Set();for(let i=0;i<old.length;i++)if(old[i]!==land.cells[i])changed.add(i);game.view().mark(land,changed)}else if(shared||!friends.invited)game.view().dawn?.(land,planet)
    g.onward=shared||field!==MOST||params.get('onward')==='0'?null:comeFrom(g,stop,tour,down);walkIn=field===MOST?2.45+(g.onward?SIGHT:0):0;stage.begin(g);follow=field===MOST&&!inside?(rotation(g)?.kick??3):-1;acc=age=after=since=0;ready=false;auto=true;idle=0;joins=null;pick=choice(['left','right','in','all']);tries=g.own>=0?makeTries({g,i:g.own}):null;list=0;ended=false;activeOwn=false;words.fresh?.();words.list(null)
    if(shared){walkIn=0;age=OPENS+.01}else friends.begin(field===MOST?g.live??g:null,matchNo)
    if(inside||taking)sit(g.own)
    else if(initial?.queued===true)reserve(true)
    strip()
  }
  function enter({watch=false}={}){inside=!watch;resume??=pauseSquare();game.start();words.at(true);if(!friends.waitingGuest())begin()}
  function leave(){if(!g&&!friends.blind)return;friends.close(true);trip=null;promised=null;cup.clear();field=0;tap=null;right=null;finish('left');words.list(null);g=null;game.release(true);if(home)game.stand(...home);home=facing=null;stage.rest();words.at(false);resume?.();resume=null;door.shut();strip(true)}
  const who=()=>follow>=0?g.s.f[follow]:null
  // The camera of the town turns to where you should look first. Before it has ever been held it cannot, so it is asked again one picture later.
  function face(){if(facing===null)return;const was=game.stand(facing);if(was){home??=was;facing=null}}
  function to(i,{by='hand'}={}){if(i<0||i===follow)return;follow=i;since=0;if(by==='hand'){auto=false;idle=0}}
  function sit(i,agreed=false){if(friends.on&&!agreed)return friends.take(i);if(i<0||g.result||g.s.f[i].out||g.live&&(g.live.result||g.live.s.f[i].out))return;if(i===g.own)activeOwn=true;promised=null;g.reserved=false;const x=g.s.f[i].x,seen=follow===i&&age>1;follow=i;joins=null;pressed=true;locked=null;game.release();if(!agreed)g.step({seat:i,move:[0,0,0]});if(field)cup.standby();if(!agreed)after_()
    const o=up().filter(q=>q.i!==i).sort((p,q)=>hypot(p.at[0]-x[0],p.at[2]-x[2])-hypot(q.at[0]-x[0],q.at[2]-x[2]))[0];facing=seen||!o?stage.yaw:faces(x,o.at,cellAt(g.s.grid),game.aspect());face();words.say([`You are ${introduction(g.people[i],friends.on)}. ${g.every&&i===g.own?'Every power is yours':ways(i)}.`,5])}
  function rise(voluntary=true,agreed=false){
    if(!agreed&&friends.on)return friends.release()
    if(!agreed&&g.seat<0)return
    if(voluntary){activeOwn=false;list=0;words.list(null);words.fresh?.()}
    if(!agreed){if(g.result)g.releaseAfterBell();else{g.step({seat:-1});after_()}}
    if(field)cup.standby();game.release();auto=false;idle=0;pick=choice(['left','right','in','all'])
  }
  const ways=i=>g.grow.ways(i).map(k=>WAYS[k].word).join(', ')
  // The end, or your own part of it: what you and your other two tried is on the glass for a while.
  const LIST=16,lines=()=>{const hp=hudPolicy({playing:g?.seat>=0,inBody:g?.seat===follow,activeOwn,endedOrOut:true});if(!tries||!hp.showTries){list=0;words.list(null);return}list=LIST;words.list(tries.lines())}
  function finish(why){if(ended)return;ended=true;tries?.close();if(why==='over'){const l=g.feat?.toast(i=>i===15&&g.many===30?'Wizard':who(g,i)?.name);if(l)words.say([l,6])}}
  // One step of the law and everything that listens to it.
  function after_(){const s=g.s;if(!ended){if(field)cup.step();if(g.seat===g.own)tries?.after()}stage.after();wind++;const v=game.view();v.feed?.(s.grid,s.events,wind);if(s.dirty?.size)v.mark(s.grid,s.dirty)
    for(const e of g.told){if(e.type==='end'&&field===MOST)continue;words.say(line(g,e,{follow,playing:g.seat>=0}))}if(g.seat===g.own)for(const e of s.events)if(e.type==='more'&&e.by===g.own){const l=gift(e,{me:g.own,mine:true,who:g.people.map(bookName)});if(l)words.say([l[0]+'.',4])}hear()}
  // The nearest noises, not all of them: thirty at once are a roar.
  function hear(s=g.s,subject=follow){const ear=stage.ear;if(!ear)return;let n=0;for(const e of s.events){if(n>9)break;const mic=spot(e,ear,subject);if(!mic)continue;n++;game.sound(e,mic,s.pace,subject<0?-1:e.by===subject?0:e.to===subject?1:-1)}}
  function mine(first){const u=game.hands(first)??{},out={...u};if(out.act==='join'){delete out.act;if(!pressed){joins=out.guard?-2:nearest();pressed=true}}else pressed=false
    if(['tag','fuse'].includes(out.act))delete out.act;out.join=joins;joins=null;return out}
  // An open hand first. Then whoever is nearest and could say yes.
  function nearest(){const me=g.seat,x=g.s.f[me].x,open=g.bond.offers(me),d=i=>hypot(g.s.f[i].x[0]-x[0],g.s.f[i].x[1]-x[1],g.s.f[i].x[2]-x[2]),near=l=>[...l].sort((a,b)=>d(a)-d(b))[0]
    return near(open)??near(up().map(q=>q.i).filter(i=>i!==me&&g.bond.may(me,i)))??null}
  function law(dt){acc=min(acc+dt,STEP*(field===MOST&&g.seat<0?6:STEPS));let one=true;while(acc>=STEP-1e-9){acc-=STEP;if(friends.on){friends.tick(g.seat>=0?mine(one):null);one=false;continue}stage.before();const over=!!g.result;if(over)g.rest();else g.step(g.seat>=0?mine(one):null);one=false;after_();if(g.result&&!over){game.release();finish('over');lines()}}if(friends.on)friends.flush()}
  function choose(input,dt){
    const said=tap??pick?.(...direction({...input,keys:NONE}));tap=null
    if(g.result&&friends.on){after=friends.rest;if(said==='all')leave();return}
    if(g.result){after+=dt
      if(!said&&field===MOST&&auto&&g.final?.winners?.length){const hero=rotation(g)?.kick;if(hero!=null)to(hero,{by:'eye'})}
      if((field!==MOST&&said==='in')||after>AGAIN){begin();return}if(said==='all'){if(field!==MOST)leave();return}if(said)to(beside(up(),stage.ear?.x??[0,0,0],stage.yaw,follow,said==='left'?-1:1));return}
    if(said==='in'){if(!promised)joinSeat()}else if(said==='all'){follow=-1;auto=false;idle=0}else if(said)to(follow<0?friends.find(said)??worth(g,-1):beside(up(),stage.ear?.x??[0,0,0],stage.yaw,follow,said==='left'?-1:1))
    idle+=dt;if(idle>ALONE&&!friends.following(follow))auto=true
    since+=dt
    {const i=falls.watch(g,{follow,auto,playing:g.seat>=0,busy:ridingBeam(g.s,follow)});if(i>=0){if(i!==follow)to(i,{by:'eye'});return}} // who is beaten is seen all the way down
    if(auto&&field===MOST){const view=rotation(g);if(view){to(nextExchange(g,view.kick,falls.held,falls.gone),{by:'eye'});return}}
    if(auto&&age>OPENS+1.5){
      const hot=field===MOST&&since>3.4?g.broadcast?.()?.event:null
      if(hot&&hot.priority>=5&&g.s.time-hot.t<.72&&hot.i!==follow&&hot.j!==follow&&!g.s.f[hot.i]?.out)to(hot.i,{by:'eye'})
      else if(follow<0||since>STAYS||who().out&&since>2.2){const i=worth(g,follow);if(i===follow)since=STAYS-1;else to(i,{by:'eye'})}
    }
  }
  function throughSpace(v,dt,input){
    const close=tap??pick?.(...direction({...input,keys:NONE}));tap=null
    if(close==='all'&&field!==MOST){leave();return}
    if(promised||(field!==MOST&&close==='in')){begin();return}
    if(trip.step(dt,stage,hear)){begin();return}
    const {packet,flight,c}=trip
    packet.shore=trip.port?.(c.zero,flight.progress)??null
    const {drag,turn,zoom}=game.look().take(dt)
    const watch=flight.picks.kick
    stage.draw(v,dt,{follow:watch,part:trip.fraction,look:{look:input.stick?.look??[0,0],drag,turn,scale:zoom},aspect:game.aspect(),wind})
    words.step(dt,{who:EDITION+' · Exhibition    /    '+flight.from+' to '+flight.to+'    /    '+bookName(packet.people[watch])+
      '    /    '+Math.ceil(c.seconds-c.elapsed)+'s max',how:null,playing:false})
  }
  function frame(dt){
    time+=dt;age+=dt;game.fingers(dt);const input=game.input(),{stick,keys}=input
    const arrow=arrows(right,{arrow:stick?.act==='join'?'join':null,time});right=arrow.memory;if(arrow.press==='fight'){back();if(!g)return}
    if(trip){throughSpace(game.view(),dt,input);strip();return}
    if(friends.arriving){friends.tick(null);friends.flush();if(friends.arriving){friends.draw();return}}
    if(friends.on)friends.controls(input)
    // Everything that takes long happens before the first blow, a little in every picture.
    const v=game.view();if(!land.district&&g.scene&&g.course>0&&(!v.smooth||v.smooth.off))g.scene.build?.(true);if(!ready){const some=v.work(land,game.phone?10:24),dressing=stage.dress();ready=!some&&!dressing}else v.work(land,6)
    if(ready)walkIn=max(0,walkIn-dt)
    harborTime(g,walkIn,ready)
    if(g?.onward)g.onward.gone=ready?2.45+SIGHT-walkIn:0 // s since the first look at the world where the fight goes on
    const t0=now(),short=cross(input.cross,dt,g.seat<0&&!friends.blind);if(short)tap=short;if(g.seat<0)choose(input,dt);if(!g)return
    if(after>=LAUNCH&&launchable()){
       trip=depart(g,matchNo)
       if(trip){trip.port=crossingPort({from:venue(matchNo),to:venue(matchNo+1),route:game.route,grounds,view:v,quarters:params.get('quarters')==='0'?0:1});g.bell=null;stage.begin(trip.packet);words.list(null);throughSpace(v,dt,input);return}
    }
    const go=friends.on||ready&&age>OPENS&&walkIn<=0
    if(go)law(dt)
    if(g.result&&field===MOST&&g.seat>=0){rise(false);auto=true;locked=null}
    if(field===MOST)g.bell=interval(matchNo,tour[game.route?venue(matchNo+1):0],g.result?after:null,launchable()?LAUNCH:AGAIN,go?0:walkIn,ready)
    if(g.bell&&launchable())g.bell.flight=true
    const t1=now()
    if(g.seat>=0&&g.s.f[g.seat].out){const i=g.seat;rise(false);auto=false;follow=i;since=-1;locked=null;if(i===g.own)lines();words.say([field===MOST?'You’re out. Choose Join round '+(matchNo+1)+' to play again.':'You are out. Stand by somebody else, or go on as them.',6],3)}
    if(!(auto&&field===MOST)&&follow>=0&&g.s.f[follow].out&&falls.held!==follow&&!g.result&&g.seat<0&&since>2.6)to(g.tally[follow].by>=0&&!g.s.f[g.tally[follow].by].out?g.tally[follow].by:worth(g,-1),{by:'eye'})
    const {drag,turn,zoom}=g.seat>=0?{drag:[0,0],turn:[0,0],zoom:1}:game.look().take(dt),[lx,ly]=stick?.look??[0,0]
    stage.draw(v,dt,{part:go?min(1,acc/STEP):1,follow,flightMark:falls.mark,aside:falls.aside,asideMark:falls.asideMark,playing:g.seat>=0,look:{look:[lx+(Number(keys.has('KeyE'))-Number(keys.has('KeyQ')))*2,ly],drag,turn,scale:zoom},aspect:game.aspect(),rain:land.district&&g.seat<0?0:game.rain(),ready,grid:g.scene?.grid??game.town.grid,city:game.city,wind,own:o=>game.eye(dt,o)});if(g.seat>=0){face();const l=stage.lock;if(l!==locked){if(l!==null)words.say([`Locked on ${bookName(g.people[l])}.`,4]);else if(!g.s.f[locked].out)words.say(['Lock off.',4]);locked=l}}
    const t2=now();if(list>0&&(list-=dt)<=0)words.list(null);spent={law:spent.law+t1-t0,draw:spent.draw+t2-t1,n:spent.n+1}
    said(dt,input,go);strip();friends.draw(go)
  }
  // Somebody asks for another world while a match is on: the match comes first, and this says how to leave it.
  const tell=()=>{if(g&&field===MOST)words.say([g.seat>=0?'Choose Watch, then City.':promised?'Choose Cancel spot, then City.':'Choose City to leave the tournament.',5]);else if(g)words.say([`First back to the town: ${names(game.input().inHand,game.touch).out}.`,5])}
  const now=()=>globalThis.performance?.now()??0
  function back(){
    if(!g)return leave()
    if(friends.on){
      if(tap==='in'&&g.seat<0&&!friends.held){tap=null;return}
      if((g.seat>=0||friends.held)&&!friends.stopped)rise();else leave()
      return
    }
    if(g.seat>=0)rise()
    else if(field===MOST)words.say([promised?'Your spot is saved. Use Cancel spot first to leave.':'Choose City to leave the tournament.',4])
    else leave()
  }
  function said(dt,{inHand},go){const n=names(inHand,game.touch),i=follow,f=who(),mates=i>=0?g.bond.mates(i):[]
    const whom=i<0?`${up().length} still up`:`${g.seat===i?'You, ':''}${bookName(g.people[i])}${f.out?', out':mates.length?` with ${mates.map(m=>bookName(g.people[m])).join(' and ')}`:''} · ${ways(i)}`
    const how=g.result?`${big(n.go)}: another thirty. ${big(n.back)}: back to the town.`:g.seat>=0?(g.bond.offers(i).length?`${big(n.hand)}: take the hand.`:g.seat===g.own&&n.gift&&age<OPENS+9?`${big(n.lock)}: stay on one of them. ${big(n.gift)}: two more of you.`:age<OPENS+14||g.s.time%40<5?`${big(n.hand)}: ask the nearest to stand with you. ${big(n.out)}: let go.`:null):idle<4||age<14?`${big(n.side)}: stand by another. ${big(n.go)}: be them. ${big(n.back)}: see all. ${big(n.out)}: leave.`:null
    const header=field===2?'Kestrel × Deji':field?EDITION+' · '+tour[g.course]+'   /   R'+matchNo+'   /   '+(g.result?.team?.length??up().length)+' of '+MOST:''
    const tip=g.result&&friends.on?'Next field in '+Math.max(0,Math.ceil(AGAIN-after))+' s · '+big(n.back)+' to leave':
       field===MOST&&g.seat>=0?handHint({state:g.s,seat:g.seat,id:inHand,touch:game.touch,ready:go,focus:globalThis.document?.hasFocus?.()!==false}):
       field===MOST&&promised?'Spot saved for round '+(matchNo+1):field===MOST&&g.result?'Next round starts automatically · City to leave':field===MOST&&g.s.f[g.own]?.out?'Join round '+(matchNo+1)+' to play next':g.result?big(n.go)+' for the next match · '+big(n.back)+' to return':g.seat>=0?big(n.out)+' to watch':big(n.side)+' to follow · '+big(n.go)+(field===2?' to take over · '+big(n.out)+' to leave':' to play · City to leave')
    const hp=hudPolicy({playing:g.seat>=0,inBody:g.seat===i&&i>=0,activeOwn,endedOrOut:!!g.result})
    const spd=hp.showSpeed&&f?' · '+Math.round(hypot(...f.v)*3.6)+' km/h':''
    const bell=field===MOST?nextDash(g.bell):''
    const privateLine=[bell,spd.slice(3)].filter(Boolean).join('    ·    ')||null
    words.step(dt,{beat:go&&!friends.on&&!promised?inFrame(g,'kick',i):null,who:g.seat>=0&&field===MOST?privateLine:bell?header+'    /    '+bell:(field?header+'   /   '+(g.result?(g.result.over==='long'?'Time limit':g.result.team.map(i=>bookName(g.people[i])).join(' & ')||'Draw'):i>=0?whom+(g.stats[i]?.morph?.form?' · '+g.stats[i].morph.form:'')+spd:'Director')+(g.tape.length||g.exhibition?' · Exhibition':''):whom),how:field?(friends.on&&g.seat<0&&!g.result?friends.hint(i>=0&&!f.out?i:worth(g,-1),inHand):age<10||g.result||g.seat>=0&&(field===MOST||idle<2)?tip:null):how,playing:g.seat>=0})}
  const big=t=>t[0].toUpperCase()+t.slice(1)
  function joinSeat(){
      if(!g||trip||promised||g.seat>=0||g.result)return false
      if(field===MOST&&g.own>=0&&g.s.f[g.own].out){
        words.say(['Choose Join round '+(matchNo+1)+' to play again.',4]);return false
      }
      const i=field===MOST&&g.own>=0?g.own:follow>=0&&!g.s.f[follow].out?follow:worth(g,-1)
      if(i<0)return false
      if(friends.on)return friends.take(i)
      sit(i);return g.seat===i
    }
    function take(mode){
      if(typeof mode==='string'&&(mode.startsWith('play@')||mode.startsWith('follow@'))){
        if(!g||field!==MOST||friends.on||promised||trip||g.seat>=0)return false
        const i=openBook(g,mode.slice(mode.indexOf('@')+1))
        if(i<0)return false
        if(mode.startsWith('follow@')){to(i);auto=false;idle=0;return true}
        sit(i);strip();return g.seat===i
      }
      if(friends.on&&['next','reserve','cancel','field','duel'].includes(mode))return false
      if(mode==='next'||mode==='reserve'||mode==='cancel')return reserve(mode==='next'?promised!==g:mode==='reserve')
      if(mode==='play'){
        if(!g&&!take('field'))return false
        return field===MOST&&joinSeat()
      }
      if(mode==='field'&&g&&field===MOST)return true
      if(promised&&mode!=='leave')return false
      if(mode==='join')return joinSeat()
      if(mode==='watch'){if(!g||g.seat<0&&!friends.held)return false;rise();return true}
      if(mode==='leave'){if(!g&&!friends.blind)return false;if(g?.seat>=0)rise();leave();return true}
      if(!['field','duel'].includes(mode)||g&&g.seat>=0||!g&&!game.available(true))return false
      if(g){finish('changed');game.release(true);words.list(null)}
      promised=null;tap=null;right=null;returning=null
      if(field===2||mode==='duel')matchNo=0
      field=mode==='duel'?2:MOST;inside=false;wants=false
      if(g)begin();else enter({watch:true})
      return !!g
    }
    if(field===MOST&&friends.invited){wants=false;queueMicrotask(()=>enter({watch:true}))}
    return {take,share:friends.share,get sharing(){return friends.state},sharedSum:friends.sum,get queued(){return !!g&&promised===g},clear:(p,opts)=>stage.clear(p,opts),get cup(){return cup.book},get round(){return matchNo},get active(){return !!g||friends.blind},get near(){return door.near},get seat(){return g?.seat??-1},get yaw(){return stage.yaw},get flight(){return trip?.packet??null},get arena(){return g?.a??null},get match(){return g},get follow(){return follow},get stage(){return stage},get spent(){return spent},clock(){spent={law:0,draw:0,n:0}},
    enter,leave,to,sit,rise,words,tell,get tries(){return tries},
    key(e){
      if((e.code==='F6'||e.code==='F7')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){
        if(e.repeat)return true
        if(!take(e.code==='F6'?'duel':'field'))words.say([g?.seat>=0?'Return to watching first.':'Finish this move or close the panel first.',4])
        return true
      }
      if(!g&&!friends.blind)return false;if(friends.key(e))return true;if(e.code==='Comma'){if(!e.repeat)back();return true}if((!g||g.seat<0)&&TAPS[e.code]){if(!e.repeat&&!friends.blind)tap=TAPS[e.code];return true}return ['Slash','Semicolon','KeyO','Backspace','KeyY','Digit7'].includes(e.code)},
    // In the town, once a picture, while the square is drawn.
    street(view,open,at,eye,dt,invited=open){time+=dt;strip(invited);if(open)table(view,eye,time,dt,at,door.near)
      if(wants&&(open||invited&&field===MOST)){wants=false;enter({watch:!!field||params.has('watch')});if(field===MOST&&params.has('legend')&&!params.has('watch'))take('play@'+params.get('legend'))
        if(field===MOST&&params.has('circuit')&&params.has('play')&&!params.has('watch')&&!promised&&g?.seat<0)take('join')
        return}
      const answer=door.step(open&&game.available(),at,...direction(game.input()));if(answer==='in'||answer==='watch'){
        if(!params.has('games')&&!params.has('many'))take(answer==='in'?'play':'field')
        else enter({watch:answer==='watch'})
      }
      words.step(dt,{who:door.near?'The Chimera Games. Thirty in one city.':null,how:door.near?`${big(names(game.input().inHand,game.touch).go)}: go in. ${big(names(game.input().inHand,game.touch).side)}: only watch. ${big(names(game.input().inHand,game.touch).back)}: not now.`:null})},
    frame,
    // For a test: run the law without a picture.
    run(seconds){if(!g||trip)return;if(friends.on){for(let k=Math.round(seconds/STEP);k>0;k--)law(STEP);return}ready=true;walkIn=0;age=max(age,OPENS+.01);for(let k=Math.round(seconds/STEP);k>0&&g;k--){stage.before();if(g.result)g.rest();else g.step(g.seat>=0?mine(k===1):null);after_()}}}
}

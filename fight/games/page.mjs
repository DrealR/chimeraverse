// The Games on the page: thirty in one city, and you among them, or beside one of them.
// The page lends its hands, its lens and its ears, and gets them back where they were. The match itself is games.mjs and knows no page.
//
// Rule: the law runs in whole steps. A picture that comes late gets fewer of them, never a different match.
import {STEP} from '../arena.mjs'
import {arrows} from '../callpad.mjs'
import {choice,crossed,direction,pauseSquare} from './borrow.mjs'
import {cellAt} from './camera.mjs'
import {games,MOST} from './games.mjs'
import {makeStage} from './stage.mjs'
import {doorstep,makeTable} from './door.mjs'
import {makeWords,line,names} from './words.mjs'
import {WAYS} from './ways.mjs'
import {circuit,venue,tour,EDITION} from './harbor/circuit.mjs'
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
  const words=makeWords(),door=doorstep(),table=makeTable({calm:game.calm}),stage=makeStage({phone:game.phone,calm:game.calm,town:game.town})
  const grounds=new Map()
  let g=null,follow=-1,resume=null,count=0,acc=0,age=0,after=0,land=null,ready=false,auto=true,idle=0,since=0,pick=null,right=null,time=0,wind=0,joins=null,pressed=false,spent={law:0,draw:0,n:0},tap=null,wants=params.has('games'),inside=true,home=null,facing=null,locked=null,tries=null,list=0,ended=true,activeOwn=false;const cross=crossed() // inside: you are in it as yourself. home: how the town was looked at. facing: where to look first
  let field=params.has('ringside')?2:params.has('field')?MOST:0,matchNo=0
  const cup=circuit(),backTo=!params.has('games')&&!field?cup.resume:null
  if(backTo){field=MOST;matchNo=backTo.round-1;count=backTo.seed-first}
  if(field)wants=true
  let promised=null,walkIn=0
  const up=()=>g.s.f.filter(f=>!f.out).map(f=>({i:f.i,at:f.x}))
  function begin(){
    const taking=field===MOST&&g&&g===promised&&g.result&&g.seat<0
    promised=null
    const stop=field===MOST&&game.route?venue(matchNo+1):0,planet=stop===3?0:stop,destination=game.route?.[planet],slot=field===MOST?stop:-1
    land=grounds.get(slot)??null
    const old=land?.cells.slice();g=games({seed:field===2?first+Math.floor(matchNo/2):first+count++,many:field||many,show:!!field,swap:field===2&&!!(matchNo%2),town:stop===3?'breakwater':destination?.key,place:destination?.seed??game.place,land,own:(inside&&!field||field===MOST)?{name:game.own()}:null});land=g.s.grid;grounds.set(slot,land);if(field)matchNo++
    if(field){cup.begin(g,matchNo,stop);g.planet=planet;g.port=destination;g.scene=game.districts?.[planet]}else cup.clear()
    if(old){const changed=new Set();for(let i=0;i<old.length;i++)if(old[i]!==land.cells[i])changed.add(i);game.view().mark(land,changed)}else game.view().dawn?.(land,planet)
    walkIn=field===MOST?2.45:0;stage.begin(g);follow=field===MOST&&!inside?worth(g,-1):-1;acc=age=after=since=0;ready=false;auto=true;idle=0;joins=null;pick=choice(['left','right','in','all']);tries=g.own>=0?makeTries({g,i:g.own}):null;list=0;ended=false;activeOwn=false;words.fresh?.();words.list(null);if(inside||taking)sit(g.own)
  }
  function enter({watch=false}={}){inside=!watch;resume??=pauseSquare();game.start();words.at(true);begin()}
  function leave(){if(!g)return;promised=null;cup.clear();field=matchNo=0;finish('left');words.list(null);g=null;game.release(true);if(home)game.stand(...home);home=facing=null;stage.rest();words.at(false);resume?.();resume=null;door.shut()}
  const who=()=>follow>=0?g.s.f[follow]:null
  // The camera of the town turns to where you should look first. Before it has ever been held it cannot, so it is asked again one picture later.
  function face(){if(facing===null)return;const was=game.stand(facing);if(was){home??=was;facing=null}}
  function to(i,{by='hand'}={}){if(i<0||i===follow)return;follow=i;since=0;if(by==='hand'){auto=false;idle=0}}
  function sit(i){if(i<0||g.result||g.s.f[i].out)return;if(i===g.own)activeOwn=true;promised=null;const x=g.s.f[i].x,seen=follow===i&&age>1;follow=i;joins=null;pressed=true;locked=null;game.release();g.step({seat:i,move:[0,0,0]});if(field)cup.standby();after_()
    const o=up().filter(q=>q.i!==i).sort((p,q)=>hypot(p.at[0]-x[0],p.at[2]-x[2])-hypot(q.at[0]-x[0],q.at[2]-x[2]))[0];facing=seen||!o?stage.yaw:faces(x,o.at,cellAt(g.s.grid),game.aspect());face();words.say([`You are ${g.people[i].name}. ${ways(i)}.`,5])}
  function rise(voluntary=true){if(g.seat<0)return;if(voluntary){activeOwn=false;list=0;words.list(null)}g.step({seat:-1});if(field)cup.standby();after_();game.release();auto=false;idle=0;pick=choice(['left','right','in','all'])}
  const ways=i=>g.grow.ways(i).map(k=>WAYS[k].word).join(', ')
  // The end, or your own part of it: what you and your other two tried is on the glass for a while.
  const LIST=16,lines=()=>{const hp=hudPolicy({playing:g?.seat>=0,inBody:g?.seat===follow,activeOwn,endedOrOut:true});if(!tries||!hp.showTries){list=0;words.list(null);return}list=LIST;words.list(tries.lines())}
  function finish(why){if(ended)return;ended=true;tries?.close()}
  // One step of the law and everything that listens to it.
  function after_(){const s=g.s;if(!ended){if(field)cup.step();if(g.seat===g.own)tries?.after()}stage.after();wind++;const v=game.view();v.feed?.(s.grid,s.events,wind);if(s.dirty?.size)v.mark(s.grid,s.dirty)
    for(const e of g.told){if(e.type==='end'&&field===MOST)continue;words.say(line(g,e,{follow,playing:g.seat>=0}))}if(g.seat===g.own)for(const e of s.events)if(e.type==='more'&&e.by===g.own){const l=gift(e,{me:g.own,mine:true,who:g.people.map(p=>p.name)});if(l)words.say([l[0]+'.',4])}hear()}
  // The nearest noises, not all of them: thirty at once are a roar.
  function hear(){const ear=stage.ear;if(!ear)return;const s=g.s;let n=0;for(const e of s.events){if(n>9)break;const mic=spot(e,ear,follow);if(!mic)continue;n++;game.sound(e,mic,s.pace,follow<0?-1:e.by===follow?0:e.to===follow?1:-1)}}
  function mine(first){const u=game.hands(first)??{},out={...u};if(out.act==='join'){delete out.act;if(!pressed){joins=out.guard?-2:nearest();pressed=true}}else pressed=false
    if(['tag','fuse'].includes(out.act))delete out.act;out.join=joins;joins=null;return out}
  // An open hand first. Then whoever is nearest and could say yes.
  function nearest(){const me=g.seat,x=g.s.f[me].x,open=g.bond.offers(me),d=i=>hypot(g.s.f[i].x[0]-x[0],g.s.f[i].x[1]-x[1],g.s.f[i].x[2]-x[2]),near=l=>[...l].sort((a,b)=>d(a)-d(b))[0]
    return near(open)??near(up().map(q=>q.i).filter(i=>i!==me&&g.bond.may(me,i)))??null}
  function law(dt){acc=min(acc+dt,STEP*(field===MOST&&g.seat<0?6:STEPS));let one=true;while(acc>=STEP-1e-9){acc-=STEP;stage.before();const over=!!g.result;if(over)g.rest();else g.step(g.seat>=0?mine(one):null);one=false;after_();if(g.result&&!over){game.release();finish('over');lines()}}}
  function choose(input,dt){
    const said=tap??pick?.(...direction({...input,keys:NONE}));tap=null
    if(g.result){after+=dt
      if(!said&&field===MOST&&auto&&g.final?.winners?.length){const hero=g.final.winners[0];if(hero!=null)to(hero,{by:'eye'})}
      if(said==='in'||after>AGAIN){begin();return}if(said==='all'){leave();return}if(said)to(beside(up(),stage.ear?.x??[0,0,0],stage.yaw,follow,said==='left'?-1:1));return}
    if(said==='in')joinSeat();else if(said==='all'){follow=-1;auto=false;idle=0}else if(said)to(follow<0?worth(g,-1):beside(up(),stage.ear?.x??[0,0,0],stage.yaw,follow,said==='left'?-1:1))
    idle+=dt;if(idle>ALONE)auto=true
    since+=dt
    if(auto&&age>OPENS+1.5){
      const hot=field===MOST&&since>3.4?g.broadcast?.()?.event:null
      if(hot&&hot.priority>=5&&g.s.time-hot.t<.72&&hot.i!==follow&&hot.j!==follow&&!g.s.f[hot.i]?.out)to(hot.i,{by:'eye'})
      else if(follow<0||since>STAYS||who().out&&since>2.2){const i=worth(g,follow);if(i===follow)since=STAYS-1;else to(i,{by:'eye'})}
    }
  }
  function frame(dt){
    time+=dt;age+=dt;game.fingers(dt);const input=game.input(),{stick,keys}=input
    const arrow=arrows(right,{arrow:stick?.act==='join'?'join':null,time});right=arrow.memory;if(arrow.press==='fight'){back();if(!g)return}
    // Everything that takes long happens before the first blow, a little in every picture.
    const v=game.view();if(!land.district&&g.scene&&g.course>0&&(!v.smooth||v.smooth.off))g.scene.build?.(true);if(!ready){const some=v.work(land,game.phone?10:24),dressing=stage.dress();ready=!some&&!dressing}else v.work(land,6)
    if(ready)walkIn=max(0,walkIn-dt)
    const t0=now(),short=cross(input.cross,dt,g.seat<0);if(short)tap=short;if(g.seat<0)choose(input,dt);if(!g)return
    const go=ready&&age>OPENS&&walkIn<=0
    if(go)law(dt)
    const t1=now()
    if(g.seat>=0&&g.s.f[g.seat].out){const i=g.seat;rise(false);auto=false;follow=i;since=-1;locked=null;if(i===g.own)lines();words.say(['You are out. Stand by somebody else, or go on as them.',6],3)}
    if(!(auto&&field===MOST)&&follow>=0&&g.s.f[follow].out&&!g.result&&g.seat<0&&since>2.6)to(g.tally[follow].by>=0&&!g.s.f[g.tally[follow].by].out?g.tally[follow].by:worth(g,-1),{by:'eye'})
    const {drag,turn,zoom}=g.seat>=0?{drag:[0,0],turn:[0,0],zoom:1}:game.look().take(dt),[lx,ly]=stick?.look??[0,0]
    stage.draw(v,dt,{part:go?min(1,acc/STEP):1,follow,playing:g.seat>=0,look:{look:[lx+(Number(keys.has('KeyE'))-Number(keys.has('KeyQ')))*2,ly],drag,turn,scale:zoom},aspect:game.aspect(),rain:land.district&&g.seat<0?0:game.rain(),ready,grid:g.scene?.grid??game.town.grid,city:game.city,wind,own:o=>game.eye(dt,o)});if(g.seat>=0){face();const l=stage.lock;if(l!==locked){if(l!==null)words.say([`Locked on ${g.people[l].name}.`,4]);else if(!g.s.f[locked].out)words.say(['Lock off.',4]);locked=l}}
    const t2=now();if(list>0&&(list-=dt)<=0)words.list(null);spent={law:spent.law+t1-t0,draw:spent.draw+t2-t1,n:spent.n+1}
    said(dt,input)
  }
  // Somebody asks for another world while a match is on: the match comes first, and this says how to leave it.
  const tell=()=>{if(g)words.say([`First back to the town: ${names(game.input().inHand,game.touch).out}.`,5])}
  const now=()=>globalThis.performance?.now()??0
  function back(){if(g.seat>=0)rise();else leave()}
  function said(dt,{inHand}){const n=names(inHand,game.touch),i=follow,f=who(),mates=i>=0?g.bond.mates(i):[]
    const whom=i<0?`${up().length} still up`:`${g.seat===i?'You, ':''}${g.people[i].name}${f.out?', out':mates.length?` with ${mates.map(m=>g.people[m].name).join(' and ')}`:''} · ${ways(i)}`
    const how=g.result?`${big(n.go)}: another thirty. ${big(n.back)}: back to the town.`:g.seat>=0?(g.bond.offers(i).length?`${big(n.hand)}: take the hand.`:g.seat===g.own&&n.gift&&age<OPENS+9?`${big(n.lock)}: stay on one of them. ${big(n.gift)}: two more of you.`:age<OPENS+14||g.s.time%40<5?`${big(n.hand)}: ask the nearest to stand with you. ${big(n.out)}: let go.`:null):idle<4||age<14?`${big(n.side)}: stand by another. ${big(n.go)}: be them. ${big(n.back)}: see all. ${big(n.out)}: leave.`:null
    const header=field===2?'Kestrel × Deji':field?EDITION+' · '+tour[g.course]+'   /   R'+matchNo+'   /   '+(g.result?.team?.length??up().length)+' of '+MOST:''
    const tip=g.result?big(n.go)+' for the next match · '+big(n.back)+' to return':g.seat>=0?big(n.out)+' to watch':big(n.side)+' to follow · '+big(n.go)+(field===2?' to take over':' to join')+' · '+big(n.out)+' to leave'
    const hp=hudPolicy({playing:g.seat>=0,inBody:g.seat===i&&i>=0,activeOwn,endedOrOut:!!g.result})
    const spd=hp.showSpeed&&f?' · '+Math.round(hypot(...f.v)*3.6)+' km/h':''
    const bell=field===MOST&&g.result&&after>4?'Next · '+tour[game.route?venue(matchNo+1):0]+' in '+Math.ceil(Math.max(0,AGAIN-after))+'s':''
    const privateLine=[bell,spd.slice(3)].filter(Boolean).join('    ·    ')||null
    words.step(dt,{who:g.seat>=0&&field===MOST?privateLine:bell?header+'    /    '+bell:(field?header+'   /   '+(g.result?(g.result.over==='long'?'Time limit':g.result.team.map(i=>g.people[i].name).join(' & ')||'Draw'):i>=0?whom+(g.stats[i]?.morph?.form?' · '+g.stats[i].morph.form:'')+spd:'Director')+(g.tape.length?' · Exhibition':''):whom),how:field?(age<10||g.result||g.seat>=0&&idle<2?tip:null):how,playing:g.seat>=0})}
  const big=t=>t[0].toUpperCase()+t.slice(1)
  function joinSeat(){
      if(!g||g.seat>=0||g.result)return false
      if(field===MOST&&g.own>=0&&g.s.f[g.own].out){
        words.say(['Your Chimera is out. The next round brings you back.',4]);return false
      }
      const i=field===MOST&&g.own>=0?g.own:follow>=0&&!g.s.f[follow].out?follow:worth(g,-1)
      if(i<0)return false
      sit(i);return g.seat===i
    }
    function take(mode){
      if(mode==='next'){
         if(field!==MOST||!g?.show||g.seat>=0||g.own<0)return false
         promised=promised===g?null:g
         return true
      }
      if(mode==='join')return joinSeat()
      if(mode==='watch'){if(!g||g.seat<0)return false;rise();return true}
      if(mode==='leave'){if(!g)return false;if(g.seat>=0)rise();leave();return true}
      if(!['field','duel'].includes(mode)||g&&g.seat>=0||!g&&!game.available(true))return false
      if(g){finish('changed');game.release(true);words.list(null)}
      promised=null;field=mode==='duel'?2:MOST;matchNo=0;inside=false;wants=false
      if(g)begin();else enter({watch:true})
      return !!g
    }
    return {take,get queued(){return !!g&&promised===g},clear:(p,opts)=>stage.clear(p,opts),get cup(){return cup.book},get round(){return matchNo},get active(){return !!g},get near(){return door.near},get seat(){return g?.seat??-1},get yaw(){return stage.yaw},get arena(){return g?.a??null},get match(){return g},get follow(){return follow},get stage(){return stage},get spent(){return spent},clock(){spent={law:0,draw:0,n:0}},
    enter,leave,to,sit,rise,words,tell,get tries(){return tries},
    key(e){
      if((e.code==='F6'||e.code==='F7')&&!e.metaKey&&!e.ctrlKey&&!e.altKey&&!e.shiftKey){
        if(e.repeat)return true
        if(!take(e.code==='F6'?'duel':'field'))words.say([g?.seat>=0?'Return to watching first.':'Finish this move or close the panel first.',4])
        return true
      }
      if(!g)return false;if(e.code==='Comma'){if(!e.repeat)back();return true}if(g.seat<0&&TAPS[e.code]){if(!e.repeat)tap=TAPS[e.code];return true}return ['Slash','Semicolon','KeyO','Backspace','KeyY','Digit7'].includes(e.code)},
    // In the town, once a picture, while the square is drawn.
    street(view,open,at,eye,dt){time+=dt;if(open)table(view,eye,time,dt,at,door.near)
      if(wants&&open){wants=false;enter({watch:!!field||params.has('watch')});return}
      const answer=door.step(open&&game.available(),at,...direction(game.input()));if(answer==='in'||answer==='watch')enter({watch:answer==='watch'})
      words.step(dt,{who:door.near?'The Chimera Games. Thirty in one city.':null,how:door.near?`${big(names(game.input().inHand,game.touch).go)}: go in. ${big(names(game.input().inHand,game.touch).side)}: only watch. ${big(names(game.input().inHand,game.touch).back)}: not now.`:null})},
    frame,
    // For a test: run the law without a picture.
    run(seconds){if(!g)return;ready=true;walkIn=0;age=max(age,OPENS+.01);for(let k=Math.round(seconds/STEP);k>0&&g;k--){stage.before();if(g.result)g.rest();else g.step(g.seat>=0?mine(k===1):null);after_()}}}
}

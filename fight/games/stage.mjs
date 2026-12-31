import {exposureFor} from './moving/bank-focus/exposure.mjs'
import {showLoose} from './returning/loose.mjs'
// One picture of thirty. Full bodies for the few close to the lens, small ones for the rest, and the city they are breaking.
//
// Rule: everything here reads the match. Leaving it out changes no joule and no step.
import {opens,bare,arrivalLens as fromAbove,drawOnward,passageOf,spaceOf} from './onward/picture.mjs'
import {showcase,lineup,laurels} from './moving/framing.mjs'
import {podium} from './moving/podium.mjs'
import {here,bodyOf} from '../say/crossing.mjs'
import {stars,reserve} from './moving/rotation.mjs'
import {sightline,rival as exchangeRival} from './moving/track.mjs'
import {marks} from './moving/scene-angle.mjs'
import {onFilm} from './moving/exchange-scene.mjs'
import {castHarbor} from './harbor/paint.mjs'
import {uniformFor} from './harbor/foundry.mjs'
import {fieldLight} from './harbor/beam-line.mjs'
import {wear} from '../arena.mjs'
import {CELL,X,Z} from '../city.mjs'
import {makePerson} from '../person.mjs'
import {show as street} from '../people/body.mjs'
import {holding,carry,lay,strike} from './books/own-things.mjs'
import {makeWellShow} from '../well.page.mjs'
import {OPEN} from '../flesh/kin.mjs'
import {drawPalm} from '../ownlight.mjs'
import {makeMoreLight} from '../morelight.mjs'
import {drawBlade,drawDraw,drawSeam,drawBeam} from '../stage.mjs'
import {DRAW} from '../clashes.mjs'
import {hide as hideDragon} from '../dragon/draw.mjs'
import {hide as hideFolk} from '../people/body.mjs'
import {dice} from '../build.mjs'
import {wellRoom} from './moving/room.mjs'
import {fieldCamera,dustRoom} from './moving/track.mjs'
import {ringside} from './harbor/angles.mjs'
import {landingEye} from './moving/reverse.mjs'
import {makeFeat} from './feat-line/show.mjs'
import {makeVoice,remember} from './alive/show.mjs'
import {frameMark,landfall} from './last-fall/mark.mjs'
import {sideCam,makeLens} from './last-fall/side.mjs'
import {makeEye,cellAt} from './camera.mjs'
import {makeFar,wheel} from './far.mjs'
import {makeSigns} from './signs.mjs'
import {makeSeen} from './speed/look.mjs'
import {makeShield} from './shield/look.mjs'
import {makeAura} from './aura/look.mjs'
import {seaPicture} from './harbor/sea-picture.mjs'
import {fold} from './harbor/engine-fire.mjs'
import {makeSparks,trail} from './sparks.mjs'
import {airClouds} from '../outdoors.mjs'
import {matterWay,clear as clearViewOf} from '../clearview.law.mjs'
const {hypot,min,max,floor}=Math
import {guardLens} from './moving/guard-lens.mjs'
import {shelter} from './blades/light.mjs'
import {applyWorldHour,restoreWorldHour} from '../world-hours/law.mjs'
import {makeTownfolkLook} from './townfolk/look.mjs'
const guards=new WeakMap(),shield=makeShield(),aura=makeAura()
export const TIGHT=1.9 // m from the lens to you: nearer than this your own body is not drawn
export const CREW=6,CLOSE=48 // full bodies, and how near one has to be for that (m)
const far=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])

// Who gets a full body: the one you follow, then whoever they face, then the nearest. Somebody who has one keeps it unless another is clearly nearer.
// also: where the fighters of the other lenses are. Near to one of them is as good as near to the main eye.
export function crew(g,{follow,foe,eye,at,has=[],most=CREW,also=[]}){
  const all=g.s.f.filter(f=>!(f.within>=0)&&!(g.flight?.coasting&&f.out)).map(f=>({i:f.i,v:(f.i===follow?-1e4:f.i===foe?-1e3:0)+min(far(at(f.i),eye),...also.map(p=>far(at(f.i),p)))-(has.includes(f.i)?12:0)+(f.out?25:0)})).filter(q=>q.v<CLOSE).sort((a,b)=>a.v-b.v)
  return all.slice(0,most).map(q=>q.i)
}
import {sides as airSides} from '../pull.look.mjs'
import {makeBurn} from '../fall.look.mjs'
/** Who gets the full bodies that a machine holds and does not need: the nearest people who have none. holds: who has one of them now. */
export function guests(g,{holds,machine,most,...look}){
  const homes=holds.filter(i=>i>=0&&!machine(i))
  return crew(g,{...look,most:g.s.f.length}).filter(i=>!machine(i)&&!homes.includes(i)).slice(0,max(0,most-homes.length))
}
/** Who is painted small: whoever has no full body. In the city not the machines, they have a body of their own or lie in pieces. */
export const smallOnes=(folk,full,city,machine)=>folk.filter(f=>!full.has(f.i)&&!(city&&machine(f.i)))
export function makeStage({phone=false,calm=false,town,airDesk,airLevel,alive=0}){
  const hour=alive===1?remember():null // what was said in the last hour of the show. It outlives the round and is in no record.
  // One wake renderer and one roar bus for this stage across all rounds.
  const burn=makeBurn({calm,few:phone?.6:1,sides:airSides,me:()=>-1,mine:()=>false,desk:airDesk,level:airLevel})
  const wardrobe=new Map(),light=fieldLight({phone,calm})
  const surf=seaPicture({phone,calm}),townfolk=makeTownfolkLook({phone,calm})
  const witness=makeLens(),fallCam=sideCam(),playerLens=guardLens(),framePair=fieldCamera(),director=ringside({calm}),most=phone?3:CREW,cam=makeEye({calm}),actors=[],others=makeMoreLight({calm});let ear=null,flown=false,turned=false,lock=null,lastCast=null,lens_=null // lens_: the last picture's eye, for a test that asks who is in it
  let g=null,was=[],signs,seen,sparks,small,wells,throughWell,old=true,time=0,pick=0,waits=false
  function begin(match){
    if(g!==match)g?.feat?.leave?.()
    witness.forget()
    if(g?.flight)burn.hush()
    surf.start(match)
    g=match;was=g.s.f.map(f=>[...f.x]);signs=makeSigns({many:g.many,calm,phone});seen=makeSeen({calm,phone});sparks=makeSparks({calm,phone,seed:g.seed});small=makeFar({seed:g.seed,many:g.many,hue:wheel})
    for(const a of actors)a.i=-1
    others.clear();light.clear();ear=null;lens_=null;flown=false;lock=null;lastCast=null
    throughWell=wellRoom()
    wells=makeWellShow({phone,calm,r:dice(g.seed^0x305),tint:wheel,palm:i=>actors.find(a=>a.i===i)?.p.hand,reach:()=>{},solid:([x,y,z])=>g.s.grid.get(floor(x/CELL)+X/2,floor(y/CELL),floor(z/CELL)+Z/2)})
    match.clear=(p,opts)=>clearFor(match,p,opts)
    if(match.many===30&&!match.feat)match.feat=makeFeat(hour?{voice:makeVoice({memory:hour})}:{})
    old=true;cam.cut()
  }
  // One full body at a time: making one takes longer than a picture should.
  function dress(){const n=actors.filter(q=>!q.guest).length;if(n>=most)return false;const p=makePerson(n,wear(),{kind:n%2?'oro':'aster',calm,grip:true});actors.splice(n,0,{p,i:-1,new:true});return true} // guests stand behind the six
  // Before the law moves, once for each step: where everybody was. After it: what happened.
  const before=()=>{for(const f of g.s.f)was[f.i]=f.within>=0?null:[...f.x]}
  function after(){surf.step(g);g.feat?.hear(g);signs.hear(g.told);sparks.hear(g.s);shield.hear(g.s.events,i=>g.s.f[i]?.x,g.s.time);for(const e of g.s.events)others.hear(e);for(const a of actors)if(a.i>=0)a.p.follow(g.s.airPose??g.s,a.i,g.hands[a.i]??null)}
  function draw(view,dt,{part=1,follow=-1,flightMark=null,aside=-1,asideMark=null,playing=false,look,aspect=1.6,rain=0,ready=true,grid=null,city,wind=0,own=null}){
    time+=dt;const {a,s}=g,body=i=>{const f=s.f[i],w=was[i];if(!w||f.jumped===s.tick&&Number.isInteger(s.tick))return f.x.slice();return [w[0]+(f.x[0]-w[0])*part,w[1]+(f.x[1]-w[1])*part,w[2]+(f.x[2]-w[2])*part]},local=s.f.map(f=>body(f.i))
    if(follow>=0)follow=bodyOf(s,follow)?.i??-1
    const arc=g.result&&!playing?lineup(g,local,podium(g),cellAt(s.grid)):null,at=arc?.places??local
    const up=s.f.filter(here),me=follow>=0?s.f[follow]:null,targetSeat=me&&!me.out&&me.target>=0&&here(bodyOf(s,me.target))?bodyOf(s,me.target).i:-1,foe=playing?targetSeat:exchangeRival(g,follow,targetSeat)
    // Whoever flies has the camera they know from the town. Whoever watches has the one that finds its own way.
    const fresh=!playing&&me?.out?landfall(g,follow,true):null
    const anchor=frameMark(fresh??flightMark,follow,look,playing)??at[follow]
    const handLens=playing&&me&&own?own({at:i=>at[i],solid:cellAt(s.grid)}):null,mine=g.show&&g.many===30?playerLens(handLens,me,at[follow],cellAt(s.grid),dt):handLens,far_=mine?far(mine.eye,at[follow]):0
    if(!!mine!==flown){flown=!!mine;turned=true;if(!mine)cam.cut()}
    if(mine){ear={x:mine.eye,right:mine.r,v:ear&&dt>0&&!turned?mine.eye.map((v,k)=>(v-ear.x[k])/dt):[0,0,0],wet:false};cam.yaw=mine.yaw}
    const original=mine?{...mine,cut:turned,far:far_,whole:false}:cam.frame({who:me?anchor:null,foe:foe>=0?at[foe]:null,all:up.map(f=>at[f.i]),id:follow,pace:me?hypot(...me.v):0,playing,aspect,dt,solid:cellAt(s.grid),ring:g.ring()},look)
    if(!playing)onFilm(g,'kick',follow,null)
    const directed=director(g,{follow,foe,at,base:original,dt,look,aspect,solid:cellAt(s.grid),playing})
    const circuit=g.show&&g.many===30,wall=cellAt(s.grid)
    let eye=circuit&&!playing&&!directed.manual&&me&&!me.out&&(!g.result||podium(g)?.kick===follow)?
       framePair('kick',{g,i:follow,j:foe,a:at[follow],b:at[foe],at:i=>at[i],base:[0,0,0],solid:p=>wall(...p),dt,face:me.face,aspect})??directed:directed
    if(circuit&&!playing&&me?.out){
       const down=landingEye(witness,g,follow,fresh?.at??anchor,look,p=>wall(...p),playing,directed)
       if(down)eye={...down,cut:lens_?.mode!=='landing'}
    }else witness.forget()
    if(g.fieldGlass)eye=g.fieldGlass.frame(eye,at,follow,playing,dt,aspect,wall)
    if(eye.mode)ear={x:eye.eye,right:eye.r,v:[0,0,0],wet:false}
    eye=fromAbove('kick',g,eye,[0,0,0],calm,directed.manual?null:at[follow]) // the first seconds of a round: from out in space down into this street
    if(g.show)g.shot=eye.mode??(playing?'player':'arena')
    turned=false;lock=mine?.lock??null;lens_=eye
    const cast_=[]
    // Whoever still falls in the small picture is painted too, however far the main lens is. Only a person needs one of the few full bodies.
    const falls=!playing&&aside>=0&&s.f[aside]?.within<0?aside:-1,shown=falls<0?cast_:uniformFor(g.people?.[falls])?[...cast_,falls]:[...new Set([follow,foe,falls,...cast_])].filter(i=>i>=0)
    if(!playing&&eye.actor!=null&&!shown.includes(eye.actor))shown.unshift(eye.actor)
    const signature=shown.join('.'),machine=i=>!!uniformFor(g.people?.[i]),six=actors.filter(q=>!q.guest),stock=wardrobe.size
    const suit=(i,guest=false)=>{const kind=g.show?(g.people[i].skin??(g.people[i].own?'reemy':g.people[i].pilot==='Deji'?'deji':g.people[i].pilot==='Kestrel'?'aster':null)):null
      const key=kind&&!g.people[i].chassis?kind+'#'+i+(guest?' guest':''):null // a guest has a puppet of its own, so none of the six ever comes from another place with another pose
      if(key&&!wardrobe.has(key))wardrobe.set(key,makePerson(i,wear(),{kind,calm,grip:true,airborne:g.show&&g.many===30}))
      return wardrobe.get(key)}
    pick-=dt;const due=pick<=0||eye.cut||signature!==lastCast;if(due){pick=.35;lastCast=signature;const actors=six
      const near=crew(g,{follow,foe,eye:eye.eye,at:i=>at[i],has:actors.map(q=>q.i),most:actors.length})
      const ids=shown.length?[...new Set([...shown,...near])].slice(0,actors.length):near
      for(const q of actors)if(!ids.includes(q.i))q.i=-1
      if(shown.length)reserve(actors,ids,g.own)
      for(const i of ids)if(!actors.some(q=>q.i===i)){const q=i===g.own?actors[0]:actors.find((q,n)=>q.i<0&&!(n===0&&g.own>=0&&(!shown.length||ids.includes(g.own))));if(!q)continue;q.i=i
        q.base??=q.p;q.p=suit(i)??q.base;q.p.cut();q.new=true}}
    // The places a machine holds go to people. One body is made a picture: until then somebody is painted small.
    if(due)actors.splice(0,six.length,...six) // the pick may change their order, and the order is kept as well
    if(due||waits){waits=false
      const come=guests(g,{holds:six.map(q=>q.i),machine,most:six.length,follow,foe,eye:eye.eye,at:i=>at[i],has:actors.filter(q=>q.guest).map(q=>q.i),also:shown.map(i=>at[i])})
      for(let n=actors.length;n-->0;)if(actors[n].guest&&!come.includes(actors[n].i))actors.splice(n,1)
      for(const i of come)if(!actors.some(q=>q.guest&&q.i===i)){if(wardrobe.size>stock){waits=true;break}
        const p=suit(i,true);if(p)p.cut(),actors.push({p,i,new:true,guest:true})}}
    hideDragon();view.begin();const base=view.old??view,force=!!base.gl?.createShader&&!shield.dead;shield.begin(calm);aura.begin(calm);if(force)base.shield=b=>{aura.draw(b,g?.s.time??time);shield.draw(b,g?.s.time??time)};const lamps=[],bends=[],pen={bend:(at,size,a,own=false)=>{if(bends.length<2)bends.push({at,size,a,own})},sheet:q=>view.sheet?.(q),glow:(...v)=>view.glow(...v),shell:(...v)=>view.shell(...v),lamp:(p,power,color)=>lamps.push({at:p,power,color})}
    // With a wall at your back the lens comes nearer than your own shoulders. Then your own body steps out of the picture.
    const tight=!!mine&&far_<TIGHT;if(view.flesh){view.flesh.aside=tight?at[follow]:null;view.flesh.form={}}
    ;if(!g.flight&&!s.grid.district)(g.scene??town).draw(view,{eye:eye.eye,f:eye.f,fov:eye.fov,aspect,time,bodies:me?[at[follow]]:[],at:null})
    if(arc)laurels(view,arc,lamps,time)
    const focusFolk=[];if(me)focusFolk.push({x:anchor,size:me.size??1,pri:0});if(foe>=0)focusFolk.push({x:at[foe],size:s.f[foe]?.size??1,pri:0});for(const q of up)if(q.i!==follow&&q.i!==foe)focusFolk.push({x:at[q.i],size:q.size??1,pri:1})
    const baseRoom=dustRoom(g,eye,at,follow,foe),matterClear=matterWay(eye.eye,focusFolk),rockClear=(x,y,z,mode=0)=>mode>1?1:matterClear(x,y,z,1)
    const waves=g.flight?[]:city(a,part,baseRoom?(x,y,z,mode=0)=>min(baseRoom(x,y,z,mode),rockClear(x,y,z,mode)):rockClear)
    const full=new Set();for(const f of s.f)if(f.within>=0||g.flight?.coasting&&f.out)full.add(f.i)
    const harbor=g.show&&g.many>2?castHarbor({g,at,view,pen,eye:eye.eye,follow,foe,time,dt,full,phone,shown}):null
    for(const q of actors){if(q.i<0)continue;const f=s.f[q.i],x=at[q.i],c=wheel(q.i);if(full.has(q.i))continue;full.add(q.i);if(q.new){q.p.follow(s.airPose??s,q.i,g.hands[q.i]??null);q.new=false}
      const thing=holding(g,f);q.p.ware=!!g.gear&&!thing?.light
      q.p.draw(view,s.airPose?.f[q.i]??f,x,{dt,time,foe:!arc&&f.target>=0?s.f[f.target]:null})
      if(tight&&f.i===follow)continue
      if(thing&&!thing.light){carry(pen,harbor,q.p,f,thing,{hue:c,time,calm});if(f.i===follow||f.i===foe)pen.lamp([x[0],x[1]+1,x[2]+2],30,c);continue}
      const hold=q.guest?{...pen,lamp(){}}:pen // only eight lamps reach a picture: a guest's hand glows, but takes no lamp away from the street
      if(OPEN.includes(q.p.kind))drawPalm(hold,q.p.hand,q.p.tip,{hue:c,hot:f.act?.live?1:0,time,calm});else if(q.p.wields>=0)drawBlade(hold,q.p.hand,q.p.tip,{eye:eye.eye,hue:c,hot:f.act?.live?1:0,on:q.p.steel??1})
      if(f.i===follow||f.i===foe)hold.lamp([x[0],x[1]+1,x[2]+2],30,c)}
    if(!playing)marks(g,at,harbor,six)
    // Your own other two. Nobody is told which of the three is you.
    if(s.twins&&actors[0]?.i===g.own)others.draw(view,pen,{s,puppets:{[g.own]:actors[0].p},hue:wheel,time,dt,lag:part,eye:eye.eye,open:()=>OPEN.includes(actors[0].p.kind)||holding(g,s.f[g.own])?.thing==='palm',blade:drawBlade,palm:drawPalm,at:i=>at[i],
      hold:i=>({has:OPEN.includes(actors[0].p.kind)||g.gear&&!holding(g,s.f[g.own])?.light?-1:actors[0].p.wields,hot:s.f[i].act?.live?1:0,on:actors[0].p.steel??1})})
    street.city=s.grid.district?street.frame+1:-1;small(smallOnes(s.f,full,s.grid.district,machine).map(f=>({i:f.i,f,at:at[f.i],shown:max(0,min(1,(far(at[f.i],eye.eye)-3)/5))})).sort((p,q)=>far(p.at,eye.eye)-far(q.at,eye.eye)),time,dt)
    for(const t of a.arms?.()?.things??[])if(t.kind==='saber'&&t.by<0&&far(t.x,eye.eye)<260)lay(view,harbor,g,t,{hue:wheel(t.from>=0?t.from:0),time,calm})||showLoose(view,t,wheel)
    for(const f of s.f){if(f.within>=0)continue;const x=at[f.i],c=wheel(f.i),d=far(x,eye.eye);trail(view,f,c,{d,calm,time})
      if(f.draw)drawDraw(pen,{at:x,face:f.face,age:f.draw.age,whole:DRAW,hue:c,time,calm})
      if(!full.has(f.i)&&f.act?.live&&!strike(view,g,f,[x[0]+f.face[0]*1.6,x[1]+.9,x[2]+f.face[2]*1.6],[x[0]+f.face[0]*4.6,x[1]+.2,x[2]+f.face[2]*4.6],c))view.glow([x[0]+f.face[0]*1.6,x[1]+.9,x[2]+f.face[2]*1.6],[x[0]+f.face[0]*4.6,x[1]+.2,x[2]+f.face[2]*4.6],.22,9,c[0]*2,c[1]*2,c[2]*2,.9)
      const open=shelter(guards.get(f)??guards.set(f,{}).get(f),f.guard>=0&&!f.out,s.time) // a guard opens and fades: thirty rings that pop are a picture that flashes
      if(force){if(d<320){const p=aura.add(view,f,{at:x,hue:c,time:s.time,dt,grid:s.grid,whole:DRAW,near:d<70&&!(tight&&f.i===follow),covers:g.people?.[f.i]?.skin==='ra',vent:Math.max(fold(g.stats?.[f.i]?.morph)??0,!playing&&eye.actor===f.i&&(eye.mode==='challenge'||eye.mode==='answer')?.69:0)});if(p>.05&&(f.i===follow||f.i===foe))pen.lamp([x[0],x[1]+1.1,x[2]],38*p,c)}if(d<260&&!f.out)shield.add(f,{at:x,open:open*open*(3-2*open),hue:c,time:s.time,share:f.charge/4e7,size:f.size??1})}else if(open>.01&&d<220){const k=open*open*(f.i===follow||f.i===foe?.34:.17);view.glow(x,x,2.6+.9*open,3,c[0]*k,c[1]*k,c[2]*k)}}
    if(circuit&&(view.old??view).gl?.createShader){
      light.show(view,pen,{s,met:g.flight?.coasting?[]:a.look(),eye:eye.eye,at,actors,harbor,full,tint:wheel,folk:focusFolk.filter(q=>!q.pri)})
    }else{
      ;(view.old??view).beams=null
      for(const b of s.beams)drawBeam(pen,b,{tint:wheel,time,calm});for(const j of g.flight?.coasting?[]:a.look())drawSeam(pen,j,{eye:eye.eye,tint:wheel,time,calm})
    }
    if(s.wells.length)wells.draw(view,{s,eye:eye.eye,time,dt,me:follow,at:i=>at[i]})
    surf.show(view,pen,g,at,eye.eye)
    sparks.draw(view,eye,dt,i=>at[i],circuit&&!arc&&!g.flight?.coasting?pen:null,s.time,shown)
    seen.draw(view,{fighters:s.f,body:i=>at[i],hue:wheel,eye:eye.eye,follow,time,dt,line:!force})
    g.flight?.passage?.draw(burn,view,i=>at[i],eye.eye,dt)
    if(bare(g)){view.begin();base.shield=null} // the town is a light down there: nobody in it is painted
    drawOnward(pen,g,eye.eye,calm)
    if(!g.flight&&!opens(g))signs.draw(view,g,eye,{body:i=>at[i],follow,time,dt,playing,lock,means:mine?mine.on:-1})
    g.fieldLight?.(view,at,eye,dt,playing,lamps,harbor)
    // In vacuum a soft, cool key stays with the plate. All lenses
    // see the same light, even on a fighter crossing the dark hemisphere.
    if(g.flight)for(const f of up){
       const p=at[f.i]
       lamps.push({at:[p[0]-1.8,p[1]+2.9,p[2]+1.5],power:19,color:[.56,.76,1]})
    }
    const wellView=circuit&&!playing?(role,lens,i,j,elapsed)=>{
      const local=role==='kick'?lens.eye:lens.eye.map((v,k)=>v-(g.port?.top?.[k]??0))
      const pair=[at[i],at[j]].filter(Boolean)
      return throughWell(role,{...lens,i,eye:local,folk:pair,dt:elapsed,wells,s,bends})
    }:null
    const lens=wellView?wellView('kick',eye,follow,foe,dt):(s.wells.length?wells.lenses(s,eye.eye):[]),folk=me?[anchor,...(foe>=0?[at[foe]]:[])]:up.slice(0,2).map(f=>at[f.i])
    townfolk.show(view,g,{eye:eye.eye,dt,part,calm,phone,cast:g.townfolk===1&&cast_.length?cast_.map(i=>at[i]):null})
    const picture={harbor,inSpace:!!g.flight,eye:g.port?eye.eye.map((x,k)=>x+g.port.top[k]):eye.eye,base:g.port?.top??[0,0,0],f:eye.f,r:eye.r,fov:eye.fov,time,city:g.shore?.city??g.planet??g.course??0,grid:g.flight?g.shore?.grid??null:ready||s.grid.district?s.grid:grid??s.grid,lamps,folk,clearFolk:focusFolk,tints:[0,1,2,3].map(n=>wheel(max(0,actors[n]?.i??n))),rain,calm,wells:wellView?lens:lens.concat(bends).slice(0,2),
      see:circuit&&!playing?sightline(g,follow,foe,eye.mode==='landing'&&fresh?fresh.at:anchor,at[foe],eye):[],waves,air:wind,inside:!g.flight,fieldView:circuit,crisp:circuit&&!playing,cut:old||eye.cut,blur:0,passage:passageOf(g),...spaceOf(g)}
    applyWorldHour(g.town,{inSpace:!!g.flight})
    fallCam.draw(view,picture,{g,i:playing?-1:aside,mark:asideMark,body:at,solid:p=>!!cellAt(s.grid)(...p)})
    view.draw(showcase({...picture,dawnShot:exposureFor(g,'kick',circuit&&!playing&&!directed.manual&&!eye.sky)},eye))
    g.fieldNames?.(view,at,eye,dt,harbor,wall)
    g.feat?.draw(view,i=>at[i])
    old=false
    return eye
  }
  // A round window through a wall that stands between the lens and the one you follow.
  let hole=0
  function window_(grid,eye,at,c){const d=far(eye,at),solid=cellAt(grid);let shut=0;for(let k=2;k<d-2;k+=1)if(solid(eye[0]+(at[0]-eye[0])*k/d,eye[1]+(at[1]-eye[1])*k/d,eye[2]+(at[2]-eye[2])*k/d)){shut=1;break}hole+=(shut-hole)*.2;return hole>.03?[{at,r:3.4*hole,color:c.map(v=>v*.45)}]:[]}
  function clearFor(m,p,opts={}){if(!m)return {score:0,seen:0,each:[],fighting:{visible:false,pair:null,score:0}};return clearViewOf(p,{s:m.s,solid:cellAt(m.s.grid),clouds:airClouds(m.s.grid)},opts)}
  function clear(p,opts={}){return clearFor(g,p,opts)}
  return {begin,dress,before,after,draw,clear,cam,get surf(){return surf},get yaw(){return cam.yaw},get lock(){return flown?lock:null},get ear(){return flown||lens_?.mode?ear:cam.ear},get lens(){return lens_},get actors(){return actors},get signs(){return signs},get townfolk(){return townfolk},get sparks(){return sparks},
    rest(){townfolk.rest();restoreWorldHour();g?.feat?.leave?.();if(g?.flight)burn.hush();g=null;for(const a of actors)a.i=-1;hideFolk()}}
}

import {canReturn,canKindle,pending} from './accord.mjs'
import {OFFERS} from '../wishes/law.mjs'
import {minutes} from './square.mjs'
import {homeSide,bearing} from './sky.mjs'
import {homeOf} from './stories.mjs'
import {knownPlan,strategies} from './yard.mjs'
// Two Homes on the real page: joins law.mjs, camera.mjs, stage.mjs, door.mjs, and ears to play.mjs.
// Hands: PS5 controller first (zero padmap.mjs conflicts), then keyboard, then touch.
// Query flags: ?open&two-homes (play), ?open&two-homes&watch (director), ?open&two-homes&overview (both planets at once).
import {STEP} from '../arena.mjs'
import {makeHelm} from './instruments.mjs'
import {actions,course} from './helm.mjs'
import {yardWalk,unloaded} from './walk.mjs'
import {direction,crossed,pauseSquare} from '../games/borrow.mjs'
import {arrows as padArrows} from '../callpad.mjs'
import {shelf} from './shelf.mjs'
import {createMatch,SOLO_LAUNCH_MIN} from './law.mjs'
import {makeCamera,overviewFrame,boardPilot} from './camera.mjs'
import {makeStage} from './stage.mjs'
import {twoHomesDoor,makeOrrery,makeTwoHomesWords} from './door.mjs'

const {min,max,sin,cos,floor,round,hypot}=Math
const STEPS_PER_FRAME=6
const TAPS={KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',KeyW:'in',ArrowUp:'in',KeyS:'all',ArrowDown:'all'}
// Keys captured directly into keys Set while seated (cleared on keyup by play.mjs) so ZERO keys ever leak into Spark City!
// Register every button in the same place that supplies the label on the glass.
// Other inputs are explicit movement, alternate striking directions and camera.
export const PLAY_KEYS=new Set([
  ...Object.values(actions).map(([, , ,code])=>code),
  'KeyW','KeyA','KeyS','KeyD','ShiftRight','ArrowRight','ArrowLeft','ArrowDown','Numpad1','KeyQ','KeyE'
])

export function makeTwoHomes(game){
  const params=new URLSearchParams(globalThis.location?.search??'')
  const requestedSeed=Number(params.get('forever')??params.get('two-homes'))
  const seed0=Number.isSafeInteger(requestedSeed)&&Math.abs(requestedSeed)<1e9?requestedSeed||1:1
  const door=twoHomesDoor()
  const orrery=makeOrrery({calm:game.calm})
  const stage=makeStage({phone:game.phone,calm:game.calm})
  const cam=makeCamera({calm:game.calm})
  const words=makeTwoHomesWords()
  const cross=crossed()

  let match=null,resume=null,acc=0,count=0,tap=null,wants=params.has('two-homes')||params.has('forever'),startOverview=params.has('overview')
  let historySpecs=null,lastYaw=0,rightMem=null,pageTime=0,lastCam=null,rightTapLaunch=false
  let spent={law:0,draw:0,n:0}
  const now=()=>globalThis.performance?.now?.()??0

  let born=-1,firstSeat=0,onReturn=null,sky=seed0,journal=null,nextWish,nextVote,nextReply,nextCourse,nextCargo
  let choice='fly',seed=seed0,policy=['balanced','balanced'],nextOrder
  const helm=makeHelm({command,touch:game.touch,sound:()=>game.wake?.()})
  const requested=params.get('born')
  const side0=requested==='lantern'||requested==='1'?1:requested==='spark'||requested==='0'?0:-1
  const ready=new Set(),walking=yardWalk()
  function release(){
    walking.clear()
    nextOrder=undefined;nextWish=undefined;nextVote=undefined;nextReply=undefined;nextCourse=undefined;nextCargo=undefined
    game.release(true);helm.clear();ready.clear();tap=null;rightMem=null;rightTapLaunch=false
  }
  let book=null
  const save=(force=false)=>match&&book?.keep(match,{day:count,base:seed,born,first:firstSeat,route:choice},force)
  const hide=()=>{walking.clear();save(true)}
  const covered=()=>{if(globalThis.document?.hidden)hide()}
  function begin({watch=false,overview=false,restored=null}={}){
    release()
    match=restored??createMatch({
      seed:seed+count++,sky,planets:historySpecs,lessons:journal,
      forever:!!book&&(!historySpecs||historySpecs.length>=3),
      atlas:!!book&&(!historySpecs||historySpecs.length>=3),
      doctrines:policy,seat:watch?-1:firstSeat,
    })
    if(restored&&watch)match.setSeat(-1)
    stage.reset();cam.reset()
    cam.setMode(overview?'overview':'auto')
    acc=0;lastCam=null;lastYaw=.4
    helm.on(true,choice)
    if(restored)helm.message('Day '+(match.s.stats.day?.number??count)+'  ·  Back with '+(match.s.fighters[match.seat]?.name??'your crew')+'  ·  '+Math.floor(match.s.stats.day?match.s.time%600:match.s.time)+' s',3.6)
    else helm.message(watch?(match.s.stats.day?match.s.stats.day.routes?'Five worlds. Two crews. Follow any pilot.':'Two homes. One crossing. Follow any of the thirty.':'Two worlds. Follow a pilot or take the controls.'):'Born on '+match.s.sides[born].name+'  ·  Protect your heart.',4)
  }
  function enter({watch=false,overview=false,side=side0,plan='fly',after=null,doctrines,baseSeed=seed0,role='',birthSky=baseSeed,stay=params.has('forever')}={}){
    if(match)return false
    const nextSky=Number.isSafeInteger(birthSky)?birthSky:seed0
    if(nextSky!==sky||!!historySpecs&&(historySpecs.length>=3)!==!!stay){journal=null;historySpecs=null}
    sky=nextSky
    const guest=homeOf(role,sky)
    born=side===0||side===1?side:guest>=0?homeSide(guest):watch?-1:0
    firstSeat=guest>=0&&homeSide(guest)===born?guest:born===1?10:0
    count=0;seed=Number.isSafeInteger(baseSeed)?baseSeed:seed0
    choice=knownPlan(plan)?plan:'fly'
    policy=doctrines?[...doctrines]:[0,1].map(id=>id===born?strategies[choice]:'balanced')
    book=stay&&!params.has('golive')?shelf(sky):null
    const kept=book?.open(createMatch)
    if(kept){
      const p=kept.pilot
      born=p.born;firstSeat=p.first;seed=p.base;count=p.day;choice=p.route
      policy=kept.match.s.sides.map(g=>g.doctrine)
      if(kept.match.s.stats.day)kept.match.discover()
      historySpecs=kept.match.s.planets.map(p=>p.spec)
      journal=kept.match.s.lessons.save()
    }
    if(book){
      globalThis.addEventListener?.('pagehide',hide)
      globalThis.document?.addEventListener?.('visibilitychange',covered)
    }
    onReturn=after
    resume??=pauseSquare()
    game.start()
    words.at(false);words.at(true)
    begin({watch,overview,restored:kept?.match})
    if(kept&&!watch&&match.seat<0&&!match.result){
      if(born<0&&side>=0)born=side
      join(firstSeat)
    }
    return true
  }
  function leave(){
    if(!match)return
    save(true)
    if(book){
      globalThis.removeEventListener?.('pagehide',hide)
      globalThis.document?.removeEventListener?.('visibilitychange',covered)
      book=null
    }
    if(match.s.planets.some(p=>p.broken))historySpecs=match.regrowBroken()
    journal=match.s.lessons?.save()??null
    match=null;stage.reset();helm.on(false)
    release();words.at(false)
    resume?.();resume=null
    door.shut()
    const done=onReturn
    onReturn=null
    done?.()
  }
  function available(f){
    return !!f&&(born<0||homeSide(f.i)===born)&&(f.state==='up'||f.state==='aboard'||!!pending(match.s,f.i))
  }
  const focusSeat=()=>{
    if(cam.mode==='follow')return cam.follow
    if(born>=0)return firstSeat
    const site=lastCam?.square??lastCam?.guard
    if(site!==undefined){
      const crew=match.s.fighters
      return (crew.find(f=>f.side===site&&f.state==='up'&&f.zone==='planet'&&f.planet===site)||
        crew.find(f=>f.side===site&&available(f)))?.i
    }
    return lastCam?.followId
  }
  function join(id){
    const list=match.s.fighters
    const pilot=boardPilot(list,born,firstSeat,id,match.s)
    if(!pilot){helm.message('No one standing on your world. Watch for a rescue.');return}
    release()
    if(born<0)born=homeSide(pilot.i)
    firstSeat=pilot.i
    match.setSeat(pilot.i)
    cam.reset()
    helm.message('Playing as '+pilot.name+'  ·  '+match.s.sides[pilot.side].name,2.3)
  }
  function back(){
    if(!match)return
    if(helm.expanded){helm.toggle();return}
    if(match.seat>=0&&!match.result){
      const old=match.seat
      release();match.setSeat(-1);cam.setFollow(old,match.s.fighters.length)
      helm.message('Watching '+match.s.fighters[old].name+'  ·  Play to take control.',2.7)
    }else leave()
  }
  function command(type,extra){
    if(!match)return
    if(type==='cargo'&&match.seat>=0&&match.s.stats.day?.routes){nextCargo=extra;return}
    if(type==='course'&&match.seat>=0){nextCourse=extra;return}
    if(type==='welcome'&&match.seat>=0){nextReply=extra;return}
    if(type==='leave'){leave();return}
    if(type==='route'&&knownPlan(extra)&&match.seat>=0&&!match.result){
      choice=extra
      nextOrder=extra
      return
    }
    if(type==='nextDay'&&match.result){
      journal=match.s.lessons?.save()??null
      historySpecs=match.regrowBroken()
      policy=match.s.sides.map(g=>g.doctrine)
      begin({watch:born<0});save(true);return
    }
    if(match.result)return
    if(type==='watch'){if(helm.expanded)helm.toggle();back();return}
    if(type==='seat'&&available(match.s.fighters[extra])){join(extra);return}
    if(type==='vote'){
      const f=match.s.fighters[match.seat],a=minutes(match.s,extra?.side)
      if(a&&!a.closed&&(!f||f.side===extra.side)&&a.cards.some(w=>w.kind===extra.kind))nextVote=extra
      return
    }
    if(type==='wish'&&match.seat>=0){
      const who=match.s.fighters[extra?.id]
      if(who&&who.side===match.s.fighters[match.seat]?.side&&who.i!==match.seat)nextWish=extra
      return
    }
    if(type==='follow'&&match.s.fighters[extra]){
      release();match.setSeat(-1);cam.reset();cam.setFollow(extra,match.s.fighters.length)
      helm.message('Following '+match.s.fighters[extra].name,1.6);return
    }
    if(type==='play')join(focusSeat())
    if(type==='both')cam.setMode(cam.mode==='overview'?'auto':'overview')
    if(type==='prev'||type==='next')cam.stepFollow(type==='prev'?-1:1,match.s.fighters.length)
    if(type==='launch'&&match.seat>=0){
      const f=match.s.fighters[match.seat]
      const goal=course(match.s,f,choice)
      if(f.zone==='planet'&&f.state==='up'&&!f.launching&&goal.launch!=='Board'&&f.charge<SOLO_LAUNCH_MIN){
        helm.message('Need '+(Math.ceil((SOLO_LAUNCH_MIN-f.charge)/1e5)/10).toFixed(1)+' more MJ  ·  Hold '+(game.input().inHand?'L2':game.touch?'Gather':'G')+' to gather.',3.4)
      }
    }
  }
  function playerInputFromGame(){
    const inp=game.input()
    const {keys,pad,hand,stick}=inp
    const k=c=>keys.has(c)||helm.pressed(c)||ready.has(c)?1:0
    const mx=k('KeyD')-k('KeyA')+(pad?.x??0)+(stick?.x??0)
    const mz=k('KeyW')-k('KeyS')+(pad?.y??0)+(stick?.y??0)
    const my=k('Space')-k('KeyC')+(hand?.rise??0)+(stick?.rise??0)
    const me=match.s.fighters[match.seat],dir=bearing(me)
    const move=me.zone==='space'?[mz*dir,my,mx*dir]:[sin(lastYaw)*mz+cos(lastYaw)*mx,my,-cos(lastYaw)*mz+sin(lastYaw)*mx]
    const touchStrike=!!hand?.stroke
    if(hand?.stroke)hand.stroke=null
    const touchBeam=hand?.power==='beam'||hand?.held==='beam'
    if(hand?.power==='beam')hand.power=null
    const homeGone=!match.s.planets[match.s.sides[me.side].homePlanet].heartAlive
    const windup=!!stick?.windup
    const shareChord=!!(stick?.glass&&!homeGone&&match.s.stats.day?.watch?.[me.side]?.emberJ&&me.planet===me.side&&me.zone==='planet')
    const raise=!!(k('KeyU')||shareChord)
    const steady=raise&&me.zone==='planet'&&me.planet===me.side&&match.s.stats.day?.watch?.[me.side]?.emberJ&&
      hypot(...me.localPos.map((x,i)=>x-match.s.planets[me.side].heartAt[i]))<=15
    return walking.steer(match.s,me,{
      seat:match.seat,
      plan:nextOrder,wish:nextWish,vote:nextVote,welcome:nextReply,course:nextCourse,cargo:nextCargo,move:steady?[0,0,0]:move,
      boost:!!(k('ShiftLeft')||k('ShiftRight')||hand?.boost||stick?.boost),
      strike:!!(k('ArrowUp')||k('ArrowRight')||k('ArrowLeft')||k('ArrowDown')||touchStrike||stick?.stroke),
      beam:!!(k('Digit1')||k('Numpad1')||keys.has('Beam')||touchBeam||(!windup&&(stick?.power==='beam'||stick?.lean))),
      guard:!!(k('KeyF')||hand?.guard||(!shareChord&&stick?.guard)),
      raise,lean:steady&&(mx>.4||mx<-.4)?Math.sign(mx):0,
      gather:!!(k('KeyG')||hand?.gather||stick?.gather),
      grab:!!(k('KeyJ')||hand?.call||(hand?.grab>(game.time?.()??pageTime))||stick?.hand),
      give:!!(k('KeyV')||hand?.act==='give'||stick?.act==='give'),
      poolLight:!!(homeGone&&(k('KeyV')||hand?.act==='give'||stick?.act==='give')),
      acceptHand:!!(homeGone&&(k('KeyH')||stick?.glass)),
      build:!!(k('KeyX')||hand?.act==='mend'||hand?.act==='tag'||stick?.act==='tag'||stick?.act==='mend'),
      siphon:!!(k('KeyR')||hand?.act==='ask'||stick?.act==='ask'),
      breakPlanet:!!(k('KeyK')||windup),
      launch:!!(k('KeyO')||rightTapLaunch),
    },choice,helm.expanded)
  }

  function soundForEvent(e){
    const ears=game.ears
    if(!ears||!ears.awake)return
    if(e.type==='revive'){ears.ring([392,493.88,587.33],0.06,0.08,1.3);return}
    if(e.type==='planet-break-warn'){ears.ring([146.83,138.59],0.08,0.16,2.0);return}
    if(!e.at||!lastCam)return
    const base=lastCam.base??[0,0,0]
    const localAt=[e.at[0]-base[0],e.at[1]-base[1],e.at[2]-base[2]]
    const ear={x:[lastCam.eye[0]-base[0],lastCam.eye[1]-base[1],lastCam.eye[2]-base[2]],right:lastCam.r,v:[0,0,0],wet:false}
    if(hypot(localAt[0]-ear.x[0],localAt[1]-ear.x[1],localAt[2]-ear.x[2])>260&&e.type!=='planet-broken'&&e.type!=='ship-destroyed')return
    const side=match.seat>=0?(e.by===match.seat?0:e.to===match.seat?1:-1):-1
    if(e.type==='hit')ears.play({type:'hit',at:localAt,energy:e.energy??3.8e6},ear,1,side)
    else if(e.type==='beam')ears.play({type:'beam',at:localAt,energy:e.energy??3.5e6},ear,1,side)
    else if(e.type==='ship-hit')ears.play({type:'burn',at:localAt,energy:e.energy??3.5e6},ear,1,side)
    else if(e.type==='ship-destroyed')ears.play({type:'collapse',at:localAt,energy:1.2e7},ear,1,side)
    else if(e.type==='mid-air-clash')ears.play({type:'clash',at:localAt,energy:8e6},ear,1,side)
    else if(e.type==='down')ears.play({type:'fall',at:localAt,energy:e.energy??4e6},ear,1,side)
    else if(e.type==='mined')ears.play({type:'break',at:localAt,mat:e.mat??6},ear,1,side)
    else if(e.type==='launch-ship')ears.play({type:'sonic',at:localAt,energy:6e6},ear,1,side)
    else if(e.type==='planet-broken')ears.play({type:'collapse',at:localAt,energy:1.4e8},ear,1,side)
  }

  function hearEvents(){
    const evs=match.events
    stage.hear(evs,match.s.time,match.s)
    for(let i=0;i<evs.length;i++){
      const e=evs[i]
      soundForEvent(e)
      if(e.type==='course-set'&&e.by===match.seat){
        const to=match.s.planets[e.planet]
        const pilot=match.s.fighters[e.by]
        const cue=pilot.charge>=SOLO_LAUNCH_MIN?'Ready to launch':'Gather '+(SOLO_LAUNCH_MIN/1e6)+' MJ and launch'
        helm.message(to?'Course set  ·  '+to.name+'  ·  '+cue:'Following the crew',2.8,true)
      }
      else if(e.type==='signal-sent'&&e.by===match.seat)helm.message('Rescue call sent to '+match.s.sides[match.s.fighters[match.seat].side].name,3,true)
      else if(e.type==='delivered'&&e.by===match.seat){
        walking.finish()
        const built=evs.some(q=>q.type==='lantern-built'&&q.side===e.side&&q.by===e.by)
        helm.message(unloaded(e,match.s)+(built?'  ·  Rescue lantern lit!':''),4,true)
      }
      else if(e.type==='stand'&&e.by===match.seat)helm.message(e.role+'  ·  You lent '+e.mj+' MJ',3,true)
      else if(e.type==='brace'&&e.by===match.seat)helm.message(e.role+'  ·  Leaning '+(e.aim<0?'west':'east'),1.6,true)
      else if(e.type==='kneel'&&e.hit>0&&e.planet===match.s.fighters[match.seat]?.side){
        const share=match.s.stats.day.watch[e.planet].by.find(b=>b.i===match.seat)
        const word=e.held===e.hit?'The sky held':Math.ceil((e.hit-e.held)/1e5)/10+' MJ reached the heart'
        helm.message(word+(share?'  ·  '+(share.backJ/1e6).toFixed(1)+' MJ returned to you':''),4,true)
      }
      else if(e.type==='guest-joined'||e.type==='guest-returned'){
        const isMe=e.who===match.seat
        if(isMe||match.seat<0)helm.message(match.s.fighters[e.who].name+
          (e.type==='guest-returned'?' returned to ':' joined ')+match.s.planets[e.side].name+
          (e.paid?'  ·  Rescue cost 10 MJ':''),4,isMe)
      }
      else if(e.type==='guest-stayed'&&e.who===match.seat)helm.message('You stayed with '+match.s.planets[match.s.fighters[e.who].side].name+'.',3,true)
      else if(e.type==='heart-mended'&&e.by>=0&&(match.seat===e.by||match.seat<0))
        helm.message(match.s.fighters[e.by].name+' relit '+match.s.planets[e.side].name+'  ·  '+e.paid/1e6+' MJ',3.6,true)
      else if(e.type==='crew-plan'&&e.by===match.seat){
        policy[e.side]=strategies[e.plan]
        const fixed=match.s.ships.find(q=>q.side===e.side&&!q.built&&!q.destroyed)
        const line={ship:'Build a six-seat ship',cradle:'Build a rescue ship',fly:'Fly in a wing',rescue:'Guard the heart'}[e.plan]
        helm.message(fixed?'Finish the current hull first. Then '+line.toLowerCase()+'.':line+'  ·  Your crew heard you.',3)
      }
      else if(e.type==='wish-voice'&&e.by===match.seat){
        helm.message((e.by<0?'Tie-break pick':'Your vote')+'  ·  '+OFFERS[e.kind].name,2,true)
      }
      else if(e.type==='wish-open'&&e.side===(match.s.fighters[match.seat]?.side??born)){
        helm.message(match.s.fighters[e.who].name+'’s '+OFFERS[e.kind].name+' opened.',3,true)
      }
      else if(e.type==='wish-home'&&e.side===(match.s.fighters[match.seat]?.side??born))helm.message('Day lantern  ·  '+match.s.fighters[e.who].name+' is back.',3,true)
      else if(e.type==='crew-wish'){
        const name=match.s.fighters[e.to].name
        helm.message(e.job==='auto'?name+' is choosing their own job.':e.accepted?name+' agreed to '+e.job+'.':name+' declined — '+e.why+'.',3.4)
      }
      else if(e.type==='gift'&&e.by===match.seat){
        const h=match.s.fighters[e.by].hero
        helm.message(h.gift+'  ·  '+(e.price/1e6)+' MJ  ·  '+h.debt,2.4)
      }
      else if((e.type==='arrow-hit'||e.type==='arrow-miss')&&e.by===match.seat)
        helm.message(e.type==='arrow-hit'?'Arrow reached '+match.s.fighters[e.to].name+'.':'The arrow missed. Watch for a turn or high ground.',2.7)
      else if(e.type==='launch-ship'){
        const text=e.crew?match.s.sides[e.side].name+' launched a '+(e.hasCradle?'cradle ship':'ship')+' ('+e.crew+' aboard).'
          :'Empty ship returning to '+match.s.planets[e.to].name+'.'
        helm.message(text,3.6)
      }
      else if(e.type==='mid-air-clash')helm.message('They met halfway, and light flew between them.',3.6)
      else if(e.type==='offer-hand')helm.message(`${match.s.sides[e.side].name} holds out its hand.`,4.0)
      else if(e.type==='turned-home')helm.message(`${match.s.fighters[e.who].name} caught ${match.s.fighters[e.carrying].name} and turned for home.`,3.6)
      else if(e.type==='planet-break-warn')helm.message(`${e.name} is being broken — 20 seconds to stop it.`,5.0)
      else if(e.type==='planet-break-stopped')helm.message('The planet break was stopped.',3.4)
      else if(e.type==='planet-broken')helm.message(`${e.name} broke apart.`,5.0)
      else if(e.type==='revive')helm.message(`${match.s.fighters[e.who].name} stood back up at the ${e.anchor}.`,3.0)
      else if(e.type==='end')helm.message(e.summary,8.0)
    }
  }

  function frame(dt){
    if(!match)return
    pageTime+=dt
    game.fingers?.(dt)
    const inp=game.input()
    const stick=inp.stick

    // PS5 D-pad Right hold (0.45 s) steps out / leaves (matching games/page.mjs!);
    // short D-pad Right tap while playing boards/launches ship or crosses solo!
    const arrow=padArrows(rightMem,{arrow:stick?.act==='join'?'join':null,time:pageTime})
    rightMem=arrow.memory
    rightTapLaunch=match.seat>=0&&arrow.act==='join'
    if(rightTapLaunch&&!rightMem.pulsed)command('launch')
    rightMem.pulsed=rightTapLaunch
    if(arrow.press==='fight'){back();if(!match)return}

    // PS5 D-pad short taps while watching (borrow.mjs: 'in'=Up, 'all'=Down->Overview, 'left'=Left, 'right'=Right)
    const invitation=pending(match.s,match.seat)
    const offered=invitation&&!invitation.yes
    const returning=match.seat>=0&&canReturn(match.s,match.s.fighters[match.seat])
    // Only a fresh short tap on this prompt can decide. A held direction
    // from before the offer, or the tap that got us here, does nothing.
    const bringLight=match.seat>=0&&canKindle(match.s,match.s.fighters[match.seat])
    const short=cross(inp.cross,dt,match.seat<0||!!offered||returning||bringLight)
    if(short&&match.seat<0)tap=short
    else if(offered&&(short==='in'||short==='all'))command('welcome',short==='in'?'join':'stay')
    else if(returning&&short==='in')command('welcome','return')
    else if(bringLight&&short==='all')command('welcome','kindle')
    if(match.seat<0&&stick?.view)cam.cycleMode()
    if(match.seat<0&&tap){
      command({left:'prev',right:'next',all:'both',in:'play'}[tap])
      tap=null
    }

    const t0=now()
    acc=min(acc+dt,STEP*STEPS_PER_FRAME)
    while(acc>=STEP-1e-9&&!match.result){
      acc-=STEP
      match.step(match.seat>=0?playerInputFromGame():nextVote?{seat:-1,vote:nextVote}:null)
      nextOrder=undefined;nextWish=undefined;nextVote=undefined;nextReply=undefined;nextCourse=undefined;nextCargo=undefined
      ready.clear();helm.consume()
      hearEvents()
    }
    save()
    const t1=now()

    const {drag,zoom}=game.look().take(dt)
    const lookStick=stick?.look??[0,0]
    const keyTurn=(Number(inp.keys.has('KeyE'))-Number(inp.keys.has('KeyQ')))*2
    // While the islands are still being built (a few chunks a frame), the match opens on both worlds seen at once,
    // where no ground is drawn: no stall, and no ground popping in under somebody's feet.
    const built=stage.prepare(game.view(),match.s)
    const c=built
      ? cam.frame(match.s,dt,{seat:match.seat,look:[lookStick[0]+keyTurn,lookStick[1]],drag,scale:zoom||1,aspect:game.aspect?.()??16/9})
      : overviewFrame(match.s,match.s.time,!!game.calm,game.aspect?.()??16/9)
    lastYaw=c.yaw??lastYaw
    lastCam=c
    stage.draw(game.view(),match.s,c,dt)
    const t2=now()
    spent={law:spent.law+t1-t0,draw:spent.draw+t2-t1,n:spent.n+1}

    // Keep ambient soundscape alive while watching or playing
    if(game.ears?.awake){
      const focusF=match.seat>=0?match.s.fighters[match.seat]:match.s.fighters[0]
      const h=c.inSpace?2000:max(0,focusF?focusF.localPos[1]:12)
      const spd=focusF?hypot(focusF.v[0],focusF.v[1],focusF.v[2]):0
      const wKey=c.planetIndex>=0?match.s.planets[c.planetIndex].key:'spark'
      game.ears.hum({height:h,speed:spd,dt,wet:0,out:false,keep:1,pace:1,world:wKey,door:{real:1}})
    }

    const boarding=match.seat<0?boardPilot(match.s.fighters,born,firstSeat,focusSeat(),match.s):null
    helm.paint(dt,{s:match.s,c,walking:walking.on,mode:cam.mode,inHand:!!inp.inHand,aspect:game.aspect?.()??16/9,
      available:!!boarding,boarding,home:born,back:onReturn?'Train':'City',day:match.s.stats.day?.number??count,saving:book?.status})
  }

  function street(view,open,at,eye,dt){
    if(open)orrery(view,eye,game.time?.()??0,door.near)
    if(wants&&open){
      wants=false
      enter({role:params.get('hero')??'',watch:params.has('watch')||startOverview,overview:startOverview,plan:['cradle','ship','rescue'].includes(params.get('plan'))?params.get('plan'):'fly'})
      return
    }
    const [dx,dy]=direction(game.input())
    const answer=door.step(open&&game.available(),at,dx,dy)
    if(answer==='in'||answer==='watch')enter({watch:answer==='watch',stay:true})
    if(door.near&&!match){
      words.step(dt,{head:'Two Homes · Thirty pilots and a world between them.',foot:'Lean forward to enter, sideways to watch, back to step away.'})
    }else if(!match){
      words.step(dt,{head:null,foot:null,how:null})
    }
  }

  function key(e){
    if(!match)return false
    if(e.code==='KeyM'||/^F\d+$/.test(e.code))return false // keep mute & browser function keys working
    if(e.code==='Comma'||e.code==='Escape'){
      if(!e.repeat)back()
      return true
    }
    if(e.code==='KeyT'&&match.s.stats.day?.routes){
      if(!e.repeat)helm.chart()
      return true
    }
    if(helm.chartOpen&&['Space','Enter'].includes(e.code)&&e.target?.closest?.('button'))return false
    if(e.code==='Slash'){
      if(!e.repeat)command(match.seat>=0?'watch':'play')
      return true
    }
    if(e.code==='KeyI'&&match.seat>=0){
      if(!e.repeat)helm.toggle()
      return true
    }
    if(e.code==='KeyB'){
      if(!e.repeat&&match.seat<0)cam.cycleMode()
      return true
    }
    if(match.seat<0){
      if(TAPS[e.code]){if(!e.repeat)tap=TAPS[e.code];return true}
      if(e.code==='KeyQ'||e.code==='KeyE'){game.input().keys.add(e.code);return true}
      return true // absorb all other keys while watching so ZERO Spark City shortcuts leak!
    }
    // Seated in a Chimera body: capture Two Homes action keys cleanly into keys Set (cleared on keyup by play.mjs)
    // and return true for EVERY key so nothing ever leaks to guild, flyOut, nextCamera, mineNow, or Spark City chat!
    const invitation=pending(match.s,match.seat)
    if(invitation&&!invitation.yes&&['KeyY','KeyN'].includes(e.code)){
      if(!e.repeat)command('welcome',e.code==='KeyY'?'join':'stay')
      return true
    }
    if(e.code==='KeyL'&&canKindle(match.s,match.s.fighters[match.seat])){
      if(!e.repeat)command('welcome','kindle')
      return true
    }
    if(e.code==='KeyY'&&canReturn(match.s,match.s.fighters[match.seat])){
      if(!e.repeat)command('welcome','return')
      return true
    }
    if((e.code==='KeyZ'||e.code==='Digit2')&&match.s.stats.day?.routes){
      if(!e.repeat)command('cargo',e.code==='KeyZ'?'take':'throw')
      return true
    }
    if(PLAY_KEYS.has(e.code)){
      game.input().keys.add(e.code)
      if(!e.repeat){ready.add(e.code);if(e.code==='KeyO')command('launch')}
    }
    return true
  }

  function read(){
    return false
  }

  function submit(e){
    const inputEl=globalThis.document?.getElementById?.('line')
    const txt=inputEl?.value?.trim?.()??''
    if(/^\/?(?:two[- ]?homes|forever)$/i.test(txt)&&!match&&game.available(true)){
      e.preventDefault();if(inputEl)inputEl.value=''
      enter({watch:false,stay:true})
      return true
    }
    return false
  }

  function run(seconds){
    if(!match)return null
    match.run(seconds)
    save(true)
    hearEvents()
    return match.result
  }

  return {
    get sky(){return seed0},
    get active(){return !!match},
    get near(){return door.near},
    get match(){return match},
    get seat(){return match?.seat??-1},
    get viewMode(){return cam.mode},
    get spent(){return spent},
    setView(m){cam.setMode(m)},
    takeOver(i=0){if(match&&!match.result)join(i)},
    audit(){return match?match.audit():null},
    clock(){spent={law:0,draw:0,n:0}},
    enter,leave,frame,street,key,read,submit,run,
  }
}

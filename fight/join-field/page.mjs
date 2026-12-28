// The page owns a lens, a hand and (only on request) a carrier. The
// count belongs to one-world. A new view cannot run the arena ahead.
import {newKey} from '../one-world/door.mjs'
import {STEP} from '../arena.mjs'
import {keeper} from './keeper.mjs'
import {metal} from '../games/harbor/metal.mjs'
import {prepare,REPLAY} from './field.mjs'
import {invite,invitation,name,windows,direct,localPage} from './invite.mjs'
import {openField} from './play.mjs'
import {approach} from './approach.mjs'
import {printer} from './packet.mjs'
import {rail} from './rail.mjs'
import {keepLight,enterLight,underGlass,inSight} from './light.mjs'
import {putBack,returning} from './tab.mjs'
import {wings} from './wings.mjs'
import {freeFrom,friendSeat} from './law.mjs'
import {glance,offerFor,shortcut,listening} from './glance.mjs'
import {letters,named} from './names.mjs'
import {pads} from './pads.mjs'

const messages={
  other:'Our games count differently. Open the same build in both windows.',
  lost:'The owner is out of reach.',full:'The field has no free places.',
  closed:'The owner closed the field.',nobody:'This invitation has closed.',
  reading:'The field is still arriving. You can leave at any time.',
  slow:'The line is quiet. Waiting for the keeper.',invalid:'Waiting for a fresh copy of the field.'
}
const now=()=>performance.now()
// A normal frame sends at once. If several pictures run in one turn
// before the door can send anything, let one-world pack their steps
// together. Bound long manual runs and keep the final partial row.
function pictures(room){
  let count=0
  const finish=()=>{
    if(count>1)room.flush()
    count=0
  }
  return ()=>{
    if(++count===1){
      room.flush()
      queueMicrotask(finish)
    }else if(count>16){
      room.flush()
      count=1
    }
  }
}
const local=()=>/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(location.origin)
import {putWindow,fromWindow,reclaim} from './return-window.mjs'
const again=returning(globalThis)??fromWindow(globalThis)
const link=again?.link??globalThis.location?.href,arrival=direct(link)&&invitation(link)
export {prepareWall} from './wall.mjs'
export const fieldLink=href=>direct(again?.link??href)
let fitting
export const readySuits=()=>fitting??=import('./suits.mjs').then(m=>m.dress({pilot:true,city:true})).catch(()=>{})
const entered=arrival?now():null
let early=arrival?.port&&local()?approach(arrival,again?.who??name(),undefined,again?.ticket):null
if(early)globalThis.addEventListener?.('pagehide',()=>early?.door.close(),{once:true})
// Give the sealed request a chance to leave before the lens makes its
// textures. Keep loading on a quiet line. No need to wait for a copy.
export async function beforePaint(gate=early,turn=()=>new Promise(done=>setTimeout(done,3)),clock=now){
  if(!gate)return
  const {door}=gate,until=clock()+96
  for(let n=0;n<32&&(door.state()==='going'||door.sending)&&clock()<until;n++)await turn()
}
async function offered() {
  if(local() && location.pathname==='/fight/' && location.protocol==='http:') {
    try {
      const r=await fetch('/__field',{method:'POST',headers:{'x-chimera':'field'},
        credentials:'omit',referrerPolicy:'origin',redirect:'error',signal:AbortSignal.timeout(1500)})
      if(r.ok) {
        const info=invitation((await r.json()).link)
        if(info)return info
      }
    } catch {} // Static copies of the game can still share between windows.
  }
  return {key:newKey()}
}

export function fieldPage({game,arrive,leave,join,release,follow,watching=()=>-1,fall,before,after}) {
  let match=null,start=null,room=null,door=null,owner=false,url='',waiting=false,warning=''
  let used=false,railway=null,lap=0,timer=null,painted=false,ms=null,hiddenAt=0,stopped=false,plain=null
  let answer=false,settled=false,called=false,lifting=false,lit=false,together=false
  let coats=0,dressedAt=0,stepAt=0,firstStep=null,dressing=0,slow=false,post=null,paving=0
  let offering=false,answerDoor=null
  let myFighter=-1,myRound=0,chosen=-1,names=null,steering=null
  const controllers=pads()
  let comeBack=-1,resumeWindow=null
  let apart=null,mended='',until=0
  let ticket
  const home=fieldLink(globalThis.location?.href)
  // Load Harbor's own metal on the same graphics card the stage will
  // use. This work can run between the first pieces of a late field.
  if(home)metal(game.view?.()?.gl)
  const began=entered??now()
  const active=()=>!!room||waiting&&!offering||stopped
  const blind=()=>!owner&&!painted&&active()
  const held=()=>room?.choice!=null||room?.field?.reserved(room.id)>=0
  const quiet=()=>!owner&&painted&&room?.ready&&(room.quiet||door&&door.state()!=='in')
  function notice(){
    if(!stopped&&apart!==null)return 'Step '+apart+' differs. Mending the field…'
    if(!quiet())return warning
    if(room.choice===-1)return 'Waiting to let go…'
    const i=room.field.reserved(room.id)
    return i>=0?match.people[i].name+' · Line quiet. Waiting for the keeper.':messages.slow
  }
  const sunlight=()=>underGlass(match.s.grid)||game.view()?.outdoors?.lit?.(match.s.grid)!==false
  const pulse=keeper(()=>document.hidden&&owner&&room?.ready,hidden)
  function visibility() {
    clearInterval(timer);timer=null
    hiddenAt=now()
    if(typeof Worker==='function') {
      try {pulse.change();return} catch {pulse.close()}
    }
    if(document.hidden&&owner&&room?.ready){
      timer=setInterval(hidden,33)
      timer.unref?.()
    }
  }
  function rest(){
    clearInterval(timer)
    timer=null
    pulse.close()
    plain?.ease(false)
    // Leaving a direct invitation may be the last picture on this
    // page. Apply the previous setting even if the town has no turn.
    plain?.begin()
    plain=null
    document.removeEventListener('visibilitychange',visibility)
  }
  const people=()=>{
    const all=room?.field?.places
    return all?[...all].map(([id,p])=>({me:id===room.id,i:p.i,away:!!p.until,name:match.people[p.i].name})):[]
  }
  function following(i){
    if(i===-1&&room?.ready)return true
    if(i>=0&&room?.ready)for(const [id,p] of room.field.places)if(id!==room.id&&p.i===i)return true
    return false
  }
  // From the district view the two directions lead to the first and
  // last live hands. Close by, the existing left and right still apply.
  function find(direction){
    if(!room?.field?.places.size)return
    const all=people().filter(q=>!q.me)
    if(direction==='left')all.reverse()
    return (all.find(q=>!q.away)??all[0])?.i
  }
  const free=i=>room?.ready?freeFrom(i,match.s.f,room.field.places):-1
  function offers(list) {
    if(blind()||!room?.ready||match.result||quiet()||apart!==null||room.choice!=null||match.seat<0&&held())return null
    const i=offerFor(list,watching(),chosen)
    if(i<0)return null
    const pick=sign=>held()?-1:friendSeat(sign*(i+1),match.s.f,room.field.places,watching())
    return {i,name:list.find(p=>p.i===i).name,with:pick(1),against:pick(-1)}
  }
  function call(move){
    const list=people(),q=offers(list)
    if(!q)return false
    if(move==='find'){
      const other=list.filter(p=>!p.me&&!p.away)
      const last=other.findIndex(p=>p.i===chosen)
      chosen=last>=0&&chosen===q.i?other[(last+1)%other.length].i:q.i
      if(match.seat>=0){
        steering=listening(game.input?.())
        return match.fieldGlass.find(chosen)
      }
      follow(chosen)
      return true
    }
    if(held()||!(q[move]>=0))return false
    if(!room.take(q[move],(q.i+1)*(move==='with'?1:-1)))return false
    chosen=q.i
    follow(q[move])
    return true
  }
  function key(e){
    if(!active()||e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return false
    const move=e.code==='Semicolon'?'find':match?.seat<0&&!held()?
      e.code==='Digit1'?'with':e.code==='Digit2'?'against':null:null
    return !!move&&(e.repeat||call(move))
  }
  function controls({stick,keys}){
    if(!room?.ready||blind())return
    const playing=match.seat>=0,lens=match.fieldGlass
    const move=shortcut(stick,playing)
    if(move)call(move)
    if(!playing||!(lens?.target>=0))return
    if(!people().some(p=>p.i===lens.target&&!p.me&&!p.away)||
       !move&&steering?.({stick,keys}))lens.home()
  }
  function hint(i,pad){
    if(blind()||!room?.ready||match.result||held()||quiet()||apart!==null)return
    const next=free(i),touch=game.touch&&!pad
    if(next<0)return 'Every standing fighter has a hand'
    const offer=(touch?'Join as ':pad?'Up to fly as ':'W to fly as ')+match.people[next].name
    if(next!==i){
      for(const p of room.field.places.values())if(p.i===i)
        return match.people[i].name+(p.until?' is held':' is taken')+' · '+offer
    }
    return touch?offer:(pad?'Left or right':'A or D')+' to follow · '+offer+' · '+(pad?'Hold right':'Comma')+' to leave'
  }
  function label(list) {
    if(!active())return ''
    if(!room?.ready)return 'Joining the field…'
    if(room.choice!==null)return room.choice<0?'Returning to watch…':'Asking for '+match.people[room.choice].name+'…'
    if(!list.length)return room.peer.line().length>1?'Watching together':owner?'Field open':'Watching'
    return list.map(p=>(p.me?'You · ':'')+p.name+(p.away?' · away':'')).join('   /   ')
  }
  function draw(played=false) {
    // A short piece of the original inventory while the streets dress.
    // Starting early finishes the same inventory before anything moves.
    if(!played&&!room&&start&&match?.s.tick===0){
      const end=now()+.35
      while(start.more(32)&&now()<end){}
    }
    if(!match){
      if(blind())railway.draw({on:true,owner:false,seat:-1,waiting,covered:true,over:true,
        people:'Joining the field…',warning:notice()})
      return
    }
    if(!room&&!waiting&&!stopped&&!warning&&railway.alone(match.seat))return
    if(offering&&match.seat>=0)cancelOffer()
    handBack()
    if(played && room?.ready && !painted) {
      // Prepare the costly first shadow and clothes behind the glass.
      // Open it only on a fresh step after that work is finished.
      if(!owner&&coats<2){
        coats++;settled=false;dressedAt=now();stepAt=room.field.n
        lit=sunlight()
        if(dressedAt-dressing>50)slow=true
      }
      else {
        painted=true;ms=now();firstStep=room.field.n;answer=!owner
        if(!owner)inSight(match.s.grid)
        if(plain&&typeof Worker==='function'){plain.ease(false);plain=null}
      }
    }
    if(played&&painted&&!owner)room?.drew()
    const covered=blind()
    // A fresh copy may start well past a blow that happened while
    // this lens was away. Remember the hand even during its reservation.
    if(!covered&&room?.ready){
      const field=room.field,i=field.reserved(room.id)
      if(i<0&&myFighter>=0&&field.round===myRound&&!match.result&&match.s.f[myFighter]?.out)
        fall?.(match.people[myFighter].name)
      myFighter=room.choice===-1?-1:i
      myRound=field.round
    }
    const list=room?.ready?named(people()):[]
    // Give a repair that finished between drawings its own time in
    // sight. Do not cover the hand or the way to put it back down.
    if(mended&&!covered){
      if(!until)until=now()+3200
      else if(now()>=until)mended=''
    }
    railway.draw({on:!!room||stopped,owner:owner&&!stopped,seat:match.seat,waiting,covered,
      held:match.seat>=0||held(),
      guests:list,focus:watching(),offers:covered||stopped?null:offers(list),pad:list.length?game.input?.()?.inHand:null,
      people:covered?'Joining the field…':label(list),warning:notice(),
      mended:covered||stopped?'':mended,
      over:!!match.result||stopped||covered||(apart!==null||!!quiet())&&!held()})
  }
  function failed(why) {
    stopped=true;waiting=offering=false
    rest()
    room?.close();door?.close()
    warning=messages[why]??messages.closed
    draw()
  }
  function close(leaving=false) {
    lap++
    rest()
    room?.close();door?.close();railway?.close();controllers.close()
    names?.close();names=null;chosen=-1;steering=null
    room=door=match=start=null
    myFighter=comeBack=-1;resumeWindow=null
    answerDoor?.(null);answerDoor=null
    stopped=waiting=offering=painted=owner=false
    answer=settled=called=lifting=lit=together=false
    coats=paving=0;slow=false;post=null
    warning=url=''
    apart=null;mended='';until=0
    ticket=null
    ms=firstStep=null
    if(leaving && home)location.replace?.(home)
  }
  // A hidden keeper still answers the door, without drawing or reading
  // the visitor's pad a second time. A hidden visitor puts the hand down.
  function hidden() {
    const t=now()
    if(!room || !document.hidden){hiddenAt=t;return}
    if(owner) {
      if(room.welcoming||room.framing){hiddenAt=t;return}
      let count=Math.min(120,Math.floor((t-hiddenAt)/(1000*STEP)))
      if(count<=0)return
      hiddenAt+=count*1000*STEP
      while(count--){
        room.tick(null,true)
        if(count%6===0)room.flush()
        if(room.welcoming){hiddenAt=t;break}
      }
    }
  }
  function show(f){
    if(!owner)enterLight(f.match.s.grid,!painted&&f.match.s.tick>REPLAY)
    const g=f.match,stage=document.getElementById?.('stage')
    g.fieldLight=wings(f.places,g.s.f,game.calm,g.stats)
    g.fieldGlass=glance(g,game.calm)
    names?.close()
    names=stage?letters(stage):null
    if(names)g.fieldNames=(view,at,eye,dt,harbor,solid)=>{
      if(!room?.ready||blind()||stopped)return
      const list=people()
      const picture=view.old??view
      names.draw({people:list,bodies:g.s.f,at,harbor,eye:eye.eye,
        width:stage.clientWidth,height:stage.clientHeight,project:picture.project,
        blocked:p=>!!solid(...p),shade:g.fieldGlass.shade},dt)
    }
    arrive(f)
  }
  function change(f){
    if(warning===messages.invalid)warning=''
    // A repair replaces the fight's memory, never the spectator's.
    // A new round has its own opening view.
    const keep=painted&&myRound===f.round&&myFighter<0&&!f.match.result?watching():null
    match=f.match
    // The usual walk-in gives the stage time to mesh the streets.
    // A late visitor skips that walk. Finish the first 405 sections
    // during catch-up, before asking anybody for a common picture.
    if(!painted&&!owner)paving=7
    show(f)
    if(keep===-1||keep!==null&&match.s.f[keep]&&!match.s.f[keep].out)follow(keep)
    if(!painted&&!owner&&f.reserved(room?.id)<0){
      const i=find('right')
      if(i!==undefined)follow(i)
    }
  }
  // A late eye may have hundreds of sealed steps to live before its
  // first picture. Keep the masonry and the result. Stage only the
  // last eight steps of that backlog, with their sounds and camera.
  let past=false
  const lens={
    before(f){
      past=!painted&&room?.peer.behind()>=8&&!f.match.result
      if(!past)before?.(f)
    },
    after(f,s){
      if(!past||f.match.result)return after?.(f,s)
      const {grid,dirty}=f.match.s
      if(dirty?.size)game.view()?.mark?.(grid,dirty)
    }
  }
  function say(k,v){
    if(k==='in'){warning='';return}
    if(k==='apart'){apart=v;mended='';return}
    if(k==='mended'){
      apart=null;until=0
      mended='Step '+v.from+' differed · Mended at '+v.at
      return
    }
    if(k==='no')k=v
    if(['closed','lost','nobody','other','full'].includes(k))return failed(k)
    if(messages[k])warning=messages[k]
  }
  function cancelOffer(){
    lap++
    offering=waiting=false
    door?.close();door=null
    answerDoor?.(null);answerDoor=null
  }
  function open(info,host,way,who,guest) {
    if(offering&&match.seat>=0){cancelOffer();return null}
    owner=host
    controllers.open()
    waiting=offering=false
    answerDoor=null
    warning=''
    url=invite(location.href.split(/[?#]/)[0]+'?open&field=30&watch',info)
    // Dress an arriving view with the game's ready suits. The helper
    // can finish the close-up detail once the fight is visible.
    const flesh=game.view()?.flesh
    if((!owner||typeof Worker!=='function') && flesh?.ease && flesh.tier!=='least' &&
       !/[?&](rung|dial)\b/.test(location.search)){
      plain=flesh
      plain.ease(true)
      plain.begin()
    }
    const field=owner?start():null
    if(owner){readySuits();show(field)}
    const copies=owner&&info.port?printer(field):null
    room=guest??openField({id:who,owner,way,field,now,...(owner?{before,after}:lens),change,say,copies})
    post=door?pictures(room):room.flush
    document.addEventListener('visibilitychange',visibility)
    visibility()
    draw()
    return url
  }
  async function connect(info=null) {
    if(!match&&!early?.room || waiting || room || match?.seat>=0)return null
    if(!localPage(globalThis.location?.href)){warning='Open the field on this computer to share it.';draw();return null}
    const run=lap,who=early?.who??name(),starting=!info
    waiting=true;offering=starting;warning=''
    draw()
    info??=await offered()
    if(run!==lap)return null
    if(offering&&match.seat>=0){cancelOffer();return null}
    if(!info.port) {
      const way=windows(info.key)
      if(!way){failed('nobody');return null}
      return open(info,starting,way,who)
    }
    if(!local()){failed('nobody');return null}
    return new Promise(resolve=>{
      answerDoor=resolve
      const gate=early??approach(info,who)
      early=null
      door=gate.door
      ticket=gate.ticket
      gate.attach({...lens,change,say,signal(k,v){
        if(lap!==run)return resolve(null)
        if(k==='seat')return resolve(open(info,v.first,door.way(),who,gate.room))
        if(k==='came'&&owner)return room?.greet(v.who,true)
        if(k==='slow')warning=messages.slow
        if(k==='back')warning=''
        if(k==='sorry'||k==='gone') {
          failed(v.why)
          resolve(null)
        }
        draw()
      }})
    })
  }
  // Inviting a friend while you play: your fighter flies itself for the moment the
  // door takes to open. Then your hand goes back on the very same one.
  async function share() {
    if(owner)return url
    const mine=match?.seat??-1
    if(mine>=0){release();if(match.seat>=0)return null}
    const link=await connect()
    if(link&&mine>=0&&!match.s.f[mine].out)comeBack=mine
    return link
  }
  function handBack() {
    if(resumeWindow&&!owner&&painted&&room?.ready&&!stopped&&!quiet()&&apart===null){
      const i=reclaim(resumeWindow,match,room.field)
      if(i<0||room.choice!==null||held()||room.take(i))resumeWindow=null
    }
    if(comeBack<0||!owner||!room?.ready||blind()||quiet())return
    const i=comeBack
    if(match.seat>=0||match.result||match.s.f[i].out){comeBack=-1;return}
    if(room.choice===null&&room.take(i))comeBack=-1
  }
  function covered() {
    if(stopped)return true
    if(owner||!active()||painted)return false
    if(!room?.ready)return true
    if(!coats){dressing=now();return false}
    if(room.peer.behind()||door?.opening)return true
    if(coats===1){
      if(!settled)return true
      const elapsed=now()-dressedAt
      if(room.field.n===stepAt && elapsed<90)return true
      // The first rendering may have used the open sky while daylight
      // for this district was on the way. Warm its walls once, too.
      // Use the same short wait as a crowded field if the invitation
      // itself has already taken three seconds. The city's real light
      // keeps growing behind the ordinary open-sky lighting.
      const wait=room.peer.line().length>2||dressedAt-began>=3000?180:750
      if(elapsed<wait&&!sunlight())return true
      dressing=now()
      return false
    }
    if(!room.framed||!room.currentFrame())return true
    // A slow numbered lens has already asked for its drawing time.
    // It can begin on the reply itself even on its first visit. The
    // ordinary route still sends its acknowledgement before drawing.
    if(room.showing(slow)&&!together){lifting=true;queueMicrotask(()=>{lifting=false})}
    if(!lifting)keepLight(match.s.grid)
    return lifting
  }
  // A numbered invitation can be admitted while the sky is still
  // opening. In that case only the keeper supplies a cast and a city.
  function waitingGuest(){
    if(used||!home||!early?.room)return false
    begin(null,0,true)
    return true
  }
  function begin(g,round,admitted=false) {
    close()
    if(!g&&!admitted)return
    if(globalThis.location?.origin&&!local())return
    match=g
    railway??=rail({folded:true,share,call,join,release,follow,touch:game.touch||game.phone,
      leave:()=>{if(!offering)return leave();cancelOffer();draw()},
      standBy(i){
        if(held()||stopped||blind()||!following(i))return
        follow(watching()===i?'all':i)
      }})
    const request=used||!home?null:invitation(again?.link??location.href)
    if(request&&!request.port&&again?.windowSeat)resumeWindow=again.windowSeat
    // Put the door up at once. Leave the first piece of the inventory
    // for the walk in. An early press or invitation still finishes it.
    draw()
    if(!request||request.port&&!early?.room)start=prepare(g,round,true)
    if(!used) {
      used=true
      if(request) {
        try{
          const state=early?{...history.state,fieldVisit:early.who}:request.port?history.state:{...history.state,fieldWindow:name()}
          history.replaceState(state,'',location.href.split('#')[0])
        }catch{}
        connect(request)
      }
    }
  }
  globalThis.addEventListener?.('pagehide',e=>{
    if(e.persisted)return
    if(!owner&&!stopped&&painted&&!door&&room?.ready&&room.choice===null&&match?.seat>=0&&
        room.field.reserved(room.id)===match.seat&&!match.result&&!match.s.f[match.seat].out)
      putWindow(globalThis,url,match.seat,room.field.round,match.seed)
    if(!owner&&!stopped&&painted&&door&&room?.ready&&room.choice===null&&held()&&
        putBack(globalThis,{who:room.id,ticket,link:url}))door.disconnect()
    close()
  })
  return {begin,close,share,draw,find,following,hint,waitingGuest,key,controls,
    get invited(){return !!home&&!used},
    get on(){return active()},
    get sharing(){return waiting||active()},
    get held(){return held()},
    get blind(){return blind()},
    get arriving(){return covered()},
    get stopped(){return stopped},
    get state(){
      if(!room)return null
      return {owner,ready:room.ready,painted,firstMs:ms,firstStep,step:room.field?.n,behind:room.peer.behind(),
        names:people().map(p=>p.name),warning:notice(),published:room.published}
    },
    get rest(){return (room?.field?.rest??0)*STEP},
    sum:()=>room?.field?.fingerprint(),
    tick(input){
      hiddenAt=now()
      if(answer){answer=false;room?.seen()}
      const previous=room?.field?.n
      room?.tick(input,document.hidden||door&&door.state()!=='in')
      // While the welcome picture is still covered there is no lens to
      // wait for. Live the queued orders before asking for another frame.
      if(!owner&&!painted&&room?.field){
        if(paving) {
          const done=game.view()?.work?.(match.s.grid,60)
          paving=done===60?paving-1:0
        }
        for(let i=0;i<5&&room.peer.behind()>0;i++)room.tick(null,true)
        // Let any orders that came during a long catch-up reach the page.
        settled=room.field.n-previous<=8
        // Reading the first city light and putting it on the card can
        // take a whole welcome. If the light arrived during catch-up,
        // do that work before anyone holds a step for this lens.
        if(coats===2&&!called&&!lit&&sunlight())coats=1
        if(coats>=2&&!paving&&settled&&!called&&!room.peer.behind()&&!(door?.opening>0)&&
            (room.field.n>stepAt||now()-dressedAt>90)){
          called=true
          together=!!door&&slow
          room.frame(together)
        }
      }
    },
    flush(){post?.()},
    take:i=>!blind()&&!quiet()&&(room?.take(free(i))??false),
    release:()=>room?.release()??false
  }
}

import {fills} from './dry.mjs'
import {bank} from './breakaway/breakaway.mjs'
// Everything a controller needs around the fight, for everybody who holds one: the row of hints, the page of moves, the pause, the letters, what you feel in your hands,
// what happens when it is unplugged, and the check. The fight hands it a few of its own functions (play.mjs) and asks it three things:
// `tick` once a picture, `turn` when hands become a move, `saw` once a step of the law.
//
// Rule: it never fights. It opens pages, says words and passes on what was pressed; the law decides what a press is worth.
// Rule: while a page lies over the fight the fight stands still, and the press that closes a page is not a move.
// Rule: every player has a set of their own of everything here that is about hands (`person`): their lock, their hints, their blade, their shaking.
//       `Q` is the one who is being asked. The pages are shared, and whoever holds a controller can turn them.
// Rule: nothing is built before a controller or a finger asks for it, so a page without one is the page it was.
import {MOVES,move,brand,label,buttonOf,AT,AIR,HIT,RUSH,SENT,LAYOUT,SETS,layoutOf,holding,wear} from './padmap.mjs'
import {markOf,asksOf,ASIDE} from './padmark.mjs'
import {makeClock} from './padclock.mjs'
import {makeSeats} from './padseats.mjs'
import {makeTaker} from './padtakes.mjs'
import {HANDS} from './numbers.mjs'
import {WILL_REACH} from './will.mjs'
import {wound,onward,makePad} from './pad.mjs'
import {hints,waiting} from './padhints.mjs'
import {makeBuzz} from './buzz.mjs'
import {makeWalk} from './padwalk.mjs'
import {CSS,glyph,drawing,light,table,LETTERS} from './padview.mjs'
import {makeCheckPage} from './padcheck.page.mjs'
import {rows as ways} from './goto.mjs'
const doc=globalThis.document,real=()=>!!doc?.head?.append,$=id=>doc.getElementById(id),{min,max,hypot}=Math
const kept=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},keep=(k,v)=>{try{localStorage.setItem(k,v)}catch{/* a private window keeps nothing, and the game goes on */}}
const VOLUME='pad.volume',BUZZ='pad.buzz',OWN='pad.layout',BRIM=1.9e7,FULL=4e7 // J: as much light as two hands hold ready (grips.mjs), and as a whole body holds (charge.mjs)
const NAMES=Object.freeze(Object.fromEntries(MOVES.flatMap(m=>m&&!ASIDE.includes(m.id)&&!['pick','back','north','south','west','east','rub','space'].includes(m.id)?[[m.id,m.name]]:[]))) // one flat list, only to be read
const LATER='is on its way. It is not in this build yet.',CALLS=6 // s: how long the page asks for a first press
// s of the fight: no throw sooner than SOON after the press and SEEN after you have them; the lean is the strongest of the last AIM; a leap, a shove; how long a press waits for its moment
const SOON=.2,SEEN=.08,AIM=.1,LEAP=.35,SHOVE=.15,LATE=.4
const JABS=Object.freeze([[[0,0,0],[1,-.2,.11]],[[0,0,0],[-1,-.2,.11]]]),QUIET=['powerSetNext','powerSetPrevious','reach','home'],COMES=8 // s: how long a blade may be on its way
export function makePadRoom(game,{pads,calm=false,soon=[],search='',checking=/[?&]pad=check\b/.test(search)}={}){
  const later=soon.includes('pull')||soon.includes('push')?[...soon,'reach']:soon // the long hand is both of them
  let page=null,built=null,volume=Math.min(10,Math.max(0,Math.round(+kept(VOLUME,'10'))||0)),check=null,forgiven=false,asked=false
  // opened, woke, fresh: a press waits here for the next step of the law, because a fast screen can show two pictures between steps
  const person=(n,pads_)=>({n,pads:pads_,buzz:makeBuzz({calm,on:kept(BUZZ,'1')!=='0'}),body:-1,kind:'play',using:false,last:null,gp:null,mineAt:-1,began:-1,base:LAYOUT,set:0,three:SETS[0],gripAt:-9,heldAt:-9,pushAt:-9,leapAt:-9,pulls:false,callAt:-9,lets:false,fetch:false,leans:[],blow:null,jab:0,wind:false,told:'',toldAt:-9,second:false,opened:false,woke:-1,again:false,fresh:[],sentAt:-9,outAt:-9,reachAt:-9,locked:false,begun:null,by:{},was:[],bar:null,hints:[],lost:false})
  const first=person(1,pads),seats=makeSeats({seatOf:w=>game.seatOf?.(w)??null,move:(a,b)=>!!game.move?.(a,b)});let Q=first
  // A layout of somebody's own, from this browser: pad.layout is {alone:{r1:'charge'}} for everybody, or {"1":{..},"2":{..}} by player. One press goes back to ours.
  let theirs=kept(OWN+'.on','1')!=='0';const asks=()=>{try{const v=JSON.parse(kept(OWN,'null'));return v!==null&&typeof v==='object'?v:null}catch{return null}}
  const ownOf=n=>{const v=asks();return layoutOf(v&&Object.hasOwn(v,n)?v[n]:v)},dress=q=>{q.base=theirs?ownOf(q.n):LAYOUT;q.pads.layout=holding(q.base,q.three);if(q===first)wear(q.pads.layout)}
  // The three powers somebody has under L2 now: one of our threes (padmap.mjs, SETS), and a power card wherever they carry one there.
  function suit(){const c=game.cards?.()??{},l=SETS[Q.set].map((id,i)=>c['power'+(i+1)]&&id!==SETS[3][i]?'power'+(i+1):id);if(l.join()!==Q.three.join()){Q.three=l;dress(Q)}}
  const everybody=()=>[first,...seats.list],me=()=>Q===first?game.me():Q.body,as=(q,fn)=>{const w=Q,l=wear(q.pads.layout);Q=q;try{return fn()}finally{Q=w;wear(l)}},say=(text,s)=>game.caption(text,s)
  // Windows in the fight are counted in the fight's own time, so they grow with it when practice slows it down.
  let lawAt=NaN;const clock=makeClock(),since=at=>{const d=game.law().time-at;return d>=0?d:Infinity}
  const now=()=>globalThis.performance?.now?.()??0,held=()=>page!==null&&(!check||check.paused),rest=()=>{for(const q of everybody())q.buzz.rest(q.gp)}
  const loud=()=>game.ears.volume?.(volume/10*(page&&!check?.35:1))
  if(volume<10)loud()
  dress(first)
  const el=(tag,o={},...kids)=>{const e=Object.assign(doc.createElement(tag),o);e.append(...kids);return e}
  function build(){
    if(built||!real())return built
    doc.head.append(el('style',{textContent:CSS}));const bars=el('div',{id:'padbars'}),stage=$('stage'),pagesOf=(id,label)=>{const e=el('section',{id,className:'padpage',hidden:true});e.setAttribute('role','dialog');e.setAttribute('aria-label',label);stage.append(e);return e}
    bars.setAttribute('aria-hidden','true');$('low').append(bars);first.bar=el('div',{id:'padbar',className:'padbar'});bars.append(first.bar)
    const sheet=pagesOf('padsheet','Every move'),menu=pagesOf('padmenu','Paused'),note=pagesOf('padnote','The fight waits'),keys=el('div',{id:'padkeys'}),line=$('line'),type=(l)=>{line.value=(line.value+l).slice(0,400)}
    for(const l of LETTERS)keys.append(el('button',{type:'button',textContent:l,tabIndex:-1,onclick:()=>type(l)}))
    keys.append(el('button',{type:'button',textContent:'Space',className:'wide',tabIndex:-1,onclick:()=>type(' ')}),el('button',{type:'button',textContent:'Rub out',className:'wide',tabIndex:-1,onclick:()=>{line.value=line.value.slice(0,-1)}}));$('talk').after(keys)
    const called_=el('p',{id:'padcall'});called_.setAttribute('role','status');stage.append(called_)
    built={bars,sheet,menu,note,keys,called:called_,style:true,pages:{sheet,menu,note}}
    built.walks={menu:makeWalk(()=>menu),sheet:makeWalk(()=>sheet),note:makeWalk(()=>note),chat:makeWalk(()=>$('chat'),{first:e=>!!e.dataset?.say})}
    // Every page here is made of real buttons, so a mouse, a finger and Tab work them too. Escape closes.
    for(const e of [sheet,menu,note])e.addEventListener('keydown',x=>{x.stopPropagation();if(x.key==='Escape')page==='note'&&note.gone?without():close()})
    return built
  }
  // ---- pages
  function open(name,opts){if(!build())return false;if(page&&page!==name)built.pages[page].hidden=true;page=name;({sheet:paintSheet,menu:paintMenu,note:paintNote})[name](opts);built.pages[name].hidden=false;loud();rest();const w=built.walks[name],to=built.pages[name].querySelector(opts?.at??'button');if(to)w.to(to);return true}
  function close(){if(!page)return;going=false;built.walks[page].off();built.pages[page].hidden=true;page=null;loud();game.back?.()}
  function paintSheet(){built.sheet.innerHTML=`<h2>Every move</h2><div class="cols"><div data-side>${table('left',Q.kind,soon)}</div><div class="pic">${drawing(Q.kind)}<p>Press anything to find it here.</p></div><div data-side>${table('right',Q.kind,soon)}</div></div><div class="padfoot"><button type="button">${glyph(1,Q.kind)} Back to the fight</button></div>`;built.sheet.querySelector('.padfoot button').onclick=close}
  const said=v=>v?'On':'Off'
  // Whether your gears change by themselves. The first player's choice is kept by the gears (another block), everybody else's is kept here.
  const gearsOf=n=>kept('chimera.gears.'+n,'automatic')!=='manual'
  let going=false // Places is open: the same page with the ways out of here on it
  const toPlaces=on=>{going=on;paintMenu();const b=built.menu.querySelector('.list button');if(b)built.walks.menu.to(b)}
  function items(){
    const city=!game.training&&!check;if(going)return ways({me:game.me(),city,home:()=>game.quit(),back:()=>toPlaces(false)})
    const o=game.options()
    const gift=game.own?.();return [['on','Go on','',close],...(globalThis.chimeraPosts?.rows?.(close)??[]),['places','Places','',()=>toPlaces(true)],['sheet','Every move','',()=>open('sheet')],...(globalThis.chimeraClear?.fights(close)??[]),...(gift?[['own',gift.name,Q.using?Q.kind==='box'?'LT + RS':'L2 + R3':'The key [',()=>{close();game.gift?.()}]]:[]),
      ...(check?.rows??[]).map(([id,name,value,act])=>[id,name,value,()=>{close();act()}]),
      ...(game.training?[['fly','Fly as somebody else',game.name(),()=>{swap(1);close()}]]:[['world','Next world','',()=>{close();game.leave()}]]),
      ['camera','Camera',game.camera(),()=>{game.nextCamera();paintMenu()}],['chat','Chat','',()=>{close();game.talk(true)}],...(game.wishes()?[['wish','Make a wish','',()=>{close();wish()}]]:[]),
      ['sound','Sound',volume?`${volume} of 10`:'Off',null,d=>{volume=min(10,max(0,volume+d));keep(VOLUME,String(volume));game.sound?.(volume>0);loud();paintMenu()}],
      ['shake','Shaking',calm?'Off: your computer asks for less motion':said(first.buzz.on),()=>{if(calm)return;const on=!first.buzz.wanted;for(const q of everybody())q.buzz.set(on,q.gp);keep(BUZZ,on?'1':'0');if(on)Q.buzz.knock(Q.gp);paintMenu()}],
      ...[...o,...(globalThis.chimeraLook?.options?.()??[])].map(q=>[q.id,q.name,q.id==='streamsetup'?(q.on()?'Close':'Open'):said(q.on()),()=>{q.flip();paintMenu()}]),
      ...(o.some(q=>q.id==='gears')?seats.list.map(q=>['gears'+q.n,`Automatic gears for ${game.named(q.body)}`,said(gearsOf(q.n)),()=>{keep('chimera.gears.'+q.n,gearsOf(q.n)?'manual':'automatic');paintMenu()}]):[]),
      ...(everybody().some(q=>ownOf(q.n)!==LAYOUT)?[['buttons','Buttons',theirs?'Your own':'Ours',()=>{theirs=!theirs;keep(OWN+'.on',theirs?'1':'0');for(const q of everybody())dress(q);paintMenu()}]]:[]),
      ['centre','Sticks drift?','Let go, then press',()=>{centred=Q.pads.centre()?'Done':'Let go of both sticks first';paintMenu()}],['check','Test the controller','',()=>game.go('?pad=check')],
      ...seats.list.map(q=>['out'+q.n,`${game.named(q.body)} plays on without a controller`,'',()=>{game.home(q.who);close()}]),
      ...(globalThis.chimeraClear?.rest(close,['on','places','world','camera','chat','sound',...o.map(q=>q.id)])??[]),
      ['leave',city?'Leave Chimeraverse':'Back to the city','',()=>game.quit()]]
  }
  let centred='',weigh=null
  function paintMenu(o){
    if(o)going=!!o.places
    const at=doc.activeElement?.dataset?.item,list=items(),box=built.menu;box.innerHTML=`<h2>${going?'Where to?':game.training?'The fight waits':'The world waits'}</h2>`;const l=el('div',{className:'list'});box.append(l)
    for(const [id,name,value,act,turn] of list){const b=el('button',{type:'button'},name),i=el('i',{},id==='centre'&&centred?centred:value);b.append(i);b.dataset.item=id;b.onclick=()=>act?act():turn?.(volume>=10?-10:1);b.turn=turn;l.append(b)}
    if(Q.using)box.append(el('div',{className:'padfoot',innerHTML:`<span>${glyph(0,Q.kind)} Pick</span><span>${glyph(1,Q.kind)} Back</span><span>${glyph(14,Q.kind)}${glyph(15,Q.kind)} Louder or softer</span>`}))
    const again=at&&[...l.children].find(b=>b.dataset.item===at);if(again)built.walks.menu.to(again)
  }
  // gone: whose controllers it waits for, as one word that changes with them. Without it any press goes on.
  function paintNote({title,text,gone='',go='Go on'}={}){built.note.innerHTML='';built.note.gone=gone;built.note.append(el('h2',{textContent:title}),el('p',{textContent:text}),el('button',{type:'button',textContent:go,onclick:()=>gone?without():close()}))}
  function wish(){const w=globalThis.chimeraWish;if(w?.open){w.open();return}game.talk(true);say('Say what you want in the game, and send it.',3)}
  function swap(d){if(!game.become(d))say(game.training?'Everybody else is taken.':'Only you and the one you fight are here.',2)}
  // ---- your blade
  // L2 and R2, tapped: it flies to your hand, and you let it go when it is in it. The press calls already, and once called it comes until it is there: you run, fly and strike meanwhile.
  // Letting go waits for the end of the tap, because the same button kept down is the long hand. That takes whoever is in its reach. With nobody there it goes on fetching your blade.
  // What the call would bring, by number, or -1: your own blade before any other, and first of all a hand you lost.
  const brings=(f,arms)=>{const own=arms.things[f.i],k=arms.best(f),bare=!arms.armed(f);return bare&&own.by<0&&f.arms.lost.some((l,i)=>!l&&f.arms.holds[i]<0)?f.i:k>=0&&(bare||arms.things[k].kind==='hand')?k:-1}
  const inReach=f=>{const o=f.target>=0?game.law().f[f.target]:null;return !!o&&!o.out&&!(o.within>=0)&&o.side!==f.side&&hypot(...gap(f.x,o.x))<=WILL_REACH}
  function blade(g,f,arms){
    if(!arms)return
    if(g.asked.includes('home')){Q.lets=false;if(brings(f,arms)>=0)Q.callAt=game.law().time;else Q.lets=arms.armed(f)&&!f.hold}
    if(g.asked.includes('reach')){Q.lets=false;Q.fetch=since(Q.callAt)<COMES&&!inReach(f);if(!Q.fetch)Q.callAt=-9}
    else if(!g.on.includes('reach'))Q.fetch=false
    if(!g.tap)return
    const own=arms.things[f.i];if(Q.lets)Q.opened=true;else if(!arms.armed(f)&&!(since(Q.callAt)<COMES))say(own.by===f.i?`No blade yet. Hold ${label(buttonOf('ask'),Q.kind)}: every power, and your blade`:own.by>=0?`${game.named(own.by)} has your blade`:'',2.4)
    Q.lets=false
  }
  // ---- your hands, one step of the law at a time
  // The press of R2 took hold of somebody, or of a thing. While it stays down you have them: the stick swings them, Square hits, Triangle slams them down, Cross leaps with them.
  // Letting go throws them where you lean, or at whoever is nearest. A tap is a grab and a throw in one, but never before you have been seen to hold them.
  // The long hand (L2 and R2) pulls for as long as it is down, and pushes off when it is let go.
  function carry(out,g,began,f,now_){
    const down=g.on.includes('grab'),mean=out.move
    Q.leans=[...Q.leans.filter(q=>q.t<=now_&&now_-q.t<=AIM),{t:now_,l:hypot(...mean),v:[...mean]}]
    if(began.includes('grab'))Q.gripAt=now_
    if(out.let&&down&&!Q.wind){delete out.let;out.grab=true} // with the block up the fight would take this press for the blade's
    if(g.on.includes('reach')&&!Q.fetch){if(!later.includes('reach')){out.pull=true;Q.pulls=true}}else if(Q.pulls){Q.pulls=false;Q.pushAt=now_}
    if(since(Q.pushAt)<SHOVE)out.push=true
    if(!f.hold){Q.blow=null;Q.heldAt=-9;if(!down&&f.act?.kind!=='grab'&&since(Q.gripAt)>LATE)Q.gripAt=-9;return}
    if(Q.heldAt<0)Q.heldAt=now_
    if(out.throw&&f.hold.to>=0){delete out.throw;Q.blow??={what:'quick',at:now_}} // a blow from just before you had them lands on them. Only the hand throws
    const b=Q.blow
    if(b&&since(b.at)>LATE)Q.blow=null
    else if(b?.what==='heavy'){Q.blow=null;Q.gripAt=-9;out.throw=[mean[0]*.4,-1,mean[2]*.4];return}
    else if(b&&!f.act&&f.wait<=0&&!f.step){Q.blow=null;out.stroke=JABS[Q.jab++%2]}
    if(f.hold.to>=0&&began.includes('jump'))Q.leapAt=now_
    if(since(Q.leapAt)<LEAP){out.move=[mean[0]*.5,1,mean[2]*.5];out.boost=true}
    if(!down&&Q.gripAt>=0&&since(Q.gripAt)>=SOON&&since(Q.heldAt)>=SEEN){const most=Q.leans.reduce((a,q)=>q.l>a.l?q:a);Q.gripAt=-9;out.stroke=null;out.throw=most.l>.2?most.v:true}
  }
  // ---- how you stand, which says what a button is (padmap.mjs)
  const sentUp=()=>since(Q.sentAt)<.9,gap=(a,b)=>b.map((v,i)=>v-a[i])
  // The camera block has a lock for the one the picture follows. Everybody else's is kept here.
  const reins=()=>Q===first?globalThis.chimeraLook?.reins:null,lockedOn=()=>{const r=reins();return r?r.lock!==null:Q.locked}
  function stand(){
    const s=game.law(),f=s.f[me()],o=game.rival(),d=gap(f.x,o.x),far=hypot(...d),v=hypot(...f.v),mine=(f.heldBy??[]).some(i=>s.f[i]?.hold?.to===f.i&&s.f[i].side!==f.side)
    const on=lockedOn()&&far<230&&far>8&&v>75&&f.v.reduce((a,q,i)=>a+q*d[i],0)>.75*v*far
    return (f.onFoot===true?0:AIR)|(f.down>0||mine||f.fist?.reel>0?HIT:0)|(on?RUSH:0)|(sentUp()&&!o.out?SENT:0)
  }
  // ---- the sign for a move, for everybody who shows one. Only to be read.
  // mark('beam'): its sign on what is in use now, or null when that has none. mark(): the button that started the move that is running, or null.
  function mark(id){
    const device=Q.using?Q.kind:game.touch?'touch':'keys',b=Q.begun;let m=null
    if(id!==undefined)m=markOf(id,device);else if(b&&(Q!==first||game.mine())){const f=game.law().f[me()],down=Q.was.includes(b.id),age=since(b.at);if(down||age<.5||age<9&&(f.act||f.draw||f.step)){m=markOf(b.id,device,b.from??undefined);if(m)Object.assign(m,{held:down,since:age})}}
    return m&&Object.freeze({...m,html:m.buttons.length?m.buttons.map(b=>glyph(b,device)).join(''):`<b class="pk">${m.text}</b>`})
  }
  // Nobody fights in the open world until somebody asks, and until then the law has nobody for a beam to go to.
  const alone=f=>!!game.law().climb&&f.target<0
  // ---- nobody has pressed anything yet
  // A browser tells a page nothing about a controller before its first press, also after the page was loaded again. So the open world says it,
  // small, at the lower edge, for a few seconds, and again whenever somebody comes back to the page. It is never in the middle: that is where people are.
  const called={left:CALLS,away:false,text:'',felt:false}
  for(const what of ['keydown','pointerdown'])globalThis.addEventListener?.(what,()=>{if(what==='keydown'||!called.away)called.felt=true},true) // the click that only brings the page to the front is no answer yet
  function call(dt){
    const away=globalThis.document?.hasFocus?.()===false;if(away!==called.away){called.away=away;called.left=CALLS}
    const text=waiting({open:!!game.law().climb&&game.inside(),busy:page!==null||!!checking||!!game.touch,here:first.using||called.felt||seats.list.length>0,left:called.left,away});if(text)called.left=max(0,called.left-dt) // only the seconds it is seen count
    if(text===called.text)return;called.text=text;const c=built?.called;if(c){c.classList.toggle('on',!!text);if(text)c.textContent=text}
  }
  // ---- hints
  // Somebody is hitting you and you may break out of it: the same rule as the law's own (breakout in fists.mjs). It stays a moment between two blows, so the row does not blink.
  const reels=f=>{const q=f.fist,t=game.law().time;return !!q&&q.taken>=HANDS.out.from&&(q.reel>0||t-q.takenAt<.3)&&!f.heldBy?.length&&!f.hold&&(f.charge>=4e7*HANDS.out.costs||t>=q.free)}
  // The way round the world carries them (laps.mjs): from here on straight is what they mean (pad.mjs, onward).
  const straight=g=>{if(g.boost&&game.law().climb?.way?.[me()]>0)[g.x,g.y]=onward(g.x,g.y)}
  const shape=()=>{const s=game.law(),f=s.f[me()],o=game.rival(),arms=game.arms();return {page,trip:game.trip(),force:!!Q.last?.force,sent:sentUp(),down:f.down,reels:reels(f),escape:Math.min(1,Math.max(0,...(f.heldBy??[]).map(i=>s.f[i]?.hold?.escape??0))),wakes:game.wakes(),held:(f.heldBy??[]).some(i=>s.f[i]?.hold?.to===f.i&&s.f[i].side!==f.side),holding:f.hold?.to>=0?f.hold.way??'arm':null,lifts:!!f.hold&&!(f.hold.to>=0),seam:!!f.seam,drawing:!!f.draw,cards:game.cards?.(),banks:!!f.bank,loose:!!arms?.wants?.(f),gift:game.own?.()??null,charge:f.charge,low:game.price('beam'),alone:alone(f),far:hypot(...o.x.map((v,i)=>v-f.x[i])),near:hypot(...o.x.map((v,i)=>v-f.x[i]))<230,locked:lockedOn(),reach:18,fresh:Q.began<0?999:game.time()-Q.began,soon:later}}
  const drawn=h=>h.keys.map(k=>glyph(k,Q.kind)).join('')
  function paintBar(){
    Q.hints=Q.using&&!check?hints(Q!==first||game.mine()?shape():{page,trip:game.trip(),force:!!Q.last?.force,cards:game.cards?.(),fresh:0,charge:1,low:0,soon:later}):[]
    const bar=Q.bar;if(!bar)return;const text=Q.hints.map(h=>`<span>${drawn(h)}${h.word}</span>`).join('')
    const second=!!Q.last?.force;if(text===Q.told||game.time()-Q.toldAt<.35&&text&&second===Q.second)return;Q.second=second;bar.classList.toggle('second',second);Q.toldAt=game.time();Q.told=text;bar.classList.toggle('on',!!text);if(text)bar.innerHTML=(seats.list.length?`<i>${game.named(me())}</i>`:'')+text // while it fades out the old words stay in it
  }
  // With somebody else at this screen every row says whose it is.
  function bars(){if(!built)return;for(const q of everybody()){if(!q.bar){q.bar=el('div',{className:'padbar'});built.bars.append(q.bar)}q.told=null}built.bars.classList.toggle('more',seats.list.length>0)}
  // ---- it went to sleep, it was pulled out, or the page went to the back
  // The fight waits for everybody whose controller is gone. Their next press brings them back, or somebody who is still here goes on without them.
  function gone(){
    if(!game.inside()||checking)return
    const out=everybody().filter(q=>q.lost),who=out.map(q=>q.n).join();if(!out.length){if(page==='note'&&built.note.gone)close();return}
    if(page&&page!=='note'||page==='note'&&built.note.gone===who)return
    const alone=!seats.list.length,name=q=>game.named(q===first?game.me():q.body),here=everybody().find(q=>!q.lost&&q.using)
    as(first,()=>open('note',{gone:who,go:alone?'Go on':'Go on without',title:alone?'Your controller is gone':out.length>1?'The controllers are gone':`${name(out[0])} has no controller`,
      text:'The fight waits. '+(out.length>1?`${name(out[0])} first: wake yours`:'Wake it')+' or plug it in, then press any button on it.'+(here?` ${name(here)} can go on without with ${label(AT.options,here.kind)}.`:'')}))
  }
  function without(){for(const q of [...seats.list])if(q.lost)game.home(q.who);if(first.lost){first.lost=false;if(seats.list.length)game.rest?.()}close()}
  function away(){rest();if(game.onAir?.())return;if(!(first.using&&game.mine()||seats.list.length)||page||!game.inside()||check||forgiven)return;as(first,()=>open('note',{title:'The fight waits',text:'This page went to the back. Press any button to go on.'}));forgiven=true}
  const front=()=>{try{return (globalThis.top?.document??doc).hasFocus()}catch{return doc.hasFocus()}}
  if(real()){
    addEventListener('blur',()=>setTimeout(()=>{if(!front())away()},180));addEventListener('focus',()=>{forgiven=false});doc.addEventListener('visibilitychange',()=>{if(doc.hidden){forgiven=false;away()}});addEventListener('pagehide',rest)
    // One button for everybody who has no controller in their hands.
    const b=el('button',{type:'button',textContent:'Pause',onclick:()=>{game.wake();if(game.inside())open('menu')}});b.id='pausebutton';$('nextworld')?.before(b)
    addEventListener('pointerdown',e=>{if(first.using&&!e.target.closest?.('.padpage,#padkeys,#padcheck,#chat,#util'))game.call('')},true)
    // A browser tells a page about a controller only after a press on it. The door is where people wait, so it is said there.
    addEventListener('gamepadconnected',()=>{if(!game.inside()&&$('pinsay')&&$('pinsay').textContent==='Hold the pin')$('pinsay').textContent='Hold any button'})
  }
  // ---- what a press asks for around the fight, before it is a move. The same for everybody.
  function around(g){
    // In practice the arrows up and down are the speed of the fight, unless the check asks for that very button.
    if(clock.on&&!page){
      const kept_=check?.run?.step?.press;for(const [id,turn] of [['give',clock.faster],['ask',clock.slower]])if(id!==kept_){if(g.asked.includes(id))turn();g.asked=g.asked.filter(q=>q!==id);g.on=g.on.filter(q=>q!==id);if(g.act===id)g.act=null}
    }
    if(!game.inside())return
    if(!page&&!check?.walking){
      // The blade has a button of its own: let go of it with one press, farther the longer you hold, and call it back with the next.
      const f=game.law().f[me()],arms=game.arms();if(g.drop&&arms?.armed?.(f)&&!f.hold){Q.wind=true;if(game.near())Q.opened=true;else game.let()}if(!g.blade)Q.wind=false;if(Q.wind)g.guard=true;blade(g,f,arms)
      if(g.pressed.length&&f.down>0){Q.woke=game.law().time+.25;Q.again=true}
      if(g.cast)game.cast()
      // L2 and an arrow: the next three powers. The buttons stay, the names change, and they are said once.
      const on=(g.asked.includes('powerSetNext')?1:0)-(g.asked.includes('powerSetPrevious')?1:0);const pick=bank(Q.set,on,SETS.length,check?null:game.law().twins?.[me()],Q,me());if(on)Q.set=pick.index;const own=check?.part==='moves'?check.run?.step?.wears:undefined,turns=own!==undefined&&Q.set!==own;if(turns){Q.before??=Q.set;Q.set=own}const back=own===undefined&&Q.before!==undefined;if(back){Q.set=Q.before;Q.before=undefined}suit();if(on||turns||back)wear(Q.pads.layout) // the signs below are those of the new three, whoever asked
      if(on&&pick.locked)say('Both twins fell. Keep this set until you split again.',2.3);else if(on)say((pick.skipped?'Twin down. Skipped to ':'Your powers now: ')+Q.three.map(id=>`${label(buttonOf(id),Q.kind)} ${game.cards?.()?.[id]??move(id).name}`).join(', '),2.6)
      // R2 is only the hand. The press took hold, so while somebody is in your hands it is no second press, and a blow goes to them (carry, below).
      if(f.hold){if(g.power==='hurl')g.power=null;if(f.hold.to>=0&&g.stroke){Q.blow={what:g.stroke==='next'?'quick':'heavy',at:game.law().time};g.stroke=null}}
      // One click is one press. On the way it is called boost in the air and run on the ground: a new name for the same click is not another one.
      if(g.gear)Q.fresh.push('gear')
      for(const id of g.asked){Q.by[id]=g.by[id];const runs=id==='boost'||id==='run';if(runs&&(g.pressed.includes(AT.l3)||['boost','run'].includes(Q.begun?.id)))Q.went=id;if(Q.fresh.length<16&&(g.gear||!runs))Q.fresh.push(id)}
      if(g.out)Q.outAt=game.law().time
      if(g.lock&&!reins()){const near=hypot(...gap(f.x,game.rival().x))<8000;Q.locked=near&&!Q.locked;if(Q===first)game.face(near);say(!near?'Nobody near':Q.locked?`Locked on ${game.foe()}`:'Lock off',1.2)}
      // An open hand's reach and reason come straight from the fight's law (will.mjs / arena.mjs), never a timer.
      Q.reachAt=-9
      if((g.asked.includes('beam')||g.asked.includes('windup'))&&alone(f)&&!f.seam&&!f.draw&&!game.takes().includes('beam')&&f.charge>=game.price('beam'))say('Nobody to aim at. Hold right on the D-pad to fight',2.2)
      for(const id of ['pull','push','reach'])if(later.includes(id)&&g.asked.includes(id))say(`${move(id).name} ${LATER}`,2.4)
      Q.pressed=[...g.asked];g.asked=g.asked.filter(id=>!QUIET.includes(id)) // done, or answered by the fight itself. Whoever counts what came of a press has nothing to count here
      if(g.asked.includes('give')&&!game.friend())say('Nobody here to give light to yet.',2)
    }
    const f=game.law().f[me()];Q.buzz.hold(Q.using&&(Q!==first||game.mine())&&!held()?f.draw?(f.bank?.35+.65*min(1,f.bank.extra/BRIM):.35*min(1,max(0,f.draw.age)/.6)):f.seam&&g.lean?.5:f.gather?.12+.38*min(1,f.charge/FULL):null:null,Q.gp,now())
    paintBar();const live=Q.pads.live;if(page==='sheet'&&g.any){light(built.sheet,live);for(const r of built.sheet.querySelectorAll('[data-row]')){const n=r.dataset.row;r.classList.toggle('on',n==='ls'||n==='rs'?hypot(live.axes[n==='ls'?0:2],live.axes[n==='ls'?1:3])>.4:live.b[+n])}}
  }
  // One player, for whoever draws a picture for them: whose body, which device, their hints and their lock. Only to be read, but `bar` may be put anywhere.
  const view=q=>Object.freeze({n:q.n,get body(){return q===first?game.me():q.body},get name(){return game.named(this.body)},get device(){return as(q,()=>q.using?q.kind:game.touch?'touch':'keys')},get lost(){return q.lost},get locked(){return as(q,lockedOn)},
    get hints(){return (q.hints??[]).map(h=>({word:h.word,html:as(q,()=>drawn(h))}))},get second(){return !!q.last?.force},bar:q.bar,mark:id=>as(q,()=>mark(id)),get asked(){return q.pressed??[]},get powers(){return q.three},as:fn=>as(q,fn),get look(){return q.last?[...q.last.look]:[0,0]},get zoom(){return q.last?.zoom??0}})
  return {
    get held(){return held()},get page(){return page},get calling(){return called.text},get using(){return first.using},get checking(){return checking},get check(){return check},get buzz(){return first.buzz},get soon(){return soon},get asked(){return first.pressed??[]},get locked(){return first.locked},mark:id=>as(first,()=>mark(id)),names:NAMES,
    // Everybody with a whole controller or the keys at this screen, by number. player(2) is null while nobody is.
    get players(){return everybody().map(q=>q.n)},player(n){const q=everybody().find(q=>q.n===n);return q?view(q):null},
    // The speed of practice, for whoever teaches in it. `pace` is how fast the fight goes now, `goal` where it is going. `start` and `stop` are for a practice outside the check.
    clock:{get on(){return clock.on},get pace(){return clock.pace},get goal(){return clock.goal},faster(){clock.faster()},slower(){clock.slower()},start(){asked=true;clock.run(true)},stop(){asked=false}},
    open:(n,o)=>open(n,o),close,get volume(){return volume},
    // What a blow really weighed, in joules, from whoever knows it better than the fight's own word: `padroom.weigh=e=>joules`, or null for "take the fight's".
    get weigh(){return weigh},set weigh(fn){weigh=typeof fn==='function'?fn:null},
    // What is in the first player's hands now: a controller's own name, or '' for the keys.
    inHands(id){if(Q!==first)return;Q.using=!!id;Q.kind=brand(id);if(Q.using){build();if(Q.began<0)Q.began=game.time()}if(real())doc.body.classList.toggle('pad',Q.using);if(!Q.using){Q.lost=false;Q.mineAt=-1;Q.buzz.rest(Q.gp);Q.told=null}},
    // ---- everybody else at this screen. play.mjs lends them its hands (`lend`) and asks these.
    takes:makeTaker(),get lost(){return first.lost},as,sits:i=>seats.list.some(q=>q.at===i),
    // Before anybody's buttons are read: who dropped out, who is back, who went home.
    roll(all,own){
      const {came,left}=seats.roll(all,{own,first:first.lost})
      for(const q of came){q.gp=all[q.at];q.back=true;q.pads.over(page!==null,false,AIR)}
      for(const q of left){q.buzz.rest(q.gp);q.bar?.remove?.()}if(left.length)bars()
      for(const q of seats.list)if(q.lost&&q.gp){q.buzz.rest(q.gp);q.gp=null}
    },
    // After the door let people in: everybody who sits here with a controller of their own. The press that brought them is not a move.
    here(all,own){
      const met=seats.meet(all,own);for(const q of met){const fresh=person(q.n,makePad());fresh.pads.read([all[q.at]],false);const {n,who,at,lost}=q;Object.assign(q,fresh,{n,who,at,lost,using:true,kind:brand(all[at].id),began:game.time()});dress(q)}
      if(met.length){build();bars()}return seats.list
    },
    // One of them, once a picture, with their own controller read into `g`.
    other(q,g,all){
      Q.last=g;straight(g);Q.pressed=g.asked;Q.gp=all[q.at];g.force=!!g.wheel;Q.kind=brand(all[q.at]?.id??'');Q.pads.owned(game.takes());if(g.chat&&!game.speak?.())say('The chat is typed for the first player here. Walk up to somebody and you can talk to them',2.6);g.chat=false;g.wish=false;g.swap=0
      if(!q.back)pagesTick(g);q.back=false;around(g);Q.pads.over(page!==null,false,stand())
    },
    // Once a picture, before anything else reads `g`. all: what the browser lists.
    tick(g,all,dt){
      const at=game.law().time,went=(at-lawAt)/dt;lawAt=at;for(const q of [first,...seats.list])q.pads.pace=went>=0?Math.max(.05,went):1 // the fight's own clock says how fast it goes, whoever slowed it
      Q.last=g;straight(g);Q.pressed=g.asked;const live=pads.live;g.force=!!g.wheel;const back=Q.lost&&g.any;if(live){Q.gp=all[live.index];if(Q.using){if(back)Q.lost=false;if(!Q.lost)Q.mineAt=live.index}} // back: the press that says "here I am" says nothing else
      if(Q.using&&Q.mineAt>=0&&!all[Q.mineAt]?.connected){Q.mineAt=-1;Q.buzz.rest(Q.gp);Q.gp=null;Q.lost=game.inside()&&!checking}
      if(checking&&!check&&real()&&game.ready()){build();check=makeCheckPage({game,pads,buzz:Q.buzz,clock,soon,open,close,page:()=>page??(game.talking()?'chat':null)});game.open()}
      clock.run(asked||check?.part==='moves'||check?.part==='free');clock.tick(dt);if(!built&&game.law().climb&&real())build();call(dt)
      pads.owned(game.takes());if(check){if(check.part==='parts')g.chat=false;if(page)pagesTick(g);else check.tick(g,all,dt);pads.over(check.walking||page!==null,false,game.inside()?stand():AIR);if(!game.inside())return}
      else if(game.inside()){if(!back)pagesTick(g);gone()}
      around(g);if(game.inside()&&!check)pads.over(page!==null,Q.using&&game.talking(),stand())
    },
    // Hands become a move: what only a controller asks for. Every job goes along under its own name (README, "Jobs"): `jobs` began since the
    // last step of the law, `on` are down now. What the law does not know by name yet is done here with what it does know.
    turn(out){
      if(Q===first&&check?.gives())out.full=true // practice gives you every power. It is not remembered
      const g=Q.last,began=Q.fresh;Q.fresh=[];if(!g||page||check?.walking){Q.opened=false;return out}
      const f=game.law().f[me()],o=game.rival(),now_=game.law().time,own=game.takes();out.jobs=began;out.on=[...g.on];
      // An airborne Circle can arrive as Dive before the grab is drawn.
      // Bind its held state to the existing escape job only during a hostile grip.
      if(f.heldBy?.some(i=>game.law().f[i]?.hold?.to===f.i&&game.law().f[i].side!==f.side)){
        const escape=k=>k==='drop'||k==='dodge'?'out':k
        out.jobs=began.map(escape);out.on=out.on.map(escape)
      }if(Q!==first)out.auto=gearsOf(Q.n)
      // What began last, whoever asked for it: a controller says it by name, keys and fingers by what they want of the body.
      const wants=Q.using?g.on:asksOf(out),new_=(Q.using?[...Q.went?[Q.went]:[],...began]:wants.filter(id=>!Q.was.includes(id))).filter(id=>!ASIDE.includes(id)).at(-1);Q.was=wants;Q.went=null;if(new_)Q.begun={id:new_,from:Q.using?Q.by[new_]:null,at:now_}
      // Kept down, the blast pours: the next one leaves as soon as the law can take it, for as long as you hold it and have the light.
      // The big beam does the same until another part has it (`windup`). While you are too empty for one, L2, which is still down, goes on filling you.
      if(g.windup&&!own.includes('windup')&&!f.draw&&f.charge<game.price('beam')&&g.on.includes('charge')&&!g.own)out.gather=true
      if(g.reach&&!g.own&&fills(f.charge,g.on.includes('charge')))out.gather=true // the long hand with nothing behind it: the light goes on coming in
      if(g.pour&&!out.power&&!own.includes(g.windup?'windup':'beam')&&!f.pour&&!f.draw&&!f.seam&&!f.act&&!f.step&&!f.hold&&f.down<=0&&game.law().phase==='fight'&&f.charge>=game.price('beam'))out.power='beam'
      if(Q.callAt>0){const arms=game.arms(),k=arms&&since(Q.callAt)<COMES&&!f.hold?brings(f,arms):-1;if(k<0)Q.callAt=-9;else if(!out.guard&&!out.grab)out.call=k}
      carry(out,g,began,f,now_);if(Q.opened){Q.opened=false;out.let=true;out.stroke=null}if(g.pull)out.pull=true;if(g.push)out.push=true
      if(Q.again)Q.again=false;else if(Q.woke>now_){if(f.down>0)out.wake=true;else Q.woke=-1} // one step without it between two presses, so each of them counts
      if(out.stroke&&wound(out.stroke))out.will=true
      if(began.includes('dodge')&&f.onFoot===true&&!own.includes('dodge'))out.guard=true // on foot a guard with a lean is a side step
      // Out of a beating: awake at once, a guard for the first moment, and away as hard as you can for as long as you hold it. A grip gives way to that.
      if((since(Q.outAt)<.3||g.on.includes('out'))&&!own.includes('out')){if(f.down>0)out.wake=true;const d=gap(o.x,f.x),l=hypot(...d)||1;out.move=d.map(v=>v/l);out.boost=true;out.guard=f.down>0&&f.down<.35||since(Q.outAt)<.12}
      if(g.chase&&!own.includes('chase')){const d=gap(f.x,o.x),l=hypot(...d)||1;out.move=l>4?d.map(v=>v/l):[0,1,0];out.boost=l>9}
      return out
    },
    // What happened, as it is shown and heard: this is when you feel it.
    hear(events){for(const q of everybody())as(q,()=>{const i=me();for(const e of events)if(e.by===i&&(e.type==='hit'&&e.shape==='up'||e.type==='launch'))Q.sentAt=game.law().time;if(Q.using&&!held())Q.buzz.hear(events,i,Q.gp,now(),weigh,game.law().f.length===2)})},
    // One step of the law, before anybody has seen it.
    saw(s){check?.saw(s,now())},
  }
  function pagesTick(g){
    if(page==='note'){if(built.note.gone){if(g.menu)without()}else if(g.pressed.length||g.nav.length)close();return}
    if(page){
      const w=built.walks[page];if(g.sheet||g.menu){close();return}
      for(const n of g.nav){if(!page)return;if(n==='back'){close();return}if(n==='pick'){w.press();continue}if(n==='rub'||n==='space')continue
        const at=w.at;if((n==='west'||n==='east')&&at?.turn){at.turn(n==='east'?1:-1);continue}w.go(n)}
      return
    }
    if(g.sheet){open('sheet');return}if(g.menu){centred='';open('menu',{at:'button'});return}
    if(g.wish)wish();if(g.swap)swap(g.swap)
    if(Q===first&&Q.using&&game.talking()&&g.nav.length&&build()){const w=built.walks.chat;for(const n of g.nav){if(n==='back'){w.off();game.talk(false);return}if(n==='rub')built.keys.lastChild.click();else if(n==='space')built.keys.lastChild.previousSibling.click();else if(n==='pick')w.press();else w.go(n)}}
  }
}

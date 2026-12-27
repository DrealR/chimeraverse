// You talk to people, and they do what a menu did. ask.mjs decides. This page only carries it: what you type, press, tap or say goes in, and what they do for you comes out.
//
// Rule: beside somebody the talk button is theirs. Everywhere else it is the chat, as before, and a line that begins with / is for the game wherever you stand.
// Rule: whoever holds a controller needs no keyboard. Three buttons are the three lines over that head, and while they stand there the same buttons neither strike nor jump. The press that chose a line belongs to the talk until the button is up again: held on, it would load the legs.
// Rule: nobody goes on a journey because somebody else said so. With two who play, both have to want it.
import {brand,label,say as named} from '../padmap.mjs'
import {makeHold,speech} from './hold.mjs'
import {hear as understand,GO} from './words.mjs'
const JOBS=['quick','heavy','jump'],BUTTONS=[2,3,0],OFF=[...JOBS,'wind','rise','dodge'],REST=.45,ALONE=.6,AGREE=30 // s the buttons still belong to the talk, s a digit stands alone before it is a pick, s a wish to travel together stays
const CSS=`body.peopled #free .row{display:none}
body.glass.glass:not(.alone):is(.talk) #chat.asks{inset:auto auto calc(var(--keys,0px) + max(112px,17vh,var(--over,0px))) 50%;width:min(460px,88vw);height:auto;padding:0;display:block;transform:translateX(-50%);background:none;box-shadow:none;border-radius:0;overflow:visible}
#chat.asks>:not(#talk){display:none!important}body.glass.glass:not(.alone) #chat.asks #talk{margin:0;padding:2px 4px 2px 12px;border-radius:0;background:none;box-shadow:0 1px 0 #ffd98a99;outline:none}
#chat.asks #line{font:400 20px/1.3 var(--place,Georgia,serif);text-align:center;text-shadow:0 1px 3px #000e,0 0 12px #000b}#chat.asks #line::placeholder{color:#fff6e6b8}#chat.asks #talk button{display:none}
body.glass.glass.asking:is(.talk) #util{right:14px}@media(pointer:coarse){#chat.asks #talk button{display:block;background:none;color:#ffd98a;min-height:44px}#chat.asks #line{text-align:left}}`
// folks: the street (page.mjs). desk: where wishes go (desk.mjs). glass: the chat over the picture. log(name,text): the history of the chat, which says nothing in the picture.
// game: what this file may ask the game for. me(), pad(by) the controller of a body or '', touch, time(), on() can one talk now, players(), who, here(), world(), sisters, fly(world,by), shared(), apart(), talk(on), say(text,s), note(text)
export function makeAskPage({folks,desk,glass,log,game,doc=globalThis.document,page=globalThis,posts=()=>globalThis.chimeraPosts??null,Speech=speech(page)}){
  const get=id=>doc.getElementById(id),chat=()=>get('chat'),line=()=>get('line'),css=doc.createElement('style');css.textContent=CSS;doc.head?.append(css)
  let typed=-1,digit=null,shut=-9,looked=-9,armed='',finger=false,swallow=false,pads=-1,trip=null;const todo=[],quiet=[],until=[] // quiet: s. until: that button is still down
  const S=()=>folks.life?.S,Q=()=>game.on()&&folks.on&&S()?.people.length?folks.life.ask??null:null,place=(e,text)=>{if(e&&e.placeholder!==text)e.placeholder=text}
  const idle=()=>{const c=S()?.chats[typed];return c?'Tell '+(Q()?.name?.(c)??'someone'):''}
  function tell(q){const p=posts(),alone=!game.shared();q.know({who:[...game.who],play:game.players(),world:game.world(),worlds:3,sisters:game.sisters??[],board:!!desk?.board?.(),homes:alone&&p?.homes?p.homes.map(h=>({id:h.id,name:h.name})):[],post:alone&&!!p?.open,home:p?.home?.world?.id??null,apart:game.apart(),alone:alone&&game.players().length<2})}
  const dress=on=>{const c=chat();if(on&&c?.style.setProperty){const r=get('acts')?.getBoundingClientRect?.(),h=page.innerHeight??0;c.style.setProperty('--over',game.touch&&r?.height>1&&r.top>h/2?`${Math.round(h-r.top+10)}px`:'0px')} // above the buttons on glass, however many rows they have
    c?.classList.toggle('asks',on);doc.body.classList.toggle('asking',on);const l=line();if(l){l.dataset.usual??=l.placeholder;place(l,on?idle():l.dataset.usual)}}
  const leave=()=>{typed=-1;digit=null;shut=game.time();const l=line();if(l)l.value='';glass.talk(false)}
  // A home is a world of somebody's posts. It is there at once, and it takes everybody who plays at this screen along, so everybody says so first.
  function home(id,name,by){
    const now=game.time(),all=game.players();if(trip?.id!==id||now-trip.t>AGREE)trip={id,t:now,by:[]};if(!trip.by.includes(by))trip.by.push(by)
    const open=all.filter(i=>!trip.by.includes(i));if(open.length){game.say(`To ${name}, when ${open.map(i=>game.who[i]).join(' and ')} ${open.length>1?'want':'wants'} it too. Say it to somebody here`,4);return}
    trip=null;Promise.resolve(posts()?.go(id)).then(r=>{if(r?.says)game.note(r.says)})
  }
  // What came back from them.
  function answer(by,r,said=r?.said){
    if(!r)return false;if(said)log('',said);if(r.line)log(r.name,r.line);const d=r.do
    if(d?.fight)(todo[by]??={}).dare=true;if(d?.stop)(todo[by]??={}).quit=true
    if(r.wish)Promise.resolve(desk?.wish(r.wish.id,r.wish.words)??'lost').then(w=>{if(w==='here')game.note('It is kept in this browser only. Nobody else can read it from here.');else if(w!=='home')game.note('This browser keeps nothing, so it is not kept.')})
    if(!S()?.chats[by]&&typed===by)leave();else if(typed===by)place(line(),idle())
    if(d?.go!==undefined)game.fly(d.go,by);if(d?.home)home(d.home,r.line.split('.')[0],by);if(d?.post)posts()?.open()
    return true
  }
  const pick=(by,k)=>{const q=Q();if(!q||!S().chats[by])return false;tell(q);return answer(by,q.pick(by,k))}
  const say=(by,text)=>{const q=Q();if(!q)return false;tell(q);return answer(by,q.hear(by,text),text)}
  const hold=makeHold({Speech,page,lang:()=>page.navigator?.language||'en-US',heard:text=>{say(pads>=0?pads:typed>=0?typed:game.me(),text)},
    show:(state,text)=>{if(typed>=0){const l=line();place(l,state==='listen'?text||'I hear you':state==='type'?'Type it here':idle())}else if(state==='listen')game.say(text||'Speak now',1.6)}})
  const api={
    // The talk button. True: it was for somebody who stands here.
    takes(on){
      const by=game.me(),q=Q();if(!on){if(typed>=0){q?.close(typed);typed=-1;digit=null;shut=game.time()}return false}
      if(q&&S().chats[by]){q.close(by);if(typed===by)leave();return true}
      if(q)tell(q);const c=q?.open(by);if(!c){dress(false);return false}
      if(c.line)log(c.name,c.line);if(game.pad(by))return true
      if(typed>=0&&typed!==by)q.close(typed);typed=by;digit=null;dress(true);doc.body.classList.remove('alone');glass.talk(true);if(game.touch)line()?.blur();return true
    },
    toLine(){api.takes(false);Q()?.close(game.me());dress(false)},
    // A line somebody sent. True: it was said to a person, and not to the game.
    heard(text){const t=String(text).trim(),by=typed>=0?typed:game.me();if(!t||t[0]==='/'||!Q())return false;digit=null;return S().chats[by]&&/^[1-3]$/.test(t)?pick(by,+t-1):say(by,t)},
    // One of the three lines was tapped.
    pick,
    // Your hands on the way to the fight. go: what the open world makes of them (free.mjs).
    hands(o,go){
      const i=game.me(),q=Q(),id=game.pad(i),now=game.time(),names=Array.isArray(o.jobs)?o.jobs:[];let mine=!!q&&!!id&&!!S().chats[i]
      if(mine){const k=JOBS.findIndex(j=>names.includes(j));if(names.includes('dodge')){q.close(i);quiet[i]=now+REST;until[i]=true}else if(k>=0){pick(i,k);quiet[i]=now+REST;until[i]=true}}
      if(until[i]&&!(quiet[i]>now)&&!(id&&o.on?.some(j=>OFF.includes(j))))until[i]=false
      if(id&&q){const down=!!o.on?.includes('chat');if(down&&pads<0&&S().chats[i]){pads=i;hold.press(now)}else if(!down&&pads===i){hold.lift();pads=-1}}
      if(mine||id&&(quiet[i]>now||until[i])){o.jobs=names.filter(j=>!OFF.includes(j));if(o.on)o.on=o.on.filter(j=>!OFF.includes(j));o.stroke=null;if(o.move?.[1]>0)o.move=[o.move[0],0,o.move[2]]}
      o=go(o);const w=todo[i];todo[i]=null
      if(w?.dare)o.dare=true;else if(o.dare&&q&&!game.shared()){tell(q);if(!q.dare(i))delete o.dare} // the button asks the same question as the words
      if(w?.quit)o.quit=true;return o
    },
    // Once in each picture.
    step(){
      const now=game.time(),q=Q();doc.body.classList.toggle('peopled',!!q);if(!q){if(typed>=0)leave();if(hold.down)hold.drop();pads=-1;return}
      if(typed>=0&&(!glass.open||!S().chats[typed])){q.close(typed);if(glass.open)leave();else{typed=-1;shut=now}}
      if(typed<0&&!glass.open&&shut>=0&&now-shut>.4){shut=-9;dress(false)}
      if(finger!==false&&hold.down&&typed<0&&now-finger>=.3){game.talk(true);if(typed<0){hold.drop();finger=false;swallow=true}} // a finger that stays opens the talk too, and then it listens
      if(hold.down&&armed&&typed<0)hold.drop();hold.step(now)
      const l=line(),v=typed>=0?String(l?.value??'').trim():'';if(!/^[1-3]$/.test(v))digit=null;else if(digit?.v!==v)digit={v,t:now};else if(now-digit.t>ALONE){l.value='';digit=null;pick(typed,+v-1)}
      if(now-looked>.25||now<looked){looked=now;tell(q);const b=get('talkto'),t=!glass.open&&q.near(game.me(),6.5)?'Talk':'Chat';if(b&&b.textContent!==t)b.textContent=t}
    },
    // For the picture: what the talk button is called for each body, and what the three lines are called.
    hints:{touch:!!game.touch,press2:by=>{const id=game.pad(by);return id?named('chat',brand(id)):by===game.me()?game.touch?'Talk':'T':null},signs:by=>{const id=game.pad(by),k=id?brand(id):null;return k?BUTTONS.map(b=>label(b,k)):game.touch?['','','']:['1','2','3']}},
    get typed(){return typed},hold,
  }
  // The talk key kept down means speaking. Its repeats are no letters.
  page.addEventListener?.('keydown',e=>{const talk=e.code==='KeyT'||e.code==='Enter';if(e.repeat&&armed&&e.code===armed){e.preventDefault();e.stopImmediatePropagation?.();return}if(!talk||e.repeat||e.metaKey||e.ctrlKey||e.altKey||/^(INPUT|TEXTAREA|BUTTON)$/.test(e.target?.tagName??'')||!Q())return;armed=e.code;hold.press(game.time())},true)
  page.addEventListener?.('keyup',e=>{if(armed&&e.code===armed){armed='';hold.lift()}},true);page.addEventListener?.('blur',()=>{armed='';finger=false;hold.drop()})
  const b=get('talkto');b?.addEventListener('pointerdown',()=>{swallow=false;if(Q()){finger=game.time();hold.press(finger)}});for(const t of ['pointerup','pointercancel'])page.addEventListener?.(t,()=>{if(finger===false)return;finger=false;swallow=hold.lift()})
  b?.addEventListener('click',e=>{if(swallow){swallow=false;e.stopImmediatePropagation?.()}},true)
  folks.picked=pick;folks.calls=()=>game.talk(true);return api
}

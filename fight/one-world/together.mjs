// Two people, two computers, one world: what each of them sees. One button, "Another computer", and one small sheet over the game.
//
//   makeTogether({ours,doc,bar,place})      place: the address bar, {href,hash,clear()}
//
// The link of the host (host.mjs) opens the game here with the sheet up. One press on Go in, and that is all: whoever is in first has the
// world, the other one comes in. A link can also be pasted. Rule: nothing calls anywhere before that press. The link is taken out of the
// address bar at once and never shown, because the screen may be on a stream. Nothing of the other side is ever put on the page: of their
// version only the date, written new here.
import {makeDoor} from './door.page.mjs'
import {readLink,version} from './door.mjs'
const TEXT={
  start:'Play in one world with somebody at another computer in this house. Whoever starts the host gets a link. Paste it here.',
  asked:'This link opens one world for two computers in this house. Go in?',
  going:'Looking for the door…',
  step:'You are first. Step into the game, then your world opens.',
  first:'Your world is open. Now the other one opens the same link at their computer.',
  second:'You go in as soon as their world is ready…',
  on:'You are in one world, on two computers.',
  slow:'The Wi-Fi is holding its breath. The world here waits a moment…',
  left:'They have left. Your world goes on. If they open the link again, they come back in.',
  nobody:'Nobody answers at that door. Is the host still running, are both of you on the same Wi-Fi, and is it the newest link?',
  lost:'The Wi-Fi did not come back. You are in your own world again. Open the link once more to go back in.',
  closed:'The host has shut the door. You are in your own world again.',
  odd:'That is not a link of ours. Copy the whole line the host shows.'
}
const STYLE='#together{position:fixed;left:50%;bottom:92px;transform:translateX(-50%);z-index:60;box-sizing:border-box;width:min(440px,calc(100vw - 24px));padding:16px 18px;border-radius:18px;background:rgba(12,14,26,.92);color:#f4f1ff;font:16px/1.45 system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.45)}#together[hidden]{display:none}#together p{margin:0 0 12px}#together form{display:flex;gap:8px;flex-wrap:wrap}#together input{font:inherit;flex:1 1 160px;min-width:0;padding:8px 12px;border-radius:12px;border:0;background:rgba(244,241,255,.12);color:inherit}#together input[hidden]{display:none}#together button{font:inherit;padding:8px 14px;border-radius:12px;border:0;background:#f4f1ff;color:#14152a;cursor:pointer}#together button.quiet{background:transparent;color:inherit;box-shadow:inset 0 0 0 1px rgba(244,241,255,.4)}'
// Which build this page is: from the address, when a server puts it there, or from VERSION.txt beside the game.
export async function built(href,get=globalThis.fetch){
  const m=/\/b\/([\dz-]{20})\//.exec(href);if(m&&version(m[1]))return m[1]
  try{const r=await get(new URL('../VERSION.txt',href.split('#')[0]));return r.ok?version((await r.text()).slice(0,200).split('\n')[0].trim()):''}catch{return ''}
}
// game: which build this page is, read once when it opens. The folder may get a newer one while this page still plays the older.
export function makeTogether({ours,doc=globalThis.document,bar,place,game=null,wake=()=>{},make=makeDoor,every=(f,ms)=>setInterval(f,ms),stop=clearInterval}){
  if(!ours.birth)return null
  game??=built(place.href)
  let at='shut',said='',link=null,door=null,watch=0,first=false,was=false,tries=0,turnOf=0
  const el=(tag,text,f,cls)=>{const b=doc.createElement(tag);if(text)b.textContent=text;if(f){b.type='button';b.addEventListener('click',f)}if(cls)b.className=cls;return b}
  const style=el('style',STYLE),sheet=el('div'),words=el('p'),row=el('form'),field=el('input'),button=el('button','Another computer',()=>{if(at==='shut')show('start');else sheet.hidden=!sheet.hidden})
  sheet.id='together';sheet.hidden=true;button.id='togetherButton';button.title='One world with somebody at another computer in this house';words.setAttribute('role','status')
  field.type='password';field.autocomplete='off';field.placeholder='The link';field.setAttribute('aria-label','The link of the host') // dots, because the screen may be on a stream
  row.addEventListener('submit',e=>{e.preventDefault();if(at==='start')paste()});for(const k of ['keydown','keyup','keypress'])sheet.addEventListener(k,e=>e.stopPropagation()) // what is typed here is not a move
  sheet.append(words,row);doc.body.append(style,sheet);bar?.append(button)
  const tell=t=>{said=t;words.textContent=t}
  const BUTTONS={start:[['Go in',paste],['Close',shut,1]],asked:[['Go in',go],['Not now',shut,1]],going:[['Stop',shut,1]],first:[['Fine',hide],['Stop',shut,1]],second:[['Stop',shut,1]],on:[['Fine',hide],['Leave',shut,1]]}
  function show(to,text=null){at=to;tell(text??TEXT[to]);field.hidden=to!=='start';row.replaceChildren(field,...BUTTONS[to].map(([name,f,quiet])=>el('button',name,()=>{wake();f()},quiet?'quiet':'')));sheet.hidden=false}
  function hide(){sheet.hidden=true}
  // Out of the shared world, and nothing stays open.
  function rest(){stop(watch);watch=0;turnOf++;was=false;const d=door;door=null;if(d){if(ours.on)ours.leave();ours.through();d.close()}}
  function shut(){rest();at='shut';field.value='';sheet.hidden=true}
  function paste(){const l=readLink(field.value);field.value='';if(!l){tell(TEXT.odd);return}link=l;go()}
  async function go(){
    show('going');const who=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>(v%36).toString(36)).join(''),made=await game;if(at!=='going')return
    if(ours.on)ours.leave();const mine=++turnOf;door=make({...link,who,birth:ours.birth,game:made,say:(what,m)=>{if(mine===turnOf)queueMicrotask(()=>{if(mine===turnOf)SAY[what]?.(m)})}})
  }
  const SAY={
    seat(m){first=m.first;was=false;if(!ours.through(()=>door?.way()??null)){rest();show('start','One moment, then once more.');return}show(first?'first':'second',first?TEXT.step:null);tries=0;turn();watch=every(turn,300)},
    came(){},left(){if(at!=='on'&&at!=='second')return;const quiet=sheet.hidden;first=true;show('first',at==='on'?TEXT.left:null);sheet.hidden=quiet},slow(){tell(TEXT.slow);sheet.hidden=false},back(){tell(TEXT[at]);if(at==='on')hide()},
    other(m){tell(m.text);sheet.hidden=false},sorry(m){rest();show('start',m.text)},gone(m){rest();show('start',TEXT[m.why]??TEXT.lost)}
  }
  // The one who was first opens their world, the other one asks to come in, again and again until it is ready. Whoever steps out of the world shuts the door behind them.
  function turn(){
    if(!door)return
    if(ours.on){if(!was&&at==='first')tell(TEXT.first);was=true;if(at==='second'||at==='first'&&door.other()&&ours.peer.line().length>1){show('on');hide()}return}
    if(was){shut();return}
    if(tries++%12===0)first?ours.share(true):ours.join(true)
  }
  // The link of the host, out of the address bar and into the sheet.
  function read(){const h=place?.hash??'';if(!/[#&]together=/.test(h))return;place.clear();if(at!=='shut'&&at!=='start'&&at!=='asked')return;link=readLink(h);if(link)show('asked');else show('start',TEXT.odd)}
  read()
  return {button,sheet,field,read,get at(){return at},get said(){return said},get door(){return door},press(name){const b=BUTTONS[at]?.find(q=>q[0]===name);if(!b)throw new Error('No '+name+' at '+at);return b[1]()},close:shut}
}

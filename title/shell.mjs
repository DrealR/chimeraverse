import {field} from '../extras/local.mjs'
import {makeWalk,anyWord,PACES} from './one.mjs'
import {CITY,placeOf,makeDoor} from './enter.mjs'
const $=id=>document.getElementById(id),games=await(await fetch('title/games.json')).json()
const paces=['quick','calm','slow','very slow'],now=()=>performance.now()
const kept=()=>{try{return JSON.parse(localStorage.getItem('ways'))||{}}catch{return{}}} // private windows refuse storage; the defaults still work
const ways={one:false,aloud:false,pace:1,big:false,still:matchMedia('(prefers-reduced-motion:reduce)').matches,...kept()}
const practice=document.documentElement.hasAttribute('data-practice'),crowd=games.find(g=>g.how==='crowd'),city={...games.find(g=>g.how==='fight'),name:'Chimeraverse',at:CITY}
// Behind the door is the city. On a practice page it is the one game that page is about, and it opens when you press.
const behind=practice?{...crowd,line:'Build 11 · Fast Light World Free POV & Boost, Anime Knockback, Light Coherence & Time Lens.'}:city
const door=makeDoor();let playing=null,lit=-1,walk=makeWalk({count:1,pace:PACES[ways.pace]}),loaded=false
const keep=()=>{try{localStorage.setItem('ways',JSON.stringify(ways))}catch{/* nothing to save into */}}
const speak=t=>{$('live').textContent=t;if(ways.aloud&&'speechSynthesis' in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t))}}
const opened=()=>!$('sheet').hidden
const doors=()=>opened()?[...$('sheet').querySelectorAll('button,summary')].filter(b=>!b.hidden):[$('enter'),$('options')]
const list=()=>[...(playing?$('moves').children:doors())]
const arrival=f=>{try{return f?.contentWindow?.chimeraArrive??null}catch{return null}}

function show(){
  document.documentElement.classList.toggle('big',ways.big);document.body.classList.toggle('easy',ways.one);$('say').hidden=playing?.how==='fight'&&!ways.one
  for(const k of ['one','aloud','big','still'])$(k).setAttribute('aria-pressed',ways[k])
  $('pace').textContent='Pace: '+paces[ways.pace];$('pace').hidden=!ways.one
  $('tip').textContent=ways.one?'Press any key, tap anywhere, or press any controller button to pick the lit one.':'Tip: hold any key for three seconds to play with one button.'
  // A fight has a pause page of its own, with every way out on it. The bar is for the other games, and for one button.
  $('bar').hidden=!playing||playing.how==='fight'&&!ways.one;$('home').textContent=playing&&playing!==behind?'Back to the city':'Home'
  $('shield').hidden=!(playing&&ways.one);walk.speed(PACES[ways.pace]);walk.list(list().length,now());light(-1);foot();sky()
}
function foot(){document.documentElement.style.setProperty('--foot',(playing?$('bar').offsetHeight:0)+'px')}
// The frame with the world in it. It is there before you press, and the same frame is the game afterwards: nothing is loaded a second time.
function sky(){
  if(playing)return;let f=$('sky')
  if(!f){f=document.createElement('iframe');f.id='sky';f.tabIndex=-1;f.title='The city, from above';f.setAttribute('aria-hidden','true');f.allow='gamepad; fullscreen; autoplay';document.body.prepend(f)}
  if(f.getAttribute('src')||practice&&!door.wants)return
  loaded=false;f.onload=()=>{loaded=true;if(playing)moved()};f.src=behind.at
}
function light(i){
  if(i===lit)return
  lit=i;list().forEach((b,k)=>b.classList.toggle('lit',ways.one&&k===i))
  if(ways.one&&i>=0){const b=list()[i];speak(b.id==='one'?'Turn one button off':b.textContent)}
}
function options(on){for(const b of list())b.classList.remove('lit');$('sheet').hidden=!on;$('options').setAttribute('aria-expanded',on);walk.list(list().length,now());lit=-1;(on?$('sheet').querySelector('button'):$('options')).focus()}

// ------------------------------------------------------------- in, and out again
// by: the controller that was pressed, or null for a key, a mouse or a finger.
export function enter(by=null){
  if(playing||door.wants)return
  down=null;door.press(by);$('sheet').hidden=true;$('enter').textContent='Opening…';sky();tick(0) // at once if the world is there, so that the sound may begin with your press
}
function tick(dt){
  if(!playing){const f=$('sky'),a=arrival(f);if(a)a.calm=ways.still;f?.classList.toggle('on',!!(a?.ready||a?.off));if(door.tick({dt,ready:loaded&&(practice||a?.ready||a?.off)})==='down')goDown(f,a);return}
  const a=arrival($('game'));if(a&&!a.off&&a.phase==='wait'&&a.ready&&door.phase!=='down'){a.calm=ways.still;a.start(null)} // the city was loaded again by itself
  if(door.tick({done:!a||a.off||a.phase==='done'})==='in'){$('title').hidden=$('shade').hidden=true;listen()}
}
function goDown(f,a){
  $('game').remove();f.id='game';f.title='Chimeraverse';f.removeAttribute('tabindex');f.removeAttribute('aria-hidden')
  document.body.classList.add('in');settle(behind);f.contentWindow?.focus();speak(behind.name);if(a){a.calm=ways.still;a.start(door.by)}
}
function settle(g){
  playing=g;$('moves').replaceChildren(...g.moves.map(m=>{const b=document.createElement('button');b.type='button';b.textContent=m.word;b.onclick=()=>make(m);return b}))
  $('text').placeholder=g.type;show()
}
// The game went to another place by itself: from its pause page, or because somebody chose who to be.
function moved(){
  let g=null;try{g=placeOf($('game').contentWindow.location.href,games,behind)}catch{/* a page we may not look into */}
  if(!g)return;const same=g===playing;settle(g);if(!same)speak(g.name);if(door.phase==='in'){listen();if(!ways.one)$('game').contentWindow.focus()}
}
// From the city you come back up here. From anywhere else you come back to the city.
function home(){
  const back=playing&&playing!==behind;entry.round();$('text').value=''
  // Discard the browsing context before hiding the surface. Otherwise its
  // final animation frame sees a zero-pixel camera and its onload fires again.
  const old=$('game'),empty=document.createElement('iframe');empty.id='game';empty.title='The game';empty.hidden=true;old.onload=null;old.replaceWith(empty)
  playing=null;door.up();document.body.classList.remove('in');$('title').hidden=$('shade').hidden=false;$('enter').textContent='Enter Chimeraverse'
  show();$('enter').focus();if(back)enter()
}
// A move reaches each game by the door that game already has.
export function make(m){
  const w=$('game').contentWindow,i=playing.moves.indexOf(m),b=$('moves').children[i]
  if(b){b.classList.add('took');setTimeout(()=>b.classList.remove('took'),260)}
  if(playing.how==='fight'){if(!w.chimera?.door?.inside)w.chimera?.open?.();return w.chimera?.send?.(m.do)}
  if(playing.how==='crowd')return direct(w,m.do.slice(2))
  tap(w,m.do,m.hold)
}
const entry=field($('text'))
function direct(w,text){
  const ok=w.CHIMERA_CROWD?.control?.(text),el=$('text')
  if(ok===undefined){el.setCustomValidity('The match is opening. Your move is still here.');el.reportValidity();setTimeout(()=>el.setCustomValidity(''),900)}else el.setCustomValidity('')
  return ok
}
$('say').onsubmit=e=>{
  e.preventDefault();const t=$('text').value.trim(),w=$('game').contentWindow;if(!t)return
  if(playing.how==='crowd'){entry.sent(direct(w,t));return}
  $('text').value=''
  if(playing.how==='fight'){if(!w.chimera?.door?.inside)w.chimera?.open?.();w.chimera?.send?.(t);return}
  const side=/^\s*([12])\b\s*(.*)$/.exec(t),words=playing.moves.map(m=>m.word),m=playing.moves[anyWord(side?side[2]||'strike':t,words)]
  if(m)make(m)
}
function take(){const i=walk.take(now());if(i===null)return;lit=-1;light(i);list()[i]?.click()}
let down=null
const typing=e=>/^(INPUT|TEXTAREA)$/.test(e.target?.tagName)
function onKey(e){
  if(e.metaKey||e.ctrlKey||e.altKey||typing(e))return
  if(playing&&e.code==='Escape'&&!ways.one){if(playing.how!=='fight')home();return} // a fight opens its own pause page
  if(ways.one){if(!e.repeat){e.preventDefault();take()}return}
  if(playing)return
  if(!e.repeat)down={code:e.code,at:now()}
  if(e.code==='Escape'&&opened()){options(false);return}
  if(/^Arrow(Up|Down|Left|Right)$/.test(e.code)){const l=doors(),i=l.indexOf(document.activeElement),on=/Down|Right/.test(e.code);l[(i+(on?1:l.length-1)+l.length)%l.length].focus();e.preventDefault();return}
  if(/^(Enter|NumpadEnter|Space)$/.test(e.code)&&!e.repeat&&!opened()&&!e.target?.closest?.('button,summary')){e.preventDefault();enter()} // on a button the browser presses it
}
// Keys pressed inside a game's own frame. With one button on, the press picks a move and goes no further.
function listen(){
  const w=$('game').contentWindow;if(w.heardHere)return
  if(playing?.how==='crowd'){
    w.addEventListener('settle-round',()=>entry.round())
    w.addEventListener('settle-seat',()=>{
      if(w!==$('game').contentWindow||playing?.how!=='crowd')return
      entry.round()
      $('text').placeholder=w.CHIMERA_CROWD?.presence?.().counts.localControlledSeats?'Try run stop flying':playing.type
    })
  }
  try{w.addEventListener('keydown',e=>{if(!e.isTrusted)return;if(ways.one&&!typing(e))e.stopImmediatePropagation();onKey(e)},true);w.heardHere=true}catch(e){console.error('This game cannot hear the one button',e);return}
  if(playing.how==='crowd'){const s=w.document.createElement('style');s.textContent='#say{display:none!important}';w.document.head.append(s)} // our words box is already there
  if(playing.how!=='fight'||!ways.one)return
  // The fight has its own words box. One is enough, so with one button on, ours stays and that one folds away.
  w.chimera?.open?.()
  const wait=setInterval(()=>{if($('game').contentWindow!==w||playing?.how!=='fight'){clearInterval(wait);return}if(!w.chimera?.door?.inside)return;clearInterval(wait);if(!w.document.body.classList.contains('alone'))tap(w,'KeyH')},250)
}
function tap(w,code,hold=120){const k=t=>w.dispatchEvent(new w.KeyboardEvent(t,{code,key:code,bubbles:true}));k('keydown');setTimeout(()=>k('keyup'),hold)}
addEventListener('keydown',onKey);addEventListener('keyup',()=>down=null);addEventListener('blur',()=>down=null);addEventListener('resize',foot)
$('shield').onpointerdown=e=>{e.preventDefault();take()}
// Anywhere on the picture is the button. While Options is open, beside it means: close it.
addEventListener('pointerdown',e=>{if(ways.one&&!playing&&!e.target.closest('button,summary'))take()})
addEventListener('click',e=>{if(playing||ways.one||e.target.closest('button,summary,#sheet'))return;if(opened())options(false);else enter()})
$('enter').onclick=()=>enter();$('options').onclick=()=>options(!opened());$('shut').onclick=()=>options(false)
$('home').onclick=home
for(const k of ['one','aloud','big','still'])$(k).onclick=()=>{ways[k]=!ways[k];keep();show();if(k==='one')speak(ways.one?'One button is on. Press anything to pick.':'One button is off.')}
$('pace').onclick=()=>{ways.pace=(ways.pace+1)%PACES.length;keep();show()}
let held=false,last=now()
function frame(){
  const t=now(),dt=Math.min(.1,(t-last)/1000);last=t;tick(dt)
  if(ways.one&&!document.hidden&&!(document.activeElement===$('text')))light(walk.step(t))
  if(down&&t-down.at>3000){down=null;$('one').click()}
  const any=ways.one&&[...navigator.getGamepads?.()||[]].some(p=>p?.buttons.some(b=>b.pressed));if(any&&!held)take();held=any
  requestAnimationFrame(frame)
}
show();requestAnimationFrame(frame);$('enter').focus()

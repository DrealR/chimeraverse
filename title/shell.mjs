import {makeWalk,anyWord,PACES} from './one.mjs'
const $=id=>document.getElementById(id),games=await(await fetch('title/games.json')).json()
const paces=['quick','calm','slow','very slow'],now=()=>performance.now()
const kept=()=>{try{return JSON.parse(localStorage.getItem('ways'))||{}}catch{return{}}} // private windows refuse storage; the defaults still work
const ways={one:false,aloud:false,pace:1,big:false,still:matchMedia('(prefers-reduced-motion:reduce)').matches,...kept()}
let playing=null,lit=-1,walk=makeWalk({count:1,pace:PACES[ways.pace]})
const keep=()=>{try{localStorage.setItem('ways',JSON.stringify(ways))}catch{/* nothing to save into */}}
const speak=t=>{$('live').textContent=t;if(ways.aloud&&'speechSynthesis' in window){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t))}}
const doors=()=>[...$('games').children]
const list=()=>[...(playing?$('moves').children:[...doors(),...(ways.one?[$('one')]:[])])]

for(const g of games){
  const b=document.createElement('button'),n=document.createElement('b'),l=document.createElement('span')
  n.textContent=g.name;l.textContent=g.line;b.append(n,l);b.onclick=()=>open(g);$('games').append(b)
}
function show(){
  document.documentElement.classList.toggle('big',ways.big);document.body.classList.toggle('easy',ways.one);$('say').hidden=playing?.how==='fight'&&!ways.one
  for(const k of ['one','aloud','big','still'])$(k).setAttribute('aria-pressed',ways[k])
  $('pace').textContent='Pace: '+paces[ways.pace];$('pace').hidden=!ways.one
  $('tip').textContent=ways.one?'Press any key, tap anywhere, or press any controller button to pick the lit one.':'Tip: hold any key for three seconds to play with one button.'
  $('shield').hidden=!(playing&&ways.one);walk.speed(PACES[ways.pace]);walk.list(list().length,now());light(-1);foot();sky()
}
function foot(){document.documentElement.style.setProperty('--foot',(playing?$('bar').offsetHeight:0)+'px')}
function sky(){
  const want=!playing&&!ways.still&&games.find(g=>g.how==='crowd'),f=$('sky')
  if(!want){f.classList.remove('on');if(f.getAttribute('src'))f.removeAttribute('src');return}
  if(f.getAttribute('src'))return
  f.onload=()=>{const d=f.contentDocument;if(!d?.getElementById('view'))return;const s=d.createElement('style');s.textContent='body>*:not(canvas):not(script){display:none!important}';d.head.append(s);setTimeout(()=>f.classList.add('on'),700)}
  f.src=want.at
}
function light(i){
  if(i===lit)return
  lit=i;list().forEach((b,k)=>b.classList.toggle('lit',ways.one&&k===i))
  if(ways.one&&i>=0){const b=list()[i];speak(b.querySelector('b')?.textContent||(b.id==='one'?'Turn one button off':b.textContent))}
}
function open(g){
  playing=g;$('title').hidden=$('shade').hidden=true;$('game').hidden=$('bar').hidden=false
  $('moves').replaceChildren(...g.moves.map(m=>{const b=document.createElement('button');b.type='button';b.textContent=m.word;b.onclick=()=>make(m);return b}))
  $('text').placeholder=g.type;$('game').onload=()=>{listen();if(!ways.one)$('game').contentWindow.focus()};$('game').src=g.at;show();speak(g.name)
}
function home(){
  // Discard the browsing context before hiding the surface. Otherwise its
  // final animation frame sees a zero-pixel camera and its onload fires again.
  const old=$('game'),empty=document.createElement('iframe')
  for(const k of ['id','title','allow'])if(old.hasAttribute(k))empty.setAttribute(k,old.getAttribute(k))
  empty.hidden=true
  old.onload=null
  old.replaceWith(empty)
  playing=null
  $('bar').hidden=true;$('title').hidden=$('shade').hidden=false
  show();$('games').children[0].focus()
}
// A move reaches each game by the door that game already has.
export function make(m){
  const w=$('game').contentWindow,i=playing.moves.indexOf(m),b=$('moves').children[i]
  if(b){b.classList.add('took');setTimeout(()=>b.classList.remove('took'),260)}
  if(playing.how==='fight'){if(!w.chimera?.door?.inside)w.chimera?.open?.();return w.chimera?.send?.(m.do)}
  if(playing.how==='crowd')return w.CHIMERA_CROWD?.say?.('here',m.do)
  tap(w,m.do,m.hold)
}
$('say').onsubmit=e=>{
  e.preventDefault();const t=$('text').value.trim(),w=$('game').contentWindow;$('text').value='';if(!t)return
  if(playing.how==='fight'){if(!w.chimera?.door?.inside)w.chimera?.open?.();w.chimera?.send?.(t);return}
  const side=/^\s*([12])\b\s*(.*)$/.exec(t),words=playing.moves.map(m=>m.word),m=playing.moves[anyWord(side?side[2]||'strike':t,words)]
  if(playing.how==='crowd')w.CHIMERA_CROWD?.say?.('here',(side?.[1]||'1')+' '+m.do.slice(2));else make(m)
}
function take(){const i=walk.take(now());if(i===null)return;lit=-1;light(i);list()[i]?.click()}
let down=null
const typing=e=>/^(INPUT|TEXTAREA)$/.test(e.target?.tagName)
function onKey(e){
  if(e.metaKey||e.ctrlKey||e.altKey||typing(e))return
  if(playing&&e.code==='Escape'&&!ways.one){home();return}
  if(ways.one){if(!e.repeat){e.preventDefault();take()}return}
  if(!playing&&!e.repeat)down={code:e.code,at:now()}
  if(!playing&&/^Arrow(Up|Down)$/.test(e.code)){const l=doors(),i=l.indexOf(document.activeElement);l[(i+(e.code==='ArrowDown'?1:l.length-1)+l.length)%l.length].focus();e.preventDefault()}
}
// Keys pressed inside a game's own frame. With one button on, the press picks a move and goes no further.
function listen(){
  const w=$('game').contentWindow
  try{w.addEventListener('keydown',e=>{if(!e.isTrusted)return;if(ways.one&&!typing(e))e.stopImmediatePropagation();onKey(e)},true)}catch(e){console.error('This game cannot hear the one button',e);return}
  if(playing.how==='crowd'){const s=w.document.createElement('style');s.textContent='#say{display:none!important}';w.document.head.append(s)} // our words box is already there
  if(playing.how!=='fight'||!ways.one)return
  // The fight has its own words box. One is enough, so with one button on, ours stays and that one folds away.
  w.chimera?.open?.()
  const wait=setInterval(()=>{if($('game').contentWindow!==w||playing?.how!=='fight'){clearInterval(wait);return}if(!w.chimera?.door?.inside)return;clearInterval(wait);if(!w.document.body.classList.contains('alone'))tap(w,'KeyH')},250)
}
function tap(w,code,hold=120){const k=t=>w.dispatchEvent(new w.KeyboardEvent(t,{code,key:code,bubbles:true}));k('keydown');setTimeout(()=>k('keyup'),hold)}
addEventListener('keydown',onKey);addEventListener('keyup',()=>down=null);addEventListener('blur',()=>down=null);addEventListener('resize',foot)
$('shield').onpointerdown=e=>{e.preventDefault();take()}
$('title').addEventListener('pointerdown',e=>{if(ways.one&&!e.target.closest('button'))take()})
$('home').onclick=home
for(const k of ['one','aloud','big','still'])$(k).onclick=()=>{ways[k]=!ways[k];keep();if(k==='still')$('sky').removeAttribute('src');show();if(k==='one')speak(ways.one?'One button is on. Press anything to pick.':'One button is off.')}
$('pace').onclick=()=>{ways.pace=(ways.pace+1)%PACES.length;keep();show()}
let held=false
function frame(){
  const t=now()
  if(ways.one&&!document.hidden&&!(document.activeElement===$('text')))light(walk.step(t))
  if(down&&t-down.at>3000){down=null;$('one').click()}
  const any=ways.one&&[...navigator.getGamepads?.()||[]].some(p=>p?.buttons.some(b=>b.pressed));if(any&&!held)take();held=any
  requestAnimationFrame(frame)
}
show();requestAnimationFrame(frame);if(!ways.one)$('games').children[0].focus()

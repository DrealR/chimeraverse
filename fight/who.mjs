// Choose who you are, and who you will meet. The names and the buttons work before the picture has come, and without it.
import {FOLK,PICK as EVERY,RESTING,lightOf,address,css,shownAs as shown,read} from './folk.mjs'
import {OWNS} from './own.mjs'
import {turned,held} from './pick.mjs'
const $=id=>document.getElementById(id),{PI,min,max,exp,abs}=Math,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,phone=matchMedia('(pointer: coarse)').matches&&min(screen.width,screen.height)<600
const asked=new URLSearchParams(location.search)
// Three pages in one: 0 who you are, 1 who you meet, 2 which of the bigger fights.
// Chai, Mei and Ra watch for now, so nobody can be picked who would have to hit them.
const known=k=>EVERY.includes(k),WAYS={side:{name:'Side by side against the Wizard'},ten:{name:'Everybody, each for themselves'}},LIST=Object.keys(WAYS);let step=0,way=0,only=asked.has('watch'),pick=[known(asked.get('you'))?asked.get('you'):'reemy',known(asked.get('rival'))?asked.get('rival'):'wizard']
let spin=0,drag=null,push=0,left=false
const chips=EVERY.map(k=>{const b=document.createElement('button'),i=document.createElement('i');b.type='button';i.style.setProperty('--dot',css(k));b.append(i,FOLK[k].name);b.dataset.who=k;b.onclick=()=>choose(k);return b});$('names').append(...chips)
const paths=LIST.map((k,i)=>{const b=document.createElement('button');b.type='button';b.textContent=WAYS[k].name;b.onclick=()=>{way=i;paint()};return b});$('ways').append(...paths)
const no=k=>step===1&&k===pick[0]
function choose(k){if(step===2||no(k)||left)return;if(pick[step]!==k){pick=pick.map((v,i)=>i===step?k:v);push=calm?0:1}paint();near()}
function to(n){step=n;if(n===1&&pick[1]===pick[0])pick=[pick[0],pick[0]==='wizard'?'reemy':'wizard'];paint();near()}
function next(d){if(step===2){way=turned(way,d,LIST.length);paint();return}let i=EVERY.indexOf(pick[step]);do i=turned(i,d,EVERY.length);while(no(EVERY[i]));choose(EVERY[i])}
function yes(){if(step===0){to(1);return}go(step===2?{you:pick[0],way:LIST[way],watch:only}:{you:pick[0],rival:pick[1]})}
function watch(){only=!only;paint()}
function go(what){if(left)return;left=true;location.href=address(what)}
const HOW={keys:['← → to look, Enter to choose, F for a bigger fight','← → to look, Enter to fight, Esc to go back','← → to look, Enter to fight, W to only watch, Esc to go back'],
  xbox:['← → to look, A to choose, Y for a bigger fight','← → to look, A to fight, B to go back','← → to look, A to fight, Y to only watch, B to go back'],
  ps:['← → to look, ✕ to choose, △ for a bigger fight','← → to look, ✕ to fight, ○ to go back','← → to look, ✕ to fight, △ to only watch, ○ to go back']};let pad='keys'
// Which of the bigger fights: what it is called, who is in it, and whether you fight or only look.
function fights(){
  const k=pick[0],t=read(`?${address({you:k,way:LIST[way]}).split('?')[1]}`,phone,{rest:RESTING}).team,b=document.createElement('b');document.documentElement.style.setProperty('--light',css(k));$('ask').textContent='Which fight?';$('name').textContent=shown(k)
  $('line').textContent=t.place.replace(', each for themselves','. Each for themselves')+'.';b.textContent=only?'You only watch. ':`You are ${shown(k).replace('The ','the ')}. `;$('move').replaceChildren(b,only?'Take over whenever you like.':'Change to any of the others whenever you like.')
  $('yes').textContent=only?'Watch':'Fight';$('only').setAttribute('aria-pressed',only);for(const [i,p] of paths.entries())p.setAttribute('aria-pressed',i===way);$('said').textContent=`Which fight? ${WAYS[LIST[way]].name}. ${b.textContent}`
}
function paint(){
  $('back').hidden=!step;$('names').hidden=step===2;$('ways').hidden=$('only').hidden=step!==2;$('all').hidden=step!==0;$('how').textContent=HOW[pad][step];if(step===2){fights();return}
  const k=pick[step],o=OWNS[k];document.documentElement.style.setProperty('--light',css(k));$('ask').textContent=step?'Who will you meet?':'Who are you?';$('name').textContent=shown(k);$('line').textContent=`“${FOLK[k].line}”`
  const b=document.createElement('b');b.textContent=o?o.name+'. ':'A blade of light. ';$('move').replaceChildren(b,o?step?o.beat:o.tells:'And every way there is to use it.');$('yes').textContent=step?`Fight ${shown(k).replace('The ','the ')}`:`Be ${shown(k).replace('The ','the ')}`
  for(const c of chips){c.setAttribute('aria-pressed',c.dataset.who===k);c.disabled=no(c.dataset.who)}$('said').textContent=`${$('ask').textContent} ${shown(k)}. ${FOLK[k].line}`
}
$('yes').onclick=yes;$('back').onclick=()=>to(0);$('all').onclick=()=>to(2);$('only').onclick=watch
addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return;const d={ArrowRight:1,KeyD:1,ArrowDown:1,ArrowLeft:-1,KeyA:-1,ArrowUp:-1}[e.code]
  if(d){e.preventDefault();next(d)}else if(e.code==='Escape'||e.code==='Backspace'){if(step){e.preventDefault();to(0)}}else if(e.code==='KeyF'&&!e.repeat){if(!step)to(2)}else if(e.code==='KeyW'&&!e.repeat){if(step===2)watch()}
  else if((e.code==='Enter'||e.code==='Space')&&!e.repeat&&!(e.target instanceof HTMLButtonElement)){e.preventDefault();yes()}
})
const sky=$('sky');sky.addEventListener('pointerdown',e=>{drag={x:e.clientX,id:e.pointerId};try{sky.setPointerCapture(e.pointerId)}catch{}});sky.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;spin+=(e.clientX-drag.x)*.011;drag.x=e.clientX});for(const t of ['pointerup','pointercancel'])sky.addEventListener(t,()=>{drag=null})
addEventListener('pageshow',()=>{left=false}) // back from the fight
// A controller: the arrows or the left stick look, cross chooses, circle goes back, triangle is a bigger fight, the right stick turns them.
const memory={};function pads(dt,now){
  let list=[];try{list=[...(navigator.getGamepads?.()??[])]}catch{}
  for(const g of list){if(!g?.connected)continue;const m=memory[g.index]??={},a=held(m,g,now)
    if(a.turn)next(a.turn);if(a.yes)yes();if(a.back&&step)to(0);if(a.family){if(!step)to(2);else if(step===2)watch()}spin+=a.look*dt*2.4;if(a.any)document.documentElement.dataset.pad='1'
    if(a.any){pad=/xbox|xinput|045e/i.test(g.id)?'xbox':'ps';$('how').textContent=HOW[pad][step]}}
}
paint();$('yes').focus({preventScroll:true})
// ---- the picture. Only who is on the screen is made, and the two you could turn to next are grown on another thread.
const frame=()=>new Promise(r=>document.hidden?setTimeout(r):requestAnimationFrame(r));let stage=null
function near(){if(!stage||step===2)return;const i=EVERY.indexOf(pick[step]);for(const d of [1,-1])stage.view.flesh.bodies.ask(EVERY[turned(i,d,EVERY.length)],2)}
const began=performance.now(),ease=[0,0,0];let last=0
const loop=t=>{
  requestAnimationFrame(loop);const dt=min(.05,max(0,(t-last)/1000));last=t;pads(dt,t);if(!stage||left)return
  const wide=innerWidth/innerHeight,two=step===1,k=1-exp(-dt*(calm?60:5));ease[0]+=((two?1:0)-ease[0])*k;push*=exp(-dt*5);if(!drag&&!calm)spin+=dt*.42
  const u=ease[0],gap=wide>1?2.5:1.55,turn=PI+(calm&&!spin?.45:0),who=[{kind:pick[0],x:[-gap*u*-1,0,0],turn:turn+(two?.0-.55:spin)}]
  if(two)who.push({kind:pick[1],x:[-gap,0,0],turn:turn+spin})
  const far=(wide>1?9.6:wide>.7?11.5:13.2)+u*(wide>1?1.2:4.2)+push*.9,down=wide>1?-1.05:-2.35-u*.9
  stage.draw(dt,{who,eye:[0,.35+down*.35,-far],look:[0,down,0],fov:.62,lamps:[{at:[-4.5,4.5,-6],power:170,color:[1,.88,.74]},{at:[5.5,2.5,3.5],power:210,color:lightOf(pick[step===1?1:0]).map(v=>v*.6)}]})
  globalThis.who.frames++;globalThis.who.ms+=((dt*1000)-globalThis.who.ms)*.05
}
globalThis.who={frames:0,ms:16.7,ready:0,get pick(){return [...pick]},get step(){return step},choose,yes,to}
requestAnimationFrame(loop)
try{const {makeStage}=await import('./standing.mjs');stage=await makeStage(sky,{phone,calm,turn:frame,most:2});globalThis.who.ready=performance.now()-began;globalThis.who.stage=stage;setTimeout(near,400)}
catch(e){console.warn('No picture:',e.message);sky.hidden=true}

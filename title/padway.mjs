// The door with a controller alone: any button goes in. The arrows and the stick reach Options, where the walker of the fight's own pages (fight/padwalk.mjs) takes over.
import {makeWalk} from '../fight/padwalk.mjs'
import {makePad} from '../fight/pad.mjs'
import {fresh} from './enter.mjs'
import {enter} from './shell.mjs'
const $=id=>document.getElementById(id),HOME=1 // s that Create and Options are held together to come home
const style=document.createElement('style');style.textContent='.padat{outline:3px solid #5fd3cf!important;outline-offset:3px}';document.head.append(style)
// A page may bring its own hands for the controller. Then this one keeps out of its way.
const quiet=()=>!!globalThis.frontDoor||$('one').getAttribute('aria-pressed')==='true',sheet=()=>$('sheet').hidden?null:$('sheet')
const pads=makePad(),walk=makeWalk(()=>sheet()??document.body),was=new Map();let last=performance.now(),held=0,playing=false
pads.over(true,false)
function tick(now){
  requestAnimationFrame(tick);const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now
  let all=[];try{all=[...(navigator.getGamepads?.()??[])]}catch{/* a page inside another page may not be allowed to ask */}
  const news=fresh(was,all),game=$('game'),inside=!!game&&!game.hidden // read in every picture: a button that is still down when you come back is no press
  if(inside){
    playing=true;const both=all.some(p=>p?.connected&&p.buttons?.[8]?.pressed&&p.buttons?.[9]?.pressed);held=both?held+dt:0
    if(held>=HOME){held=-1e9;$('home')?.click()}if(!both)held=0
    return
  }
  const g=pads.read(all,true,dt);if(playing){playing=false;walk.off();return}
  if(quiet())return
  const open=sheet();if(open){
    const y=pads.live?.axes[3]??0;if(Math.abs(y)>.2)open.scrollBy(0,y*16)
    for(const n of g.nav){if(n==='pick')walk.press();else if(n==='back')$('shut').click();else walk.go(n)}
    return
  }
  for(const n of g.nav)if(n!=='pick'&&n!=='back')walk.go(n)
  const press=news.find(n=>!n.way);if(!press)return
  if(press.button===0&&document.activeElement===$('options'))walk.to($('options')),$('options').click()
  else{walk.off();enter(press.pad)}
}
requestAnimationFrame(tick)

import {interchange} from '../two-homes/interchange.mjs'
import {stops,railway,clamp,fresh,readWorks} from './route.mjs'
import {platform,camera} from './platform.mjs'
import {style} from './line-style.mjs'

// This is a visit inside a local match. Leave a human seat and a saved
// reservation alone. Closing the map must never give a player to a bot.
export function makeLine({passage,sky,doc=globalThis.document,arena,getScene,pause,room=null,calm=false,phone=false}){
 const entry=doc?.getElementById?.('circuit-entry')
 if(!entry||!doc?.body?.append||!doc?.createElement||typeof doc.createElement('dialog')?.showModal!=='function')return null
 const rail=railway(),still=()=>calm||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
 let elapsed=0,preview=false,turn=0,drag=null,cut=true,counts=fresh(),aboard=null,people=0,first=true
 const add=(parent,name,cls='',text='')=>{
    const e=doc.createElement(name)
    if(cls)e.className=cls
    if(text)e.textContent=text
    parent.append(e);return e
 }
 const button=(parent,text,fn,cls='')=>{
    const b=add(parent,'button',cls,text);b.type='button'
    b.onclick=e=>{e.stopPropagation();fn()}
    return b
 }
 const press=(b,on)=>b.setAttribute('aria-pressed',String(on))
 add(doc.head,'style','',style)
 const ride=button(entry,'Ride the build train',open,'spark-ride')
 for(const type of ['pointerdown','mousedown','touchstart','keydown','keyup'])ride.addEventListener(type,e=>e.stopPropagation())
 const dlg=add(doc.body,'dialog');dlg.id='spark-line';dlg.setAttribute('aria-label','Spark City build train')
 const top=add(dlg,'div','rail-top')
 add(top,'span','rail-tag','Spark City · Build line')
 const back=button(top,'Back to city',leave)
 const sight=add(dlg,'div','rail-look')
 const prev=button(sight,'‹',()=>go(rail.index+2)),next=button(sight,'›',()=>go(rail.index+1))
 prev.setAttribute('aria-label','Previous stop');next.setAttribute('aria-label','Next stop')
 const floor=add(dlg,'div','rail-floor'),foot=add(floor,'div','rail-foot'),copy=add(foot,'div')
 const tally=add(copy,'span','tally'),name=add(copy,'h2'),job=add(copy,'p','job')
 copy.setAttribute('aria-live','polite');copy.setAttribute('aria-atomic','true')
 const actions=add(foot,'div','rail-actions')
 const plan=button(actions,'Preview',()=>{preview=!preview;write()})
 const meet=button(actions,'Join & build',()=>openRoom(false),'ride-main')
 const tv=button(actions,'Rooftop TV',()=>openRoom(true))
 const map=add(floor,'div','rail-map');map.setAttribute('role','group');map.setAttribute('aria-label','Train stops')
 const signs=stops.map((s,i)=>button(map,s.name,()=>go(i)))
 const dock=add(dlg,'div','rail-dock')
 button(dock,'← Train',backToLine,'rail-room-close')
 const info=add(dock,'span')
 dock.hidden=true;tv.hidden=!room
 const gate=interchange({go:passage,seed:sky,doc,add,button,dlg,top,sight,floor,arena,open,leave,inside:()=>!!aboard?.visible})
 function updateDock(){
   const s=stops[rail.index]
   info.textContent=s.name+' · '+counts[s.key]+' / 6'+(people?' · '+people+' here':'')
 }
 function write(){
   const s=stops[rail.index],n=counts[s.key]
   if(n===6)preview=false
   name.textContent=s.name
   back.textContent=(people?'Leave room · ':'Back to ')+(arena()?.active?'tournament':'city')
   tally.textContent=(preview?'Plan':people?people+' here':room&&aboard?'Your visit':room?'Join to build':'Local model')+' · '+n+' / 6 '+s.unit+'s'
   job.textContent=preview?'Preview of the finished project. No pieces added.':n===6?'All six pieces are in place. Visit the next stop.':s.goal
   for(let i=0;i<signs.length;i++)press(signs[i],rail.index===i)
   plan.textContent=preview?'Show progress':'See the plan';press(plan,preview);plan.hidden=n===6
   meet.textContent=room?(aboard?'Return to build':'Join & build'):n===6?'Start over':s.task
 }
 function go(i){rail.go(i%stops.length,still());preview=false;turn=0;write()}
 function open(){
   if(dlg.open||entry.hidden||ride.hidden||arena()?.seat>=0||arena()?.queued)return
   try{doc.exitPointerLock?.()}catch{}
   pause(true);cut=true;doc.body.classList.add('on-line')
   write();dlg.showModal();back.focus({preventScroll:true})
 }
 function leave(){
    if(!dlg.open||gate?.shut())return
    if(aboard?.visible){backToLine();return}
    aboard?.end();aboard=null
    if(room){counts=fresh();people=0}
    drag=null;preview=false;dlg.close();doc.body.classList.remove('on-line');pause(false)
    ride.focus({preventScroll:true})
 }
 function backToLine(){
    aboard?.hide();dock.hidden=true
    for(const el of [top,sight,floor])el.inert=false
    cut=true;preview=false;write();meet.focus({preventScroll:true})
 }
 function openRoom(tv){
    const s=stops[rail.index]
    if(!room){
      counts[s.key]=(counts[s.key]+1)%7;preview=false;write();return
    }
    if(!aboard)aboard=room({dlg,backToLine,change:(totals,n)=>{
       const trusted=readWorks(totals)
       if(!trusted)return
       counts=trusted;people=Number.isInteger(n)&&n>=1&&n<=8?n:0
       if(aboard?.visible)updateDock();else write()
    }})
    for(const el of [top,sight,floor])el.inert=true
    updateDock();dock.hidden=false;aboard.show(s.key,tv)
 }
 dlg.addEventListener('cancel',e=>{e.preventDefault();leave()})
 dlg.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.key==='Escape'){e.preventDefault();leave()}
   else if(!gate?.up&&!aboard?.visible&&['ArrowLeft','ArrowRight'].includes(e.key)){
     e.preventDefault();if(!e.repeat)go(rail.index+(e.key==='ArrowLeft'?2:1))
   }
 })
 for(const type of ['keyup','pointerdown','pointermove','pointerup','mousedown','wheel','touchstart'])dlg.addEventListener(type,e=>e.stopPropagation())
 sight.onpointerdown=e=>{
   if(e.target!==sight)return
   sight.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,turn}
 }
 sight.onpointermove=e=>{if(drag?.id===e.pointerId)turn=clamp(drag.turn+(e.clientX-drag.x)*.004,-.86,.54)}
 sight.onlostpointercapture=()=>{drag=null}
 function draw(dt){
   const a=arena()
   if(!dlg.open){
     ride.hidden=entry.hidden||a?.seat>=0||!!a?.queued
     if(first&&!ride.hidden){
        first=false
        const stop=new URLSearchParams(globalThis.location?.search)
        if(stop.has('commons')){
           open()
           if(dlg.open&&stop.has('homes'))gate?.show()
        }
     }
     if(!dlg.open)return false
   }
   if(aboard?.visible)return true
   const {view,base,grid}=getScene(),quiet=!!still()
   rail.tick(dt,quiet);elapsed+=dt
   const q=camera(rail.x,globalThis.innerWidth/globalThis.innerHeight,turn),eye=q.eye.map((v,i)=>v+base[i])
   view.begin()
   platform(view,{x:rail.x,time:elapsed,counts,preview:preview?rail.index:-1,still:quiet,small:phone})
   view.draw({...q,eye,base,grid,city:0,time:elapsed,air:elapsed,cut,calm:quiet,crisp:true,blur:0,
     lamps:[{at:[rail.x,48,4],power:48,color:[1,.82,.57]},{at:[rail.x,46,-3],power:24,color:[.22,1,.78]}]})
   cut=false
   return true
 }
 return {draw,get open(){return dlg.open}}
}

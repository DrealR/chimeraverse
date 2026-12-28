import {fronts,standing,whereNext,portray} from './fronts.mjs'
import {goods,inHand} from './parcels.mjs'
import {weather} from './weather.mjs'
import {lift} from './keeps.mjs'
// The little flight chart uses the pilot's actual map, gravity, allegiance
// and cargo. Reading the map never sets a destination or writes a save.
import {ports,dispatch,signal} from './atlas.mjs'
import {SOLO_LAUNCH_MIN} from './law.mjs'
export function clearance(me){
 if(!me)return 'Watching the pilots'
 if(me.state==='carried')return 'Set a course after you recover'
 if(me.state!=='up')return me.state==='aboard'?'Aboard a crew ship':'Wait for a lift'
 if(me.zone!=='planet'||me.launching)return 'Land before changing course'
 if(me.carryingBody>=0)return 'Bring the pilot home first'
 if(me.carry.metalKg||me.carry.stoneKg)return 'Bring your cargo home first'
 if(!me.kin.canFly)return 'Travel with a crew'
 return ''
}
const labels=['Spark','Reach','Cinder','Wells','Mothwake']
export function makeChart({base,root,add,button,show,say,attr,press,command,open,close,hail}){
 let s=null,tactics=false,lastPaint=-1,context=null
 const entry=button(base,'Worlds · T',()=>toggle(),'map-key')
 attr(entry,'aria-keyshortcuts','T')
 attr(entry,'aria-expanded',false)
 const pane=add(root,'section','flight-chart')
 pane.hidden=entry.hidden=true
 attr(pane,'aria-label','Flight chart')
 const head=add(pane,'div','map-row')
 add(head,'h2','','Flight chart')
 const view=button(head,'Fronts',()=>{
   tactics=!tactics;lastPaint=-1
   paint(s)
 },'map-view')
 press(view,false)
 button(head,'Close',()=>toggle(false))
 const lead=add(pane,'p','map-lead')
 const sky=add(pane,'div','map-sky')
 attr(sky,'aria-hidden',true)
 const scene=add(pane,'div','map-scene')
 scene.hidden=true
 const picture=add(scene,'canvas','map-canvas')
 attr(picture,'aria-hidden',true)
 const caption=add(scene,'div','map-cue')
 const deck=add(pane,'div','map-deck')
 const aim=i=>{
   if(!s||clearance(s.fighters[s.seat]))return
   const me=s.fighters[s.seat]
   if(inHand(goods(s),me.i)||i===me.planet||i!==-1&&(!s.planets[i]||s.planets[i].broken))return
   command('course',i)
   toggle(false)
 }
 const list=ports.map((p,i)=>({p,i})).sort((a,b)=>a.p.u-b.p.u).map(({p,i},k)=>{
   const lamp=add(sky,'span','map-orb')
   attr(lamp,'data-slot',i)
   add(lamp,'em','',labels[i]??p.name)
   const option=button(deck,'',()=>aim(i),'map-stop')
   attr(option,'data-slot',i)
   const coin=add(option,'i','map-coin')
   attr(coin,'aria-hidden',true)
   const text=add(option,'span')
   add(text,'b','',p.name)
   const find=add(text,'small','',p.treasure+' · '+p.mass+' kg')
   const edge=add(option,'span','map-read')
   const label=add(edge,'strong')
   const air=add(edge,'small','',p.danger)
   const numbers=add(edge,'span','map-counts')
   numbers.hidden=true
   const spark=add(numbers,'span'),reach=add(numbers,'span')
   return {option,label,i,lamp,p,find,air,numbers,spark,reach}
 })
 const tail=add(pane,'div','map-row map-bottom')
 const hint=add(tail,'span')
 const auto=button(tail,'Follow crew',()=>aim(-1))
 let caller=null
 const call=button(tail,'Call lantern',()=>{
   const me=s?.fighters[s.seat]
   if(!caller||!hail||pane.hidden||s.result||caller!==me||signal(s,me)!=='Call')return
   // Closing clears every held key. Only then queue the normal Grab tap.
   toggle(false)
   hail()
 },'map-hail')
 call.hidden=true
 function toggle(on=pane.hidden){
   if(on&&(!s?.stats.day?.routes||s.result))return
   if(on){open();lastPaint=-1}
   show(pane,on);attr(entry,'aria-expanded',on)
   if(on){paint(s);pane.scrollTop=0;head.lastChild?.focus?.({preventScroll:true})}
   else {caller=null;close();entry.blur?.()}
 }
 function paint(current){
   s=current
   const d=s.stats.day?.routes
   show(entry,!!d&&!s.result)
   if(!d||s.result){if(!pane.hidden)toggle(false);return}
   const f=s.fighters[s.seat],selected=f?d.aim[f.i]:-1
   if(pane.hidden)return
   const load=f&&inHand(goods(s),f.i)
   const wait=clearance(f)||(load?'Deliver or drop '+ports[load.origin].treasure.toLowerCase()+' first.':''),home=f?s.planets[f.side]:null
   if(!tactics)say(lead,f?f.name+'  ·  '+home.name+' crew  ·  '+(f.charge/1e6).toFixed(1)+' MJ':'Choose Play to set your own course.')
   press(view,tactics)
   show(scene,tactics);show(sky,!tactics)
   const front=tactics?fronts(s):null
   if(front){
     say(lead,f?'Born on '+front.worlds[front.birth].name+'  ·  With '+home.name:'Standing pilots on each world')
     say(caption,whereNext(front))
     const width=picture.clientWidth,height=picture.clientHeight
     if(width>0&&height>0){
       const scale=Math.min(2,globalThis.devicePixelRatio||1)
       const w=Math.round(width*scale),h=Math.round(height*scale)
       if(picture.width!==w||picture.height!==h){
         picture.width=w;picture.height=h;lastPaint=-1
       }
       if(lastPaint<0||s.time<lastPaint||s.time-lastPaint>=1/12){
         context??=picture.getContext?.('2d')
         if(context?.setTransform){
           context.setTransform(w/width,0,0,h/height,0,0)
           portray(context,front,width,height)
         }
         lastPaint=s.time
       }
     }
   }
   for(const {option,i,label,lamp,p,find,air,numbers,spark,reach} of list){
     const w=s.planets[i]
     show(option,!!w);show(lamp,!!w)
     if(!w)continue
     const here=f?.zone==='planet'&&f.planet===i&&(f.state==='up'||f.state==='down'),chosen=selected===i
     const state=w.broken?'Broken':here?'Here':chosen?'Set':w===home?'Home':''
     show(numbers,tactics);show(label,!tactics)
     if(!tactics)say(label,(state?state+' · ':'')+w.gravity.toFixed(2)+' g')
     const lot=d.haul?.lots[i],received=lot?(f?lot.bank[f.side]:lot.bank[0]+lot.bank[1]):0
     const team=lot?lift(lot,6):0
     if(!tactics)say(find,p.treasure+' · '+p.mass+' kg'+(team>1?' / '+team:'')+(received?' · '+received+' home':''))
     const now=weather(s,i)
     const warning=now?.warning?p.danger+' !':''
     let detail=''
     if(front){
       const site=front.worlds[i],down=site.down[0]+site.down[1]
       const event=standing(front,i)
       const point=state&&state!==event?state+' · ':''
       const lost=down?down+' down':''
       say(find,point+event)
       say(spark,'Spark '+site.up[0]);say(reach,'Reach '+site.up[1])
       say(air,warning||lost||w.gravity.toFixed(2)+' g')
       detail=' · '+event+' · Spark '+site.up[0]+' · Reach '+site.up[1]+(lost?' · '+lost:'')+(warning?' · '+warning:'')
     }else say(air,warning||(received?p.effect:p.danger))
     attr(lamp,'data-lit',here?'here':chosen?'set':'no')
     attr(option,'aria-label',(wait||here||w.broken?'':'Fly to ')+p.name+(state?' · '+state:'')+detail)
     press(option,chosen);option.disabled=!!(wait||here||w.broken)
   }
   show(auto,!wait&&selected>=0)
   const rescue=front?front.rescue:dispatch(s,f)
   caller=hail&&rescue?.state==='Call'?f:null
   show(call,!!caller)
   const guidance=front||rescue?.state==='Call'?rescue?.tip:rescue?.notice
   const ready=front?'Choose a world to set your course.':
     f?.charge<SOLO_LAUNCH_MIN?'Pick a world. Gather 32 MJ, then launch.':'Pick a world, then launch when ready.'
   say(hint,guidance||wait||ready)
 }
 return {paint,toggle,get up(){return !pane.hidden}}
}

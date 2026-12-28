// This adapter is enabled by the hosted edition only. Entering the train,
// viewing the plan and resuming a game never start a room or any media.
import {stops} from './route.mjs'
export function visitRoom({dlg,backToLine,change,win=window}){
 const frame=dlg.ownerDocument.createElement('iframe')
 const origin=win.location.origin
 let mounted=false,ready=false,ended=false,visit
 frame.title='The Two Wells · Spark City'
 frame.className='rail-room'
 frame.hidden=true
 frame.allow='fullscreen'
 function send(){
   if(!ended&&ready)frame.contentWindow?.postMessage(frame.hidden?{kind:'spark-suspend'}:visit,origin)
 }
 function receive(event){
   if(ended||!mounted||!frame.contentWindow||event.source!==frame.contentWindow||event.origin!==origin)return
   const msg=event.data
   if(!msg||typeof msg!=='object')return
   if(msg.kind==='spark-line-ready'){ready=true;send()}
   else if(ready&&msg.kind==='spark-progress')change(msg.totals,msg.people)
   else if(ready&&!frame.hidden&&msg.kind==='back-to-line')backToLine()
 }
 win.addEventListener('message',receive)
 return {
   get visible(){return !frame.hidden&&!ended},
   show(key,tv=false){
     if(ended||!stops.some(s=>s.key===key))return
     visit={kind:'spark-visit',key,tv:tv===true}
     frame.hidden=false
     if(!mounted){
       frame.src='/join?rail=1'
       mounted=true;dlg.append(frame)
     }
     send()
     frame.focus({preventScroll:true})
   },
   hide(){if(!ended&&!frame.hidden){frame.hidden=true;send()}},
   end(){
     if(ended)return
     ended=true;win.removeEventListener('message',receive)
     if(mounted)frame.remove()
   }
 }
}

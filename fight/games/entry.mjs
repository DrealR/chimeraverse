import {shelf} from './books/drawer.mjs'
// Mei keeps one way into the tournament. The page owns the seat.
// No network, clock, saved profile, camera, or separate game in this strip.
export function choices({field=false,active=false,open=false,seat=-1,round=0,me='',queued=false,over=false,out=false,edition='',world='',travel=false}={}){
 if(!active)return open?{line:'World Circuit · 30 fighters',main:'Enter tournament',act:'play',side:'Watch',second:'field'}:null
 if(!field)return null
 const where=(world||'World Circuit')+' · R'+round
 if(seat>=0)return {line:where+' · Playing as '+me,main:'Watch',act:'watch'}
 if(queued)return {line:'Reserved · R'+(round+1)+' as '+me,main:'Cancel spot',act:'cancel'}
 const next='Join round '+(round+1)
 return {line:where+(travel?' · In flight':over?' · Results':out?' · '+me+' is out':' · Watching'),
   ...(over||out||travel?{main:next,act:'reserve'}:{main:'Play as '+me,act:'join',side:next,second:'reserve'}),
   exit:'City'}
}
const css=`
#circuit-entry{position:fixed;z-index:14;top:max(148px,calc(env(safe-area-inset-top) + 134px));left:max(14px,env(safe-area-inset-left));display:grid;gap:6px;justify-items:start;color:#fff;pointer-events:none;font:600 13px/1.25 system-ui,sans-serif;max-width:calc(100vw - 26px)}
#circuit-entry[hidden],#circuit-entry [hidden],body:has(.padpage:not([hidden])) #circuit-entry{display:none!important}
#circuit-entry[data-place="city"]{top:max(148px,calc(env(safe-area-inset-top) + 120px))}
#circuit-entry span{font-size:12px;max-width:min(90vw,370px);text-overflow:ellipsis;white-space:nowrap;overflow:hidden;padding:5px 9px;background:#071522d9;border-left:3px solid #76ebd9;border-radius:2px 6px 6px 2px}
#circuit-entry div{display:flex;gap:5px;flex-wrap:wrap}
#circuit-entry button{appearance:none;margin:0;max-width:90vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:inherit;pointer-events:auto;cursor:pointer;touch-action:manipulation;color:#edfafc;border-radius:9px;background:#08182bee;border:1px solid #a4c9d666;padding:9px 12px;min-height:37px;box-shadow:0 2px 6px #0003}
#circuit-entry button:first-child{background:#a1f5df;color:#061c28;font-weight:750;border-color:#c4ffef}
#circuit-entry button:focus-visible,#circuit-entry button:hover{outline:2px solid white;outline-offset:2px}
#circuit-entry[data-place="playing"]{top:max(14px,env(safe-area-inset-top));gap:4px}
@media(max-width:560px){
 body:has(#circuit-entry[data-place="playing"]:not([hidden])) #field-edge:not(.shared){top:calc(46px + env(safe-area-inset-top))}
 body.in-games:has(#field-edge:not(.shared):not([hidden])):has(#circuit-entry[data-place="playing"]:not([hidden])) #games .g-now{top:calc(96px + env(safe-area-inset-top))}
 body.in-games:has(#field-edge:not(.shared):not([hidden])):has(#circuit-entry[data-place="playing"]:not([hidden])) #games .g-who{top:calc(136px + env(safe-area-inset-top))}
}
#circuit-entry[data-place="playing"] button{background:#08182bd9;color:white;padding:5px 9px;min-height:32px}
@media(max-width:790px),(max-height:500px){#circuit-entry{left:max(8px,env(safe-area-inset-left));gap:4px;top:max(54px,env(safe-area-inset-top));font-size:12px}
#circuit-entry[data-place="city"]{top:max(112px,env(safe-area-inset-top))}
#circuit-entry div{max-width:min(94vw,292px)}#circuit-entry button{padding:8px 9px;min-height:38px}#circuit-entry span{font-size:11px}
}

@media(max-width:790px),(max-height:500px){
 #circuit-entry[data-place="playing"]{top:max(6px,env(safe-area-inset-top));grid-template-columns:minmax(0,auto) auto;align-items:center;gap:5px}
 #circuit-entry[data-place="playing"] span{max-width:calc(100vw - 104px)}
 body.in-games:has(#circuit-entry[data-place="playing"]:not([hidden])) #games .g-now{top:max(44px,calc(env(safe-area-inset-top) + 39px));width:92vw;max-width:92vw}
 body.in-games:has(#circuit-entry[data-place="playing"]:not([hidden])) #games .g-who{top:max(85px,calc(env(safe-area-inset-top) + 79px))}
 body.in-games:has(#circuit-entry[data-place="playing"]:not([hidden])) #games .g-how{bottom:max(78px,calc(env(safe-area-inset-bottom) + 70px));width:min(84vw,440px);font-size:12px}
}


`
export function entry(take,doc=globalThis.document){
 if(!doc?.body||!doc.createElement)return ()=>{}
 const add=(tag,p)=>{const e=doc.createElement(tag);p.append(e);return e}
 add('style',doc.head??doc.body).textContent=css
 const root=add('section',doc.body)
 root.id='circuit-entry';root.hidden=true;root.setAttribute('aria-label','World Circuit tournament')
 const status=add('span',root),buttons=add('div',root)
 status.setAttribute('role','status')
 let last='',snapshot=null
 const button=key=>{
   const b=add('button',buttons);b.type='button';b.hidden=true
   for(const k of ['pointerdown','mousedown','touchstart','keydown','keyup'])b.addEventListener(k,e=>e.stopPropagation())
   b.onclick=e=>{
     e.stopPropagation();b.blur?.()
     const action=snapshot?.[key]
     if(b.hidden||root.hidden||!action)return
     if(!take(action)){last='';status.textContent='Finish this move or close the panel first.'}
   }
   return b
 }
 const a=button('act'),b=button('second'),x=button('leave')
 const books=shelf(doc,buttons,take,{homes:true})
 function write(btn,text){btn.hidden=!text;if(text&&btn.textContent!==text)btn.textContent=text}
 return state=>{
   const pick=choices(state)
   books(pick?state:null)
   if(!pick){root.hidden=true;last='';snapshot=null;return}
   const place=state.active?(state.seat>=0?'playing':'field'):'city'
   const sig=[place,pick.line,pick.act,pick.side,state.edition].join('|')
   if(last===sig)return
   last=sig;snapshot={...pick,leave:pick.exit?'leave':null}
   root.hidden=false;root.setAttribute('data-place',place)
   status.textContent=pick.line
   status.title=state.edition||''
   write(a,pick.main);write(b,pick.side);write(x,pick.exit)
 }
}

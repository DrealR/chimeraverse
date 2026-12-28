// Mei · a book on the actual field. The tournament owns the seat and clock.
// Chai · pull a moon out of the round. No spectator input leaves this window.
import {gallery} from './album.mjs'
import {face} from './woodcut.mjs'
import {moon,tide,stamp} from './loom.mjs'
import {carrying,giveMoon,phase,latest,progress,openBook,keepsake,archive,castList} from './company.mjs'
const css=`
#moon-cards{padding:8px;width:min(92vw,660px);max-height:95dvh;border:1px solid #6994aa;background:#081424;color:#f9f3e1;border-radius:16px;margin:auto;box-sizing:border-box;font:600 14px/1.4 system-ui,sans-serif;pointer-events:auto;overflow:auto;touch-action:pan-y}
#moon-cards::backdrop{background:#020812df}
#moon-cards:not([open]),#moon-cards [hidden]{display:none!important}
#moon-cards canvas{display:block;width:100%;height:auto}
#moon-cards p{font-size:13px;color:#b0d2e3;padding:2px 12px;margin:8px 0}
#moon-cards div{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;padding:7px}
#moon-cards button{background:#152c40;border:1px solid #75b1bc5c;cursor:pointer;pointer-events:auto;font:inherit;color:#fff4e2;border-radius:9px;padding:8px}
#moon-cards button:last-child{color:#0c1f26;background:#8fe6d8}
#story-book .head-picks{display:flex;flex-wrap:wrap;justify-content:end;gap:4px}
@media(max-width:565px){#story-book .head-picks button{padding:5px 7px;font-size:12px}#story-book .head-picks{flex-shrink:0}#story-book header small{font-size:9px}}

#circuit-entry #story-seat{border-color:#edc77d94;color:#ffdb8a;background:#161a2af2;font-weight:800}
#story-book{box-sizing:border-box;width:min(720px,96vw);max-width:none;max-height:min(92dvh,810px);margin:auto;padding:0;overflow:auto;border:1px solid #9ce1e55e;color:#fff8e8;background:radial-gradient(ellipse at 90% 4%,#153846,#081323 57%);border-radius:19px;box-shadow:0 32px 90px #0009;text-align:left;font:500 14px/1.35 system-ui,sans-serif;color-scheme:dark;overscroll-behavior:contain;touch-action:pan-y;pointer-events:auto}
#story-book::backdrop{background:#01091686}
#story-book:not([open]),#story-book [hidden]{display:none!important}
#story-book *{box-sizing:border-box}
#story-book header,#story-book footer{display:flex;align-items:center;justify-content:space-between;gap:10px}
#story-book header{padding:15px 21px;border-bottom:1px solid #7296a738;position:sticky;top:0;background:#0b1d2bed;z-index:1}
#story-book strong{font-size:20px;letter-spacing:-.02em}
#story-book small{color:#9edacb;font:750 11px/1.3 system-ui,sans-serif;letter-spacing:.115em;display:block;text-transform:uppercase}
#story-book button,#story-book a{font:inherit;padding:9px 12px;min-height:39px;color:#fff8e8;background:#152c40;border-radius:9px;border:1px solid #75b1bc5c;cursor:pointer;pointer-events:auto;text-decoration:none;touch-action:manipulation}
#story-book button:focus-visible,#story-book button:hover,#story-book a:hover,#story-book a:focus-visible{outline:2px solid #ffcf79;outline-offset:1px}
#story-book .cast{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));padding:15px 20px;gap:7px}
#story-book .mask{padding:6px 3px 8px;color:var(--ink);background:linear-gradient(165deg,#24365088,#061522aa);border:1px solid #6183a659;display:flex;align-items:center;flex-direction:column;font-weight:740;line-height:1.4}
#story-book .mask canvas{width:min(78px,13vh);max-width:86%;height:auto;aspect-ratio:1;display:block}
#story-book .mask em{font:550 11px/1.5 system-ui,sans-serif;color:#c8d5df}
#story-book .mask[aria-pressed=true]{border-color:var(--ink);box-shadow:inset 0 -3px var(--ink);background:#22384b}
#story-book .detail{padding:0 22px 16px}
#story-book h2,#story-book p{margin:0}
#story-book h2{font:bold 25px/1.25 Georgia,serif}
#story-book .source{font-size:12px;color:#c0d0dc;margin:2px 0 9px}
#story-book .moves{color:#97eddc;font-size:13px;margin:6px 0}
#story-book .links{display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-top:12px}
#story-book .go{background:#a1f5df;color:#071622;font-weight:810;border-color:#c4ffef}
#story-book .links [disabled]{opacity:.56;cursor:default}
#story-book .toy{display:grid;grid-template-columns:36% 64%;align-items:center;background:#050f1de6;padding:9px 20px 15px;gap:0;border-top:1px solid #75b1bc3b}
#story-book .toy button.fold{touch-action:none;min-width:0;width:100%;border:0;background:none;position:relative;margin:0;padding:0;color:#ffce75;font-size:12px;cursor:grab}
#story-book .toy canvas{display:block;width:100%;height:auto}
#story-book .quip{padding:8px 0 0 14px;min-width:0}
#story-book .quip b,#story-book .quip q{font:750 17px/1.23 system-ui,sans-serif;display:block;margin:3px 0;quotes:none}
#story-book .quip q{color:#ffcb6f}
#story-book .quip footer{font-size:12px;color:#abc4d2;margin-top:7px}
#story-book .quip footer button{padding:4px 9px;min-height:32px;flex-shrink:0}
#story-book .quip small{font-size:10px;letter-spacing:.09em}
#story-book .quiet{margin:0;padding:12px 22px 16px;background:#081a2a;color:#d4e6ed}
@media(max-width:565px){
 #story-book{width:97vw;max-height:96dvh;font-size:13px}
 #story-book header{padding:10px 12px}
 #story-book .cast{padding:8px;gap:4px}
 #story-book .mask{font-size:11px;overflow-wrap:anywhere}
 #story-book .mask canvas{max-width:64px;width:88%}
 #story-book .mask em{font-size:10px}
 #story-book .detail{padding:3px 12px 11px}
 #story-book .links>*{padding:8px}
 #story-book .toy{padding:8px}
 #story-book .quip b,#story-book .quip q{font-size:15px}
 #story-book .quip footer{font-size:11px}
 #story-book h2{font-size:21px}
}
@media(max-height:520px) and (min-width:566px){
 #story-book .cast{grid-template-columns:repeat(8,minmax(0,1fr));padding:9px;gap:4px}
 #story-book .mask{font-size:11px}
 #story-book header{padding:7px 14px}
}
#story-book .gifts{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:6px}
#story-book .gifts button{padding:5px 9px;min-height:32px;font-size:12px;color:#9aedda}
#story-book .gifts button:disabled{color:#b6cddd;background:#123239}
#story-book .gifts span{color:#a7c1d1;font-size:12px}
#story-book .mask b{font-size:clamp(9px,2.39vw,14px)}
#story-book .fold span{display:block}
@media(min-width:566px) and (max-height:812px){
 #story-book{max-height:96dvh}
 #story-book header{padding:8px 17px}
 #story-book .cast{padding:9px 18px;gap:5px}
 #story-book .mask{padding:2px 3px 4px}
 #story-book .mask canvas{width:min(64px,8.7vh)}
 #story-book .detail{padding:0 19px 10px}
 #story-book .source{margin:2px 0 5px}
 #story-book .links{margin-top:6px}
 #story-book .moves{margin:3px 0}
 #story-book .toy{padding:2px 19px 8px}
 #story-book .quip{padding:6px 0 0 14px}
}
@media(max-width:565px){
 #story-book .mask b{font-size:clamp(8px,2.35vw,12px);letter-spacing:-.02em}
 #story-book .mask{padding:3px 0}
 #story-book .mask em{font-size:clamp(8px,2.45vw,11px)}
 #story-book .toy{grid-template-columns:32% 68%}
 #story-book .gifts{gap:4px}
 #story-book .gifts button{font-size:11px;padding:4px 6px}
 #story-book .quip{padding:0 0 0 7px}
}
@media(max-height:520px) and (min-width:566px){
 #story-book .mask b{font-size:10px;line-height:1.15;overflow-wrap:anywhere}
 #story-book .mask em{font-size:9px}
}
`
const sentence=m=>m[0].toUpperCase()+m.slice(1)
const say=(el,t)=>{if(el.textContent!==t)el.textContent=t}
const stop=e=>e.stopPropagation()
export function shelf(doc,buttons,take,{homes=false}={}){
 // Minimal document shims have no modal or canvas. Keep the original entry there.
 if(!doc.defaultView?.HTMLDialogElement)return ()=>{}
 const add=(t,p,c='',word='')=>{const el=doc.createElement(t);if(c)el.className=c;if(word)el.textContent=word;p.append(el);return el}
 const act=(p,text,fn,cls='')=>{const b=add('button',p,cls,text);b.type='button';b.onclick=e=>{stop(e);fn()};return b}
 add('style',doc.head).textContent=css
 const ui=add('dialog',doc.body);ui.id='story-book';ui.setAttribute('aria-label','Legends and the Meme Factory')
 const toggle=act(buttons,'Legends',show)
 toggle.id='story-seat';toggle.hidden=true;toggle.setAttribute('aria-haspopup','dialog')
 const hdr=add('header',ui),cap=add('div',hdr),above=add('small',cap)
 add('strong',cap,'','Choose a legend')
 const tools=add('div',hdr,'head-picks')
 const kept=act(tools,'Cards',()=>openCards())
 const openCards=gallery(doc,ui,n=>{kept.hidden=!n;say(kept,'Cards · '+n)})
 act(tools,'Close',()=>ui.close())
 const tray=add('div',ui,'cast'),bio=add('section',ui,'detail')
 const name=add('h2',bio),source=add('p',bio,'source'),bond=add('p',bio),moves=add('p',bio,'moves'),history=add('p',bio)
 const controls=add('div',bio,'links')
 let state=null,id='monkey',icons=[],active=null,world=null,chosen=null,showing=null,task=0,prev=0,last=0
 let firstVisit=homes&&new URLSearchParams(doc.defaultView.location?.search||'').has('legends')
 const actOn=verb=>{
    const here=state?.game
    if(here!==world||openBook(here,id)<0||!take(verb+'@'+id)){refresh();return}
    ui.close()
 }
 const play=act(controls,'Play',()=>actOn('play')),follow=act(controls,'Follow',()=>actOn('follow'))
 play.className='go'
 const home=homes?add('a',controls,'','Start in Two Homes ↗'):null
 if(home){home.target='_blank';home.rel='noopener noreferrer'}
 const quiet=add('p',ui,'quiet','Chai is waiting for a funny moment. The winged makers fold eight different moves into a moon.')
 const work=add('div',ui,'toy'),pull=act(work,'',()=>{if(!dragged)flip();dragged=false},'fold')
 const pad=add('canvas',pull);pad.width=460;pad.height=218
 const clue=add('span',pull)
 const quip=add('div',work,'quip'),mark=add('small',quip),first=add('b',quip),lastLine=add('q',quip),base=add('footer',quip),when=add('span',base)
 const next=act(base,'Next joke',()=>{
   const pack=pages();chosen=pack[(pack.findIndex(u=>u.tick===showing?.tick&&u.round===showing.round&&u.type===showing.type)+1)%pack.length]||pack[0];refresh()
 })
 const gifts=add('div',quip,'gifts')
 act(gifts,'Keep card',()=>{if(showing){chosen=showing;openCards(showing)}})
 const give=act(gifts,'Send moon',()=>{if(state?.game===world&&giveMoon(world,id))refresh()})
 const win=doc.defaultView,calm=win.matchMedia?.('(prefers-reduced-motion: reduce)').matches
 let spring=tide(),dragged=false,pointer=null
 function tell(){
   lastLine.hidden=!spring.open
   say(clue,spring.open?'Fold the Veil':showing?.moon?'Pull the moon':'Pull a wing')
   pull.setAttribute('aria-label',spring.open?'Fold the Veil':'Open the Veil')
   pull.setAttribute('aria-expanded',String(spring.open))
 }
 function flip(){spring.open=!spring.open;if(spring.open)chosen=showing;tell()}
 function draw(now){
   if(!ui.open)return
   const still=calm||world?.calm
   if(now-last>=240){last=now;refresh()}
   if(!work.hidden&&showing&&now-prev>=33){
     spring.step((now-prev)*.001)
     const pen=pad.getContext('2d')
     pen.setTransform(2,0,0,2,230,109);pen.clearRect(-115,-55,230,110)
     moon(pen,0,0,showing.feathers,now*.001,spring.f,still)
     prev=now
   }
   task=win.requestAnimationFrame(draw)
 }
 function move(e){
   if(e.pointerId!==pointer)return
   const b=pad.getBoundingClientRect()
   if(b.width<=0)return
   spring.pull(((e.clientX-b.left)/b.width-.5)*230,((e.clientY-b.top)/b.height-.5)*109)
   if(Math.hypot(spring.f.x,spring.f.y)>26){dragged=true;chosen=showing;tell()}
 }
 pull.onpointerdown=e=>{if(pointer!=null)return;pointer=e.pointerId;dragged=false;pull.setPointerCapture?.(pointer)}
 pull.onpointermove=move
 pull.onpointerup=pull.onpointercancel=pull.onlostpointercapture=e=>{if(e.pointerId===pointer){spring.release();pointer=null}}
 for(const el of [toggle,ui])for(const key of ['pointerdown','pointerup','mousedown','mouseup','touchstart','touchend','keydown','keyup','wheel'])el.addEventListener(key,stop)
 ui.onclose=()=>{win.cancelAnimationFrame(task);pointer=null;spring.release();toggle.focus?.({preventScroll:true})}
 function pages(){
   const all=archive(world)
   const head=latest(world)
   const spot=all.findIndex(q=>q.type===head?.type)
   if(spot>=0)all[spot]=head
   const last=keepsake(world)
   if(last)all.unshift(last)
   return all
 }
 function remake(){
   world=state.game;tray.replaceChildren();icons=[];chosen=null;showing=null
   for(const h of castList(world)){
     const b=act(tray,'',()=>{id=h.id;refresh()},'mask')
     b.style.setProperty('--ink',h.tint)
     const mask=add('canvas',b);mask.width=mask.height=172;mask.setAttribute('aria-hidden','true')
     face(mask.getContext('2d'),h.id,0,0,172)
     add('b',b,'',h.name);b.setAttribute('aria-label',h.name)
     icons.push({h,b,p: add('em',b)})
   }
 }
 function refresh(){
   if(!state?.game)return
   if(world!==state.game)remake()
   const g=world
   say(above,'World Circuit  /  '+(state.world||'Arena')+'  /  R'+state.round)
   let item=icons.find(it=>it.h.id===id)??icons[0]
   if(!item){if(ui.open)ui.close();return}
   id=item.h.id
   for(const {b,h,p} of icons){
     b.setAttribute('aria-pressed',String(id===h.id))
     const lv=Math.max(1,...Object.values(g.grow.who[h.i].level))
     say(p,(openBook(g,h.id)>=0?'Lv '+lv:'Out')+' · '+g.tally[h.i].downs+' KO')
   }
   const h=item.h,record=progress(g,id)
   const up=openBook(g,id)>=0&&!state.travel
   name.style.color=h.tint;say(name,h.name)
   say(source,h.book+' · '+h.year+'   /   '+h.land)
   say(bond,'Mentor · '+h.teacher+'     /     Bond · '+h.bond)
   say(moves,record.moves.map(([k,n])=>sentence(k)+' '+n).join('   ·   '))
   const met=record.met.length?'  Met '+record.met.join(', ')+'.':''
   say(history,(record.rounds?record.wins+' wins in '+record.rounds+' recent ranked rounds · Best level '+record.peak+'.':h.wish)+met)
   say(play,up?'Play as '+h.name:state.travel?'Crossing worlds':g.result?'Round over':'Out this round')
   play.disabled=!up;follow.disabled=!up;say(follow,'Follow')
   if(home){home.href='?open&city&forever='+(15000+h.i)+'&hero='+h.id;say(home,h.gift+' in Two Homes ↗')}
   const page=chosen??latest(g)??keepsake(g)
   work.hidden=!page;quiet.hidden=!!page
   if(!page)return
   if(!showing||showing.type!==page.type||showing.round!==page.round){spring=tide();pointer=null;dragged=false}
   showing=page
   say(mark,'Chai’s Meme Factory  /  '+page.name+'  /  '+(page.moon?'Moon made':page.feathers+' of 8'))
   say(first,page.lines[0]);say(lastLine,page.lines[1]);say(when,stamp(page));tell()
   next.hidden=pages().length<2
   give.hidden=phase(g)!==8||!up
   if(!give.hidden){
     give.disabled=carrying(g)===h.i
     say(give,give.disabled?h.name+' has the moon':'Give moon to '+h.name)
   }
 }
 function show(){
   toggle.blur?.()
   if(!state?.game||toggle.hidden)return
   if(!ui.open){refresh();ui.showModal();ui.scrollTop=0;last=0;prev=0;task=win.requestAnimationFrame(draw)}
 }
 return next=>{
   state=next
   const g=next?.game
   toggle.hidden=!next?.active||!next?.field||next.seat>=0||next.queued||next.shared||!castList(g).length
   if(toggle.hidden){if(ui.open)ui.close();return}
   const has=keepsake(g)?.moon||latest(g)?.moon
   if(firstVisit&&!next.travel){firstVisit=false;show()}
   if(active!==has){active=has;say(toggle,has?'Legends · Moon':'Legends')}
 }
}

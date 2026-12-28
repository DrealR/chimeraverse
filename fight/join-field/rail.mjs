// A small mark at the edge of the glass. A friend's own shape stays
// here, in silhouette. The name beside it belongs to the fighter.
import {ink} from './names.mjs'
import {say,brand} from '../padmap.mjs'

const style=ink+`
#field-edge{position:fixed;z-index:8;right:max(18px,env(safe-area-inset-right));top:max(18px,env(safe-area-inset-top));display:flex;align-items:flex-end;flex-direction:column;gap:6px;pointer-events:none;font:550 14px/1.35 ui-rounded,system-ui,sans-serif;color:#fff4df}
#field-edge [hidden],#field-edge[hidden]{display:none!important}
body:has(.padpage:not([hidden]),#golive-panel) #field-edge{display:none}
body.in-games:has(#field-edge.shared:not([hidden]) .touch[hidden]) #games.playing .g-how{bottom:max(92px,calc(env(safe-area-inset-bottom) + 76px),var(--field-above-acts,128px))}
body:has(#field-edge.covered:not([hidden])) :is(#sky,#games){visibility:hidden}
#field-edge button,#field-edge input{font:inherit;color:inherit;pointer-events:auto;border:1px solid #eadbb64d;background:#111b27dc;border-radius:22px;min-height:42px;padding:7px 15px;touch-action:manipulation;cursor:pointer}
#field-edge button:focus-visible,#field-edge input:focus-visible{outline:2px solid #ffdda3;outline-offset:2px}
#field-edge button:hover{background:#274050}
#field-edge button:active{color:#99e8dc}
#field-edge .invite{color:#a5f5e4}
#field-edge .company{display:flex;flex-flow:row wrap;justify-content:flex-end;gap:5px;max-width:min(96vw,450px)}
#field-edge .company button{padding:7px 12px;background:#0a1825d9;color:#c4fff3;border-color:#a5f5e446}
#field-edge .company button:last-child{color:#ffdfbc;border-color:#edcb9961}
#field-edge .company button:hover{background:#224253}
#field-edge .company button:disabled{color:#cbdae4ab;cursor:default;border-color:transparent}
#field-edge .company button[data-key]::before{content:attr(data-key);margin-right:.46em;font-weight:750;color:#fff4df}
#field-edge .company button:disabled::before{color:inherit}
#field-edge .company[data-friend]::before{content:attr(data-friend);flex:0 0 100%;text-align:right;padding-inline-end:12px;color:#bbf7e7;text-shadow:0 1px 3px #00121c,0 0 8px #00121c}
#field-edge .company[data-friend]{row-gap:2px}
@media(max-width:760px),(max-height:560px){
 #field-edge .company{max-width:calc(100vw - 20px);gap:4px}
 #field-edge .company button{padding:6px 9px}
 body:has(#field-edge.shared .company:not([hidden])) #games .g-now{top:calc(148px + env(safe-area-inset-top))}
 body.in-games:has(#field-edge.shared .company:not([hidden])) #games .g-who{top:calc(186px + env(safe-area-inset-top))}
}
@media(max-width:375px){#field-edge .company button{font-size:12px;padding-inline:6px}}
#field-edge .mended{align-self:center;text-wrap:balance;text-align:right;max-width:min(60vw,270px);color:#a5f5e4;text-shadow:0 1px 3px #000,0 0 12px #081321}
#field-edge .buttons,#field-edge .touch{display:flex;gap:6px}
#field-edge .touch{position:fixed;bottom:calc(76px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%)}
#field-edge .touch button{min-height:46px;min-width:46px}
#field-edge .touch button:nth-child(-n+2){font-size:22px;line-height:1}
#field-edge .touch button:nth-child(3){color:#a5f5e4;min-width:68px}
body:has(#field-edge.shared .touch:not([hidden])) #games:not(.playing) .g-who{bottom:calc(139px + env(safe-area-inset-bottom));font-size:14px}
body:has(#field-edge.shared .touch:not([hidden])) #games .g-how{bottom:calc(217px + env(safe-area-inset-bottom))}
body.in-games #field-edge .touch{left:max(10px,env(safe-area-inset-left));transform:none;top:max(10px,env(safe-area-inset-top));bottom:auto}
#field-edge .pilot{display:flex;align-items:center;gap:7px;max-width:min(37vw,340px);text-wrap:balance;color:#fff4df;line-height:1.4;text-align:right;letter-spacing:.01em;text-shadow:0 1px 3px #000,0 0 12px #081321}
#field-edge .pilot::after,#field-edge .friend::before{content:"";display:block;flex:0 0 24px;height:26px;background:#a5f5e4;clip-path:polygon(48% 4%,65% 8%,72% 0,70% 21%,65% 32%,61% 37%,67% 45%,86% 52%,99% 41%,89% 66%,79% 72%,68% 97%,51% 86%,32% 97%,20% 72%,10% 66%,1% 41%,14% 52%,33% 45%,39% 37%,34% 32%,29% 21%,28% 0,36% 8%)}
#field-edge .pilot.followable{gap:5px;justify-content:flex-start;max-width:min(40vw,420px);overflow-x:auto;pointer-events:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:#a5f5e477 transparent;touch-action:pan-x}
#field-edge .pilot.followable::after{display:none}
#field-edge .friend{display:inline-flex;align-items:center;gap:6px;white-space:nowrap;padding:6px 12px;flex:none;min-height:42px;--ink:#a5f5e4}
#field-edge .friend::before{flex-basis:19px;height:21px;background:var(--ink)}
#field-edge .friend.away{--ink:#ffce88}
#field-edge .friend[aria-pressed=true]{border-color:var(--ink);color:var(--ink)}
#field-edge .friend:focus-visible{outline-offset:-3px}
#field-edge input{width:min(325px,84vw);user-select:text;cursor:text;box-sizing:border-box}
@media(max-width:760px),(max-height:560px){
 #field-edge{font-size:13px;right:max(10px,env(safe-area-inset-right));top:max(9px,env(safe-area-inset-top));gap:3px}
 #field-edge button{padding:6px 11px}
 #field-edge .pilot,#field-edge .pilot.followable{max-width:calc(100vw - 28px);font-size:13px}
 body.at-games:not(.in-games):has(#desk-pov:not([hidden])) #field-edge{top:calc(42px + env(safe-area-inset-top))}
 body:has(#field-edge.shared) #games .g-now{top:calc(102px + env(safe-area-inset-top));max-width:92vw;font-size:14px}
 body.in-games:has(#field-edge.shared) #games .g-who{top:calc(150px + env(safe-area-inset-top));font-size:13px}
 body.at-games:not(.in-games):has(#desk-pov:not([hidden])):has(#field-edge.shared) #games .g-now{top:calc(138px + env(safe-area-inset-top))}
}
@media(max-height:560px){
 #field-edge .touch{left:max(10px,env(safe-area-inset-left));top:max(8px,env(safe-area-inset-top));bottom:auto;transform:none}
 body:has(#field-edge.shared .touch:not([hidden])) #games:not(.playing) .g-who{bottom:82px}
 body:has(#field-edge.shared .touch:not([hidden])) #games .g-how{bottom:126px}
}
@media(max-height:470px){
 body.at-games:has(#field-edge.shared .company:not([hidden])) #games .g-now{top:9px;max-width:35vw;font-size:12px}
 body.in-games:has(#field-edge.shared .company:not([hidden])) #games .g-who{top:50px;max-width:40vw;font-size:12px}
 #field-edge .pilot,#field-edge .pilot.followable{max-width:36vw}
}
@media(max-width:360px){
 #field-edge .touch button{padding-inline:7px}
 #field-edge .buttons button{font-size:12px;padding-inline:8px}
}
@media(pointer:fine) and (min-width:760px){#field-edge .touch{display:none}}
`
export function rail(options) {
  const {doc=document,folded=false}=options
  const node=(tag,cls,label='')=>{
    const e=doc.createElement(tag)
    e.className=cls
    e.textContent=label
    return e
  }
  const css=node('style','',style),edge=node('section','')
  edge.id='field-edge'
  edge.setAttribute('aria-label','Friends in the field')
  edge.hidden=true
  const actions=node('div','buttons')
  let full
  for(const k of ['pointerdown','touchstart'])edge.addEventListener(k,e=>e.stopPropagation())
  for(const k of ['keydown','keyup'])edge.addEventListener(k,e=>{
    if(e.target===full?.manual || e.code==='Enter' || e.code==='Space')e.stopPropagation()
  })
  const button=(where,word,action,cls='')=>{
    const b=node('button',cls,word)
    b.type='button'
    b.addEventListener('click',e=>{e.stopPropagation();if(e.detail)b.blur();action()})
    where.append(b)
    return b
  }
  // The first picture can already read the caption. Keep the place for
  // it, the folded invitation and the focus on the same Share button.
  const manual=node('input',''),pilot=node('span','pilot')
  pilot.setAttribute('aria-live','polite')
  pilot.hidden=manual.hidden=manual.readOnly=true
  const open=()=>full??=unfold(options,{node,button,edge,actions,door,manual,pilot,doc})
  const door=button(actions,'Share field',()=>open().copy(),'invite')
  edge.append(actions,manual,pilot)
  ;(doc.head??doc.body).append(css)
  doc.body.append(edge)
  if(!folded)return open()
  return {
    alone(seat){
      if(full)return false
      if(edge.hidden)edge.hidden=false
      if(door.hidden)door.hidden=false
      return true
    },
    close(){if(full)full.close();else edge.hidden=true},
    draw(state){open().draw(state)}
  }
}
// The power buttons wrap with the player's font and the width of this
// window. Leave one clear line above the top row, even in a split view.
// Read the two rectangles on layout changes, never on a flying clock.
function headroom(doc){
  let stop
  return flying=>{
    if(!flying){stop?.();stop=null;return}
    const Watch=doc.defaultView?.ResizeObserver
    if(stop||!Watch)return
    const acts=doc.getElementById('acts'),games=doc.getElementById('games')
    if(!acts||!games)return
    const key='--field-above-acts'
    const watch=new Watch(()=>{
      const row=acts.getBoundingClientRect()
      const space=row.height&&row.width?Math.ceil(games.getBoundingClientRect().bottom-row.top)+14:0
      games.style.setProperty(key,Math.max(0,space)+'px')
    })
    watch.observe(acts)
    watch.observe(games)
    stop=()=>{watch.disconnect();games.style.removeProperty(key)}
  }
}

function unfold({share,leave,join,release,follow,standBy,call,touch},{node,button,edge,actions,door,manual,pilot,doc}){
  const fit=headroom(doc)
  manual.setAttribute('aria-label','Select and copy this field invitation')
  manual.addEventListener('focus',()=>manual.select?.())
  const tuck=()=>{manual.hidden=true;manual.value=''}
  manual.addEventListener('blur',tuck)
  manual.addEventListener('keydown',e=>{if(e.key==='Escape')tuck()})
  let until=0,copying=false,lap=0,last=null
  async function copy(){
    if(copying)return
    const run=lap
    copying=true
    try{
      const url=await share()
      if(run!==lap||!url)return
      try {
        await navigator.clipboard.writeText(url)
        if(run!==lap)return
        until=performance.now()+2200
        tuck()
      } catch {
        if(run!==lap)return
        manual.value=url
        manual.hidden=false
        manual.focus()
        manual.select?.()
      }
    } finally {if(run===lap)copying=false}
  }
  const exit=button(actions,'Leave',leave)
  const repair=node('span','mended')
  repair.setAttribute('role','status')
  actions.append(repair)
  const hands=node('div','touch'),left=button(hands,'‹',()=>follow('left')),right=button(hands,'›',()=>follow('right'))
  left.setAttribute('aria-label','Follow left')
  right.setAttribute('aria-label','Follow right')
  const take=button(hands,'Join',join),back=button(hands,'Let go',release)
  const company=node('div','company')
  company.hidden=true
  const find=button(company,'Find your friend',()=>call('find'))
  const ally=button(company,'With you',()=>call('with'))
  const rival=button(company,'Against you',()=>call('against'))
  for(const [b,key] of [[find,';'],[ally,'1'],[rival,'2']])b.setAttribute('aria-keyshortcuts',key)
  edge.append(hands,company)
  const label=(el,text)=>{if(el.textContent!==text)el.textContent=text}
  let friends=[]
  return {
    copy,manual,
    close(){lap++;last=null;copying=false;edge.hidden=true;fit(false);tuck();until=0},
    draw({on,owner,seat,people,waiting,warning,over,covered=false,held=seat>=0,guests=[],focus=-1,mended='',offers=null,pad=''}) {
      const caption=warning||people
      const calls=!!(on&&call&&offers&&!waiting&&!warning&&!over&&!covered&&(!held||seat>=0))
      const options=calls?[offers.i,offers.name,offers.with,offers.against,pad].join('|'):''
      const seats=guests.map(p=>p.i).join(',')
      const can=!!(standBy&&on&&!held&&!waiting&&!warning&&!over&&guests.length)
      if(!can)focus=-1
      const invite=waiting?'Opening…':!on?'Share field':performance.now()<until?'Link copied':'Copy link'
      if(last&&last.seats===seats&&last.options===options&&last.on===on&&last.owner===owner&&last.seat===seat&&last.held===held&&last.caption===caption&&last.mended===mended&&
          last.invite===invite&&last.over===over&&last.waiting===waiting&&last.covered===covered&&last.focus===focus&&last.can===can)return
      if(last?.waiting&&!waiting&&!on){lap++;copying=false;tuck()}
      const redraw=!last||last.seats!==seats||last.can!==can||last.caption!==caption
      last={options,seats,on,owner,seat,held,caption,invite,over,waiting,covered,can,focus,mended}
      fit(on&&seat>=0&&!touch)
      company.hidden=!calls
      if(calls){
        if(!held&&guests.filter(p=>!p.me&&!p.away).length>1)company.setAttribute('data-friend',offers.name)
        else company.removeAttribute('data-friend')
        ally.hidden=rival.hidden=held
        for(const [b,which,move,key] of [[find,'find',seat>=0?'view':'jump',';'],[ally,'with','quick','1'],[rival,'against','heavy','2']]){
          const closed=which!=='find'&&offers[which]<0
          b.disabled=closed
          const word=which==='find'?'Find '+offers.name:(which==='with'?'Fly with ':'Fly against ')+offers.name
          const how=pad?say(move,brand(pad)):touch?'':key
          if(how)b.setAttribute('data-key',how)
          else b.removeAttribute('data-key')
          b.title=word+(closed?' · No free fighter':how?' · '+how:'')
          b.setAttribute('aria-label',b.title)
        }
      }
      repair.hidden=!mended
      label(repair,mended)
      if(warning||seat>=0&&!manual.hidden)tuck()
      edge.hidden=false
      edge.classList.toggle('shared',on)
      edge.classList.toggle('covered',covered)
      door.hidden=on&&!owner
      exit.hidden=!on&&!waiting
      label(exit,owner?'End share':waiting&&!covered?'Cancel':'Leave')
      label(door,invite)
      door.disabled=waiting
      pilot.hidden=!caption
      if(redraw){
        friends=[]
        pilot.classList.toggle('followable',can)
        pilot.textContent=can?'':caption
        if(can)for(const p of guests){
          if(friends.length){
            const divide=node('span','split','   /   ')
            divide.hidden=true
            pilot.append(divide)
          }
          const look=button(pilot,p.name+(p.away?' · away':''),()=>standBy(p.i),'friend')
          look.classList.toggle('away',p.away)
          friends.push({look,p})
        }
      }
      for(const {look,p} of friends){
        const text=focus===p.i?'See the whole field':'Follow '+p.name
        look.title=text
        look.setAttribute('aria-label',text)
        look.setAttribute('aria-pressed',String(focus===p.i))
      }
      hands.hidden=!touch||!on||waiting||over
      left.hidden=right.hidden=take.hidden=held
      back.hidden=!held
    }
  }
}

// An interchange in Spark City's existing train. It never owns a second timer.
import {pageCheck} from './book.mjs'
export function readTicket(seed,storage=()=>globalThis.localStorage){
  try{
    const raw=storage().getItem('chimera.two-homes.2.'+seed)
    if(!raw||raw.length>700000)return null
    const {pilot,world,check}=JSON.parse(raw)
    if(!pilot||typeof world!=='string'||check!==pageCheck([seed,pilot,world]))return null
    const q=JSON.parse(world)
    if(q.sky!==seed||![0,1,-1].includes(pilot.born))return null
    const age=q.now?.stats?.day?.number??pilot.day
    return {side:pilot.born,day:Number.isSafeInteger(age)?age:1}
  }catch{return null}
}
export function reserve(arena,occupied){
  return !!arena&&!occupied&&!(arena.seat>=0||arena.queued)
}
const art=`<svg aria-hidden="true" viewBox="0 0 720 204" preserveAspectRatio="xMidYMid meet">
  <defs>
   <radialGradient id="reef-day" cx="66%" cy="26%" r="75%"><stop stop-color="#cffaf2"/><stop offset=".35" stop-color="#5fc2bc"/><stop offset=".73" stop-color="#176981"/><stop offset="1" stop-color="#092042"/></radialGradient>
   <radialGradient id="reef-alba" cx="30%" cy="20%" r="78%"><stop stop-color="#fff5ce"/><stop offset=".32" stop-color="#ffca79"/><stop offset=".65" stop-color="#bf6548"/><stop offset="1" stop-color="#461e32"/></radialGradient>
   <radialGradient id="reef-seam" cx="45%" cy="8%" r="86%"><stop stop-color="#ffcc85"/><stop offset=".49" stop-color="#aa5847"/><stop offset="1" stop-color="#552946"/></radialGradient>
   <linearGradient id="reef-line"><stop stop-color="#67d9dc"/><stop offset="1" stop-color="#fec68d"/></linearGradient>
   <clipPath id="reef-west"><circle cx="123" cy="110" r="65"/></clipPath>
   <clipPath id="reef-east"><circle cx="597" cy="110" r="65"/></clipPath>
  </defs>
  <g fill="none" stroke="url(#reef-line)">
    <path d="M123 110Q360 -28 597 110" stroke-dasharray="4 6" opacity=".54"/>
    <path d="M123 110Q360 8 597 110" stroke-width="1.65" opacity=".9"/>
    <path d="M123 110Q360 215 597 110" stroke-dasharray="2 7" opacity=".27"/>
  </g>
  <g fill="#fff5d5"><path d="M31 59l3 7 7 2-7 2-3 7-2-7-7-2 7-2zM683 124l2 5 5 2-5 1-2 5-2-5-5-1 5-2zM436 16l1 4 5 1-5 1-1 4-1-4-5-1 5-1z"/>
  ${Array.from({length:62},(_,i)=>'<circle r="'+(.55+i%4*.21)+'" cx="'+(13+i*173%694)+'" cy="'+(6+i*i*13%188)+'" opacity="'+(.23+(i%5)*.13)+'"/>').join('')}</g>
  <g fill="none" stroke-width="1.25">
    <circle cx="123" cy="110" r="71" stroke="#75dcde" opacity=".28"/>
    <circle cx="597" cy="110" r="71" stroke="#ffcc92" opacity=".28"/>
  </g>
  <circle cx="123" cy="110" r="65" fill="url(#reef-day)"/>
  <g clip-path="url(#reef-west)" fill="#115369" opacity=".74">
    <path d="M65 36l72 7-18 13-1 16-14 4-3 14-14 8 9 23 16 4 14 22 28 24-39 16H53z"/>
    <path d="M162 69l-15 13 6 10-20 9 7 9 16 6-7 21 16-11 12-30 19-5 3-17z"/>
    <path d="M49 115q53 47 145-6M67 78q65 26 131-9" stroke="#baf4ee" stroke-width="3" fill="none" opacity=".61"/>
  </g>
  <circle cx="597" cy="110" r="65" fill="url(#reef-alba)"/>
  <g clip-path="url(#reef-east)" fill="none" stroke="#813540">
    <path d="M522 97q47-19 83-6t67 1M517 132q39-17 78-7t90-5M533 155q26-13 77 1t59-10" opacity=".52" stroke-width="8"/>
    <path d="M512 111q43-16 93-3t85-10M508 89q33-22 79-14t88-2" stroke="#ffe8ae" stroke-width="2.1" opacity=".71"/>
  </g>
  <g transform="translate(360 60) rotate(-15)">
    <ellipse rx="60" ry="12" stroke="#ffb26d" stroke-width="2" fill="none"/>
    <circle r="33" fill="url(#reef-seam)"/>
    <path d="M-60 0a60 12 0 0 0 120 0" fill="none" stroke-width="4.6" stroke-dasharray="12 5 53 3" stroke="#ffe1aa"/>
  </g>
  <path d="M222 63l17 9-21 4 6-6z" fill="#abf4f1"/><path d="M498 65l-17 9 21 4-6-6z" fill="#ffd3a8"/>
  <text x="360" y="129" text-anchor="middle" fill="#fff0da" font-family="system-ui" font-size="16" font-weight="600" letter-spacing="2">CINDER FIELD</text>
</svg>`

const palette=`
#spark-line .rail-back{display:flex;gap:9px;align-items:center}
#spark-line button.crossing{color:#ffeac6;background:#26304bee;border-color:#e7bd6f9c;gap:9px}
#spark-line button.crossing:before{display:block;width:12px;height:12px;background:radial-gradient(ellipse at 25% 20%,#ffe3ab,#c2765d 61%,#432c50);content:"";border:1px solid #ffddb8;border-radius:50%;box-shadow:-4px 2px #fff2c839}
#spark-line .orbits{position:absolute;inset:0;z-index:5;background:radial-gradient(90% 76% at 12% 40%,#10606566,transparent),radial-gradient(80% 70% at 92% 47%,#9c49323a,transparent),#081326f5;text-align:center;padding:18px 12px;overflow:auto;display:grid;place-items:center;color:#f9f6f1;pointer-events:auto}
#spark-line .orbits article{margin:auto;width:min(100%,810px);display:flex;flex-direction:column;align-items:center}
#spark-line .orbits .overline{letter-spacing:.2em;text-transform:uppercase;color:#f7cf99;font:650 12px/1.6 system-ui}
#spark-line .orbits h2{font:650 clamp(25px,4.6vw,47px)/1.12 ui-rounded,system-ui;letter-spacing:-.04em;margin:7px 0 0}
#spark-line .orbits .desc{font:500 clamp(13px,1.65vw,16px)/1.5 system-ui;max-width:49ch;margin:10px 12px;color:#c4d6df}
#spark-line .orbits .chart{display:grid;width:100%;max-width:720px;margin:2% auto -1%;pointer-events:none}
#spark-line .orbits svg{display:block;width:100%}
#spark-line .choose-home{display:flex;justify-content:space-between;width:100%;max-width:720px;gap:10px}
#spark-line .choose-home button{padding:13px 6px;min-height:58px;width:32%;display:grid;gap:5px;border-radius:16px;font-size:clamp(13px,1.8vw,18px);font-weight:720}
#spark-line .choose-home button span{font-size:12px;font-weight:520}
#spark-line .choose-home button.spark{color:#0e292c;background:#a5f0e2;border-color:#cafff7}
#spark-line .choose-home button.lantern{color:#351c17;background:#ffce94;border-color:#ffe3b7}
#spark-line .choose-home button:hover{filter:brightness(1.12)}
#spark-line .choose-home button:disabled{opacity:.4;cursor:default;filter:none}
#spark-line .orbits .manage{display:flex;align-items:center;justify-content:center;gap:17px;margin:26px 0 0;flex-wrap:wrap}
#spark-line .orbits .save{color:#a6c0ce;font:550 12px/1.5 system-ui}
#spark-line .orbits .manage button{min-height:38px;font-size:13px}
@media(max-width:625px){
#spark-line .rail-back{gap:6px}
#spark-line .rail-back button{min-height:42px;font-size:12px;padding:7px 9px}
#spark-line .rail-top .rail-tag{font-size:0;gap:0}
#spark-line .orbits .chart{margin:8% 0 4%}
#spark-line .choose-home{gap:6px}
#spark-line .choose-home button{padding:9px 3px;min-width:0;width:auto;flex:1;white-space:normal;border-radius:12px}
#spark-line .choose-home button span{font-size:11px}
#spark-line .orbits .manage{gap:11px}
}
@media(max-height:500px) and (orientation:landscape){
#spark-line .orbits{padding:7px}
#spark-line .orbits .overline{display:none}
#spark-line .orbits h2{font-size:24px;margin:0}
#spark-line .orbits .desc{margin:4px 0;max-width:100%;font-size:12px}
#spark-line .orbits .chart{width:min(64vw,150vh);margin:0;max-height:39vh}
#spark-line .orbits svg{height:38vh;width:100%}
#spark-line .choose-home button{padding:6px;min-height:46px}
#spark-line .orbits .manage{margin:10px 0 0}
}`

// Reopen the same carriage and the same stop after a trip. A ticket is a
// preview only. The match loader validates and restores the complete book.
export function interchange({go,doc,add,button,dlg,top,sight,floor,arena,open,leave,inside,seed}){
  if(typeof go!=='function')return null
  const group=add(top,'div','rail-back')
  const buy=button(group,'Two Homes',show,'crossing')
  group.append(top.querySelector('button'))
  add(doc.head,'style','',palette)
  const pane=add(dlg,'section','orbits')
  pane.hidden=true;pane.setAttribute('aria-label','Two Homes')
  const body=add(pane,'article')
  add(body,'div','overline','Spark City   /   Two Homes')
  const title=add(body,'h2')
  const desc=add(body,'p','desc')
  const chart=add(body,'div','chart')
  chart.innerHTML=art
  const options=add(body,'div','choose-home')
  const option=(label,detail,side,style)=>{
    const b=button(options,label,()=>board(side),style)
    add(b,'span','',detail)
    return b
  }
  const a=option('Spark City','1 g  ·  Pilot',0,'spark')
  const watch=option('Watch','All three worlds',-1,'watch')
  const b=option('Lantern Reach','1.2 g  ·  Pilot',1,'lantern')
  const manage=add(body,'div','manage')
  const back=button(manage,'← Train',shut)
  const save=add(manage,'span','save')
  function show(){
    if(!dlg.open||!pane.hidden||!reserve(arena(),inside()))return
    const t=readTicket(seed())
    title.textContent=t?'Day '+t.day+'  ·  '+(t.side<0?'Keep exploring':t.side?'Lantern Reach':'Spark City'):'Where are you born?'
    desc.textContent=t?'Your pilots and the ground they changed are still here.':'Fly to Cinder Field. Bring ore back to your home and build a lantern to rescue your crew.'
    a.disabled=t?.side===1;b.disabled=t?.side===0
    save.textContent='30 pilots  ·  10 min per day  ·  Saves in this browser'
    for(const el of [top,sight,floor])el.inert=true
    pane.hidden=false
    ;(t?.side===0?a:t?.side===1?b:watch).focus({preventScroll:true})
  }
  function shut(){
    if(pane.hidden)return false
    pane.hidden=true
    for(const el of [top,sight,floor])el.inert=false
    buy.focus({preventScroll:true})
    return true
  }
  function board(side){
    if(pane.hidden||!reserve(arena(),inside())||side===0&&a.disabled||side===1&&b.disabled)return
    shut();leave()
    const after=()=>{open();if(dlg.open)buy.focus({preventScroll:true})}
    if(!go({watch:side<0,overview:side<0,side,stay:true,after}))after()
    else doc.activeElement?.blur?.()
  }
  return {get up(){return !pane.hidden},show,shut}
}

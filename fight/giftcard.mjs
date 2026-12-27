// The small card that stands beside your body and shows your own gift: the two buttons, its name, how much light it still needs.
// Rule: it is there when you could do it, and it leaves for good once you have done it three times. After that it only answers: too little light, not yet.
// Rule: `cardOf` decides and knows no page. `makeGiftCard` draws. How often somebody did it is kept in this browser, one number for each gift.
export const LEARNED=3
const SAYS=Object.freeze({poor:3.2,rest:1.8}),{min,max,round,abs}=Math
// How it is asked for with what is in your hands.
export const presses=(inHand,box=false)=>inHand==='pad'?{two:box?['LT','RS']:['L2','R3'],how:box?'Hold LT and click RS':'Hold L2 and click R3'}:inHand==='touch'?{how:'Tap its name below'}:{key:'[',how:'Press this key'}
// look: what the fight says about it (arena.own). told: what was last to be answered, and how long ago. Null is no card.
export function cardOf({look,used=0,told=null,since=9,free=true,inHand='pad',box=false}){
  if(!look||!free)return null
  const p=presses(inHand,box),answers=told&&since<SAYS[told]?told:null
  if(answers==='poor'&&look.poor){const share=max(0,min(.99,look.share));return {kind:'poor',name:look.name,line:`Not enough light yet. ${max(1,round((1-share)*100))} % is missing`,small:inHand==='pad'?box?'Hold LT, and light comes':'Hold L2, and light comes':inHand==='touch'?'Rest, and light comes':'Hold G, and light comes',share,...p}}
  if(answers==='poor'&&look.ready&&!look.out)return {kind:'now',name:look.name,line:'Now there is enough',small:p.how,share:1,...p}
  if(answers==='rest'&&look.stage===3)return {kind:'rest',name:look.name,line:'One breath, then again',small:'',share:look.share,...p}
  if(used>=LEARNED||!look.ready||look.stage!==0||look.out)return null
  return {kind:'now',name:look.name,line:p.how,small:'',share:1,...p}
}
// A press that can do nothing now says so, and it is never something else instead. Too little light is told on the card (poor).
export function notYet(look,{down=false,held=false}={}){
  if(!look)return null
  if(down)return 'Not yet. Get up first'
  if(held)return 'Not yet. They hold you'
  if(look.stage===3)return 'Not yet. One breath, then again'
  return look.stage>0&&!look.out?'Not yet. It is still going on':null
}
// Where it stands: beside the body, on the side away from the other one, and never off the picture.
export function placeOf({body,foe,wide,tall,w=214,h=92,side=0}){
  if(!body)return {x:wide/2-w/2,y:tall*.62,side:side||1}
  const gap=max(74,min(150,wide*.085)),away=foe?foe.x>=body.x?-1:1:side||-1,to=side&&foe&&abs(foe.x-body.x)<60?side:away,fits=s=>s>0?body.x+gap+w<wide-12:body.x-gap-w>12,s=fits(to)?to:fits(-to)?-to:to
  return {x:max(12,min(wide-w-12,s>0?body.x+gap:body.x-gap-w)),y:max(96,min(tall-h-150,body.y-h*.55)),side:s}
}
const CSS=`#giftcard{position:absolute;left:0;top:0;z-index:2;width:240px;box-sizing:border-box;padding:9px 12px 10px;border-radius:14px;background:#17121ae0;color:#f7efe6;pointer-events:none;opacity:0;transition:opacity .25s;font-size:16px;line-height:1.25;text-shadow:none;display:grid;grid-template-columns:auto 1fr;gap:2px 10px;align-items:center}
#giftcard.on{opacity:1}#giftcard.quiet{opacity:.72}#giftcard b{font:400 22px/1.05 var(--place);grid-column:2}#giftcard span{grid-column:2}#giftcard small{grid-column:1/-1;font-size:14px;opacity:.82}#giftcard small:empty{display:none}
#giftcard .sticks{grid-row:1/3;display:flex;gap:5px}#giftcard svg{width:33px;height:44px;display:block;overflow:visible}#giftcard .cap{grid-row:1/3;min-width:30px;height:34px;border-radius:8px;border:2px solid currentColor;display:grid;place-items:center;font-size:19px}
#giftcard .bar_{grid-column:1/-1;height:5px;border-radius:3px;background:#f7efe62e;overflow:hidden;margin-top:4px}#giftcard .bar_ i{display:block;height:100%;transform-origin:0 50%;background:#f2c078}
#giftcard .down{transform-box:fill-box;animation:giftdown 1.5s infinite cubic-bezier(.4,0,.3,1)}@keyframes giftdown{0%,38%{transform:translateY(-5px)}52%,74%{transform:translateY(1px)}100%{transform:translateY(-5px)}}
.outside #giftcard,body.stilled #giftcard{display:none}@media (prefers-reduced-motion:reduce){#giftcard .down{animation:none}}@media(max-height:519px),(max-width:759px){#giftcard{width:200px;padding:7px 10px;font-size:14px}#giftcard b{font-size:18px}}`
const plain=t=>String(t).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`)
const stick=t=>`<svg viewBox="0 0 30 40" aria-hidden="true"><ellipse cx="15" cy="25" rx="13" ry="7.5" fill="none" stroke="currentColor" stroke-width="1.6" opacity=".55"/><g class="down"><path d="M9 14v9a6 3 0 0 0 12 0v-9" fill="#4a3b42"/><ellipse cx="15" cy="13" rx="11" ry="6" fill="#f2c078"/><path d="M15 9v7m-3-2.800 3 3 3-3" stroke="#241b1f" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g><text x="15" y="39.500" text-anchor="middle" font-size="9.500" fill="currentColor">${t}</text></svg>`
const trigger=t=>`<svg viewBox="0 0 30 40" aria-hidden="true"><path d="M4 30V17q0-9 11-9t11 9v13q0 3-3 3H7q-3 0-3-3z" fill="#4a3b42" stroke="currentColor" stroke-width="1.6"/><text x="15" y="25" text-anchor="middle" font-size="10.500" fill="currentColor">${t}</text></svg>` // it is held, so it does not move
export function makeGiftCard({document:doc=globalThis.document,store=null}={}){
  let el=null,parts=null,shown='',told=null,at=-99,x=NaN,y=NaN,side=0,clock=0,first=0,used_={},last=null,here=false
  const shelf=k=>'chimera.gift.'+k,read=k=>{if(used_[k]===undefined){let n=0;try{n=Number(store?.getItem(shelf(k)))||0}catch{}used_[k]=n}return used_[k]}
  const count=k=>{used_[k]=min(99,read(k)+1);try{store?.setItem(shelf(k),String(used_[k]))}catch{}} // a browser that keeps nothing shows it again next time
  function build(){if(el||!doc?.createElement)return el;const style=doc.createElement('style');style.textContent=CSS;doc.head?.append(style);el=doc.createElement('div');el.id='giftcard';el.setAttribute('aria-hidden','true');doc.getElementById('stage')?.append(el);return el}
  const it={
    used:read,get card(){return last},
    // A press, as the hands make it. It is answered here when the fight has nothing to say about it.
    press(look){if(look?.poor)it.tell('poor');else if(look?.stage===3)it.tell('rest')},
    tell(what){told=what;at=clock},
    // What the fight says. True: the card answers this one, so nobody else has to.
    hear(e,me){
      if(e.by!==me||e.type!=='own'&&e.type!=='more')return false
      if(e.type==='more'?e.part==='split':e.part==='shows'&&e.kind!=='throw'){count(e.type==='more'?'reemy':e.kind);told=null}
      if(e.part==='poor'){it.tell('poor');return here}
      return false
    },
    // Once a picture. see: a place in the world on the glass, or null.
    draw(dt,{look,free,inHand,box,body,foe,wide,tall}){
      clock+=dt;here=!!(free&&look);const c=last=cardOf({look,used:look?read(look.kind):0,told,since:clock-at,free,inHand,box});if(!c&&!el)return null
      if(!build())return c
      if(!c){el.classList.remove('on','quiet');first=clock;return null}
      const words=[c.kind,c.name,c.line,c.small,c.two,c.key].join('|')
      if(words!==shown){if(!shown.startsWith(c.kind))first=clock;shown=words;el.dataset.kind=c.kind;el.innerHTML=`${c.two?`<div class="sticks">${trigger(c.two[0])+stick(c.two[1])}</div>`:c.key?`<div class="cap">${c.key}</div>`:'<i></i>'}<b>${plain(c.name)}</b><span>${plain(c.line)}</span><div class="bar_"><i></i></div><small>${plain(c.small)}</small>`;parts=el.querySelector('.bar_ i')}
      if(parts)parts.style.transform=`scaleX(${c.share.toFixed(3)})`
      const p=placeOf({body,foe,wide,tall,w:el.offsetWidth||214,h:el.offsetHeight||92,side}),k=x===x?1-Math.exp(-dt*9):1;x=x===x?x+(p.x-x)*k:p.x;y=y===y?y+(p.y-y)*k:p.y;side=p.side
      el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;el.classList.add('on');el.classList.toggle('quiet',c.kind==='now'&&clock-first>14) // it steps back when you have had time to read it
      return c
    }}
  return it
}

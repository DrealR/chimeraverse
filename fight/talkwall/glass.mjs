import {say,brand} from '../padmap.mjs'
export function buttonName(pad,touch){
  if(!pad)return touch?'Give':'V'
  const key=say('give',brand(pad))
  return key==='↑'?'D-pad up':key
}

// Both the ink and the existing Give button use this projection. Locations
// follow the wall in the lens. They never steer the player’s hands or eyes.
const {min,max}=Math
export const limit=(x,a=0,b=1)=>min(b,max(a,x))
export const setting=(W,H)=>W/H<.97?1.45:1
export function place(W,H,x,y){
  const aspect=W/H,shape=896/(768*setting(W,H))
  const upright=aspect<.97
  const h=min(.864,.965*aspect/shape,upright?max(.6,1-209/H):1),w=h*shape/aspect
  const dx=min(.98-w,aspect>=1.5?.09:.15)
  const py=upright?limit(y,min(.16,1-h-113/H),min(.32,1-h-113/H)):limit(y,.09,min(.32,.98-h))
  return {W,H,pane:[limit(x,-dx,dx),py,w,h]}
}
export function letters({W,H,pane:[x,y,w,h]}){
  return {x:(x+1)/2,y:(1-y)/2+h*(632/768-.5),w:min(.94,max(107/W,w*.65)),h:max(45/H,h*.138)}
}

// Only in the street, where this very button is put away. Its own press,
// release, cancellation, keyboard and blur listeners continue to do the work.
const style=`
#stage.reading-wall > :is(.by,.there,.said,#mark,#giftcard),
#stage.reading-wall :is(#whisper,.reins-dot,.beam-dot,#top,#free>.say,#free>.next,#free>.dots){visibility:hidden}
#stage.reading-wall #caption:not(.great){top:auto;bottom:max(6px,env(safe-area-inset-bottom));left:20%;width:60%;font-size:15px;line-height:1.1}
@media (pointer:coarse){
 #stage.reading-wall #util #placesgo{position:fixed;right:max(6px,env(safe-area-inset-right));top:max(6px,env(safe-area-inset-top));padding:0 6px}
}
@media (pointer:coarse) and (max-aspect-ratio: 3/2){
 #stage.reading-wall .touch .reins-row{
   top:max(6px,env(safe-area-inset-top));left:6px;display:flex;gap:3px;width:calc(100% - 74px)
 }
 #stage.reading-wall .reins-row button{font-size:clamp(12px,3.4vw,15px);flex:1;padding:0 2px}
}
@media (pointer:coarse) and (min-aspect-ratio: 3/2) and (max-height:519px){
 #stage.reading-wall .touch .reins-row{top:max(6px,env(safe-area-inset-top));left:8px;width:21%;gap:4px;grid-template-columns:1fr 1fr}
 #stage.reading-wall .reins-row button{font-size:13px;padding:2px 4px;width:100%}
 #stage.reading-wall #acts [data-do=own]{position:fixed;top:66px;right:10px;max-width:17vw}
}
#stage.reading-wall > [data-do=give]{
 position:absolute;transform:translate(-50%,-50%);touch-action:none;pointer-events:auto;
 min-height:44px;color:transparent;background:#ffd99c0a;border-radius:50% / 46%;
 border:0;padding:0;z-index:2;outline-offset:1px
}
#stage.reading-wall > [data-do=give] small{display:none}
#stage.reading-wall > [data-do=give]:active{background:#ffc47724}
#stage.reading-wall > [data-do=give]:focus-visible{outline:2px solid #ffd58c}`
export function handle(doc,touch){
  const stage=doc.getElementById('stage')
  const give=touch&&[...doc.querySelectorAll('[data-do]')].find(b=>b.dataset.do==='give'&&b.hidden)
  const parent=give?.parentNode,next=give?.nextSibling
  const css=doc.createElement('style')
  css.textContent=style;doc.head?.append(css)
  let live=false,up=false,was,label
  return (spot,offer=false,looking=false)=>{
    // On a short phone, Places would cover the second name during the
    // choice itself. Leave the middle clear without offering Give early.
    const clear=!!spot||!!(touch&&looking)
    if(live!==clear){live=clear;stage.classList.toggle('reading-wall',live)}
    if(!give)return
    if(!spot||!offer){
      if(up){
        give.dispatchEvent(new Event('blur'))
        give.hidden=true
        give.remove()
        if(parent.insertBefore)parent.insertBefore(give,next)
        else parent.append(give)
        if(was==null)give.removeAttribute('style')
        else give.setAttribute('style',was)
        if(label==null)give.removeAttribute('aria-label')
        else give.setAttribute('aria-label',label)
        up=false
      }
      return
    }
    if(!up){
      up=true;was=give.getAttribute('style');label=give.getAttribute('aria-label')
      give.setAttribute('aria-label','Hold Give to send one spark across Spark City, 20 kJ')
      stage.append(give);give.hidden=false
    }
    const {x,y,w,h}=letters(spot)
    for(const [key,n] of [['left',x],['top',y],['width',w],['height',h]]){
      const pc=(n*100).toFixed(2)+'%'
      if(give.style[key]!==pc)give.style[key]=pc
    }
  }
}

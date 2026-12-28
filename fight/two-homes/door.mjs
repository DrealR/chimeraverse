// Entry into Two Homes from Spark City's square: a miniature two-planet orrery pedestal
// on the west side of the square (opposite the Chimera Games table). Walk up and lean in.
// Also draws one quiet words line on screen without cluttering the world or adding health bars.
import {choice} from '../games/borrow.mjs'
import {inks,IVORY} from '../games/signs.mjs'

const {sin,cos,hypot,min,max,PI}=Math
export const ORRERY=Object.freeze([-10,2,-16.8])
export const COMES=4.6,GOES=5.6
const clamp=x=>max(0,min(1,x)),ease3=t=>{const a=clamp(t);return a*a*(3-2*a)}
const plus=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]

export function twoHomesDoor(){
  let near=false,no=false,ask=null
  return {
    get near(){return near},
    shut(){no=true;near=false},
    step(open,at,x,y){
      const d=hypot(at[0]-ORRERY[0],at[2]-ORRERY[2])
      if(d>GOES+1)no=false
      if(!open||no||d>(near?GOES:COMES)||Math.abs(at[1]-4.2)>3){near=false;return null}
      if(!near)ask=choice(['watch','watch','in','no'])
      near=true
      const said=ask(x,y)
      if(said==='no'){no=true;near=false}
      return said
    }
  }
}

export function makeOrrery({calm=false}={}){
  return function draw(view,eye,time,near){
    const d=hypot(eye[0]-ORRERY[0],eye[2]-ORRERY[2])
    const k=ease3((70-d)/20)
    if(k<=0)return false
    const {line,bead,curve}=inks(view)
    const t=calm?1.2:time
    const base=plus(ORRERY,[0,1.25,0])
    // Pedestal ring & legs
    curve(q=>plus(base,[1.45*cos(q*2*PI),0,1.45*sin(q*2*PI)]),24,0.06,[0.45,0.85,0.95],1.0*k)
    for(let i=0;i<3;i++){
      const a=i*2*PI/3+0.5
      line(plus(base,[1.25*cos(a),0,1.25*sin(a)]),plus(base,[0.45*cos(a),-1.2,0.45*sin(a)]),0.07,[0.55,0.75,0.85],0.55*k)
    }
    // Two miniature glowing worlds with tiny ships arcing between them!
    const a=t*0.35
    const pA=plus(base,[0.72*cos(a),0.55,0.72*sin(a)])
    const pB=plus(base,[-0.72*cos(a),0.72,-0.72*sin(a)])
    bead(pA,0.18,[0.24,1.35,1.45],1.2*k)
    bead(pB,0.15,[1.75,0.68,0.24],1.2*k)
    // Tiny ship light gliding back and forth along the arch
    const u=(t*0.22)%1
    const q=1-u
    const ship=[
      pA[0]*q+pB[0]*u,
      pA[1]*q+pB[1]*u+0.35*sin(u*PI),
      pA[2]*q+pB[2]*u,
    ]
    bead(ship,0.055,IVORY,1.5*k)
    if(near)curve(q=>plus(base,[(1.72+(calm?0:0.04*sin(t*3)))*cos(q*2*PI),0.02,(1.72+(calm?0:0.04*sin(t*3)))*sin(q*2*PI)]),24,0.05,IVORY,1.3)
    return true
  }
}

const CSS=`#twohomes-hud{position:fixed;inset:0;z-index:6;pointer-events:none;font:500 16px/1.35 ui-rounded,system-ui,sans-serif;color:#f7ecd8;text-align:center;text-shadow:0 1px 2px #0009,0 0 14px #000a}
#twohomes-hud>div{position:absolute;left:50%;transform:translateX(-50%);width:min(92vw,720px);opacity:0;transition:opacity .25s}
#twohomes-hud>div.on{opacity:1}
#twohomes-hud .th-top{top:max(18px,env(safe-area-inset-top));font-size:19px}
#twohomes-hud .th-bot{bottom:max(22px,env(safe-area-inset-bottom));font-size:17px}
#twohomes-hud .th-tip{bottom:max(54px,calc(env(safe-area-inset-bottom) + 32px));font-size:13px;opacity:0}
#twohomes-hud .th-tip.on{opacity:.82}
body.at-twohomes :is(#top,#top2,#util,#mark,#free,#mode,#hints2,#padbars,#whisper,#caption,#clearline,#gauge,#score,#crier,#stray,#faint,#hurts,#pace,.seebar,.reins-row,.reins-sheet,.reins-words,.beam-dot,#padcall,#giftcard){visibility:hidden!important}
@media(prefers-reduced-motion:reduce){#twohomes-hud>div{transition:none}}`

export function makeTwoHomesWords(doc=globalThis.document){
  const root=doc.createElement('div'),css=doc.createElement('style')
  css.textContent=CSS;root.id='twohomes-hud';root.setAttribute('aria-live','polite')
  const part=c=>{const e=doc.createElement('div');e.className=c;root.append(e);return e}
  const top=part('th-top'),bot=part('th-bot'),tip=part('th-tip')
  ;(doc.head??doc.body).append(css);doc.body.append(root)
  const put=(e,cls,t)=>{if(t&&e.said!==t){e.said=t;e.textContent=t}const c=t?cls+' on':cls;if(e.className!==c)e.className=c}
  let banner=null,left=0
  return {
    say(text,seconds=3.8){if(!text)return;banner=text;left=seconds},
    step(dt,{head=null,foot=null,how=null}={}){
      if(left>0){left-=dt;if(left<=0)banner=null}
      put(top,'th-top',banner??head)
      put(bot,'th-bot',foot)
      put(tip,'th-tip',how)
    },
    at(on){
      doc.body.classList.toggle('at-twohomes',on)
      if(!on){banner=null;left=0;put(top,'th-top',null);put(bot,'th-bot',null);put(tip,'th-tip',null)}
    }
  }
}

// The few words. Everything else is told by light. One line for whom you stand by, one for what just happened, one for the hands.
//
// Rule: a line stays long enough to be read, and only what matters to you or to everybody gets one.
import {WAYS} from './ways.mjs'
const and=l=>l.length<2?l.join(''):l.slice(0,-1).join(', ')+' and '+l.at(-1),big=t=>t[0].toUpperCase()+t.slice(1),SHAPES=['','a little','well','by heart']
export const HOLDS=1.9 // s
export const NOT_YET=4
// What the hands are called: {go, back, side, out, hand}.
export const names=(pad,touch)=>pad?{side:'left or right',go:'up',back:'down',out:'keep the right arrow down',hand:'right arrow',lock:'the right stick pressed in',gift:'L2 and the right stick'}:touch?{side:'left or right',go:'up',back:'down',out:'two fingers',hand:'join'}:{side:'A or D',go:'W',back:'S',out:'comma',hand:'N',lock:'9',gift:'['}
export function line(g,e,{follow=-1,playing=false}={}){
  const n=i=>i===follow&&playing?'you':g.people[i]?.name??'somebody',mine=i=>i===follow,N=i=>big(n(i)),are=i=>n(i)==='you'?'are':'is',up=()=>g.s.f.filter(f=>!f.out).length
  switch(e.type){
    case 'fall':{const m=up();if(mine(e.to))return [`${N(e.to)} ${are(e.to)} out. ${e.by>=0?`${N(e.by)}, with ${WAYS[e.way]?.word.toLowerCase()??'a guard'}.`:''}`,5];if(mine(e.by))return [`${N(e.by)} took ${n(e.to)} out. ${m} still up.`,4];return [`${N(e.to)} is out. ${m} still up.`,m<=6?3:1]}
    case 'grow':return mine(e.by)?[`${N(e.by)} ${e.kind==='new'?`learned ${WAYS[e.way].word}: ${WAYS[e.way].does}`:`now know${n(e.by)==='you'?'':'s'} ${WAYS[e.way].word} ${SHAPES[e.level]}`}.`,4]:e.kind==='new'&&(e.way==='step'||e.way==='well')?[`${N(e.by)} found ${WAYS[e.way].word}: ${WAYS[e.way].does}.`,2]:null
    case 'bond':{const t=(e.team??[e.by,e.to]).map(n);return t.length?[`${big(and(t))} stand together.`,(e.team??[e.by,e.to]).includes(follow)?4:1]:null}
    case 'part':return mine(e.by)||e.from.includes(follow)?[`${N(e.by)} ${n(e.by)==='you'?'go':'goes'} on without ${and(e.from.map(n))}.`,4]:null
    case 'hand':return mine(e.to)?[`${N(e.by)} holds out a hand to ${n(e.to)}.`,3]:null
    case 'notyet':return [`${WAYS[e.way].word}: not yet. ${e.seen?`Seen ${Math.min(NOT_YET,Math.floor(e.seen))} of ${NOT_YET}.`:'See it done first.'}`,4]
    case 'end':return [e.team.length===1?`The last one: ${n(e.team[0])}.`:`The last ${['','','two','three'][e.team.length]??e.team.length}: ${and(e.team.map(n))}.`,9]
    default:return null
  }
}
const CSS=`#games{position:fixed;inset:0;z-index:6;pointer-events:none;font:500 17px/1.35 ui-rounded,system-ui,sans-serif;color:#f7ecd8;text-align:center;text-shadow:0 1px 2px #0009,0 0 14px #000a}
#games>div{position:absolute;left:50%;transform:translateX(-50%);width:min(92vw,640px);opacity:0;transition:opacity .25s}#games>div.on{opacity:1}
#games .g-who{bottom:max(26px,env(safe-area-inset-bottom));font-size:20px;letter-spacing:.02em}#games .g-how{bottom:max(64px,calc(env(safe-area-inset-bottom) + 40px));font-size:14px;opacity:0}#games .g-how.on{opacity:.82}#games .g-now{top:max(22px,env(safe-area-inset-top));font-size:21px}
body:has(#golive-bar) #games:not(.playing) .g-who{bottom:max(85px,calc(env(safe-area-inset-bottom) + 78px));width:min(95vw,940px);font-size:clamp(14px,1.42vw,19px);text-wrap:balance}
body:has(#golive-bar) #games:not(.playing) .g-how{bottom:max(149px,calc(env(safe-area-inset-bottom) + 140px))}
body:has(#golive-panel) #games{right:min(480px,100vw)}
body:has(#golive-panel) #games>div{max-width:96%}
@media(max-width:790px){body:has(#golive-panel) #games{visibility:hidden}body:has(#golive-bar) #games:not(.playing) .g-how{bottom:168px}}
body:has(.padpage:not([hidden])) #games{visibility:hidden}
#games .g-list{bottom:max(150px,calc(env(safe-area-inset-bottom) + 126px));font-size:16px;white-space:pre-line}
#games.playing .g-who{bottom:auto;top:max(56px,calc(env(safe-area-inset-top) + 34px));font-size:15px;opacity:.85}#games.playing .g-how{bottom:max(96px,calc(env(safe-area-inset-bottom) + 72px))}
body.at-games:not(.in-games) :is(#acts,.who-ring){display:none!important}
body.at-games :is(#top,#top2,#util,#mark,#free,#mode,#hints2,#padbars,#whisper,#caption,#clearline,#gauge,#score,#crier,#stray,#faint,#hurts,#pace,.seebar,.reins-row,.reins-sheet,.reins-words,.beam-dot,#padcall,#giftcard),body.at-games:not(.in-games) :is(.reins,#acts),body.at-games #stage>:is(.said,.there,.by,.picks){visibility:hidden!important}
body.in-games #games .g-now{top:3.2%;max-width:min(54vw,460px);font-size:clamp(13px,1.18vw,17px);text-wrap:balance}
body.in-games #games .g-how{bottom:max(92px,calc(env(safe-area-inset-bottom) + 76px));font-size:13px}
body.in-games #golive-bar:not(:hover):not(:focus-within)>button:not(:is(#golive,#golive-mic,#golive-more,#golive-cam,[data-how=on])){display:none}
body.in-games #golive-bar{opacity:.86}
body.in-games #golive-bar:is(:hover,:focus-within){opacity:1}
body.in-games #games .g-list{display:none}
body.in-games #through,body.at-games #through{background:#0b1320}
@media(prefers-reduced-motion:reduce){#games>div{transition:none}}`
export function makeWords(doc=globalThis.document){
  const root=doc.createElement('div'),css=doc.createElement('style');css.textContent=CSS;root.id='games';root.setAttribute('aria-live','polite')
  const part=c=>{const e=doc.createElement('div');e.className=c;root.append(e);return e},now=part('g-now'),how=part('g-how'),who=part('g-who'),what=part('g-list');(doc.head??doc.body).append(css);doc.body.append(root)
  const put=(e,cls,t)=>{if(t&&e.said!==t){e.said=t;e.textContent=t}const c=t?cls+' on':cls;if(e.className!==c)e.className=c}
  let told=null,left=0,rank=0
  return {fresh(){left=rank=0;told=null;put(now,'g-now',null)},say(l,seconds=HOLDS){if(!l)return;const [t,r]=l;if(left>0&&r<rank)return;told=t;rank=r;left=seconds+t.length*.028},
    step(dt,{who:w=null,how:h=null,playing=false}={}){if(root.classList.contains('playing')!==playing){root.classList.toggle('playing',playing);doc.body.classList.toggle('in-games',playing)}left-=dt;if(left<=0){told=null;rank=0}put(now,'g-now',told);put(who,'g-who',w);put(how,'g-how',h)},
    at(on){doc.body.classList.toggle('at-games',on);if(!on){doc.body.classList.toggle('in-games',false);root.classList.toggle('playing',false);told=null;left=0;put(now,'g-now',null);put(who,'g-who',null);put(how,'g-how',null)}},list(l){put(what,'g-list',l?.length?['What you tried',...l.slice(0,6)].join('\n'):null)},get told(){return told},get listed(){return what.classList?.contains('on')||/ on$/.test(what.className)?what.textContent:null}}
}

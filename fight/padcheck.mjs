// The controller check, without its picture: which move is asked for now, when it counts, and the short result at the end.
//
// Rule: a move is ticked only when its own button went down AND the fight itself then did it. A light on the screen is never enough.
// Rule: the result says what was seen and nothing about who was there. A controller's own name can hold a person's name, so only its maker's numbers are kept.
import {say,brand,doubt,COUNT,AT,label,buttonsOf,SETS,LAYOUT,holding,wear} from './padmap.mjs'
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),turn=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b))),fast=f=>Math.hypot(...f.v)
const did=(...names)=>c=>names.some(n=>c.ev.has(n))
// press: the move from padmap.mjs whose button has to go down (or a stick). set: how the partner and you are put before it. ok: what the fight must show.
// fights: the partner strikes, for a move that needs it.
// takes: the first sign that the fight took the press, for the delay. Without one it is the same as ok.
const step=(id,press,words,does,set,ok,more={})=>Object.freeze({id,press,words,does,set,ok,takes:ok,...more})
// The words come from the map, so a job that moves to another button takes its words along.
const b=(id,k)=>say(id,k),one=(i,k)=>i===AT.l3?'click the left stick in':i===AT.r3?'click the right stick in':`press ${label(i,k)}`,great=s=>s[0].toUpperCase()+s.slice(1)
const chord=(id,k)=>{const l=buttonsOf(id);return l.length>1?`Hold ${label(l[0],k)} and ${one(l[1],k)}`:great(one(l[0],k))},keep=(id,k)=>{const l=buttonsOf(id);return `Hold ${label(l[0],k)}${l.length>1?`, then hold ${label(l[1],k)} too`:''}`}
// A step of another three under L2: the check turns to that three (padroom.mjs), and until it has, the words are read as if it had.
const SIZES=SETS.findIndex(l=>l.includes('small')),turned=words=>k=>{if(buttonsOf('small').length)return words(k);const was=wear(holding(LAYOUT,SETS[SIZES]));try{return words(k)}finally{wear(was)}},large=q=>q.f.size??1
export const STEPS=Object.freeze([
  step('fly','stick',()=>'Push the left stick','You move','far',c=>far(c.now.f.x,c.was.f.x)>5,{takes:c=>fast(c.now.f)>1.5}),
  step('look','eyes',()=>'Push the right stick','You look round','far',c=>turn(c.now.yaw,c.was.yaw)>.25,{takes:c=>turn(c.now.yaw,c.was.yaw)>.01}),
  step('jump','jump',k=>`Tap ${b('jump',k)}`,'You jump','far',c=>c.now.f.x[1]-c.was.f.x[1]>1,{takes:c=>c.now.f.v[1]>1}),
  step('rise','rise',k=>`Hold ${b('rise',k)}`,'You rise','far',c=>c.now.f.x[1]-c.was.f.x[1]>4,{takes:c=>c.now.f.v[1]>1}),
  step('boost','boost',()=>'Push the left stick and click it in','You boost','far',c=>c.ev.has('sonic')||fast(c.now.f)>1.35*Math.max(60,c.now.cruise??60),{leans:true,takes:c=>fast(c.now.f)>fast(c.was.f)+4}),
  step('drop','drop',k=>`Hold ${b('drop',k)}, left stick let go`,'You drop','far',c=>c.was.f.x[1]-c.now.f.x[1]>4,{takes:c=>c.now.f.v[1]<-1}),
  step('dodge','dodge',k=>`Push the left stick and tap ${b('dodge',k)}`,'You dodge that way','far',c=>c.ev.has('dodge')||c.ev.has('sidestep')||fast(c.now.f)>fast(c.was.f)+12,{leans:true}),
  step('quick','quick',k=>`Tap ${b('quick',k)}`,'A quick attack','near',did('swing','rush','fist')),
  step('heavy','heavy',k=>`Tap ${b('heavy',k)}`,'A heavy attack','near',did('swing','rush','fist')),
  step('wind','wind',k=>`Hold ${b('wind',k)}, then let go`,'You hit harder','near',did('swing','rush','fist')),
  step('guard','guard',k=>`Hold ${b('guard',k)}`,'You block','near',c=>c.ev.has('guard')||c.now.f.guard>=0),
  step('parry','guard',k=>`Let go. They strike now: press ${b('guard',k)} just before it lands`,'A parry: it goes back to them','near',did('parry'),{fights:true}),
  step('charge','charge',k=>`Hold ${b('charge',k)}`,'Light comes to you','spent',did('gather')),
  step('beam','beam',k=>`Press ${b('beam',k)}`,'A quick blast','far',did('beam'),{takes:did('draw','beam','swell')}),
  step('windup','windup',k=>`You are empty. ${keep('windup',k)}. Let go to send it`,'The big beam','spent',did('beam'),{takes:did('draw','beam','swell')}),
  step('grab','grab',k=>`Press ${b('grab',k)}`,'You take hold of them','close',c=>c.ev.has('grab')||c.now.f.hold,{takes:did('reach','grab')}),
  step('throw','grab',k=>`${keep('grab',k)}, push the left stick and let go of both`,'You throw them','close',did('fling'),{takes:did('reach','grab','fling')}),
  step('slam','heavy',k=>`${keep('grab',k)}. When you have them, ${one(buttonsOf('heavy')[0],k)} too`,'You slam them down','close',did('fling')),
  step('step','step',k=>chord('step',k),'You step behind them','far',did('step')),
  step('hurl','hurl',k=>chord('hurl',k),'You throw the city','far',did('lift','hurl','bare')),
  step('well','well',k=>chord('well',k),'A gravity well','far',did('well')),
  step('pull','reach',k=>keep('reach',k),'You pull them to you','far',c=>c.ev.has('pull')||c.ev.has('will-pull')||far(c.now.f.x,c.now.o.x)<far(c.was.f.x,c.was.o.x)-6),
  step('push','reach',k=>`${keep('reach',k)}. Now let go of ${label(buttonsOf('reach').at(-1),k)}`,'You push them away','close',c=>c.ev.has('push')||c.ev.has('will-push')||far(c.now.f.x,c.now.o.x)>far(c.was.f.x,c.was.o.x)+6),
  step('let','blade',k=>chord('blade',k),'You let go of your blade','far',did('saber-out')),
  step('call','home',k=>`Tap ${label(buttonsOf('home')[0],k)} and ${label(buttonsOf('home').at(-1),k)} together`,'Your blade flies to your hand','as it is',did('saber-back','saber-taken','blade-home'),{takes:did('call','blade-call','saber-back','saber-taken'),needs:'let'}),
  step('bear','bear',k=>keep('bear',k),'You let it out','near',c=>c.now.f.bear===true),
  step('mend','mend',k=>chord('mend',k),'You mend what is broken','far',c=>c.ev.has('mend')||c.now.f.mending===true),
  step('small','small',turned(k=>keep('small',k)),'You are packed small','near',c=>large(c.now)<.8,{takes:did('size'),wears:SIZES}),
  step('big','big',turned(k=>keep('big',k)),'You are spread wide','near',c=>large(c.now)>1.25,{takes:did('size'),wears:SIZES}),
  step('myself','myself',turned(k=>chord('myself',k)),'You are your own size again','as it is',c=>c.ev.has('size')&&Math.abs(large(c.now)-1)<.06,{takes:did('size'),wears:SIZES,needs:'big'}),
  step('ask','ask',k=>`Hold ${b('ask',k)}`,'You call for light','spent',did('ask')),
  step('chat','chat',k=>`Press the ${k==='box'?label(AT.touch,k)+' button':'touchpad'}`,'The chat opens','as it is',c=>c.now.page==='chat',{page:true}),
  step('menu','menu',k=>`Press ${b('menu',k)}`,'The fight waits','as it is',c=>c.now.page==='menu',{page:true}),
  step('sheet','menu',k=>`Press ${b('menu',k)} and pick: Every move`,'Every move, on one page','as it is',c=>c.now.page==='sheet',{page:true,takes:c=>c.now.page!==null}),
  step('view','view',k=>chord('view',k),'Another camera','as it is',c=>c.now.camera!==c.was.camera),
  step('world','world',k=>chord('world',k),'You leave for the next world','as it is',c=>c.now.trip===true),
])
export const FRIENDS=Object.freeze(['give','tag','join','own']) // nobody to do these with in a check, and not everybody in it has a gift of their own
const WAIT=3.2,DONE=1.1,HELP=18,ENOUGH=3 // s: how long a press may take to become the move, how long a tick stays, when a hint comes, how many failed presses are enough
export const middle=l=>{const s=[...l].sort((a,z)=>a-z);return s.length?s[s.length>>1]:null}
export function makeCheck({soon=[],kind='play'}={}){
  const list=STEPS.filter(q=>!soon.includes(q.id)&&(['stick','eyes'].includes(q.press)||q.wears!==undefined||buttonsOf(q.press).length)),marks=list.map(()=>null),delays=[];let at=0,c=null,age=0,done=0,tries=0,last=null,waits=null,over=list.length===0
  const now=()=>list[at]??null,go=()=>{done=0;age=0;tries=0;c=null;waits=null;at++;while(at<list.length&&list[at].needs&&marks[list.findIndex(q=>q.id===list[at].needs)]!=='did'){marks[at]='skipped';at++}if(at>=list.length)over=true}
  return {
    get step(){return now()},get index(){return at},get count(){return list.length},get over(){return over},get ticked(){return done>0},get marks(){return list.map((q,i)=>({id:q.id,does:q.does,mark:marks[i]}))},get delays(){return delays},
    get words(){return now()?.words(kind)??''},set kind(k){kind=k},
    get help(){const q=now();if(!q||done||age<HELP&&tries<1)return '';return tries>0?'The button was seen, the move did not come. Try again.':`Not working? Hold ${label(AT.options,kind)} to skip it.`},
    // Its button went down. `at_` is when, in ms.
    pressed(ids,at_){const q=now();if(!q||done||!ids.includes(q.press)||!last)return false;if(c&&!c.failed)return false;c={was:last,now:last,ev:new Set(),at:at_,left:0,failed:false};waits=at_;return true},
    // The fight has made one step: what it looks like now, what happened in it, and what time it is.
    saw(snap,events,ms){last=snap;const q=now();if(!c||!q||done)return null;c.now=snap;for(const e of events)c.ev.add(e)
      if(waits!==null&&q.takes(c)){delays.push(Math.max(0,ms-waits));waits=null}
      if(!q.ok(c))return null;marks[at]='did';done=DONE;return q.id},
    // dt: real time, for the person. law: how far the fight went meanwhile, which is less while it is slowed.
    tick(dt,law=dt){if(over)return false;age+=dt;if(c)c.left+=law;if(done>0){done-=dt;if(done<=0){go();return true}return false}if(c&&!c.failed&&c.left>WAIT+(['beam','wind','parry','windup'].includes(now().id)?3:0)){c.failed=true;waits=null;tries++;if(marks[at]===null)marks[at]='seen'}return false},
    skip(){if(over||done)return;marks[at]??='skipped';go()},
    stop(){if(over)return;for(let i=at;i<list.length;i++)marks[i]??='skipped';at=list.length;over=true},
    get tired(){return tries>=ENOUGH},
  }
}
// ---- the short result
export function browserOf(ua='',brands=[]){
  const os=/iPhone|iPad/.test(ua)?'iPhone or iPad':/Android/.test(ua)?'Android':/CrOS/.test(ua)?'Chromebook':/Windows/.test(ua)?'Windows':/Mac OS X|Macintosh/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'an unknown system'
  const known=brands.find(q=>/Chrome|Edge|Opera/.test(q.brand??'')),m=known?[0,known.brand.replace(/^(Google|Microsoft) /,''),known.version]:/(Edg|OPR|Firefox|Chrome)\/(\d+)/.exec(ua)??(/Version\/(\d+).*Safari/.test(ua)?[0,'Safari',/Version\/(\d+)/.exec(ua)[1]]:null)
  return `${m?`${{Edg:'Edge',OPR:'Opera'}[m[1]]??m[1]} ${m[2]}`:'A browser we do not know'} on ${os}`
}
export function makerOf(id=''){const s=String(id),v=/vendor:\s*([0-9a-f]{4}).*product:\s*([0-9a-f]{4})/i.exec(s)??/^\s*([0-9a-f]{3,4})-([0-9a-f]{3,4})-/i.exec(s);return v?`${v[1].padStart(4,'0')}:${v[2].padStart(4,'0')}`.toLowerCase():'numbers not given'}
export const nameOf=id=>({'054c:0ce6':'PlayStation 5 controller','054c:0df2':'PlayStation 5 Edge controller','054c:05c4':'PlayStation 4 controller','054c:09cc':'PlayStation 4 controller'})[makerOf(id)]??(brand(id)==='box'?'Xbox controller':'Controller')
const ORDER=Object.freeze({standard:'standard order',wire:'listed as the cable gives it, read by place','wire-sticks':'unknown order, guessed',linux:'Linux order, read by place','linux-box':'Linux order, read by place','linux-sticks':'unknown order, guessed',odd:'unknown order, guessed'})
export function result({marks=[],soon=[],buttons=0,id='',listed=COUNT,order='standard',browser='',link='',felt='',delays=[],fps=0,speed=1}={}){
  const by=m=>marks.filter(q=>q.mark===m).map(q=>q.id),name=q=>({fly:'move',look:'look round',quick:'quick attack',guard:'block',windup:'big beam',pull:'pull',push:'push',heavy:'heavy attack',wind:'harder attack',hurl:'throw the city',let:'let go of the blade',call:'call the blade home',bear:'let it out',ask:'call for light',sheet:'every move page',menu:'pause',view:'camera',world:'next world',step:'step behind',well:'gravity well',small:'smaller',big:'bigger',myself:'back to yourself'})[q]??q,line=(t,l)=>l.length?[`${t}: ${l.map(name).join(', ')}.`]:[]
  const did_=by('did'),mid=middle(delays)
  return ['Controller check',`Worked: ${did_.length} of ${marks.length}.`,...line('Button seen but no move',by('seen')),...line('Skipped',marks.filter(q=>q.mark!=='did'&&q.mark!=='seen').map(q=>q.id)),
    'Needs a friend or a beating, so not tried: give light, trade places, become one, break out, chase them up.','Lock and zoom: look for yourself.',...line('Not in this build yet',soon.filter(id=>buttonsOf(id).length)),
    `Buttons and sticks seen: ${buttons} of ${COUNT+1}.`,`Controller: ${nameOf(id)}, ${makerOf(id)}, ${listed} buttons, ${ORDER[order]??order}.`,...(doubt(order)?[doubt(order)]:[]),`Connection: ${link||'not said'}.`,`Browser: ${browser}.`,
    `Press to move: ${mid===null?'not measured':`${Math.round(mid)} ms in the middle, ${Math.round(Math.max(...delays))} ms at worst, ${delays.length} presses${speed<1?`, with the fight slowed to ${Math.round(speed*100)}%, which adds to it`:''}. The air and the screen come on top`}.`,
    `Shaking: ${felt||'not said'}.`,`Picture: ${Math.round(fps)} a second.`].join('\n')
}
// What has to be seen in the first part: seventeen buttons (the one in the middle belongs to the computer) and both sticks, all the way.
export const PARTS=Object.freeze([...Array(COUNT).keys()].filter(i=>i!==AT.ps).concat(['left','right']))

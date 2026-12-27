// The open world on the page: what it says, what it draws, and the three things you can press.
//
// Rule: nothing here decides anything. climb.mjs decides who fights, who flies and how much light each one holds. This file says it
//       in one line, draws it, and hands your presses over: Fight (or yes, or stop), All powers, Full duel.
// Mass: the loose Super Atoms and the ones that circle whoever holds them, and the dust under quick feet. No pictures are loaded.
import {TABLE,needs} from './climb.mjs'
import {upStopLine} from './up-always.mjs'
import {arrows} from './callpad.mjs'
import {makeTrace} from './run.trace.mjs'
import {makeAnswer} from './liftoff.view.mjs'
import {cell24,shadow4} from './voyage.mjs'
const {hypot,sin,cos,min,max,PI,round,floor}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2])
// The plain address is the open world. `?duel` is the fight that begins by itself, as it was before.
export const open=(search='')=>!/[?&]duel\b/.test(search)
export const TAP=[[0,0,0],[.02,0,.12]],UP=[[0,0,0],[0,1,.12]],DOWN=[[0,1,0],[0,0,.12]]
const GOLD=[1,.74,.34],SHELF='chimera.powers'

// ------------------------------------------------------------- the words
// What each number of Super Atoms opens, in the order it comes.
const GIFTS=[['blade','light blade'],['beam','beam'],['hurl','throwing the city'],['wings','flight'],['step','light step'],['well','gravity well']]
const EARNED={blade:'The light blade is yours',beam:'You can beam now',hurl:'You can tear the city up and throw it now',step:'You can step through light now',well:'You can open a gravity well now'}
const NAMES={beam:'The beam',hurl:'Throwing the city',step:'The light step',well:'The gravity well',blade:'The blade',slow:'Slow',hold:'Hold it',again:'Again'}
export function line(S,{me=0,foe='Oro'}={}){
  if(S.mood==='fight')return S.leaving>.12?`Getting away from ${foe}`:`Fighting ${foe}`
  return S.asks?`${foe} wants to spar`:'Nobody is fighting'
}
export function next(S,{me=0,touch=false,foe='Oro',time=99,pad=null}={}){
  const n=S.atoms[me]
  if(S.mood==='fight'){if(time<1.5)return '';if(n<needs.blade)return pad?`${pad.quick} ${pad.quick} ${pad.quick}. ${pad.heavy} launches, then ${pad.jump} goes after them`:touch?'Tap, tap, tap. Flick up to launch':'Click three times. Flick up to launch';return ''}
  if(!S.wings[me]&&n>=needs.wings)return pad?`Run, and hold ${pad.jump}. You will lift off`:touch?'Push the stick all the way and run. You will lift off':'Hold Shift and run. You will lift off'
  const g=GIFTS.find(([k])=>k==='wings'?!S.wings[me]:n<needs[k]);if(!g)return S.high>1500&&S.mode[me]==='air'?'':n>=TABLE.most?'':`Super Atoms ${n} of ${TABLE.most}`
  const more=needs[g[0]]-n;return `${more} more Super Atom${more>1?'s':''} for ${g[0]==='blade'||g[0]==='beam'?'the ':g[0]==='step'||g[0]==='well'?'the ':''}${g[1]}`
}
// What the old fight says on the glass that means nothing here.
const HUSH=[/^Round \d/,/^(?:Water|Ground) slam/,/^Escalation/,/^Planet ·/,/holding back!/,/\d+\/\d+ slabs/,/\d+\/12 atoms\)$/,/^Wait for the next round/,/· Planet /]
export const words=text=>HUSH.some(q=>q.test(text))?null:text

// ------------------------------------------------------------- the open world on this page
const STYLE=`
#free{position:absolute;left:18px;top:calc(max(14px,env(safe-area-inset-top)) + 62px);display:grid;gap:7px;justify-items:start;pointer-events:none;text-shadow:0 1px 5px #000c;transition:opacity .5s;max-width:min(300px,62vw)}
#free .say{font:400 19px/1.15 var(--place)}#free .next{font-size:14px;line-height:1.3;min-height:18px}
#free .dots{display:flex;gap:4px}#free .dots i{width:9px;height:9px;border-radius:50%;background:#f7efe62e;box-shadow:0 0 0 1px #0005;transition:background .3s,transform .3s}#free .dots i.on{background:#ffd98f;box-shadow:0 0 7px #ffb84f}#free .dots i.new{transform:scale(1.55)}
#free .row{display:flex;flex-wrap:wrap;gap:6px;pointer-events:auto}#free button{border:0;border-radius:10px;background:#241b1fc9;min-height:44px;padding:4px 13px;font-size:15px;line-height:1.1;touch-action:manipulation}#free button.main{background:#f7efe6;color:#241b1f;text-shadow:none;font-weight:600}#free button small{display:block;font-size:12px;opacity:.72;font-weight:400}
#free button:focus-visible{outline:2px solid #ffd98f;outline-offset:2px}
.outside #free{opacity:0;transition:none}body.alone #free .row{display:none}
body.roam #caption:not(.great){top:calc(max(14px,env(safe-area-inset-top)) + 218px)}body.roam :is(#effort,#score,#mode){display:none!important}body.roam.easy .who.o{opacity:.4}body.roam .who.o{transition:opacity .8s}
body.roam #acts [data-do=ask],body.roam.nobeam #acts :is([data-do=beam],[data-do=gather],[data-do=mend]),body.roam.nohurl #acts [data-do=hurl],body.roam.nostep #acts [data-do=step],body.roam.nowell #acts [data-do=well],body.roam.noblade #acts [data-do=bear],body.roam.nowings #acts [data-do=fall]{display:none}
@media(min-width:760px){#free .row{flex-wrap:nowrap;width:max-content}}
@media(max-width:759px){#free{left:14px;top:calc(max(14px,env(safe-area-inset-top)) + 54px);max-width:58vw}#free .say{font-size:17px}#free button{padding:4px 11px;font-size:14px}#free .dots i{width:7px;height:7px}body.roam #caption:not(.great){top:calc(max(14px,env(safe-area-inset-top)) + 272px)}}
@media(pointer:coarse){#free button small{display:none}}
@media(max-height:519px){#free{gap:4px;max-width:none}#free .next{display:none}#free .row{flex-wrap:nowrap}body.roam #caption:not(.great){top:calc(max(14px,env(safe-area-inset-top)) + 150px)}}
@media(prefers-reduced-motion:reduce){#free .dots i.new{transform:none}}`

// get: an element by its name. who: what everybody is called. me(): the body you fly. out: how light and dust are made. say: words on the glass.
export function makeFree({get,doc=document,body=doc.body,who,me,rival,touch=false,calm=false,few=1,worlds,store=null,out,say,chime=()=>{},play=()=>{},take=()=>{},cuts=[],stick=()=>null,named=()=>null}){
  const kept=()=>{try{return store?.getItem(SHELF)==='all'}catch{return false}},keep=on=>{try{store?.setItem(SHELF,on?'all':'small')}catch{}}
  const want={dare:0,quit:0,full:kept()?true:null};let S=null,mood='',shown='',glow=0,jumped=-9,clock=0,since=0,first=true,moved=false,told={},near=null,struck=-9,wound=false,long=[]
  // Somebody has a controller in their hands: what its buttons are called. null: keys or a finger.
  const pad=()=>{const n=named();return n?.jump&&n.heavy?{quick:n.strike,heavy:n.heavy,jump:n.jump}:null}
  // --- what is on the glass
  const make=(tag,cls,text)=>{const e=doc.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e}
  const box=make('section'),say_=make('div','say'),dots=make('div','dots'),next_=make('div','next'),row=make('div','row');box.id='free';box.setAttribute('aria-label','The open world')
  const lamps=Array.from({length:TABLE.most},()=>{const i=make('i');dots.append(i);return i});dots.setAttribute('role','img')
  const button=(name,key)=>{const b=make('button'),t=make('span','',name),k=make('small','',key);b.type='button';b.append(t,k);row.append(b);b.named=(v,by)=>{if(t.textContent!==v)t.textContent=v;by??=key;if(k.textContent!==by)k.textContent=by};return b}
  const fight=button('Fight','comma key'),all=button('All powers','slash key'),duel=button('Full duel','semicolon key')
  fight.classList.add('main');box.append(say_,dots,next_,row);const style=make('style');style.textContent=STYLE;body.append(style);(get('stage')??body).append(box);body.classList.add('roam')
  function press(what){
    if(!S)return;const small=S.atoms[me()]<TABLE.most||!S.wings[me()]
    if(what==='fight')S.mood==='fight'?want.quit=1:want.dare=1
    else if(what==='stop')want.quit=1
    else if(what==='all'){want.full=small;keep(small)}
    else if(what==='duel'){want.full=true;want.dare=1}
  }
  for(const [b,what] of [[fight,'fight'],[all,'all'],[duel,'duel']])b.addEventListener('click',()=>{take();press(what)})
  const KEYS={Comma:'fight',Slash:'all',Semicolon:'duel'}

  // --- what your hands ask for besides moving
  function ask(o,first_,s){
    S=s.climb;const f=s.f[me()],P=pad(),names=P&&Array.isArray(o.jobs)?[...o.jobs,...(o.on??[])]:null
    if(!names){delete o.jobs;delete o.on}
    else{ // a controller asks by name, so the path it drew for older hands is not needed. Where the stick points is where a heavy blow sends them
      if(o.jobs.includes('quick')||o.jobs.includes('heavy')||wound&&!names.includes('wind'))struck=clock;wound=names.includes('wind')
      if(clock-struck<.6){o.stroke=null;o.will=false}
      const g=stick();if(g&&(names.includes('heavy')||wound)){const x=g.x??0,y=g.y??0;o.aim=hypot(x,y)<=.35?null:Math.abs(y)>=Math.abs(x)?y>0?'up':'down':'away'}
    }
    if(hypot(...o.move)>.2||o.stroke||names?.length)moved=true
    // On a controller two arrows, held: down calls all your powers, right calls the other one out or ends the fight. Nobody else needs them here.
    // Pressed short they are the call for light and becoming one, as everywhere (callpad.mjs).
    if(P){const arrow=o.act==='ask'||o.act==='join'?o.act:null,q=arrows(long[f.i],{arrow,time:clock,all:S.atoms[f.i]>=TABLE.most&&S.wings[f.i],calling:!!f.call,busy:!!(o.stroke||o.power||o.guard||o.act&&!arrow||o.jobs?.length),push:hypot(...o.move)>.2});long[f.i]=q.memory;if(q.press)press(q.press);if(arrow||q.act)o.act=q.act}
    // One button for every blow (a controller's trigger) means the next blow of the chain. With up held, or just off the ground, the launcher.
    if(o.stroke&&!S.blade[f.i]&&(cuts.includes(o.stroke)))o.stroke=o.move[1]>.3||clock-jumped<.3?UP:o.move[1]<-.3?DOWN:TAP
    if(o.move[1]>.3)jumped=clock
    if(!first_)return o
    if(want.dare){o.dare=true;want.dare=0}if(want.quit){o.quit=true;want.quit=0}if(want.full!==null){o.full=want.full;want.full=null}
    return o
  }
  // Which world you are really over. The ground of the one you leave is let go once you are above the other's, or below your own.
  function crosses(s,here){
    const C=s.climb,k=C.over;if(!C.far||k===here||!worlds[k])return -1
    const y=s.f[C.lead].x[1],up=y+worlds[here].top[1]-worlds[k].top[1];return C.far[here]>C.far[k]+400&&(up>=0||y<0||C.far[k]<1500)?k:-1
  }

  // --- what happened, seen, heard and said
  const dust=[.72,.66,.58],water=[.8,.92,1],trace=Object.assign(makeTrace({calm,few}),{walks:false}),answer=makeAnswer({calm,few}) // steps are heard from the feet that are drawn (run.trace.mjs)
  function hear(e,s){
    const mine=e.by===me(),at=e.at,{spark,puff,flash,ringPuffs,any,tint,waves}=out,hue=e.by>=0?tint(e.by):GOLD
    if(e.type==='fist'){if(e.fist!=='jab'||!calm)play({...e,type:'swing',speed:40,energy:2e6},s)}
    else if(e.type==='foot'&&!trace.walks){
      if(e.wet){waves.push({at:[at[0],0,at[2]],age:0,k:min(.5,e.speed/160)});for(let i=0;i<3*few;i++)spark(at,add(any(4),[0,5+e.speed*.05,0]),.45,.05,water,.6,20)}
      else if(e.speed>22)puff(at,add(any(1.6),[0,1.2,0]),.25,1.2+e.speed*.05,.5+e.speed*.006,dust,min(.34,.08+e.speed*.004))
      if(e.speed>16)play({...e,type:'land',mat:6,energy:0,speed:e.speed*.5},s)
    }
    else if(e.type==='touch'){const k=min(1,(e.speed??8)/40);if(k>.12){ringPuffs(add(at,[0,-1.7,0]),[0,1,0],e.thrown?16:10,.35+k);play({...e,type:e.wet?'splash':'land',mat:6,speed:20+60*k},s)}}
    else if(e.type==='skid'){puff(add(at,[0,-1.8,0]),add(any(2),[0,1.5,0]),.4,2.6,.7,dust,.3);if(!calm)for(let i=0;i<4*few;i++)spark(add(at,[0,-1.9,0]),add(any(7),[0,5,0]),.3,.035,[2.2,1.5,.8])}
    else if(e.type==='scale'){for(let i=0;i<5*few;i++)spark(add(at,[0,-1.6,0]),any(9),.3,.04,hue.map(v=>v*2))}
    else if(e.type==='leap'){ringPuffs(add(at,[0,-1.8,0]),[0,1,0],10,.3+min(.6,e.speed/60))}
    else if(e.type==='dodge'||e.type==='dodged'){for(let i=0;i<14*few;i++)spark(at,any(12),.3,.05,hue.map(v=>v*2.2),2,0);if(e.type==='dodged'&&mine)chime([880,1174.66],.05,.05,.5)}
    else if(e.type==='breakout'){ringPuffs(at,[0,1,0],18,.8);flash(at,220,hue.map(v=>v*1.5),.35);for(let i=0;i<30*few;i++)spark(at,any(22),.45,.06,hue.map(v=>v*2.4),1.6,0);play({...e,type:'spring',energy:3e6},s);if(mine)say('You broke out',1.2)}
    else if(e.type==='rush'){for(let i=0;i<14*few;i++)spark(at,add(any(5),[0,-8,0]),.35,.05,hue.map(v=>v*2.2),2,0);play({...e,type:'swing',speed:70,energy:3e6},s)}
    else if(e.type==='wings'&&e.open){ringPuffs(add(at,[0,-1.2,0]),[0,1,0],14,.7);for(let i=0;i<16*few;i++)spark(at,add(any(9),[0,-14,0]),.5,.05,hue.map(v=>v*2.2),1.6,0);play({...e,type:'spring',energy:2e6},s)}
    else if(e.type==='wings'){for(let i=0;i<26*few;i++)spark(add(at,any(.9)),add(any(6),[0,17,0]),.7,.05,hue.map(v=>v*2.4),1.1,0);play({...e,type:'swing',speed:38,energy:9e5},s);if(mine&&!told.fell){told.fell=1;say('You let go of the sky. Jump to catch yourself',2.6)}}
    else if(e.type==='steady'){puff(add(at,[0,-1.4,0]),any(1),.4,1.6,.5,dust,.2)}
    else if(e.type==='takeoff'){ringPuffs(add(at,[0,-1.5,0]),[0,1,0],26,.9);flash(at,s.climb?.legs?.[e.by]?.till>s.time?80:260,hue.map(v=>v*1.4),.5);for(let i=0;i<40*few;i++)spark(at,add(any(16),[0,-10,0]),.8,.06,hue.map(v=>v*2.4),1.4,4);play({...e,type:'sonic'},s)
      if(mine){chime([293.66,440,587.33,880],.09,.09,2.4);say(e.first?'You are flying. Let go and you hover':'Flying',e.first?4:1.6)}}
    else if(e.type==='atom'){glow=clock;for(let i=0;i<10*few;i++)spark(at,any(7),.45,.05,GOLD.map(v=>v*2.6),2,0);if(mine){chime([587.33+58*(e.has??1)],.06,.04,.7);const g=GIFTS.find(([k])=>k!=='blade'&&k!=='wings'&&needs[k]===e.has);if(g&&!told[g[0]]){told[g[0]]=1;say(EARNED[g[0]],2.6)}}}
    else if(e.type==='shed'){for(let i=0;i<min(24,6*(e.count??1))*few;i++)spark(at,add(any(14),[0,6,0]),.7,.06,GOLD.map(v=>v*2.4),1.2,9);if(mine&&e.count>1)say(`${e.count} Super Atoms knocked loose`,1.8)}
    else if(e.type==='earn'){flash(at,300,GOLD.map(v=>v*1.6),.6);for(let i=0;i<40*few;i++)spark(at,any(13),.8,.06,GOLD.map(v=>v*2.4),1.6,0);if(mine){chime([440,587.33,880],.08,.08,2);say(e.what==='all'?'Everything is yours. Twelve Super Atoms':EARNED.blade,2.8)}}
    else if(e.type==='coming'){if(e.to===me())say('Coming in fast. Block',1.4)}
    else if((e.type==='hit'||e.type==='soak'||e.type==='spring')&&e.rush>420&&(mine||e.to===me()))say(e.type==='hit'?`${Math.round(e.speed*3.6).toLocaleString('en-US')} km/h in one blow`:e.type==='soak'?'The guard held it':'Sent right back',1.8)
    else if(e.type==='short'){if(mine)say(`${NAMES[e.what]??'That'} needs ${e.needs} Super Atoms. You hold ${e.has}`,2.2)}
    else if(e.type==='bout'){chime([220,293.66],.1,.07,1.2);say(e.why==='blow'?`${who[e.by]} struck first`:`${who[me()]} and ${who[1-me()]}, a fight`,1.8)}
    else if(e.type==='calm'){chime([440,293.66],.06,.12,1.6);say(e.why==='away'?`You got away from ${rival()}`:e.why==='asked'?`${rival()} lets you be`:'The fight is over',2.4)}
    else if(e.type==='wind'){if(mine&&!calm)play({...e,type:'swing',speed:20,energy:1e6},s)}
    else if(e.type==='full'){flash(at,120,hue.map(v=>v*1.6),.25);if(mine)chime([1174.66],.02,.05,.4)}
    else if(e.type==='comes'){flash(at,300,hue.map(v=>v*1.6),.5);for(let i=0;i<40*few;i++)spark(at,any(16),.7,.06,hue.map(v=>v*2.4),1.4,0)}
    else if(e.type==='lap'){if(mine){chime([440,587.33,880],.05,.06,1);say(e.n===1?'Once around the world':e.n===2?'Twice around the world':`${e.n} times around the world`,1.8)}}
    else if(e.type==='shore'){if(mine)say('The town. Jump',1.1)}
    else if(e.type==='up-stop'){if(mine){const l=upStopLine(e);if(l)say(l,1.8)}}
    else if(e.type==='asks')say(`${rival()} wants to spar. Say yes, or walk on`,3.4)
    else return answer.hear(e,s,out,play)
    return true
  }

  // --- the picture: every loose Super Atom, and the ones that circle whoever holds them
  const E=cell24.edges
  function atom(view,x,t,k,eye,full){
    const far=len(sub(x,eye)),w=max(.42,far*.011);view.glow(x,x,w*2.6,0,...GOLD.map(c=>c*.34*k));view.glow(x,x,w*.8,0,1.5*k,1.25*k,.8*k)
    if(!full||far>46)return;const p=shadow4(calm?1:t*.7),r=.5;for(let i=0;i<E.length;i+=few<1?6:3){const [a,b]=E[i];view.glow(add(x,p[a],r),add(x,p[b],r),.035,4,...GOLD.map(c=>c*1.1*k))}
  }
  // at(i): where body i is in this very picture. seen: how strong the rings are drawn.
  function draw(view,s,at,eye,dt,people=null){
    S=s.climb;clock=s.time;answer.draw(view,s,at,eye,dt,out,play);if(people){trace.walks=people.some(p=>p?.steps);trace.hear(people,s,out,play);trace.draw(view,s,out.tint,eye)}
    for(const a of S.loose){const rest=a.to>=0?1:min(1,(a.age??1)*3);atom(view,a.x,clock+a.id*.7,rest,eye,true)
      if(a.to<0&&len(sub(a.x,eye))>16)view.glow(add(a.x,[0,.8,0]),add(a.x,[0,12,0]),.28,4,...GOLD.map(c=>c*.13))} // a thin line of light over the ones that lie there, so a street away you know
    for(const f of s.f){if(f.within>=0)continue;const n=S.atoms[f.i],x=at(f.i),hue=out.tint(f.i),fast=min(1,len(f.v)/90),r=1.5+.25*sin(clock*1.3+f.i);if(len(sub(x,eye))>120)continue
      for(let k=0;k<n;k++){const u=clock*(calm?.35:1.1)*(k%2?1:-1)+k/n*2*PI,tip=.5*sin(k*2.4),o=[cos(u)*r,sin(u)*r*tip+.35+.5*sin(k*1.7),sin(u)*r],p=add(x,o),b=.55+.45*fast;view.glow(p,p,.15,0,...GOLD.map((c,j)=>(c*.75+hue[j]*.35)*1.7*b));view.glow(p,add(p,[-sin(u)*r*.3,0,cos(u)*r*.3],k%2?-1:1),.05,4,...hue.map(c=>c*.7*b))}}
  }

  // --- ten times a second
  function paint(s,{fresh=0}={}){
    S=s.climb;const i=me(),n=S.atoms[i],text=line(S,{me:i,foe:rival()}),fighting=S.mood==='fight';if(mood!==S.mood){mood=S.mood;since=s.time}
    if(text!==shown){shown=text;say_.textContent=text}
    const P=pad(),hint=!moved?P?`Left stick walks, ${P.jump} jumps, ${P.quick} strikes`:(touch?'Left thumb walks. Tap to strike, hold Rise to jump':'W A S D walk, Shift runs, Space jumps, click to strike'):next(S,{me:i,touch,pad:P,foe:rival(),time:s.time-since});if(next_.textContent!==hint)next_.textContent=hint
    lamps.forEach((l,k)=>{l.classList.toggle('on',k<n);l.classList.toggle('new',k===n-1&&s.time-glow<.35)});const label=`${n} of ${TABLE.most} Super Atoms`;if(near!==label){near=label;dots.setAttribute('aria-label',label)}
    fight.named(fighting?'Stop':S.asks?'Yes':'Fight',P?'hold →':undefined);const small=n<TABLE.most||!S.wings[i];all.named(small?'All powers':'Start small',P?small?'hold ↓':'in Options':undefined);all.hidden=fighting;duel.hidden=fighting||!small||!!P
    const c=body.classList;c.toggle('easy',!fighting);for(const [k,name] of [['blade',S.blade[i]],['beam',n>=needs.beam],['hurl',n>=needs.hurl],['step',n>=needs.step],['well',n>=needs.well],['wings',S.wings[i]]])c.toggle('no'+k,!name)
    const w=get('whisper');if(w&&/W A S D|left thumb flies/.test(w.textContent))w.textContent=touch?'Left thumb walks and runs. On the right, tap to strike, flick up to launch':''
    const rise=riseWord(S.wings[i]);if(rise)rise()
  }
  let risen=null;const riseWord=wings=>wings===risen?null:()=>{risen=wings;for(const b of doc.querySelectorAll('[data-do]'))if(b.dataset.do==='rise')b.textContent=wings?'Rise':'Jump'}
  // Calm and a little way off, nobody stares at anybody.
  const apart=(f,o)=>S?.mood==='calm'&&len(sub(f.x,o.x))>14
  // The same three for a menu, in the shape other parts of the page use.
  const options=()=>[{id:'fight',name:'Fighting',on:()=>S?.mood==='fight',flip:()=>press('fight')},{id:'powers',name:'All powers',on:()=>!!S&&S.atoms[me()]>=TABLE.most&&S.wings[me()],flip:()=>press('all')}]
  return {ask,twice:()=>!!pad()&&clock-struck<.6,press,options,crosses,hear,draw,paint,apart,words,KEYS,get want(){return want},get box(){return box}}
}

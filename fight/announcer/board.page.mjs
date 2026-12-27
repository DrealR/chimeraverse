// The announcer on the page: the names beside the fighters, the voice, the room it makes in the sound, and the one press that turns it off.
// What to say is saying.mjs, what a move is called is moves.mjs, how long a name stands is tag.mjs, how far the music goes down is duck.mjs. Here is only the drawing and the wiring.
//
// Rule: it reads the fight and never touches it.
// Rule: everything that a name or a sentence holds goes on the page as text, never as markup. The signs of the buttons are drawn by the page itself.
// Rule: 0 turns the announcer off and on again. The words stay on the screen either way.
import {makeList,makeEar,growing} from './moves.mjs'
import {makeTeller,TICK} from './saying.mjs'
import {makeTags,place} from './tag.mjs'
import {makeDuck,loud,recall,step,STEPS,FULL,gain} from './duck.mjs'
import {makeVoice} from './voice.mjs'
import {rows} from './rows.mjs'
const {max,min,round}=Math,KEPT='chimera_voices_2'
export const STYLE=`#names{position:absolute;inset:0;overflow:hidden;pointer-events:none}body.alone #names,.outside #names{display:none}
#names>div{position:absolute;left:0;top:0;display:grid;justify-items:start;gap:3px;max-width:min(300px,74vw);opacity:0;color:var(--ink);text-shadow:0 1px 3px #000e,0 2px 14px #000b;will-change:transform,opacity}
#names p{margin:0;display:flex;align-items:center;gap:8px;white-space:nowrap;font:400 21px/1.15 var(--place)}#names .big p{font-size:27px}
#names small{font:400 15px/1.3 system-ui,sans-serif;color:#f7efe6;background:#0b0d12a8;border-radius:7px;padding:3px 8px;text-shadow:none}#names small:empty,#names span:empty{display:none}
#names i{display:block;width:100%;height:3px;border-radius:2px;background:var(--of,#fff3dc);box-shadow:0 0 6px #0009;transform-origin:0 50%}#names .left{justify-items:end}#names .left i{transform-origin:100% 50%}
#names span{display:inline-flex;gap:3px}#names kbd{font:600 13px/1 system-ui,sans-serif;display:inline-grid;place-items:center;min-width:26px;height:26px;box-sizing:border-box;padding:0 7px;border-radius:8px;background:#0b0d12c9;box-shadow:inset 0 0 0 1.5px #f7efe68c;color:var(--ink);text-shadow:none}
#voices{position:absolute;right:150px;top:106px;z-index:2;width:252px;box-sizing:border-box;padding:12px 14px 10px;border-radius:14px;background:#241b1ff2;color:var(--ink);font-size:14px;display:grid;gap:8px;touch-action:manipulation}#voices[hidden]{display:none}#voices h2{font:400 19px/1.25 var(--place);margin:0}
:is(#voices,#radio) .shoutrow{display:grid;gap:4px}:is(#voices,#radio) .shoutrow p{margin:0;color:var(--soft);font-size:13px;line-height:1.35}:is(#voices,#radio) .shoutrow p:empty{display:none}
#voices label{display:grid;grid-template-columns:4.4em 1fr 1.4em;align-items:center;gap:8px;min-height:44px}#voices input{width:100%;margin:0;height:44px;accent-color:var(--ink);background:none}#voices output{text-align:right;font-variant-numeric:tabular-nums}
:is(#voices,#radio) .shoutrow button{border:0;border-radius:9px;background:var(--bubble);color:inherit;font:inherit;padding:0 11px;min-height:44px}:is(#voices,#radio) .shoutrow button[aria-pressed=true]{background:var(--ink);color:var(--ground)}
@media(max-width:759px){#voices{right:12px;left:12px;top:150px;width:auto}#names p{font-size:19px}#names .big p{font-size:23px}#names small{font-size:14px}}`
// A browser that a test drives has no business talking in somebody's room: muting it does not mute the voice of the device. A test brings a pretend one.
const mouth=()=>{const q=globalThis.speechSynthesis??null;return globalThis.navigator?.webdriver===true&&!q?.pretend?null:q}
// The keys of the fight, for a build without the controller room. The other one brings its own signs.
// For a page whose controller room cannot say it yet: the buttons when a controller is in the hand, the key when it is a keyboard, nothing for a finger.
export const plainMark=(id,{using=false,touch=false,buttons=()=>[]}={})=>{if(!id)return null;if(using){const b=buttons(id);return b?.length?{id,device:'play',buttons:b}:null}return !touch&&KEYS[id]?{id,device:'keys',buttons:[],text:KEYS[id]}:null}
const KEYS={quick:'Arrow keys',heavy:'Z + arrow keys',guard:'F',charge:'G',beam:'1',well:'2',hurl:'3',step:'4',pull:'5',push:'6',grab:'J',bear:'Z',ask:'R',give:'V',mend:'X',tag:'B',join:'N',boost:'Shift',jump:'Space',rise:'Space',drop:'C'}
const NONE='This device has no voice of its own, so the words stay on the screen.'

// game: worth, watch, still, left, from the voice that was there before. names(i), tint(i), button(id) and glyph(b,kind) come from the page. ears: fight/hear.mjs.
export function makeShout({game={},names=i=>`Number ${i+1}`,tint=()=>[1,.9,.75],full=0,ears=null,button=null,glyph=null,wake=()=>{},practice=false,calm=false,touch=false,doc=globalThis.document,synth=mouth(),Utter=globalThis.SpeechSynthesisUtterance??null,store=globalThis.localStorage}={}){
  const list=makeList(),ear=makeEar(list),teller=makeTeller({moves:list,names,game,full,shouts:true,fills:!practice,own:()=>view?.mine?view.me:-1}),tags=makeTags({practice,calm}),duck=makeDuck(),mix=recall((()=>{try{return store?.getItem(KEPT)}catch{return null}})())
  let recorded=null,line=null,alive=false,t=0,tick=null,last=[],view=null
  const voice=makeVoice({synth,Utter,recorded:q=>recorded?.(q)??null}),keep=()=>{try{store?.setItem(KEPT,JSON.stringify(mix))}catch{}}
  const make=(tag,more={},...kids)=>{const e=doc.createElement(tag);for(const [k,v] of Object.entries(more))k in e?e[k]=v:e.setAttribute(k,v);e.append(...kids);return e},get=id=>doc.getElementById(id)
  // ---- the names
  const box=make('div',{id:'names'});box.setAttribute('aria-hidden','true');const slots=new Map
  const slotOf=who=>{let q=slots.get(who);if(q)return q;const sign=make('span'),word=make('b'),does=make('small'),bar=make('i'),el=make('div',{},make('p',{},sign,word),does,bar);word.style.fontWeight='inherit';box.append(el);q={el,sign,word,does,bar,was:'',wide:0,tall:0,shown:''};slots.set(who,q);return q}
  function signOf(m){if(!m||m.device==='touch')return [];if(m.buttons?.length&&glyph)return m.buttons.map(b=>{const e=make('span');e.innerHTML=glyph(b,m.device);return e});return m.text?[make('kbd',{},String(m.text))]:[]}
  // The button that was pressed, if it is one of those that lead to this move. Else the usual one.
  function markFor(move){if(touch&&!button||!move.by.length)return null;if(!button)return KEYS[move.by[0]]?{device:'keys',buttons:[],text:KEYS[move.by[0]]}:null
    let now=null;try{now=button()}catch{}if(now&&move.by.includes(now.id))return now;for(const id of move.by){let m=null;try{m=button(id)}catch{}if(m)return m}return null}
  function paint(dt,s,{see,at,size}){
    tags.step(dt);const looks=tags.look(),used=new Set
    for(const q of looks){const e=slotOf(q.who),p=at(q.who),a=p&&see(p),b=p&&see([p[0],p[1]+1,p[2]]);used.add(q.who)
      const key=[q.id,q.does,q.mark?.text,q.mark?.device,q.big>2,q.side].join('|');if(key!==e.was){e.was=key;e.word.textContent=q.name;e.does.textContent=q.does;e.sign.replaceChildren(...signOf(q.mark));e.el.className=(q.big>2?'big':'')+(q.side<0?' left':'');const c=tint(q.who),m=max(...c,1e-3);e.el.style.setProperty('--of',`rgb(${c.map(v=>round(110+145*min(1,max(0,v/m)))).join(',')})`);e.wide=e.el.offsetWidth||q.name.length*12+40;e.tall=e.el.offsetHeight||34;const u=size.column;column=u?.offsetWidth?{x:u.offsetLeft,top:u.offsetTop,end:u.offsetTop+u.offsetHeight}:null}
      // Beside the body, however near the camera is: half a body and a little more.
      const thin=size.wide<760&&!!q.mine,head=thin&&a?see([p[0],p[1]+3.4,p[2]]):null,half=a&&b?min(size.wide*.2,Math.hypot(a.x-b.x,a.y-b.y)*.85):0,spot=head?{x:head.x,y:head.y}:a?{x:a.x+q.side*half,y:a.y-half*.7}:q.mine?{x:size.wide/2,y:size.tall*.6}:null,k=q.size,w=place(spot,{wide:e.wide*k,tall:e.tall*k,side:q.side,theirs:!q.mine,over:!!head},{...size,column:size.column?column:null,top:touch?120:110,bottom:touch?210:150});last[q.who]=!!w
      const show=w?q.show.toFixed(2):'0';if(show!==e.shown)e.el.style.opacity=e.shown=show;if(!w)continue
      e.el.style.transformOrigin='0 0';e.el.style.transform=`translate(${w.x.toFixed(1)}px,${(w.y-q.rise*5).toFixed(1)}px) scale(${k.toFixed(3)})`;e.bar.style.transform=`scaleX(${(q.k>0?max(.04,q.k):1).toFixed(3)})`;e.bar.style.opacity=q.k>0?'1':'.55'}
    for(const [who,e] of slots)if(!used.has(who)&&e.shown!=='0'){e.shown='0';e.el.style.opacity='0';e.was=''}
  }
  const sideOf=(who,s)=>{const o=s.f.find(f=>f&&f.i!==who),p=view?.at(who),q=o&&view?.at(o.i),a=p&&view.see(p),b=q&&view.see(q);return a&&b?a.x<=b.x?-1:1:who?1:-1}
  const mine=(who)=>!!view?.mine&&who===view.me,shown=who=>!view||view.foe<0||who===view.me||who===view.foe // among many, only you and the one you are up against
  // ---- once for every step of the fight
  function hear(events,s){
    if(!s?.f?.length||!Number.isInteger(s.tick))return;const gone=tick===null?1:s.tick-tick;tick=s.tick;t+=min(12,max(0,gone))*TICK
    for(const c of ear.hear(events,s,t))if(shown(c.who))tags.came({who:c.who,move:c.move,mine:mine(c.who),lead:c.who===view?.me,mark:mine(c.who)?markFor(c.move):null,side:sideOf(c.who,s)})
    if(!alive)return
    teller.hear(events,s);for(const q of teller.news()){if(q.kind==='call')line=q;const spoke=voice.say({...q,role:q.kind==='shout'?'fighter':'announcer'},{volume:loud(mix.voices),note:s.f[q.who]?.note});if(spoke&&voice.words&&q.kind==='call')line={...q,say:voice.words}}
  }
  // ---- the row in the sound panel, or a small panel of our own
  const head=make('button',{id:'shout',type:'button',title:'0'}),panel=make('section',{id:'voices',hidden:true},make('h2',{},'Sound levels')),plain=!ears?.levels;let placed=false,opener=null
  const said=make('p'),toggle=make('button',{type:'button'}),sliders={}
  const slide=(k,label)=>{const out=make('output',{},String(mix[k])),input=make('input',{type:'range',min:'0',max:String(STEPS),step:'1'});input.value=String(mix[k]);input.setAttribute('aria-label',label);input.addEventListener('input',()=>set(k,Number(input.value)));input.addEventListener('pointerup',()=>input.blur?.());sliders[k]={input,out};return make('label',{},label,input,out)}
  function set(k,v){mix[k]=step(v);sliders[k].input.value=String(mix[k]);sliders[k].out.textContent=String(mix[k]);if(k==='voices'){voice.level?.(loud(mix.voices));if(mix[k]===0)voice.stop()};aim=null;keep()}
  function face(){for(const b of [head,toggle]){b.textContent=mix.on?'Announcer on':'Announcer off';b.setAttribute('aria-pressed',String(mix.on))}said.textContent=synth&&Utter&&(voice.names.length||!voicesKnown())?'':NONE}
  const voicesKnown=()=>{try{return synth.getVoices().length>0}catch{return true}}
  function flip(on=!mix.on){mix.on=!!on;if(!mix.on)voice.stop();voice.quiet(!heard());face();keep();return mix.on}
  const heard=()=>mix.on&&ears?.on!==false
  function furnish(){placed=true;const radio=get('radio'),util=get('util'),row=make('div',{className:'shoutrow'},slide('voices','Voices'),toggle,said)
    if(radio){radio.append(row);rows.push({box:sliders.voices.input,nudge:d=>set('voices',mix.voices+d)},{box:toggle})}
    else{panel.append(slide('music','Music'),slide('hits','Hits'),row);get('stage')?.append(panel);opener=make('button',{id:'levels',type:'button'},'Sound levels');opener.setAttribute('aria-expanded','false');opener.addEventListener('click',()=>{wake();panel.hidden=!panel.hidden;opener.setAttribute('aria-expanded',String(!panel.hidden));face()})}
    const after=get('tune')??get('sound');if(after?.after)after.after(...[head,opener].filter(Boolean));else util?.append(...[head,opener].filter(Boolean));face()}
  for(const b of [head,toggle])b.addEventListener('click',()=>{wake();flip();b.blur?.()})
  get('hurts')?.after?.(box);if(!box.parentNode)get('stage')?.append(box);(doc.head??doc.body).append(make('style',{},STYLE))
  doc.addEventListener?.('visibilitychange',()=>{if(doc.hidden)voice.stop()})
  let aim=null
  // ---- once a picture. ok: a fight can be seen, and nobody is on the way to another world
  function draw(dt,s,{ok=true,see=()=>null,at=()=>null,me=0,foe=-1,mine:own=false,size={wide:1280,tall:800}}={}){
    if(!placed)furnish();view={see,at,me,foe,mine:own};if(alive&&!ok){teller.clear();voice.stop();line=null}alive=!!ok
    if(s?.f)for(const f of s.f){const g=f&&!f.out&&shown(f.i)?growing(f):null;if(g)tags.hold(f.i,{move:list.get(g.id),k:g.k,mine:mine(f.i),lead:f.i===me,mark:mine(f.i)?markFor(list.get(g.id)):null,side:sideOf(f.i,s)})}
    paint(dt,s,{see,at,size});mixStep(dt)
  }
  function mixStep(dt){voice.quiet(!heard());voice.step(dt)
    const to=duck.step(dt,voice.talking&&heard(),mix.voices);if(to)low=to;if((to||!aim)&&ears?.room){aim=low;const own_=k=>plain?gain(2.5*(mix[k]-FULL))*(mix[k]>0):1;ears.room({music:low.music*own_('music'),hits:low.hits*own_('hits'),tau:low.tau})}
  }
  let low={music:1,hits:1,tau:.05},column=null
  let debut=true
  function arena(id,weight,reset=false,dt=0){
    if(!placed)furnish()
    if(debut){debut=false;try{if(JSON.parse(store?.getItem(KEPT)??"null")?.on==null){mix.on=true;face()}}catch{}}
    if(reset){voice.stop();line=null;alive=false;for(const item of slots.values())item.el.style.opacity=item.shown="0"}
    mixStep(dt)
    return false
  }
  return {arena,hear,draw,flip,set,moves:list,
    // For the words on the glass (fight/crier.mjs): the next sentence, once. seen: what only the page could see, such as light that leans. busy: other big words are up, so this one is only heard.
    tell(seen=[],busy=false){for(const q of seen)teller.note(q.id,q.who);const q=line;line=null;return busy?null:q},
    unlock(){voice.unlock();},get on(){return mix.on},get levels(){return {...mix}},get talking(){return voice.talking},get voices(){return voice.names},get low(){return duck.low},practice(on){tags.practice(on)},
    // Later: (line) => null, or {start(done), stop()} for a line somebody has recorded. line.role is 'fighter' or 'announcer', line.who is who, line.say the words.
    set recorded(f){recorded=typeof f==='function'?f:null},
    options:[{id:'announcer',name:'Announcer',on:()=>mix.on,flip:()=>flip()}]}
}

// The player's hands on the camera, on the page: the mouse, the wheel, a trackpad, the keys, a pad and fingers go in, and one picture comes out.
//
// Rule: who holds the camera is one small law (who-rattle), and how it moves is another (freelook.mjs). This file only listens and passes on.
//       While a hand has the camera the game's own cameras are not asked at all, so none of them can turn it.
// Rule: whatever is not on the page, or not allowed there, is done without: no pointer lock, no storage, no buttons.
// Mass: none. A dot, a line of words and five small buttons.
import {begin,step as move,shotOf,rise,turn,vantage,PLACES,REST_TILT,CLOSE} from './freelook.mjs'
import {who} from './who-rattle/laws.mjs'
import {mean as means,fresh as nobody} from './look-lock/mean.mjs'
import {lens,opening} from './voyage.mjs'
const {hypot,abs,min,max,exp,log,tan,floor,sin,cos}=Math
export const KEEP='chimera.look',AWAY=90            // where the settings live, and how long nobody is there before the film may have the picture again, s
export const BASE=Object.freeze({speed:1,flipX:false,flipY:false,drift:true,swipe:true}) // speed .3 to 3. drift: back behind you while you fly. swipe: two fingers on a trackpad look round, and pinch to zoom
const MOUSE=.0034,FINGER=.0062,LOCKED=.0024,TURN=2,ZOOM=1.5,FLICK=2.6,BRIEF=.22 // a flick of the stick: at least this fast, rad/s, and over in this time, s
const bound=(v,a,b)=>max(a,min(b,v)),num=v=>Number.isFinite(v)?v:0
export function settingsFrom(text){let o=null;try{o=JSON.parse(text)}catch{}
  const s={...BASE};if(!o||typeof o!=='object')return s
  if(Number.isFinite(o.speed))s.speed=bound(o.speed,.3,3);for(const k of ['flipX','flipY','drift','swipe'])if(typeof o[k]==='boolean')s[k]=o[k];return s}
// Two fingers on a trackpad, or a wheel. Asked once, when a swipe begins.
export const swiped=e=>!e.ctrlKey&&!e.deltaMode&&abs(num(e.deltaX))+abs(num(e.deltaY))<40&&(!!e.wheelDeltaY&&e.wheelDeltaY===-3*e.deltaY||!!e.wheelDeltaX&&e.wheelDeltaX===-3*e.deltaX)

export const WORDS=Object.freeze({
  free:touch=>`Free camera. Your body fights by itself, and it can be hurt. ${WORDS.home(touch)}`,
  freeWatch:touch=>`Free camera. ${WORDS.home(touch)}`,home:touch=>touch?'Press Come back to return.':'Press 7 or the next camera to come back.',
  lock:n=>`Locked on ${n}. Press again to let go.`,unlock:'Lock off. Your moves go where you look.',nobody:'Nobody near. The view is behind you.',
  mouse:'The mouse looks round now. Escape lets it go.',trip:'Between worlds the camera stays with you.',
  keys:'Right drag or two fingers look round. Wheel or pinch zooms. 9 locks on, 0 goes behind you, 7 is the free camera.',
})

export function makeReins({calm=false,touch=false,store=null,page=globalThis.document,say=()=>{},name=()=>'them',leave=()=>{},back=()=>{},place='shoulder'}={}){
  let arm=null,taken=false,held=0,hand=1e9,still=1e9,was=false,wasMine=false,wasTrip=false,press={},near_=1,dot_=v=>v,spin=[0,0],pull=1,swipe=null,push=null,flown=false,world=null,locked=false,freed=-1e9,now=0,ui=null,opening_=true,spot=PLACES[place]??PLACES.shoulder,tell=null,meant=nobody()
  let set=(()=>{try{return settingsFrom(store?.getItem(KEEP))}catch{return {...BASE}}})()
  const keep=()=>{try{store?.setItem(KEEP,JSON.stringify(set))}catch{}ui?.paint()}
  const ask=(what,on=true)=>{press[what]=on;taken=true;still=0}
  const turnBy=(x,y,k)=>{if(!Number.isFinite(x+y))return;spin[0]+=x*k*set.speed*(set.flipX?-1:1);spin[1]-=y*k*set.speed*(set.flipY?-1:1)}

  // ---------------------------------------------------------------- hands
  // A wheel comes closer or goes farther. Two fingers on a trackpad look round, and their pinch zooms: the browser calls that a wheel with ctrl held.
  function wheel(e){
    const t=num(e.timeStamp)/1000;if(!swipe||t-swipe.t>.25)swipe={on:set.swipe&&swiped(e)};swipe.t=t;taken=true
    if(swipe.on&&!e.ctrlKey){turnBy(num(e.deltaX),num(e.deltaY),.0032);return}
    pull*=exp(bound(num(e.deltaY)*(e.deltaMode===1?16:1)*(e.ctrlKey?6:1),-600,600)*.0012)
  }
  // Returns true if the key was one of the camera's own.
  function key(e){
    if(e.code==='Escape')return locked||now-freed<.4
    if(e.code==='Digit0'||e.code==='Home'){if(!e.repeat)ask('centre');return true}
    if(e.code==='Digit9'){if(!e.repeat)ask('lock');return true}
    if(e.code==='Digit7'){if(!e.repeat)ask('free');return true}
    if(e.code==='Digit8'){if(!e.repeat)mouse();return true}
    return e.code==='Minus'||e.code==='Equal'||e.code==='NumpadAdd'||e.code==='NumpadSubtract'
  }
  // The mouse itself turns the view, with no button held. Only a browser may give it, and Escape always takes it back.
  const sky=()=>page?.getElementById?.('sky')
  function mouse(){const el=sky();if(locked){page.exitPointerLock?.();return}if(!el?.requestPointerLock)return;try{Promise.resolve(el.requestPointerLock()).catch(()=>{})}catch{}}
  page?.addEventListener?.('pointerlockchange',()=>{const on=!!page.pointerLockElement;if(locked&&!on)freed=now;if(on&&!locked)say(WORDS.mouse,3);locked=on;ui?.paint()})
  page?.addEventListener?.('mousemove',e=>{if(locked){taken=true;turnBy(num(e.movementX),num(e.movementY),LOCKED)}})
  // A controller comes as named jobs: look, how fast, and zoom, from -1 nearer to 1 farther. Lock and view are single presses and come through ask and next.
  function padded(stick,dt){
    const g=stick?.look??[0,0],x=num(g[0]),y=num(g[1]);if(x||y){push??={t:0,x:0,y:0,on:arm?.on};push.t+=dt;if(abs(x)>abs(push.x))push.x=x;push.y=max(push.y,abs(y))}else if(push){if(arm?.lock&&arm.on===push.on&&push.t<=BRIEF&&abs(push.x)>=FLICK&&abs(push.x)>push.y)press.next=push.x*(set.flipX?-1:1)>0?1:-1;push=null}
    const z=bound(num(stick?.zoom),-1,1);if(z)pull*=exp(z*ZOOM*dt);if(!x&&!y)return z!==0
    spin[0]+=x*dt*set.speed*(set.flipX?-1:1);spin[1]+=y*dt*set.speed*(set.flipY?-1:1);return true
  }

  // ---------------------------------------------------------------- one picture
  // Null: the game's own camera has it. Anything else is the picture, and nobody else is to change it.
  function step(dt,s){
    now+=dt;const {look,keys,stick,inside,mine,trip}=s,has=c=>keys.has(c)?1:0
    if(!inside){held=0;ui?.root.classList.toggle('on',false);return null}
    // whose hands are on what
    const q=has('KeyE')-has('KeyQ');if(q)spin[0]+=q*TURN*dt*set.speed
    const z=has('Minus')+has('NumpadSubtract')-has('Equal')-has('NumpadAdd');if(z)pull*=exp(z*ZOOM*dt)
    const padOn=padded(stick,dt),asks=look.asks||padOn||q!==0||z!==0||spin[0]!==0||spin[1]!==0||pull!==1;if(asks||mine)taken=true
    still=asks||look.fingers?0:min(still+dt,s.idle)
    if(trip&&arm?.free){press.free=true;say(WORDS.trip,2)}
    if(press.free&&!arm?.free&&trip){press.free=false;say(WORDS.trip,2)}
    const later=!!(press.free&&press.lock&&arm&&!arm.free);if(later)press.free=false;if(arm?.free)press.lock=false // two presses in one picture: the lock first, then the free camera
    const free=!!arm?.free!==!!press.free,to=who(min(255,max(0,floor(still))),(free?2:0)|(taken?4:0)|(mine?8:0))
    if(still>=AWAY&&!mine&&!free)taken=false
    if(!to){held=0;arm=null;meant=nobody();press={};spin=[0,0];pull=1;was=false;paint(null,s);return null}
    // what the hands did, in turns of the view
    const got=look.take(dt),k=touch?FINGER:MOUSE;if(got.drag[0]||got.drag[1])turnBy(got.drag[0],got.drag[1],k*bound(900/max(got.size[1],1),.8,1.6));if(got.face&&!mine)press.face=true // while they fly, two quick taps are two blows and turn nothing
    const x=has('KeyD')-has('KeyA')+num(s.pad?.x)+num(stick?.x),f=has('KeyW')-has('KeyS')+num(s.pad?.y)+num(stick?.y),y=has('Space')-has('KeyC')+num(s.rise)+num(stick?.rise),me=s.hero,fast=!!(has('ShiftLeft')||has('ShiftRight')||s.boost||stick?.boost)
    world={hero:{x:me.x,v:me.v,face:me.face},foes:s.foes,target:s.target,solid:s.solid,low:s.low,aspect:s.aspect,calm,drift:set.drift,travel:!!trip||mine&&!s.thrown&&hypot(x,y,f)>.1,way:trip?s.way.map(v=>v*90):null,boost:fast,room:s.room,size:s.size>0?s.size:1}
    if(!arm){ // it starts from the picture there is
      const eye=s.shot?lens(s.shot).eye:null,far=eye?hypot(...eye.map((v,i)=>v-me.x[i])):spot
      const first=opening_&&mine&&!asks&&!trip?vantage(world,{dist:spot}):null // the very first picture of a body that is theirs: nobody chose a view yet, so it is a good one
      arm=first?begin({...first,dist:spot,place:spot}):{...begin({yaw:s.shot?.yaw??0,tilt:s.shot?.tilt??REST_TILT,dist:mine?spot:bound(far,CLOSE,60),place:spot,eye,wide:s.shot?.wide,lean:s.shot?.lean}),set:!mine}
      arm=move(arm,{},world,0) // stand where the picture is first, so that what the hand does shows in this very picture
    }
    opening_=false;if(pull!==1||got.zoom!==1)flown=mine
    if(mine&&!wasMine&&!flown&&!arm.free&&!asks&&hand>1&&arm.dist>40)press.centre=true // they zoomed out to watch, and now took the body: it has to be there to be flown
    if(trip&&!wasTrip&&set.drift&&!asks&&hand>1)press.ahead=true
    wasMine=mine;wasTrip=!!trip
    const input={turn:near_===1?spin:spin.map(v=>v/near_),zoom:pull,pinch:got.zoom,centre:!!press.centre,ahead:!!press.ahead,lock:!!press.lock,free:!!press.free,face:!!press.face,next:press.next??0,fly:[x,y,f],fast}
    if(press.centre)arm={...arm,place:spot}
    const before=arm;arm=move(arm,input,world,dt)
    hand=input.turn[0]||input.turn[1]||input.zoom!==1||input.pinch!==1||arm.free?0:hand+dt;{const q=exp(-dt/.1);swing=[swing[0]*q+input.turn[0],swing[1]*q+input.turn[1]]}
    choose(before,shotOf(arm,world),s,dt)
    if(input.lock)say(arm.lock?WORDS.lock(name(arm.on)):before.lock?WORDS.unlock:WORDS.nobody,1.8)
    else if(before.lock&&arm.lock&&arm.on!==before.on)say(WORDS.lock(name(arm.on)),1.2);else if(before.lock&&!arm.lock)say(WORDS.unlock,1.2)
    if(input.free){if(arm.free){tell=mine?WORDS.free(touch):WORDS.freeWatch(touch);was=mine;leave()}else{tell=null;if(was)back();was=false}}
    press=later?{free:true}:input.free&&input.centre?{centre:true}:{};spin=[0,0];pull=1;held=to;const shot=shotOf(arm,world);paint(shot,s);return shot
  }

  // Whom the look means (look-lock/mean.mjs), from the lens and the dot of this very picture. A lock goes along when your own hand looks at somebody else.
  // swing: how far your own hand has turned it in the last tenth of a second. A tremble comes to nothing there, a look does not.
  let swing=[0,0]
  function choose(before,shot,s,dt){
    if(arm.free){meant=nobody();return} // also while nobody flies: the first press has its answer ready
    const q=lens(shot),{ty}=opening(shot.wide,s.aspect),up=bound(tan(turn(shot.tilt,arm.tilt-REST_TILT)),-.8*ty,.8*ty),u=[q.r[1]*q.f[2]-q.r[2]*q.f[1],q.r[2]*q.f[0]-q.r[0]*q.f[2],q.r[0]*q.f[1]-q.r[1]*q.f[0]]
    if(arm.lock&&!before?.lock&&meant.on>=0&&s.foes.some(f=>f.i===meant.on&&!f.friend))arm={...arm,on:meant.on} // the press takes the one who is meant already
    if(arm.lock&&meant.on!==arm.on){meant={...nobody(),on:arm.on};swing=[0,0]} // a flick went to the next one: that turn is spent
    const d=q.f.map((v,k)=>v+u[k]*up),far=hypot(...d);lens_={off:q.eye.map((v,k)=>v-s.hero.x[k]),d:d.map(v=>v/far)}
    meant=means(meant,{eye:q.eye,d,x:s.hero.x,all:s.foes,solid:s.solid,dt,frame:{f:q.f,r:q.r,ty,tx:ty*s.aspect},holds:s.holds??-1,round:s.round??0,keeps:arm.lock,hand:hypot(...swing)>.02})
    if(arm.lock&&meant.on>=0&&meant.on!==arm.on)arm={...arm,on:meant.on}
  }
  // They may have gone behind the lens since that picture: the press asks once more.
  let lens_=null;const before_=(p,x)=>{if(!lens_)return true;const v=p.map((w,k)=>w-x[k]-lens_.off[k]),l=hypot(...v);return l<1e-3||(v[0]*lens_.d[0]+v[1]*lens_.d[1]+v[2]*lens_.d[2])/l>.4}
  const ahead=()=>{const t=bound(arm.tilt-REST_TILT,-1.5,1.5);return [sin(arm.yaw)*cos(t),sin(t),-cos(arm.yaw)*cos(t)]}

  // ---------------------------------------------------------------- what the page shows of it
  // A dot where your moves go, while they go somewhere by themselves. It opens when somebody is in it.
  function paint(shot,s){
    if(!ui)return;ui.root.classList.toggle('on',!!s);page.body?.classList?.toggle('reins-free',!!shot&&!!arm.free);ui.dot.style.opacity=shot&&s.mine&&!arm.lock&&!arm.free&&!s.busy?1:0
    if(!shot){ui.words.textContent='';ui.words.hidden=true;if(ui.free||ui.lock){ui.free=ui.lock=false;ui.paint()}return}
    const {ty}=opening(shot.wide,s.aspect),up=tan(turn(shot.tilt,arm.tilt-REST_TILT))/ty;ui.dot.style.top=(50-50*bound(dot_(up),-.8,.8)).toFixed(2)+'%';ui.dot.classList.toggle('sees',meant.on>=0)
    if(ui.free!==!!arm.free||ui.lock!==arm.lock){ui.free=!!arm.free;ui.lock=arm.lock;ui.paint()}
    const line=arm.free&&tell||'';if(ui.words.textContent!==line){ui.words.textContent=line;ui.words.hidden=!line}
  }
  function dress(){
    const stage=page?.getElementById?.('stage');if(!stage?.append||!page.createElement)return
    const el=(tag,cls,text)=>{const e=page.createElement(tag);e.className=cls;if(text)e.textContent=text;return e},css=page.createElement('style');css.textContent=CSS;page.head?.append?.(css)
    const root=el('div',touch?'reins touch':'reins'),dot=el('div','reins-dot'),words=el('div','reins-words'),row=el('div','reins-row'),sheet=el('div','reins-sheet');words.hidden=sheet.hidden=true;words.setAttribute?.('role','status');dot.setAttribute?.('aria-hidden','true');sheet.setAttribute?.('role','group');sheet.setAttribute?.('aria-label','How looking feels')
    const button=(text,key,act)=>{const b=el('button','',text);b.type='button';if(key)b.title=key;b.addEventListener('click',()=>{act();b.blur?.()});return b}
    const lock=button('Lock on','9',()=>ask('lock')),centre=button('Behind me','0',()=>ask('centre')),free=button('Free camera','7',()=>ask('free')),gear=button('Look','',()=>{sheet.hidden=!sheet.hidden;ui.paint()})
    row.append(lock,centre,free,gear)
    const label=el('label','','Speed'),range=page.createElement('input');range.type='range';range.min='0.3';range.max='3';range.step='0.1';range.addEventListener('input',()=>{set={...set,speed:bound(+range.value||1,.3,3)};keep()});label.append(range);sheet.append(label)
    const flips=options().map(o=>{const b=button(o.name,'',()=>o.flip());sheet.append(b);return [b,o]}),lines=el('p','',touch?'Drag on the right to look. Pinch to zoom.':WORDS.keys);sheet.append(lines)
    if(!touch)sheet.append(button('Mouse looks round','8',mouse))
    root.append(dot,words,row,sheet);stage.append(root)
    ui={root,dot,words,free:null,lock:null,paint(){lock.setAttribute('aria-pressed',String(!!arm?.lock));lock.textContent=arm?.lock?'Let go':'Lock on';free.setAttribute('aria-pressed',String(!!arm?.free));free.textContent=arm?.free?'Come back':'Free camera';gear.setAttribute('aria-expanded',String(!sheet.hidden));range.value=String(set.speed);for(const [b,o] of flips)b.setAttribute('aria-pressed',String(o.on()))}};ui.paint()
  }
  // The same switches, for anybody's menu.
  const flip=k=>()=>{set={...set,[k]:!set[k]};keep()}
  const options=()=>[{id:'look-y',name:'Flip up and down',on:()=>set.flipY,flip:flip('flipY')},{id:'look-x',name:'Flip left and right',on:()=>set.flipX,flip:flip('flipX')},{id:'look-drift',name:'Drift behind me',on:()=>set.drift,flip:flip('drift')},...touch?[]:[{id:'look-swipe',name:'Two fingers look round',on:()=>set.swipe,flip:flip('swipe')}]]
  dress()
  return {step,wheel,key,mouse,options,ask,
    // Another place behind them: how far the arm goes, and round to their back.
    place(n){spot=PLACES[n]??spot;ask('centre')},
    // The next camera. After the last distance comes the free one, and after that the first distance again. True: it was seen to here.
    next(last){if(arm?.free){ask('free');return false}if(!last||!held||wasTrip)return false;ask('free');return true},
    // From a button that should put it right first and only then go on to the next place.
    get away(){return !!arm&&(abs(turn(arm.yaw,world?headingOf(world.hero):arm.yaw))>.35||abs(log(arm.ask/arm.place))>.12)},
    stand(yaw,tilt){if(arm)arm={...begin({yaw,tilt,dist:spot,place:spot}),cut:true}}, // put down in another place, looking at something there
    moved(){if(arm)arm={...arm,hero:null}}, // the ruler changed under them
    get held(){return held>0},get free(){return !!arm?.free},get locked(){return locked},get lock(){return arm?.lock?arm.on:null},get busy(){return hand<.1},get state(){return arm},get settings(){return {...set}},
    // How much of a shake or a kick reaches the lens: none while it is being turned.
    get give(){return !held?1:hand<.35||arm?.free?0:.3},
    // Where a move goes. Nothing at all while the game has the camera, or in a duel with somebody in view.
    dot(x,foes){if(!held||!arm||arm.free)return null;const on=arm.lock&&foes.find(f=>f.i===arm.on);if(on){const d=on.x.map((v,k)=>v-x[k]),l=hypot(...d);return l>1?d.map(v=>v/l):null}const t=bound(arm.tilt-REST_TILT,-1.5,1.5);return [sin(arm.yaw)*cos(t),sin(t),-cos(arm.yaw)*cos(t)]},
    mean(x,foes){if(!held||!arm||arm.free)return null;const on=arm.lock?arm.on:meant.on;return on>=0&&foes.some(f=>f.i===on&&!f.friend&&(arm.lock||before_(f.x,x)))?{target:on}:{aim:ahead()}},
    // The looking glass is up: a turn of your hand is as many times smaller as the picture is closer, and dot(v) is where the dot stands on it.
    near(zoom,dot){near_=zoom>1?zoom:1;dot_=near_===1?v=>v:dot},
    get who(){return {on:held&&arm&&!arm.free?meant.on:-1,lock:!!arm?.lock}},
    rise(z,f){return !held||!arm||arm.free||f?.onFoot?0:rise(arm.tilt,z)}}
}
const headingOf=h=>{const v=hypot(h.v[0],h.v[2])>8?h.v:h.face;return Math.atan2(v[0],-v[2])}

const CSS=`.reins{position:absolute;inset:0;pointer-events:none;opacity:0;transition:opacity .3s}.reins.on{opacity:1}
.reins-dot{position:absolute;left:50%;top:44%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff9;box-shadow:0 0 0 1px #0006;opacity:0;transition:opacity .3s,box-shadow .16s}.reins-dot.sees{background:#fff;box-shadow:0 0 0 1px #0007,0 0 0 8px #ffffff26,0 0 0 9.5px #ffffffb0}
.reins-words{position:absolute;left:50%;top:max(16%,96px);transform:translateX(-50%);max-width:min(460px,86vw);padding:9px 16px;border-radius:12px;background:#241b1fd0;color:#f7efe6;font-size:15px;line-height:1.35;text-align:center}
.reins-row{position:absolute;left:14px;top:50%;transform:translateY(-50%);display:grid;gap:6px;justify-items:start}.reins button{pointer-events:auto;border:0;border-radius:9px;background:#241b1fb0;color:#f7efe6;padding:0 12px;min-height:44px;font:inherit;font-size:14px;cursor:pointer}.reins [aria-pressed=true]{background:#f7efe6;color:#241b1f}.reins button:focus-visible{outline:2px solid #fff;outline-offset:2px}
.reins:not(.on) button{pointer-events:none}.reins-sheet{position:absolute;left:14px;top:calc(50% + 106px);display:grid;gap:6px;width:236px;padding:10px;border-radius:12px;background:#241b1fe6;color:#f7efe6;pointer-events:auto;font-size:14px}.reins-sheet[hidden],.reins-words[hidden]{display:none}.reins-sheet label{display:grid;gap:4px}.reins-sheet p{margin:2px 0 0;line-height:1.4}.reins-sheet button{text-align:left}
.touch .reins-row{top:150px;transform:none}.touch .reins-sheet{top:352px} /* above the thumb that flies */
@media(min-height:561px){.touch .reins-words{top:min(512px,60vh)}} /* under both rows of buttons */
@media(max-height:560px){.touch .reins-row{top:92px;grid-template-columns:auto auto}.touch .reins-sheet{top:92px;left:240px}}
body.reins-free #mode{visibility:hidden}
body.glass:not(.alone):is(.still) .reins-row{opacity:.35}
body.outside .reins,body.alone .reins-row,body.alone .reins-sheet,body.alone .reins-dot{display:none}
@media(prefers-reduced-motion:reduce){.reins,.reins-dot{transition:none}}
`

// The second picture of the fight: its own lens behind the second player, its own names and bars, drawn from the very same moment.
//
// Rule: it only looks. The fight is stepped once, by the page (play.mjs), and hears of none of this. What a player's stick means is measured by their own picture.
// Rule: one card draws both. The second picture is drawn first, on the page's own canvas, and copied to its own; then the first is drawn where it always was.
// Rule: nothing is built before two people fly against each other at this screen, so a page with one player is the page it was.
import {dotAt,markDot} from './beam/sight.page.mjs'
import {makeRing} from './look-lock/ring.page.mjs'
import {says as saysOf} from './look-lock/mean.mjs'
import {wants} from './beam/lens.page.mjs'
import {lay,against,both,nameAt,barOf,KEY} from './two.mjs'
import {makeTurns,AFTER,BEFORE,RUSH} from './turn.mjs'
import {lens,opening,makeEye} from './voyage.mjs'
import {makeClashLens} from './clash/frame.page.mjs'
import {makeRide,VIEWS,NAMES,next} from './ride.mjs'
import {makeLook} from './look.mjs'
import {makeDip} from './under-laws.mjs'
import {sped} from './laps.mjs'
import {makeRoll} from './layers.mjs'
const rolls=makeRoll(2)
import {clearing,crowd,wider,hole,WALL,WIDE} from './clearing.mjs'
import {sizeOf} from './size.mjs'
import {makeLockPress} from './lockpress.mjs'
import {armOf,windowOf,sized} from './size.view.mjs'
const {hypot,sin,cos,min,max,exp,sqrt,ceil,atan,PI}=Math
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),len=v=>hypot(...v),unit=v=>{const l=len(v)||1;return v.map(x=>x/l)},lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const PADS=16,SEATS=8,LEARN=45,TILT=.33 // places in the browser's list, players who may have dropped out, s the first hints stay, s for the tint of speed
const CSS=`#stage2{display:none;position:relative;overflow:hidden;user-select:none;-webkit-user-select:none}#sky2{position:absolute;inset:0;width:100%;height:100%;display:block}
body.two.two.two #stage2{display:block}body.two.two.two{grid-template:minmax(0,1fr)/minmax(0,1fr) minmax(0,1fr)}body.two.two.two.stacked{grid-template:minmax(0,1fr) minmax(0,1fr)/minmax(0,1fr)}
body.two.two.two:not(.glass):not(.alone){grid-template-columns:minmax(0,1fr) minmax(0,1fr) calc(368px*var(--room,1))}body.two.two.two.stacked:not(.glass):not(.alone){grid-template-columns:minmax(0,1fr) calc(368px*var(--room,1))}body.two.two.two:not(.glass):not(.alone) #chat{grid-area:1/3;width:auto;height:auto}body.two.two.two.stacked:not(.glass):not(.alone) #chat{grid-area:1/2/3/3}
body.two #stage{grid-area:1/1}body.two #stage2{grid-area:1/2}body.two.stacked #stage2{grid-area:2/1}
#stage2::after{content:'';position:absolute;z-index:1;left:0;top:0;bottom:0;width:2px;background:var(--ink);opacity:.55;pointer-events:none}body.stacked #stage2::after{right:0;bottom:auto;width:auto;height:2px}
#top2{position:absolute;inset:0 0 auto;padding:max(14px,env(safe-area-inset-top)) 18px 0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;pointer-events:none;text-shadow:0 1px 6px #0009}
#name2{position:absolute;left:0;top:0;pointer-events:none;font-size:14px;line-height:1.15;text-align:center;text-shadow:0 1px 5px #000d;white-space:nowrap;opacity:0}#name2 b{display:block;font:400 17px/1.1 var(--place)}#name2 span{font-variant-numeric:tabular-nums}
#caption2{position:absolute;left:18px;right:18px;top:calc(max(14px,env(safe-area-inset-top)) + 80px);font:400 clamp(21px,2.6vw,28px)/1.12 var(--place);text-shadow:0 1px 4px #000c,0 2px 18px #000a;opacity:0;transition:opacity .5s;pointer-events:none}#caption2.on{opacity:1}#caption2.great{left:0;right:0;top:26%;text-align:center;font-size:clamp(30px,4.4vw,52px);line-height:1.05;padding:0 16px}
#low2{position:absolute;inset:auto 0 0;padding:0 16px max(14px,env(safe-area-inset-bottom));pointer-events:none}#hints2{text-align:center;font-size:15px;line-height:26px;min-height:26px;text-shadow:0 1px 4px #000d,0 0 10px #000a;transition:opacity .3s;opacity:0}#hints2.on{opacity:1}
body.two #caption:not(.great){right:18px}
.turns{position:absolute;left:0;right:0;bottom:58px;display:none;pointer-events:none;text-align:center;font-size:17px;line-height:30px;text-shadow:0 1px 4px #000d,0 0 10px #000a}.turns.on{display:block}body:has(#turns1.on) #mode{visibility:hidden}.turns span{margin:0 9px;white-space:nowrap}.turns .pk,.turns svg,.turns b{vertical-align:middle}
.turns.pick{inset:0;bottom:0;display:grid;align-content:center;justify-items:center;gap:14px;background:#1b1216b8}.turns.pick h2{margin:0;font:400 clamp(26px,3.4vw,42px)/1.1 var(--place)}.turns.pick p{margin:0;max-width:30em;padding:0 18px}.turns.pick em{font:400 clamp(34px,5vw,64px)/1.05 var(--place)}body.two.pad :is(#acts,.reins-row,.reins-sheet,#util button:not(#talkto)){display:none}#name2.lock b::before{content:'';display:inline-block;width:9px;height:9px;margin-right:6px;border:2px solid currentColor;border-radius:50%}`
const KEPT='two.seats'
export function makeTwo(game){
  const doc=globalThis.document,{calm=false}=game,el=(tag,o={},...kids)=>{const e=Object.assign(doc.createElement(tag),o);e.append(...kids);return e}
  const kept=()=>{try{return localStorage.getItem(KEY)!=='0'}catch{return true}};let wanted=kept()
  let ring=null,ui=null,on=false,how='one',body=-1,known=null,now=null,felt=null,since=0,captionOff=0,bar=null
  // ---- who
  const sitting=()=>{const seats=game.desk.seats(),at=w=>{const s=game.desk.seatOf(w);return s===null?-1:seats.findIndex(q=>q.seat===s)},all=[];for(let i=0;i<PADS;i++)all.push(at('pad '+i));for(let i=2;i<SEATS;i++)all.push(at('away '+i));return all.filter(i=>i>=0)}
  const second=()=>against(sitting(),game.me(),game.law().f.map(f=>f.side))
  const should=()=>wanted&&game.inside()?lay({wanted,inside:true,second:second(),wide:globalThis.innerWidth,tall:globalThis.innerHeight}):'one'
  const holds=i=>{const s=game.desk.seats()[body]?.seat;return on&&s!==undefined&&game.desk.seatOf('pad '+i)===s}
  const facing=p=>{const s=game.law(),t=s.f[p.target];return t&&t.side!==p.side?game.body(t.i):s.f.find(o=>o.side!==p.side&&o.within<0)??s.f[game.me()]}
  // ---- the second lens. It has everything of its own that remembers.
  const beside=makeClashLens({calm})
  const lockPress=makeLockPress();let eye,ride,look,dip,reins,place='shoulder',bare=null,shot=null,stood=null,mode='',tilted=[0,0,0],opened=[],roomy=0,stoodAt=null,cut=true
  function fresh(){eye=makeEye();ride=makeRide({calm});look=makeLook();dip=makeDip();bare=shot=stood=stoodAt=null;mode='';tilted=[0,0,0];opened=game.who.map(()=>0);roomy=0;cut=true
    reins=game.makeReins&&look.take?game.makeReins({calm,touch:false,store:null,page:null,place,say:(t,s)=>say(t,s),name:i=>game.who[i]??'them'}):null}
  const others=(p,at=q=>q.x)=>game.law().f.filter(q=>q.i!==p.i&&!q.out&&!(q.within>=0)).map(q=>({i:q.i,x:at(q),friend:q.side===p.side}))
  const again=()=>{if(bare){eye.hold(bare);ride.hold(bare)}look.jump();cut=true}
  // How far the window through a wall has opened, for this lens.
  function through(i,at,x,dt){const v=sub(x,at),l=len(v),n=ceil(l/1.1);let shut=0;for(let k=0;k<n&&!shut;k++){const t=k/n;if(l*(1-t)<WALL)break;if(game.solid(add(at,v,t)))shut=1}return opened[i]=(opened[i]??0)+(shut-(opened[i]??0))*(1-exp(-dt*(shut?11:4)))}
  function elbow(at,f,r,tx,ty,folk,dt){const share=e=>crowd(e,{f,r,tx,ty},folk,game.solid),go=stoodAt&&dt>0?sub(at,stoodAt).map(v=>v*min(12,.25/dt)):[0,0,0],k=wider(max(share(at),len(go)>.5&&len(go)<20?share(add(at,go)):0));stoodAt=at;return roomy+=(k-roomy)*(1-exp(-dt*(k>roomy?14:2.5)))}
  // Where it stands in this picture. Once a picture, after the page has found its own lens and before anything is drawn.
  function frame(dt,{lag=1,base,kick=0,shake=0}={}){
    settle();if(!on){felt=null;return now=null}
    const s=game.law(),T=game.trip(),p=game.body(body),o=facing(p),at=q=>lerp(game.prev[q.i],q.x,lag),H=at(p),X=at(o),aspect=game.shape(),lull=game.lull(),pace=game.pace()*lull,sea=game.sea(),wet=!!sea&&!T&&!s.aloft,g=felt;felt=null
    const inside=!T&&!s.aloft&&s.climb?.inside?.[body]!==false;dip.step(dt,wet&&inside?p.x[1]:9,wet&&inside);const low=T||s.aloft||!inside?-1/0:dip.low
    if(g?.view){if(!reins?.next(place==='wide')){place=next(place);reins?.place(place);say(NAMES[place],1.2)}}
    if(reins)lockPress(g,game.time(),{on:()=>reins.lock!==null,asks:()=>reins.ask('lock')});else if(g?.lock)look.face()
    if(reins)shot=reins.step(dt,{look,keys:NONE,pad:STILL,rise:0,boost:false,stick:g,inside:true,mine:true,trip:!!T,way:T?.dir,hero:{x:H,v:T?p.v:sped(s.climb,p),face:p.face},thrown:p.down>0||p.heldBy.length>0,busy:!!p.hold||p.out,foes:others(p,at),target:o.i,holds:p.hold?.to??-1,round:game.sight?.of(body)?.k??0,solid:game.solid,low,aspect,shot:shot??bare??first(H,X,p,o,aspect,low),idle:0,size:T?1:armOf(sizeOf(p))})??shot
    else{
      look.tick(dt);if(g?.look?.[0]||g?.look?.[1])look.turn(g.look[0]*dt,g.look[1]*dt);if(g?.zoom)look.zoom(exp(g.zoom*1.6*dt))
      const h={x:H,v:p.v.map(v=>v*pace),face:p.face},r={x:X,v:o.v.map(v=>v*pace)},to=T?'trip':place;if(to!==mode){if(bare){eye.hold(bare);ride.hold({...bare,anchor:H})}mode=to}
      if(!bare||lull)bare=T?eye.fly(h,r,dt*lull,T.now,{aspect}):place==='wide'?eye.fight(h,r,dt*lull,{solid:game.solid,aspect,play:true,room:max(1,armOf(sizeOf(p)),armOf(sizeOf(o)))}):ride.step(place,h,r,dt*lull,{size:armOf(sizeOf(p)),solid:game.solid,aspect,low})
      shot=look.lay(bare,{dt,lull,hero:H,rival:X,w:1,steady:true,through:true,waits:false,solid:game.solid,low,aspect})
    }
    stood=H;const q=lens({...shot,x:add(base,shot.x)});if(!T){if(inside)Object.assign(q,sunk(q,add(base,shot.x),base[1],dt));rolls.tick(dt);Object.assign(q,rolls.hold(body,q,add(base,H)))}
    if(reins&&!cut&&game.over)Object.assign(q,game.over.hold(body,q,{x:add(base,H),dt,want:wants(p,s.beams,s.time),solid:at=>game.solid(sub(at,base))}))
    if(!T){const o_=opening(shot.wide,aspect,0),c_=beside.hold(body,q,{s,at:i=>i===p.i?H:i===o.i?X:at(s.f[i]),zero:base,dt,cut,hand:!!(g?.look?.[0]||g?.look?.[1]),tx:o_.tx,ty:o_.ty,solid:x=>game.solid(sub(x,base))});if(c_)Object.assign(q,c_)}
    let {f,r}=q;const jolt=shake*lull;if(!calm&&jolt>.004){const t=game.time()+7,n=k=>sin(t*(61+k*17)+k*2)*sin(t*(37+k*11)+k);f=unit(add(add(f,r,n(1)*jolt*.012),[0,1,0],n(2)*jolt*.012));r=unit(sub(r,f.map(x=>x*dot(r,f))))}
    const local=sub(q.eye,base),open=opening(shot.wide,aspect,calm?0:kick*lull),ty=game.broadly({tx:open.tx,ty:open.ty}).ty,opens=cut?1:dt,wide=T?0:elbow(local,f,r,ty*aspect,ty,[H,X],opens)
    const C=game.C,speed=T?T.w:len(p.v),fast=T?speed/sqrt(C*C+speed*speed)*.62:min(.9,speed/C);tilted=add(tilted,sub((T?T.dir:unit(p.v)).map(v=>v*fast),tilted),cut||calm?1:1-exp(-dt/TILT));const beta=len(tilted)
    game.sight?.sees(body,s,{eye:local,f,r,ty,up:reins?dotAt(reins,shot,open.ty):0,x:H,dt,locked:reins?.lock??null,at:i=>i===o.i?X:s.f[i].x})
    return now={p,o,H,X,local,ty,clear:clearing(local,[sized(H,sizeOf(p)),sized(X,sizeOf(o))]),with:{inside,eye:q.eye,f,r,roll:calm?0:shot.lean??0,fov:2*atan(ty),go:beta>1e-6?unit(tilted):[0,0,1],beta:calm?0:beta,see:T?[]:[[H,p.i],[X,o.i]].map(([x,i])=>({at:add(x,[0,.4,0]),r:max(through(i,local,x,opens)*max(4.4*windowOf(i===p.i?sizeOf(p):sizeOf(o)),.06*len(sub(x,local))),wide*WIDE),color:game.tint(i).map(c=>c*.5)}))}}
  }
  const NONE=new Set(),STILL=Object.freeze({x:0,y:0}),first=(H,X,p,o,aspect,low)=>ride.step('shoulder',{x:H,v:p.v,face:p.face},{x:X},0,{solid:game.solid,aspect,low})
  // Through the surface of the sea with whoever it follows, as the first lens does (undersea.mjs).
  function sunk(q,x,floor,dt){const y=dip.at(q.eye[1]-floor,dt,cut)+floor;if(Math.abs(y-q.eye[1])<1e-6)return null;const mark=add(q.eye,q.f,max(4,len(sub(x,q.eye)))),to=[q.eye[0],y,q.eye[2]],f=unit(sub(mark,to)),w=hypot(f[0],f[2])||1;return {eye:to,f,r:[-f[2]/w,0,f[0]/w]}}
  // ---- drawing. o: everything the page says about this moment and its own lens.
  function draw(o){
    const v=game.view();if(!now||!v.picture){v.draw(o);return}
    if(v!==known){known=v;v.share(.5);cut=true}
    const {with:mine,local,ty}=now,blur=o.blur?shot.blur??.85:0
    v.picture(1)
    try{v.draw({...o,...mine,blur,cut,dim:o.dim/(game.dimmed()||1),wells:o.wells.map(w=>w.show===undefined?w:{...w,size:hole(w.show,dot(sub(w.at,local),mine.f),ty)*(w.ease??1)})});copy(v.gl.canvas);tag(v.project);globalThis.chimeraSee?.second(v.project)}
    finally{v.picture(0)}
    cut=false;v.draw(o)
  }
  function copy(from){const c=ui.sky;if(c.width!==from.width)c.width=from.width;if(c.height!==from.height)c.height=from.height;ui.pen.globalCompositeOperation='copy';ui.pen.drawImage(from,0,0)} // in the same breath as it was drawn: after that the card may forget it
  function tag(project){
    markDot(ui.stage,{up:game.sight?.of(body)?.up??0,on:!!reins&&reins.lock==null});
    const {o,X,H}=now,W=ui.stage.clientWidth,h=ui.stage.clientHeight;{const w=reins?.who,c=w?.on===o.i&&!o.out?project(X):null;ring.draw(c&&c.w>.5?{x:(.5+.5*c.x)*W,y:(.5-.5*c.y)*h}:null,{far:len(sub(X,H)),ty:now.ty,tall:h,across:W,lock:!!w?.lock})}const q=nameAt(project(add(X,[0,4.3,0])),W,h),far=len(sub(X,H)),n=ui.name
    n.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`;n.style.opacity=game.time()<captionOff&&q.y<230?0:1;n.classList.toggle('out',q.out);n.classList.toggle('lock',reins?reins.lock!==null&&reins.lock!==undefined:!!theirs()?.locked);const name=game.who[o.i];if(ui.over.textContent!==name){ui.over.textContent=name;ui.over.style.color=ink(o.i)}ui.far.textContent=far<1000?`${far.toFixed(0)} m`:''
  }
  // ---- the page
  const ink=i=>`rgb(${game.tint(i).map(c=>min(255,Math.round(120+135*min(1,c)))).join()})`
  function build(){
    if(ui)return ui;doc.head?.append?.(el('style',{textContent:CSS}))
    const who=()=>{const name=el('b'),life=el('i'),gas=el('i'),bars=[life,gas].map(i=>el('div',{className:'bar'},i)),box=el('div',{className:'who'},name,...bars);bars[0].setAttribute('role','meter');bars[0].setAttribute('aria-valuemin','0');bars[0].setAttribute('aria-valuemax','100');return {box,name,life,gas,meter:bars[0]}}
    const sky=el('canvas',{id:'sky2'}),sides=[who(),who()],over=el('b'),far=el('span'),name=el('div',{id:'name2'},over,far),caption=el('div',{id:'caption2'}),hints=el('div',{id:'hints2'}),low=el('div',{id:'low2'},hints),turns=[1,2].map(n=>el('div',{id:'turns'+n,className:'turns'})),top=el('div',{id:'top2'},sides[0].box,sides[1].box),stage=el('section',{id:'stage2'},sky,top,name,caption,low,turns[1])
    stage.setAttribute('aria-label','The same fight, seen by the second player');name.setAttribute('aria-hidden','true');hints.setAttribute('aria-hidden','true');sky.setAttribute('aria-label','The fight, for the second player');doc.body.append(stage);doc.getElementById('stage')?.append(turns[0])
    ring=makeRing(stage);return ui={stage,sky,pen:sky.getContext('2d',{alpha:false}),sides,over,far,name,caption,hints,low,turns}
  }
  function settle(){
    const to=should(),i=to==='one'?-1:second();if(to===how&&i===body)return
    const was=on;on=to!=='one';how=to;if(on){build();if(i!==body){body=i;since=game.time();place='shoulder';fresh();ui.told=''}}
    doc.body.classList.toggle('two',on);doc.body.classList.toggle('stacked',to==='stacked');cut=true
    if(!on){body=-1;const v=game.view();known=null;v.picture?.(0);v.share?.(1);ui?.caption.classList.remove('on');captionOff=0;home();turns.forget();written=['',''];ui?.turns.forEach(t=>{t.className='turns'});return}
    if(!was)known=null;paint();if(!was)say(`${game.who[body]} is yours, on this side.`,3)
  }
  // The row of hints a controller has of its own (padroom.mjs) hangs in its owner's picture. Without one, the first few buttons.
  const theirs=()=>{const room=game.pads();for(const n of room?.players??[]){if(n===1)continue;const q=room.player(n);if(q?.body===body)return q}return null}
  function home(){if(!bar)return;const to=doc.getElementById('padbars');if(to&&bar.parentNode===ui.low)to.append(bar);bar=null}
  function hint(){
    const q=theirs(),b=q?.bar??null;if(b!==bar){home();bar=b}if(b){if(b.parentNode!==ui.low)ui.low.append(b);ui.hints.classList.remove('on');return}
    const show=game.time()-since<LEARN;ui.hints.classList.toggle('on',show);if(show&&!ui.told){const n=game.names();ui.told=`Left stick moves you · ${n.strike} attack · ${n.grab} grab · ${n.beam} beam · ${n.guard} guard`;ui.hints.textContent=ui.told}
  }
  function paint(){ // ten times a second is enough for a bar
    if(!on)return;const p=game.body(body),both_=[p,facing(p)];both_.forEach((f,k)=>{const q=ui.sides[k],n=f.armour.cells.reduce((m,c)=>m+(c>0),0)/game.full,name=game.who[f.i];q.life.style.transform=`scaleX(${barOf(n).toFixed(3)})`;q.meter.setAttribute('aria-valuenow',Math.round(n*100));q.gas.style.transform=`scaleX(${(f.charge/game.brim).toFixed(3)})`;if(q.name.textContent!==name){q.name.textContent=name;q.life.style.background=['var(--aster)','var(--oro)'][f.i]??ink(f.i);q.meter.setAttribute('aria-label',`${name}'s armour`)}})
    if(game.time()>captionOff)ui.caption.classList.remove('on');hint()
  }
  // ---- between two rounds (turn.mjs). Which buttons mean it is the controller's own page (padmap.mjs): ✕, and the two for another fighter.
  const turns=makeTurns(),seen={};let written=['','']
  const people=()=>{const room=game.pads();if(!on||!room?.player)return [];const q=theirs(),out=[[room.player(1),1,game.me()],[q,2,body]];return out.flatMap(([q,n,i])=>{if(!q||q.lost)return [];const a=q.asked??[],asked=a===seen[n]?[]:a;seen[n]=a;const list=folk(i),o=n===1?2:1;return [{n,i,q,asked,held:game.pressed(n===1?-1:body),list:list.length,now:Math.max(0,list.findIndex(f=>f.now)),skip:list.length>1?turns.choosing(o)?turns.at(o):list.findIndex(f=>f.id===kindOf(1-i)):-1}]})}
  // Who somebody may be: everybody folk.mjs brings, or without it the one body they have. want: who they took and are not yet.
  const F=game.folk,want=new Map(),kindOf=i=>want.get(i)??F?.kinds?.[i]??F?.EVERY.find(k=>F.FOLK[k].name===game.who[i])
  const folk=i=>F&&F.mode!=='family'&&kindOf(i)&&kindOf(1-i)?F.EVERY.map(k=>({id:k,name:F.shownAs(k),says:F.FOLK[k].says,now:k===kindOf(i)})):[{id:i,name:game.who[i],now:true}]
  // Somebody new needs a body of their own, and those are made when the page opens. So the fight opens again with the two who were taken, once nobody chooses any more, and each controller keeps its half.
  function anew(){
    const seats=game.seats(),url=new URL(F.address({you:kindOf(0),rival:kindOf(1)}),location.href);for(const [k,v] of new URLSearchParams(location.search))if(!['you','rival','watch'].includes(k))url.searchParams.set(k,v)
    want.clear();try{sessionStorage.setItem(KEPT,JSON.stringify({...seats,at:Date.now()}))}catch{/* then whoever presses first is first, as at any other start */}
    location.assign(url.href)
  }
  let last=null;try{last=JSON.parse(sessionStorage.getItem(KEPT)??'null');sessionStorage.removeItem(KEPT)}catch{last=null}if(!(Date.now()-last?.at<6e4))last=null
  function before(dt,run){
    if(!on)return;const who=people(),fight=game.law().phase==='fight'||!!game.trip()
    for(const e of turns.step(dt,{fight,people:who})){const p=who.find(q=>q.n===e.n);if(e.what==='take'){const f=folk(p.i)[e.at];if(f&&!f.now)want.set(p.i,f.id);game.wipe(p.i)}}
    if(want.size&&!turns.choosing(1)&&!turns.choosing(2)){anew();return}
    for(const p of who)if(!turns.counts(p.n))game.wipe(p.i)
    if(turns.rush)for(let k=0;k<RUSH/2&&game.law().phase!=='fight';k++)run()
    sign(who,fight)
  }
  function sign(who,fight){
    if(!ui)return;[1,2].forEach((n,k)=>{const p=who.find(q=>q.n===n),pick=turns.choosing(n),other=who.find(q=>q.n!==n&&turns.choosing(q.n)),key=id=>p.q.mark?.(id)?.html??'',other_=ids=>['play','box'].includes(p.q.device)?ids.map(key).find(Boolean)??'':'',t=ui.turns[k];let text=''
      if(p&&pick){const l=folk(p.i),f=l[turns.at(n)]??l[0];text=l.length>1?`<h2>Who are you?</h2><em>${f.name}</em><p>${f.says??''}</p><p><span>${other_(BEFORE)} ${other_(AFTER)} Somebody else</span><span>${key('jump')} Go in</span></p>`:`<h2>Who plays ${f.name} now?</h2><p>Hand over the controller. The next round waits.</p><p><span>${key('jump')} Go in</span></p>`}
      else if(p&&other)text=`<span>The next round waits for ${game.who[other.i]}</span>`
      else if(p&&!fight&&turns.between&&!turns.rush)text=`<span>${key('jump')} Next round</span>${other_(AFTER)?`<span>${other_(AFTER)} Somebody else plays</span>`:''}`
      if(text!==written[k]){written[k]=text;t.innerHTML=text}t.className='turns'+(text?' on':'')+(pick?' pick':'')})
  }
  function say(text,seconds,great=false){if(!on||!ui)return;const c=ui.caption;c.textContent=text;c.classList.add('on');c.classList.toggle('great',great);captionOff=game.time()+seconds}
  const put=v=>{wanted=!!v;try{localStorage.setItem(KEY,wanted?'1':'0')}catch{/* a private window keeps nothing, and the game goes on */}}
  return {
    get on(){return on},get how(){return how},get body(){return body},get shot(){return on?shot:null},get place(){return place},get reins(){return reins},get wanted(){return wanted},
    // Will there be two pictures now? Asked before the page decides whose picture the first one is.
    get due(){return should()!=='one'},set:put,frame,draw,paint,before,turns,
    // The first press after the fight opened again: the controller that was player one's is still player one's, whoever presses first.
    first(all){const k=last;if(!k||!all.some(g=>[...(g?.buttons??[])].some(b=>b?.pressed)))return null;last=null;return all[k.own]?.connected?k.own:null},get signs(){return [...written]},
    // The bell waits for somebody who is still choosing: the law is not stepped at all meanwhile.
    get holds(){return on&&turns.holds(game.law().phase==='fight'&&!game.trip())},get swaps(){return on&&game.law().phase!=='fight'},
    // What the page leaves out near one lens, it leaves out near both.
    clear:one=>now?((a,b)=>(x,y,z)=>min(a(x,y,z),b(x,y,z)))(one,now.clear):one,
    // A controller of somebody else was read. Comes back with the way their own picture looks, or null for the page's.
    felt(i,r){if(!holds(i))return null;felt=r;return shot?[sin(shot.yaw),0,-cos(shot.yaw)]:null},
    // Is this the body of the second picture? Then what is asked or said right now is theirs (padroom.mjs lends the page's hands to each player in turn).
    theirs:i=>on&&i===body,hands:i=>on&&i===body?reins:null,
    // Comes back true when the words were for the second player alone.
    says(i,text,seconds,great){if(!on)return false;if(i===body){say(text,seconds,great);return true}if(both(text,great))say(text,seconds,great);return false},
    // What the second player looks at goes along with what they do. Whoever has whole hands of their own (jobs) brings it already.
    means(u){if(on&&!(turns.counts(1)&&turns.counts(2))){u=[...u];if(!turns.counts(1))u[game.me()]=null;if(!turns.counts(2))u[body]=null}const t=on&&reins?u[body]:null;if(!t||t.jobs)return u;const {aim,target,...rest}=t,m=reins.mean(game.body(body).x,others(game.body(body)));u=[...u];u[body]=saysOf(rest,m);return u},
    jumped(f){if(on&&f===game.body(body))again()},
    layer(f,by){if(!on||f!==game.body(body))return;reins?.moved();if(bare)bare={...bare,x:add(bare.x,by)};if(shot)shot={...shot,x:add(shot.x,by)};if(stood)stood=add(stood,by);again()}, // into the other layer of the world, told by another ruler
    hears(events){rolls.hear(events)},
    moved(){if(!on)return;reins?.moved();if(bare&&stood)bare={...bare,x:add(bare.x,sub(game.body(body).x,stood))};again()}, // another world, another ruler
    options:()=>[{id:'two',name:'Two pictures',on:()=>wanted,flip:()=>put(!wanted)}],
    // For whoever asks which way a player looks.
    views:{shot:n=>{const q=game.pads()?.player?.(n);return on&&q&&n!==1&&q.body===body?shot:null}},
  }
}

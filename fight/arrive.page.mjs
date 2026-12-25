// The front page's city, and your way into it. The page in front of this one asks for ?enter, waits until `ready`, and calls `start` when somebody presses.
//
// Rule: without ?enter it does two small things and nothing else: it remembers who you were, and it makes the button that opens Places work.
// Rule: whatever goes wrong here, the city is yours and the game is the game it was.
import {begin as eye,step as swing,shotOf,PLACES} from './freelook.mjs'
import {above,coming,wayIn,stand,room,makeArrival,STILL,WALKS,DROP,SPEED,FADE} from './arrive.mjs'
import {body} from './clash.mjs'
import {lens} from './voyage.mjs'
import {STEP} from './arena.mjs'
import {CELL,X,Z} from './city.mjs'
const ASKED=/[?&]enter\b/,SEEN=4 // SEEN: pictures drawn before we say that the city is there
const doc=globalThis.document,root=doc?.documentElement

function remember(){
  // Who you stood in is not written down: you always begin as yourself (own-self).
  const b=doc.getElementById('placesgo');if(b)b.onclick=()=>globalThis.chimera?.padroom?.open('menu',{places:true})
}
function makeArrive(){
  const reduced=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches,A=makeArrival(),pads=[],fresh=new Set(),touches=new Set()
  let C=null,off=false,still=reduced,drawn=0,clock=0,spot=null,yaw=0,own_=0,from=null,own=null,set=false,by=null,frozen=null,snap=false,high=0
  const S=()=>C.arena.s,busy=()=>!off&&!A.hands,free=()=>root.classList.remove('arriving')
  function boot(){
    C=globalThis.chimera;const s=S(),L=C.arena.climb();if(!s?.climb||!L||!globalThis.chimeraLook?.reins)throw new Error('This is not the open city')
    spot=L.nest()[C.me];const solid=p=>{return !!s.grid.get(Math.floor(p[0]/CELL+X/2),Math.floor(p[1]/CELL),Math.floor(p[2]/CELL+Z/2))}
    own_=stand({spot,other:L.nest()[1-C.me],solid,shot:a=>{const w={hero:{x:spot,v:[0,0,0],face:[Math.sin(a),0,-Math.cos(a)]},solid,low:.2};let q=eye({yaw:a,dist:PLACES.shoulder});for(let k=0;k<5;k++)q=swing(q,{},w,k?.5:0);const e=shotOf(q,w);return {eye:lens(e).eye,tilt:e.tilt}}});yaw=wayIn({spot,solid,own:own_});high=room(spot,solid,DROP);wrap()
  }
  function wrap(){
    const P=C.paths,step=P.step;P.step=(k,u)=>{if(off||k!==C.here)return step(k,u);guard(()=>before(u));const r=step(k,u);guard(()=>{if(A.step(STEP,!!S().f[C.me].onFoot))land()});return r}
    const R=globalThis.chimeraLook.reins,eyes=R.step;R.step=(dt,s)=>{if(off||A.phase==='done')return eyes(dt,s);let out;try{out=seen(eyes,dt,s)}catch(e){fail(e);out=eyes(dt,s)}return out}
    const two=C.two,frame=two.frame,draw=two.draw;two.frame=(dt,o)=>{clock+=dt;return frame(dt,o)};two.draw=(...a)=>{const r=draw(...a);if(!off)guard(pictured);return r}
  }
  // ------------------------------------------------------------- the law's steps
  function before(u){
    const i=C.me,f=S().f[i];if(A.hands)return
    if(!set&&A.phase==='fall'){set=true;C.arena.climb().fly(i,false);f.x=[spot[0],spot[1]+high,spot[2]];f.v=[0,-SPEED,0];f.p=body({mass:f.mass,v:f.v}).p;f.face=[Math.sin(own_),0,-Math.cos(own_)];f.trail=[];f.jumped=S().tick+1}
    u[i]=STILL
  }
  function land(){for(const p of pads)if(p)p.shut=new Set(p.was);C.strike(null,null);globalThis.chimeraTime?.forget?.();free()} // what can be played back begins here, on your feet
  // ------------------------------------------------------------- the lens
  function seen(eyes,dt,s){
    const hero={x:spot,v:[0,0,0],face:[Math.sin(own_),0,-Math.cos(own_)]};let o={...s,hero};if(!own)o={...o,look:Object.create(s.look,{asks:{value:true}}),shot:{x:spot,yaw:own_,tilt:-.16,dist:9,wide:0,lean:0,side:0}} // your own camera waits behind you on the quay, where nothing stands at its back
    own=(A.hands?eyes(dt,s):eyes(dt,o))??own;if(!own)return null
    if(A.phase==='wait'||A.phase==='fade'&&snap)return from=above({spot,yaw,t:clock,calm:still})
    return A.phase==='fade'?own:coming({spot,from:from??above({spot,yaw,t:clock}),own,t:A.t})
  }
  // ------------------------------------------------------------- one picture is there
  function pictured(){
    drawn++;if(A.phase==='wait'&&still&&!frozen&&drawn>=SEEN)freeze();else if(A.phase==='wait'&&!still&&frozen)thaw(0)
    if(snap){if(!frozen)freeze();snap=false;requestAnimationFrame(()=>requestAnimationFrame(()=>thaw(FADE)))}
  }
  function freeze(){const c=C.view.gl.canvas,e=doc.createElement('canvas');e.id='stillcity';e.width=c.width;e.height=c.height;e.setAttribute('aria-hidden','true');e.getContext('2d').drawImage(c,0,0);doc.getElementById('stage').append(e);frozen=e}
  function thaw(s){const e=frozen;frozen=null;if(!e)return;if(!s){e.remove();return}e.style.opacity=0;setTimeout(()=>e.remove(),s*1000+60)}
  // ------------------------------------------------------------- your hands, on the way
  const stop=e=>{e.stopImmediatePropagation?.();e.preventDefault?.()},typing=e=>/^(?:INPUT|TEXTAREA)$/.test(e.target?.tagName??'')
  addEventListener('keydown',e=>{
    if(off||typing(e)||e.metaKey||e.ctrlKey||e.altKey)return;const walks=A.phase!=='wait'&&WALKS.test(e.code)
    if(busy()&&!walks||e.repeat&&!fresh.has(e.code)&&!walks){stop(e);return} // held since before the press
    fresh.add(e.code)
  },true)
  addEventListener('keyup',e=>{if(!fresh.delete(e.code)&&!off&&busy())e.stopImmediatePropagation?.()},true)
  addEventListener('blur',()=>fresh.clear())
  addEventListener('pointerdown',e=>{if(busy()){touches.add(e.pointerId);stop(e)}},true)
  for(const t of ['pointerup','pointercancel'])addEventListener(t,e=>{if(touches.delete(e.pointerId))e.stopImmediatePropagation?.()},true)
  addEventListener('click',e=>{if(busy())stop(e)},true)
  // A controller: nothing of it before the press. On the way its sticks, and one press of the first button from the one that pressed, because the game gives the body to whoever presses. A button held since then is up until it was let go.
  const shown=(p,button,axes)=>({connected:p.connected,mapping:p.mapping,id:p.id,index:p.index,timestamp:p.timestamp,vibrationActuator:p.vibrationActuator,axes:[...p.axes].map((v,k)=>axes||k>3?v:0),buttons:p.buttons.map((b,k)=>button(b,k)??{pressed:false,touched:false,value:0})})
  const NONE=()=>null,DOWN={pressed:true,touched:true,value:1}
  function mask(list){
    const all=[...(list??[])];if(off)return all
    return all.map((p,i)=>{
      if(!p)return p;const st=pads[i]??={was:new Set(),shut:new Set()};st.was=new Set(p.buttons.flatMap((b,k)=>b?.pressed?[k]:[]));for(const k of [...st.shut])if(!st.was.has(k))st.shut.delete(k)
      if(A.phase==='wait')return shown(p,NONE,false)
      if(!A.hands)return shown(p,i===by&&A.t<.08?(b,k)=>k===0?DOWN:null:NONE,true)
      return st.shut.size?shown(p,(b,k)=>st.shut.has(k)?null:b,true):p
    })
  }
  try{const real=navigator.getGamepads?.bind(navigator);if(real)Object.defineProperty(navigator,'getGamepads',{configurable:true,writable:true,value:()=>mask(real())})}catch{/* then a controller reaches the game as it is */}

  function guard(f){try{f()}catch(e){fail(e)}}
  function fail(e){if(off)return;off=true;console.warn('No arrival this time:',e?.message??e);if(A.phase!=='wait')free();thaw(0);try{if(C&&set&&!A.hands)S().f[C.me].x=[...spot]}catch{/* then the game's own fall brings them down */}}
  function start(pad=null){
    if(off){free();return}if(A.phase!=='wait')return;by=pad;try{C?.shout?.unlock?.();C?.ears?.start?.()}catch{/* no sound here: the way in is the same */}
    A.start(still);snap=still
  }
  const early=e=>{if(!globalThis.chimera&&(!e?.target||e.target===globalThis))setTimeout(()=>{if(!globalThis.chimera)fail(new Error('the city did not open'))},4000)};addEventListener('error',early,true);addEventListener('unhandledrejection',early)
  const look=()=>{if(off)return;if(!globalThis.chimera){requestAnimationFrame(look);return}try{boot()}catch(e){fail(e)}};requestAnimationFrame(look)
  return {start,get ready(){return !!own&&drawn>=SEEN},get phase(){return A.phase},get hands(){return A.hands},get off(){return off},get spot(){return spot},get yaw(){return yaw},get still(){return !!frozen},set calm(v){if(A.phase==='wait')still=reduced||!!v},get calm(){return still}}
}
export const begin=()=>globalThis.chimeraArrive=ASKED.test(globalThis.location?.search??'')?makeArrive():undefined
remember();begin()

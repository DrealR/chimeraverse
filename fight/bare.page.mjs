// The clear picture on the page (bare.mjs says what is seen, bare.css how it goes). It changes what is seen and never what a press does.
//
// Rule: only over the open city. A tournament, the practice and the check of a controller keep the page they had.
// Rule: whatever goes wrong here, everything is on the glass again.
import {shows,makeHelp,did,missing,DONE,SHOW} from './bare.mjs'
import {padNames} from './pad.mjs'
import {label,AT} from './padmap.mjs'
import {needs,TABLE} from './climb.mjs'
const ONE='one: ',PACES=[700,1200,2000,3200] // PACES: ms the light stays on one line, as on the front page (title/one.mjs)
const words=b=>b.getAttribute?.('aria-label')||[...b.childNodes].filter(n=>n.nodeName!=='SMALL').map(n=>n.textContent).join('').trim()

export function makeClear({doc=document,win=globalThis,store=(()=>{try{return localStorage}catch{return null}})()}={}){
  const get=id=>doc.getElementById(id),kept=(k,no)=>{try{return JSON.parse(store.getItem(k))??no}catch{return no}},keep=(k,v)=>{try{v===null?store.removeItem(k):store.setItem(k,JSON.stringify(v))}catch{/* a private window keeps nothing */}}
  const body=doc.body,help=makeHelp({store:kept(DONE,null),keep:v=>keep(DONE,v)}),asked=/[?&](?:train|family|crowd|duel|pad)\b/.test(win.location?.search??''),fingers=!!win.matchMedia?.('(pointer: coarse)')?.matches
  let buttons=kept(SHOW,null),typed=false,g=false,codes=[],dragged=0,carried=false,corner=false,said='',ones=null,line=null,dead=false,last=null,seen={}
  if(typeof buttons!=='boolean')buttons=null
  const C=()=>win.chimera,S=()=>C().arena.s,climb=()=>S()?.climb,city=()=>!asked&&body.classList.contains('roam')&&!!climb()
  const typing=e=>/^(?:INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName??'')
  const first=()=>C().padroom.player(1),device=()=>{const d=first()?.device;return d==='play'||d==='box'?'pad':fingers&&!typed?'touch':'keys'}
  const names=()=>{const k=first()?.device==='box'?'box':'play';return {...padNames(k==='box'?'xbox':''),all:label(AT.l2,k),options:label(AT.options,k)}}
  win.addEventListener('keydown',e=>{if(typing(e)||e.metaKey||e.ctrlKey)return;typed=true;if(e.code==='KeyG')g=true;if(!e.repeat&&codes.length<16)codes.push(e.code)},true)
  win.addEventListener('keyup',e=>{if(e.code==='KeyG')g=false},true);win.addEventListener('blur',()=>{g=false})
  win.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')typed=false},true)
  win.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;corner=!doc.pointerLockElement&&!e.buttons&&e.clientY<110&&e.clientX>win.innerWidth-220;if(e.buttons||doc.pointerLockElement)dragged+=Math.abs(e.movementX??0)+Math.abs(e.movementY??0)},true)

  // ---- one picture
  const put=(k,on)=>{if(seen[k]!==!!on){seen[k]=!!on;body.classList.toggle(k,!!on)}}
  const speak=t=>{if(!line){line=doc.createElement('div');line.id='clearline';line.setAttribute('role','status');get('stage').append(line)}if(t===said)return;said=t;line.classList.toggle('on',!!t);if(t)line.textContent=t} // while it goes the words stay in it
  function facts(){
    const room=C().padroom,all=room.players.map(n=>room.player(n)),dev=device(),c=climb(),f=S().f[C().me],here=C().door.inside&&!S().minds?.[C().me]&&!doc.documentElement?.classList?.contains('arriving'),page=room.page
    return {f,c,page,dev,here,fight:c.mood==='fight',held:!page&&(g||all.some(p=>p?.second)),asked:[...room.asked??[]],look:all[0]?.look??[0,0]}
  }
  function step(dt){
    if(!city()){for(const k of Object.keys(seen))put(k,false);if(said)speak('');return}
    const q=facts(),v=shows({city:true,touch:q.dev==='touch',buttons,held:q.held,fight:q.fight});put('clear',v.clear);put('clear-powers',v.clear&&v.powers);put('clear-bars',v.clear&&v.bars);put('clear-thumbs',v.thumbs);put('clear-corner',v.clear&&corner);put('clear-page',v.clear&&!!q.page)
    if(q.page==='sheet')more();walk()
    if(q.here){
      const h=q.f.hold,thing=!!h&&!(h.to>=0),flat=Math.hypot(q.f.v[0],q.f.v[2])
      help.did([...did({codes,asked:q.asked,moving:!!q.f.onFoot&&flat>1.5&&flat<60,looking:Math.hypot(...q.look)>.4||dragged>60,air:c_(q),held:q.held,page:q.page,device:q.dev,struck:q.f.act?.kind==='strike'}),...(thing?['thing']:carried?['throw']:[])]);carried=thing
    }
    codes=[];if(dragged>60)dragged=0
    if(!v.clear){if(said)speak('');return}
    const hush=!q.here||!!q.page||q.held||C().shout?.talking||get('caption')?.classList.contains('on')||q.f.down>0
    off=q.f.onFoot===false?off+dt:0
    const n=C().me;speak(help.step(dt,{hush,afoot:off<1,device:q.dev,fight:q.fight,canFly:!q.c.wings[n]&&q.c.atoms[n]>=needs.wings,calling:C().padroom.calling,n:names()})??'')
  }
  let off=0 // s since your feet were on the ground
  const c_=q=>q.c.mode[C().me]==='air'
  // ---- Options. What people in the street do too, and every button that left the picture.
  const street=()=>[...doc.querySelectorAll('#free .row button')]
  function fights(close){
    if(!city())return [];const [fight,all,duel]=street(),s=climb(),me=C().me,full=!!s.wings[me]&&s.atoms[me]>=TABLE.most,go=b=>()=>{close();b.click()};if(!duel)return []
    return [['fight',s.mood==='fight'?'Stop fighting':'Fight','',go(fight)],['powers','All powers',full?'On':'Off',go(all)],['duel','Full duel','',go(duel)]]
  }
  // The camera's own buttons, wherever they are asked for: the same words, and a press on one of them is a press on the real one. A controller cannot move the slider behind the last one, and its switches are lines of Options already.
  const eyes=close=>[...doc.querySelectorAll('.reins-row button')].map(b=>({b,name:b.textContent==='Look'?'How looking feels':b.textContent,go(){close();if(b.hasAttribute('aria-expanded'))b.focus();b.click()}}))
  function rest(close,menu){
    if(!city())return [];const show=buttons??device()==='touch'
    const out=[...(show?[]:eyes(close).filter(q=>device()!=='pad'||!q.b.hasAttribute('aria-expanded')).map((q,i)=>['eye-'+i,q.name,'',q.go])),['showme','Show me the buttons',show?'On':'Off',()=>{buttons=!show;keep(SHOW,buttons);if(buttons)help.again();win.chimera.padroom.open('menu',{at:'[data-item=showme]'})}]];if(win.chimeraApp?.all)return out
    const found=[...doc.querySelectorAll('#util button')].map(b=>({id:b.id||(b.closest?.('#ours')?/join/i.test(words(b))?'join':'share':''),name:words(b),off:b.disabled,hidden:b.hidden,b}))
    return [...out,...missing(found,menu).map((q,i)=>['off-'+(q.id||i),q.name,q.b.hasAttribute('aria-pressed')&&!/\b(?:on|off)$/i.test(q.name)?q.b.getAttribute('aria-pressed')==='true'?'On':'Off':'',()=>{close();if(q.b.hasAttribute('aria-expanded'))q.b.focus();q.b.click()}])]
  }
  // ---- Every move: your powers and the camera, with what each of them is pressed with
  function more(){
    const sheet=get('padsheet');if(!sheet||sheet.querySelector('.clearmore'))return;const make=(tag,text)=>{const e=doc.createElement(tag);if(text)e.textContent=text;return e},box=make('div'),room=C().padroom;box.className='clearmore'
    const acts=[...doc.querySelectorAll('#acts button')].filter(b=>win.getComputedStyle(b).display!=='none');if(acts.length&&!win.chimeraApp?.sheet){const p=make('p');for(const b of acts){const s=make('span'),k=b.querySelector('small')?.textContent.trim();if(k)s.append(make('b',k));s.append(words(b));p.append(s)}box.append(make('h3','Your powers'),p)}
    const see=eyes(()=>room.close());if(see.length){const d=make('div');for(const {b,name,go} of see){const e=make('button',name);e.type='button';if(b.hasAttribute('aria-pressed'))e.setAttribute('aria-pressed',b.getAttribute('aria-pressed'));e.onclick=go;d.append(e)}box.append(make('h3','The camera'),d)}
    const foot=sheet.querySelector('.padfoot');foot?foot.before(box):sheet.append(box)
  }
  // ---- one button for everything: the light walks over the lines of Options, and the next press takes the lit one
  const lines=()=>[...(get(C().padroom.page==='sheet'?'padsheet':'padmenu')?.querySelectorAll('button')??[])]
  function walk(){if(!ones)return;if(!C().padroom.page){ones=null;return}const t=win.performance.now(),l=lines();if(!l.length)return;if(t-ones.t>ones.pace){ones.t=t;ones.k=(ones.k+1)%l.length}const b=l[ones.k%l.length];if(doc.activeElement!==b)b.focus()}
  function one(t){
    if(ones&&C().padroom.page){const l=lines(),b=l[ones.k%l.length],was=C().padroom.page;ones.t=win.performance.now();b?.click();if(C().padroom.page!==was)ones.k=0;return true}
    if(!t.startsWith?.(ONE))return false;const w=t.slice(ONE.length);if(w==='fight')street()[0]?.click();else if(w==='options'){C().padroom.open('menu');ones={k:0,t:win.performance.now(),pace:PACES[kept('ways',{}).pace]??1200}}else return false
    return true
  }
  function fail(e){if(dead)return;dead=true;console.warn('The clear picture rests:',e?.message??e);for(const k of Object.keys(seen))body.classList.remove(k);line?.remove();api.off=true}
  const api={fights:c=>{try{return fights(c)}catch(e){fail(e);return []}},rest:(c,m)=>{try{return rest(c,m)}catch(e){fail(e);return []}},off:false,
    // May this small word be said? undefined: with the buttons on, the page says what it always said.
    hint:id=>dead||!seen.clear?undefined:help.hint(id),step,help,get line(){return said},get clear(){return !!seen.clear}}
  function turn(t){if(dead||typeof win.requestAnimationFrame!=='function')return;win.requestAnimationFrame(turn);const dt=Math.min(.1,Math.max(0,(t-(last??t))/1000));last=t;if(!win.chimera?.padroom||!win.chimera.arena)return;if(!api.on){api.on=true;const send=win.chimera.send;win.chimera.send=t=>one(String(t))?undefined:send(t)}try{step(dt)}catch(e){fail(e)}}
  win.requestAnimationFrame(turn);return api
}
if(globalThis.document?.getElementById?.('util')&&typeof requestAnimationFrame==='function')globalThis.chimeraClear=makeClear()

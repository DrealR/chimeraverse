// The radio on the page: one button with the name of the song, and a small panel with the stations, Next, and two sliders.
// Keys: U opens and closes it, the full stop is the next song. Controller: hold the small button left of the touchpad, then the arrows, ✕ and ○. Touch: everything is a button.
// Rule: the fight goes on behind it. Only the buttons the panel uses are kept from the fight, and only while it is open.
import {NAMES,walk,makeHold} from './radio.mjs'
import {STEPS,step,recall} from './mix.mjs'
const STYLE=`#tune{max-width:11em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#radio{position:absolute;right:150px;top:106px;z-index:2;width:252px;box-sizing:border-box;padding:12px 14px 10px;border-radius:14px;background:#241b1ff2;color:var(--ink);font-size:14px;display:grid;gap:8px;touch-action:manipulation}#radio[hidden]{display:none}
#radio h2{font:400 19px/1.25 var(--place);margin:0}#radio p{margin:0;color:var(--soft);font-size:13px;line-height:1.35}#radio p:empty{display:none}
#radio .row{display:flex;flex-wrap:wrap;gap:6px}#radio button{border:0;border-radius:9px;background:var(--bubble);color:inherit;font:inherit;padding:0 11px;min-height:44px}#radio button[aria-pressed=true]{background:var(--ink);color:var(--ground)}#radio button:disabled{opacity:.45}
#radio label{display:grid;grid-template-columns:4.4em 1fr 1.4em;align-items:center;gap:8px;min-height:44px}#radio input{width:100%;margin:0;height:44px;accent-color:var(--ink);background:none}#radio output{text-align:right;font-variant-numeric:tabular-nums}
@media(max-width:759px){#radio{right:12px;left:12px;top:150px;width:auto}}@media(max-height:519px){#radio{top:12px;bottom:auto;max-height:calc(100dvh - 24px);overflow:auto;gap:4px}}`
const had=()=>{try{return localStorage.getItem('chimera_mix')}catch{return null}},keep=v=>{try{localStorage.setItem('chimera_mix',JSON.stringify(v))}catch{}}
export const levels=()=>recall(had())
export function makeRadioPage({ears,wake=()=>{},stage=document.getElementById('stage'),util=document.getElementById('util')}){
  const make=(tag,more={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(more))k in e&&k!=='list'?e[k]=v:e.setAttribute(k,v);e.append(...kids);return e}
  const button=make('button',{id:'tune',type:'button',title:'U'},'Music');button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls','radio')
  const name=make('h2'),note=make('p'),list=make('div',{className:'row'}),skip=make('button',{type:'button',title:'.'},'Next song'),line=make('div',{className:'row'},skip)
  const mix={...levels()},slide=(k,label)=>{const out=make('output',{},String(mix[k])),box=make('input',{type:'range',min:'0',max:String(STEPS),step:'1'});box.value=String(mix[k]);box.setAttribute('aria-label',label)
    box.addEventListener('input',()=>set(k,Number(box.value)));box.addEventListener('pointerup',()=>box.blur());return {k,box,out,row:make('label',{},label,box,out)}}
  const sliders=[slide('music','Music'),slide('effects','Effects')],panel=make('section',{id:'radio',hidden:true},name,note,list,line,...sliders.map(s=>s.row));panel.setAttribute('aria-label','Music')
  function set(k,v){mix[k]=step(v);const s=sliders.find(q=>q.k===k);s.box.value=String(mix[k]);s.out.textContent=String(mix[k]);ears.levels(mix);keep(mix)}
  let open=false,at=[0,0],stations=[],taken=false;const held={},hold=makeHold()
  function paint(){const n=ears.radio.now;button.textContent=n.name?'♪ '+n.name:'Music';name.textContent=n.name||NAMES[n.station];note.textContent=n.note||(n.name?'Played by Reemy':'');skip.disabled=!n.name;skip.hidden=!n.name;line.hidden=!n.name
    if(stations.join()!==n.stations.join()){stations=[...n.stations];list.replaceChildren(...stations.map(s=>{const b=make('button',{type:'button'},NAMES[s]);b.dataset.station=s;b.addEventListener('click',()=>{wake();ears.radio.pick(s)});return b}))}
    for(const b of list.children)b.setAttribute('aria-pressed',b.dataset.station===n.station)}
  const rows=()=>[[...list.children],...(line.hidden?[]:[[skip]]),...sliders.map(s=>[s.box])],look=()=>rows()[at[0]]?.[at[1]]?.focus({focusVisible:true})
  function toggle(v=!open,by=''){if(v===open)return;open=v;panel.hidden=!open;button.setAttribute('aria-expanded',open);paint();if(open&&by){at=[0,Math.max(0,stations.indexOf(ears.radio.now.station))];look()}else if(!open&&panel.contains?.(document.activeElement))document.activeElement.blur()}
  const next=()=>{wake();ears.radio.next()}
  function move(way,from=at){const r=rows(),m=walk(r.map(x=>x[0]?.type==='range'?0:x.length),from,way);at=m.at;look();if(m.slide){const s=sliders.find(v=>v.box===r[at[0]][0]);set(s.k,mix[s.k]+m.slide)}}
  skip.addEventListener('click',next);button.addEventListener('click',()=>{wake();toggle()})
  // While something in the panel has the keys, these are the panel's. The left and right arrows move a slider by themselves.
  const ARROWS={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}
  panel.addEventListener('keydown',e=>{const way=ARROWS[e.code],own=['Escape','KeyU','Period','Tab','Space','Enter'].includes(e.code);if(!way&&!own)return;e.stopPropagation()
    if(e.code==='Escape'||e.code==='KeyU'){e.preventDefault();toggle(false)}else if(e.code==='Period'){e.preventDefault();next()}
    else if(way&&(e.target?.type!=='range'||way==='up'||way==='down')){e.preventDefault();const r=rows(),i=r.findIndex(x=>x.includes(e.target));move(way,i<0?at:[i,r[i].indexOf(e.target)])}})
  // What the fight may see of the controllers. The hold opens it, and what the open panel uses is not a move.
  const USED=[0,1,12,13,14,15],without=(g,list,also=-1)=>({id:g.id,index:g.index,connected:g.connected,mapping:g.mapping,axes:g.axes,vibrationActuator:g.vibrationActuator,hapticActuators:g.hapticActuators,buttons:[...g.buttons].map((b,i)=>i===also?{pressed:true,touched:true,value:1}:list.includes(i)?{pressed:false,touched:false,value:0}:b)})
  function pads(all,dt=1/60){
    const g=all.find(p=>p?.connected&&(p.buttons?.[8]?.pressed||open))??null,small=!!g?.buttons?.[8]?.pressed,q=hold(small,dt)
    if(q==='open'){wake();toggle(!open,'pad')}
    const once=i=>{const d=!!g?.buttons?.[i]?.pressed,was=held[i];held[i]=d;return d&&!was}
    if(open&&g){for(const [i,way] of [[12,'up'],[13,'down'],[14,'left'],[15,'right']])if(once(i))move(way)
      if(once(0)){const r=rows()[at[0]]?.[at[1]];if(r?.type!=='range'){r?.click();look()}}if(once(1))toggle(false);taken=true}
    // A button that was down when the panel closed belongs to the panel until it comes up.
    else if(taken&&!USED.some(i=>all.some(p=>p?.buttons?.[i]?.pressed)))taken=false
    if(!open&&!taken&&q==='idle')return all
    return all.map(p=>p?.connected?without(p,open||taken?[...USED,8]:[8],q==='tap'&&!open?8:-1):p)
  }
  const style=document.createElement('style');style.textContent=STYLE;(document.head??document.body).append(style);document.getElementById('sound')?.after?.(button);if(!button.parentNode)util.append(button);stage.append(panel)
  ears.levels(mix);ears.radio.onchange=paint;paint();ears.radio.list()
  return {toggle,next,pads,paint,set,get open(){return open},get levels(){return {...mix}}}
}

// What a controller looks like on the page: its shapes, its picture, the row of hints, the page of moves, the pause page, the letters.
// Only drawing. What any of it means is in padmap.mjs, and when it shows is in padroom.mjs.
import {MOVES,label,move,COUNT,buttonsOf,buttonOf,job,FILL} from './padmap.mjs'
export const CSS=`
body.pad #acts{display:none!important}
.pk{display:inline-grid;place-items:center;min-width:26px;height:26px;padding:0 7px;border-radius:8px;background:#0b0d12c9;box-shadow:inset 0 0 0 1.5px #f7efe68c;color:var(--ink);font:600 13px/1 system-ui,sans-serif;white-space:nowrap;vertical-align:middle}
.pk.round{border-radius:50%;padding:0;width:26px}.pk svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}.pk .solid{fill:currentColor;stroke:none}.pk .dim{opacity:.35}
#padbars{grid-column:1/-1;width:100%;pointer-events:none}.padbar{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 16px;min-height:30px;font-size:15px;line-height:26px;text-shadow:0 1px 4px #000d,0 0 10px #000a;opacity:0;transition:opacity .3s}.padbar.on{opacity:1}.padbar span{display:inline-flex;align-items:center;gap:7px}.padbar .pk{text-shadow:none}
.padbar.second{gap:7px;transition:none}.padbar.second span{padding:4px 11px 4px 6px;border-radius:12px;background:#0b0d12b8}.outside .padbar{display:none}
#padbars.more{display:flex;justify-content:space-between;gap:10px 34px}#padbars.more .padbar{flex:1 1 0;justify-content:flex-start}#padbars.more .padbar+.padbar{justify-content:flex-end}.padbar i{font-style:normal;opacity:.72;align-self:center}
#padcall{position:absolute;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);margin:0;z-index:4;white-space:nowrap;padding:3px 11px;border-radius:9px;background:#0b0d12a6;font-size:14px;line-height:20px;color:var(--ink);pointer-events:none;opacity:0;transition:opacity .4s}#padcall.on{opacity:1}
.padpage{position:absolute;inset:0;z-index:5;overflow:auto;background:#1b1417ee;color:var(--ink);display:grid;align-content:center;justify-items:center;padding:max(18px,env(safe-area-inset-top)) 18px max(18px,env(safe-area-inset-bottom))}.padpage[hidden]{display:none}
.padpage h2{margin:0;font:400 clamp(26px,3.6vw,38px)/1.1 var(--place)}.padpage p{margin:8px 0 0;color:var(--soft);max-width:44ch;text-align:center}
.padfoot{margin-top:18px;display:flex;gap:20px;flex-wrap:wrap;justify-content:center;color:var(--soft);font-size:15px}.padfoot span{display:inline-flex;gap:8px;align-items:center}.padfoot button{border:0;background:none;padding:8px;min-height:44px;color:inherit;display:inline-flex;gap:8px;align-items:center}
.padat{outline:2.5px solid var(--aster)!important;outline-offset:2px}
.draw{display:block;width:100%;height:auto}.draw .shell{fill:#33272c;stroke:#f7efe655;stroke-width:1.5}.draw [data-b]{fill:#1b1417;stroke:#f7efe6a6;stroke-width:1.6;transition:fill .12s}.draw [data-b].seen{stroke:var(--aster)}.draw [data-b].on{fill:var(--aster);stroke:var(--aster)}.draw .ink{fill:none;stroke:#f7efe6;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;pointer-events:none}.draw .on+.ink{stroke:#1b1417}.draw text{font:600 13px system-ui,sans-serif;fill:#cbb9b1;text-anchor:middle}.draw .far{fill:var(--aster)}
#padsheet .cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,440px) minmax(0,1fr);gap:26px;align-items:center;width:min(1320px,100%);margin-top:14px}
#padsheet table{border-collapse:collapse;width:100%;font-size:15px;line-height:1.2}#padsheet td,#padsheet th{padding:6px 8px;text-align:left;vertical-align:middle;border-top:1px solid #f7efe61f}#padsheet tr:first-child>*{border-top:0}#padsheet th{font-weight:400;color:var(--aster);font-size:14px;padding-bottom:4px}#padsheet td:first-child{width:1%;white-space:nowrap}#padsheet td:last-child{color:var(--aster)}#padsheet td small{display:block;margin-top:2px;font-size:13px;color:var(--soft)}#padsheet td small .pk{min-width:20px;height:18px;padding:0 4px;font-size:10px;border-radius:5px;margin-right:3px}#padsheet .later{opacity:.5}#padsheet tr.on td{background:#5fd3cf2e}
#padmenu .list{display:grid;grid-template-columns:repeat(2,minmax(0,290px));gap:9px;margin-top:18px;width:min(590px,100%)}#padmenu button{border:0;border-radius:13px;min-height:48px;padding:8px 18px;background:var(--field);text-align:left;display:flex;justify-content:space-between;gap:12px;align-items:center}#padmenu button:first-child{background:var(--ink);color:var(--ground);font-weight:600}#padmenu button i{font-style:normal;color:var(--soft)}#padmenu button:first-child i{color:inherit}
#padnote button{margin-top:20px;border:0;border-radius:22px;min-height:46px;padding:0 24px;background:var(--ink);color:var(--ground);font-weight:600}
#padkeys{display:none;margin:0 10px 10px;gap:4px;grid-template-columns:repeat(10,minmax(0,1fr))}body.pad.talk #padkeys{display:grid}#padkeys button{border:0;border-radius:7px;min-height:30px;padding:0;background:#453439c9;font-size:15px}#padkeys .wide{grid-column:span 5}#padkeys .padat{background:var(--aster);color:var(--ground)}
@media(max-width:1100px){#padsheet{align-content:start}#padsheet .cols{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 18px}#padsheet .pic{grid-column:1/-1;grid-row:1;width:min(420px,100%);margin:auto}}
@media(max-width:620px){#padsheet .cols{grid-template-columns:minmax(0,1fr)}#padsheet .pic{width:min(300px,100%)}#padsheet table{font-size:14px}#padsheet td{padding:4px 7px}#padmenu .list{grid-template-columns:minmax(0,1fr);gap:6px}#padmenu button{min-height:44px}.padbar{gap:5px 11px;font-size:14px}}
@media(max-height:760px) and (min-width:1101px){#padsheet td,#padsheet th{padding:3px 8px}#padsheet table{font-size:14px}}
`
const ICON=['<path d="M3 3L13 13M13 3L3 13"/>','<circle cx="8" cy="8" r="5.6"/>','<rect x="2.6" y="2.6" width="10.8" height="10.8"/>','<path d="M8 2.4L14 13H2Z"/>']
const arrow=['<path class="solid" d="M8 1l3.4 5H4.600z"/>','<path class="solid" d="M8 15l3.400-5H4.600z"/>','<path class="solid" d="M1 8l5-3.400v6.800z"/>','<path class="solid" d="M15 8l-5-3.400v6.800z"/>'],cross='<path class="solid dim" d="M6.300 6.300h3.400v3.400H6.300z"/>'
const svg=x=>`<svg viewBox="0 0 16 16" aria-hidden="true">${x}</svg>`
// One button as people know it. Shapes for a PlayStation controller, letters for the other one. 'ls' and 'rs' are the sticks themselves.
export function glyph(k,kind='play'){
  if(k==='ls'||k==='rs')return `<b class="pk round" aria-label="${k==='ls'?'left':'right'} stick">${svg('<circle cx="8" cy="8" r="3"/><path d="M8 .9v1.500M8 13.600v1.500M.9 8h1.500M13.600 8h1.500"/>')}</b>`
  if(k>=0&&k<4)return kind==='box'?`<b class="pk round">${label(k,kind)}</b>`:`<b class="pk round" aria-label="${['cross','circle','square','triangle'][k]}">${svg(ICON[k])}</b>`
  if(k>=12&&k<16)return `<b class="pk round" aria-label="${['up','down','left','right'][k-12]}">${svg(arrow.map((a,i)=>i===k-12?a:a.replace('solid','solid dim')).join('')+cross)}</b>`
  return `<b class="pk">${label(k,kind)}</b>`
}
// The whole controller, drawn by us. Every part carries its number, so a press can light it.
export function drawing(kind='play'){
  const part=(i,shape,ink='')=>shape.replace('/>',` data-b="${i}"/>`)+(ink?`<g class="ink">${ink}</g>`:''),face=[[472,186],[508,150],[436,150],[472,114]],pads=[[128,120,'M128 136l-10-11v-20h20v20z'],[128,180,'M128 164l-10 11v20h20v-20z'],[98,150,'M112 150l-11-10h-20v20h20z'],[158,150,'M144 150l11-10h20v20h-20z']]
  const sh=(x,y,i)=>kind==='box'?`<text x="${x}" y="${y+5}">${label(i,kind)}</text>`:[`<path d="M${x-6} ${y-6}l12 12m0-12l-12 12"/>`,`<circle cx="${x}" cy="${y}" r="7"/>`,`<rect x="${x-6}" y="${y-6}" width="12" height="12"/>`,`<path d="M${x} ${y-8}l8 13h-16z"/>`][i]
  const stick=(x,i,k)=>part(i,`<circle cx="${x}" cy="232" r="37"/>`)+`<circle class="knob" data-k="${k}" cx="${x}" cy="232" r="23" fill="#453439" stroke="#f7efe6a6" stroke-width="1.6"/>`
  const trig=(x,i)=>part(i,`<rect x="${x}" y="4" width="84" height="32" rx="12"/>`)+`<rect class="far" data-v="${i}" x="${x}" y="4" width="84" height="32" rx="12" style="transform-origin:0 36px;transform:scaleY(0)"/><text x="${x+42}" y="25">${label(i,kind)}</text>`
  const bump=(x,i)=>part(i,`<rect x="${x}" y="42" width="92" height="20" rx="9"/>`)+`<text x="${x+46}" y="57">${label(i,kind)}</text>`
  return `<svg class="draw" viewBox="0 0 600 392" role="img" aria-label="A controller">${trig(90,6)}${trig(426,7)}${bump(86,4)}${bump(422,5)}<path class="shell" d="M150 70C190 60 410 60 450 70C505 80 540 140 560 230C576 310 570 372 535 380C500 388 478 350 452 306C440 286 425 280 400 280H200C175 280 160 286 148 306C122 350 100 388 65 380C30 372 24 310 40 230C60 140 95 80 150 70Z"/>
${part(17,'<path d="M206 80H394L386 166Q384 176 374 176H226Q216 176 214 166Z"/>')}${part(8,'<rect x="180" y="82" width="12" height="26" rx="6"/>')}${part(9,'<rect x="408" y="82" width="12" height="26" rx="6"/>')}
${pads.map(([,,d],i)=>part(12+i,`<path d="${d}"/>`)).join('')}${face.map(([x,y],i)=>part(i,`<circle cx="${x}" cy="${y}" r="18"/>`,sh(x,y,i))).join('')}${stick(215,10,0)}${stick(385,11,1)}</svg>`
}
// What the controller is doing right now, on such a drawing.
export function light(root,live,seen=null){
  if(!root)return;for(const e of root.querySelectorAll('[data-b]')){const i=+e.dataset.b;e.classList.toggle('on',!!live?.b[i]);if(seen)e.classList.toggle('seen',seen.has(i))}
  for(const e of root.querySelectorAll('[data-v]'))e.style.transform=`scaleY(${(live?.v[+e.dataset.v]??0).toFixed(2)})`
  for(const e of root.querySelectorAll('[data-k]')){const k=+e.dataset.k*2;e.style.transform=`translate(${((live?.axes[k]??0)*13).toFixed(1)}px,${((live?.axes[k+1]??0)*13).toFixed(1)}px)`}
}
const LEFT=[6,4,12,13,14,15,'ls',10,8],RIGHT=[7,5,3,1,2,0,'rs',11,9,17]
const STICK={ls:'Move',rs:'Look round'},WITH={rs:'Zoom, with the camera button kept down'} // what a stick itself does, alone and with L2
// Every move, from the map itself: nobody writes this table by hand. A button that is more than one move says when it is which.
export function table(side,kind='play',soon=[]){
  const on=(b,going)=>{const n=job(b,going);return n?MOVES[n]:null},alone=b=>on(b,0),loaded=b=>{const m=on(b,FILL);return m&&m.force?m:null}
  const pair=id=>buttonsOf(id).map(b=>glyph(b,kind)).join(''),also=id=>`<small>${pair(id)} ${move(id).name.toLowerCase()}</small>`
  const more=m=>MOVES.filter(q=>q?.from===m.id).map(q=>`<small>${q.when}: ${q.name.toLowerCase()}</small>`).join('')+(m.id==='boost'||m.id==='lock'?'<small>Both sticks clicked together: your own gift</small>':'')+(m.id==='boost'?'<small>Clicked again: the next gear, once it opens</small><small>Fast at the one you locked on: step behind them</small>':'')+(m.id==='heavy'?'<small>Stick up lifts, down slams, sideways sends far</small>':m.id==='sheet'||m.id==='home'?`<small>${m.does}</small>`:'')+(m.id==='guard'?'<small>At the last moment: a parry</small>'+(move('bear').with===null?'':also('bear')):m.id==='beam'?'<small>Hold: it keeps pouring</small>':m.id==='grab'?'<small>Keep it down: swing them. Let go: throw them where you lean</small>':'')
  const cell=m=>m?`<td class="${soon.includes(m.id)?'later':''}">${m.name}${soon.includes(m.id)?', coming':''}${more(m)}</td>`:'<td></td>'
  return `<table><tr><th></th><th></th><th>With ${label(buttonOf('charge'),kind)} held</th></tr>${(side==='left'?LEFT:RIGHT).map(b=>`<tr data-row="${b}"><td>${b===10||b===11?`${glyph(b===10?'ls':'rs',kind)} click`:glyph(b,kind)}</td>${typeof b==='string'?`<td>${STICK[b]}</td><td>${WITH[b]??''}</td>`:cell(alone(b))+cell(loaded(b))}</tr>`).join('')}</table>`
}
export const shown=()=>new Set([...LEFT,...RIGHT].filter(b=>typeof b==='number'))
export const LETTERS=[...'1234567890','q','w','e','r','t','y','u','i','o','p','a','s','d','f','g','h','j','k','l',"'",'z','x','c','v','b','n','m',',','.','?']
export {COUNT}

// The hand on the dial: a slider from blocks to real, and rain. The live page fetches it when the address says ?dial.
import {TOP,nameAt} from './dial.mjs'
const style=`#dial{position:absolute;left:14px;top:86px;width:min(210px,46vw);display:grid;gap:2px;text-shadow:0 1px 6px #000c;transition:opacity 1.6s .7s}.outside #dial{opacity:0;transition:none}
#dial label{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:14px}#dial output{font:400 19px/1.1 var(--place)}#dial input{width:100%;height:44px;margin:0;accent-color:var(--aster);cursor:ew-resize;touch-action:none}#dial .wet{justify-content:start;min-height:44px;width:max-content;cursor:pointer}#dial .wet input{width:20px;height:20px;cursor:pointer}`
// view(): the picture now, which is made again when a phone takes the card away. rung: where to stand, or null for the top. rain: whether it rains.
export function makeDial({view,rung=null,rain=false}){
  const make=(tag,more={},...kids)=>{const e=document.createElement(tag);for(const [k,v] of Object.entries(more))k in {textContent:1,checked:1,className:1}?e[k]=v:e.setAttribute(k,v);e.append(...kids);return e}
  const name=make('output',{id:'rungname',for:'rung'}),slide=make('input',{id:'rung',type:'range',min:0,max:TOP,step:.01}),wet=make('input',{id:'rain',type:'checkbox',checked:rain})
  const box=make('div',{id:'dial'},make('style',{textContent:style}),make('label',{for:'rung'},make('span',{textContent:'Blocks to real'}),name),slide,make('label',{className:'wet'},wet,make('span',{textContent:'Rain'})))
  const say=()=>{const now=nameAt(+slide.value);name.textContent=now;slide.setAttribute('aria-valuetext',now)}
  const turn=x=>{slide.value=String(Math.max(0,Math.min(TOP,x)));say();view().setDial?.(+slide.value)}
  // 25 millimetres an hour, a hard shower. It wets the picture and never the fight.
  const pour=()=>view().setRain?.(wet.checked?25:0)
  slide.value=String(Math.min(TOP,rung??TOP));say();document.getElementById('stage').append(box)
  slide.addEventListener('input',()=>turn(+slide.value));wet.addEventListener('change',pour)
  for(const e of ['keydown','keyup','pointerdown'])for(const q of [slide,wet])q.addEventListener(e,x=>x.stopPropagation())
  addEventListener('keydown',e=>{if(e.target.closest?.('input,textarea')||e.ctrlKey||e.metaKey||e.altKey)return;if(e.key==='[')turn(Math.ceil(+slide.value)-1);if(e.key===']')turn(Math.floor(+slide.value)+1)})
  return {box,slide,name,wet,meet(){turn(+slide.value);pour()}}
}

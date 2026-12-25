import {makePace} from './pace.mjs'
const ROUND='chimera.round',KEY='chimera.top' // stays in this browser
export function makePacePage(doc=document,store=globalThis.localStorage){
  let best=0,quick=0;try{best=Number(store?.getItem(KEY))||0;quick=Number(store?.getItem(ROUND))||0}catch{}
  const law=makePace({best,quick}),box=doc.createElement('div'),now=doc.createElement('b'),note=doc.createElement('span');box.id='pace';box.setAttribute('aria-hidden','true');box.append(now,note)
  const css=doc.createElement('style');css.textContent=`#pace{position:fixed;right:max(28px,env(safe-area-inset-right));bottom:max(26px,env(safe-area-inset-bottom));z-index:4;display:grid;justify-items:end;gap:2px;color:#f6f1e4;text-shadow:0 1px 3px #0009;pointer-events:none;opacity:0;transition:opacity .25s}#pace.on{opacity:1}#pace b{font:600 clamp(24px,3.2vw,40px)/1 system-ui,sans-serif;font-variant-numeric:tabular-nums}#pace span{font:500 16px/1.3 system-ui,sans-serif;font-variant-numeric:tabular-nums}#pace.fresh b{color:#ffd77a}@media (pointer:coarse){#pace{right:auto;left:50%;transform:translateX(-50%);justify-items:center;bottom:auto;top:max(54px,env(safe-area-inset-top))}}@media (prefers-reduced-motion:reduce){#pace{transition:none}}`
  doc.body.append(css,box);let last=null,kept=best,lap=quick
  return {law,paint({v,light,time,hide=false,gone,round,full,took}){
    const o=law.step({v,light,gone,round,full,took,dt:last===null?0:Math.min(.25,Math.max(0,time-last))});last=time
    if(now.textContent!==o.now)now.textContent=o.now;if(note.textContent!==o.note)note.textContent=o.note;box.classList.toggle('on',o.on&&!hide);box.classList.toggle('fresh',o.fresh)
    if(law.quick&&law.quick!==lap){lap=law.quick;try{store?.setItem(ROUND,lap.toFixed(2))}catch{}}
    if(!o.on&&law.best>kept){kept=law.best;try{store?.setItem(KEY,String(Math.round(kept)))}catch{}}
  }}
}

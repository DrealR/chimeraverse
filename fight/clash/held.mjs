// Empty hands stop feeding the beam. The energy still held in the
// collision can light up until the front departs. No new rays or watts.
import {keep_disc} from './held.rule.mjs'
const point=p=>p?.length===3&&p.every(Number.isFinite)
const delta=(a,b)=>a.map((x,k)=>x-b[k])
export function storedDisc(q,body){
 const e=q.fight?.energy
 if(q.gone||q.over||!Number.isFinite(e)||e<=0||!point(q.at)||q.fight.front?.phase!=='hold')return null
 const sides=[null,null]
 let near=Infinity,mask=4
 for(const h of q.who??[]){
    if((h.side!==0&&h.side!==1)||!Number.isInteger(h.id)||h.id<0)continue
    const p=body(h.id)
    if(!point(p))continue
    // When a teammate takes over, the face at their end follows their beam.
    const active=q.lines.some(l=>l.id===h.id&&l.side===h.side&&l.power>0)
    const current=sides[h.side]
    if(!current||active&&!current.active)sides[h.side]={id:h.id,p,active}
    near=Math.min(near,Math.hypot(...delta(p,q.at)))
    mask|=1<<h.side
 }
 if(!keep_disc(mask,Math.min(255,Math.ceil(e/1e6))))return null
 const [one,two]=sides,d=delta(two.p,one.p),gap=Math.hypot(...d)
 if(!(gap>.01&&Number.isFinite(gap)))return null
 const bias=(q.share?.[0]??0)-(q.share?.[1]??0)
 return {axis:d.map(x=>x/gap),lean:Number.isFinite(bias)?Math.max(-.96,Math.min(.96,bias)):0,one:one.id,two:two.id,near}
}

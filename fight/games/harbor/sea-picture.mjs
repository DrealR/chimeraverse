// Match time advances once per step. The painter is reused across
// rounds and is read by each lens, above and below, without a second hit.
import {makeImpact} from '../../impact.mjs'
const marks=new WeakMap()
export const entryAt=(g,i)=>marks.get(g)?.get(i)??null
export function seaPicture({phone=false,calm=false,create=makeImpact}={}){
 const water=create({phone,calm})
 let round=null,tick=-1,clock=0,site=null,activity=-1
 function start(g){
    if(g)marks.set(g,new Map())
    round=g;clock=g?.s?.time??0;tick=-1;activity=-1
    site=g?.a?.sea?.()??null
    water.frame(0,{trip:true})
 }
 function step(g){
    if(g!==round||g.s.tick<tick||g.s.time<clock)start(g)
    const s=g.s
    if(tick===s.tick)return
    tick=s.tick
    const dt=s.time-clock;clock=s.time
    if(!site||g.flight){
       if(activity>=0){marks.get(g)?.clear();water.frame(0,{trip:true});activity=-1}
       return
    }
    if(dt>0)water.tick(dt)
    for(const e of s.events){
       if(e.type!=='splash'&&e.type!=='skip'&&e.type!=='surface')continue
       if(!s.f[e.by]||!Number.isFinite(e.speed)||e.speed<=8||e.at?.length!==3||!e.at.every(Number.isFinite))continue
       if(e.type==='splash'&&e.speed>=35)marks.get(g).set(e.by,{t:s.time,p:[e.at[0],0,e.at[2]]})
       water.hear([e],s,-1,false)
       activity=s.time
    }
 }
 function show(view,pen,g,at,eye){
    const first=view.old??view
    first.water=null
    if(g!==round||!site||g.flight||!view.gl?.createShader||!activeAt(g.s.time))return false
    const options={s:g.s,at:i=>at[i],sea:site,me:-1,eye}
    water.frame(0,options)
    water.draw(view,pen,options)
    return !!first.water
 }
 function activeAt(t){return activity>=0&&(t-activity<3.25||water.hits.length>0)}
 return {start,step,show,get hits(){return water.hits.length},get drops(){return water.drops}}
}

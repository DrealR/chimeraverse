// Encounters in one arena tick, ordered by time of arrival. The same swept
// sphere as a rushing body, and voxel crossings in the town's own grid.
import {met} from '../weight.mjs'
import {CELL} from '../city.mjs'
import {sizeOf,wide} from '../size.mjs'
import {Same as M} from '../same.mjs'
import {add,sub,len,unit} from './law.mjs'
import {gentle,edge} from './paths.mjs'
const {floor,min,abs}=M
export const neighbour=mind=>mind===true||!!mind?.who&&!mind.whole
export const here=f=>f&&!f.out&&!(f.within>=0)
// The town's body(i) from play.mjs. Within seat zero is a real union.
// Keep the seat for scoring and follow the actual body until friends.part.
export const bodyOf=(s,i)=>{const f=s.f[i];return f?.within>=0?s.f[f.within]:f}
export const live=f=>f.act?.kind==='strike'&&f.act.live||f.fist?.move&&f.fist.phase==='live'
const point=(q,t)=>add(q.prev,sub(q.x,q.prev),t)
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// If both ends of the relative path are beyond the same face, the
// entire segment misses. Check this before allocating the swept vectors.
// A body supplies velocity and dt. A second word has its exact old point.
function touches(q,x,from,r,dt){
  for(let k=0;k<3;k++){
    const after=x[k]-q.x[k]
    if(abs(after)<=r)continue
    const before=(dt===undefined?from[k]:x[k]-from[k]*dt)-q.prev[k]
    if(after>r?before>r:before< -r)return null
  }
  const step=dt===undefined?sub(x,from):from.map(v=>v*dt)
  const u=met(sub(x,q.x),sub(sub(q.x,q.prev),step),r,1)
  return u===null?null:1-u
}

// Visit even the narrow slice of a cell cut by a diagonal. Probe just
// inside its first face so opening a west or bottom face frees the right pane.
export function pane(a,b,solid){
  let id=solid(a)
  if(id)return {t:0,id,at:a}
  if(floor(a[0]/CELL)===floor(b[0]/CELL)&&floor(a[1]/CELL)===floor(b[1]/CELL)&&floor(a[2]/CELL)===floor(b[2]/CELL))return null
  const d=sub(b,a),hop=d.map(n=>n?CELL/abs(n):Infinity)
  const next=d.map((n,k)=>n?((floor(a[k]/CELL)+(n>0?1:0))*CELL-a[k])/n:Infinity)
  for(let t=min(...next);t<1;t=min(...next)){
    for(let k=0;k<3;k++)if(next[k]<=t)next[k]+=hop[k]
    const at=add(a,d,t+min(1e-7,(min(1,...next)-t)/2))
    id=solid(at)
    if(id)return {t,id,at}
  }
  id=solid(b)
  return id?{t:1,id,at:b}:null
}
export function encounters({s,pals,solid,REACH,cross,hit,wall}){
  // At exactly the same instant a pane covers a word and a word covers a body.
  const rank=c=>c.id?0:c.other?1:2
  const first=(a,b)=>a.t-b.t||rank(a)-rank(b)
  function person(q,f,dt,v=f.v,span=edge(q)){
    const r=live(f)?REACH*sizeOf(f):wide(f)
    const t=touches(q,f.x,v,span+r,dt)
    if(t===null)return
    const at=point(q,t),there=add(f.x,v.map(n=>n*dt),t-1)
    if(!pane(at,there,solid))return {t,q,f,at,v,span}
  }
  function pair(q,other){
    const span=edge(q)+edge(other),t=touches(other,q.x,q.prev,span)
    if(t===null)return
    const at=point(other,t),there=point(q,t)
    if(!pane(at,there,solid))return {t,q,other,span,at:add(at,sub(there,at),.5)}
  }
  return (air,u,dt)=>{
    const contacts=[]
    for(let i=0;i<air.length;i++){
      const q=air[i]
      if(!q.energy||q.heldBy>=0||q.turned===s.tick)continue
      const stone=pane(q.prev,q.x,solid)
      if(stone)contacts.push({...stone,q})
      const width=edge(q)
      if(q.form.tiny||!width)continue
      const peace=s.climb?.mood==='calm'||gentle(q.form.verb)
      for(const f of s.f){
        if(f.i===q.by||pals(q.by,f.i)||!here(f)||peace&&!live(f)&&f.guard<0)continue
        const next=person(q,f,dt,f.v,width)
        if(next)contacts.push(next)
      }
      for(let j=0;j<i;j++){
        const b=air[j]
        if(!b.energy||b.form.tiny||b.heldBy>=0||b.turned===s.tick||b.by===q.by||pals(q.by,b.by))continue
        const next=pair(b,q)
        if(next)contacts.push(next)
      }
    }
    if(contacts.length>1)contacts.sort(first)
    const free=q=>q.energy>0&&q.heldBy<0&&q.turned!==s.tick&&q.met!==s.tick
    for(let i=0;i<contacts.length;i++){
      const {q,id,other,f,at,span,v}=contacts[i]
      if(!free(q)||other&&!free(other))continue
      // After a crossing, the smaller survivor can only reach the next
      // thing later. Weigh that meeting again and put it back in time order.
      if(!id&&span>edge(q)+(other?edge(other):0)){
        const later=other?pair(q,other):person(q,f,dt,v)
        if(later){
          let j=i+1
          while(j<contacts.length&&first(contacts[j],later)<0)j++
          contacts.splice(j,0,later)
        }
        continue
      }
      if(other){cross(q,other,at,dt);continue}
      q.x=at;q.met=s.tick
      if(id)wall(q,id)
      else hit(q,f,u[f.i],dt)
    }
  }
}

// A rival has the same guard, charge, recovery and one breath. They notice
// only a direct threat, after the same fifth of a second as the arena mind.
export function answer(s,u,machine,solid,pals){
  if(s.phase!=='fight'||s.climb?.mood==='calm'||s.lift)return
  for(const f of s.f){
    const mind=s.minds[f.i]
    // The ordinary arena mind is true. A school or the travelling rival
    // identifies itself with who. A whole mind owns every one of its moves.
    if(!machine(f)||!neighbour(mind))continue
    if(!here(f)||f.act||f.down>0||f.step||f.seam||f.hold||f.heldBy.length||f.draw||f.pour)continue
    const w=u[f.i]
    if(w.say||w.stroke||w.power||w.guard||f.guard>=0)continue
    for(const q of s.say.air){
      if(q.reply||q.form.tiny||q.turns||q.age<.2||q.by===f.i||pals(q.by,f.i)||q.heldBy>=0||q.warned===f.i)continue
      if(q.form.verb!=='push'&&q.form.verb!=='split')continue
      const d=sub(f.x,q.x),l=len(d),toward=dot(d,q.dir)
      const r=edge(q)
      if(!r||l>64||toward<0||l*l-toward*toward>Math.pow((r+wide(f)),2)||pane(q.x,f.x,solid))continue
      const water=q.form.root==='fire'&&l/q.speed>.24&&f.charge>2e6
      const ready=s.time-(s.say.voices[f.i]?.last?.time??-1)>.4
      if(water&&ready){
        u[f.i]={...w,say:'water push',aim:unit(sub(q.x,f.x)),reply:true}
        q.warned=f.i
      }else if((l-r)/q.speed<.18)u[f.i]={...w,guard:true}
      break
    }
  }
}

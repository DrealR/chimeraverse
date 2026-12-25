// What the dot on the glass says to the hands. One sight for each body that somebody plays, also for a second player with a picture of their own.
//
//   sees(i,s,{eye,f,r,ty,up,x,dt,locked,at})   once a picture, after the lens stands: where the eye is and what the dot lies on
//   ahead(i,s,locked)                          once a step: the way light has to leave these hands to come to what lies under the dot
//
// Rule: the eye goes with the body. Between two pictures the body flies on, and the eye flies beside it, so nothing lags behind at 900 m/s.
import {aims,glance,angle,shown,holds,roundOf} from './aim.law.mjs'
import {REST_TILT,turn} from '../freelook.mjs'
import {PACE,DART} from '../pour.law.mjs'
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],real=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
export const heavy=f=>!!(f.wind||f.going||f.pour?.all)
export function makeSight({worlds=[]}={}){
  const seats=new Map
  const others=(s,i)=>s.f.filter(o=>o.i!==i&&!o.out&&!(o.within>=0)).map(o=>({i:o.i,x:o.x,v:o.v,friend:o.side===s.f[i].side}))
  const block=s=>p=>!!s.grid?.get(Math.floor(p[0]/2+72),Math.floor(p[1]/2),Math.floor(p[2]/2+72))
  function sees(i,s,{eye,f,r,ty,up=0,x,dt=1/60,locked=null,at=j=>s.f[j].x}){
    if(!real(eye)||!real(f)||!real(x)||!(ty>0)||!s.f[i]){seats.delete(i);return null}
    const was=seats.get(i),d=glance({f,r,ty,up}),k=roundOf(s,worlds,i),mark=locked??(s.f[i].target??-1),q={off:sub(eye,x),d,k,hold:was?.hold??1,mark,up,wide:0,last:was?.last??null}
    if(mark>=0&&mark!==i&&s.f[mark]){ // does the thumb itself go away from them? The way they fly does not count
      const t=sub(shown(eye,at(mark),k),eye),l=Math.hypot(...t)||1,g=sub(t.map(v=>v/l),d),m=Math.hypot(...g)||1;q.wide=angle(t,d)
      const by=was?-dot(sub(d,was.d),g)/m:0,more=was&&was.mark===mark?q.wide-was.wide:0;q.hold=was?.mark===mark&&dt>0?holds(q.hold,Math.min(by,more)/dt,dt):1}
    seats.set(i,q);return q
  }
  function ahead(i,s,locked=null){
    const q=seats.get(i),f=s.f[i];if(!q||!f||!real(f.x))return undefined
    const sky=!!s.aloft;q.last=aims({eye:add(f.x,q.off),d:q.d,x:f.x,vx:f.v,others:others(s,i),marked:f.target??-1,locked:locked??-1,hold:q.hold,pace:heavy(f)?PACE:DART,k:q.k,solid:sky?null:block(s),sea:!sky&&q.k>0});return q.last.way
  }
  // Only while it says something: a beam is asked for, or in the hands, or on its way out. Otherwise the hands stay as short as they were.
  const asks=(f,u)=>u.power==='beam'||u.pouring===true||!!(f.draw||f.wind||f.going||f.pour)
  const hands=(i,s,u,locked=null)=>{if(u.along===undefined&&(s.f[i].target<0||asks(s.f[i],u))){const way=ahead(i,s,locked);if(way)u.along=way}return u}
  return {sees,ahead,hands,of:i=>seats.get(i)??null,forget:i=>i===undefined?seats.clear():seats.delete(i)}
}
// How high the dot stands above the middle, in halves of the picture (reins.mjs, paint). Nought when the lens itself holds somebody.
export const dotAt=(reins,shot,ty)=>{const a=reins?.held?reins.state:null;return a&&!a.free&&reins.lock==null?Math.max(-.8,Math.min(.8,Math.tan(turn(shot.tilt,a.tilt-REST_TILT))/ty)):0}
// The same, for the pretend player in the tests here (shooter.mjs).
export function ruleFor(){
  const sight=makeSight({worlds:[{R:6000}]})
  return {sight,sees:(now,{i,x,dt,s})=>sight.sees(i,s,{...now,x,dt,locked:now.lock}),hands:({out,f,now,reins,others,s,i})=>Object.assign(sight.hands(i,s,out,now.lock),reins.mean(f.x,others))}
}
// The dot of a second player: the same dot, in their own picture.
export function markDot(stage,{up=0,on=false}){
  const doc=globalThis.document;if(!stage||!doc?.createElement)return;let d=stage.beamDot;if(!d){d=stage.beamDot=doc.createElement('div');d.className='beam-dot';d.setAttribute?.('aria-hidden','true');d.style.cssText='position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff9;box-shadow:0 0 0 1px #0006;opacity:0;pointer-events:none;transition:opacity .3s';stage.append(d)}
  d.style.top=(50-50*up).toFixed(2)+'%';d.style.opacity=on?1:0
}

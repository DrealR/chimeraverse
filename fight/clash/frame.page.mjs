// The lens of a clash: it goes round to the side of the two, comes closer as the light grows, goes wide for the blast, and is back behind you within .8 s.
// It only looks. Where it stands is frame.law.mjs. Whoever takes the camera has it, until the next clash.
import {frame,choose,looks,forward,right,IN,OUT,HELD} from './frame.law.mjs'
const {hypot,min,max,exp,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),soft=t=>t*t*(3-2*t),short=a=>{a%=2*PI;return a>PI?a-2*PI:a<-PI?a+2*PI:a}
const free=solid=>(a,b)=>{const d=sub(b,a),l=len(d),n=max(1,Math.ceil(l/1.5));let open=0,all=0;for(let i=0;i<n;i++){const t=i/n;if(l*(1-t)<3)break;all++;if(!solid(add(a,d,t)))open++;else if(i===0)return 0}return all?open/all:1}
export function makeClashLens({calm=false}={}){
  const seats=new Map
  // i: whose picture. q: the lens as it is {eye,f,r}. s: the fight. at(i): where they are drawn. zero: where the city lies. hand: the player moves the camera now.
  function hold(i,q,{s,at,zero=[0,0,0],dt,hand=false,partner=-1,tx,ty,solid=()=>false,cut=false}){
    let m=seats.get(i);const met=s.seams.find(z=>z.fight&&z.it.s.lean.some(l=>l.id===i&&(l.on||z.gone)&&(z.gone||s.f[i].seam===z)))
    if(!met&&!m)return null
    if(!m)seats.set(i,m={k:0,of:null,given:false,side:1,rise:.12,foe:-1,goal:null,shut:0,far:null})
    if(met&&m.of!==met.born){ // a new one: which side of the line is the lens on already?
      m.of=met.born;m.given=false;m.goal=null;m.far=null;m.shut=0;const mine=met.it.s.lean.find(l=>l.id===i);m.foe=(met.it.s.lean.find(l=>l.id===partner&&l.on&&l.side!==mine.side)??met.it.s.lean.find(l=>l.side!==mine.side))?.id??-1
      const o=spot(m,met,i,s,at,zero,tx,ty);if(o){const d=sub(o.foe,o.me),e=sub(q.eye,o.me),first=-d[2]*e[0]+d[0]*e[2]>=0?1:-1,c=choose(o,free(solid),first);m.side=c.side;m.rise=c.rise}
    }
    if(met&&hand)m.given=true
    const want=!!met&&!m.given&&m.foe>=0&&!s.f[m.foe]?.out&&!(met.gone>HELD);if(cut&&!want){seats.delete(i);return null}
    m.k=want?min(1,m.k+dt/IN):max(0,m.k-dt/(m.given?.35:OUT));if(m.k<=0){if(!met)seats.delete(i);return null}
    if(met&&m.foe>=0){
      const o=spot(m,met,i,s,at,zero,tx,ty),g=frame({...o,side:m.side,rise:m.rise}),see=free(solid)
      // Something has come between: after a moment it takes the next place, slowly.
      if(want&&!met.gone){const open=min(see(g.eye,o.me),see(g.eye,o.foe));m.shut=open<.6?m.shut+dt:0;if(m.shut>.5){m.shut=0;const c=choose(o,see,m.side);m.side=c.side;m.rise=c.rise}}
      const w=1-exp(-dt*(met.gone?9:5)),p=m.goal;m.goal=!p?{...g}:{eye:add(p.eye,sub(g.eye,p.eye),w),yaw:p.yaw+short(g.yaw-p.yaw)*w,tilt:p.tilt+(g.tilt-p.tilt)*w}
    }
    if(!m.goal)return null
    const k=soft(m.k),a=looks(q.f),yaw=a.yaw+short(m.goal.yaw-a.yaw)*k,tilt=a.tilt+(m.goal.tilt-a.tilt)*k;let eye=add(q.eye,sub(m.goal.eye,q.eye),k)
    if(k<1&&solid(eye))eye=add(eye,[0,1,0],2.5)
    return {eye,f:forward(yaw,tilt),r:right(yaw)}
  }
  function spot(m,met,i,s,at,zero,tx,ty){if(!s.f[m.foe])return null;const F=met.fight,z=met.it.s;return {me:add(zero,at(i)),foe:add(zero,at(m.foe)),at:add(zero,z.over?.at??z.at),size:met.gone?12:1.2*z.size,step:calm?1:F.step,part:calm?0:F.part,blast:met.gone>0,tx,ty}}
  return {hold,of:i=>seats.get(i)?.k??0,forget:()=>seats.clear()}
}

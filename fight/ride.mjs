// Ride along: the lens strapped to the fighter's shoulder, or carried by somebody who runs behind them. The wide view is the one in voyage.mjs, through a wider lens (glass.mjs).
//
// Rule: it goes where the fighter goes. Up stays up, and leans only while the picture turns. The rival is kept in the picture for as long as there is a
//       place near the fighter that holds them both (hold2). It never goes under the street, and it never looks up so far that you are lost below. Whoever runs behind has weight: in a dash they are left behind, and they catch up.
// Mass: the runner's hands, which are never quite still. For eyes that want calm they are.
import {spring,hold2,opening,forward,turn,ease,mixShot} from './voyage.mjs'
const {hypot,atan2,atan,asin,cos,sin,min,max,exp,abs,tanh,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],fine=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite)
export const VIEWS=Object.freeze(['shoulder','runner','wide']),NAMES=Object.freeze({shoulder:'Camera: shoulder',runner:'Camera: runner',wide:'Camera: wide'})
export const next=v=>VIEWS[(VIEWS.indexOf(v)+1)%VIEWS.length]
// back, near: how far off the lens stands, m. quick: how soon it turns with the fight, 1/s. aside: how far round the shoulder it looks, rad. lag: how far a runner can be left behind, m.
export const SET=Object.freeze({shoulder:{back:6.8,near:6.2,quick:7,aside:.15,lag:0},runner:{back:12,near:9.5,quick:4.4,aside:.28,lag:9}})
export const ROLL=.14,INTO=.6 // rad it leans at most; s it takes to get there from another picture
export const SMEAR=.4,PLAIN=.85 // how much of a picture's movement is drawn as a blur: this close to walls that rush past, less than half of the wide view's
export function makeRide({calm=false}={}){
  const yaw=spring(0,7),tilt=spring(0,6),dist=spring(8,5),sx=spring(-.25,5),sy=spring(-.14,5),wide=spring(.1,3),lean=spring(0,3),haste=spring(0,2)
  let first=true,from=null,into=1,want=0,flank=1,held=0,slip=[0,0,0],pace=[0,0,0],clock=0,last=null
  const lensOf=(h,at,D,X,Y,tx,ty)=>add(h,[0,1,2].map(k=>-at.R[k]*X*tx-at.U[k]*Y*ty-at.f[k]),D)
  return {
    get shot(){return last},
    // Begin from a picture there is already.
    hold(shot){from=shot??null;into=from?0:1;first=true},
    drop(){from=null;into=1;first=true;last=null},
    // h: who it rides with, {x,v}. r: who they face, or null. solid(p): is there a wall. low: the lens stays above this, m.
    step(kind,h,r,dt,{solid=()=>false,aspect=16/9,low=-1/0,size=1}={}){
      const S_=SET[kind];if(!S_)throw new RangeError('There is no such place to ride');const q=size===1?S_:{...S_,back:S_.back*size,near:S_.near*size};if(!fine(h?.x))return last
      dt=Number.isFinite(dt)?max(0,min(.1,dt)):0;clock+=dt;const v=fine(h.v)?h.v:[0,0,0],face=fine(h.face)&&hypot(...h.face)>.1?h.face:[0,0,1],foe=fine(r?.x)&&hypot(...sub(r.x,h.x))>.3?r.x:add(h.x,face,30)
      const d=sub(foe,h.x),flat=hypot(d[0],d[2]),far=hypot(...d),goal=atan2(d[0],-d[2]),near=1-ease((far-5)/20),fast=hypot(...v)
      if(first){want=goal;yaw.value=from?.yaw??goal+q.aside;tilt.value=from?.tilt??-.08;wide.value=from?.wide??.1;lean.value=0;dist.value=q.back;slip=[0,0,0];pace=[...v];haste.value=0;held=0}
      if(flat>1)want+=turn(want,goal)*(1-exp(-dt*(q.quick+3)*min(1,flat/14))) // straight above somebody there is no heading, so the old one is kept
      wide.step(.08+.75*min(1,fast/560),dt);const {tx,ty}=opening(wide.value,aspect),rush=haste.step(ease((fast-110)/160),dt,3)
      // Round the shoulder a little, and more when they are close, so that both can be seen. The other shoulder when a wall stands there and not here.
      const aside=q.aside+.5*near,most=q.back*(1+.3*rush),roof=(up,down)=>up>=most?PI/2:asin(max(-1,up/most))+atan(down*ty),level=max(-1.05,min(1,atan2(d[1],max(flat,4))*.86-.09,roof(h.x[1]-low,.5))),view=(s,D=most)=>{const a=hold2(h.x,foe,want+s*aside,level,tx,ty,D,min(q.near,D));let n=0;for(let i=1;i<=5;i++)if(solid(add(h.x,sub(a.eye,h.x),i/5)))n++;return n}
      held+=dt;if(first)flank=view(1)<=view(-1)?1:-1;else if(held>.7){const here=view(flank);if(here>1&&view(-flank)<here-1){flank=-flank;held=0}}
      yaw.step(yaw.value+max(-1,min(1,turn(yaw.value,want+flank*aside))),dt,q.quick);tilt.step(level,dt,q.quick*.8);lean.step(calm?0:max(-ROLL,min(ROLL,-yaw.speed*.09)),dt)
      const at=hold2(h.x,foe,yaw.value,tilt.value,tx,ty,most,q.near);if(first){dist.value=at.back;sx.value=at.sx;sy.value=at.sy}
      const D=dist.step(at.back,dt,at.back>dist.value?8:3),X=sx.step(at.sx,dt),Y=sy.step(at.sy,dt);let eye=lensOf(h.x,at,D,X,Y,tx,ty),y=yaw.value,t=tilt.value
      if(q.lag){ // the one with the camera has a speed of their own, and it takes them a moment to reach yours
        const k=1-exp(-dt*3.4);pace=pace.map((p,i)=>p+(v[i]-p)*k);slip=slip.map((s,i)=>(s+(v[i]-pace[i])*dt)*exp(-dt*2.4));const l=hypot(...slip);if(l>90)slip=slip.map(s=>s*90/l)
        const seen=l>1e-6?q.lag*tanh(l/(3*q.lag))/l:0;for(let s=1;s>.04;s*=.6){const e=add(eye,slip,-seen*s),o=sub(h.x,e),z=dot(o,at.f);if(z>q.near*.75&&abs(dot(o,at.R))<.68*tx*z&&abs(dot(o,at.U))<.60*ty*z){eye=e;break}} // never so far that you leave the picture
        if(!calm){const g=.35+.65*min(1,fast/80);y+=.0055*g*(sin(clock*5.3)+.6*sin(clock*8.9+1));t+=.0065*g*(sin(clock*7.1+2)+.5*sin(clock*12.7))}
      }
      if(eye[1]<low)eye=[eye[0],low,eye[2]]
      const o=sub(h.x,eye);t=min(t,atan2(o[1],max(.5,hypot(o[0],o[2])))+atan(.72*ty)) // however sudden the fall, you stay above the edge of the picture
      first=false;const f=forward(y,t),R=[cos(y),0,sin(y)],shot={x:[0,1,2].map(i=>eye[i]+f[i]*D-R[i]*D*.13-(i===1?D*.1:0)),yaw:y,tilt:t,lean:lean.value,dist:D,wide:wide.value,side:1,spin:yaw.speed,blur:SMEAR}
      into=min(1,into+dt/INTO);if(from&&into<1){const k=ease(into),b=from.blur??PLAIN;last={...mixShot(from.x&&from.anchor?{...from,x:add(from.x,sub(h.x,from.anchor))}:from,shot,k),blur:b+(SMEAR-b)*k};return {...last}}from=null;last=shot;return {...shot}
    }
  }
}

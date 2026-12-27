// The small bodies: everybody who is not close to the lens. The town's own people in thirty coats, flying, striking and falling.
// All of them go to the graphics card in one go, so thirty of them cost what one of the big ones costs.
//
// Rule: this file reads a fighter and draws it. It decides nothing.
import {show} from '../people/body.mjs'
import {pose,ease,REST,wears,WIDE,PARTS} from '../people/pose.mjs'
import {lots} from './dice.mjs'
const {sin,cos,atan2,hypot,min,max,exp,PI}=Math
export const TALL=1.9,FEET=2.2 // as tall as the full bodies, and how far the soles are below the middle
const GROUND=(PARTS*2+2+5)*4+3 // where a row says how high the ground is. A flyer casts no spot on the air

// What a fighter does, as one of the postures the little people know.
export function posture(f,speed){
  if(f.out)return 'reel'
  if(f.act?.kind==='strike')return f.act.live||f.act.age>f.act.ready*.7?'hook':'windup'
  if(f.act?.kind==='grab'||f.hold)return 'hold'
  if(f.heldBy.length||f.down>.15)return 'reel'
  if(f.draw||f.seam)return 'rod'
  if(f.guard>=0)return 'guard'
  if(f.gather)return 'proud'
  return speed>45?'float':'guard'
}
// How far a body leans into the way it flies, in radians. Slow bodies stand up straight.
export const lean=(f,speed)=>f.out?-1.35:f.guard>=0||f.act||f.draw||f.seam||f.gather?min(.35,speed/400):min(1.15,max(0,speed-25)/130)

// Turn a whole posed row about the body's middle, round the axis through both hips.
export function tip(rows,at,[x,y,z],face,by){
  if(Math.abs(by)<1e-3)return
  const c=cos(by),s=sin(by),fx=sin(face),fz=cos(face)
  for(let k=0;k<PARTS*2;k++){const o=at+k*4,dx=rows[o]-x,u=rows[o+1]-y,dz=rows[o+2]-z,f=dx*fx+dz*fz,g=f*c+u*s-f
    rows[o]+=fx*g;rows[o+1]=y+u*c-f*s;rows[o+2]+=fz*g}
}
export function makeFar({seed=1,many=30,hue}={}){
  const lot=lots(seed^0x5ea),people=Array.from({length:many},(_,i)=>{const own=Array.from({length:60},()=>lot.next()),style=wears(k=>own[k]??.5),c=hue(i)
    style.colors[1]=c.map(v=>.03+v*.34);style.colors[4]=c.map(v=>.12+v*.55);style.scarf=true;style.cut=2
    return {tall:TALL,small:false,gait:0,speed:0,style,q:[...REST],seed:own[3],warm:.5,shown:1,sun:1,aim:[0,0],wind:[0,0],drag:[0,0],mouth:0,face:0,by:0,act:'stand'}})
  // list: {i, f (the fighter), at (where the picture has it), shown 0 to 1}
  return function draw(list,time,dt){
    if(show.dead)return 0
    let n=0
    for(const {i,f,at,shown=1} of list){const p=people[i],flat=hypot(f.v[0],f.v[2]),speed=hypot(f.v[0],f.v[1],f.v[2]),k=1-exp(-dt*9)
      const to=speed>45&&flat>12&&f.guard<0&&!f.act?atan2(f.v[0],f.v[2]):atan2(f.face[0],f.face[2])
      p.face+=atan2(sin(to-p.face),cos(to-p.face))*k;p.by+=(lean(f,speed)-p.by)*k;ease(p.q,posture(f,speed),dt)
      p.x=at[0];p.y=at[1]-FEET;p.z=at[2];p.shown=shown;p.blink=max(0,1-25*((time+p.seed*4)%3.68))
      p.drag[0]=min(4,speed/50)*sin(p.face);p.drag[1]=min(4,speed/50)*cos(p.face)
      const o=n*WIDE*4;pose(p,time,show.rows,o);tip(show.rows,o,at,p.face,p.by);show.rows[o+GROUND]=-999;n++}
    show.many=[min(n,6),min(8,max(0,n-6)),max(0,n-14)];show.from=[0,show.many[0],show.many[0]+show.many[1]];show.n=n;show.frame++;show.on=n>0
    return n
  }
}
// Thirty hues that are as far apart as they can be, and never grey. Light, not paint: a lamp takes the same numbers.
export function wheel(i){const h=(i*.61803398875+.08)%1*6,x=1-Math.abs(h%2-1),c=[[1,x,0],[x,1,0],[0,1,x],[0,x,1],[x,0,1],[1,0,x]][Math.floor(h)];return c.map(v=>.12+v*(i%2?1.25:.95))}
export const PI2=PI*2

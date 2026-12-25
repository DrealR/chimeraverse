// The eyes of a machine. Its mind picks somebody. It means them when its look has got there and sees them, and not before: the very law a person has (mean.mjs).
//
// Rule: inside the fight's own step. What it remembers is plain and stands in s.looks, so a fight that goes back takes it along.
// Rule: whoever it does not see it may go after, but it throws no light, no blow and no hand at them.
// Mass: none.
import {mean,fresh,open} from './mean.mjs'
const {hypot,min,max,acos,sin}=Math,sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],unit=a=>{const l=hypot(...a);return l>1e-9?a.map(v=>v/l):[0,0,-1]}
export const TURNS=5,SAID=30 // rad/s: how fast its eyes go round, as fast as a quick thumb. Ticks: how long a person's last word counts
// d turned towards `to` by at most `most`.
export function toward(d,to,most){const c=max(-1,min(1,d[0]*to[0]+d[1]*to[1]+d[2]*to[2])),a=acos(c);if(a<=most)return to;if(a>3.1){const side=[-d[2],0,d[0]];return unit(d.map((v,k)=>v+side[k]*most))}const s=sin(a);return unit(d.map((v,k)=>v*sin(a-most)/s+to[k]*sin(most)/s))}
export function makeGlances({s,solid,machine,friends}){
  const st=s.looks=s.f.map(f=>({d:unit(f.face??[0,0,-1]),wish:-1,said:-1e9,who:fresh()})),here=f=>!!f&&!f.out&&!(f.within>=0),fits=(f,i)=>i>=0&&here(s.f[i])&&!friends(s.f[i],f)
  return {
    // Somebody flies this body and has just said whom they mean: the law does not look for another one.
    keeps:f=>s.tick-st[f.i].said<=SAID&&fits(f,f.target),
    hands(u,dt){for(const f of s.f){
      const q=st[f.i];if(!machine(f)||!here(f)){if(Number.isInteger(u[f.i]?.target))q.said=s.tick;q.d=unit(u[f.i]?.aim??f.face);q.who={...fresh(),on:f.target};q.wish=f.target;continue}
      const want=f.target;if(want>=0&&want!==q.who.on||!fits(f,q.wish))q.wish=want;if(!fits(f,q.wish))continue
      q.d=toward(q.d,unit(sub(s.f[q.wish].x,f.x)),TURNS*dt)
      q.who=mean(q.who,{eye:f.x,d:q.d,x:f.x,all:[...new Set([q.who.on,q.wish])].filter(i=>fits(f,i)).map(i=>({i,x:s.f[i].x})),solid,dt})
      f.target=q.who.on>=0?q.who.on:q.wish
      if(q.who.on<0){const near=hypot(...sub(s.f[q.wish].x,f.x))<4&&open(f.x,s.f[q.wish].x,solid);u[f.i]={...u[f.i],power:null,grab:null,...(near?null:{stroke:null})}}
    }}
  }
}

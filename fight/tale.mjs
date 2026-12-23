// The picture of a saber that has left its hand. It is told while two machines fight; who plays keeps their own picture.
//
// Rule: first close to the saber as it tumbles, with whoever lost it behind. When somebody calls it, close to them, and it comes.
//       Then one glance at the hand that has it. One story at a time, and a rest after each, so the fight stays the fight.
// Rule: it begins with one cut and has no other. From there the lens moves.
// Rule: a picture with nobody in it is no picture. When nobody is to be seen for EMPTY seconds, or somebody takes hold of somebody, the fight has the bigger story and gets the picture back.
// Mass: none. It reads the fight and never touches it.
import {makeEye,lens,opening} from './voyage.mjs'
const {max,min,hypot}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],len=a=>hypot(a[0],a[1],a[2])
export const FALLS=1.9,COMES=2.4,HOME=.6,RESTS=2.5,CLOSE=15,BESIDE=26,EMPTY=.12 // s each part may last, s of rest after it, how far off the lens may stand from the saber and from whoever calls, and how long nobody at all may be in the picture
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
// Is this point in this picture.
export function within(shot,x,aspect){const l=lens(shot),{tx,ty}=opening(shot.wide,aspect),u=[l.r[1]*l.f[2]-l.r[2]*l.f[1],l.r[2]*l.f[0]-l.r[0]*l.f[2],l.r[0]*l.f[1]-l.r[1]*l.f[0]],d=sub(x,l.eye),z=dot(d,l.f);return z>1&&Math.abs(dot(d,l.r)/z)<tx&&Math.abs(dot(d,u)/z)<ty}
export function makeTale(){
  let now=null,eye=null,rest=0,empty=0
  const drop=()=>{now=null;empty=0;return null},over=()=>{rest=RESTS;return drop()},reach=(t,f)=>{const l=len(sub(t.x,f.x));return l>10&&l<90}
  // What there is to tell, or null. place(n): where saber n is in this picture, at(i): where body i is.
  function plot(s,D,dt,{place,at}){
    if(!D||s.phase!=='fight')return drop();rest=max(0,rest-dt);if(s.f.some(f=>f.heldBy?.length))return now?over():null
    for(const t of D.things){
      if(t.kind!=='saber'||t.by>=0)continue;const caller=s.f.find(f=>f.arms.calls===t.n&&reach(t,f))
      if(now){if(caller&&now.n===t.n&&!now.calls)now={...now,who:caller.i,left:COMES,calls:true,turn:true}}
      else if(!rest&&(caller||!t.rest&&t.age<.06))now={n:t.n,who:caller?.i??t.from,left:caller?COMES:FALLS,calls:!!caller,cut:true}
    }
    if(!now)return null
    const t=D.things[now.n],home=t.by>=0;if(home&&!now.home)now={...now,home:true,who:t.by,left:min(now.left,HOME)}
    const f=s.f[now.who];now={...now,left:now.left-dt};if(now.left<=0||f.out)return over()
    const body={x:at(f.i),v:f.v},it=home?{x:add(body.x,f.face,4),v:f.v}:{x:place(t.n),v:t.v};return now.calls||home?{h:body,r:it,most:BESIDE}:{h:it,r:body,most:CLOSE}
  }
  return {
    get on(){return now},drop,
    // The shot for this picture, or null while there is nothing to tell. slow: how fast the picture runs. last: the shot there was.
    shot(s,D,dt,{place,at,solid,aspect,slow=1,last=null}){
      const q=plot(s,D,dt,{place,at});if(!q)return null;const go=o=>({x:o.x,v:o.v.map(v=>v*slow)}),see=dt=>eye.fight(go(q.h),go(q.r),dt,{solid,aspect,across:true,most:q.most}),{cut=false,turn=false}=now
      if(cut){eye=makeEye();for(let k=0;k<8;k++)see(.25)}else if(turn&&last)eye.hold(last)
      now={...now,cut:false,turn:false};const shot=see(dt);empty=s.f.some(f=>f.within<0&&within(shot,at(f.i),aspect))?0:empty+dt;return empty>EMPTY?over():{...shot,cut,why:'saber',story:true}
    },
  }
}

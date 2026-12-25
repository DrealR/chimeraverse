import {keep as keep_} from './kept.mjs'
// What you are dragged through stays on you: glass leaves shards, water soaks, metal rings, sand slows.
//
// Law: what sticks has a weight. Taking it up keeps the momentum, so you slow down. What comes off leaves at the speed you have, so you do not.
//      Whoever drags you pays for that weight, because an arm pays for every joule it adds (arena.mjs, joints).
// Rule: a body that is half covered in something is half made of it. How a blow lands on each stuff is one table (LANDS), taken from ../powers/powers.mjs.
//       Glass is the exception that is a choice: it has edges. It cuts whoever takes hold, and a blow drives it in.
// Mass: how much of each a body can carry, and how long it stays. First guesses, to be moved by play.
import {velocity} from './clash.mjs'
const {min,max}=Math
export const KINDS=Object.freeze(['glass','water','metal','sand','wood'])
export const STUFF=Object.freeze({1:'glass',2:'wood',3:'wood',4:'metal',5:'metal',6:'sand',7:'water'}) // by the number of what the wall was made of. Stone comes off as grit, and ice melts on a warm body
export const MOST=Object.freeze({glass:60,water:110,metal:200,sand:140,wood:40})  // kg
export const HALF=Object.freeze({glass:2.4,water:3.6,metal:5,sand:3,wood:1.8})   // s until half of it is gone, for somebody who hangs still
export const STICKS=.08,HOLDER=.35,ALONE=.12,DUST=.3,WIND=260,SOAK=90,WASH=1.6,LEAST=.4,SEEN=.35 // of a wall's weight; how much of that goes to whoever holds you, or to somebody who flies through a wall alone, and how covered that one can get; m/s that shake it off twice as fast; kg/s of water; 1/s it washes the rest away; kg; and from where on it is news
export const EDGES=.3,SHARDS=1.1e5,RINGS=.16,SLOW=Object.freeze({water:.12,sand:.3}) // more a blow does to somebody in shards, J into the hand that takes hold of them, s longer somebody in metal shakes, and how much of the push is lost
// The share of a blow that lands, by the way it comes, on bare skin and on each stuff.
export const LANDS=Object.freeze({push:Object.freeze({flesh:.8,glass:.8,water:.5,metal:.6,sand:.35,wood:.8}),light:Object.freeze({flesh:.7,glass:.2,water:.25,metal:.15,sand:.75,wood:.8}),cut:Object.freeze({flesh:.9,glass:.7,water:.1,metal:.2,sand:.1,wood:.8})})
const none=()=>({glass:0,water:0,metal:0,sand:0,wood:0}),good=f=>f&&Number.isFinite(f.mass)&&f.mass>0&&Array.isArray(f.p)&&f.p.every(Number.isFinite)
export const share=(f,kind)=>min(1,max(0,(f?.on?.[kind]??0)/MOST[kind])) // 0 is clean, 1 is as covered as a body gets
export const kilos=f=>f?.on?KINDS.reduce((n,k)=>n+f.on[k],0):0
// How much of a blow lands on somebody who has all this on them, next to what lands on them clean.
export function takes(f,way='push'){
  if(!f?.on||!Object.hasOwn(LANDS,way))return 1
  let k=1;const T=LANDS[way];for(const q of KINDS)k+=.5*share(f,q)*(T[q]/T.flesh-1)
  return max(.3,way==='light'?k:k+EDGES*share(f,'glass'))
}
export const slows=f=>1-SLOW.water*share(f,'water')-SLOW.sand*share(f,'sand')
export function makeCovers({s,say,chip}){
  for(const f of s.f){f.on=none();f.coat={}}
  const T={taken:0,shaken:0},told=new Map
  const put=(f,kind,kg,most=1)=>{ // it sticks: heavier, and slower for it
    const room=MOST[kind]*most-f.on[kind],m=min(max(0,room),kg);if(!(m>0))return 0
    f.on={...f.on,[kind]:f.on[kind]+m};f.mass+=m;f.v=velocity(f);T.taken+=m;return m
  }
  const off=(f,kind,kg)=>{ // it falls away with the speed they had together
    const m=min(f.on[kind],kg);if(!(m>0))return 0
    const was=f.mass;f.on={...f.on,[kind]:f.on[kind]-m};f.mass-=m;f.p=f.p.map(v=>v*f.mass/was);T.shaken+=m;return m
  }
  const alone=f=>!!(f.joined||f.within>=0)
  return  keep_({
    get total(){return T},takes,slows,
    // A piece of wall broke on this body. how: 'dragged' (held or thrown by somebody), 'holder', or 'alone'.
    through(f,mat,kg,how='alone',by=-1,block=mat){ // block: the number of the very block, for its colour
      const kind=STUFF[mat];if(!good(f)||!kind||!(kg>0)||!Number.isFinite(kg)||alone(f))return 0
      const m=put(f,kind,kg*STICKS*(how==='dragged'?1:how==='holder'?HOLDER:ALONE),how==='alone'?DUST:1);if(m){f.coat={...f.coat,[kind]:block};news(f,kind,by)}return m
    },
    wet(f,dt,by=-1){
      if(!good(f)||!(dt>0)||alone(f))return 0
      for(const k of ['glass','sand'])off(f,k,f.on[k]*(1-Math.exp(-WASH*dt)));const m=put(f,'water',SOAK*min(.1,dt));if(m)news(f,'water',by);return m
    },
    // Two who hold each other share the edges: whoever is in shards cuts the other one.
    touch(a,b){for(const [f,o] of [[a,b],[b,a]]){const k=share(o,'glass');if(k>.1&&f&&!alone(f)){off(o,'glass',o.on.glass*.4);say('shards',f.x,{by:o.i,to:f.i,k,chips:chip(f,SHARDS*k,o.x,o.i)})}}},
    // A blow landed on this one. Part of what is on them flies off, and metal rings. Gives back how much longer they shake, in seconds.
    struck(f,by=-1){
      if(!good(f)||!f.on)return 0
      const k=share(f,'metal');for(const q of KINDS)off(f,q,f.on[q]*.25);if(!(k>.15))return 0
      say('ring',f.x,{by,to:f.i,k});return RINGS*k
    },
    bare(f){if(good(f)&&f.on)for(const k of KINDS)off(f,k,Infinity);told.delete(f?.i)},
    step(dt){
      if(!(dt>0)||!Number.isFinite(dt))return
      for(const f of s.f){if(!good(f)||!kilos(f))continue
        if(alone(f)||f.wish?.act==='join'&&s.time<f.wish.until||s.phase==='mend'){this.bare(f);continue}
        const v=Math.hypot(...f.v),fast=1+Math.pow((v/WIND),2);for(const k of KINDS)if(f.on[k]){off(f,k,f.on[k]*(1-Math.pow(.5,(dt*fast/HALF[k]))));if(f.on[k]<LEAST)off(f,k,Infinity)}
        const t=told.get(f.i);if(t&&share(f,t)<SEEN*.5)told.delete(f.i)}
    },
    print(mix,h){for(const f of s.f)for(const k of KINDS)h=mix(h,Math.round(f.on[k]*1e3));return h},
  },()=>({set:[s,say,chip],held:[T,told]}),v_=>{[s,say,chip]=v_})
  function news(f,kind,by){if(share(f,kind)<SEEN||told.get(f.i)===kind)return;told.set(f.i,kind);say('covered',f.x,{by,to:f.i,kind,kg:Math.round(f.on[kind])})}
}

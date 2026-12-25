import {keep as keep_} from './kept.mjs'
// Gathering. You open a door, and the Super Atom lends you light. Stand still and it opens all the way. On the move
// it opens half way, so it fills you half as fast, and you are as quick as ever. What you
// keep is a thread. What stands behind the door is the whole of it, and the world can tell:
// air glows, stones rise, bolts look for the roofs, light bends, the music draws a breath.
// How the world answers is aura.mjs. This file opens the door, pays the bills and says when.
//
// Rule: every joule kept was lent (`s.atom.lent`), every joule that shone went home (`s.atom.home`).
import {aura,under,lures} from './aura.mjs'
import {mild,PACE} from './ease.mjs'
const {hypot,min,max,floor}=Math
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]}
export const INTAKE=1.2e7 // J a body can take in each second
export const OPEN=600     // Reading: how many times your own light stands behind a door that is fully open
export const MOVING=.5     // share: how far the door opens for somebody who goes as fast as they can
export const WAKE=.8,SHUT=.35 // s for the door to open, s for it to close
const HELD=.5             // s at full before the world has stopped breathing

// Law of the door: the world feels the light you hold, and with the door open it feels what is behind you too.
export const presence=(charge,door)=>charge*(1+OPEN*door*door)

export function charges(w){
  const {s,price,FULL,DRAW,say,grid,seed}=w,felt=aura({seed}),every=s.f.length<=4?2:s.f.length<=12?4:8,most=s.f.length<=4?4:10
  for(const f of s.f){f.door=0;f.gather=false;f.brink=0}
  let wait=0,crackled=-9,shook=-9,look=felt.frame
  const held=f=>f.heldBy.some(i=>s.f[i].side!==f.side)
  // Any act of your own closes the door, and so does a blow.
  function hands(u){
    for(const f of s.f){
      const x=u[f.i],on=x.gather===true&&s.phase==='fight'&&f.down<=0&&!f.out&&!f.seam&&!f.draw&&!f.act&&!f.step&&!f.hold&&!held(f)&&!(f.within>=0)&&!f.call&&!x.power&&!x.stroke&&!x.guard
      if(on&&!f.gather&&f.door<.2)say('gather',f.x,{by:f.i});f.gather=on
      if(on){f.wide=1-(1-MOVING)*min(1,len(x.move));u[f.i]={...x,grab:null,throw:null}}
    }
    return u
  }
  function step(dt){
    for(const f of s.f){
      f.door=f.gather?f.door>f.wide?max(f.wide,f.door-dt/SHUT):min(f.wide,f.door+dt/WAKE):max(0,f.door-dt/SHUT)
      const cap=f.cap??FULL,got=f.gather?max(0,min(cap-f.charge,INTAKE*f.door*dt)):0;f.charge+=got;s.atom.lent+=got
      const was=f.brink,full=f.gather&&f.charge>=cap*.999;f.brink=f.draw?min(1,f.draw.age/DRAW):full?min(1,was+dt/HELD):max(0,was-dt/.2)
      if(full&&was<.7&&f.brink>=.7)say('brink',f.x,{by:f.i,energy:f.charge})
    }
    wait+=dt;if(s.tick%every)return
    const all=s.f.filter(f=>!(f.within>=0)),who=all.length<=most?all:all.filter(f=>f.door>0||f.brink>0||f.charge>price.beam).sort((a,b)=>presence(b.charge,b.door)-presence(a.charge,a.door)||a.i-b.i).slice(0,most),long=min(.1,wait);wait=0
    const top=who.reduce((a,f)=>!a||f.door>a.door?f:a,null),world={air:820,floor:who.map(f=>s.aloft?{y:-1e6,mat:0}:under(grid,f.x))};if(s.tick%(every*16)===0)world.lures=top?.door>.3?lures(grid,top.x,24):[]
    look=felt.step(who.map(f=>({id:f.i,x:f.x,charge:presence(f.charge,f.door)+(f.shown??0),mass:f.mass,rate:f.gather?presence(INTAKE*f.door,f.door):0,brink:f.brink,note:f.note})),long,world)
    who.forEach((f,k)=>{ // your own light pays its own leak. What shines from behind the door was never yours, and it goes straight home
      const b=look.bodies[k],all=presence(f.charge,f.door)+(f.shown??0),spent=min(f.charge,b.paid.total*long*(f.charge/max(1,all)));f.charge-=spent;const through=b.paid.total*long*(1-(f.shown??0)/max(1,all))-spent;s.atom.lent+=through;s.atom.home+=spent+through
      f.p=f.p.map((v,q)=>v+look.push[k][q]*long)
    })
    for(const e of look.events){
      if((e.type==='strike'||e.type==='arc')&&s.time-crackled>.12){crackled=s.time;say('crackle',e.at,{by:e.by,...(e.type==='arc'?{to:e.to}:null),energy:e.energy})}
      if(e.type==='ring'&&e.radius>2&&s.f[e.by].door>.2&&s.time-shook>.3){shook=s.time;say('tremor',e.at,{by:e.by,radius:e.radius,energy:e.energy,mat:e.mat})}
    }
  }
  // A machine player fills up from far away, and goes for anyone it sees doing the same.
  function mind(i,m,out,seen){
    const f=s.f[i],r=w.dice,o=f.target>=0?seen.f[f.target]:null;if(!o||s.phase!=='fight'||f.seam||f.draw)return out
    const d=sub(o.x,f.x),far=len(d)
    if(m.fill){
      if(f.charge<m.fill&&f.down<=0&&!(o.live&&far<120)&&!(far<26))return {...out,gather:true,move:[0,0,0],boost:false,stroke:null,guard:false,power:null,grab:null}
      const soft=mild(s,i);m.fill=0;m.rested=soft?s.time+(1+3*r())*PACE:s.time+1+3*r() // then it fights for a while, or nobody would ever meet
      if(f.charge>=price.beam&&f.down<=0){if(soft){m.next=max(m.next,s.time+.5*PACE);return out} // it does not fire the moment its hands are full
        if(out.kept)return out // its beam is put away (room.mjs)
        m.next=s.time+.5;const k=r();return {...out,power:k<.7?'beam':k<.84?'well':k<.94?'hurl':null,stroke:null,guard:false}}
    }
    if(s.tick%12===i%12&&f.charge<price.beam&&far>44&&!(s.time<m.rested)&&f.down<=0&&!f.act&&!f.hold&&r()<.4)m.fill=min(FULL*.97,price.beam*1.15+r()*(FULL-price.beam*1.05)) // never more than it can hold, or it would gather for ever
    if(o.gather&&far>40)return {...out,move:unit(d),boost:!mild(s,i)}
    return out
  }
  const clear=()=>{for(const f of s.f){f.gather=false;f.door=0;f.brink=0}}
  // The fight has moved to another world, or come back to this one: no glow and no lightning from last time. Their light is paid for already. Cracks and stones belong to the ground and stay.
  const forget=()=>{for(const k of ['bodies','pairs','push','events'])look[k]=[];look.bolts.length=0}
  return  keep_({hands,step,mind,clear,forget,look:()=>look},()=>({set:[w,wait,crackled,shook,look],held:[s,price,FULL,DRAW,say,grid,seed,felt,every,most]}),v_=>{[w,wait,crackled,shook,look]=v_})
}

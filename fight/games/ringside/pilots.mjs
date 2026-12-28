// Each fighter sees immutable, public, world-space values from the *same* step.
// Requests go through the existing ability, mass, collision and light laws.
import {remember} from '../../join-field/hands.mjs'
import {arrivals,drivers} from '../harbor/crew.mjs'
import {footwork} from '../harbor/footwork.mjs'
import {STEP,FULL,BOOST,CRUISE} from '../../arena.mjs'
import * as kestrel from './kestrel.mjs'
import * as deji from './deji.mjs'
import {graduates,studies} from './breakwater.mjs'
export const pilots=Object.freeze([kestrel,deji])
const names='Kite Axle Mica Halo Julep Spark Cobalt Torch Skip Monarch Latch Silk Helix Matchbox Sundial Salt'.split(' ')
const tables=[graduates.lap1,graduates.heavy5,graduates.lap10,graduates.heavy20,graduates.lap15,graduates.lap5,studies.r1]
const keys=['lap1','heavy5','lap10','heavy20','lap15','lap5','r1']
export const cut=[[0,1.4,0],[0,0,.11]]
const add=(a,b,k=1)=>a.map((x,i)=>x+b[i]*k)
const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)}
const freeze=Object.freeze
export function roster(p,i,swap=false){
 if(i<2){const a=pilots[+swap^i];return {...p,name:a.name,first:'beam',body:'middle',pilot:a.name,meta:freeze({...a.meta,kind:'authored tactics'}),temper:{key:'alone',alone:true,warm:0,care:.6,bold:.7}}}
 const j=i-2,k=j%tables.length,tag=names[j%names.length]+(j>=names.length?' II':'')
 return arrivals({...p,name:tag,pilot:'Breakwater',model:k,meta:freeze({kind:'Breakwater · local',controller:keys[k]})},i)
}
export const snapshot=(f,hp)=>freeze({i:f.i,x:freeze([...f.x]),v:freeze([...f.v]),charge:f.charge,down:f.down,heldBy:freeze([...f.heldBy]),holding:f.hold?.to??-1,stagger:f.fist?.reel??0,hp})
// Transport the original Breakwater motor tables from rush-graduates. The
// eight limbs of the control vector keep their meanings in the flight model.
export function rush(q,index,base){
 const {me,foe,time}=q,d=add(foe.x,me.x,-1),D=Math.hypot(...d),u=norm(d),closing=add(me.v,foe.v,-1).reduce((n,x,i)=>n+x*u[i],0)
 const state=D<39&&(closing>65||me.stagger>0)?'defend':Math.hypot(me.x[0],me.x[2])>152?'bend':D>34?'pursue':'close'
 const [pursuit,orbit,guard,commit,pass,speed,lift,twist]=tables[index][state],side=[u[2],0,-u[0]]
 const move=norm(add(add(add(base.move??u,u,.28*pursuit),side,.38*orbit+.12*twist),[0,1,0],.18*lift))
 if(me.x[1]<6)move[1]=Math.max(move[1],.35)
 const intercept=D<18&&commit>.22&&!base.power,blocking=state==='defend'&&guard>.06
 return {...base,move,boost:base.boost||speed>.36&&D>54,guard:blocking||base.guard,
     stroke:intercept&&!blocking?cut:base.stroke,grab:base.grab||pass>.68&&D<8&&time%1.6<.23}
}
function choose(s,f,i){
 const ok=o=>o&&o!==f&&!o.out&&o.side!==f.side&&!(o.within>=0)
 if(i<2&&ok(s.f[1-i]))return s.f[1-i]
 const locked=s.f[f.target];if(ok(locked))return locked
 let best=Infinity,near=null
 for(const o of s.f)if(ok(o)){const d=Math.pow((o.x[0]-f.x[0]),2)+Math.pow((o.x[1]-f.x[1]),2)+Math.pow((o.x[2]-f.x[2]),2);if(d<best){best=d;near=o}}
 return near
}
export const period=.12
export function flight({s,seed,people,coat,known,still}){
 const held=[],cpu=people.map(p=>pilots.find(f=>f.name===p.pilot)),stats=people.map(()=>({reads:0,beams:0,guards:0,grabs:0,strokes:0}))
 const drive=drivers(people,stats,{STEP,FULL,BOOST,CRUISE}),run=footwork(people,STEP)
 const play=(i,m)=>{
   const f=s.f[i],base=cpu[i]?still:m()
   if(f.out||s.phase!=='fight'||people[i].own||people[i].shade)return base
   const unit=Math.floor((s.time+1e-7)/period),old=held[i]
   let o=s.f[old?.to]
   if(old?.unit!==unit||!o||o.out||o.side===f.side||o.within>=0){
     o=choose(s,f,i);if(!o)return base
     const q=freeze({time:s.time,seed,me:snapshot(f,coat[i]),foe:snapshot(o,coat[o.i])})
     const action=cpu[i]?cpu[i].decide(q):rush(q,people[i].model,base)
     const v=stats[i];v.reads++;if(action.power==='beam')v.beams++;if(action.grab)v.grabs++;if(action.guard)v.guards++;if(action.stroke)v.strokes++
     held[i]={unit,to:o.i,action}
   }
   const u=held[i].action
   if(!cpu[i]){const input={...base,move:u.move,boost:u.boost,guard:u.guard,...(u.grab?{grab:true}:null),...(u.stroke?{stroke:u.stroke}:null)};return run(s,i,o,people[i].chassis?known(i,drive(s,i,o,input)):input)}
   const vec=u.move?.length===3&&u.move.every(Number.isFinite)?norm(u.move):[0,0,0]
   const input={...still,move:vec,target:o.i,guard:!!u.guard,gather:!!u.gather,boost:!!u.boost,grab:!!u.grab,
     power:['beam','well'].includes(u.power)?u.power:null,stroke:u.stroke==='next'?cut:null}
   if(f.hold&&!u.grab)input.throw=true
   if(f.heldBy.length){input.jobs=['out'];input.on=['out'];input.guard=true}
   return known(i,input)
 }
 return remember({play,stats,held},run,drive)
}

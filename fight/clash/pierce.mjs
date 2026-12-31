// The losing plate resists the share that actually reached it. This is
// a split of the scheduled wound, never a second impulse or energy source.
import {excess} from './excess.rule.mjs'
import {FULL} from './struggle.law.mjs'
import {add,sub,dot,length,unit} from './takeover.law.mjs'
const {min,max,abs,floor,sqrt}=Math
const byte=n=>min(255,max(0,Math.round(n*255)))
const up=[0,1,0]
export function breakPoint(f,joules,capacity,sources){
 // Keep attribution with the original team. The far-side color and
 // bearing follow the strongest hand, even when help arrived much later.
 const main=sources?.reduce((a,b)=>b.watts>a.watts?b:a)
 const remaining=f.armour?.cells?.reduce((n,c)=>n+(c>0),0)
 const shell=capacity>0&&remaining!=null?min(1,remaining/capacity):1
 const resistance=.19+.16*shell+.10*min(2,max(.5,f.tough??1))+
    .055*min(2,max(.5,(f.mass??400)/400))+(f.guard>=0?.16:0)
 const power=byte(joules/FULL),guard=byte(resistance)
 const spare=excess(power,guard)
 if(!spare)return null
 const fraction=spare/power
 return {source:main?.id,power,guard,fraction,delay:.14-.09*fraction,reach:9+74*sqrt(fraction),
   age:0,distance:0,outside:0,second:0,passed:0,chips:0}
}

// Exact voxel boundaries, including grazing entries on the negative axis.
// Testing the center of each crossed interval avoids an epsilon broadening
// walls and works with a narrow cell as well as the plain arena.
export function clip(w,p,d,reach){
 if(!w.solid||reach<=0)return reach
 if(!(reach<Infinity)||!(w.CELL==null||w.CELL>0))return 0
 const cell=w.CELL??2,offset=w.gridOffset??[0,0,0]
 const every=d.map(n=>n===0?Infinity:cell/abs(n))
 const next=p.map((x,i)=>{
   if(!d[i])return Infinity
   const u=x/cell+offset[i]
   return (d[i]>0?floor(u)+1-u:u-floor(u))*every[i]
 })
 let a=0
 while(a<reach){
   const b=min(reach,...next)
   if(b>a&&w.solid(add(p,d,(a+b)*.5)))return a
   if(b>=reach)break
   for(let i=0;i<3;i++)if(next[i]<=b)next[i]+=every[i]
   a=b
 }
 return reach
}

function intercept(w,r,p,d,reach){
 let stop=reach,who=-1
 for(const other of w.s.f){
   if(other.out||other.within>=0||r.sources.some(h=>h.id===other.i)||r.targets.some(h=>h.id===other.i))continue
   const delta=sub(add(other.x,up,.88),p),along=dot(delta,d)
   if(along<=0||along>stop+1.05)continue
   const gap=Math.pow(1.05,2)-(dot(delta,delta)-along*along)
   if(gap<=0)continue
   const near=max(0,along-sqrt(gap))
   if(near<stop){stop=near;who=other.i}
 }
 return {stop,who}
}

// A held ray can sweep past an opponent. Never home on them, reacquire
// someone else for damage, or let a second body or a wall see the full bill.
export function split(w,r,t,hit,used){
 const e=t.exit
 if(!e||r.elapsed<=e.delay)return hit
 const f=w.s.f[t.id],source=w.s.f[e.source??r.by]
 const p=add(f.x,up,.88),delta=sub(f.x,source.x)
 if(length(delta)<.05||source.out){e.distance=0;return hit}
 const d=unit(delta)
 e.age=r.elapsed-e.delay
 const front=min(e.reach,e.age*165),room=clip(w,p,d,front)
 const {stop,who}=intercept(w,r,p,d,room)
 e.distance=stop
 e.block=who>=0?'body':room<front?'wall':'air'
 e.tip=add(p,d,stop)
 if(stop<.48)return hit
 const share=e.fraction*min(1,e.age/.044),pass=share*hit
 e.outside+=pass
 e.passed+=share*(used-r.used)
 if(who>=0&&(e.recipient==null||e.recipient===who)&&!w.pals?.(r.by,who)){
   const other=w.s.f[who]
   e.recipient=who
   e.second+=pass
   e.transfer=(e.transfer??0)+share*(used-r.used)
   e.last=[...e.tip]
   e.due=(e.due??0)+pass
   if(e.due>=3e4||used>=1||r.contact)flush(w,r,e)
 }
 return hit-pass
}

export function flush(w,r,e){
 if(!e?.due)return
 const f=w.s.f[e.recipient]
 if(f&&!f.out&&!(f.within>=0)&&!w.pals?.(r.by,f.i)){
   e.chips+=w.chip(f,e.due,e.last,r.by)
 }
 e.due=0
}
export function finish(w,r,t){
 const e=t.exit
 if(!e?.second||e.reported)return
 e.reported=true
 flush(w,r,e)
 const f=w.s.f[e.recipient]
 w.say('burn',f.x,{by:r.by,to:f.i,energy:.2*r.energy*t.share*e.transfer,chips:e.chips,through:t.id})
}

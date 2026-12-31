// One scripted fighter for the tests: it is known to the step when they push and when they are struck.
import {behind} from './behind.mjs'
import {will,eager} from './first.mjs'
import {bodyOf} from './late.mjs'
import {pose} from '../games/harbor/paint.mjs'
const len=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
// way(k): the wanted speed at step k. told: false throws them without saying it was a blow. pull: m/s2. blow: a step at which something else throws them.
export function play({way,steps=260,hard=1,pull=300,blow=-1,copy=true,seat=-1,i=undefined,kind=0,mass=400,told=true}){
  const f={i:i??kind+8,x:[0,60,0],p:[0,0,0],v:[0,0,0],mass,face:[0,0,1],armour:[],chips:[],charge:8e6,guard:-1,down:0,act:null,wait:0,trail:[],target:-1,out:false,hold:null,heldBy:[],flung:null,knock:null,struck:null}
  const s={tick:0,time:0,pace:1,f:[f],events:[],dirty:new Set}
  const live={s,seat,result:null,told:[],hands:[],stats:[],step(){const k=s.tick++;s.time+=1/120;s.events=[];const w=way(k),d=w.map((v,i)=>v-f.v[i]),l=Math.hypot(...d)||1,m=Math.min(l,pull/120);for(let i=0;i<3;i++)f.v[i]+=d[i]/l*m
    if(k===blow){f.v=[-70,10,0];if(told)f.struck={time:s.time,way:[-1,0,0],hard}}
    for(let i=0;i<3;i++)f.x[i]+=f.v[i]/120}}
  const g=copy?behind(live):live,out=[]
  for(let k=0;k<steps;k++){g.step();if(k%2)continue;const p=g.s.f[0],r=pose(p,{index:kind},p.x,g.s.time,null,g.s.time,false,null,null,null),w=will(p,g.s.time)
    out.push({early:eager(p).v[0],m:Float64Array.from(bodyOf(p).d),tick:g.s.tick,v:p.v.slice(),load:w.load,go:w.go,u:w.u.slice(),belt:[r.belt.x-p.x[0],r.belt.y-p.x[1],r.belt.z-p.x[2]],top:[r.top.x-p.x[0],r.top.y-p.x[1],r.top.z-p.x[2]],
      hand:r.arms.map(q=>[q.hand.x-r.belt.x,q.hand.y-r.belt.y,q.hand.z-r.belt.z]),foot:r.feet.map(q=>[q.ankle.x-r.belt.x,q.ankle.y-r.belt.y,q.ankle.z-r.belt.z]),grip:r.beams.map(b=>Math.min(...r.arms.map(q=>len(b.base,q.hand)))),legs:r.feet.flatMap(q=>[len(q.hip,q.knee)/r.scale,len(q.knee,q.ankle)/r.scale]),reach:r.feet.map(q=>len(q.hip,q.ankle)/r.scale),trunk:[len(r.belt,r.chest)/r.scale,len(r.chest,r.neck)/r.scale,len(r.neck,r.top)/r.scale],arms:r.arms.map(q=>[len(q.base,q.joint)/q.upper,len(q.joint,q.hand)/q.lower]),size:r.scale})}
  return out}

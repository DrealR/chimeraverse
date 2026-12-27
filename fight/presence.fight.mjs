import {keep as keep_} from './kept.mjs'
// Presence in the arena. charge.mjs gathers light. This is what you do with it before a blow lands: bear on the
// world, harden a fist, and fly better than you did yesterday. The laws are in presence.mjs. This file asks them and
// writes the answers on the fighters. It is made only when the arena is opened with {whole:true,might:true}.
//
// Inputs, both optional: `bear` true while you let your light out, `will` true with a stroke to harden the fist for it.
// On a fighter: bear, will, fist (J packed over it), shown (what bearing adds to the charge the world feels), rise (how fast you stand).
import {presence,shows,harden,breaks,bites,wing,flier,topSpeed} from './presence.mjs'
import {under} from './aura.mjs'
import {price} from './arena.mjs'
const {hypot,min,max}=Math
const len=a=>hypot(a[0],a[1],a[2]),sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,0,1]}
const PLATE=4,WING=760,EVERY=.25 // most plates are bronze. The hardest push that is flying: anything harder is an attack closing in. s between two looks at how well you fly

export function might({s,grid,say,dice,FULL}){
  const k=presence(),every=s.f.length<=4?2:s.f.length<=12?4:8,mem=s.f.map(()=>({up:0,down:true,seen:-9,record:null,air:1,used:0}));let wait=0,spilled=0
  for(const f of s.f){f.bear=f.will=false;f.packed=0;f.shown=0;f.rise=1}
  const held=f=>f.heldBy.some(i=>s.f[i].side!==f.side)
  function hands(u){for(const f of s.f){const x=u[f.i];f.bear=x.bear===true&&s.phase==='fight'&&f.down<=0&&!f.out&&!f.seam&&!held(f)&&!(f.within>=0);f.will=x.will===true}return u}
  // The fist is packed as the swing begins. Returns the seconds it adds to the windup: that is the tell.
  function pack(f){f.packed=0;if(!f.will)return 0;const h=harden(f.charge);f.charge-=h.cost;f.packed=h.cost;return h.time}
  // Just before a blow is judged. A guard that is broken is down, and the blow that broke it lands as on open armour. (`break` is taken: that is a wall.)
  function strike(f,o){if(!f.packed||o.guard<0||!breaks(o.guard,f.packed,o.charge))return;o.guard=-1;o.guardWait=.56;say('sunder',o.x,{by:f.i,to:o.i,energy:f.packed})}
  const deep=f=>bites(f.packed,PLATE)
  // Your own flight. `need` is the momentum still missing, `most` what a first flight could give this step. Returns what you may give.
  function fly(f,need,most,pull,dt){
    if(pull>WING||!(dt>0)||s.phase!=='fight')return most
    const l=len(need);if(!(l>1e-9))return most
    const u=need.map(v=>v/l/dt),r=k.record(f.i),at=J=>u.map(v=>v*J);let ask=min(l,most)
    // If you need less than you could give, you pay for less.
    for(let i=0;i<4;i++){const g=wing(r,f.v,at(ask)).gain;if(ask*g<=l*(1+1e-6)&&ask===most)break;ask=min(most,l/g)}
    return max(most*(ask===most?k.fly(f.i,{v:f.v,push:at(ask),mass:f.mass,dt}).gain:(k.fly(f.i,{v:f.v,push:at(ask),mass:f.mass,dt}),1)),0)
  }
  // How many times harder than on a first flight you push, for a push in m/s² (smooth.mjs plans with it).
  const gain=(f,push)=>len(push)>1e-9?wing(k.record(f.i),f.v,push.map(v=>v*f.mass)).gain:1
  // How much faster than a first flight your top speed is.
  function top(f){const m=mem[f.i];if(!(s.time-m.seen<EVERY)){m.seen=s.time;m.air=topSpeed(k.record(f.i))/300}return m.air}
  function step(dt){
    for(const f of s.f)if(f.packed&&f.act?.kind!=='strike')f.packed=0 // landed, missed or knocked out of it: the packed light is gone
    wait+=dt;if(s.tick%every)return
    const long=min(.1,wait);wait=0;if(!(long>0))return
    for(const f of s.f)if(f.within>=0){f.shown=0;f.rise=1}
    const here=s.f.filter(f=>!(f.within>=0)) // one who rides inside a friend is not a second body
    const q=k.step(here.map(f=>{const m=mem[f.i],own=f.down<=0&&!m.down&&!f.step?min(WING,max(0,(f.v[1]-m.up)/long)):0;m.up=f.v[1];m.down=f.down>0
      return {id:f.i,side:f.side,x:f.x,v:f.v,mass:f.mass,charge:f.charge,door:f.door,bear:f.bear,fist:f.packed,thrust:[0,own*f.mass,0]}}),long,{air:820,floor:here.map(f=>under(grid,f.x))})
    q.bodies.forEach((b,i)=>{const f=here[i],left=max(0,f.charge-b.spend);f.charge=min(max(FULL,f.charge),left);spilled+=left-f.charge;f.p=f.p.map((v,n)=>v+b.push[n]);f.rise=b.rise;f.shown=shows(0,0,b.out)})
  }
  // A machine player bears on whoever it has just put down, and hardens the fist for a guard it has seen, if it is full enough to break it.
  function mind(i,m,out,seen){
    const f=s.f[i],o=f.target>=0?seen.f[f.target]:null;if(!o||s.phase!=='fight'||f.down>0)return out
    const far=len(sub(o.x,f.x)),foe=s.f[f.target];if(o.guard>=0)m.guards=s.time
    const bear=f.charge>price.step&&far<30&&foe.down>0
    return {...out,bear,will:!!out.stroke&&far<60&&f.charge>4e6&&(s.time-(m.guards??-9)<1.5||dice()<.15)}
  }
  // To another arena, with everything that is yours: your light comes in first, then the fist and what you learned by flying go across.
  // Nothing is outside a skin at that moment, so neither copy shows any. A world visited twice would otherwise light its old picture of you for one step.
  function hand(to){for(const f of s.f){const g=to.s.f[f.i],q=k.leave(f.i);to.might().leave(f.i);f.charge+=q.out;g.charge=f.charge;g.packed=f.packed;f.packed=0;for(const h of [f,g]){h.shown=0;h.rise=1}to.might().learn(f.i,k.record(f.i))}}
  function clear(){for(const f of s.f){f.bear=f.will=false;f.packed=0}}
  return  keep_({hands,pack,strike,deep,fly,gain,top,step,mind,clear,look:()=>({hand,leave:i=>k.leave(i),frame:k.frame,ledger:k.ledger(),spilled,record:i=>k.record(i),learn:(i,r)=>k.learn(i,flier(r))})},()=>({set:[s,grid,say,dice,FULL,wait,spilled],held:[k,every,mem]}),v_=>{[s,grid,say,dice,FULL,wait,spilled]=v_})
}

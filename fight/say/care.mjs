// These paths work with things already in the street, including the exact
// plate that fell off. A piece going home by another hand is left alone.
import {Same as M} from '../same.mjs'
import {body,velocity,C} from '../clash.mjs'
import {pick,choose,mend,breathe,laws as giving,TOUCH} from '../share.mjs'
import {AGAIN} from '../clocks.mjs'
import {materialOf} from '../law.mjs'
import {CELL} from '../city.mjs'
import {add,sub,len,unit,impulse,coupling} from './law.mjs'
import {pane} from './crossing.mjs'
import {gap,curve,edge} from './paths.mjs'
const {min,max}=M
const willing=(s,f,o,u)=>o!==f&&!o.out&&!(o.within>=0)&&!o.shut&&o.guard<0&&o.down<=0&&
  (f.side===o.side||s.climb?.mood==='calm')&&u[o.i].gather&&u[o.i].say!=='no'
const seat=(f,c)=>add(add(add(f.x,[f.face[2],0,-f.face[0]],(c.x-3)*.24),[0,1,0],(c.y-6)*.24),f.face,(c.z-1.5)*.24)

export function care({s,solid,spend,tell,trace}){
  function guide(q,to,dt,pace=10){
    const d=curve(q.dir,sub(to,q.x),dt*pace)
    spend(q,q.energy*gap(d,q.dir)*.025)
    q.dir=d
  }
  function gift(q,dt,u){
    const f=s.f[q.by]
    let best=null,far=q.range
    for(const o of s.f)if(willing(s,f,o,u)){
      const d=gap(o.x,q.x)
      if(d<far){best=o;far=d}
    }
    if(!best)return false
    guide(q,best.x,dt)
    if(far>min(TOUCH,1.1+edge(q))||pane(q.x,best.x,solid))return true
    const given=q.energy*giving.arrive(f.side===best.side?.8:0)
    const last=s.say.sips[best.i]
    const sip=last?breathe({sip:last.left},max(0,min(1,s.time-last.at))).sip:Infinity
    const mouth={i:best.i,x:best.x,charge:best.charge,cap:best.cap,sip:best.sip}
    if(last)mouth.sip=min(best.sip??Infinity,sip)
    const g=pick(mouth,{x:q.x,joules:given})
    if(!g.ok)return true
    const J=min(q.energy,g.body.charge-best.charge)
    best.charge=g.body.charge
    s.say.sips[best.i]={at:s.time,left:g.body.sip}
    if(best.sip!==undefined)best.sip=max(0,best.sip-J)
    tell(q,'carry',{to:best.i,energy:J})
    trace(q,'carry');spend(q,q.energy,0,J)
    return true
  }
  function stitch(q,dt){
    const f=s.f[q.by]
    if(f.out||f.within>=0||q.energy<=AGAIN.plate||dt<1e-6)return
    let piece=null,far=30
    for(const c of f.chips){
      if(c.way||c.age<.3||c.carried===s.tick||gap(f.x,c.x)>28||!(len(c.carry??c.v)<C))continue
      const d=gap(q.x,c.x)
      if(d<far){far=d;piece=c}
    }
    if(!piece)return
    const c=piece,home=seat(f,c.cell)
    guide(q,c.x,dt,16)
    if(far>1.6+edge(q)||q.energy<AGAIN.plate||pane(q.x,c.x,solid)||pane(c.x,home,solid))return
    const allowance=q.energy-AGAIN.plate
    const who=choose({i:f.i,x:f.x,p:f.p,mass:f.mass,charge:allowance},'mend')
    const g=mend(who,{x:c.x,v:c.carry??c.v,kilos:.8,home,mat:c.id&7,cell:.19,of:f.i},dt,f)
    if(!g.ok||solid(g.set?home:g.piece.x))return
    const J=allowance-g.who.charge+(g.set?AGAIN.plate:0)
    spend(q,J,J)
    // The carrier paid for the lift. Braking and the closed crack return
    // their own stored light, exactly as when a hand does this in friends.
    if(s.atom)s.atom.home+=g.back
    f.p=g.who.p;f.v=g.who.v
    if(g.set){
      f.armour.set(c.cell.x,c.cell.y,c.cell.z,c.id)
      f.chips.splice(f.chips.indexOf(c),1)
      f.sore=max(0,f.sore-1)
      tell(q,'mend',{to:f.i,energy:AGAIN.plate})
      trace(q,'mend',home);spend(q,q.energy)
      return
    }
    c.carried=s.tick;c.x=g.piece.x;c.carry=g.piece.v
    c.v=[0,0,0];c.still=false
    q.thread=home
    return c.x
  }
  // Sample at most 48 loose panes per step and push at most one. The
  // street still owns their motion, gravity, collision and home addresses.
  function tug(q,dt,back){
    const L=s.loose
    if(!L.n||q.energy<1)return
    let far=edge(q)+4,n=-1,x
    for(let i=0;i<min(48,L.n);i++){
      const k=(i+48*s.tick+q.id)%L.n,j=k*3
      if(L.mode[k]||M.abs(L.x[j]-q.x[0])>far)continue
      const p=[L.x[j],L.x[j+1],L.x[j+2]],l=gap(p,q.x)
      if(l<far){n=k;x=p;far=l}
    }
    if(n===-1||pane(q.x,x,solid))return
    const j=n*3,v=[L.v[j],L.v[j+1],L.v[j+2]]
    if(len(v)>56)return
    const mat=materialOf(L.id[n]&7),mass=mat.density*CELL*CELL*.02
    const toward=back?sub(s.f[q.by].x,x):add(sub(q.x,x),q.dir,2)
    const d=unit(add(toward,[0,1,0],2))
    const J=min(q.energy,q.initial*dt*.55),block=body({mass,v})
    const kick=impulse(block,d,J*coupling(q,'stone'),mass*dt*146)
    L.v.set(velocity({mass,p:kick.p}),j)
    spend(q,J,kick.work);s.total.heat+=kick.lost
    q.thread=x
    if(!q.moved){tell(q,'tug',{mat:mat.id});q.moved=true}
  }
  return function tend(q,dt,u){
    const v=q.form.verb,f=s.f[q.by]
    q.thread=null
    if(v==='mend')return stitch(q,dt)
    if(v==='carry'){if(!gift(q,dt,u))tug(q,dt,false);return}
    if(v==='call'){
      tug(q,dt,true)
      if(q.travel<min(q.range*.34,q.speed*q.life*.29))return
      q.returning=true
      guide(q,f.x,dt,11)
      if(gap(q.x,f.x)<edge(q)+1.2){
        tell(q,'home');trace(q,'home');spend(q,q.energy)
      }
    }
  }
}

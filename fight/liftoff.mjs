// The legs of whoever can fly: they load while jump is held on firm ground, and the ground answers when they push, and when a body comes down on it.
// This joins liftoff.law.mjs to climb.mjs. It runs inside the fight's own step, and all it remembers lies in `s.climb`, so a moment can be put back.
//
//   s.climb.load     0 to 1 for each body: how full its legs are
//   s.climb.lands    null, or {at, k, x} for each body: its last hard landing, when, how hard (0 to 1) and where
//   s.climb.rings    the rings on their way over the street
//   s.climb.ground   the book, in joules: given = crack + thrown + ring + heat
//   say('quake',at,{by,way:'off'|'down',speed,p,blocks,mat,energy,paid})
//
// Rule: a press is a jump, at once, and nobody waits to learn whether it will be held. Held on, the jump turns out to be the step before the leap: both feet come down and load.
// Rule: only who stands loads. Who leans, runs, boosts, presses again or has somebody at their throat goes at once, as ever.
// Rule: the ground opens by the arena's own hand (strike and free), as it does for a fist and a beam.
import {LIFT as L,answers,loadOf,leaves,energy,ringAt} from './liftoff.law.mjs'
import {strike,materialOf} from './law.mjs'
import {body} from './clash.mjs'
const {min,max,hypot,exp,floor,round,sqrt,cos,sin}=Math,len=a=>hypot(a[0],a[1],a[2])
export function legsOf({s,S,G,T,CELL,X,Z,grid,dig,say,rise,steered,velocity,STEP}){
  const {free,plain,pane}=dig,cx=v=>floor(v/CELL+X/2),cz=v=>floor(v/CELL+Z/2),mid=(x,y,z)=>[(x+.5-X/2)*CELL,(y+.5)*CELL,(z+.5-Z/2)*CELL]
  const M=S.legs=s.f.map(()=>({stood:-9,on:false,tick:-9,fell:0,deep:-9,beat:-9,till:-9,lasts:1,way:[0,1,0],speed:0}))
  S.load=s.f.map(()=>0);S.lands=s.f.map(()=>null);S.rings=[];const B=S.ground={given:0,crack:0,thrown:0,ring:0,heat:0}
  const moves=(f,v)=>{f.p=body({mass:f.mass,v}).p;f.v=velocity(f)}
  // The stone under the feet: the block in the middle, or whichever one holds a foot. floor_: how high somebody stands on it.
  function stone(f,floor_){
    const y=max(0,round((floor_-T.stand)/CELL)-1);if(!(floor_>T.stand))return null
    for(const [a,c] of [[0,0],[.8,.8],[-.8,.8],[.8,-.8],[-.8,-.8]]){const x=cx(f.x[0]+a),z=cz(f.x[2]+c),id=grid.get(x,y,z);if(id)return {x,y,z,mat:id&7,top:[f.x[0],(y+1)*CELL,f.x[2]]}}return null
  }
  // What the ground does with it. had: the joules there are for it. Gives back what became of them.
  function ground(f,q,p,had,way,speed){
    const m=materialOf(q.mat),a=answers({p,had,stone:m.density*Math.pow(CELL,3)}),list=a.crack>0?strike(plain,{x:q.x,y:q.y,z:q.z,energy:a.crack}).slice(0,25):[]
    let crack=0,thrown=0,n=0,kg=0;for(const b of list)kg+=pane(materialOf(b.id&7));const w=kg>0?min(17,sqrt(2*a.throws/kg)):0
    list.forEach((b,k)=>{ // up and away from the feet. The one under them goes where the others leave room
      const c=mid(b.x,b.y,b.z),dx=c[0]-f.x[0],dz=c[2]-f.x[2],l=hypot(dx,dz),t=k*2.4,o=l>.9?[dx/l,dz/l]:[cos(t),sin(t)],e=.42+.3*min(1,l/6),h=sqrt(1-e*e);if(!free(b.x,b.y,b.z,[o[0]*e*w,h*w,o[1]*e*w]))return
      const mat=materialOf(b.id&7);n++;crack+=6*CELL*CELL*mat.toughness;thrown+=.5*pane(mat)*w*w})
    const heat=max(0,had-crack-thrown-a.ring);B.crack+=crack;B.thrown+=thrown;B.ring+=a.ring
    S.rings.push({at:q.top,born:s.time,by:f.i,J:a.ring,k:min(1.5,p/24000),r:0});if(S.rings.length>12)S.rings.shift()
    say('quake',q.top,{by:f.i,way,speed,p,blocks:n,mat:q.mat,energy:crack+thrown+a.ring});return {blocks:n,crack,thrown,ring:a.ring,heat}
  }
  // Letting go. Whatever you lean to is where it goes, and what your light cannot pay you do not get.
  function off(f,u,q,load){
    const m=u.move,n=S.atoms[f.i],l=hypot(m[0],1,m[2]),way=[m[0]/l,1/l,m[2]/l],near=q.gap<1.2?stone(f,q.floor):null,now=energy(f.mass,len(f.v))
    const bill=v=>max(0,energy(f.mass,v)-now)+(near?(a=>a.crack+a.throws+a.ring)(answers({p:len(body({mass:f.mass,v:[0,v*way[1],0]}).p),had:energy(f.mass,v),stone:materialOf(near.mat).density*Math.pow(CELL,3)})):0)
    let v=leaves(load,n);while(v>10&&bill(v)>f.charge)v=max(10,v*.92);const free_=!(bill(v)<=f.charge) // the last ten are what legs have always given
    moves(f,way.map(x=>x*v));rise(f);const M_=M[f.i],p=f.p[1];let paid=free_?0:max(0,energy(f.mass,v)-now)
    if(near){if(free_)say('quake',near.top,{by:f.i,way:'off',speed:v,p,blocks:0,mat:near.mat,energy:0,paid:0})
      else{const g=ground(f,near,p,energy(f.mass,v),'off',v),spent=g.crack+g.thrown+g.ring;paid+=spent;B.given+=spent;s.total.heat+=spent;s.events.at(-1).paid=paid}}
    f.charge=max(0,f.charge-paid);s.total.paid+=paid
    M_.on=false;S.load[f.i]=0;M_.lasts=L.goes*(.35+.65*load);M_.till=s.time+M_.lasts;M_.way=way;M_.speed=v
  }
  function lands(f,q,fell){
    const m=M[f.i],p=len(body({mass:f.mass,v:[0,fell,0]}).p);if(p<L.holds*.5)return null
    const st=q.wet?null:stone(f,q.floor);if(!st)return null
    const had=energy(f.mass,fell),g=ground(f,st,p,had,'down',fell);let left=0
    // The floor went with it: what is left of the way down is quick, and it is part of the same landing.
    if(g.blocks&&!grid.get(st.x,st.y,st.z)){left=min(energy(f.mass,22),g.heat);m.deep=s.time}
    B.given+=had-left;B.heat+=g.heat-left;S.lands[f.i]={at:s.time,k:min(1,p/32000),x:st.top,from:st.top[1]};m.beat=s.time+(p>L.holds?L.beat:0)
    return left>0?-22*sqrt(left/energy(f.mass,22)):null
  }
  return {
    // On your own feet, or on your way back to them. true: this step is done. A list: go on with this speed.
    step(f,u,dt,q){
      const i=f.i,g=G[i],m=M[i],now=s.time,at=f.v;if(s.tick-m.tick>1){m.on=false;m.fell=0;S.load[i]=0}m.tick=s.tick
      const fell=q.on&&!q.was?max(m.fell,-at[1]):0;m.fell=q.on?0:max(0,-at[1]);let v=null
      if(q.on&&!q.was&&fell>9){if(now-m.deep<.45){m.deep=-9;g.drop=0;if(S.lands[i])S.lands[i]={...S.lands[i],at:now,x:[f.x[0],f.x[1]-T.stand,f.x[2]]};m.beat=now+L.beat}else if(!m.on){const vy=lands(f,q,fell);if(vy!==null){g.on=false;g.drop=0;say('touch',f.x,{by:i,speed:fell,wet:false});moves(f,[at[0],vy,at[2]]);f.onFoot=false;f.afoot=true;return true}}} // the floor went: down into it
      if(q.on&&now<m.beat&&q.ml<=.3){const k=exp(-dt*22),b=v??at,a=energy(f.mass,hypot(b[0],b[2]));v=[b[0]*k,b[1],b[2]*k];a>0&&(B.given+=a*(1-k*k),B.heat+=a*(1-k*k))} // a beat
      if(!S.wings[i]||!steered(i))return v
      if(m.on){
        const stops=q.by||f.fist?.reel>0||q.wet||f.down>0||u.move[1]<-.3||u.guard
        if(stops){m.on=false;S.load[i]=0;return v}
        const load=loadOf(now-m.stood),held=q.up||!!u.jobs?.jump;if(now-m.stood<.16&&(!held||q.ml>=L.lean)){m.on=false;S.load[i]=0;return q.on?'hop':v} // a tap, or a step: the hop
        if(!held||load>=1||q.sped){off(f,u,q,load);return true}
        S.load[i]=load;g.drop=0;m.fell=0;g.on=q.on;if(q.on)g.left=now
        const k=exp(-dt*(q.on?20:12)),vy=q.on?max(-6,min(4,-q.gap*(q.gap<0?9:22))):at[1]+(-min(75,q.gap*15+5)-at[1])*(1-exp(-dt*32))
        moves(f,[at[0]*k,vy,at[2]*k]);f.onFoot=q.on;f.afoot=!q.on;f.gliding=false;f.stride??={distance:0};return true
      }
      if(q.press&&q.on){const o=s.f[1-i],close=S.mood==='fight'&&o&&len([o.x[0]-f.x[0],o.x[1]-f.x[1],o.x[2]-f.x[2]])<L.near;m.stood=!close&&q.ml<L.lean&&q.sp<L.still&&!q.wet&&!q.by&&!q.sped?now:-9;if(m.stood===now&&!(f.down>0)&&!u.guard&&!(u.move[1]<-.3)&&!(f.fist?.reel>0)){m.on=true;g.hop=-9;return this.step(f,u,dt,q)}} // the legs bend at once
      else if(!q.on&&q.up&&!q.hop&&!q.sped&&m.stood===g.leapt&&now-m.stood<.5&&q.ml<L.lean&&!q.by&&(u.lifts||g.upFor>.2)&&!(q.press&&!u.lifts)){m.on=true;return this.step(f,u,dt,{...q,was:q.on})} // it was held: this is no jump
      return v
    },
    // Whoever comes down steeply comes down on the street, and not through it. A step at that speed is metres long, so it is asked before it is taken.
    meets(f,u,dt,q){
      const v=f.v,down=-v[1];if(q.wet||q.busy||f.down>0||u.move[1]>.3||down<L.steep||down<.6*hypot(v[0],v[2])||q.gap<-1||q.gap>down*dt*1.05+.2)return false
      return stone(f,q.floor)?.y===0
    },
    // Somebody thrown or knocked down meets the ground: the same law. false: there is no street under them.
    crash(f,speed){
      const x=cx(f.x[0]),z=cz(f.x[2]),y=0,id=grid.get(x,y,z);if(!id||f.x[1]>CELL+4)return false
      const at={x,y,z,mat:id&7,top:[f.x[0],CELL,f.x[2]]},had=energy(f.mass,speed),g=ground(f,at,len(body({mass:f.mass,v:[0,speed,0]}).p),had,'down',speed);B.given+=had;B.heat+=g.heat
      S.lands[f.i]=null;return true
    },
    // Still going from the push: nothing brakes you yet. Steer down, boost, or be hit, and it is over.
    goes(f,u,want){
      const m=M[f.i],r=(m.till-s.time)/m.lasts;if(!(r>0)||!G[f.i].fly)return null;if(u.boost||u.move[1]<-.2||f.down>0||f.act?.live){m.till=-9;return null}
      const v=m.speed*(.45+.55*r);return m.way.map((x,k)=>k===1?max(x*v,want[1]):x*v+want[k])
    },
    // The rings, after everybody has moved. Loose light hops, pieces in the air are lifted, and small things on the street jump and stand again.
    after(dt){
      for(const q of S.rings){const r0=q.r,r1=q.r=(s.time-q.born)*L.wave,hit=x=>{const l=hypot(x[0]-q.at[0],x[2]-q.at[2]);return l>=r0&&l<r1&&Math.abs(x[1]-q.at[1])<5?l:-1}
        for(const a of S.loose){if(a.to>=0||!a.rest)continue;const l=hit(a.x);if(l<0)continue;const k=ringAt(l)*q.k;if(k<.03)continue;const o=max(l,1);a.rest=false;a.v=[(a.x[0]-q.at[0])/o*3*k,9*sqrt(k),(a.x[2]-q.at[2])/o*3*k]}
        for(const t of s.things??[]){const c=t.cells;if(!c?.length||c.length>2)continue;const y=c[0].i/(X*Z)|0;if(c.some(b=>(b.i/(X*Z)|0)!==y||!grid.cells[b.i]))continue
          const at=c.map(b=>{const z=(b.i-y*X*Z)/X|0;return [b.i-y*X*Z-z*X,y,z]}),l=hit(mid(...at[0]));if(l<0)continue;const v=6*sqrt(ringAt(l)*q.k),kg=at.reduce((n,b)=>n+pane(materialOf(grid.get(...b)&7)),0),J=.5*kg*v*v;if(v<1||J>q.J)continue
          if(at.some(b=>grid.get(b[0],b[1]+1,b[2])))continue;q.J-=J;for(const b of at)free(...b,[0,v,0]);say('rocks',mid(...at[0]),{by:q.by,mat:grid.get(...at[0])&7,kind:t.kind,speed:v})}
      }
      S.rings=S.rings.filter(q=>q.r<L.reach)
    }
  }
}

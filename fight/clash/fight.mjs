// Two beams that have met, and the two people behind them. struggle.law.mjs says who gains. This joins it to the arena: what it costs them, where the light stands,
// what the ground and the loose stones do, and the blast at the end. It remembers nothing of its own: all of it lies in the meeting (`q.fight`) and in `s.blasts`.
//
// Rule: every joule in the light at the end goes off. Half is a blow: some of it goes into bodies as speed, some into stone, and the rest into air. The other half is light.
// Rule: nobody is out from one clash (`f.safe`: their armour stays above the line until they have landed).
import * as law from './struggle.law.mjs'
const {hypot,min,max,exp,floor,ceil,sqrt,abs}=Math,clip=(v,a,b)=>max(a,min(b,v))
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],unit=a=>{const l=len(a);return l>1e-9?[a[0]/l,a[1]/l,a[2]/l]:[0,1,0]}
export const IDLE=.35,DRAWS=16,SAFE=2.5 // s nobody pushes until it goes off by itself; m around the light from which loose stones come; s after a blast that nobody can be put out
const WATT=13e6                          // W of light that was on its way (pour.law.mjs, TAIL)
export function makeFight(w){
  const {s,CELL,grid,free,mid,solid,tough,weight,room,velocity,chip,shock,say,BITE,wound}=w,{X,Y,Z}=grid,L=s.loose
  s.blasts=[];s.blown={shock:0,light:0,bodies:0,stone:0,air:0,loose:0} // J, and how many blocks: every clash of this fight together
  const on=q=>q.it.s.lean.filter(l=>l.on&&s.f[l.id].seam===q),stands=f=>f.x[1]<3||!!solid(add(f.x,[0,-2.6,0]))
  const middle=(q,k)=>{const l=on(q).filter(l=>l.side===k);if(l.length)q.fight.ends[k]=[0,1,2].map(n=>l.reduce((m,l)=>m+s.f[l.id].x[n],0)/l.length);return q.fight.ends[k]}
  function begin(q){
    const F=q.fight={...law.fresh(),ends:[[0,0,0],[0,0,0]],off:[0,0,0],tip:[0,0,0],idle:0,drawn:0};q.it.s.keeps=true
    // Where they met is where the first light was. It goes to the middle in the first half second: who threw first has not won anything yet.
    F.off=sub(q.it.s.at,add(middle(q,0),sub(middle(q,1),middle(q,0)),.5))
  }
  // What a hand puts in: the steady part, and what a press adds.
  const pays=f=>f.push*law.HOLD
  const more=(q,f)=>(f.load>0?WATT*law.TAIL:0)+law.extra(q.fight,f.i)+(f.push>=1?w.helped?.(f)??0:0)
  // They give way as the light grows and as it is shoved at them. A wall behind them holds them.
  function back(q,f){
    const z=q.it.s,d=sub(f.x,z.at),l=len(d);if(w.solid(add(f.x,unit(d),1.8)))return 0
    const F=q.fight,p=F.press,side=z.lean.find(e=>e.id===f.i)?.side;return clip(3*(law.clearsAt(z.size)-l),0,26)+(p&&p.side!==side?12*p.hard*exp(-p.ago/.16):0)
  }
  function crack(f,J){if(stands(f))shock([f.x[0],max(.5,f.x[1]-2.2),f.x[2]],J,f.i)}
  function step(q,dt){
    const z=q.it.s,F=q.fight;if(z.over)return
    const hands=on(q),news=law.struggle(F,hands.map(l=>{const f=s.f[l.id];return {id:l.id,side:l.side,push:f.push,pour:f.pours===true,cue:l.cue,charge:f.charge}}),z.energy,dt)
    // Where it stands: on the line between them, and a little to where they lean.
    const a=middle(q,0),b=middle(q,1),d=sub(b,a),n=unit(d);let lean=[0,0,0];for(const l of hands)if(l.tilt>0)lean=add(lean,l.to,4*l.tilt)
    lean=add(lean,n,-dot(lean,n));const e=exp(-dt/.18),o=exp(-dt/.25);F.tip=F.tip.map((v,k)=>lean[k]+(v-lean[k])*e);F.off=F.off.map(v=>v*o);q.it.hold(add(add(add(a,d,.5+.5*F.lead),F.off),F.tip),dt)
    for(const e of news){
      if(e.type==='press'){const f=s.f[e.id];say('clash-press',z.at,{by:e.id,hard:e.hard});crack(f,1.4e4*e.hard)}
      else{say('clash-step',z.at,{by:hands[0]?.id??-1,...(hands[1]?{to:hands[1].id}:null),step:e.step,energy:z.energy});shock(z.at,9e4*e.step,-1)
        for(const l of hands){const f=s.f[l.id],away=unit(sub(f.x,z.at));f.p=add(f.p,away,f.mass*(5+3*e.step));crack(f,3e4*e.step)}} // everybody feels it
    }
    F.drawn=clip(z.energy/law.FULL*1.4,0,1);draws(q,dt)
    F.idle=hands.some(l=>s.f[l.id].charge>1e4&&(F.hands[l.id]?.grip??0)>.03)?0:F.idle+dt
    if(z.led>.3)return // they are leading it away together
    if(law.over(F,z.energy)||F.idle>IDLE&&z.energy>=2e5)q.it.close(law.lost(F)===null?'burst':'reached',law.lost(F))
  }
  // Loose stones near the light come in and go round it, faster the more is in it.
  function draws(q,dt){
    const k=q.fight.drawn;if(!(k>.02))return;const at=q.it.s.at,R=1.15*q.it.s.size+3,far=R+DRAWS,e=min(1,dt*5*k),lift=16.66*dt*min(1,1.5*k)
    for(let i=0;i<L.n;i++){if(L.mode[i])continue;const j=i*3,x=at[0]-L.x[j],z=at[2]-L.x[j+2];if(abs(x)>far||abs(z)>far)continue
      const y=at[1]-L.x[j+1],l=hypot(x,y,z);if(l>far||l<.01)continue
      const u=clip((l-R-(i%5)*.6)*2.5,-14,24)/l,h=hypot(x,z)||1,t=(12+16*k)/h;L.v[j+1]+=lift
      L.v[j]+=(x*u-z*t-L.v[j])*e;L.v[j+1]+=(y*u-L.v[j+1])*e;L.v[j+2]+=(z*u+x*t-L.v[j+2])*e}
  }
  // ---- the end
  function bang(q){
    const e=q.it.s.over,F=q.fight,at=e.at,lose=law.lost(F),{shock:S,light}=law.parts(e.energy),reach=law.reachOf(S);let bodies=0,to=-1,by=-1
    const held=on(q);for(const l of held)if(lose===null?by<0:l.side!==lose){by=l.id;break}
    for(const f of s.f){if(f.out||f.within>=0)continue
      const l=held.find(l=>l.id===f.i),d=sub(f.x,at),far=len(d);if(!l&&far>2*reach)continue
      const J=l?law.bodyGets(S,l.side,lose,f.mass):law.othersGet(S,far,f.mass),hit=l&&(lose===null||l.side===lose),way=unit(add(unit(d),[0,1,0],hit?.32:.12)),v0=dot(f.v,way),dv=sqrt(v0*v0+2*J/f.mass)-v0
      f.p=add(f.p,way,f.mass*dv);f.v=velocity(f);bodies+=J
      if(!l){if(dv>12)f.down=max(f.down,min(.5,dv/90));continue}
      f.safe=s.time+SAFE;f.act=null;f.down=max(f.down,lose===null?.7:l.side===lose?1.1:.12)
      const mine=e.energy*(lose===null?.08:l.side===lose?.2:.012),from=lose!==null&&l.side===lose?by:-1,n=chip(f,wound(mine,BITE),at,from)
      if(lose!==null&&l.side===lose){if(to<0)to=f.i;say('burn',f.x,{by:from<0?f.i:from,to:f.i,energy:mine,chips:n})}
    }
    s.atom.home-=bodies;const b=s.blown;b.shock+=S;b.light+=light;b.bodies+=bodies
    s.blasts.push({at:[...at],left:S-bodies,r:0,far:reach,waits:[],next:0,loose:0,by});w.wave(at,S,-1)
    F.blast={at:[...at],energy:e.energy,shock:S,light,lost:lose,reach,ago:0}
    say('seam-'+e.how,at,{by,...(to>=0?{to}:null),energy:e.energy,harm:0});say('clash-blast',at,{by,...(to>=0?{to}:null),energy:e.energy,shock:S,light})
    for(const l of q.it.s.lean)if(s.f[l.id].seam===q)s.f[l.id].seam=null
  }
  // It goes out through the city at the speed of sound. What it reaches and can break waits in line, and no step sets loose more than MOST of them. What a stone takes is gone from the blow.
  function wave(dt){
    if(!s.blasts.length)return;let may=law.MOST
    for(const b of s.blasts){
      const r0=b.r,r1=min(b.far,b.r+law.WAVE*dt);if(r1>r0){
        const cx=b.at[0]/CELL+X/2-.5,cy=b.at[1]/CELL-.5,cz=b.at[2]/CELL+Z/2-.5,a=r0/CELL,c=r1/CELL,aa=a*a,cc=c*c
        for(let y=max(0,ceil(cy-c));y<=min(Y-1,floor(cy+c));y++)for(let z=max(0,ceil(cz-c));z<=min(Z-1,floor(cz+c));z++){
          const q=(y-cy)*(y-cy)+(z-cz)*(z-cz);if(q>=cc)continue;const out=sqrt(cc-q),hole=q<aa?sqrt(aa-q):-1
          for(let x=max(0,ceil(cx-out));x<=min(X-1,floor(cx+out));x++){if(hole>=0&&abs(x-cx)<hole){x=max(x,ceil(cx+hole)-1);continue}const i=grid.at(x,y,z);if(grid.cells[i])b.waits.push(i)}}
        b.r=r1}
      while(b.next<b.waits.length&&may>0&&L.n<room-law.LEFT){
        const i=b.waits[b.next++],id=grid.cells[i];if(!id)continue;const x=i%X,z=floor(i/X)%Z,y=floor(i/(X*Z)),d=sub(mid(x,y,z),b.at),far=len(d),need=law.breaksAt(tough(id&7),CELL),got=law.faceGets(b.left,far,CELL);if(got<need)continue
        const m=weight(id&7),v=min(70,sqrt(2*(got-need)/m)),n=unit(d);if(!free(x,y,z,[n[0]*v,n[1]*v+3,n[2]*v]))continue
        const J=need+.5*m*v*v;b.left-=J;s.blown.stone+=J;s.atom.home-=J;b.loose++;s.blown.loose++;may--}
    }
    const ends=b=>b.r>=b.far&&(b.next>=b.waits.length||L.n>=room-law.LEFT);for(const b of s.blasts)if(ends(b))s.blown.air+=b.left;s.blasts=s.blasts.filter(b=>!ends(b))
  }
  // How a machine pushes. It keeps its hands on and presses on the breath, some sooner and some later. It never offers to end it: that is a person's to choose.
  function leans(q,f,l,easy){
    const nerve=clip(f.moods.force-.55,0,1),h=q.fight.hands[f.i],ready=h?.ready??1
    return h&&!h.down&&ready>(easy?.98:.96-.35*nerve)&&(l?.cue??0)>(easy?.85:.72-.3*nerve)?1.7:easy?1.15:1.35
  }
  function look(q){
    const F=q.fight;if(!F)return null;const z=q.it.s,p=F.press
    return {power:[...F.power],lead:F.lead,step:F.step,part:F.part,energy:F.blast?.energy??z.energy,full:law.FULL,to:F.blast||z.over?null:law.until(F,z.energy),jolt:F.jolt,press:p?{side:p.side,by:p.by,hard:p.hard,ago:p.ago}:null,drawn:F.drawn,blast:F.blast?{...F.blast,ago:q.gone}:null}
  }
  return {begin,pays,more,back,step,bang,wave,leans,look,clear(){s.blasts=[]}}
}

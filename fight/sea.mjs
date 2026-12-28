import {keep as keep_} from './kept.mjs'
import {sizeOf,tall} from './size.mjs'
import {energyOf} from './clash.mjs'
// The water a town stands in, as something you can be knocked into and fight in.
// Nothing here draws and nothing here reads a clock. Off unless an arena is opened with {seas:true}.
//
// Each rule stands on one real number. (simple) marks what was made simpler than the world is, and how.
//  drag      Sea water weighs 1025 kg a cubic metre, 850 times as much as air. Push = half density x shape x face x speed squared. (simple: one shape, .3, whichever way a body lies)
//  slam      A body that dives in has to set half its own volume of water moving, so it hands over that share of its push at the surface (von Karman, 1929). (simple: spread over the depth of a body)
//  skip      A limp body that comes in flatter than 20 degrees is thrown off again, like a flat stone (Clanet, 2004). (simple: only when fast, and it always loses speed)
//  float     The sea holds up what the space you take would weigh as water. Armour is a tenth heavier than that, so somebody limp sinks slowly. Awake, thrust does the rest.
//  sound     1480 m a second, four times what it does in air. (sound.mjs plays it so)
//  wave      A body is nearly all water, so a wave in water goes into it. At the surface 999 parts of 1000 turn back, so it breaks nothing above. (simple: a quarter of a blow's loose energy becomes the wave)
//  blade     Boiling carries off at most 1.1 million watts a square metre before steam wraps what is hot. A blade has .27 of them: .3 MW lit, eight times that while it is swung. (simple: the eight)
//  beam      Water takes light in with depth. Here a beam falls to a third every 20 m, and what it lost heats the water. (simple: one colour, and no bend at the surface)
//  well      Water falls toward a well like everything else, and takes whoever is in it along. (simple: never faster than 24 m a second)
//  stone     Stone weighs 2.4 times what water does, so what falls off a tower sinks, a 2 m block at about 9 m a second, and lies on the bed until the city mends. (simple: every block is stone, and none lies on another down there)
//  floor     A quay stands on its own foundation down to the sea bed, 48 m under the waves. (a choice, not nature)
export const SEA=Object.freeze({
  density:1025,sound:1480,bed:-48,        // kg/m3, m/s, m
  tall:2.5,volume:.355,shape:.3,face:.6,   // m, m3 (400 kg at 1.1 times the weight of water), drag number, m2
  flat:20*Math.PI/180,skips:45,            // rad, m/s
  heat:1.1e6,skin:.27,swung:8,relight:9e5, // W/m2, m2, times, J before a blade that went dark burns again
  fades:20,least:.03,                      // m, and the share of a beam that is no beam any more
  stone:9.4,holds:.43*16.66,               // m in which a block loses a third of its speed, and m/s2 of a falling block's weight the water carries
  back:.001,wave:7,open:1.5,               // of a wave gets through the surface, a shock's energy in water next to air, m2 a body catches
  flow:24,wide:1.46                        // m/s, and how near a wall a body's middle comes: the same as over the water
})
const {hypot,min,max,floor,ceil,exp,sqrt,abs,atan2,PI}=Math
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2])
export const DRAG=.5*SEA.density*SEA.shape*SEA.face      // kg/m: 92
export const ADDED=.5*SEA.density*SEA.volume              // kg of water a body has to move out of its way: 182
export const LIFT=SEA.density*SEA.volume                  // kg of water it takes the place of: 364
export const WATTS=SEA.heat*SEA.skin                      // W a lit blade boils away: 297000
// How much of a body is under water when its middle is at this height. 0 dry, 1 all of it.
export const share=y=>max(0,min(1,(SEA.tall/2-y)/SEA.tall))
// What is left of a push after `dt` in water at speed v past it. It can only ever take, however long the step.
export const slowed=(v,dt,mass,wet)=>wet>0?1/(1+DRAG*wet*v*dt/(mass+ADDED*wet)):1
// What is left of a push when more of the body goes under. Coming out gives nothing back: that water falls off again.
export const slam=(mass,was,now)=>now>was?(mass+ADDED*was)/(mass+ADDED*now):1
export const skips=v=>{const down=-v[1],along=hypot(v[0],v[2]);return down>0&&len(v)>SEA.skips&&atan2(down,along)<SEA.flat}
// The speed a wave of this many joules at this distance gives a body that is moving `out` metres a second away from it already. It gains no more than what reached it.
export const caught=(energy,far)=>energy/(4*PI*max(1,far)*max(1,far))*SEA.open
export const shoved=(joules,mass,out=0)=>joules>0?sqrt((out>0?out*out:0)+2*joules/mass)-(out>0?out:0):0
export const dimmed=m=>exp(-m/SEA.fades)
export const turns=wet=>1-.55*wet
export const swings=(shape,wet)=>1-(shape==='tap'?.2:.5)*wet // a straight thrust slips through, a cut drags its whole edge along
export function flowAt(p,wells,out=[0,0,0]){
  out[0]=out[1]=out[2]=0
  for(const w of wells){const d=sub(w.at,p),l=len(d);if(l<1e-6||l>140)continue;const u=min(SEA.flow,24e3*(w.m??1)/(l*l+144))/l;for(let k=0;k<3;k++)out[k]+=d[k]*u}
  const n=len(out);if(n>SEA.flow)for(let k=0;k<3;k++)out[k]*=SEA.flow/n
  return out
}
// The sea of one arena. `rock(x,z)`: whether a quay stands there. `velocity`: what a push makes of a mass (clash.mjs).
export function makeSea({s,rock,velocity,say,dice:r,step:STEP,gravity=14,waterRatio=1,beamFades=SEA.fades}){
  const dragW=DRAG*waterRatio,addW=ADDED*waterRatio,liftW=LIFT*waterRatio
  const slowedW=(v,dt,mass,wet)=>wet>0?1/(1+dragW*wet*v*dt/(mass+addW*wet)):1
  const slamW=(mass,was,now)=>now>was?(mass+addW*was)/(mass+addW*now):1
  const dimmedW=m=>exp(-m/beamFades)
  const now=f=>f.sea,B=SEA.wide,floorOf=(x,z)=>stone(x,z)?1.5:SEA.bed+1.5
  const stone=(x,z)=>rock(x,z)||rock(x-B,z)||rock(x+B,z)||rock(x,z-B)||rock(x,z+B)||rock(x-B,z-B)||rock(x+B,z-B)||rock(x-B,z+B)||rock(x+B,z+B)
  for(const f of s.f)f.sea={wet:0,at:[...f.x],dark:false,since:0,heat:0,hunt:0,rest:0,told:-99,impact:-1,paired:false,float:false}
  const waves=[],stream=[0,0,0],sunk=[]
  const deep=p=>p[1]<0&&p[1]>=SEA.bed&&!rock(p[0],p[2])
  const alone=f=>f.within>=0||!!f.joined
  // A wave in the water. It reaches a body when it gets there, and pushes it once.
  const wave=(at,energy,by)=>{if(energy>1e4){waves.push({at:[...at],born:s.time,energy,by,met:[]});if(waves.length>16)waves.shift();say('wave',at,{by,energy})}}
  function drive(f,w){ // one body and one wave
    const d=sub(f.x,w.at),l=len(d);if(w.met.includes(f.i)||l>(s.time-w.born)*SEA.sound)return
    w.met.push(f.i);const wet=now(f).wet,E=caught(w.energy,l)*(wet+(1-wet)*SEA.back);if(E<200||alone(f))return
    const n=l>1e-6?d.map(v=>v/l):[0,1,0],v=velocity(f),dv=shoved(E,f.mass,v[0]*n[0]+v[1]*n[1]+v[2]*n[2]);f.p=add(f.p,n,f.mass*dv);f.v=velocity(f)
  }
  return  keep_({
    rock,deep,wave,waves,share:f=>now(f).wet,flow:p=>flowAt(p,s.wells),
    // Where the lens and a hand may not go: stone and the sea bed. Water is open.
    solid:p=>p[1]<0&&(p[1]<SEA.bed||rock(p[0],p[2])),
    turn:f=>turns(now(f).wet),
    swing:(f,shape)=>swings(shape,now(f).wet)*(now(f).dark?.6:1),
    reach:f=>1-(now(f).dark?.6:.25)*now(f).wet, // steam wraps the blade, and it is shorter for it
    // After the city has had its say: the surface, the quays under it, the bed, and the water itself.
    move(f,dt,o){const t=tall(f);if(!t)return this.moves(f,dt,o);f.x=[f.x[0],f.x[1]-t,f.x[2]];const wet=this.moves(f,dt,o);f.x=[f.x[0],f.x[1]+t,f.x[2]];return wet},
    moves(f,dt,{met,ground,by=-1}={}){
      const q=now(f),was=q.wet,from=q.at;let limp=f.down>0
      if(min(from[1],f.x[1])<1.5){ // near or under the surface: go the way again, one step at a time, against the stone under the town
        const way=sub(f.x,from),n=max(1,ceil(len(way)/.8)),go=way.map(v=>v/n);let p=[...from]
        if(len(way)>60||p[1]<floorOf(p[0],p[2])-.01)p=[f.x[0],max(f.x[1],floorOf(f.x[0],f.x[2])),f.x[2]] // they were put here by something else
        else for(let k=0;k<n;k++){
          for(const a of [1,0,2]){if(!go[a])continue
            const to=[...p];to[a]+=go[a];const low=floorOf(to[0],to[2]);if(to[1]>=low){p=to;continue}
            const speed=abs(f.v[a]),sign=go[a]<0?1:-1
            if(a===1){p[1]=low;ground?.(low);met?.(1,1,abs(f.v[1]));if(f.p[1]<0)f.p[1]*=-(low>0?.25:.1)}
            else if(to[1]>=low-1){to[1]=low;p=to;continue} // the edge of a broken quay: up onto it
            else{met?.(a,sign,speed);f.p[a]*=-.1}
            go[a]=0;f.v=velocity(f)
          }
        }
        f.x=p
      }
      const over=!stone(f.x[0],f.x[2]);let wet=(over||f.x[1]<0)&&s.climb?.inside?.[f.i]!==false?share((f.x[1]+tall(f))/sizeOf(f)):0
      // A skim is contact too. Tell the body before the bounce lifts it clear.
      if(wet>0&&f.downed?.part===1)f.downed.rest=s.tick
      if(wet>was)q.impact=s.tick
      if(!wet&&!f.swim)q.float=false // a bob can lift the whole body clear for a moment
      else if(wet&&!was&&!limp&&s.climb?.fall?.[f.i])q.float=true
      if(was===0&&wet>0&&limp&&over&&skips(f.v)){ // a flat fall, and off again
        const speed=len(f.v);f.p=[f.p[0]*.82,-f.p[1]*.7,f.p[2]*.82];f.x[1]=SEA.tall/2;wet=0;f.v=velocity(f);say('skip',f.x,{by:f.i,speed})
      }
      // A heavy pair may take longer than the ordinary splash delay to enter together.
      if(!wet&&(was||f.v[1]>=0))q.paired=false
      if(wet>was){const v=len(f.v),k=slamW(f.mass,was,wet)
        // A grip hits as soon as the first body meets water. Waiting for half immersion
        // can miss the very impulse that opens the hand. Each body still takes its own drag.
        if(s.climb&&!was&&!q.paired&&f.v[1]<-8&&s.tick-q.told>18){
          const h=f.hold?.to>=0?f.hold:s.f[f.heldBy[0]]?.hold
          const o=h&&s.f[h.by===f.i?h.to:h.by]
          if(o&&o.v[1]<-8&&!o.sea.wet&&!stone(o.x[0],o.x[2])){
            q.paired=o.sea.paired=true;q.told=o.sea.told=s.tick
            say('splash',[f.x[0],0,f.x[2]],{by:f.i,to:o.i,speed:v,energy:energyOf(f)+energyOf(o)})
          }
        }
        f.p=f.p.map(x=>x*k)
        if(was<.5&&wet>=.5||was===0&&f.x[1]<0){if(v>8&&!q.paired&&s.tick-q.told>18){q.told=s.tick;say('splash',[f.x[0],0,f.x[2]],{by:f.i,speed:v,energy:.5*f.mass*v*v})}q.since=s.time}}
      else if(was>=.5&&wet<.5&&f.v[1]>6)say('surface',[f.x[0],0,f.x[2]],{by:f.i,speed:len(f.v)})
      if(wet>0){
        const u=flowAt(f.x,s.wells,stream),m=f.mass,v=velocity(f),k=slowedW(hypot(v[0]-u[0],v[1]-u[1],v[2]-u[2]),dt,m,wet)
        f.p=f.p.map((x,a)=>m*u[a]*(1-k)+x*k);if(limp)f.p[1]+=liftW*wet*gravity*dt
      }
      f.v=velocity(f);q.wet=wet;q.at=[...f.x];return wet
    },
    // Shock waves are made in air or in water, never in both. True: the water has this one.
    takes(at,energy,by){if(!deep(at))return false;wave(at,energy*SEA.wave,by);return true},
    // One step of a beam under water. False when there is nothing left of it.
    beam(b,p,ds){
      if(p[1]>=0)return true
      if(!deep(p))return false
      if(!b.wet){b.wet=0;say('boil',p,{by:b.by,energy:b.energy})}
      const k=dimmedW(ds);b.wet+=ds;b.big=(b.big??1)*k;b.energy*=k;return dimmedW(b.wet)>SEA.least
    },
    // A loose block over open water: it goes in, it is slowed, and at the bed it leaves the air for good. True: the sea has it.
    open:(x,z)=>!rock(x,z),sunk:()=>sunk.length,
    sink(L,n,x,y,z,dt,drop){
      const j=n*3,was=L.x[j+1];if(y>1||y>0&&rock(x,z))return false
      if(y<=0&&rock(x,z)){L.v[j]*=-.3;L.v[j+2]*=-.3;x=L.x[j];z=L.x[j+2];if(rock(x,z))return false}
      const v=hypot(L.v[j],L.v[j+1],L.v[j+2]),k=1/(1+v*dt/SEA.stone);if(was>1&&v>14&&L.home[n]%6===0)say('plop',[x,0,z],{speed:v,mat:L.id[n]&7})
      for(let q=0;q<3;q++)L.v[j+q]*=k;L.v[j+1]+=SEA.holds*dt;L.x[j]=x;L.x[j+1]=y;L.x[j+2]=z
      if(y<SEA.bed+1){sunk.push([L.id[n],L.home[n],x,z]);drop(n)}
      return true
    },
    // The city mends: what lies on the bed comes up again.
    rise(L,room){for(let k=0;k<150&&sunk.length&&L.n<room;k++){const [id,home,x,z]=sunk.pop(),n=L.n++;L.id[n]=id;L.home[n]=home;L.age[n]=0;L.mode[n]=1;L.by[n]=255;L.x.set([x,SEA.bed+1,z],n*3);L.v.set([0,0,0],n*3)}},
    step(dt,lit=()=>true,hands){
      for(const f of s.f){const q=now(f);q.heat=0
        if(q.wet<=0){q.dark=false;continue}
        // Let the water lift a quiet drop. The blade goes dark until the next action.
        if(q.float&&(f.act||f.draw||f.guard>=0||f.hold||hands&&(len(hands[f.i].move)>.05||hands[f.i].boost)))q.float=false
        if(!lit(f)||alone(f)){q.dark=false;continue}
        if(q.float){q.dark=true;continue}
        if(q.dark){if(f.charge>=SEA.relight){q.dark=false;say('kindle',f.x,{by:f.i})}continue}
        const blow=f.act?.kind==='strike',due=WATTS*(blow?SEA.swung:1)*q.wet*dt
        if(f.charge<=due){f.charge=0;q.dark=true;say('douse',f.x,{by:f.i});continue}
        f.charge-=due;q.heat=due/dt
      }
      for(const w of waves)for(const f of s.f)drive(f,w)
      while(waves.length&&s.time-waves[0].born>.5)waves.shift()
    },
    // What a machine makes of it: it comes down after somebody for a while, and it always comes up again.
    mind(f,o,u){
      const q=now(f);if(s.phase!=='fight'||f.down>0||o.i<0)return u
      const under=s.f[o.i]?.sea.wet>.5,low=q.wet>.5,been=s.time-q.since
      if((f.hold||f.heldBy.length)&&!(low&&been>4))return u
      if(under&&!low&&s.time>q.rest){const comes=r()<.6;q.hunt=comes?s.time+2.5+2*r():0;q.rest=s.time+(comes?9:3)+4*r()}
      const goes=under&&s.time<q.hunt&&!(low&&been>5),stays=low&&under&&been<3.5&&len(sub(o.x,f.x))<30 // they fight below while both are there, and not for long
      if(!goes&&!stays&&!(low&&been>.8))return u
      if(stays&&!goes)return u
      const m=goes?[u.move[0]+(o.x[0]-f.x[0])*.02,max(-1,min(1,(o.x[1]-f.x[1])*.12)),u.move[2]+(o.x[2]-f.x[2])*.02]:[u.move[0]*.5,1,u.move[2]*.5],l=len(m)
      return {...u,move:l>1?m.map(v=>v/l):m,boost:u.boost||!goes&&f.x[1]<-6}
    },
    empty(){sunk.length=0}, // what lay on the bed belonged to a town that is gone
    clear(){waves.length=0;for(const f of s.f)Object.assign(f.sea,{wet:0,at:[...f.x],dark:false,hunt:0,rest:0,heat:0,since:0,told:-99,impact:-1,paired:false,float:false})},
    print(mix,h){for(const f of s.f)h=mix(mix(h,Math.round(f.sea.wet*1e3)),f.sea.dark?1:0);return mix(h,sunk.length)}
  },()=>({set:[s,rock,velocity,say,r,STEP,gravity],held:[B,waves,stream,sunk]}),v_=>{[s,rock,velocity,say,r,STEP,gravity]=v_})
}

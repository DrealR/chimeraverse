// A body in the sea, on its own arms and legs. It sinks to the chest, bobs, swims, dives, and pulls itself out at a wall.
// Rule: the weight of a body against the water it pushes aside, and a drag that grows with the square of the speed. Both numbers come from sea.mjs.
// Rule: water carries quick feet. What it carries grows with the square of the speed, so below `runs` you sink a little more with every step, and then you are in.
import {share,slowed,slam,DRAG,ADDED} from './sea.mjs'
const {hypot,min,max,exp,sin,cos,abs,sign,PI}=Math,clamp=(x,a,b)=>max(a,min(b,x))
export const WATER=Object.freeze({
  chest:.8,flat:.35,                 // m: how far under the surface the middle of a body hangs that keeps still, and of one that swims fast
  settles:2.2,swell:.1,              // per s: what the bobbing loses. m: how much the sea itself lifts and lowers you
  swim:n=>7+.5*n,crawl:n=>12.5+.8*n, // m/s with the stick pushed, and at a run
  deep:n=>8+.5*n,                    // m/s up and down under water
  turns:3,rest:1.5,                  // per s: how quickly your way becomes the one you push, and what stops you with no stick
  runs:34,lets:18,machine:18,        // m/s that carries all of a body on top, m/s under which nobody runs on water, and the same for the machine
  knees:1.3,shakes:16,               // m a runner sinks before they are in, and per s how much each step holds that up: in the first gear there is time to earn the second
  leap:n=>17.5+.5*n,most:30,         // m/s up, out of the water. Whatever upward speed you bring from below comes on top, up to `most`
  beat:3.1,                          // m from one stroke to the next
  reach:3,arm:2.7,                   // m above the water an edge may be for your hands, and how near the wall is
  hands:7.5,pull:.12,                // m/s up a wall, hand over hand, and for how many seconds you push before you take hold
  slips:4,                           // m/s past the corner of a quay
  under:2.4,floor:60                 // m of water over your middle that count as diving, and how deep the open sea lets you
})
export function swimOf({s,T,G,S,say,grid,rock,body,CELL,cx,cy,cz,steered,R}){
  const W=WATER,level=out=>out<=150?0:T_sea(out)-1.5;let T_sea=()=>1.5
  const get=(x,h,z)=>h>=0&&grid.get(cx(x),h,cz(z))
  // The edge above a wall in front of you: how high it is over the sea, and whether you fit on it.
  function edge(f,to,base){
    for(const far of [W.arm,1.9]){const x=f.x[0]+to[0]*far,z=f.x[2]+to[1]*far;let h=max(0,cy(base+.2)),any=base<=1&&rock(x,z);while(get(x,h,z)&&h<200){h++;any=true}
      if(any)return {x,z,top:h*CELL||0,fits:!get(x,h,z)&&!get(x,h+1,z)}}
    return null
  }
  // The quay keeps a body 1.5 m off its stone. Which way is away from it.
  const SIDES=[-1.6,0,1.6].flatMap(a=>[-1.6,0,1.6].map(b=>[a,b])).filter(p=>p[0]||p[1])
  function off(x,z){let a=0,b=0;for(const [p,q] of SIDES)if(rock(x+p,z+q)){a-=p;b-=q}const l=hypot(a,b);return l>.1?[a/l,b/l]:null}
  const told=(type,f,L,more)=>say(type,[f.x[0],L,f.x[2]],{by:f.i,speed:hypot(...f.v),depth:max(0,L-f.x[1]),...more})
  const drop=(f,g)=>{f.swim=null;g.swim=null}
  // Is this body the water's? True when it has taken the step. `st` is what is under it. A runner on top gets how far they have sunk.
  function step(f,u,dt,st,by){
    const g=G[f.i],n=S.atoms[f.i],m=u.move;let ml=hypot(m[0],m[2]);const to=ml>.05?[m[0]/ml,m[2]/ml]:null,q=g.swim;let [vx,vy,vz]=f.v;const sp=hypot(vx,vz),out=hypot(f.x[0],f.x[2]),L=level(out),d=L-f.x[1];g.dip??=0
    if(q&&s.time-(q.last??s.time)>.1){q.haul=null;q.grip=false;q.hold=0} // a hit took your hands off the wall
    if(q)q.last=s.time
    if(q&&(q.haul||q.grip))return climb(f,g,q,to,vx,vy,vz,L,dt)
    const high=d<(g.dip>0?-3.6:-2.35) // the round sea falls away under a runner, who is still on it
    if(!st.wet||high||s.time-(g.out??-9)<.3&&vy>0){if(q){if(high||!st.wet){told('leave',f,L,{how:'land'});drop(f,g)}}if(high||!st.wet)g.dip=g.dive=0;return false}
    // on top: quick feet
    if(!q){
      const need=steered(f.i)?W.runs:W.machine,runs=u.boost&&to||sp>=need,lift=min(1.5,Math.pow((sp/need),2)),dives=vy<-16&&-vy>sp*.8
      if(runs&&sp>=W.lets&&!dives){g.dive=(g.dive??0)+(T.fall*(1-lift)-W.shakes*(g.dive??0))*dt;g.dip=max(0,g.dip+g.dive*dt);if(g.dip===0)g.dive=max(0,g.dive);if(g.dip<W.knees){st.y=L+2.2-g.dip;return false}}
      if(d<-1.9&&vy>1)return false
      told('enter',f,L,{how:g.dip>.2?'slow':vy<-9?'fall':'step'});g.swim={wet:0,lay:0,far:0,side:1,since:s.time,hold:0,wade:s.time};g.dip=0;g.dive=0;g.on=false;g.upWas=m[1]>.35;g.wall=0;g.hop=s.time-(g.hop??-9)<T.early?g.hop:-9
      if(-vy>12&&out>150)told('splash',f,L,{speed:hypot(...f.v)})
    }
    const w=g.swim,wet=share(-d),was=w.wet,M=f.mass+ADDED*wet,low=d>W.under;w.wet=wet
    // up out of the water: a real leap, from wherever the surface is within reach
    const press=m[1]>.35&&!g.upWas||s.time-(g.hop??-9)<T.early;g.upWas=m[1]>.35;const breach=!press&&m[1]>.35&&vy>6&&d<1&&d>-1.6
    if((press&&d<W.under&&d>-1.6||breach)&&!by){
      const wall=to&&edge(f,to,L);g.hop=-9;if(wall&&wall.fits&&wall.top-L<=W.reach+.01)return hold(f,g,w,to,wall,L,dt)
      const up=min(W.most,max(vy,0)*.6+W.leap(n)*(breach?.7:1)),k=to?max(1,(sp+3)/max(sp,.1)):1;vx*=min(k,2);vz*=min(k,2);if(to&&sp<4){vx=to[0]*6;vz=to[1]*6}
      told('leave',f,L,{how:'leap',speed:up});say('leap',f.x,{by:f.i,speed:up,wet:true});drop(f,g);g.out=s.time;g.leapt=s.time;g.upFor=0;g.left=-9;g.push=false;f.p=body({mass:f.mass,v:[vx,up,vz]}).p;f.onFoot=false;return true
    }
    if(press)g.hop=-9
    // hands on a wall
    if(to&&!by&&d<W.under+1){
      let wall=edge(f,to,L),way=to;const stuck=!wall&&vx*to[0]+vz*to[1]<2 // a corner beside you will do, when you get no further
      if(stuck)for(const k of [.6,-.6]){const v=[to[0]*cos(k)-to[1]*sin(k),to[1]*cos(k)+to[0]*sin(k)];wall=edge(f,v,L);if(wall){way=v;break}}
      w.hold=wall?w.hold+dt:0;if(wall&&w.hold>(stuck?W.pull*3:W.pull))return hold(f,g,w,way,wall,L,dt)
    }else w.hold=0
    // A wall under water, and you push against it: it is a way up. On the bed you go along the bed, wherever you look.
    const wall_=to&&low&&!by&&out<=150&&rock(f.x[0]+to[0]*2.4,f.x[2]+to[1]*2.4)&&hypot(vx,vz)<3,bed_=low&&m[1]<-.35&&vy>-.6&&(out>150?d>W.floor-1:rock(f.x[0],f.x[2])||f.x[1]<-44.5);w.up=wall_&&(w.up||bed_||m[1]>-.35);if(bed_&&to&&!w.up)ml=max(ml,.8)
    // up and down: weight against the water you push aside, and your own arms
    const quick=clamp(sp/W.crawl(n),0,1),hang=share(-(W.chest+(W.flat-W.chest)*quick)+W.swell*sin(s.time*1.5+f.x[0]*.05)),down=m[1]<-.35&&!w.up,rises=m[1]>.35||w.up
    let ay=T.fall*(min(wet,down?hang:1)/hang-1);const strong=DRAG*wet*Math.pow(W.deep(n),2)/M;if(down)ay-=strong;else if(rises&&low)ay+=strong
    if(wet<1)ay-=W.settles*clamp(vy,-4,4)*(wet>0?1:0);vy=max(-75,vy+ay*dt)
    // forward: a pull with each arm, against the drag
    const reeling=by||(g.lunge?{v:g.lunge,k:9}:null)
    if(reeling){const k=1-exp(-dt*reeling.k*.5);vx+=(reeling.v[0]-vx)*k;vz+=(reeling.v[2]-vz)*k;if(by&&by.v[1]!==null&&by.v[1]!==undefined)vy+=(by.v[1]-vy)*k}
    else if(to){
      const top=(u.boost?W.crawl(n):W.swim(n))*(low?.85:1)*(steered(f.i)?1:T.chase),beat=1+.4*sin(w.far/W.beat*2*PI),a=DRAG*max(.45,wet)*top*top/M*ml*beat,turn=1-exp(-dt*W.turns),along=vx*to[0]+vz*to[1]
      vx+=(to[0]*max(along,0)-vx)*turn+to[0]*a*dt;vz+=(to[1]*max(along,0)-vz)*turn+to[1]*a*dt
    }else{const k=exp(-dt*W.rest*max(.3,wet));vx*=k;vz*=k;if(hypot(vx,vz)<.05)vx=vz=0}
    // round the corner of a quay, and off its lip
    const away=out<=150&&!reeling&&f.x[1]<2.4?off(f.x[0],f.x[2]):null
    if(away){let [a,b]=away;if(to){const k=a*to[0]+b*to[1];if(k<0){a-=to[0]*k;b-=to[1]*k}const l=hypot(a,b);if(l>.2){a/=l;b/=l}else a=b=0}const have=vx*a+vz*b;if(have<W.slips){vx+=a*(W.slips-have);vz+=b*(W.slips-have)}}
    if(out>150&&wet>0){const k=slowed(hypot(vx,vy,vz),dt,f.mass,wet)*(wet>was?slam(f.mass,was,wet):1);vx*=k;vy*=k;vz*=k} // in the town sea.mjs does this
    const now=hypot(vx,vz,low?vy:0),before=Math.floor(w.far/W.beat);w.far+=now*dt;w.lay+=((to||low&&(down||rises)?clamp((now-2.5)/6,0,1):0)-w.lay)*(1-exp(-dt*5));w.low=low;w.way=now>1?[vx,vy,vz].map(v=>v/hypot(vx,vy,vz)):w.way??null
    if(now>2&&Math.floor(w.far/W.beat)>before){w.side=-w.side;told('stroke',f,L,{side:w.side,under:low})}
    if(now<=2&&!low&&s.time-w.wade>1.1){w.wade=s.time;told('wade',f,L,{})}
    f.p=body({mass:f.mass,v:[vx,vy,vz]}).p;f.onFoot=false;f.gliding=false;g.on=false;g.wet=true;g.left=s.time;g.drop=0;g.pace=0;g.push=false;g.upFor=0;g.foot=f.stride?.distance??0
    f.swim={wet,lay:w.lay,beat:w.far/W.beat,low,way:w.way,time:s.time-w.since,haul:0};return true
  }
  function hold(f,g,w,to,wall,L,dt){
    w.dir=[...to];w.from=f.x[1];w.at=s.time;w.hold=0
    if(wall.fits&&wall.top-max(L,f.x[1]-2)<=W.reach+.01)w.haul=wall;else w.grip=true
    say('grip',[wall.x,min(wall.top,f.x[1]+2),wall.z],{by:f.i,high:wall.top-L});return climb(f,g,w,to,0,0,0,L,dt)
  }
  // Up a wall with your hands, and over the edge.
  function climb(f,g,w,to,vx,vy,vz,L,dt){
    const with_=to?to[0]*w.dir[0]+to[1]*w.dir[1]:0,stay=T.stand+.06,roofed=over(f.x[0],f.x[2],f)
    if(w.haul&&roofed&&w.haul.top+stay-f.x[1]>.12){w.haul=null;w.grip=true}
    if(w.haul){
      const goal=w.haul.top+stay,left=goal-f.x[1],age=s.time-w.at;w.k=clamp(1-left/max(1,goal-w.from),0,1)
      if(age>2||f.down>0){w.haul=null;f.swim=null;g.swim=null;g.left=-9;g.out=s.time;return false}
      if(left>.12){vy=min(13,left*7+2.5);vx=w.dir[0]*1.5;vz=w.dir[1]*1.5;w.over=0}
      else{w.over+=dt;vy=0;vx=w.dir[0]*9;vz=w.dir[1]*9;if(w.over>.24){told('leave',f,L,{how:'climb'});say('touch',f.x,{by:f.i,speed:6,wet:false});drop(f,g);g.out=s.time;g.left=s.time;g.on=false;f.p=body({mass:f.mass,v:[vx*.7,0,vz*.7]}).p;f.onFoot=true;return true}}
    }else{
      if(with_<.25){told('leave',f,L,{how:'let'});drop(f,g);g.left=-9;return false} // let go, and you fall back in
      const wall=edge(f,w.dir,max(L,f.x[1]-1.6));if(!roofed&&(!wall||wall.fits&&wall.top<=f.x[1]+2.6)){w.haul=wall??{x:0,z:0,top:Math.ceil((f.x[1]-1)/CELL)*CELL,fits:true};w.grip=false;w.at=s.time;w.from=f.x[1];return climb(f,g,w,to,vx,vy,vz,L,dt)}
      w.far+=W.hands*dt;vy=W.hands;vx=w.dir[0]*2;vz=w.dir[1]*2
      if(roofed){ // a roof over you: along the wall, to the nearer end of it
        if(!w.along){const [a,b]=w.dir;for(let k=1;k<8&&!w.along;k++)for(const e of [k,-k])if(!over(f.x[0]-b*e*CELL,f.x[2]+a*e*CELL,f)){w.along=Math.sign(e);break}w.along||=1}
        vy=0;vx=-w.dir[1]*W.hands*w.along;vz=w.dir[0]*W.hands*w.along
      }else if(w.along){w.past=w.along;w.along=0;w.when=s.time}
      if(w.past&&s.time-w.when<.2){vx-=w.dir[1]*3*w.past;vz+=w.dir[0]*3*w.past}
    }
    f.p=body({mass:f.mass,v:[vx,vy,vz]}).p;f.onFoot=false;g.on=false;g.left=s.time;g.drop=0;g.upFor=0;g.pace=0;w.lay=0
    f.swim={wet:share(f.x[1]-L),lay:0,beat:w.far/W.beat,low:false,way:[w.dir[0],0,w.dir[1]],time:s.time-w.since,haul:w.haul?.2+.8*w.k:0,grip:!!w.grip};return true
  }
  const over=(x,z,f)=>{const [a,b]=G[f.i].swim.dir,h=cy(f.x[1]+2.5);return [0,1.6,-1.6].some(k=>get(x-b*k,h,z+a*k))}
  return {step,over(fn){T_sea=fn},in:f=>!!G[f.i].swim,low:f=>G[f.i].swim?W.floor:0,clear(f){drop(f,G[f.i]);G[f.i].dip=0;G[f.i].dive=0}}
}

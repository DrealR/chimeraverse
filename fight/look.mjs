// Where you look. The camera of the fight goes on choosing its own place. This lays your
// hands over it: one thumb turns the view round you, two fingers go round the fight and
// closer or farther, and a few seconds after you let go it eases back.
//
// Rule: what a finger is doing (thumb/src/lib.rt), and how far the view turns for it.
// Mass: none. Nothing here is drawn. Screen points come in with y down, in seconds.
import {lens,forward,opening,turn} from './voyage.mjs'
import {thumb,duo} from './thumb/laws.mjs'
const {hypot,abs,min,max,sin,cos,asin,atan,atan2,exp,sqrt,floor}=Math
export const REST=3 // seconds the view waits for you before it goes home
export const LOW=-1.25,HIGH=1.1 // how far down and up it may look, short of straight
export const CLOSE=4.6,FAR=90 // metres from the lens to you, as near and as far as a pinch goes
export const TALL=4.16,SHARE=1/6 // a fighter as drawn, and the least of the picture's height they fill up close
export const WAY=1 // 1: the scene follows the thumb. -1: the view does
const SOFT=9,TOGETHER=.15,WIDE=300,DECIDE=.06,TAP=.35,TWICE=.3,SPOT=40,GROUND=1.3,HOME=2,NEAR=10,AHEAD=.4,EDGE=.95
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b,s=1)=>a.map((v,i)=>v+b[i]*s),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],clamp=(v,a,b)=>max(a,min(b,v)),byte=v=>min(255,max(0,floor(v+1e-6)))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const frame=(yaw,tilt)=>{const f=forward(yaw,tilt),r=[cos(yaw),0,sin(yaw)];return {f,r,u:cross(r,f)}}
const into=(q,d)=>[dot(d,q.r),dot(d,q.u),dot(d,q.f)],out=(q,c)=>add(add(q.r.map(v=>v*c[0]),q.u,c[1]),q.f,c[2])
// Turn so that the far place seen at p is seen at q. A place is given as its slope from the middle of the picture.
function carry(yaw,tilt,p,q){
  const high=(p[1]*cos(tilt)+sin(tilt))/sqrt(1+Math.pow(p[0],2)+Math.pow(p[1],2)),way=yaw+atan2(p[0],cos(tilt)-p[1]*sin(tilt))
  const t=clamp(asin(clamp(high*sqrt(1+Math.pow(q[0],2)+Math.pow(q[1],2))/sqrt(1+Math.pow(q[1],2)),-1,1))-atan(q[1]),min(LOW,tilt),max(HIGH,tilt))
  return [way-atan2(q[0],cos(t)-q[1]*sin(t)),t]
}
export function makeLook(){
  const fingers=new Map();let size=[390,557],tapped=null,late=null,pulls=[],pair=null
  // ----------------------------------------------------------- fingers
  const held=role=>[...fingers.values()].find(f=>f.role===role),far=f=>hypot(f.x-f.x0,f.y-f.y0)
  const gapOf=(a,b)=>max(24,hypot(a.x-b.x,a.y-b.y)),midOf=(a,b)=>[(a.x+b.x)/2,(a.y+b.y)/2]
  const looks=(f,from,slow)=>{f.role='look';f.pull={from,to:[f.x,f.y],slow,at:f.t,t:f.t};pulls.push(f.pull)}
  const start=f=>{const k=far(f);return k>SOFT?[f.x0+(f.x-f.x0)*SOFT/k,f.y0+(f.y-f.y0)*SOFT/k]:[f.x0,f.y0]} // it takes hold where it left its spot
  const pace=(f,s)=>{let i=f.p.length-1;while(i>0&&f.t-f.p[i-1][2]<=s)i--;if(i===f.p.length-1)i=max(0,i-1);let l=0;for(let k=i+1;k<f.p.length;k++)l+=hypot(f.p[k][0]-f.p[k-1][0],f.p[k][1]-f.p[k-1][1]);return [l,f.t-f.p[i][2]]}
  const drawn=f=>{let i=0;while(i<f.p.length-1&&hypot(f.p[i+1][0]-f.x0,f.p[i+1][1]-f.y0)<SOFT)i++;const [x,y,t]=f.p[i];return f.p.slice(i).map(p=>[p[0]-x,p[1]-y,p[2]-t])} // resting first is not part of the stroke
  const couple=(a,b,from)=>{for(const f of [a,b]){f.role='pair';f.pull=null}const g=from??[gapOf(a,b),midOf(a,b)];pair={a,b,gap:g[0],mid:g[1]}}
  function strike(f,then){const path=drawn(f);if(then){f.role='look';f.x0=f.x;f.y0=f.y;f.pull={from:[f.x,f.y],to:[f.x,f.y]};pulls.push(f.pull)}return {strike:path}}
  function judge(f){ // what one free finger is doing
    if(f.role==='hand'){
      f.far=max(f.far,far(f));if(f.far>=SOFT)f.left??=f.t
      const [l,s]=pace(f,.05),v=thumb(byte(f.far),byte(l/max(s,.001)/10))
      if(v===1)f.role='strike';else if(v===2)looks(f,start(f));else if(v===3&&f.t-f.left>DECIDE)looks(f,start(f),true)
    }
    if(f.role==='strike'){
      const path=drawn(f),took=path.at(-1)[2],[l,s]=pace(f,.16)
      if(took>.16&&s>=.1&&l<30)return over(f)
      if(took>.4){let road=0;for(let i=1;i<path.length;i++)road+=hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]);const [a,b]=path.at(-1);if(road<1.15*hypot(a,b))looks(f,start(f),true)}
    }
    return null
  }
  // It was quick and now it is not. A short one was a flick, a long one was a look that began in a hurry.
  function over(f){const path=drawn(f),n=path.findLastIndex((p,i)=>i&&hypot(p[0]-path[i-1][0],p[1]-path[i-1][1])>1);if((path[n]?.[2]??0)<=.25){f.p.length-=path.length-1-n;return strike(f,true)}looks(f,start(f),true);return null}
  const ok=(...v)=>v.every(Number.isFinite)
  function down(id,x,y,t,{w=size[0],h=size[1],look=false,alone=false}={}){
    if(!ok(x,y,t,w,h))return null
    size=[w,h];const f={id,x,y,x0:x,y0:y,t,t0:t,p:[[x,y,t]],far:0,age:0,stay:0,role:'none'};fingers.set(id,f);idle=0
    f.twice=!!tapped&&t-tapped.t<=TWICE&&hypot(x-tapped.x,y-tapped.y)<=SPOT;if(f.twice)late=null
    if(look){looks(f,[x,y]);return null}
    if(alone){f.twice=false;f.role='hand';return null} // a mouse button: quick is a cut, slow looks, and there is no other finger to go with it
    const left=x<w*.42,stick=held('stick'),other=['hand','strike','look'].map(held).find(Boolean)
    const near=o=>o&&far(o)<8&&t-o.t0<=TOGETHER&&hypot(x-o.x0,y-o.y0)<=WIDE
    if(pair||held('duo'))return null // a third finger does nothing
    if(left&&!stick){f.role='stick';if(near(other)&&other.role==='hand'){f.role=other.role='duo'}return null}
    if(left&&stick){if(far(stick)<8)couple(stick,f);return null}
    if(other){couple(other,f);return null}
    f.role='hand';if(near(stick))stick.role=f.role='duo'
    return null
  }
  const apart=(a,b)=>{const left=a.x0<b.x0;a.role=left?'stick':'hand';b.role=left?'hand':'stick'}
  function move(id,x,y,t){
    const f=fingers.get(id);if(!f||!ok(x,y,t))return null
    f.x=x;f.y=y;f.t=max(f.t,t);f.age=0;if(f.p.length>=3000)f.p=f.p.filter((_,i)=>i%2===0||i===f.p.length-1);f.p.push([x,y,f.t])
    if(f.role==='look'){f.pull.to=[x,y];f.pull.t=f.t}
    if(f.role==='stick')f.far=max(f.far,far(f))
    if(f.role==='duo'){
      const [a,b]=[...fingers.values()].filter(q=>q.role==='duo'),v=duo(byte(far(a)),byte(far(b)))
      if(v===1)couple(a,b,[max(24,hypot(a.x0-b.x0,a.y0-b.y0)),[(a.x0+b.x0)/2,(a.y0+b.y0)/2]])
      if(v===2&&f.lone!==undefined&&f.t>f.lone){apart(a,b);return judge(a.role==='hand'?a:b)} // both fingers of a pinch report in the same instant, so the other gets its turn first
      if(v===2)f.lone??=f.t
    }
    return judge(f)
  }
  function up(id,t,{watching=false}={}){
    const f=fingers.get(id);if(!f)return null;fingers.delete(id);idle=0;t=ok(t)?max(t,f.t):f.t
    if(f.role==='pair'){letGo(f);return null}
    if(f.role==='duo'){const o=held('duo');if(o){const gone=far(f)>=SOFT;apart(f,o);if(gone){const a=judge(f);if(a)return a}else f.role='none'}}
    if(f.role==='strike')return strike(f)
    if(f.role==='hand'&&f.far>=SOFT){if(far(f)/max(t-f.left+.02,.02)>=300)return strike(f);looks(f,start(f),true);return null}
    if(!['hand','stick'].includes(f.role)||max(f.far,far(f))>=SOFT||t-f.t0>TAP)return null
    if(f.twice){tapped=null;face()}else tapped={x:f.x0,y:f.y0,t}
    if(f.role==='stick')return null
    if(!watching)return {tap:true}
    late=f.twice?null:{age:0};return null
  }
  // One of two let go. What the pair did is done, and the other only looks from here.
  function letGo(f){const o=pair.a===f?pair.b:pair.a;spread.push([pair.gap,gapOf(pair.a,pair.b),pair.mid,midOf(pair.a,pair.b)]);pair=null;if(fingers.has(o.id)){o.role='look';o.pull={from:[o.x,o.y],to:[o.x,o.y]};pulls.push(o.pull)}}
  const spread=[]
  function drop(id){const f=fingers.get(id);if(!f)return;fingers.delete(id);idle=0;if(f.role==='pair')letGo(f);if(f.role==='duo'){const o=held('duo');if(o)o.role=o.x0<size[0]*.42?'stick':'hand'}}
  // Time passes for fingers that do not move. Say so once a picture.
  function tick(dt){
    if(late&&(late.age+=dt)>=TWICE){late=null;return {tap:true}}
    for(const f of fingers.values()){f.age+=dt;f.stay+=dt;if(f.role==='strike'&&f.age>.16)return over(f)}
    return null
  }
  // ----------------------------------------------------------- the view
  let gone=null,o={yaw:0,tilt:0,c:[0,0,0]},v={yaw:0,tilt:0,c:[0,0,0]},was=null,rest=1e9,idle=1e9,facing=false,spin=[0,0],grow=1,fit=1,fitV=0,reach=1,deep=false,glass=0,glassV=0
  const still=()=>{v={yaw:0,tilt:0,c:[0,0,0]};glassV=0}
  function face(){facing=true;rest=idle=0;still()}
  const glide=(x,s,goal,rate,dt)=>{const d=x-goal,q=(s+rate*d)*dt,e=exp(-rate*dt);return [goal+(d+q)*e,(s-rate*q)*e]} // no overshoot, at any frame rate
  function lay(base,{dt=0,lull=1,hero,rival,w=1,steady=false,through=false,waits=false,solid=()=>false,low=GROUND,aspect=1}={}){
    const L=lens(base),up=cross(L.r,L.f),long=base.glass??1,{tx,ty}=(({tx,ty})=>({tx:tx/long,ty:ty/long}))(opening(base.wide,aspect)),lensed=()=>exp(glass*(1-w)),P=L.eye.map((e,k)=>e+(hero[k]-e)*w),d=sub(P,L.eye),c0=[dot(d,L.r),dot(d,up),dot(d,L.f)],gap=sub(rival,hero),apart=hypot(...gap)
    // On the way in there is nothing near to go closer to, so a pinch is a glass held up to the picture. It is gone once you are there.
    if(w>=1)glass=glassV=0
    // Up close the fighter keeps their share of the picture. A clash lasts a quarter of a second, so the lens sets off before it: how near
    // will they pass in the next AHEAD seconds if both fly straight on. One who will pass wide moves nothing. It never
    // goes nearer than `holds`, the nearest it can stand with the rival in the picture, now and a tenth of a second on, so it opens before they part.
    const rel=gone&&dt>0?sub(gap,gone).map(x=>x/dt):[0,0,0],soon=clamp(-dot(gap,rel)/max(dot(rel,rel),1e-9),0,AHEAD),meet=hypot(...add(gap,rel,soon));if(dt>0)gone=gap
    const near=m=>min(1,TALL/(2*ty*SHARE*1.03)/c0[2]*(1+max(0,m-NEAR)/7)),holds=q=>{const g=[dot(q,L.r),dot(q,up),dot(q,L.f)];return min(1,max(...[[c0[0],g[0],tx*EDGE],[c0[1],g[1],ty*EDGE]].flatMap(([a,b,t])=>[1,-1].map(k=>t*c0[2]>k*a?(k*b-t*g[2])/(t*c0[2]-k*a):1))))}
    // While you wait at the door it goes no nearer: the place was chosen as it is, words and pin and all.
    const want=w>=1&&!waits&&c0[2]>0?max(near(min(apart,meet)),holds(gap),holds(add(gap,rel,.1))):1;[fit,fitV]=glide(fit,fitV,want,want>fit?20:14,dt*lull);if(want===1&&abs(fit-1)<1e-4&&abs(fitV)<1e-3){fit=1;fitV=0}if(fit>1)fit=1
    const B={yaw:base.yaw,tilt:base.tilt,c:fit===1?c0:c0.map(x=>x*fit)}
    const busy=!!pair||spread.length>0||pulls.length>0||spin[0]!==0||spin[1]!==0||grow!==1
    if(busy){if(rest>REST)still();if(pair||spread.length||spin[0]||spin[1]||pulls.some(p=>hypot(p.to[0]-p.from[0],p.to[1]-p.from[1])>1))facing=false;rest=0}else rest+=dt
    if(busy||fingers.size)idle=0;else idle+=dt
    if(steady&&was&&rest<=REST){o.yaw+=turn(B.yaw,was.yaw);o.tilt+=was.tilt-B.tilt;o.c=o.c.map((x,k)=>x+was.c[k]-B.c[k])}
    was=B
    let yaw=B.yaw+o.yaw,tilt=B.tilt+o.tilt,c=B.c.map((x,k)=>x+o.c[k])
    if(busy){
      const [W,H]=size,k=cos(base.lean??0),s=sin(base.lean??0),slope=([x,y])=>{const a=(x/W*2-1)*tx/lensed(),b=(1-y/H*2)*ty/lensed();return [a*k-b*s,a*s+b*k]}
      for(const p of pulls){const u=p.slow?1-exp(-28*max(dt,p.t-p.at)):1,to=p.from.map((x,i)=>x+(p.to[i]-x)*u);if(to[0]!==p.from[0]||to[1]!==p.from[1]){const [a,b]=WAY>0?[p.from,to]:[to,p.from];[yaw,tilt]=carry(yaw,tilt,slope(a),slope(b))}p.from=to;p.at=p.t;if(p.slow&&hypot(p.to[0]-to[0],p.to[1]-to[1])<.5)p.slow=false}
      pulls=pulls.filter(p=>p.slow||[...fingers.values()].some(f=>f.pull===p))
      const nearer=g=>{glass=clamp(glass-Math.log(g)*(1-w),-.3,1.4);if(c[2]>0){const z=clamp(c[2]*exp(Math.log(g)*w),min(CLOSE,c[2]),max(FAR,c[2]));c=c.map(x=>x*z/c[2])}}
      if(pair)spread.push([pair.gap,pair.gap=gapOf(pair.a,pair.b),pair.mid,pair.mid=midOf(pair.a,pair.b)])
      for(const [g0,g1,m0,m1] of spread){
        const half=min(W,H)/2,q=frame(yaw,tilt),m=w>=1&&apart>0?gap.map(x=>x/apart*max(0,min(.5*apart,.35*c[2]))):[0,0,0],p=add(c,into(q,m))
        yaw-=WAY*(m1[0]-m0[0])/half;tilt=clamp(tilt+WAY*(m1[1]-m0[1])/half,min(LOW,tilt),max(HIGH,tilt));c=sub(p,into(frame(yaw,tilt),m));nearer(g0/g1)
      }
      spread.length=0;yaw+=spin[0];tilt=clamp(tilt+spin[1],min(LOW,tilt),max(HIGH,tilt));spin=[0,0];nearer(grow);grow=1
      o={yaw:turn(0,yaw-B.yaw),tilt:tilt-B.tilt,c:sub(c,B.c)}
    }else if(facing||rest>REST){
      if(facing&&rest>REST){facing=false;still()}
      const flat=hypot(gap[0],gap[2]),goal=facing?{yaw:flat>1?turn(B.yaw+o.yaw,atan2(gap[0],-gap[2]))+o.yaw:o.yaw,tilt:clamp(atan2(gap[1],flat)*.85,LOW,HIGH)-B.tilt,c:[0,0,o.c[2]]}:{yaw:0,tilt:0,c:[0,0,0]},rate=facing?11:HOME
      if(!facing&&abs(o.yaw)>Math.PI)o.yaw=turn(0,o.yaw) // the short way
      ;[o.yaw,v.yaw]=glide(o.yaw,v.yaw,goal.yaw,rate,dt);[o.tilt,v.tilt]=glide(o.tilt,v.tilt,goal.tilt,rate,dt);[glass,glassV]=glide(glass,glassV,0,rate,dt);o.c=o.c.map((x,k)=>{const [a,b]=glide(x,v.c[k],goal.c[k],rate,dt);v.c[k]=b;return a})
      if(!facing&&abs(o.yaw)+abs(o.tilt)+abs(glass)<4e-4&&hypot(...o.c)<5e-3){o={yaw:0,tilt:0,c:[0,0,0]};glass=0;still()}
      yaw=B.yaw+o.yaw;tilt=B.tilt+o.tilt;c=B.c.map((x,k)=>x+o.c[k])
    }
    const same=!o.yaw&&!o.tilt&&!o.c[0]&&!o.c[1]&&!o.c[2]&&fit===1,q=same?{f:L.f,r:L.r,u:up}:frame(yaw,tilt);let eye=same?L.eye:sub(P,out(q,c)),lifted=false
    if(eye[1]<low&&(w>=1||!same)){eye=[eye[0],low,eye[2]];lifted=true}
    if(w>=1){ // never inside anything: in along the line to you at once, and out again slowly
      const back=sub(eye,P),l=hypot(...back),spot=s=>{const p=add(P,back,s);p[1]=max(low,p[1]);return p},tight=p=>solid(p)||[[.45,0,0],[-.45,0,0],[0,.45,0],[0,-.45,0],[0,0,.45],[0,0,-.45]].some(d=>solid(add(p,d))&&p[1]+d[1]>0)
      // Where the picture cuts a window through what stands round the lens (`through`), the camera's own path goes on through a wall. Only a hand that turns it is kept out,
      // and a hand that takes over while the lens is in there is led out of the wall in a fifth of a second, not in one picture.
      let s=reach<1?min(1,reach+dt*lull*1.2):1;const least=min(1,2.6/max(l,1e-6)),step=.4/max(l,1e-6)
      if(same&&through)deep=tight(spot(s));else if(!tight(spot(s)))deep=false;else{let a=s;while(a>least&&tight(spot(a)))a=max(least,a-step);if(tight(spot(a))){a=s;while(a>0&&solid(spot(a)))a-=step;a=max(0,a)}s=deep?max(a,min(s,reach-dt*5)):a;if(s===a)deep=false}
      reach=s;if(s<1)eye=spot(s)
    }else reach=1
    const mag=lensed();if(same&&reach===1&&!lifted&&mag===1)return base
    const D=max(1,dot(sub(P,eye),q.f)),side=base.side??0
    return {...base,...mag===1?null:{glass:mag*long},yaw,tilt,dist:D,x:[0,1,2].map(k=>eye[k]+q.f[k]*D-q.r[k]*side*D*.13-(k===1?D*.1:0))}
  }
  // The hands alone, for a camera that belongs to them: how far they went since the last picture, in points, how much nearer, and whether somebody asked to be turned to the rival.
  function take(dt=0){
    const drag=[0,0];let zoom=grow;const turning=!!pair||pulls.length>0||spread.length>0||spin[0]!==0||spin[1]!==0||grow!==1
    for(const p of pulls){const u=p.slow?min(1,1-exp(-28*max(dt,p.t-p.at))+(p.age=(p.age??0)+dt)/.2):1;for(const k of [0,1]){const d=(p.to[k]-p.from[k])*u;drag[k]+=d;p.from=p.from.map((v,i)=>i===k?v+d:v)}p.at=p.t;if(p.age>.2||p.slow&&hypot(p.to[0]-p.from[0],p.to[1]-p.from[1])<.5)p.slow=false}
    pulls=pulls.filter(p=>p.slow||[...fingers.values()].some(f=>f.pull===p))
    if(pair)spread.push([pair.gap,pair.gap=gapOf(pair.a,pair.b),pair.mid,pair.mid=midOf(pair.a,pair.b)])
    for(const [g0,g1,m0,m1] of spread){drag[0]+=m1[0]-m0[0];drag[1]+=m1[1]-m0[1];zoom*=g0/g1}
    const out={drag,turn:[...spin],zoom,face:facing,size:[...size]};spread.length=0;spin=[0,0];grow=1;facing=false
    o={yaw:0,tilt:0,c:[0,0,0]};glass=0;still();was=gone=null;rest=turning?0:rest+dt;if(turning||fingers.size)idle=0;else idle+=dt
    return out
  }
  return {down,move,up,drop,tick,lay,face,take,
    get asks(){return facing||spread.length>0||pulls.some(p=>p.slow||p.to[0]!==p.from[0]||p.to[1]!==p.from[1])||spin[0]!==0||spin[1]!==0||grow!==1||!!pair},
    turn(a,b){if(ok(a,b)&&(a||b)){spin[0]+=a;spin[1]+=b;idle=0}},zoom(k){if(ok(k)&&k>0&&k!==1){grow*=k;idle=0}},
    jump(){was=gone=null},fresh(){was=gone=null;fit=reach=1;fitV=0}, // a jump of the fight, and another camera's picture to start from
    // Seconds since a hand last turned the view, or 0 while one does. A thumb that steers and a finger that only rests do not turn it.
    get turned(){return rest},
    // Seconds since the last hand was on the view, and whether the view is back where the camera of the fight put it.
    get still(){return idle},get home(){return !facing&&!o.yaw&&!o.tilt&&!glass&&!o.c.some(x=>x)&&!spin[0]&&!spin[1]&&grow===1&&!spread.length&&!pulls.length},
   clear(){fingers.clear();pulls=[];pair=null;spread.length=0;tapped=late=null},
    get facing(){return facing},get away(){return hypot(o.yaw,o.tilt)},get busy(){return !!pair||pulls.length>0},get fingers(){return fingers.size},
    get ink(){const f=held('strike');return f?f.p.map(p=>[p[0],p[1]]):null},
    get stick(){const f=held('stick');return f?{x:f.x0,y:f.y0,dx:f.x-f.x0,dy:f.y-f.y0,on:f.far>8||f.stay>=TOGETHER}:null}}
}

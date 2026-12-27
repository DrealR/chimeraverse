import {inFrame} from './inframe.mjs'
// The camera a player holds. It goes round the body on an arm, and the arm belongs to the hand.
//
// Rule: what a hand turned stays turned. It drifts back behind the body only while the player flies it somewhere, slowly, and not at all if they said so.
//       With a wall behind the body the lens rises over it. The arm gets shorter only where there is no way round, so the lens is never inside anything, and never in their hair
//       unless they zoomed in. What moves the body at once moves the lens after it.
//       Nothing here cuts, shakes, leans or widens the picture. Where the way to its next place goes through a wall, it travels there in GLIDE seconds.
// Rule: state in, state out. No clock, no page, no chance. Yaw and tilt are in radians, everything else in metres and seconds.
// Mass: none. Nothing here is drawn.
const {hypot,abs,min,max,sin,cos,asin,atan2,exp,log,PI,tan,ceil}=Math
export const CLOSE=4.2,FAR=420                      // the arm, from over the shoulder to the whole city
export const LOW=-1.48,HIGH=1.48                    // 85 degrees down and up
export const REST_TILT=-.14                         // how it looks at somebody when nobody asked for anything else
export const PLACES=Object.freeze({shoulder:10,runner:18,wide:34}) // the three places the camera button steps through
export const WAITS=1.5,BEHIND=1.05                  // s after a hand before it drifts, and how fast it drifts at most, 1/s
export const GROUP=70,MOST=3.4                      // how near somebody counts as near, m, and how much longer the arm may get for them
export const REACHES=18,CONE=.62,SIGHT=230          // arm's length, m. How far off the middle of the view somebody still counts, rad. How far a move finds somebody, m
export const HOLD=160                                // up to here the one you look at comes first, m. Further out it is whoever you fight
export const KEEPS=8000                              // a lock reaches and holds this far, m. A long knock never loses them
export const SWING=.34                               // s: after the press the lens does the turning, and a thumb that shakes the stick does not count
export const FLY=38,RUSH=4.6,EDGE=640,ROOF=520      // the free camera: m/s, times faster with boost, how far out and how high it goes, m
export const KEEP=10                                 // no wall brings the lens nearer than this by itself: two and a half times as far as the body is tall, m
export const GLIDE=.3                                // s
const RADIUS=.5,STEEP=1.55,LONG=26,OVER=80,OPEN=110,FREE=220,WIDE=.12,FAST=.13 // FAST: how much wider boost makes it, about four degrees
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>hypot(a[0],a[1],a[2])
const clamp=(v,a,b)=>max(a,min(b,v)),soft=v=>{const t=clamp(v,0,1);return t*t*(3-2*t)},fine=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite),near=(rate,dt)=>1-exp(-rate*dt)
export const turn=(a,b)=>{const d=(b-a)%(2*PI);return d>PI?d-2*PI:d<-PI?d+2*PI:d}
const ahead=(yaw,tilt)=>[sin(yaw)*cos(tilt),sin(tilt),-cos(yaw)*cos(tilt)],right=yaw=>[cos(yaw),0,sin(yaw)]
export const TOW=Object.freeze({back:.58,close:.2,side:.14,up:.1,per:.045,quick:2.6,gives:9.5,used:420}) // the most it is left behind, as a part of the arm: behind you, in front, to the side, up. per: s. quick: how soon its own speed is yours, 1/s. gives: how soon it gives way, 1/s. used: at this speed, m/s, one more push moves it half as much
// What the lens lags by, m: d is your speed less its own, m/s.
export const towOf=(d,yaw,tilt,dist,own=0)=>{const F=ahead(yaw,tilt),R=right(yaw),U=[-sin(yaw)*sin(tilt),cos(tilt),cos(yaw)*sin(tilt)],on=a=>(d[0]*a[0]+d[1]*a[1]+d[2]*a[2])*TOW.per,less=1/(1+Math.pow((own/TOW.used),2)),hold=(q,most)=>most*Math.tanh(q/most),part=1-soft((dist-14)/26),f=on(F),b=hold(f,(f>0?TOW.back:TOW.close)*dist)*part*less,r=hold(on(R),TOW.side*dist)*part*less,u=hold(on(U),TOW.up*dist)*part*less;return [0,1,2].map(k=>-(F[k]*b+R[k]*r+U[k]*u))}
const heading=v=>atan2(v[0],-v[2]),flat=v=>hypot(v[0],v[2])

// eye: start from a picture there is already, wherever its lens is. It glides from there.
export function begin({yaw=0,tilt=REST_TILT,dist=PLACES.shoulder,eye=null,lock=false,place=PLACES.shoulder,wide=WIDE,lean=0}={}){
  return {yaw,tilt:clamp(tilt,LOW,HIGH),ask:clamp(dist,CLOSE,FAR),dist:clamp(dist,CLOSE,FAR),place,pull:1,set:false,rest:9,lock,on:null,goal:null,free:null,hero:null,spin:[0,0],lift:0,aside:[0,0,0],hop:0,glide:null,went:[0,0,0],reach:clamp(dist,CLOSE,FAR),slip:[0,0,0],from:fine(eye)?[...eye]:null,cut:false,arm:null,wide:Number.isFinite(wide)?wide:WIDE,lean:Number.isFinite(lean)?lean:0}
}

// ------------------------------------------------------------------ walls
// Is there room for the lens here.
const SIDES=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(d=>d.map(v=>v*RADIUS))
const tight=(p,w)=>p[1]<w.low||w.solid(p)||SIDES.some(d=>w.solid(add(p,d)))
const wall=(p,w)=>p[1]<w.low||w.solid(p)
// Somebody in the water is lower than the lens may go, and still out in the open. Inside something is who has stone around them at the height of the lens too.
const inside=(p,w)=>wall([p[0],max(p[1],w.low+.3),p[2]],w)
// How far the lens can go from here along d. A body that stands inside something (it is just flying through) does not count that against the lens.
function room(p,d,most,w,is=tight){
  let s=0;const within=wall(p,w)
  while(s<3&&s<most&&is(add(p,d,s),w)){
    if(within){s+=.5;continue}
    const next=min(most,s+.2);if(wall(add(p,d,next),w)){let a=s,b=next;for(let k=0;k<4;k++){const m=(a+b)/2;if(wall(add(p,d,m),w))b=m;else a=m}return max(0,a-.05)} // beside a wall is not inside it: along it is free, into it is not
    s=next
  }
  for(;s<most;){const next=min(most,s+(s<30?.5:1));if(is(add(p,d,next),w)){let a=s,b=next;for(let k=0;k<4;k++){const m=(a+b)/2;if(is(add(p,d,m),w))b=m;else a=m}return a}s=next}
  return most
}
// The same two questions for whoever else carries a lens (crew.mjs): how far it is free from here along d, and whether there is room for one here. w: {solid, low}.
export const clear=(p,d,most,w)=>room(p,d,most,w),fits=(p,w)=>!tight(p,w)
// The shoulder: a little to the right of the body and above it, so the body never hides what is ahead. From far away the body is the middle.
// Over somebody in the water it stays above the surface, so the lens keeps its place while they sink in, and comes over the edge of a quay beside them.
const pivotOf=(x,yaw,dist,w,k=1-soft((dist/w.size-6)/20),z=w.size)=>{if(x[1]<w.low&&!inside(x,w)){const up=[x[0],max(x[1]+(.55+.65*k)*z,w.low+.35),x[2]];return k<=0?up:add(up,right(yaw),room(up,right(yaw),1.3*k*z,w))}const up=add(x,[0,1,0],wall(x,w)?.55*z:room(x,[0,1,0],(.55+.65*k)*z,w));return wall(x,w)||k<=0?up:add(up,right(yaw),room(up,right(yaw),1.3*k*z,w))}
// Right beside a wall the shoulder gives way a little, so there is room for the lens to rise along it.
const ASIDE=.75,gap=(p,d,w)=>{for(let s=.25;s<=ASIDE+1e-9;s+=.25)if(wall(add(p,d,s),w)){let a=s-.25,b=s;for(let k=0;k<4;k++){const m=(a+b)/2;if(wall(add(p,d,m),w))b=m;else a=m}return a}return ASIDE}
const giving=(p,w)=>wall(p,w)||wall(add(p,[0,2,0]),w)?[0,0,0]:[[1,0,0],[0,0,1]].reduce((o,d)=>{const clear=d=>min(gap(p,d,w),gap(add(p,[0,2,0]),d,w)),a=clear(d),b=clear(d.map(v=>-v));return add(o,d,(a-b)/(a<ASIDE&&b<ASIDE?2:1))},[0,0,0])
const backOf=(yaw,tilt)=>ahead(yaw,tilt).map(v=>-v)
// A long arm in a street has to go over the roofs. This is how much steeper it has to look down for that, with the towers beside the way counted a little too, so it begins to climb before it is there.
const need=d=>d*soft((d-LONG)/(OVER-LONG))*(1-soft((d-OPEN)/(FREE-OPEN)))
// How much steeper the lens has to look down for an arm of that length. A short arm is short already, so it keeps all of it, up to KEEP.
function climb(p,yaw,tilt,dist,w,spin,v=null){
  const far=need(dist),want=max(min(dist,KEEP*max(1,w.size)),far),is=far>KEEP?wall:tight,top=tilt+STEEP,has=(y,t,q=p)=>room(q,backOf(y,t),want,w,is),full=want-1e-6
  const one=(y,q=p)=>{
    const flat=has(y,tilt,q);if(flat>=full)return 0;let a=0,b=null,best=flat,at=0
    for(let l=.12;l<top+.12;l+=.12){const t=min(l,top),r=has(y,tilt-t,q);if(r>=full){b=t;break}a=t;if(r>best+.05){best=r;at=t}}
    if(b===null)return far>KEEP?top:best>1.6&&best>flat*1.5?at:0 // no way out at all: only for a good deal more room
    for(let k=0;k<4&&b-a>.004;k++){const m=(a+b)/2;if(has(y,tilt-m,q)>=full)b=m;else a=m}return b
  }
  const s=clamp(spin[0],-3,3),go=v&&dist<=LONG&&len(v)>.5?add(p,v,min(.35,8/len(v))):null // where they will be in a moment
  const own=one(yaw),most=max(go&&!wall(go,w)?.8*one(yaw,go):0,own,.8*one(yaw+.12),.8*one(yaw-.12),...abs(s)>.3?[.9*one(yaw+s*.16),.6*one(yaw+s*.34)]:[])
  if(far>KEEP||most===own||has(yaw,tilt-most)>=full)return most
  for(let l=most+.12;l<top+.12;l+=.12)if(has(yaw,tilt-min(l,top))>=full)return min(l,top) // what comes next asks for a height with something in it: over that as well
  return own
}
// While the lens stands higher than they asked, it does not look down by all of that: the way ahead stays in the picture, and so does the body. Somebody who looks up sees what is up there.
const eased=s=>s.lift*(.25+.75*soft((s.tilt+.1)/.4))*(1-soft((s.dist-LONG)/(OVER-LONG)))
const still=g=>1-soft(g.t/GLIDE),nodOf=s=>min(clamp(s.tilt-s.lift,-STEEP,HIGH)+eased(s),HIGH)-s.tilt // how much of the way is left. How far the view leans from where the hand put it
// How far up it is from here to open air.
const above=(p,w)=>{let h=0;while(h<400&&tight(add(p,[0,1,0],h),w))h+=2;return h}
// How long the arm may be, and how long it would like to be with what comes next. It looks a third of a second ahead, the way the hand and the body are going, so a wall is met slowly.
const SOON=[[.09,.12],[.18,.35],[.32,.68]]
function length(p,yaw,tilt,dist,w,spin,v){
  const cast=(p,yaw,tilt)=>{const d=backOf(yaw,tilt),floor=d[1]<0?max(.5,(p[1]-w.low)/-d[1]):1/0,most=min(dist,floor),l=room(p,d,most,w);return {l,floor,hit:l<most-1e-6}} // looking up from below, the ground is where the arm would like to end
  const {l:n,floor,hit}=cast(p,yaw,tilt),l=hit?n:dist,past=soft((dist-OPEN)/(FREE-OPEN)),hard=l+(dist-l)*past,ground=min(hard,floor);if(dist>OVER&&past>.5)return {hard,goal:ground}
  let goal=ground;const fast=len(v);if(abs(spin[0])+abs(spin[1])>.1||fast>2)for(const [t,k] of SOON){const m=min(fast*t,12),q=cast(fast>2?add(p,v,m/fast):p,yaw+clamp(spin[0]*t,-.8,.8),clamp(tilt+clamp(spin[1]*t,-.5,.5),LOW,HIGH));if(!(fast>2&&wall(add(p,v,m/fast),w)))goal=min(goal,max(q.l+(dist-q.l)*k,dist<=LONG?min(ground,KEEP*max(1,w.size)):0))} // nearer than KEEP only for a wall that is there, not for one that may come
  return {hard,goal:max(goal,min(ground,2))}
}

// Where the camera stands before anybody has turned it: behind them, and turned aside a little when something is behind them or right before them.
// The way ahead should be open and whoever is there in the picture. Best is the least turn that gives all of that.
export function vantage(world,{dist=PLACES.shoulder}={}){
  const w=tidy(world),x=w.hero.x,face=w.hero.face,back=flat(face)>.05?heading(face):0;let best=null
  for(let k=0;k<=10;k++)for(const side of k?[-1,1]:[1]){
    const yaw=back+side*k*.12,p1=pivotOf(x,yaw,dist,w),p=add(p1,giving(p1,w)),lift=climb(p,yaw,REST_TILT,dist,w,[0,0]),l=room(p,backOf(yaw,REST_TILT-lift),dist,w)
    const open=[-.45,-.22,0,.22,.45].reduce((n,a)=>n+room(p,ahead(yaw+a,0),40,w,wall)/200,0),off=min(1,...w.foes.map(f=>abs(turn(yaw,heading(sub(f.x,x))))))
    const score=open-k*.12*.6-lift*1.5-3*(1-l/dist)-.8*soft((off-.35)/.3)*(w.foes.length?1:0);if(!best||score>best.score+1e-9)best={yaw,score}
  }
  return {yaw:best.yaw,tilt:REST_TILT}
}

// ------------------------------------------------------------------ one picture
// input: turn [right, up] in radians, zoom a factor (it glides there), pinch a factor (fingers, so it goes with them), one press each of centre, ahead, lock, free, face, and next, -1 or 1: the one to the left or right of whom it is locked on to. fly [right, up, forward] and fast are for the free camera.
// world: hero {x,v,face}. foes [{i,x,friend}], whoever is there. A friend is kept in the picture and never aimed at. target: who the fight means. solid(p). low, the ground. travel: the player's own hands move the body. boost: at full speed, which widens the picture a little. way: where the body travels, if not along v.
const quiet={x:[0,0,0],v:[0,0,0],face:[0,0,1]}
const tidy=w=>({foes:[],size:1,target:null,solid:()=>false,low:-1/0,aspect:1.6,calm:false,drift:true,travel:false,boost:false,way:null,...w,hero:{...quiet,...w?.hero}})
export function step(s,input={},world={},dt=0){
  dt=Number.isFinite(dt)?clamp(dt,0,.1):0;const w=tidy(world);if(!fine(w.hero.x))return s
  const swings=(s.swing??0)>0,a=!swings&&Number.isFinite(input.turn?.[0])?input.turn[0]:0,b=!swings&&Number.isFinite(input.turn?.[1])?input.turn[1]:0,pinch=input.pinch>0&&Number.isFinite(input.pinch)?input.pinch:1,zoom=(input.zoom>0&&Number.isFinite(input.zoom)?input.zoom:1)*pinch
  const turned=a!==0||b!==0;let rest=turned?0:s.rest+dt;const x=w.hero.x,v=fine(w.hero.v)?w.hero.v:[0,0,0]
  const went=s.hero?sub(x,s.hero):[0,0,0],going=!!w.way||len(went)>1e-6 // the fight may stand still, or run backwards
  let {yaw,tilt,ask,dist,pull,set,lock,on,goal,lift,reach,slip,from,place}=s,swing=max(0,(s.swing??0)-dt);yaw+=a;tilt=clamp(tilt+b,LOW,HIGH);if(turned)goal=null
  const even=near(w.calm?1e9:6,dt),wider=!turned&&w.boost&&w.travel&&going&&!w.calm&&len(v)>20?WIDE+FAST:s.wide>WIDE+FAST||!turned?WIDE:s.wide,base={...s,cut:false,rest,yaw,tilt,wide:s.wide+(wider-s.wide)*(s.wide>WIDE+FAST+1e-6||w.calm?even:near(wider>s.wide?2:3.4,dt)),lean:s.lean*(1-even)}
  if(input.free){if(s.free)return settle({...base,free:null,from:null,slip:[0,0,0],hero:null,cut:true},w,0);return {...base,free:{at:eyeOf(s,w),v:[0,0,0]}}}
  if(s.free)return {...base,free:drift(s.free,yaw,tilt,input,zoom,w,dt),hero:[...x]}
  // whom it is locked on to
  const rivals=w.foes.filter(f=>!f.friend),behind=()=>{const h=flat(v)>8?v:w.hero.face;goal={yaw:fine(h)&&flat(h)>.05?heading(h):yaw,tilt:REST_TILT}}
  if(input.lock){lock=!lock;on=null;goal=null;if(lock){on=pick(x,yaw,tilt,rivals,w.target);if(on===null){lock=false;behind()}else swing=SWING}} // nobody near: it goes behind them instead
  if(lock&&input.next){const to=beside(x,on,rivals,input.next);if(to!==null&&to!==on){on=to;rest=9;swing=SWING}}
  const held=lock?rivals.find(f=>f.i===on&&len(sub(f.x,x))<KEEPS):null,foe=lock?held??rivals.find(f=>f.i===(on===null?pick(x,yaw,tilt,rivals,w.target):inView(x,yaw,tilt,rivals,HOLD))):null;lock=!!foe;on=foe?foe.i:null;if(!foe)swing=0 // gone: somebody else in the picture, or it lets go
  const mean=rivals.find(f=>f.i===w.target)??nearest(x,rivals),toward=o=>{const d=sub(o.x,x),l=flat(d);const e=atan2(d[1],max(l,1)),steep=soft((abs(e)-.55)/.5);return {yaw:l>1?heading(d):yaw,tilt:clamp(e*(.8+.2*steep)+REST_TILT*.7*(1-steep),max(LOW,-1.35),min(HIGH,1.35))}}
  if(input.centre){behind();ask=place;set=false}
  if(input.ahead){const h=fine(w.way)?w.way:v;if(flat(h)>.05)goal={yaw:heading(h),tilt:REST_TILT}} // where they are going, and nothing about how far away
  if(input.face&&mean)goal=toward(mean)
  if(foe){ // the hand first, then the one it is locked on to
    const g=toward(foe),k=swing>0?1:soft((rest-.25)/.45),r=near((swing>0?(w.calm?4:15):w.calm?3:6.5)*k,dt),most=(swing>0?(w.calm?4:15):w.calm?1.6:4.5)*dt;yaw+=clamp(turn(yaw,g.yaw)*r,-most,most);tilt+=clamp((g.tilt-tilt)*r,-most,most)
  }else if(goal){const r=near(w.calm?5:9,dt);yaw+=turn(yaw,goal.yaw)*r;tilt+=(goal.tilt-tilt)*r;if(abs(turn(yaw,goal.yaw))<.004&&abs(tilt-goal.tilt)<.004)goal=null}
  else if(w.drift&&w.travel&&going&&rest>WAITS){ // behind them, while they go somewhere. Flying towards the lens leaves it alone.
    const go=fine(w.way)?w.way:v,speed=flat(go),k=BEHIND*soft((speed-9)/45)*soft((rest-WAITS)/1.5)*(1-soft((dist-40)/60));if(k>0){yaw+=sin(turn(yaw,heading(go)))*k*dt;const up=clamp(asin(clamp(go[1]/max(len(go),1e-6),-1,1))*.35,-.35,.35);tilt+=(REST_TILT+up-tilt)*near(k*.5,dt)}
  }
  // how long the arm is
  if(zoom!==1){if(pull!==1&&!set){ask=clamp(ask*pull,CLOSE,FAR);pull=1}ask=clamp(ask*zoom,CLOSE,FAR);set=true}
  const want=set?1:crowd(x,yaw,tilt,ask,w);if(rest>.6||set)pull+=(want-pull)*near(want>pull?1.5:.5,dt)
  const target=min(FAR,ask*pull*(w.room>1?min(w.room,2):1)*w.size),whole=s.reach>=s.dist-1e-3;dist=clamp(dist*pinch,min(dist,target),max(dist,target));dist=exp(log(dist)+(log(target)-log(dist))*near(11,dt));if(abs(dist-target)<1e-4)dist=target
  // A body that is somewhere else at once: the lens keeps its place, and comes after it.
  const jump=s.hero?[sub(went,v.map(q=>q*dt)),sub(went,s.went)].reduce((m,q)=>len(q)<len(m)?q:m):[0,0,0],far=len(jump); // at once means: neither by their speed nor as they went a picture ago
  const own=s.own&&far<=4?s.own.map((q,k)=>q+(v[k]-q)*near(TOW.quick,dt)):[...v],aim_=w.calm||s.arm===null?[0,0,0]:towOf(sub(v,own),yaw,tilt,dist,len(own)),tow=s.tow&&!w.calm?s.tow.map((q,k)=>q+(aim_[k]-q)*near(TOW.gives,dt)):aim_;if(s.tow)slip=sub(slip,s.tow)
  slip=slip.map(q=>q*exp(-(w.calm?14:8)*dt));if(far>4+len(v)*dt+1.5*len(s.went))slip=add(slip,jump,-min(1,60/far))
  const lag=w.calm?[0,0,0]:v.map(q=>-q*min(.02,1.1/max(len(v),1e-6)));slip=s.arm===null||far>4?slip:slip.map((q,k)=>q+(lag[k]-q)*near(1.5,dt))
  // From far away the lens follows their course and not every dart. They move in the picture instead of the city, and stay in it.
  const slack=.7*soft((dist-40)/160);if(slack>.01&&s.arm&&s.hero){const d=sub(x,s.hero),most=dist*.24;slip=s.slip.map((q,k)=>(q-d[k])*exp(-dt/slack));const l=len(slip);if(l>most)slip=slip.map(q=>q*most/l)}
  slip=add(slip,tow)
  const spin=dt>0?[(yaw-s.yaw)/dt,(tilt-s.tilt)/dt].map((q,k)=>s.spin[k]+(q-s.spin[k])*near(18,dt)):s.spin
  return settle({...base,swing,hand:hypot(yaw-s.yaw,tilt-s.tilt)*dist+abs(dist-s.dist)+len(sub(slip,s.slip)),yaw,tilt,spin,ask,dist,pull,set,lock,on,goal,lift,reach,slip,tow,own,from,place,went,pace:dt>0?min(len(went),len(s.went))/dt:0,hero:[...x]},w,dt,whole)
}
// Where that leaves the lens, with the walls and the ground asked.
function settle(s,w,dt,whole=false){
  const v=fine(w.hero.v)?w.hero.v:[0,0,0]
  const x=w.hero.x,shoulder=pivotOf(x,s.yaw,s.dist,w),by=o=>{const p=add(shoulder,o);return wall(p,w)?shoulder:p},short=min(s.dist,KEEP*max(1,w.size)),arms=(p,l)=>room(p,backOf(s.yaw,s.tilt-l),short,w)
  let to=giving(shoulder,w),up=climb(by(to),s.yaw,s.tilt,s.dist,w,s.spin,v)
  if(s.dist<=LONG&&arms(by(to),up)<short-.1){const mid=pivotOf(x,s.yaw,s.dist,w,0),o=add(sub(mid,shoulder),giving(mid,w)),l=climb(by(o),s.yaw,s.tilt,s.dist,w,s.spin,v);if(arms(by(o),l)>arms(by(to),up)+1){to=o;up=l}} // no room over the shoulder: then right over the head
  let aside=dt>0?s.aside.map((q,k)=>q+(to[k]-q)*near(10,dt)):to,p=by(aside),lift=up>s.lift?s.lift+(up-s.lift)*near(s.dist>LONG?9:6,dt||1):s.lift+(up-s.lift)*near(s.dist>LONG?1.6:4,dt||1),{hard,goal}=length(p,s.yaw,s.tilt-lift,s.dist,w,s.spin,v)
  // Something is in the way between here and the height that is free: it goes there in one swing on a whole arm, and does not come down into their hair for it.
  const swing=dt>0&&s.dist<=LONG&&!!s.arm&&hard<short*.998&&arms(by(to),up)>=short-1e-6;if(swing){const o=by(to);let l=min(lift,up),h=l;while(h<up&&arms(o,h)<short-1e-6){l=h;h+=.03}h=min(h,up);for(let k=0;k<5;k++){const m=(l+h)/2;if(arms(o,m)<short-1e-6)l=m;else h=m}lift=h;aside=to;p=o;({hard,goal}=length(p,s.yaw,s.tilt-lift,s.dist,w,s.spin,v))}
  if(s.dist>LONG&&hard<need(s.dist)*.98&&tight(add(p,backOf(s.yaw,s.tilt-lift),min(s.reach,s.dist)),w)){lift=max(lift,up);({hard,goal}=length(p,s.yaw,s.tilt-lift,s.dist,w,s.spin,v))} // no time to be gentle: it would be inside a tower
  let reach=dt>0&&!swing?s.reach+(goal-s.reach)*near(goal<s.reach?15:s.dist>LONG?9:6,dt):goal;reach=whole&&goal>=s.dist-1e-3?s.dist:min(reach,s.dist) // nothing in the way: the arm is as long as they asked
  const back=backOf(s.yaw,clamp(s.tilt-lift,-STEEP,HIGH));const at=r=>{const q=add(p,back,r);if(q[1]<w.low)q[1]=w.low;return q} // it lies on the ground and slides, until the arm is short enough
  if(reach>hard){let r=reach;while(r>hard&&tight(at(r),w))r-=.4;reach=max(r,hard)}
  let slip=s.slip,arm=at(reach),hop=0;if(s.dist>OPEN*.8){ // out past the first roofs the far end of the arm stands over the town, so it goes over whatever is under it
    const k=soft((s.dist-OPEN*.8)/(OPEN*.2)),full=above(arm,w),r=right(s.yaw),want=k*max(full,...[[14,.8],[-14,.8],[28,.4],[-28,.4]].map(([m,q])=>q*above(add(arm,r,m),w)),...[-14,14].map(m=>.8*above(add(arm,ahead(s.yaw,0),m),w)))
    hop=dt>0?s.hop+(want-s.hop)*near(want>s.hop?8:1.6,dt):want;if(hop<full&&tight(add(arm,[0,1,0],hop),w))hop=full;arm=add(arm,[0,1,0],hop)
  }
  if(s.from){slip=sub(s.from,arm);if(len(slip)>60||w.calm)slip=[0,0,0]}
  if(!s.from&&dt>0)slip=inFrame(slip,sub(arm,x),s.pace??0)
  let eye=add(arm,slip);if(tight(eye,w)){let k=1;while(k>0&&tight(eye=add(arm,slip,k),w))k-=.05;if(k<=0)eye=arm}
  if(s.dist<=LONG&&wall(eye,w)&&!wall(p,w)){const d=sub(eye,p);let k=1;while(k>0&&wall(add(p,d,k),w))k-=.1;eye=add(p,d,max(0,k))} // the corner of a house, by a finger's width
  // Between two pictures the place it belongs in may be somewhere else: over a wall, or on the near side of one. Then it goes there, and the view turns with it, instead of being there. So it does when they go under or come up, and it may be somewhere else for that.
  const at_=sub(eye,x),out={...s,floor:w.low,lift,aside,hop,reach,slip,from:null,stand:at_,nod:nodOf({...s,lift,hop})};let glide=s.glide&&s.glide.t+dt<GLIDE?{...s.glide,t:s.glide.t+dt}:null
  if(dt>0&&s.arm&&s.stand&&!s.from&&!w.calm&&s.dist<=LONG&&!inside(x,w)){if(len(sub(s.stand,at_))>(s.floor===w.low?1.5:.3)+1.2*(s.hand??0))glide={off:sub(s.arm,at_),nod:s.nod+(s.glide?s.glide.nod*still(s.glide):0)-out.nod,t:dt/2}}else glide=null
  const arm_=glide?add(at_,glide.off,still(glide)):at_;if(glide)arm_[1]=max(arm_[1],w.low-x[1])
  return {...out,glide,cut:s.cut||!!s.from&&len(slip)===0&&len(sub(s.from,arm))>1,arm:arm_}
}
const nearest=(x,foes)=>foes.reduce((m,f)=>{const l=len(sub(f.x,x));return !m||l<m.l?{f,l}:m},null)?.f??null
// Who is nearest to the middle of the view, within most metres.
function inView(x,yaw,tilt,foes,most){
  const way=ahead(yaw,clamp(tilt-REST_TILT,-1.5,1.5));let best=null
  for(const f of foes){const d=sub(f.x,x),l=len(d),off=l>1e-6?Math.acos(clamp(dot(d,way)/l,-1,1)):0,wide=CONE+.5*max(0,1-l/40);if(l<most&&off<wide){const n=off+l/600;if(!best||n<best.n)best={n,i:f.i}}}
  return best?best.i:null
}
// Whom a lock takes: the one they look at, then the one the fight means, then the nearest. Null when nobody is near.
function pick(x,yaw,tilt,foes,target){
  const by=foes.filter(f=>len(sub(f.x,x))<HOLD),close=inView(x,yaw,tilt,by,HOLD)??by.find(f=>f.i===target)?.i??nearest(x,by)?.i;if(close!==undefined&&close!==null)return close
  const out=foes.filter(f=>len(sub(f.x,x))<KEEPS);return out.find(f=>f.i===target)?.i??inView(x,yaw,tilt,out,KEEPS)??nearest(x,out)?.i??null
}
// The next one round the body, to the right or to the left. It comes round to everybody.
function beside(x,on,foes,side){
  const from=foes.find(f=>f.i===on);if(!from)return null;const h=heading(sub(from.x,x));let best=null
  for(const f of foes){if(f.i===on||len(sub(f.x,x))>=HOLD)continue;const t=((turn(h,heading(sub(f.x,x)))*Math.sign(side))%(2*PI)+2*PI)%(2*PI);if(!best||t<best.t)best={t,i:f.i}}
  return best?best.i:null
}
// Two or more near: how many times longer the arm has to be for all of them to be in the picture. It never turns for them.
function crowd(x,yaw,tilt,dist,w){
  const by=w.foes.map(f=>({d:sub(f.x,x)})).map(q=>({...q,l:len(q.d)})).filter(q=>q.l<GROUP);if(by.length<2)return 1
  const f=ahead(yaw,tilt),r=right(yaw),u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]],ty=tan((58+26*WIDE)*PI/360)*(w.aspect<1.15?min(1.75,1.15/w.aspect):1),tx=ty*w.aspect
  const far=max(...by.map(({d,l})=>{const z=dot(d,f),n=max(abs(dot(d,r))/(tx*.84),abs(dot(d,u))/(ty*.7))-z;return dist+(max(dist,n+2)-dist)*(1-soft((l-GROUP*.7)/(GROUP*.3)))}))
  return clamp(far/dist,1,max(1,min(MOST*2,60/dist)))
}
// The free camera is a small ball that flies. It slides along what it meets.
function drift(c,yaw,tilt,input,zoom,w,dt){
  const f=ahead(yaw,tilt),r=right(yaw),fly=fine(input.fly)?input.fly.map(v=>clamp(v,-1,1)):[0,0,0],want=add(add(f.map(v=>v*fly[2]),r,fly[0]),[0,1,0],fly[1]),l=len(want),top=FLY*(input.fast?RUSH:1)
  const goal=l>1e-6?want.map(v=>v/max(1,l)*top):[0,0,0],v=c.v.map((q,k)=>q+(goal[k]-q)*near(l>1e-6?6:9,dt)),slow=len(v)<.02&&l<1e-6?[0,0,0]:v
  const move=add(slow.map(q=>q*dt),f,-log(zoom)*22),n=max(1,ceil(len(move)/.7));let at=[...c.at],out=[...slow]
  for(let i=0;i<n;i++)for(const k of [0,1,2]){const p=[...at];p[k]+=move[k]/n;const lim=k===1?ROOF:EDGE;p[k]=clamp(p[k],k===1?max(-1e9,w.low):-lim,lim);if(!tight(p,w)||tight(at,w))at=p;else out[k]=0}
  return {at,v:out}
}

// ------------------------------------------------------------------ what comes of it
export const eyeOf=(s,world)=>s.free?s.free.at:add(tidy(world).hero.x,s.arm??[0,2,0])
// The picture's own words for where the lens stands (voyage.mjs, lens).
export function shotOf(s,world){
  const eye=eyeOf(s,world),dist=s.free?1:max(1,s.reach),bare=clamp(s.tilt-s.lift,-STEEP,HIGH),tilt=s.free?s.tilt:s.hop>0?-atan2(s.hop-sin(bare)*dist,cos(bare)*dist):min(s.tilt+nodOf(s)+(s.glide?s.glide.nod*still(s.glide):0),HIGH),f=ahead(s.yaw,tilt)
  return {x:[0,1,2].map(k=>eye[k]+f[k]*dist-(k===1?dist*.1:0)),yaw:s.yaw,tilt,lean:s.lean,dist,wide:s.wide,side:0,...(s.cut?{cut:true}:null),why:s.free?'free':'hand'}
}
// Whom a move means, or where it goes when it means nobody.
export function aimOf(s,x,all){
  const foes=all.filter(f=>!f.friend)
  if(s.lock&&foes.some(f=>f.i===s.on))return {target:s.on,aim:null}
  const seen=inView(x,s.yaw,s.tilt,foes,SIGHT);if(seen!==null)return {target:seen,aim:null}
  const by=nearest(x,foes);return by&&len(sub(by.x,x))<REACHES?{target:by.i,aim:null}:{target:null,aim:ahead(s.yaw,clamp(s.tilt-REST_TILT,-1.5,1.5))}
}
// Forward is where you look: looking well up or well down, the forward key climbs or falls too. Near the resting height it stays level.
export const rise=(tilt,forward)=>{const t=tilt-REST_TILT,k=soft((abs(t)-.28)/.45);return forward*sin(t)*k||0}

// What fighters do with light, drawn. Each function is handed plain numbers from the law
// and lays light through a pen. It decides nothing, keeps nothing and never makes a number
// up: brightness is watts, size is metres, and the beat is the law's own beat.
//
// pen: {glow(a,b,wide,kind,r,g,b,thick), cube(...), shell(at,size,colour,strength),
//       sheet({at,axis,lean,wide,open,fold,light,one,two}): where two beams meet (sheet.mjs),
//       lamp(at,power,colour), ring(at,radius,strength), bend(at,size,strength,own)}: own when a body stands in the well it holds
// glow kinds: 0 soft light, 1 beam, 2 smoke, 3 ring, 4 strut, 7 streak, 8 solid light (a little under 8: narrower at a; a little over: narrower at b), 9 saber, 10 steam.
import {drawFront as drawTakeover} from './clash/takeover.light.mjs'
import {flows,LEAN,POWER} from './awaken.bend.mjs'
import {flower,way,FOLD,HELD} from './sheet.mjs'
import {caught} from './bloom.mjs'
import {thick} from './grown.mjs'
import {veil} from './steam.mjs'
import {smokeThin} from './clearview.law.mjs'
import {drawSparks} from './ray.light.mjs'
import {ofThrown,ofLine,tailOf,barsOf} from './one-width/one-width.mjs'
const {hypot,min,max,sin,cos,sqrt,exp,log,PI,floor,abs}=Math
const CLOSE=16 // metres from the lens, inside of which a lamp counts for less
export const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],len=a=>hypot(a[0],a[1],a[2])
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=len(a);return l>1e-9?a.map(v=>v/l):[0,1,0]},mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t)
const lit=(c,k)=>[c[0]*k,c[1]*k,c[2]*k],clamp=(x,a=0,b=1)=>max(a,min(b,x))
// Three directions that cover a ball evenly, however many you ask for.
export const around=(i,n)=>{const y=1-2*(i+.5)/n,r=sqrt(max(0,1-y*y)),a=i*2.399963;return [cos(a)*r,y,sin(a)*r]}

// Rule: hot things glow by their heat. Red at 1,000 kelvin, white near 6,000, blue beyond.
// A short fit of the black body curve, brightest channel at 1.
export function heatColour(kelvin){
  const t=(kelvin>800?min(kelvin,30000):800)/100,r=t<=66?1:clamp(1.293*Math.pow((t-60),-.1332)),g=t<=66?clamp(.3901*log(t)-.6318):clamp(1.1299*Math.pow((t-60),-.0755)),b=t>=66?1:t<=19?0:clamp(.5432*log(t-10)-1.1963)
  return [r,g,b]
}

// Light gathering in two hands before a beam leaves. age and whole are seconds.
// Rule: it comes in out of the air from all round the body, faster the nearer it is, and it all ends between the hands. Mass: how each stream bends on its way in.
export function drawDraw(pen,{at,face,age,whole,hue,calm=false,time=0}){
  const k=whole>0?clamp(age/whole):1,p=add(at,face,1.5),n=calm?6:16
  for(let i=0;i<n;i++){const d=around(i,n),side=unit(cross(d,face)),u=(k*1.15+(i*.618)%1*.55)-.35,P=v=>{const t=clamp(v),r=9*(1-t*t);return add(add(p,d,r),side,2.6*sin(t*PI)*(1-t))};if(u<=0||u>=1.12)continue
    pen.glow(P(u-.16),P(u),.16+.10*k,7,...lit(hue,3.2*sin(PI*clamp(u))))}
  pen.glow(p,p,2.8+2.2*k,0,...lit(hue,.35+.75*k));pen.glow(p,p,.35+1.05*k*k,8,...lit(hue,.9+1.2*k),clamp(k*2)) // a small round light that is there, and grows
  pen.glow(at,at,3.4,0,...lit(hue,.30*k)) // and it lies on whoever holds it
  pen.lamp(p,420*k*k,hue)
}

// A seam: the beams that feed it, the sheet of light they leave in, and the way out if there is one.
// tint(id) gives a fighter's own light. Brightness follows the law's watts and joules.
// Rule: one clean bar of its own colour each. What they carry goes out in the sheet, and the sheet leans over whoever is losing (sheet.mjs).
// after: seconds since it ended, as the eye counts them. body(id): where that fighter is now, so that it can shut round them. palm(id): where the hand is in the picture.
// Where a beam begins. Rule: at the palm that makes it, as it is drawn: hand-wide there, whole a few steps out, and nothing solid behind the hand.
// The law counts from the middle of the body, so the light bends from the palm onto the law's line within OUT metres.
const OUT=14,PALM=.4,STEPS=[.4,.6,.9,1.4,2.2,3.4,5,7.5,10.5,OUT]
export function stem(points,dir,palm,{wide,clear=0,least=-1.5}){
  const at=[0];for(let i=1;i<points.length;i++)at[i]=at[i-1]+len(sub(points[i],points[i-1]))
  const on=t=>{if(t<=0||points.length<2)return add(points[0],dir,t);let i=1;while(i<points.length-1&&at[i]<t)i++;const g=at[i]-at[i-1];return g>0?mix(points[i-1],points[i],clamp((t-at[i-1])/g)):points[i]}
  let t0=clear,off=[0,0,0]
  if(palm?.every(Number.isFinite)){const t=dot(sub(palm,points[0]),dir),o=sub(palm,on(t));if(t>least&&t<8&&len(o)<6){t0=t;off=o}} // a hand that is behind him, or somewhere else altogether, is not the one that throws
  const long=max(.1,at[at.length-1]-t0),size=s=>min(s+.05,wide) // as fast as a round end lets it, and then one width (one-width.mjs)
  const s=long<.8?[long*.5,long]:[...STEPS.filter(v=>v<long-.3),...at.map(v=>v-t0).filter(v=>v>OUT+.5&&v<long-.3),long]
  return {from:add(on(t0),off),long,at:s.map(v=>({s:v,x:add(on(t0+v),off,Math.pow((1-min(1,v/OUT)),2)),w:size(v)}))}
}
// The bars of a stem, near to far, each opening into the next: `narrow` is the part of the far width the near end has.
export const lay=(pen,at,colour,thick,scale=1)=>{for(let i=1;i<at.length;i++){const a=at[i-1],b=at[i];if(len(sub(b.x,a.x))>=.02)pen.glow(a.x,b.x,b.w*scale,a.w<b.w-1e-9?8-(1-max(.02,a.w/b.w))/2:8,...colour,thick)}}
const PALE=[1.5,1.5,1.5]
export function drawSeam(pen,q,{eye=null,tint,calm=false,time=0,close=1,after=q.gone,body:where=()=>null,palm=()=>null}){
  const fade=q.gone?max(0,1-after/1.3):1,body=mix([1,1,1],heatColour(q.kelvin),.75),wide=max(.6,q.width),shake=calm?0:q.warning
  if(q.gone&&q.fight?.front&&q.over?.how==='fade')return
  if(q.fight?.front&&(!q.gone||q.fight.front.tail)){
    drawTakeover(pen,q,{palm,body:where,tint,calm,stem,lay})
    if(!q.gone&&q.fight.front.disc<.001)return
  }
  else if(!q.gone)for(const l of pen.pressed?.(q)??q.lines){
    const hue=mix(tint(l.id),[2.6,2.3,2],clamp(l.heat)*.35),k=clamp(l.power/1.4e7,.15,1.6),n=l.points.length,m=min(1,k),w=ofLine((.6+.9*k)*(l.k??1),len(sub(q.at,l.points[0]))) // a whole beam is as thick as a thrown one, a tired one goes thin
    const h=l.points[0],next=l.points[1]??q.at,d=unit(sub(next,h)),out=stem(n>1?l.points:[h,q.at],d,palm(l.id),{wide:w,clear:1.7,least:.5}),p=out.from
    const line=pen.light&&n<=2,way=unit(sub(q.at,p)),long=len(sub(q.at,p)),thick=(.6+.9*k)*(l.k??1),r=ofLine(thick,long)
    if(line&&long>.3){pen.light({kind:k>.75?'full':'held',from:p,dir:way,a:0,b:long,w:thick,r,ends:5,hue,k:min(1,.55+.5*m),open:min(1,.62/thick),head:false});drawSparks(pen,{from:p,dir:way,a:1,b:long,w:r,hue,time:calm?0:time,n:calm?4:12,k:m})}else{
    const soft=out.at.filter((v,i,all)=>v.s>=3&&(i===all.length-1||(all.length-1-i)%2===0));for(let i=1;i<soft.length;i++)pen.glow(soft[i-1].x,soft[i].x,soft[i-1].w*1.9,0,...lit(hue,.22*m)) // the light around it first, so the beam itself stands in front
    lay(pen,out.at,lit(hue,.7*m+.5),1)} // more power is more beam, not more glare
    pen.glow(p,p,1.7,0,...lit(hue,.8*m+.4));pen.lamp(p,240*m,tint(l.id)) // the light it lays on the hand
    // The cue: a ring that closes onto the hands. When it touches them, push.
    if(l.cue>.02)pen.glow(p,p,.4+.9*(1-l.cue),3,...lit(hue,.3+1.1*l.cue))
    // Hands that are burning say so before they let go.
    if(l.heat>.55){const b=(l.heat-.55)/.45;pen.glow(p,p,1.6+1.6*b,0,3*b,1.1*b,.3*b)}
  }
  if(pen.meet?.(q,{pen,eye,tint,calm,time,after,body:where}))return // the disc between them, and the blast (meeting.light.mjs)
  const disc=q.gone?1:q.fight?.front?.disc??1
  const p=q.gone?q.at:add(q.at,[sin(time*83)*.10*shake,sin(time*97)*.10*shake,sin(time*71)*.10*shake]),f=flower(q,{after,body:where}),feed=max(.9,...q.lines.map(l=>ofLine((.6+.9*clamp(l.power/1.4e7,.15,1.6))*(l.k??1),1e3))),room=min(...q.lines.map(l=>len(sub(where(l.id)??l.points[0],q.at)))),core=max(.5,min(feed*(.7+.36*q.glow),room*.22)),bright=(.5+2.6*q.glow)*fade*disc
  if(f){
    const one=tint(f.one),two=tint(f.two)
    pen.sheet?.({at:f.fold?f.at:p,axis:f.axis,lean:f.lean,wide:feed*.9,open:f.open*disc,fold:f.fold,light:f.light*disc*(calm?.7:1),one,two})
    if(!f.fold){pen.glow(p,p,core*2.5,0,...lit(mix(body,PALE,.5),.7*bright));pen.glow(p,p,core,8,...lit(PALE,(1.1+.9*q.glow)*disc),1)} // the place itself: a hard white heart, as large as what feeds it, and never so large that a fighter is inside it
    // It lights what is near: the ground and the walls under its rim, and hardest whoever it leans over.
    const z=f.axis,x=unit(cross(z,abs(z[1])<.9?[0,1,0]:[1,0,0])),y=cross(z,x),far=f.open*.55,[on,off]=way({lean:f.lean,wide:feed,open:f.open,fold:f.fold},far)
    for(let i=0;i<3;i++){const a=(i+.75)/3*2*PI,o=add(add(p,z,on),x.map((v,j)=>v*cos(a)+y[j]*sin(a)),off);pen.lamp(o,(150+350*q.glow)*f.light*fade*disc,i%2?one:two)}
    if(!f.fold&&!calm)for(let i=0;i<2;i++){const u=(time*.55+i/2)%1;pen.ring?.(p,max(2,p[1])+4+u*52,.62*f.light*sin(PI*u))} // and the water under it is driven outward
    const hurt=where(f.loser);if(hurt&&f.law){const got=caught(f.law,p,hurt,2.2)/max(1,f.law.power);pen.glow(hurt,hurt,3.2+3*got,0,...lit(f.loser===f.two?one:two,.25*abs(f.lean)+1.6*got))}
  }else if(!q.gone)pen.glow(p,p,wide*1.4,0,...lit(body,1.6*bright)) // one side only: a ball that is going out
  else if(after>HELD)pen.glow(p,p,wide*(1+4*(1-fade)),0,...lit(body,.9*bright*fade)) // what is left of it drifts, and goes out
  pen.lamp(p,(300+950*q.glow)*fade*disc*(q.gone&&after>FOLD&&after<HELD?.15:1),lit(body,1.4))
  if(q.gone){if(q.over?.how==='away'&&q.over.way)pillar(pen,p,q.over.way,wide,body,fade);return}
  if(q.together&&q.warp>.05)pen.bend(p,wide*1.4,.5*q.warp) // only when they stop fighting over it. A push against each other is a flower, and a bent patch of sky in front of it is a black hole in the picture
  if(q.way&&(q.together||q.vent>.02))pillar(pen,p,q.way,wide,mix(body,[1.2,1.15,.95],.5),clamp(.25+q.vent))
}
export function pillar(pen,at,way,wide,colour,k){ // the way out, when they stop fighting over it
  const d=unit(way);let a=at;for(let i=1;i<=6;i++){const b=add(at,d,i*i*9),u=1-i/7;pen.glow(a,b,wide*(.35+.10*i),1,...lit(colour,2.2*k*u+.2*k));pen.glow(a,b,wide*(1.2+.45*i),0,...lit(colour,.35*k*u));a=b}
}

// What a held charge does to the world around it, straight from aura.mjs: how far the air
// glows, which stones rose, where the bolts went, how much the light bends.
// at(id) is where the picture has that body now, door(id) how far open the way behind it is.
// Rule: every radius, brightness and bolt is the law's. Mass: the streaks and the grit.
// eye is where it is seen from. Reading: the light is all round a body, but it is drawn a step behind them, so they stand before it and their outline can be read.
// A pen may have a memory, ease(key,value): then a glow that the law puts out at once dies down in a moment, for a light that large must never just be gone.
export function drawCharge(pen,q,{at,door,tint,calm=false,time=0,eye=null}){
  const ease=pen.ease??((_,v)=>v)
  for(const b of q.bodies){
    const x=at(b.id),o=door(b.id);if(!x)continue;const p=eye?add(x,unit(sub(x,eye)),1.2):x
    const hue=tint(b.id),k=ease('bright'+b.id,b.glow.bright*(1-.6*b.hush)),R=ease('wide'+b.id,b.glow.radius)
    if(b.lens.bend>.004)pen.bend(x,R*1.15,min(1.1,b.lens.bend*18),true) // Rule: the one who holds the well stands in it, so the picture keeps them clear. Reading: the lens in the picture is 18 times as strong as the law's, so an eye can find it
    if(k>.1&&(o>.02||R>1.5)){
      pen.glow(p,p,R*1.7,0,...lit(hue,.30*k*k));pen.glow(p,p,R*.62,0,...lit(mix(hue,[1.9,1.8,1.6],.4),.75*k*k));if(o>.05)pen.glow(p,p,R*(1+.05*sin(time*q.music.pulse*2*PI)),3,...lit(hue,.7*k*o))
      pen.lamp(x,(90+900*o)*k,hue)
    }
    if(o>.02){ // light on its way in, from every side, and a thread that runs up to where it comes from
      const n=calm?8:26,far=b.glow.far;for(let i=0;i<n;i++){const d=around(i,n),u=(time*(.7+.5*((i*7)%5)/5)+i*.381)%1,r=R*.5+far*Math.pow((1-u),1.6),l=(.4+1.6*(1-u))*(1-b.hush);if(l<.05)continue;pen.glow(add(p,d,r),add(p,d,r+l),.045,4,...lit(mix(hue,[2,1.9,1.7],u),2.2*o*sin(PI*u)))}
      pen.glow(p,add(p,[0,1,0],30+190*o),.18+.5*o,1,...lit(mix(hue,[1.8,1.7,1.5],.55),.55*o*o));pen.glow(p,add(p,[0,1,0],20+70*o),1.6*o+.2,0,...lit(hue,.16*o))
    }
    if(b.hush>.05){pen.glow(p,p,1.5,0,...lit([2.2,2.1,2],1.5*b.hush));pen.glow(p,p,R*(1.02-.45*b.hush)+.3,3,...lit([1.5,1.5,1.5],b.hush))} // the held breath
  }
  for(const s of q.stones){const u=s.age*(.6+(s.size*97)%2),v=min(1,s.age*5),i=q.bodies.find(b=>b.id===s.by),hot=i?i.glow.bright:0
    if(s.mat)pen.cube(s.x[0],s.x[1],s.x[2],max(.07,s.size*2.6)*v,sin(u)*.5,sin(u*.7)*.5,cos(u)*.7,.5,s.mat,40+90*hot,(s.size*4096)&255,typeof s.by==='number'?s.by&3:3)
    else pen.glow(s.x,add(s.x,[0,.12+s.size,0]),max(.05,s.size*.8),4,.7*v,.85*v,.95*v)} // over water it is drops that rise
  for(const b of q.bolts){
    const hue=mix(tint(b.by),[2.4,2.4,2.7],.55),n=b.points.length;for(let i=1;i<n;i++){const m=b.main[i],k=b.heat*(m?1:.3);if(k<.03)continue;pen.glow(b.points[b.up[i]],b.points[i],m?.10+.10*b.heat:.05,4,...lit(hue,3.4*k));if(m&&b.done&&i%2)pen.glow(b.points[b.up[i]],b.points[i],.9,0,...lit(hue,.5*k))}
    if(b.done&&b.hit>=0&&n)pen.lamp(b.points[n-1],(120+700*q.light)*b.heat*(eye?min(1,Math.pow((len(sub(b.points[n-1],eye))/CLOSE),2)):1),hue) // Rule: where a bolt strikes right before the lens, its light on the wall there would be the whole picture. The bolt itself keeps all its light
  }
  for(const c of q.cracks){const u=c.age/1.6,k=Math.pow((1-u),2);if(!(u>=0&&u<1))continue;pen.ring(c.at,c.radius*min(1,.25+c.age*4),min(1,.25+c.radius/20)*k);if(!c.mat)continue
    const n=calm?5:9;for(let i=0;i<n;i++){const a=i/n*2*PI+c.radius,r=c.radius*min(1,c.age*5),v=[cos(a),0,sin(a)];pen.glow(add(add(c.at,v,r*.35),[0,.12,0]),add(add(c.at,[cos(a+.12),0,sin(a+.12)],r),[0,.12,0]),.06,4,1.6*k,1.2*k,.8*k)}}
}

// Two threads that wind about each other from a to b. When the two hums agree they lie together.
function strands(pen,a,b,ca,cb,{apart=.4,bright=1,wide=.05,n=12,turns=2,flow=0,soft=0}){
  const d=sub(b,a),l=len(d);if(l<.5||bright<.02)return
  const w=unit(d),u=unit(cross(w,Math.abs(w[1])>.9?[1,0,0]:[0,1,0])),v=cross(w,u),P=(t,s)=>{const q=t*turns*2*PI+flow+s*PI,r=apart*sin(PI*t);return add(add(add(a,d,t),u,cos(q)*r),v,sin(q)*r)}
  for(const [s,c] of [[0,ca],[1,cb]]){let p=P(0,s);for(let i=1;i<=n;i++){const q=P(i/n,s);pen.glow(p,q,wide,4,...lit(c,bright));if(soft&&i%2)pen.glow(p,q,wide*7,0,...lit(c,bright*soft));p=q}}
}
// What friends do for each other, straight from friends.mjs look().
// Rule: width is watts, size is joules, closeness is how far the two hums agree. Mass: the beads and sparks.
export function drawFriends(pen,q,{at,tint,calm=false,time=0}){
  const warm=[2.5,1.75,.95],white=[2,1.9,1.65],n=calm?5:12
  for(const t of q.bonds){const a=at(t.a),b=at(t.b);if(!a||!b||t.r<.12)continue;const l=len(sub(b,a));if(l>240)continue;strands(pen,a,b,tint(t.a),tint(t.b),{apart:.1+1.5*(1-t.r),bright:.9*t.r*t.r*(1-l/260),n,turns:max(1,l/18),flow:calm?0:time*2.2})}
  for(const g of q.gives){
    const a=at(g.from),to=q.calls.find(c=>c.by===g.to)?.at??at(g.to);if(!a||!to)continue
    const k=clamp(g.call?.8:sqrt(max(0,g.rate)/1.4e7)),l=len(sub(to,a)),d=sub(to,a),up=min(9,l*.14),P=u=>add(add(a,d,u),[0,1,0],up*4*u*(1-u)),ca=tint(g.from),cb=tint(g.to),rough=calm?0:(1-g.r)*.8;let p=P(0)
    for(let i=1;i<=n;i++){const u=i/n,e=P(u),c=mix(ca,cb,u);pen.glow(p,e,.10+.26*k,1,...lit(c,.5+1.5*k));if(i%2)pen.glow(p,e,1.5+k,0,...lit(c,.22*k));p=e}
    for(let i=0;i<n*2;i++){const u=(time*1.15+i/(n*2))%1,o=around((i*5)%n,n),e=add(P(u),o,rough*(.3+(i%3)*.4));pen.glow(e,add(e,unit(d),.7),.13+.16*k,4,...lit(mix(mix(ca,cb,u),white,.5),1.2+2.4*k))}
    pen.lamp(a,120*k,ca);pen.lamp(to,260*k,cb)
  }
  for(const c of q.calls){ // everyone's light, over one head
    const size=.5+.9*Math.cbrt(c.joules/1e6),beat=.5+.5*cos(time/.625*2*PI),hue=mix(tint(c.by),white,.65),k=clamp(.25+c.joules/5e7),body=at(c.by)
    pen.glow(c.at,c.at,size*(1.05+.10*beat*c.r),0,...lit(hue,1.7*k+.5));pen.glow(c.at,c.at,size*.5,0,...lit(white,1.6*k+.3));pen.glow(c.at,c.at,size*3.2,0,...lit(hue,.24*k))
    pen.shell(c.at,size*1.04,mix(tint(c.by),white,.4),.3+.5*c.r*beat);pen.lamp(c.at,220+1500*k,hue)
    pen.glow(c.at,c.at,size*(1.3+1.5*(1-beat)),3,...lit(hue,(.25+.9*c.r)*beat)) // the ring that keeps the time
    if(c.joules>3e7)pen.bend(c.at,size*1.5,min(.5,c.joules/2.4e8))
    if(body)for(const s of [-1,1])pen.glow(add(body,[s*.9,2,0]),c.at,.10,4,...lit(hue,.6+k))
    for(const s of c.sparks){if(s.age<0)continue;const u=clamp(s.age/.9),e=u*u*(3-2*u),rise=min(26,len(sub(c.at,s.from))*.22),P=v=>add(mix(s.from,c.at,v),[0,1,0],rise*4*v*(1-v)),col=s.by>=0?tint(s.by):warm;pen.glow(P(e),P(max(0,e-.07)),s.by>=0?.3:.17,4,...lit(col,2.4));pen.glow(P(e),P(e),s.by>=0?1.6:.9,0,...lit(col,.5))}
  }
  for(const j of q.joined){const p=at(j.by);if(!p)continue;const a=tint(j.by),b=tint(j.with),fresh=max(0,1-j.age/.6),m=mix(a,b,.5)
    pen.glow(p,p,3.6+3*fresh,0,...lit(m,.32+1.2*fresh));pen.lamp(p,190+700*fresh,m)
    for(let i=0;i<(calm?4:10);i++){const u=time*(2.1+.5*j.r)+i*(2*PI/(calm?4:10)),h=1.9*sin(u*.5+i),r=2.3+.35*sin(u*1.3+i*2),P=[p[0]+cos(u)*r,p[1]+h,p[2]+sin(u)*r],Q=[p[0]+cos(u-.4)*r,p[1]+1.9*sin((u-.4)*.5+i),p[2]+sin(u-.4)*r];pen.glow(P,Q,.13,4,...lit(i%2?a:b,2.6))}}
  for(const w of q.wishes){const a=at(w.by),b=at(w.to);if(!a||!b)continue;const k=clamp((w.until-(q.now??w.until-1))/1.6,.25,1),hue=w.act==='pact'?[2,.15,.25]:tint(w.by),l=len(sub(b,a));pen.glow(a,a,2.6+.3*sin(time*9),3,...lit(hue,1.3*k))
    for(let i=0;i<(calm?4:9);i++){const u=((calm?0:time*.9)+i/9)%1;pen.glow(mix(a,b,u),mix(a,b,min(1,u+.9/max(1,l))),.09,4,...lit(hue,2*k*sin(PI*u)))}}
  for(const m of q.motes){const k=clamp(1.4-m.age/14)*(.8+.2*sin(time*6+m.x[0])),s=.25+.45*sqrt(m.joules/4e6),c=mix(tint(+String(m.of).slice(1)||0),white,.4);pen.glow(m.x,m.x,s,0,...lit(c,2.6*k));pen.glow(m.x,m.x,s*3.4,0,...lit(c,.3*k));pen.glow(m.x,m.x,s*(2+.4*sin(time*4)),3,...lit(c,.5*k))}
  for(const p of q.pacts){const a=at(p.h),b=at(p.f);if(!a||!b)continue;const red=[2.1,.14,.24],k=.35+1.2*clamp(p.grip??0) // his strings, tighter the more he steers
    for(const s of [-1,0,1]){let e=add(a,[0,1.6,0]);for(let i=1;i<=n;i++){const u=i/n,g=add(add(mix(add(a,[0,1.6,0]),add(b,[s*.9,s?.4:1.8,0]),u),[0,1,0],6*(1-clamp(p.grip??0))*u*(1-u)*4),[0,0,s],.4*sin(u*PI));pen.glow(e,g,.06,4,...lit(red,k));e=g}}
    pen.glow(b,b,2.4,3,...lit(red,.6*k))}
}
// What a beam left in the air (steam.mjs), the furthest first. shine(x): the light a beam that is still burning lays on it.
export function drawSteam(pen,puffs,{eye,shine=()=>[0,0,0],air=1,thin=null}){
  for(const [d,p] of puffs.map(p=>[len(sub(p.x,eye)),p]).sort((a,b)=>b[0]-a[0])){const st=smokeThin(thin?thin(p.x[0],p.x[1],p.x[2],p.size):1),a=veil(p)*air*clamp((d-p.size)/14)*st.alpha;/* a cloud right before the lens would be the whole picture */if(a>.004)pen.glow(p.x,p.x,p.size*st.size,10+p.seed*.9,...shine(p.x),a)}
}
// A beam, by one, by two who fired as one, or by everyone who lent a light.
// Rule: a front runs down the line with the body behind it. It has one width from the palm to that front, round at both ends, it pushes the air aside, and it hides what is behind it.
// It ends by growing dark, never by growing thin (one-width.mjs).
export function drawBeam(pen,b,{tint,calm=false,time=0,palm=()=>null}){
  const k=b.done?max(0,1-b.done*2.2):1;if(k<=0)return
  const one=tint(b.by),two=Number.isInteger(b.also)?tint(b.also):null,hue=b.crowd?mix(one,[2.2,2,1.6],.7):two?mix(mix(one,two,.5),[2,2,2],.25):one,big=thick(b),a=add(b.from,b.dir,max(0,b.head-150)),z=add(b.from,b.dir,b.head)
  const wide=ofThrown(b,b.head),held=b.head<150
  const out=held?stem([b.from,z],b.dir,palm(b.by),{wide}):null
  if(pen.light){ // a quick one is a bolt with a tail, a full one keeps its whole length (ray.light.mjs)
    const full=!!b.crowd||sqrt(b.big??1)>1.12,w=(full?1.5:.95)*big*(b.how?.wide??1)*(.55+.45*k),from=out?.from??b.from,way=unit(sub(z,from)),far=len(sub(z,from)),start=max(0,far-(full?150:34*big)),r=ofThrown(b,far),a=tailOf(start+(b.done??0)*420,far,r)
    pen.light({kind:full?'full':'quick',from,dir:way,a,b:far,w,r,hue:two?one:hue,two:two??undefined,k,open:min(1,.6/w),head:!b.done});drawSparks(pen,{from,dir:way,a,b:far,w:r,hue,time:calm?0:time,n:calm?4:full?20:9,k})
    if(out&&b.head<150)pen.glow(out.from,out.from,1.3,0,...lit(hue,.9*k*exp(-b.head/60)))
  }else{ // from plain bars: out of the palm, one width, a round end that touches the front
  const way=out?unit(sub(z,out.from)):b.dir,at=out?barsOf(len(sub(z,out.from)),wide).map(v=>({...v,x:add(out.from,way,v.s)})):null,tip=at?.at(-1).x??add(z,b.dir,-wide)
  pen.glow(at?.[1].x??a,tip,2.2*wide,0,...lit(hue,.42*k))
  if(two&&b.head>4){const r=unit(cross(b.dir,abs(b.dir[1])<.9?[0,1,0]:[1,0,0])),u=cross(r,b.dir),apart=(.55+1.5*(1-(b.r??1)))*wide,t=calm?0:time*3,o=add(r.map(v=>v*cos(t)),u,sin(t)) // each in their own colour, closer the better they are in tune
    const near=at?.slice(0,2)??[],m=near.at(-1)
    for(const s of [1,-1]){const c=lit(s>0?one:two,1.1);lay(pen,near.map(v=>({x:add(v.x,o,s*apart*(v.w/m.w)),w:v.w})),c,k,.8);pen.glow(add(m?.x??a,o,s*apart),add(tip,o,s*apart*.4),wide*.8,8,...c,k)} // two that open out of one place
  }else if(at)lay(pen,at,lit(hue,1.05),k)
  else pen.glow(a,tip,wide,8,...lit(hue,1.05),k)
  if(out)pen.glow(out.from,out.from,1.7,0,...lit(hue,1.1*k)) // the light it lays on the hand
  pen.glow(tip,tip,wide,8,...lit(hue,1.5),k);pen.glow(tip,tip,3.4*wide,0,...lit(hue,.8*k))} // the front: bright, and as wide as the rest
  if(b.head>6&&!b.done)pen.sheet?.({at:add(z,b.dir,wide*.7),axis:b.dir,lean:-.72,wide:wide*.7,open:(5+7*(1-Math.exp(-b.head/60)))*big,fold:0,light:calm?.35:.6,one:hue,two:hue}) // the air it throws aside
  pen.lamp(z,620*k*big,hue);if(out)pen.lamp(out.from,320*k*big,hue)
  if(b.crowd)for(let i=0;i<(calm?6:20);i++){const u=((time*2.6+i*.37)%1),p=mix(a,z,u),o=around(i,20);pen.glow(add(p,o,2.2*big),add(add(p,o,2.2*big),b.dir,4),.12,7,...lit([2.5,1.75,.95],1.6*k))}
}
// A blade of light in the hand. Rule: one round bar with a white heart, thicker and hotter the harder it is swung. Mass: the light it lays on the air and the hand around it.
// It is drawn a hand's breadth nearer the eye than the steel, so the steel never shows through.
export function drawBlade(pen,hand,tip,{hue,eye,size=1,hot=0,on=1}){
  const way=sub(tip,hand),l=len(way);if(!(l>.05)||!(on>.02))return
  const near=len(sub(eye,hand))>1e-3?unit(sub(eye,hand)):[0,0,0],a=add(add(hand,way,.09),near,.10*size),z=add(add(hand,way,.09+.89*min(1,on)),near,.10*size),wide=(.15+.02*hot)*size,k=min(1,on*4)
  pen.glow(a,z,wide*9,0,...lit(hue,(.10+.10*hot)*k));pen.glow(a,z,wide*3.6,0,...lit(hue,(.42+.30*hot)*k)) // the air round it, far and near
  pen.glow(a,z,wide,9,...lit(hue,(2.1+.5*hot)*k),1) // the light itself: white in the middle, its colour round that
  pen.lamp?.(add(a,sub(z,a),.55),(26+40*hot)*k*size,hue) // it lights whoever holds it and whatever is near
}
// The world doing its part for somebody awake (awaken.bend.mjs). q is one record: who, to whom, how hard, how long ago.
// Rule: the way it runs, its colour and its light are the record’s own. No record, no light. Mass: the braid and the beads on it.
const LAWFUL=[1.7,1.4,.8],BURST=3e4,FADE=.55 // the light of a law, which is nobody’s own; N·s of a hard push, at full light; s it is seen for
const down=['leave','spare','rise','still']   // the ground is the other end of these
export function drawBends(pen,list,{at,tint,calm=false,time=0}){
  for(const q of list){
    const a=at(q.me),b=at(q.to),fresh=1-q.age/FADE;if(!a||!(fresh>0))continue
    const once=flows.includes(q.did)||q.did==='hurl',k=min(1,sqrt(abs(q.push)/(once?BURST:LEAN/120))||sqrt(abs(q.joules)/(q.did==='mend'?2e5:POWER/120)))*min(1,2*fresh);if(!(k>.02))continue
    const hue=q.law>=0?LAWFUL:tint(q.me),n=calm?3:8,run=calm?.5:min(1,q.age/.3)
    if(down.includes(q.did)){ // between a body and the ground: up when it lets go of you, down when it takes the push
      const body=q.did==='rise'||q.did==='still'?a:b??a,foot=[body[0],0,body[2]],way=q.did==='rise'?1:-1,h=min(26,body[1])
      for(let i=0;i<n;i++){const t=i*2.4,r=1.3+.5*(i%3),u=((i/n+(calm?0:time*1.7*way))%1+1)%1,p=[body[0]+cos(t)*r,body[1]-h*(1-u),body[2]+sin(t)*r];pen.glow(p,add(p,[0,way*2.2,0]),.07+.05*k,4,...lit(hue,2.4*k*sin(PI*u)+.05*k))}
      pen.ring(foot,3+(1-fresh)*22,.5*k);if(q.did==='still')pen.glow(a,a,5+3*(1-fresh),3,...lit(hue,.7*k));continue
    }
    if(!b||q.did==='step'){pen.glow(a,a,2.6+4*(1-fresh),3,...lit(hue,1.5*k));if(b)pen.glow(b,b,6.6-4*(1-fresh),3,...lit(hue,.5*k));continue} // a second goes from their clock to yours
    const from=['stand','well','grab'].includes(q.did)?b:a,to=from===a?b:a,P=u=>mix(from,to,u)
    if(once){ // one push, seen running from one end to the other
      for(let i=0;i<n;i++){const u=run*(1-i/n*.35),o=around((i*5)%n,n);pen.glow(add(P(u),o,.5*(1-fresh)),add(P(max(0,u-.09)),o,.5*(1-fresh)),.09+.12*k,4,...lit(hue,3.4*k*(1-i/n*.7)))}
      pen.glow(P(run),P(run),1.2+2.4*k,0,...lit(hue,1.1*k));pen.lamp(P(run),500*k,hue)
    }else{strands(pen,from,to,hue,hue,{apart:.35,bright:1.1*k,wide:.045,n,turns:2,flow:calm?0:time*5});pen.glow(to,to,1.8,0,...lit(hue,.5*k))}
  }
}

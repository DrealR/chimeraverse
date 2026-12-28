// The great hand and shield have 150 joined points each. The same
// shoulder positions steer the arms, their loan lines and the hit.
import {SHAPES} from './many.mjs'
import {limits,MJ,END} from './stand.mjs'
import {groundHeightAt} from './spec.mjs'
import {paints} from './reuse.mjs'
const {PI,sin,cos,abs,min,max,sqrt,hypot,round}=Math,tau=PI*2
const pale=[.64,.95,1],rust=[1,.32,.085],hot=[1,.84,.46]
const delta=(p,q)=>[p[0]-q[0],p[1]-q[1],p[2]-q[2]]
const plus=(p,q)=>[p[0]+q[0],p[1]+q[1],p[2]+q[2]]
const lerp=(a,b,t)=>a.map((n,i)=>n+(b[i]-n)*t)
const clamp=x=>min(1,max(0,x))
const ease=x=>{const t=clamp(x);return t*t*(3-2*t)}
const distance=(a,b)=>hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export function stance(s,g,calm=false){
 const p=s.planets[g.side],at=plus(p.top,p.heartAt),shape=limits(g.done?{...g,charge:g.inJ}:g)
 const age=s.time-600*(g.day-1),left=END-age
 const step=shape.stride||1
 const since=g.by.length?s.time-g.by[0].at:0
 const fall=ease((-left-.36)/(1.42*step))
 const lift=ease(since/(1.35*step))*(1-fall),catching=ease((9-left)/6)*(1-fall)
 const height=shape.height,dir=g.heading
 const base=at[1]-p.heartAt[1]+groundHeightAt(p,p.heartAt[0],p.heartAt[2])
 const lower=(base-at[1])
 const balanced=i=>shape.roll[i]*dir>0
 const lean=shape.braced===4?0:(balanced(1)?.03:.095)*-dir
 const sway=lean+(calm?0:sin(since*PI/step)*.013*(1-catching))
 const folded=1-lift
 // Feet straddle the crystal. At full height, two raised hands cup the sky.
 const pos=(x,y,z)=>plus(at,[height*(x+y*(sway+dir*.048*catching)),
    lower+height*(y*(1-.57*folded)),height*(z+folded*y*.24)])
 const hip=pos(0,.387,-.125),neck=pos(0,.718,-.097),head=pos(0,.796,-.078)
 const limbs=[-1,1].map(arm=>{
   const near=arm===dir
   const ready=balanced(arm<0?2:3)?1:.47
   const wrist=pos(arm*(.31-.115*catching),.55+.08*ready+.25*catching*ready+(near?.04:0),.042)
   const ankle=pos(arm*.142,.033,near?.027:-.17)
   ankle[1]=p.top[1]+groundHeightAt(p,ankle[0]-p.top[0],ankle[2]-p.top[2])+height*.033
   const pace=clamp((since/step-(near?.25:.67))/.57)
   const kick=calm?0:sin(pace*PI)
   ankle[1]+=kick*height*.085
   const reach=(near?folded*.152:0)+.064*kick
   return {arm,wrist,ankle,knee:pos(arm*.127,.203,(near?.053:-.041)+reach),
     elbow:pos(arm*(.265+.015*catching),.466+.164*catching*ready,-.038),
     shoulder:pos(arm*.163,.685,-.096),root:pos(arm*.073,.38,-.125)}
 })
 const palms=lerp(limbs[0].wrist,limbs[1].wrist,.5)
 const target=plus(palms,[0,height*.10,0])
 const center=plus(at,[0,5.2,0])
 const catchAt=lerp(center,target,g.emberIn?clamp(shape.catchJ/g.emberIn):0)
 return {at,fall,hip,neck,head,limbs,height,lift,left,dir,since,shape,target,catchAt,step}
}
// Ease from the actual middle landing to the hand. The last seconds are
// readable from the ground. In the overhead view every world shares one arc.
export function path(from,to,heading,left){
 const u=clamp(left/(END-480)),x=u*u*u*(2-u)
 const p=lerp(to,from,x)
 p[1]+=sin(PI*x)*5200+u*(1-u)*65
 p[0]+=heading*u*(1-u)*217
 return p
}

// The shield is a chest with a star cut into it. Each arm ends in one
// of the Many's cupped hands. Keep the full fingers at an arm's reach.
// At range we draw the outside seams on the same points.
const hems=new Map()
function rim(form){
 if(hems.has(form))return hems.get(form)
 const links=form.holds.filter(([i,j])=>form.net.start[i+1]-form.net.start[i]<4&&
     form.net.start[j+1]-form.net.start[j]<4)
 hems.set(form,links)
 return links
}

function keeper(view,ink,s,g,pose,base,eye,tint,phone,calm,lamps){
 const {at,height:h,hip,neck,head,limbs,since,dir,left,fall,step,lift}=pose
 const near=distance(at,eye)
 if(!h||near>930||fall>=1)return
 const thick=!phone&&near<125,close=near<180
 const w=clamp(1-fall*fall),hue=tint.map(v=>v*w)
 const loc=p=>delta(p,base)
 const stroke=(a,b,diam,tone=hue,k=.72)=>ink.line(loc(a),loc(b),max(.028,diam*h),tone,k*w)
 const bead=(a,d,tone=hue,k=.9)=>ink.bead(loc(a),max(.046,d*h),tone,k*w)
 let mark=0
 function plate(p,r,mat=paints.steel,spin=0,heat=14){
   // The pilot always keeps the camera. Plates near the lens thin to lines.
   if(distance(p,eye)<max(2.3,h*r*1.75))return
   const q=loc(p)
   view.cube(...q,r*h*w,0,sin(.5*spin),0,cos(.5*spin),mat,heat,mark++*7,8)
 }
 function bone(a,b,r,mat){
   const n=close?max(2,round(distance(a,b)/(r*h)*1.09)):2
   for(let i=0;i<n;i++)plate(lerp(a,b,(i+.5)/n),r*(1-.12*i/n),mat,.22*i)
   stroke(a,b,.019)
 }
 function mesh(form,transform,ratio){
   const pts=form.points.map(transform),edge=rim(form)
   const links=thick?form.holds:edge
   for(const [i,j] of links)stroke(pts[i],pts[j],ratio,hue,thick?.44:.77)
   if(close)for(let k=0;k<pts.length;k+=thick?2:7)plate(pts[k],ratio*(thick?2.2:3),k%5?paints.steel:paints.bronze,k*.143,4)
 }
 const a=plus(hip,[0,.05*h,0]),chest=lerp(a,neck,.56)
 bone(hip,neck,.124,paints.slab)
 // A broken ring hangs above the eyes, divided once for each loan.
 plate(head,.103,paints.bronze,PI/4,10)
 const crown=plus(head,[0,h*.086,0])
 const turn=calm?0:since*.13*(1-fall)
 const rung=(a,dy=0,r=.107)=>plus(crown,[r*h*cos(a),dy*h,r*h*sin(a)])
 for(let i=0;i<g.by.length;i++){
   const b=g.by[i],a=turn+i*tau/Math.max(15,g.by.length),strut=rung(a,.004),end=rung(a,.008+.040*b.mj/12)
   const tipped=b.aim!==dir
   stroke(strut,end,.008,tipped?rust:hot,.91)
   stroke(strut,rung(a+.28,.004),.004)
   if(!calm&&since>=0&&s.time-b.at<1.45){
     const f=s.fighters[b.i],u=clamp((s.time-b.at)/1.45)
     if(f&&f.planet===g.side&&f.zone==='planet'&&distance(f.worldPos,at)<50){
       const source=plus(f.worldPos,[0,1.25,0]),flow=t=>{
         const p=lerp(source,end,t);p[1]+=sin(PI*t)*h*.14
         return loc(p)
       }
       ink.curve(t=>flow(u*t),8,.063,pale,.78*(1-u))
       ink.bead(flow(u),.17+.13*b.mj/12,hot,1)
     }
   }
 }
 if(close)mesh(SHAPES.shield,([x,y,z])=>plus(chest,[h*.060*x,h*(.061*y-.128),h*(.065*z+.069)]),.006)
 for(const side of [-1,1]){
   const eye=plus(head,[h*side*.025,h*.011,.061*h])
   stroke(eye,plus(eye,[h*.013*side,0,-.006*h]),.008,hot)
   bead(eye,.011,pale)
   plate(plus(head,[h*side*.061,.018*h,-.002*h]),.045,paints.glassEdge,PI/4,28)
   stroke(plus(head,[.056*h*side,.016*h,0]),plus(head,[.092*h*side,.104*h,-.041*h]),.011)
 }
 for(const b of limbs){
   const {arm,ankle,knee,root,wrist,elbow,shoulder}=b
   bone(root,knee,.078,paints.slab);bone(knee,ankle,.065,paints.steel)
   bone(root,hip,.087,paints.bronze)
   plate(knee,.094,paints.bronze,.7)
   plate(plus(ankle,[0,0,.043*h]),.079,paints.slab)
   bone(neck,shoulder,.084,paints.steel)
   bone(shoulder,elbow,.075,paints.slab);bone(elbow,wrist,.062,paints.steel)
   plate(shoulder,.123,paints.bronze,PI/4)
   bead(plus(shoulder,[0,.012*h,.07*h]),.019,hot)
   bead(elbow,.022);bead(wrist,.023,hot)
   if(close){
     const tip=ease((10-left)/8)*.58+lift*.16
     mesh(SHAPES['great hand'],([x,y,z])=>plus(wrist,[
       arm*h*.026*(x*cos(tip)-y*sin(tip)),h*.026*(x*sin(tip)+y*cos(tip)),h*.026*(.72*z+.15*y)]),.0047)
   }else stroke(wrist,plus(wrist,[-arm*.05*h,h*.107,0]),.033)
   // One knee rises, then the next. Dust leaves the actual foot.
   const plant=since-(arm===dir?.82:1.24)*step
   if(close&&!calm&&plant>=0&&plant<1.1){
     const t=plant/1.1
     for(let i=0;i<12;i++){
       const a=tau*i/12,r=h*(.05+.19*t)
       bead(plus(ankle,[r*cos(a),.068*h*sin(PI*t),r*sin(a)]),.009*(1-t),hot,.43*(1-t))
     }
   }
 }
 const core=plus(chest,[0,.024*h,.13*h])
 bead(core,.028,hot)
 for(let k=0;k<4;k++){
   const a=k*PI*.5
   stroke(core,plus(core,[cos(a)*h*.067,sin(a)*h*.063,-.016*h]),.007,pale,.86)
 }
 if(close)lamps.push({at:loc(core),power:68*w,color:hue})
}

// One ember per living home. The two arcs are drawn from the same Cinder
// position. The load goes to the hands or through to the crystal.
export function drawStand(view,ink,s,cam,base,lamps,calm,phone,colors){
 const watch=s.stats.day?.watch
 if(!watch)return
 const from=s.planets[2].top,loc=p=>delta(p,base)
 for(const g of watch){
   const p=s.planets[g.side],tint=colors[g.side]
   if(p.broken||!g.emberIn)continue
   const age=s.time-600*(g.day-1),left=END-age,at=plus(p.top,p.heartAt)
   if(!cam.overview&&g.foot&&distance(cam.eye,at)<360){
     const point=plus(at,g.foot)
     point[1]=p.top[1]+groundHeightAt(p,point[0]-p.top[0],point[2]-p.top[2])+.092
     const q=loc(point)
     const stroke=(i,w)=>[q[0]+w*cos(i)*g.heading,q[1],q[2]+.72*w*sin(i)]
     ink.curve(u=>stroke(tau*u,2.1),18,.062,tint,.81)
     for(let i=0;i<g.by.length;i++){
       const a=tau*i/15
       ink.line(stroke(a,1.19),stroke(a,1.24+g.by[i].mj/16),.068,tint,.88)
     }
     if(left<=-1&&left>=-4&&!calm){
       const t=(-1-left)/3
       ink.curve(u=>stroke(tau*u,2.1+t*7),26,.09,tint,.68*(1-t))
     }
   }
   if(g.done&&left< -5)continue
   const po=stance(s,g,calm)
   if(!cam.overview)keeper(view,ink,s,g,po,base,cam.eye,tint,phone,calm,lamps)
   if(g.done){
     if(!cam.overview&&!calm&&left> -1.44&&distance(cam.eye,at)<480){
       const t=-left/1.44,a=loc(po.catchAt)
       const color=g.blockedJ===g.emberIn?tint:rust
       ink.curve(u=>[a[0]+cos(tau*u)*(1+15*t),a[1]+1-t*2,a[2]+sin(tau*u)*(1+15*t)],22,.17,color,1-t)
       for(let i=0;i<13;i++){
         const theta=i*9.125
         ink.bead([a[0]+cos(theta)*t*12,a[1]+(4+i%6)*t-9*t*t,a[2]+sin(theta)*t*12],.28*(1-t),color,.69*(1-t))
       }
     }
     continue
   }
   const arc=seconds=>loc(path(from,po.catchAt,po.dir,seconds))
   const rock=arc(left),away=distance(cam.eye,plus(rock,base))
   if(cam.overview){
     ink.curve(t=>arc(left*t),phone?14:30,61,rust,.61)
     ink.bead(rock,295,hot,1.16)
     ink.curve(u=>[rock[0]+520*cos(tau*u),rock[1]+520*sin(tau*u),rock[2]],16,68,rust,1.05)
     continue
   }
   if(away>60000)continue
   const r=max(1.2,sqrt(g.emberIn/MJ)*.37,away*.005)
   ink.curve(u=>arc(left+u*min(96-left,.66+away*.00013)),phone?5:9,r*.48,rust,.64)
   ink.bead(rock,r,hot,1.35)
   if(away<360){
     // A dark core, a hot edge and swept-back scales read against both skies.
     view.cube(...rock,r*1.52,0,sin(.39),0,cos(.39),paints.bronze,28,61,8)
     for(let side of [-1,1])ink.curve(t=>{
       const a=t*tau,turn=calm?.4:.4+left*side
       return [rock[0]+cos(a)*1.32*r,rock[1]+sin(a)*1.32*r*cos(turn),rock[2]+sin(a)*1.32*r*sin(turn)]
     },14,.13*r,side>0?hot:rust,1.32)
   }
   if(away<670){
     for(let j=0;j<7;j++){
       const a=j*tau/7+(calm?0:left*1.4)
       view.cube(rock[0]+r*.85*cos(a),rock[1]+r*.55*sin(j*2.4),rock[2]+r*.85*sin(a),
         r*(j%3===0?.52:.42),sin(.5*a),0,0,cos(.5*a),paints.bronze,138,11*j,8)
     }
     lamps.push({at:rock,power:175,color:rust})
   }
 }
}

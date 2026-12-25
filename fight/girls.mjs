// The three sisters watch. They are drawn and nothing more: nobody can hit them and they hit nobody, so a fight with them is the same fight, bit for bit.
// Rule: where they wait (a roof, a street or the air, where the lens sees them), how they come down, whom each of them looks at. Mass: their finished dolls (flesh/doll.mjs).
import {arena,STEP} from './arena.mjs'
import {makePerson} from './person.mjs'
import {LIGHTS} from './flesh/kin.mjs'
export const GIRLS=Object.freeze(['chai','mei','ra'])
export const COME=1.9,HOLD=.95,DROP=.45,WAIT=1.1 // s: down from the sky, still in the air, the last hand down, and before that a breath after the door
export const STAND=2.42,SIT=1.17,GAP=2.7,HIGH=170,AWAY=58,STAY=4,CLOSE=5.5
const {min,max,hypot,sin,cos,exp,floor,PI}=Math,add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),len=v=>hypot(...v),unit=v=>{const l=len(v)||1;return v.map(x=>x/l)},flat=v=>{const l=hypot(v[0],v[2]);return l>1e-4?[v[0]/l,0,v[2]/l]:[0,0,1]},ease=t=>t*t*(3-2*t)
// The top of what stands at a place, looked for from `up` above downwards. Null when there is none, or no room for a head over it.
function top(solid,p,cell,up=14,down=30){
  let clear=0;for(let y=floor((p[1]+up)/cell);y>=floor((p[1]-down)/cell);y--){if(solid([p[0],(y+.5)*cell,p[2]])){return clear*cell>=5?(y+1)*cell:null}clear++}return null
}
const seen=(solid,eye,p)=>{const v=sub(p,eye),n=Math.ceil(len(v)/1.5);for(let k=2;k<n-1;k++)if(solid(add(eye,v,k/n)))return false;return true}
// How far a place is from the line between the fighters, seen from above.
const off=(p,folk)=>{const a=folk[0],b=folk[1]??a,d=[b[0]-a[0],b[2]-a[2]],n=d[0]*d[0]+d[1]*d[1],t=n?max(0,min(1,((p[0]-a[0])*d[0]+(p[2]-a[2])*d[1])/n)):0;return hypot(p[0]-a[0]-d[0]*t,p[2]-a[2]-d[1]*t)}
// Three places next to each other: in the picture, best a little higher than the fight, never on the line between the two and never close to either.
export function perch({focus,eye,look,solid,cell=2,folk=[focus]}){
  const F=flat(look),R=[-F[2],0,F[0]],near=(p,q)=>unit(sub(p,eye)).reduce((a,b,k)=>a+b*unit(sub(q,eye))[k],0);let best=null
  // Behind a wall, behind the back of whoever this screen follows, or in front of the other one.
  const hid=spots=>spots.filter(s=>[1.6,-1].some(h=>!seen(solid,eye,add(s.x,[0,h,0])))||near(s.x,folk[0])>.955||folk[1]&&near(s.x,folk[1])>.988).length
  for(const far of [10,13,17,22,28])for(const side of [-1.1,-.85,-.6,-.4,.4,.6,.85,1.1]){
    const to=[0,1,2].map(k=>F[k]*cos(side)+R[k]*sin(side)),mid=add(focus,to,far),row=[-to[2],0,to[0]],face=to.map(v=>-v),spots=[]
    for(const k of [-1,0,1]){let p=add(mid,row,k*GAP),y=top(solid,p,cell);if(y===null)break
      // On the edge of something high they sit, with their feet over the side. Anywhere else they stand.
      let sit=false;for(let s=.25;s<=3.5;s+=.25){const q=add(p,face,s),low=solid([q[0],y-cell*.5,q[2]]);if(low)continue;const z=add(p,face,s-.35);if(!solid([q[0],y-cell*1.5,q[2]])){p=z;sit=true}break}
      spots.push({x:[p[0],y+(sit?SIT:STAND),p[2]],y,sit})}
    if(spots.length<3)continue;const ys=spots.map(s=>s.y);if(max(...ys)-min(...ys)>cell*2)continue
    const h=hid(spots),mid2=spots[1].x,score=-Math.abs(spots[1].y-focus[1]-4)*.26-far*.2-h*9-max(0,8-off(mid2,folk))*1.3-max(0,9-min(...folk.map(p=>len(sub(p,mid2)))))*2-max(0,.89-unit(sub(mid2,eye)).reduce((a,b,k)=>a+b*look[k],0))*45+spots.filter(s=>s.sit).length*1.2
    if(!best||score>best.score)best={spots,face,score,hid:h,air:false}
  }
  if(best&&!best.hid)return best
  // Nowhere to stand where all three can be seen: then they wait in the air, beside the fight and a little over it.
  let air=null;for(const far of [12,16,21])for(const side of [.42,-.42,.62,-.62,.85,-.85,.2,-.2])for(const up of [4.5,7.5,11]){
    const to=[0,1,2].map(k=>F[k]*cos(side)+R[k]*sin(side)),row=[-to[2],0,to[0]],mid=add(add(focus,to,far),[0,up,0]),spots=[-1,0,1].map(k=>({x:add(add(mid,row,k*GAP*1.2),[0,k?0:.9,0]),y:null,sit:false}))
    const inside=spots.filter(s=>[-2,0,2].some(h=>solid(add(s.x,[0,h,0])))).length;if(inside)continue
    const h=hid(spots),score=-far*.2-up*.3-h*9-max(0,8-off(mid,folk))*1.3-max(0,.89-near(mid,add(eye,look)))*45;if(!air||score>air.score)air={spots,face:to.map(v=>-v),score,hid:h,air:true}}
  if(best&&(!air||best.hid<=air.hid&&best.hid<2))return best;if(air)return air
  const mid=add(add(focus,F,19),[0,5.5,0]);return {spots:[-1,0,1].map(k=>({x:add(add(mid,R,k*GAP*1.25+.01),[0,k?0:.9,0]),y:null,sit:false})),face:F.map(v=>-v),score:-30,hid:0,air:true}
}
export function makeGirls({full,calm=false,cell=2,kinds=GIRLS}={}){
  const law=arena({seed:3,city:'sky',fighters:kinds.map((k,i)=>({name:k,side:'s'+i}))}),s=law.s,people=kinds.map((k,i)=>makePerson(i,full,{kind:k,calm})),ways=kinds.map(()=>[]);s.pace=2 // sixty poses a second are plenty for somebody who looks on
  let phase='away',clock=0,owed=0,deep=[0,0,1],steep=.4,way=HIGH,at=null,from=null,lost=0,ring=null;const spot=kinds.map(()=>[0,0,0]),was=kinds.map(()=>null),eyes=kinds.map(()=>null),faces=kinds.map(()=>[0,0,1])
  const place=(i,time)=>{ // where each of them is now
    const to=at.spots[i],bob=at.air&&!calm?.16*sin(time*1.3+i*2.1):0
    if(phase==='come'){const t=clock,up=.55
      if(calm){const u=ease(min(1,t/1.2));return add(to.x,[0,(1-u)*7,0])}
      if(t<COME){const u=t/COME,a=i/3*2*PI+(1-u)*5.2*PI,r=25*(1-u)*(.45+.55*min(1,u*3)),mid=at.spots[1].x,home=lerp(mid,to.x,u*u*u),R=[-deep[2],0,deep[0]],h=way*(1-u);return [0,1,2].map(k=>home[k]+deep[k]*h+R[k]*r*cos(a)+(k===1?up+h*steep+r*.55*sin(a):0))}
      const d=max(0,min(1,(t-COME-HOLD)/DROP));return add(to.x,[0,up*(1-ease(d))+bob*d,0])}
    if(phase==='move'){const a=from[i],d=len(sub(to.x,a)),u=ease(max(0,min(1,(clock-i*.10)/(.7+d/70))));return add(lerp(a,to.x,u),[0,sin(u*PI)*(2+d*.10),0])}
    return add(to.x,[0,bob,0])}
  const settled=()=>phase==='come'?clock>=(calm?1.2:COME+HOLD+DROP):clock>=.95+max(...at.spots.map((q,i)=>len(sub(q.x,from[i]))))/70
  return {people,get phase(){return phase},get at(){return at},spot,get clock(){return clock},
    // on: there is a fight to look at. at: where the fighters are drawn. two: the fighters themselves. solid: is there something at this place?
    draw(view,{on,dt=0,time=0,eye,look,at:folk,two,solid}){
      if(!on){phase='away';clock=0;at=null;ring=null;for(const w of ways)w.length=0;return}
      // Right before the lens, or between it and whoever it follows, nobody of the three may be: not drawn, and off to somewhere else.
      const away=len(sub(folk[0],eye)),blocks=x=>{const v=sub(x,eye),d=len(v);return d<6||d<away+1.5&&unit(v).reduce((a,b,k)=>a+b*unit(sub(folk[0],eye))[k],0)>.93}
      const gap=len(sub(folk[1]??folk[0],folk[0])),focus=lerp(folk[0],folk[1]??folk[0],gap>24?5/gap:.5);clock+=dt // far apart: near whoever this screen follows
      if(phase==='away'){if(clock<WAIT)return;at=perch({focus,eye,look,solid,cell,folk});deep=flat(sub(at.spots[1].x,eye));{const dip=look[1]/max(.2,Math.hypot(look[0],look[2]));steep=max(.05,min(.4,dip+.42));way=HIGH*(dip<-.12?.4:1)}/* a lens that looks down sees little sky: they come in lower and from nearer, so they are longer in the picture */phase='come';clock=0;was.fill(null)}
      else if(phase!=='stay'){if(settled()){phase='stay';clock=0;lost=0}}
      else{ // they stay until the fight has gone somewhere else, the lens cannot find them, or what they sat on is no longer there
        const mid=at.spots[1].x,v=sub(mid,eye),gone=!at.air&&at.spots.some(q=>!solid([q.x[0],q.y-cell*.5,q.x[2]])),out=len(sub(mid,focus))>AWAY,blind=len(v)>4&&(unit(v).reduce((a,b,k)=>a+b*look[k],0)<.72||!seen(solid,eye,add(mid,[0,1,0])))
        const near=at.spots.some(q=>blocks(q.x)||folk.some(p=>len(sub(p,q.x))<CLOSE));lost=gone||out||blind||near?lost+dt*(near?8:gone||out?2.5:1):max(0,lost-dt*2)
        if(clock>(gone||near?.5:out?2:STAY)&&lost>2){const next=perch({focus,eye,look,solid,cell,folk});if(gone||out||near||next.score>-28){from=spot.map(p=>[...p]);at=next;phase='move';clock=0;lost=0}else lost=0}}
      for(let i=0;i<3;i++)spot[i]=place(i,time)
      if(phase==='come'&&!ring&&clock>=(calm?1.2:COME))ring={at:lerp(at.spots[0].x,at.spots[2].x,.5),y:at.spots[1].x[1]-1.6,age:0}
      // Chai looks at whoever strikes, Mei at whoever was hit, Ra at the space between the two.
      const hit=two.findIndex(f=>f.act?.live),sore=two.findIndex(f=>f.down>.1||f.downed?.part>0),mark=[hit<0?folk[0]:folk[hit],sore<0?folk[1]??folk[0]:folk[sore],focus]
      for(let i=0;i<3;i++){const front=phase==='stay'||phase==='come'&&clock>=COME?at.spots[i].sit?at.face:flat(sub(focus,spot[i])):null,ahead=p=>!front||flat(sub(p,spot[i])).reduce((a,b,k)=>a+b*front[k],0)>.3,go=phase==='come'&&clock<COME&&!calm?eye:ahead(mark[i])?mark[i]:ahead(focus)?focus:add(spot[i],front,20);eyes[i]=eyes[i]&&len(sub(eyes[i],go))<400?lerp(eyes[i],go,1-exp(-dt*(phase==='come'?9:3.2))):[...go]
        const want=front??(phase==='move'?flat(sub(at.spots[i].x,from[i])):flat(sub(eyes[i],spot[i])));faces[i]=flat(lerp(faces[i],want,1-exp(-dt*(phase==='stay'?2.2:12))))}
      owed=min(.1,owed+dt);while(owed>=STEP*2){owed-=STEP*2;s.tick++;s.time+=STEP*2;people.forEach((p,i)=>{const f=s.f[i];if(was[i])for(let k=0;k<3;k++)f.v[k]=max(-260,min(260,(spot[i][k]-was[i][k])/max(1e-3,dt)));else f.v=[0,0,0];f.x=[...spot[i]];f.face=faces[i];f.guard=-1;f.onFoot=phase==='stay'&&!at.air;f.seated=f.onFoot&&at.spots[i].sit?1:0;p.follow(s,i,null,{x:eyes[i],v:[0,0,0]})})}
      people.forEach((p,i)=>{const f=s.f[i],hue=LIGHTS[kinds[i]],fly=phase==='come'?(calm?0:1-max(0,min(1,(clock-COME)/.7))):phase==='move'?max(0,min(.45,1.4*sin(min(1,clock/1.2)*PI))):0,x=spot[i];was[i]=[...x];f.face=faces[i];if(blocks(x)){ways[i].length=0;return}p.draw(view,f,x,{dt,time,foe:{x:eyes[i]}})
        const deepness=len(sub(x,eye));view.glow(x,x,2.6+(5+deepness*.05)*fly,0,...hue.map(c=>c*(.07+.75*fly)));if(fly>.02)view.glow(x,x,.8+deepness*.012*fly,6,2.2*fly,2.2*fly,2.2*fly)
        const w=ways[i];w.push({p:[...x],at:time});while(w.length&&(time-w[0].at>.55||time<w[0].at))w.shift();if(fly>.02||w.length>2&&len(sub(w[0].p,x))>3)for(let k=1;k<w.length;k++){const u=1-(time-w[k].at)/.55,b=u*u*.9;if(b<.03)continue;const wide=1+deepness*.012;view.glow(w[k-1].p,w[k].p,(.16+.9*u)*wide,5,...hue.map(c=>c*b));view.glow(w[k-1].p,w[k].p,.12*u*wide,6,1.8*b,1.8*b,1.8*b)}})
      if(phase==='come'&&!calm&&clock>COME-.12){const k=exp(-max(0,clock-COME)*4.5)*min(1,(clock-COME+.12)/.12),c=add(at.spots[1].x,[0,.4,0]);if(k>.02){view.glow(c,c,16*(.5+.5*k),0,1.5*k,1.4*k,1.6*k);for(const q of at.spots)view.glow(add(q.x,[0,-1.8,0]),add(q.x,[0,30*k,0]),.9*k,5,.9*k,.85*k,1.05*k)}}
      // The ring that runs out from under them, in their three colours.
      if(ring){ring.age+=dt;const u=ring.age/1.5;if(u>=1){if(phase==='stay')ring.age=9}else{const r=2+(calm?14:58)*(1-Math.pow(1-u,2.2)),b=Math.pow(1-u,1.6)*(calm?.5:1.3),n=48,q=k=>[ring.at[0]+r*cos(k/n*2*PI),ring.y,ring.at[2]+r*sin(k/n*2*PI)];for(let k=0;k<n;k++){const h=LIGHTS[kinds[floor(k/n*3)]];view.glow(q(k),q(k+1),.35+1.1*u,5,...h.map(c=>c*b*.6))}}}
    }}
}

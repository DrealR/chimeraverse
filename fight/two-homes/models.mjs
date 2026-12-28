// Chai · miniature light models outside the heart become the real works.
// A name, one measured thing, a halo of votes. Solid masonry only appears
// as the crew raises it. Small screens keep the outlines and fewer facets.
import {quarter,point,REVIEW} from './square.mjs'
import {NAMES} from '../wishes/law.mjs'
const {cos,sin,PI,hypot}=Math
const tau=2*PI
const dyes=[[1.65,1.16,.34],[.22,1.56,1.85],[1.97,.53,.46]]
const sub=(a,b)=>a.map((x,j)=>x-b[j])
export function drawSquare(view,ink,s,cam,base,lamps,calm,phone,paints){
 if(cam.overview||cam.inSpace)return
 const i=cam.planetIndex,q=quarter(s,i),a=q?.town
 if(!a||s.planets[i].broken)return
 const simple=phone||calm
 const world=s.planets[i],time=s.time
 const dist=hypot(...sub(cam.eye,world.top))
 if(dist>230)return
 const detail=dist<95&&!phone
 const ticks=simple?10:20
 const spin=calm?0:time*.4
 for(const [j,kind] of NAMES.entries()){
   const b=q.projects.find(p=>p.kind===kind),card=a.cards.find(w=>w.kind===kind)
   if(!b&&(!card||a.closed&&a.choice!==kind))continue
   const model=!b,turn=b?b.ticks/REVIEW:0
   const hot=model||turn<1||b.day===a.day&&time%600<66
   const dye=dyes[j],pt=point(s,i,kind),pos=sub(pt,base)
   const [x,y,z]=pos,root=y-1.94
   const v=(u,h,w)=>[x+u,root+h,z+w]
   const hoop=(h,r,t)=>v(r*cos(t),h,r*sin(t))
   const wire=(l,r,w=.05,k=1)=>view.glow(l,r,w,4,dye[0]*k,dye[1]*k,dye[2]*k)
   const ring=(h,r,size=.064,sun=.7)=>ink.curve(u=>hoop(h,r,tau*u),ticks,size,dye,sun)
   const box=(at,w,paint,by=0,twist=0)=>view.cube(...at,w,0,sin(twist*.5),0,cos(twist*.5),paint,29+j,by,8)
   const pedestal=3.15*turn
   const level=model?4.1+(calm?0:.23*sin(spin*3+j)):1.22+pedestal
   const radius=model?1.42:1.5+turn*.76
   if(hot)ring(.18,4.35,.083,.72)
   if(!model){
     const parts=phone?6:10
     for(let k=0;k<parts;k++){
       const t=tau*k/parts
       box(hoop(.52,1.88,t),1.04,k%2?paints.steel:paints.slab,k,t)
       if(turn>.25)box(hoop(1.35,1.5,t),.92,paints.stone,k,t)
       if(turn>.55)box(hoop(2.15,1.45,t),1,k%2?paints.steel:paints.slab,k,t)
       if(turn>.85&&k%2===0)box(hoop(2.97,1.46,t),.83,paints.glassEdge,k,t)
     }
     ring(.99,2.4,.075,.86)
     if(turn>=.55)ring(pedestal+.5,1.85,.103,1.24)
     if(turn===1)lamps.push({at:v(0,level+1,0),power:74,color:dye})
   }
   const H=level
   if(kind==='well'){
     // A basin of sunlight. A droplet points at its last recipient.
     ring(H,radius,.13,1.2);ring(H-.56,radius*.68,.074,.9)
     for(let k=0;k<6;k++){
       const t=tau*k/6
       wire(hoop(H-.56,radius*.68,t),hoop(H,radius,t))
       const top=hoop(H+1.26,.84,t+spin)
       wire(hoop(H,radius*.86,t+spin),top,.042,.82);wire(top,v(0,H+1.64,0),.047,.96)
       if(detail)ink.bead(top,.113,dye,.94)
     }
     ink.bead(v(0,H+1.8,0),.53,dye,1.2)
     if(b?.to!=null&&time-b.since<.84&&s.fighters[b.to].planet===i){
       const start=v(0,H+1.8,0),end=sub(s.fighters[b.to].worldPos,base)
       ink.curve(t=>start.map((p,k)=>p+(end[k]-p)*t+(k===1?sin(t*PI)*3:0)),10,.11,dye,1)
     }
   }else if(kind==='beacon'){
     // The wire cage hangs in the same pose as a returning rescue vessel.
     const crown=v(0,H+3.55,0),r=radius*.86
     for(let k=0;k<6;k++){
       const t=tau*k/6+spin,u=hoop(H+.03,r*.75,t),p=hoop(H+2.28,r,t)
       wire(v(0,H-.62,0),u);wire(u,p,.081);wire(p,crown,.08)
       wire(p,hoop(H+2.28,r,t+tau/6),.06)
     }
     ring(H,r*.75);ink.bead(v(0,H+1.2,0),.69,dye,calm?1:1.2+.28*cos(time*3))
     if(b?.ticks===REVIEW){
       const a=s.stats.day.arks[i]
       if(a.called===b.day&&a.zone==='planet'&&a.planet===i)wire(crown,sub(a.worldPos,base),.065)
     }
   }else{
     // Three teeth and a curtain bowed toward the heart.
     for(let n=0;n<5;n++){
       const t=tau*(.26+n*.12)+(i?0:PI),h=H+(n%2?1.5:2.45),r=radius*1.18
       const p=hoop(h,r,t)
       wire(hoop(H-.48,r,t),p,.105)
       wire(p,hoop(h,r,t+.44),.1)
       wire(hoop(h,r,t+.44),hoop(H-.45,r,t+.44),.06)
       if(turn===1)for(let k=0;k<(n%2?2:3);k++)box(hoop(H-.46+k,1.12*radius,t+.22),.98,paints.steel,k,t)
     }
     if(b?.tick&&s.tick-b.tick<54){
       const heart=sub(world.top,base)
       for(let n=0;n<3;n++)ink.curve(t=>[heart[0]+cos(t*tau)*18,heart[1]+4+n*2,heart[2]+sin(t*tau)*18],18,.13,dye,1)
     }
   }
   if(!hot)continue
   const voters=a.voters.filter(v=>v[1]===kind)
   for(const [k,[id]] of voters.entries()){
     const bead=hoop(.73,4.35,tau*k/Math.max(15,a.voters.length)+spin*.15)
     ink.bead(bead,.22,dye,1.06)
     const f=s.fighters[id]
     if(!detail||f.zone!=='planet'||f.planet!==i||f.state!=='up')continue
     const origin=sub(f.worldPos,base)
     if(hypot(...sub(origin,pos))<8&&(!b||turn<1&&b.hands.includes(id)))wire(origin,hoop(level,1.12,tau*k/Math.max(15,a.voters.length)),.038,.64)
   }
 }
}

// One gold bead per donated MJ. Always derive the light from the saved
// payment, including in a still or after changing crews. No particle log.
export function showGift(ink,s,p,base,hues,calm,phone){
 const visits=s.stats.day?.welcome?.visits
 if(!visits||!p.heartAlive||p.broken)return
 let v
 for(const g of visits)if(g.lit?.i===p.index&&g.lit.at<=s.time&&(!v||v.lit.at<g.lit.at))v=g
 if(!v)return
 const age=s.time-v.lit.at
 if(age>=6)return
 const brightness=Math.min(1,(6-age)/1.5)
 const [x,y,z]=p.top.map((q,i)=>q+p.heartAt[i]-base[i])
 const lift=calm?1:Math.min(1,.23+.77*age/2.4)
 const spin=calm?0:age*1.23
 const n=v.lit.price/1e6
 for(let j=0;j<2;j++){
   const path=u=>{
     const a=spin+PI*j+tau*1.18*u*lift,r=3.6+1.5*sin(PI*u)
     return [x+r*cos(a),y+1.1+11*lift*u,z+r*sin(a)]
   }
   ink.curve(path,phone?12:24,.127,hues[j?v.host:p.index],brightness*.92)
   for(let k=j;k<n;k+=2)ink.bead(path((k+.5)/n),.32,dyes[0],1.64*brightness)
 }
}

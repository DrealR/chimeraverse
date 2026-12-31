// The little return camera. Every brick here comes from the contact's
// own nine-by-five cut of the wall. Move a lens around those points.
import {wallOf} from './wall.mjs'
const gold='#ffce74',ice='#9af6e2',night='#091323'
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>Math.pow(clamp(x),2)*(3-2*clamp(x))
const body=[['#3b696d','#24424f','#6f9990'],['#71445e','#482e4d','#ac776a'],['#355279','#1e344f','#788db0'],['#88503b','#54342d','#cd8253']]
export function sketch(p,h,u,role='kick',still=false){
 const t=still?1:clamp(u),zoom=ease(t*1.9),angle=(role==='first-person'?-1:1)*(.52-.36*zoom)
 const ca=Math.cos(angle),sa=Math.sin(angle),size=42+38*zoom
 const pos=(x,y,z=0)=>{
   const s=size*8/(8+x*sa-z*ca)
   return [221+(x*ca+z*sa)*s,105-y*s+(x*sa-z*ca)*s*(role==='x'?.24:.09)]
 }
 const path=(a,c,weight=0)=>{
   p.beginPath()
   for(let i=0;i<a.length;i++)p[i?'lineTo':'moveTo'](...a[i])
   if(weight){p.lineWidth=weight;p.strokeStyle=c;p.stroke()}else{p.closePath();p.fillStyle=c;p.fill()}
 }
 const dot=(x,y,r,c)=>{p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fillStyle=c;p.fill()}
 const [front,side,rim]=body[h.city]??body[0]
 p.save()
 try{
   p.beginPath();p.roundRect(0,0,442,210,10);p.clip()
   const sky=p.createLinearGradient(0,0,0,210)
   sky.addColorStop(0,'#274364');sky.addColorStop(.58,'#ef9a74');sky.addColorStop(1,'#ffe292')
   p.fillStyle=sky;p.fillRect(0,0,442,210)
   for(let i=0;i<15;i++){
      const x=29*i+8*sa,y=101+(i*727+h.x)%60
      p.fillStyle=i%2?'#533d56':'#6e536a';p.fillRect(x,y,28,120)
      p.fillStyle='#feb77a';p.fillRect(x+6,y+6,8,4)
   }
   // One missing cell, with the actual thickness of each exposed return.
   const at=(i,j)=>h.plane[(2-j)*9+i+4]||0
   for(let v=-2;v<=2;v++)for(let a=-4;a<=4;a++){
     const k=a*(sa>0?-1:1),tile=at(k,v)
     if(!tile||!k&&!v)continue
     const l=k-.494,r=k+.494,b=v-.494,d=v+.494
     const quad=(x,y,X,Y,z,Z,c)=>path([pos(x,y,z),pos(X,Y,z),pos(X,Y,Z),pos(x,y,Z)],c)
     if(k===1&&v===0)quad(l,b,l,d,0,-.55,side)
     if(k===-1&&v===0)quad(r,b,r,d,0,-.55,side)
     if(!k&&v===1)quad(l,b,r,b,0,-.55,side)
     if(!k&&v===-1)quad(l,d,r,d,0,-.55,rim)
     path([pos(l,b),pos(l,d),pos(r,d),pos(r,b)],front)
     path([pos(l,b),pos(l,d),pos(r,d)],rim,1.6)
     path([pos(r,d),pos(r,b),pos(l,b)],side,2.5)
     const light=(h.index+tile*23+v*51+k*73)%4===0
     const inset=(x,y,w,d,color)=>path([pos(x,y),pos(x+w,y),pos(x+w,y+d),pos(x,y+d)],color)
     inset(k-.42,v-.28,.84,.56,side)
     for(let j=0;j<3;j++)inset(k-.37+j*.26,v-.2,.21,.4,light&&j!==1?'#ffcb81':'#0f2034')
     path([pos(l,b+.08),pos(r,b+.08)],rim,1)
   }
   const corners=[[-.53,-.53],[-.53,.53],[.53,.53],[.53,-.53],[-.53,-.53]]
   const point=(x,y)=>pos(x,y,.045)
   const rail=corners.map(e=>point(...e))
   path(rail,night,7);path(rail,'#ffe6ae55',2)
   const work=ease((t-.1)/.76)*4,k=Math.min(3,Math.floor(work)),f=work-k
   const hand=corners[k].map((x,i)=>x+(corners[k+1][i]-x)*f)
   const [x,y]=point(...hand)
   const wire=[...rail.slice(0,k+1),[x,y]]
   path(wire,'#ffa42c66',7);path(wire,gold,2.6)
   for(const [i,c] of rail.slice(0,4).entries())dot(...c,3.3,i<=work?gold:ice)
   const sign=Math.tanh(hand[0]*5),swing=still?0:Math.sin(t*21)*3
   const X=x+sign*30,Y=y-10+swing+Math.tanh(hand[1]*5)*12*(1-sign*sign)
   path([[X-10*sign,Y+9],[x,y]],night,6);path([[X-10*sign,Y+9],[x,y]],ice,2)
   // Ra's gold helmet, inspection light and two little stabilising wings.
   for(const d of [-1,1])path([[X+d*8,Y],[X+d*23,Y-8-swing],[X+d*17,Y+4]],ice)
   dot(X,Y,15,night);dot(X,Y,13,gold)
   p.fillStyle=night;p.fillRect(X-12,Y-4,24,10)
   for(const d of [-1,1])dot(X+d*5-sign*2,Y+1,2.3,ice)
   dot(X,Y-14,3,ice);dot(x,y,5,'#fffce1')
   if(!still&&work>0&&work<4)for(let j=0;j<6;j++){
      const a=j*2.4,r=6+14*((j/6+t*6)%1);dot(x+Math.cos(a)*r,y+Math.sin(a)*r,1.3,gold)
   }
   const label=p.createLinearGradient(0,140,0,210)
   label.addColorStop(0,'#060d1d00');label.addColorStop(.65,'#060d1de8');label.addColorStop(1,'#060d1d')
   p.fillStyle=label;p.fillRect(0,140,442,70)
   p.fillStyle=night;p.fillRect(0,0,442,30)
   p.textAlign='left';p.textBaseline='middle';p.fillStyle=ice;p.font='800 14px system-ui'
   p.fillText('RA    /    R'+h.round+'    /    WALL BREAK   '+h.second+' s',15,15,320)
   p.textAlign='right';p.fillStyle=gold;p.fillText([h.x,h.y,h.z].join(' · '),426,15,100)
   p.textAlign='left';p.fillStyle='#fff9e8';p.font='750 20px system-ui'
   p.fillText(t<.47?'“Let’s not waste a good hole.”':t<.86?'Ra is tracing the opening.':'Ra marked a window in the wall.',16,187,409)
 }finally{p.restore()}
}
export function mason(p,g,q){
 if(q.bell?.kind!=='break'||!g.result||g.seat>=0||g.flight||!p.clip||!p.arc)return false
 const h=wallOf(g),u=(1-q.bell.fraction-.18)/.69
 if(!h||u<0||u>1)return false
 p.save()
 try{p.translate(812,22);sketch(p,h,u,q.role,g.calm)}finally{p.restore()}
 return true
}

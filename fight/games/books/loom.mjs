// Chai's workshop. One pocket sky per reader. The weight is a spring hung
// on the Veil. Pull it through the paper to stretch the flock into a moon.
import {face} from './woodcut.mjs'
const {PI,min,max,cos,sin,hypot}=Math
const tau=2*PI,night='#061321',paper='#fff7de',gold='#ffca68',blue='#89e9ec'
export function tide(){
 let s=0,held=false,open=false
 const f={x:0,y:0,vx:0,vy:0}
 function pull(x,y){
   if(!Number.isFinite(x+y))return
   held=true
   const k=min(1,64/(hypot(x,y)||1));f.x=x*k;f.y=y*k
   f.vx=f.vy=0
   if(hypot(f.x,f.y)>26)open=true
 }
 function release(){held=false}
 function step(dt){
   if(!Number.isFinite(dt)||dt<=0||held)return
   s+=min(dt,.1)
   for(;s>=1/120;s-=1/120){
     for(const k of ['x','y']){
       const v='v'+k
       f[v]+=(-113*f[k]-9*f[v])/120
       f[k]+=f[v]/120
       if(Math.abs(f[k])+Math.abs(f[v])<.001)f[k]=f[v]=0
     }
   }
 }
 return {pull,release,step,f,get open(){return open},set open(x){open=!!x}}
}
function point(g,x,y,r,c){
 g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,tau);g.fill()
}
function maker(g,x,y,angle,t,k,size,color){
 // Six vanes around a seed, folding along different axes as it flies.
 g.save();g.translate(x,y);g.rotate(angle);g.scale(size,size)
 const f=.18+.47*cos(t*4.5+.8*k)
 for(const d of [-1,1]){
   g.save();g.scale(d,1)
   for(let i=0;i<3;i++){
     g.save();g.rotate(-.71+.52*i+f*(.48-i*.083))
     g.fillStyle=[paper,color,'#469cbd'][i]
     g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(6,-9,20-i*3,-4)
     g.quadraticCurveTo(12,1,0,0);g.fill()
     g.restore()
   }
   g.restore()
 }
 point(g,0,.2,3.8,night);point(g,0,-.7,2.1,gold);g.restore()
}
export function moon(g,x,y,n,t,pull={x:0,y:0},calm=false){
 if(!g?.arc||!g?.quadraticCurveTo||!g.rotate||!g.translate)return
 if(calm)t=0
 const dx=calm?0:pull.x,dy=calm?0:pull.y
 g.save();g.translate(x,y)
 // Pulling the moon also pulls the far edge of the veil. A night sky on
 // the other side shows through, with its own smaller constellation.
 for(let j=-2;j<=2;j++){
    g.strokeStyle=j===0?'#53c8e7aa':'#80e5ef33';g.lineWidth=j===0?1.3:1
    g.beginPath();g.moveTo(-108,j*7-7)
    g.quadraticCurveTo(-23+dx,dy*1.7+j*12+22+4*sin(t-.4*j),117,j*6-18);g.stroke()
 }
 const r=6+n*2.43
 g.save();g.translate(dx,dy)
 point(g,0,0,r+7,'#6ee8f01c');point(g,0,0,r+1.5,blue);point(g,0,0,r,'#0c2747')
 for(let i=0;i<n;i++){
   const a=tau*i/8+.2*t,b=a+PI/4
   g.fillStyle=n===8?['#f5eed0','#bfe4dc','#ffe595','#efe5bc'][i%4]:['#84e9dc','#50acab'][i%2]
   g.beginPath();g.moveTo(0,0);g.arc(0,0,r-1,a,b);g.closePath();g.fill()
 }
 if(n===8){
   point(g,0,0,r*.89,'#fdf4cc')
   for(const [a,b,d] of [[-.35,.2,.23],[.24,-.28,.22],[-.32,-.44,.11],[.18,.47,.14],[.58,.16,.08]]){
     point(g,a*r,b*r,r*d,'#e6c590');point(g,a*r+.7,b*r+1.25,r*d*.91,'#ecdbac')
   }
 }
 g.restore()
 for(let j=0;j<8;j++){
   const a=t*.45+j*PI/4,d=n===8?42:31+n*2,near=sin(a)
   const dx0=dx*.62+cos(a)*d*1.29,dy0=dy*.62+near*d*.72-.29*dx0
   if(j<n)maker(g,dx0,dy0,a+.44,t,j,.39+.11*near,j%2?gold:blue)
   else point(g,dx0,dy0,1.65,'#7792b6')
 }
 g.restore()
}
export const stamp=c=>'R'+c.round+'   /   '+c.seconds+' s   /   '+c.action
export function bill(g,c,t=0,calm=false){
 if(!c||!g.translate||!g.arc||!g.fillText)return
 g.save()
 try{
   // Finished round only. Park under the result's left edge, clear of the
   // podium, return address, countdown, build and alternate camera.
   g.translate(45,382)
   g.fillStyle='#061321ee';g.fillRect(0,0,491,130)
   g.fillStyle=c.tint;g.fillRect(0,0,4,130)
   for(let j=0;j<34;j++)point(g,12+((j*179)%469),8+((j*j*41)%113),j%5===0?1.3:.7,'#83cbd643')
   const timed=!calm&&!!c.cue&&c.joke
   const hit=timed?Math.max(0,Math.min(1,(t-.3)*6)):1
   const snap=Math.sin(Math.PI*hit)*(1-hit)*1.6,dir=c.silhouette?.dir??1
   const drop=c.type==="slam"||c.type==="dive"
   face(g,c.hero,8+dir*snap*5,16+(drop?8:-4)*snap,94)
   g.textAlign='left';g.textBaseline='middle'
   const write=(s,y,k,color,wide)=>{g.fillStyle=color;g.font='800 '+k+'px system-ui, sans-serif';g.fillText(s,110,y,wide)}
   write(c.name.toUpperCase()+'  /  '+c.action.toUpperCase()+'  /  '+c.seconds+' s',23,14,c.tint,350)
   write(c.lines[0],56,22,paper,267);if(!timed||t>=.3)write(c.lines[1],85-6*snap,22,gold,267)
   write(c.joke===false?'CHAI   /   THE CALL':'CHAI’S MEME FACTORY',112,13,'#b8cddc',242)
   g.translate(431+dir*12*snap,71+(drop?18:-9)*snap);g.scale(.67+.12*snap,.67-.13*snap)
   moon(g,0,0,c.feathers,t,undefined,calm)
 }finally{g.restore()}
}
// The player's copy. Print the actual pair's relative height and direction,
// never the chat, custom pilot names, room token, or another person's picture.
// Coordinates are a 640 by 400 card, printed at twice the size.
export function printCard(g,c){
 const ink=(s,x,y,px,col,max,w=820)=>{
    g.fillStyle=col;g.font=w+' '+px+'px system-ui, sans-serif';g.fillText(s,x,y,max)
 }
 const line=(x,y,u,v,w,col)=>{
    g.strokeStyle=col;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
 }
 const w=c.silhouette,reverse=w?.dir<0
 g.save()
 try{
   g.textBaseline='middle';g.textAlign='left'
   g.fillStyle=night;g.fillRect(0,0,640,400)
   g.fillStyle='#10293e';g.fillRect(11,11,618,378)
   g.fillStyle='#09182d';g.fillRect(13,13,614,374)
   for(let i=0;i<182;i++)point(g,24+((i*129+13*c.tick)%591),30+(i*i*71%310),i%9===0?1.6:.73,'#99cee365')
   line(33,63,607,63,1,'#3d5d73')
   line(33,341,607,341,1,'#3d5d73')
   ink('CHIMERAVERSE   /   CHAI’S MEME FACTORY',33,39,13,blue,401)
   g.textAlign='right';ink('R'+c.round+'   ·   '+c.seconds+' s',607,39,16,gold,158)
   const scene=reverse?-1:1,alt=w?.rise??0
   const people=(dir,id,y)=>{
     const x=320+132*scene*dir
     line(x,y,320+25*dir*scene,153,9,c.tint)
     line(x,y-1,320+25*dir*scene,152,4,paper)
     if(id)face(g,id,x-67,y-67,134)
     else{
        // The other pilot is anonymous. A shield stands for the suit.
        point(g,x,y,51,'#14395a');point(g,x,y,43,blue);point(g,x,y,38,night)
        for(const d of [-1,1])line(x+d*26,y-6,x+d*6,y+3,6,paper)
        for(const d of [-1,1])line(x+d*18,y+12,x,y+26,4,gold)
     }
   }
   people(-1,c.lead?c.hero:c.partner,151+alt*1.6)
   people(1,c.lead?c.partner:c.hero,151-alt*1.6)
   g.save();g.translate(320,151);g.scale(1.11,1.11);moon(g,0,0,c.feathers,.8);g.restore()
   g.textAlign='center'
   ink(c.lines[0],320,254,30,paper,566)
   ink(c.lines[1],320,298,35,gold,564,900)
   g.textAlign='left'
   ink(c.name+'   /   '+c.action,33,362,16,c.tint,349)
   g.textAlign='right';ink((c.moon?'FULL MOON':c.feathers+' OF 8')+'    ·    TICK '+c.tick,607,362,13,'#aac7dc',207)
 }finally{g.restore()}
}
export function keep(doc,c){
 if(!c)return false
 const paper=doc.createElement('canvas');paper.width=1280;paper.height=800
 const g=paper.getContext('2d')
 if(!g)return false
 g.scale(2,2);printCard(g,c)
 const a=doc.createElement('a')
 a.href=paper.toDataURL('image/png');a.download='Chimeraverse-'+c.hero+'-R'+c.round+'-'+c.tick+'.png'
 a.click()
 return true
}

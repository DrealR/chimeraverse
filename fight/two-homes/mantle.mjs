// A shoulder-pinned mantle. The solid pass joins the columns into one
// surface. The strand radii keep the staff off the fabric. Input space
// travels with the shoulder blades. Camera changes cannot tug on the cloth.
const {min,max,hypot,sin,cos}=Math
const clamp=x=>min(1,max(0,x))
const segment=(p,a,b)=>{
 const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
 return clamp(((p[0]-a[0])*x+(p[1]-a[1])*y+(p[2]-a[2])*z)/(x*x+y*y+z*z||1))
}
export function distance(p,{a,b,r}){
 const t=segment(p,a,b)
 return hypot(p[0]-a[0]-t*(b[0]-a[0]),p[1]-a[1]-t*(b[1]-a[1]),p[2]-a[2]-t*(b[2]-a[2]))-r
}
export function wrap(p,{a,b,r},pad,back){
 const t=segment(p,a,b)
 let x=p[0]-a[0]-t*(b[0]-a[0]),y=p[1]-a[1]-t*(b[1]-a[1]),z=p[2]-a[2]-t*(b[2]-a[2])
 const l2=x*x+y*y+z*z,need=r+pad
 if(l2>=need*need)return
 if(l2<1e-14){x=back[0];y=back[1];z=back[2]}
 const k=need/(hypot(x,y,z)||1)
 p[0]=a[0]+t*(b[0]-a[0])+x*k
 p[1]=a[1]+t*(b[1]-a[1])+y*k
 p[2]=a[2]+t*(b[2]-a[2])+z*k
}
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const between=(a,b,t)=>a.map((v,i)=>v+t*(b[i]-v))
const sets=(a,b)=>{a[0]=b[0];a[1]=b[1];a[2]=b[2]}
const copy=a=>a.map(p=>p.slice())
export function makeMantle(n=9){
 if(![5,7,9].includes(n))throw RangeError('choose a weave')
 const rows=9,width=1.32/(n-1),length=.243,radius=width*.55,step=1/60
 const now=Array.from({length:n*rows},()=>[0,0,0]),old=copy(now)
 const knots=[],strands=[]
 let live=false,acc=0
 for(let y=0;y<rows;y++)for(let x=0;x<n;x++){
   const i=y*n+x
   if(y){
     knots.push([i-n,i,length,1]);strands.push([now[i-n],now[i],radius,x,y])
     if(x)knots.push([i-n-1,i,hypot(length,width),.35])
     if(x<n-1)knots.push([i-n+1,i,hypot(length,width),.35])
   }
   if(y&&x)knots.push([i-1,i,width,.92])
   if(y>1)knots.push([i-2*n,i,2*length,.14])
 }
 function pin(q,start){
   for(let i=0;i<n;i++){
     sets(now[i],between(...q.line,i/(n-1)))
     if(start){
       for(let j=0;j<rows;j++){
         const at=i+j*n
         for(let k=0;k<3;k++)now[at][k]=now[i][k]+j*(k===1?-.212:.112*q.back[k])
         sets(old[at],now[at])
       }
     }
   }
 }
 function tick(q,time){
   const k=step*step,drag=1/(1+.0015*hypot(...q.velocity))
   for(let i=n;i<now.length;i++){
     const wind=sin(time*4.2+(i%n)*.63-.31*(i/n))*.76+cos(time*2.3+3*i/n)*.24
     const p=now[i],b=old[i]
     for(let j=0;j<3;j++){
       const v=(p[j]-b[j])*.966
       b[j]=p[j]
       const air=-q.velocity[j]*.46*drag
       const force=j===1?-q.gravity+wind*1.2:wind*2+q.back[j]*(3.8+wind)
       p[j]+=v+k*(force+max(-48,min(48,air)))
     }
   }
   for(let iter=0;iter<6;iter++){
     for(const [i,j,d,stiff] of knots){
       const a=now[i],b=now[j],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
       const delta=stiff*(1-d/(hypot(x,y,z)||1))*(i<n?1:.5)
       if(i>=n){a[0]+=x*delta;a[1]+=y*delta;a[2]+=z*delta}
       b[0]-=x*delta;b[1]-=y*delta;b[2]-=z*delta
     }
     for(let i=n;i<now.length;i++){
       const p=now[i]
       if(q.core)wrap(p,q.core,radius+.025,q.back)
       // Extra clearance along a strand keeps a glancing tip between
       // knots from cutting through a cylinder while its ends are clear.
       wrap(p,q.pole,radius+.063,q.back)
     }
   }
 }
 function draw(q,dt){
   if(!Number.isFinite(dt)||dt<0)throw RangeError('mantle clock')
   if(!live){pin(q,true);live=true;tick(q,q.time)}
   if(!dt)return strands
   pin(q,false);acc+=min(.1,dt)
   while(acc+1e-9>=step){acc=max(0,acc-step);tick(q,q.time-acc)}
   return strands
 }
 return {draw,strands:()=>strands,reset(){live=false;acc=0},
   save:()=>({n,live,acc,now:copy(now),old:copy(old)}),
   restore(t){
     if(t?.n!==n||typeof t.live!=='boolean'||!Number.isFinite(t.acc)||t.acc<0||t.acc>=step||
       ![t.now,t.old].every(a=>Array.isArray(a)&&a.length===now.length&&a.every(finitePoint)))throw TypeError('bad mantle pose')
     for(let i=0;i<now.length;i++){sets(now[i],t.now[i]);sets(old[i],t.old[i])}
     acc=t.acc;live=t.live
   }}
}

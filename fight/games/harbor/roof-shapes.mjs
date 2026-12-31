// One small folded-metal pattern per town. Units are fractions of the
// measured lot radius. Each triangle is real geometry in both views.
const {hypot,sin,cos,PI}=Math
const tau=2*PI
const add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k)
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u]
const unit=v=>v.map(d=>d/hypot(...v))
const ink=[.074,.076,.123],copper=[.7,.255,.084],brass=[.94,.585,.19],jade=[.028,.33,.322]
const wick=[1,.54,.134,1.13],electric=[.125,.796,1,.74],aqua=[.08,.45,.56],crimson=[.66,.052,.045]
const silk=[.98,.804,.505],bone=[.94,.91,.778],wine=[.29,.044,.037],slate=[.105,.17,.282]

export const WIDTH=10
export function forge(town){
 const out=[]
 function tri(a,b,c,color){
   const n=cross(add(b,a,-1),add(c,a,-1)),size=hypot(...n)
   if(size<1e-7)return
   const normal=n.map(v=>v/size)
   for(const p of [a,b,c])out.push(...p,...normal,color[0],color[1],color[2],color[3]??0)
 }
 function sheet(a,b,c,d,color){tri(a,b,c,color);tri(c,d,a,color)}
 function rod(a,b,r,color,r2=r,sides=4){
   const f=unit(add(b,a,-1)),u=unit(cross(f,Math.abs(f[1])>.87?[1,0,0]:[0,1,0])),v=cross(f,u)
   let x,y
   for(let i=0;i<=sides;i++){
     const t=tau*i/sides,h=add(u.map(d=>d*cos(t)),v,sin(t)),p=add(a,h,r),q=add(b,h,r2)
     if(i)sheet(x,p,q,y,color)
     x=p;y=q
   }
 }
 function band(rows,colors,sides=8,pitch=0){
   let last
   for(const [j,[y,r,flare=0]] of rows.entries()){
     const ring=[]
     for(let i=0;i<sides;i++){
       const t=tau*i/sides+pitch
       ring.push([r*cos(t),y+(i%2===0?flare:0),r*sin(t)])
     }
     if(last)for(let i=0;i<sides;i++){
       const k=(i+1)%sides
       sheet(last[i],ring[i],ring[k],last[k],colors[(j-1)%colors.length])
     }
     last=ring
   }
 }
 const pole=(a,b,r,c,r2=r)=>rod([0,a,0],[0,b,0],r,c,r2,6)
 if(town==='spark'){
   // A split tuning fork frames a hanging lens. One side of its halo
   // runs bright and the other side carries the return cable.
   band([[-.06,.25],[.21,.38],[.27,.38],[.51,.16]],[slate,brass,ink],8)
   pole(.30,1.1,.112,ink,.045)
   for(const side of [-1,1]){
     const foot=[side*.12,.23,0],elbow=[side*.88,.94,0],horn=[side*.72,2.02,0]
     rod(foot,elbow,.143,side<0?aqua:slate,.075)
     rod(elbow,horn,.084,copper,.026)
     rod(horn,[side*.70,2.39,0],.046,electric,0)
     rod([0,.12,0],[0,.84,side*.45],.062,brass,.014)
   }
   for(let i=0;i<20;i++){
     const point=(j,r)=>[r*cos(j*tau/20),1.35+r*sin(j*tau/20),.032]
     const shade=i===7||i===17?brass:i>=11&&i<16?electric:aqua
     if(i===1||i===10)continue
     sheet(point(i,.69),point(i+1,.69),point(i+1,.536),point(i,.536),shade)
     sheet(point(i,.69),point(i+1,.69),add(point(i+1,.69),[0,0,-.11]),add(point(i,.69),[0,0,-.11]),copper)
   }
   band([[1.03,.01],[1.31,.235],[1.46,.18],[1.74,0]],[aqua,electric,brass],6)
 }else if(town==='lantern'){
   // Turned-up corners, a shadow below each eave and a lit body in
   // the opening between roofs.
   pole(-.09,1.95,.159,wine,.072)
   band([[-.05,.29],[.41,.34],[.46,.51],[.73,.58],[.98,.31]],[wine,brass,wick,crimson],8,PI/8)
   for(const [y,r] of [[.24,1.22],[.99,.92],[1.54,.63]]){
     band([[y-.11,r*.33],[y,r,.26*r],[y+.077,r,.26*r],[y+.22,r*.52,.09*r],[y+.54,.122]],
       [wine,brass,crimson,wine],8,PI/4)
   }
   for(let j=0;j<4;j++){
     const a=PI/4+j*PI/2,x=.65*cos(a),z=.65*sin(a)
     rod([x,.32,z],[x,.98,z],.038,wine)
     const p=[1.11*cos(a),.46,1.11*sin(a)]
     rod(p,add(p,[0,-.245,0]),.027,brass,.061)
     rod(add(p,[0,-.245,0]),add(p,[0,-.382,0]),.078,wick,.043)
   }
   pole(1.86,2.57,.102,brass,0)
   band([[2.045,.03],[2.16,.103],[2.32,.005]],[copper,wick],6)
 }else if(town==='bell'){
   // Open belfry, hammered dome, a suspended bell with a flared lip.
   band([[-.04,.26],[.17,.90],[.27,.91],[.34,.76]],[slate,brass,jade],12)
   for(let i=0;i<6;i++){
     const a=tau*i/6,x=.712*cos(a),z=.712*sin(a)
     rod([x,.192,z],[x,1.30,z],.077,copper,.047)
   }
   band([[.65,0],[.65,.52],[.745,.52],[.851,.375],[1.21,.254],[1.28,.01]],
     [ink,brass,copper,brass,copper],10)
   pole(.435,.685,.086,wick,.058)
   band([[1.21,.78],[1.31,.915],[1.42,.84],[1.61,.772],[1.87,.557],[2.034,.238],[2.12,.025]],
     [ink,brass,jade,jade,aqua,copper],12)
   pole(2.033,2.445,.065,brass,.009)
   band([[2.17,.005],[2.26,.12],[2.356,.008]],[brass,wick],6)
 }else if(town==='breakwater'){
   // The wind fills two separate leaves. Their seams and the open gap
   // between them keep the outline clear even from the other shore.
   band([[-.05,.23],[.16,.49],[.29,.21]],[jade,brass],7)
   const mast=[-.27,2.35,.08]
   rod([0,0,0],mast,.07,copper,.03,6)
   rod([-.95,.29,-.09],[1.02,.57,.07],.045,jade,.033)
   rod([0,.035,0],[1.02,.57,.07],.026,brass,.015)
   rod([0,.035,0],[-.95,.29,-.09],.026,brass,.015)
   for(const side of [-1,1]){
     const s=side===1?1:.73
     const sail=(i,j)=>{
       const u=i/5,v=j/7
       const width=(1-.93*v)*(.86+.17*sin(v*PI))
       return [-.24*v*s+side*(.089+width*u),.35+(side>0?.16:0)*u+1.71*v*s,
         .08*v+side*.08*u+(1-v*.64)*(.59*sin(u*PI)+.225*sin(v*PI))]
     }
     for(let j=0;j<7;j++)for(let i=0;i<5;i++){
       const c=j===1?(side>0?crimson:aqua):i===0?brass:side>0?bone:silk
       sheet(sail(i,j),sail(i+1,j),sail(i+1,j+1),sail(i,j+1),c)
     }
     rod(sail(5,0),mast,.019,jade,.007)
   }
   tri(mast,add(mast,[.72,-.16,.10]),add(mast,[.045,-.31,0]),crimson)
 }else throw RangeError('Unknown port')
 return new Float32Array(out)
}

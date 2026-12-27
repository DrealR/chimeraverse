// The cloth of the six turbans: a soft low crown, rolled bands round the brow, a cord, a knot at the back, and tassels that hang on threads.
//
// Rule: one shape of crown for all six, so the hair is laid under it once and every one of them fits. A tassel is tied where the head carries it,
//       and from there down the threads carry it (threads.mjs): the same air, water and weight that move a scarf, with less weight than hair.
// Rule: colour goes on the points, as on the rest of this doll (doll.mjs), so every light, every dark form and every looking glass meets it like the rest.
// Mass: the folds, the camouflage, how each tassel frays. Drawn by hand.
// Numbers are metres from the middle of the body, at rest, facing +z. The angle a is 0 in front and grows toward the left hand.
const {sin,cos,PI,abs,min,max,hypot,sqrt,floor,round,sign}=Math,TAU=2*PI,rad=d=>d*PI/180
const smooth=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const dice=n=>{n=Math.imul(n^n>>>15,0x2c1b3c6d);n=Math.imul(n^n>>>12,0x297a2d39);return ((n^n>>>15)>>>0)/4294967296},hash=(a,b=0,c=0)=>dice(Math.imul(a+11,0x9e3779b1)^Math.imul(b+7,0x85ebca6b)^Math.imul(c+3,0xc2b2ae35))
const grain=(x,y,z,seed)=>{const X=floor(x),Y=floor(y),Z=floor(z),f=v=>v*v*(3-2*v),u=f(x-X),v=f(y-Y),w=f(z-Z),h=(i,j,k)=>hash(X+i+(Z+k)*131,Y+j,seed);return mix(mix(mix(h(0,0,0),h(1,0,0),u),mix(h(0,1,0),h(1,1,0),u),v),mix(mix(h(0,0,1),h(1,0,1),u),mix(h(0,1,1),h(1,1,1),u),v),w)}
// ------------------------------------------------------------- the shape they share
const AXIS=-.02,TOP=1.50,BACK=-.17,SIDE=.035 // the upright line it is wound about, the highest point, and how far behind that line and to the side this point lies
export const rim=a=>{const f=cos(a);return .775+(f>0?.165*Math.pow(f,1.4):-.275*Math.pow((-f),1.3))+.012*sin(a)}         // the lower edge: just over the brows, over the ears, low at the nape
export const wide=a=>{const f=cos(a);return .790+(f>0?-.115*f:.085*f*f)}                 // and how far out it lies there
const foot=a=>rim(a)+.05
// The crown is not half a ball: it slopes in front, is full and a little slack behind, and leans to one side.
function dome(a,v){
  const s=v*PI/2,f=cos(a),b=max(0,-f),g=max(0,f),k=sin(s),low=foot(a),hill=sin(PI*min(1,v*1.45))
  const r=(wide(a)+.085*b*hill-.035*g*hill+.030*sin(a+.6)*sin(PI*v))*Math.pow(cos(s),.80)*(1+.03*hill),y=low+(TOP-low)*Math.pow(k,(1+.22*g-.10*b))-.050*b*sin(PI*min(1,v*2.2))
  return [SIDE*k+sin(a)*r,y,AXIS+BACK*k+cos(a)*r]
}
// How deep a point lies under the crown, in metres, seen from the middle of the head: above zero is inside. Below the lower edge nothing is.
export const MID=Object.freeze([0,.82,AXIS-.05])
export function under(x,y,z){
  if(y<rim(Math.atan2(x,z-AXIS)))return -1
  const look=(p)=>{const d=[p[0]-MID[0],p[1]-MID[1],p[2]-MID[2]],h=hypot(d[0],d[2]);return [Math.atan2(d[0],d[2]),Math.atan2(d[1],h),hypot(h,d[1])]},[A,E,R]=look([x,y,z])
  let a=A,v=max(0,min(1,(E+.25)/1.8)),at=null;for(let n=0;n<14;n++){at=look(dome(a,v));let d=A-at[0];d-=TAU*round(d/TAU);a+=d*.8*min(1,cos(at[1])*1.5+.05);v=max(0,min(1,v+(E-at[1])*.5))}
  return at[2]-R
}
// ------------------------------------------------------------- threads
// Where a tassel can be tied: twelve places along the lower edge and five higher up, on the bands. Each turban uses some of them, so one set of threads serves all six.
const LOW=[15,40,64,90,120,152],SEG=.115
export const TIES=Object.freeze([...LOW.flatMap(d=>[[d,.05],[-d,.05]]),[-60,.15],[-31,.215],[4,.225],[30,.20],[57,.145]].map(([d,up],i)=>{const a=rad(d),r=wide(a)+.085+(abs(d)>=90?.055:0);return Object.freeze({name:'w'+'abcdefghijklmnopq'[i],a,up,at:Object.freeze([sin(a)*r,rim(a)+up,AXIS+cos(a)*r])})}))
const tie=(d,up)=>{const i=TIES.findIndex(t=>abs(t.a-rad(d))<1e-6&&(up===undefined||t.up===up));if(i<0)throw new RangeError('no thread hangs at '+d);return i}
export const KNOT=Object.freeze([0,rim(PI)+.075,AXIS-wide(PI)-.10])
// Law: a tassel is light, so the air takes it further than hair; it lies on the head and on the cloth, never in them.
export function tieThreads(t){for(const q of TIES)t(q.name,'head',[...q.at],3,SEG,{r:.05,air:1.35});t('wz','head',[KNOT[0],KNOT[1]-.05,KNOT[2]-.02],4,.095,{r:.04,air:1.2})}
// What they lie on: the round of the doll's own head, the wound cloth, and the locks below it. Middle (from the head's joint) and half widths.
export const LIES=Object.freeze([[[0,.60,0],[.775,.75,.705]],[[0,.98,-.15],[.83,.56,.82]],[[0,0,-.25],[1.15,.95,1.0]]].map(([c,r])=>Object.freeze({c:Object.freeze(c),r:Object.freeze(r)})))
// ------------------------------------------------------------- a net of points, facings worked out from its own triangles
function piece(){
  const pos=[],col=[],seed=[],hold=[],open=[],index=[]
  return {pos,col,seed,hold,open,index,get count(){return pos.length/3},
    point(p,c,o,stuff,h=null){pos.push(...p);col.push(...c);seed.push(stuff);hold.push(h);open.push(o);return pos.length/3-1},
    // a sheet of rows and columns; round: the last column meets the first. Its good side is where columns and rows turn left.
    net(rows,cols,at,{round:ring=false,stuff=8,hold:h=()=>null}){const base=pos.length/3,n=ring?cols:cols+1;for(let i=0;i<=rows;i++)for(let j=0;j<n;j++){const [p,c,o]=at(i/rows,j/cols,i,j);this.point(p,c,o,typeof stuff==='function'?stuff(i,j):stuff,h(p,i,j))}
      for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=base+i*n+j,b=base+i*n+(j+1)%n,c=a+n,d=b+n;index.push(a,b,d,a,d,c)}return base}}
}
function facings(P){
  const n=P.pos.length,nor=new Float64Array(n),p=P.pos;for(let k=0;k<P.index.length;k+=3){const [a,b,c]=[P.index[k]*3,P.index[k+1]*3,P.index[k+2]*3],u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]],w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const q of [a,b,c])for(let j=0;j<3;j++)nor[q+j]+=w[j]}
  for(let v=0;v<n;v+=3){const l=hypot(nor[v],nor[v+1],nor[v+2])||1;nor[v]/=l;nor[v+1]/=l;nor[v+2]/=l}return nor
}
// ------------------------------------------------------------- the parts of one
// What a point shows: its colour (the shader squares it again) and how open it lies to the light. k: 1 on a ridge, 0 at the bottom of a crease. shade: how much light the cloth swallows.
const show=(c,k,shade=1)=>{k=max(0,min(1.15,k));return [c.map(v=>sqrt(max(0,min(1,v*(.50+.55*k))))),max(.02,min(1,(.10+.90*k)*shade))]}
const valley=t=>Math.pow(abs(sin(PI*t)),.72) // 0 in the crease, broad on top
const FAN=[.03,rim(PI)+.06,AXIS-wide(PI)-.05] // the folds run together where it is tied
// Broad folds: each begins at the band, runs slanting over the crown and is gathered at the knot. Their depth is in the cloth, so the light breaks on it and the outline shows it.
// Law: the coarser ones lie inside the finest one everywhere, because the shadow is cast by a coarser one and would else fall into the folds as black spots.
function crown(P,{q,cloth,folds=6,deep=.075,reach=1.7,bend=.55,seed=1}){
  const rows=q([19,10,5]),cols=q([80,44,16]),coarse=q([0,1,1])
  const at=(v,u)=>{const e=u*TAU-PI,a=e+.36*sin(e),p=dome(a,v),d=[p[0]-FAN[0],p[1]-FAN[1],p[2]-FAN[2]],s=hypot(...d),way=Math.atan2(d[0],d[1]+.10),t=way/PI*folds+bend*s+seed*.31+(grain(p[0]*1.7+seed*7,p[1]*1.7,p[2]*1.7,4)-.5)*1.0
    const big=.60+.75*grain(t*.9+seed*5,1,1,9),k=valley(t),amp=deep*big*smooth(.02,.40,s)*(1-.72*smooth(reach*.45,reach,s))*smooth(1.03,.84,v),dent=(grain(p[0]*1.7+seed,p[1]*1.7,p[2]*1.7+seed,6)-.45)*.080*smooth(0,.25,v);return {p,a,k,amp,l:hypot(p[0]-MID[0],p[1]-MID[1],p[2]-MID[2]),out:(k-.42)*amp+dent}}
  P.net(rows,cols,(v,u)=>{const {p,a,k,amp,l,out}=at(v,u);let up=out;if(coarse){for(let i=-2;i<=2;i++)for(let j=-3;j<=3;j++)up=min(up,at(max(0,min(1,v+i*.4/rows)),u+j*.30/cols).out);up-=.006}
    return [p.map((x,i)=>MID[i]+(x-MID[i])*(1+up/l)),...show(cloth(...p,a,v),mix(1,.26+.76*smooth(.05,.95,k),min(1,amp*24))*(.45+.55*smooth(0,.20,v)),cloth.shade)]},{round:true,stuff:cloth.stuff})
}
// A roll of cloth, twisted, and wound once round the head. off(a): its height over the lower edge. tw: how often its folds go round it on the way. lined: its under side is closed as far as the skin.
function band(P,{q,cloth,off,out=.030,tall=.070,thick=.055,folds=2,tw=9,seed=1,lined=false,steps=[72,40,16],sides=[9,6,4]}){
  const rows=q(sides)+(lined?1:0),cols=q(steps),less=q([0,.016,.024]),lay=typeof out==='function'?out:()=>out
  P.net(rows,cols,(v,u,i)=>{const a=u*TAU-PI;if(lined&&!i){const r=wide(a)-.20;return [[sin(a)*r,rim(a)+.005,AXIS+cos(a)*r],...show(cloth(0,1,0,a,0),.50,cloth.shade)]}
    if(lined)v=(i-1)/(rows-1);const b=(v-.5)*rad(218),w=.30*sin(a*3+seed*2)+.16*sin(a*7+seed),g=valley(folds*v+tw*u+w+seed*.37),o=off(a),h=rim(a)+o,lean=smooth(.10,.32,o)*.055,puff=.88+.26*grain(a*2.4+9,seed,1,12),r=wide(a)+lay(a)-lean-less+thick*puff*cos(b)*(.56+.50*g),y=h+(tall-less*.5)*puff*sin(b)*(.86+.17*g)+.010*sin(a*5+seed*3),p=[sin(a)*r,y,AXIS+cos(a)*r]
    return [p,...show(cloth(...p,a,0),g*(.40+.60*cos(b*.80)),cloth.shade)]},{round:true,stuff:cloth.stuff})
}
// The way a roll takes: low from the knot to one temple, up over the brow, and down again on the other side. to: the angle where it is highest.
const climb=(low,high,to,broad=80,back=.075)=>a=>{const d=a-rad(to),e=(d-TAU*round(d/TAU))/rad(broad);return mix(low,back,smooth(-.25,-1,cos(a)))+(abs(e)<1?(high-low)*Math.pow(cos(e*PI/2),2):0)}
// Three of them for one turban: one along the edge, and two that start at opposite temples and cross over the brow, the first over the second.
function wound(P,B,{seed,thick=.056,tall=.070,high=.27,tw=9,to=42}){
  band(P,{...B,lined:true,off:climb(.045,.060,-60,90,.060),tall:tall*.95,thick:thick*.95,tw,seed})
  band(P,{...B,off:climb(.085,high*.88,-to-6,84),tall:tall*.90,thick:thick*.90,tw:-tw+1,seed:seed+1,out:.020})
  band(P,{...B,off:climb(.080,high,to,78),tall,thick:thick*1.08,tw:tw-1,seed:seed+2,out:a=>.026+.036*smooth(rad(42),0,abs(a))})
}
// What lies on top of all three rolls has to climb with the first of them where they cross.
const over=n=>a=>n+.040*smooth(rad(46),0,abs(a))
// A braid: strands that go over each other, drawn as links that lean left and right in turn.
function cord(P,{q,colour,stuff=11,off,out=.098,fat=.021,links=42,shade=1}){
  const per=q([3,2,1]),cols=links*per,sides=q([5,4,3]),lay=typeof out==='function'?out:()=>out
  P.net(sides,cols,(v,u,i,j)=>{const a=u*TAU-PI,b=v*TAU,k=floor(j/per)%links,s=k%2?1:-1,t=(j%per)/per,w=per===1?1:t===0?.60:1.20,m=s*fat*.42*(per===1?0:sin(PI*t)),h=rim(a)+off(a)+m,lean=smooth(.10,.32,off(a))*.055,r=wide(a)+lay(a)-lean,x=cos(b)*fat*w,y=sin(b)*fat*w*1.2;return [[sin(a)*(r+x),h+y,AXIS+cos(a)*(r+x)],...show(colour,(per>1&&t===0?.32:1)*(.8+.3*hash(k,1)),shade)]},{round:true,stuff})
}
const along=(at,y,seg,n)=>{const v=max(0,(at[1]-y)/seg),k=min(n-1,floor(v)),f=min(1,v-k);return k>=n-1?[[n-1,1]]:[[k,1-f],[k+1,f]]}
// One tassel: a wound head, a bound neck, and a full skirt of threads that frays at the hem. Hung on thread `i`. A bead caps it.
function tassel(P,{q,i,long=.24,fat=.05,colour,neck=colour,bead=null,fray=.16,seed=1,shade=1}){
  const T=TIES[i],top=[...T.at],hold=p=>({thread:i,w:along(T.at,p[1],SEG,3)}),out=[sin(T.a),cos(T.a)]
  let y0=0;if(bead){const R=bead.r,c=[top[0]+out[0]*.036,top[1]-R*.3,top[2]+out[1]*.036],n=q([10,7,5]),m=q([7,5,3]);P.net(m,n,(v,u)=>{const e=(v-.5)*PI,b=u*TAU,k=cos(e);return [[c[0]+sin(b)*k*R,c[1]+sin(e)*R*.95,c[2]+cos(b)*k*R],bead.colour.map(sqrt),1]},{round:true,stuff:bead.stuff??4,hold});y0=R*1.05;top[0]+=out[0]*.024;top[2]+=out[1]*.024}
  const H=fat*.60,head=[[-2.1,.60],[-1.8,.62],[-1.5,.50],[-1.2,.82],[-.70,1],[-.20,.72],[0,.12]].filter((_,k)=>q([1,k%2===0||k===1?1:0,k===0||k===4||k===6?1:0])),n=q([9,6,4]),high=head[0][0]*H
  P.net(head.length-1,n,(v,u,r)=>{const [y,w]=head[r],b=u*TAU;return [[top[0]+sin(b)*w*H,top[1]-y0+y*H,top[2]+cos(b)*w*H],...show(y<-1.4?neck:colour,(y<-1.4?.25:.75)+.35*hash(seed,r,floor(u*n)),shade)]},{round:true,hold})
  const M=q([15,8,4]),ring=M*2,rows=q([3,2,1]),y1=top[1]-y0+high,L=long-(y0-high),R0=H*.56,R1=fat
  P.net(rows,ring,(v,u,r,c)=>{const w0=1-v,b=u*TAU,ridge=c%2===0,s=floor(c/2),e=w0*(1-fray*(ridge?hash(seed,s,5):.35+.9*hash(seed,s,6))*w0),w=mix(R0,R1,.82*(1-Math.pow((1-w0),3.4))+.18*w0)*(ridge?1.05+.20*hash(seed,s,9)*w0:.68),sway=(hash(seed,s,2)-.5)*fat*.45*w0*w0;return [[top[0]+sin(b)*w+sway*cos(b),y1-L*e,top[2]+cos(b)*w-sway*sin(b)],...show(colour,(ridge?1.1:.02)*(.76+.45*hash(seed,s,3)),shade)]},{round:true,hold,stuff:11})
  const base=P.count-ring*(rows+1),mid=P.point([top[0],y1-L*.70,top[2]],...show(colour,.03,shade),11,hold([0,y1-L*.70]));for(let c=0;c<ring;c++)P.index.push(base+(c+1)%ring,base+c,mid)
}
// The knot: a tight turn of cloth in the middle, a soft lobe to each side of it, and two short ends that hang on a thread of their own.
function knot(P,{q,cloth,big=1,end=.28,seed=1}){
  const K=KNOT,s0=cloth.shade
  for(const s of [1,-1]){const long=(s>0?.215:.180)*big,fat=(s>0?.098:.086)*big,rows=q([9,6,3]),n=q([16,9,5]) // from the middle out to the round end of the lobe
    P.net(rows,n,(v,u)=>{const t=s>0?1-v:v,b=u*TAU,puff=(.30+.70*smooth(0,.55,t))*sqrt(max(0,1-Math.pow(max(0,(t-.55)/.45),2))),g=valley(2.5*u*2+.35*sin(t*4)+seed*.2),R=fat*max(.02,puff)*(1-.24*(1-g)*(1-t*.55)),y=K[1]+.012-.085*t*t*big+cos(b)*R*1.02,z=K[2]-.010+.050*t-sin(b)*R*.80;return [[K[0]+s*(.010+long*t),y,z],...show(cloth(K[0]+s*t*.2,y,z,PI,0),(.12+.95*g)*(.35+.65*smooth(0,.35,t)),s0)]},{round:true,stuff:cloth.stuff})}
  const rows=q([6,4,3]),n=q([12,8,5]);P.net(n,rows,(v,u)=>{const e=(u-.5)*PI,b=v*TAU,g=valley(u*2.5+.2),R=.074*big*(.55+.45*cos(e))*(.88+.14*g);return [[K[0]+sin(e)*.050*big,K[1]+.004+cos(b)*R*1.12,K[2]-.022-sin(b)*R*.92],...show(cloth(K[0],K[1],K[2],PI,0),.25+.8*g,s0)]},{stuff:cloth.stuff})
  const at=[K[0],K[1]-.05,K[2]-.02],hold=p=>({thread:TIES.length,w:along(at,p[1],.095,4)})
  for(const s of [1,-1]){const L=(s>0?end:end*.72)*big,rows=q([6,4,2]),n=q([10,6,4]);P.net(rows,n,(v,u)=>{const w0=1-v,b=u*TAU,w=(.034+.046*smooth(0,.9,w0))*big,g=.5+.5*cos(b*4+s),cut=s*.045*sin(b)*w0,t=.018+.014*g*(1-w0*.4);return [[at[0]+s*(.022+.075*w0)*big+sin(b)*w,at[1]+.045-(L+cut)*w0,at[2]+cos(b)*t+s*.010-.012*sin(w0*4+s)],...show(cloth(at[0]+s*w0*.1,at[1]-w0*.2,at[2],PI,0),(.10+.9*g)*(.4+.6*smooth(0,.4,w0)),s0)]},{round:true,stuff:cloth.stuff,hold})}
}
// ------------------------------------------------------------- the stuffs
const cloth=(stuff,f,shade=1)=>Object.assign(f,{stuff,shade}),plain=(stuff,c,shade=1,deep=.10,size=26)=>cloth(stuff,(x,y,z)=>c.map(v=>v*(1-deep+2*deep*grain(x*size,y*size,z*size,3))),shade)
const heather=(c,seed,shade=1)=>cloth(8,(x,y,z)=>{const g=.55*grain(x*34,y*34,z*34,seed)+.45*hash(round(x*900),round(y*900),round(z*900));return c.map(v=>v*(.55+.9*g))},shade)
const velvet=(c,sheen)=>cloth(9,(x,y,z,a,v)=>{const g=grain(x*5,y*5,z*5,8);return mix3(c,sheen,smooth(.35,.85,g)*.55+.25*v)})
const camo=cloth(13,()=>[1,1,1]) // its pattern is as fine as the picture, so the shader draws it (../../wraps.patch.mjs)
const GOLD=[.42,.215,.018],WINE=[.115,.007,.016],OLIVE=[.060,.066,.012],CREAM=[.50,.41,.27],INK=[.0085,.0115,.0205],MOSS=[.083,.091,.021],COCOA=[.132,.057,.031]
const flat=v=>()=>v,wave=(m,d,k=1,s=0)=>a=>m+d*sin(a*k+s)
const strand=(P,q,list)=>list.forEach((t,n)=>tassel(P,{q,seed:n*17+3,...t}))
const BLACK=.42 // how much of the sky's light black cloth gives back, next to the others
export const MAKERS=Object.freeze([
  // 1. Heather grey, thick rolls, a thin dark braid, and small tassels of four colours here and there.
  (P,q)=>{const c=heather([.062,.0680,.0830],5),B={q,cloth:c};crown(P,{...B,folds:6,deep:.085,reach:2,seed:1});wound(P,B,{seed:1,thick:.060,tall:.074})
    cord(P,{q,colour:INK,shade:BLACK,off:climb(.050,.21,-20,95),out:over(.106),fat:.018});knot(P,B)
    strand(P,q,[[tie(15),GOLD],[tie(40),OLIVE],[tie(-40),CREAM],[tie(64),WINE],[tie(-64),GOLD],[tie(90),CREAM],[tie(-90),OLIVE],[tie(120),GOLD],[tie(-120),WINE],[tie(-31,.215),WINE],[tie(30,.20),CREAM],[tie(-60,.15),GOLD],[tie(57,.145),OLIVE]].map(([i,colour])=>({i,colour,neck:colour.map(v=>v*.5),long:.235,fat:.054,fray:.10})))},
  // 2. Plain black with a soft shine: broad folds that run back to the knot, a few black tassels at the temples.
  (P,q)=>{const c=plain(10,[.0080,.0115,.0215],BLACK,.08),B={q,cloth:c};crown(P,{...B,folds:7,deep:.095,reach:2.1,bend:.8,seed:2.4});wound(P,B,{seed:4,thick:.056,tall:.084,tw:6,high:.29})
    knot(P,{...B,big:1.18,end:.30});strand(P,q,[40,-40,64,-64,90,-90].map((d,n)=>({i:tie(d),colour:INK,shade:BLACK,long:n<2?.26:.38,fat:.070})))},
  // 3. Muted camouflage, one thick olive cord, fuzzy olive tassels.
  (P,q)=>{const B={q,cloth:camo};crown(P,{...B,folds:6,deep:.074,reach:2,seed:4});wound(P,B,{seed:7,thick:.052,tall:.066,tw:8})
    band(P,{q,cloth:plain(8,[.066,.070,.0192],1,.2),off:climb(.090,.200,12,100),tall:.042,thick:.046,tw:30,seed:8,out:over(.066),steps:[108,60,20],sides:[7,5,4]});knot(P,B)
    strand(P,q,[15,-15,40,-40,64,-64,90,-90,120,-120].map((d,n)=>({i:tie(d),colour:MOSS,long:n<2?.23:.28,fat:.074,fray:.36})).concat([[-60,.15],[-31,.215],[30,.20],[57,.145]].map(([d,u])=>({i:tie(d,u),colour:MOSS,long:.22,fat:.066,fray:.36}))))},
  // 4. Brown velvet with a copper sheen, a brown braid, soft brown tassels, two of them low at the back.
  (P,q)=>{const c=velvet([.053,.0185,.0088],[.133,.051,.0235]),B={q,cloth:c};crown(P,{...B,folds:7,deep:.088,reach:2,bend:.7,seed:5.2});wound(P,B,{seed:10,thick:.058,tall:.076,tw:7,high:.28})
    cord(P,{q,colour:[.048,.0195,.011],off:climb(.055,.24,30,95),out:over(.112),fat:.025});knot(P,B)
    strand(P,q,[[15,.24],[-40,.26],[64,.42],[-64,.42],[90,.40],[-90,.40],[152,.40],[-152,.40]].map(([d,long])=>({i:tie(d),colour:COCOA,neck:[.050,.020,.012],long,fat:.082})))},
  // 5. Black, a black braid, and small bronze beads that each cap a black tassel, some low and some high.
  (P,q)=>{const c=plain(12,[.0080,.0118,.0225],BLACK,.12),B={q,cloth:c},bronze=[.62,.27,.070];crown(P,{...B,folds:6,deep:.080,reach:1.9,seed:3.1});wound(P,B,{seed:13,thick:.058,tall:.074,tw:8})
    cord(P,{q,colour:INK,shade:.8,off:a=>.055+.170*Math.pow(max(0,cos(a)),1.5),out:over(.106),fat:.022});knot(P,B)
    strand(P,q,[[tie(-31,.215),.30],[tie(30,.20),.30],[tie(-60,.15),.38],[tie(57,.145),.38],[tie(90),.36],[tie(-90),.36],[tie(120),.35],[tie(-120),.35]].map(([i,long])=>({i,colour:INK,shade:BLACK,long,fat:.074,bead:{r:.046,colour:bronze}})))},
  // 6. Charcoal, and long black tassels all the way round.
  (P,q)=>{const c=heather([.0258,.0298,.0392],15,.90),B={q,cloth:c};crown(P,{...B,folds:6,deep:.084,reach:2,seed:6});wound(P,B,{seed:16,thick:.054,tall:.064,high:.25})
    knot(P,B);strand(P,q,LOW.flatMap((d,n)=>[d,-d].map(e=>({i:tie(e),colour:[.014,.015,.020],shade:BLACK,long:[.27,.31,.46,.46,.44,.42][n],fat:[.074,.080,.098,.098,.094,.088][n]}))))}
])
// One of the six, at one of the three levels: places, facings, colours (as doll.mjs keeps them), what each point is made of, and what holds it (null: the head).
export function weave(n,level){const P=piece(),q=l=>l[level];MAKERS[n](P,q);return {pos:P.pos,nor:facings(P),tan:P.col.map(v=>v*2-1),index:P.index,count:P.count,seed:P.seed,hold:P.hold,open:P.open}}
// ------------------------------------------------------------- the hair and the head under it
// Law: a turban holds the hair. Each lock keeps its own form and is laid in as one piece, until it comes out under the lower edge at the temple, the ear or the nape;
//      what would be over the edge lies inside, and what nobody can see any more is not drawn. The face is not touched.
const kept=new WeakMap()
export function laid(full,wool){
  if(kept.has(full))return kept.get(full)
  const {pos,index,count,group,groups}=full,P=Float64Array.from(pos),N=full.nor,up=Int32Array.from({length:count},(_,i)=>i),find=i=>{while(up[i]!==i)i=up[i]=up[up[i]];return i},seen=new Map(),isWool=v=>group[v]===wool
  for(let v=0;v<count;v++)if(isWool(v)){const k=[0,1,2].map(j=>round(pos[v*3+j]*2000)).join();if(seen.has(k))up[find(v)]=find(seen.get(k));else seen.set(k,v)}
  for(let t=0;t<index.length;t+=3)if(isWool(index[t])){up[find(index[t])]=find(index[t+1]);up[find(index[t+2])]=find(index[t+1])}
  const locks=new Map();for(let v=0;v<count;v++)if(isWool(v)){const r=find(v);if(!locks.has(r))locks.set(r,[]);locks.get(r).push(v)}
  const gone=new Uint8Array(count),around=v=>Math.atan2(P[v*3],P[v*3+2]-AXIS)
  for(const L of locks.values()){if(L.length>250)continue // the dark cap under the hair
    let low=L[0];for(const v of L)if(P[v*3+1]<P[low*3+1])low=v
    let a=around(low),h=rim(a)
    const over=P[low*3+1]-(h-.10)
    if(over>0){if(abs(a)<rad(48)){for(const v of L)gone[v]=1;continue}const d=over+.10+.22*hash(low,3);for(const v of L)P[v*3+1]-=d} // too short to be seen: at the temples and behind it is drawn down, over the brow it is tucked in
    let n=0,x=0,z=0;for(const v of L)if(abs(P[v*3+1]-(rim(around(v))-.05))<.09){n++;x+=P[v*3];z+=P[v*3+2]-AXIS}
    if(n){x/=n;z/=n;const r=hypot(x,z),e=Math.atan2(x,z),want=wide(e)-.045,d=max(0,r-want)*.86;for(const v of L){P[v*3]-=sin(e)*d;P[v*3+2]-=cos(e)*d}}
  }
  for(let v=0;v<count;v++)if(isWool(v)&&!gone[v]){const a=around(v),t=smooth(rim(a)-.10,rim(a)+.03,P[v*3+1]);if(t>0){const r=hypot(P[v*3],P[v*3+2]-AXIS),y=P[v*3+1],to=min(r,max(.1,wide(a)-.08-max(0,y-.95)*1.0)),k=mix(1,to/r,t);P[v*3]*=k;P[v*3+2]=AXIS+(P[v*3+2]-AXIS)*k;if(y>1.30)P[v*3+1]=1.30}}
  const hid=new Uint8Array(count);for(let v=0;v<count;v++)hid[v]=gone[v]||groups[group[v]][0]==='head'&&under(P[v*3],P[v*3+1],P[v*3+2])>(P[v*3+1]>rim(around(v))+.06?0:.035)?1:0
  const out={pos:P,nor:N,hid,gone};kept.set(full,out);return out
}
// The doll at one level with the hair laid under: the same points, without the triangles nobody sees, and without points no triangle uses.
export function covered(full,part,wool){
  const {pos,hid,gone}=laid(full,wool),index=[];for(let t=0;t<part.index.length;t+=3){const [a,b,c]=[part.index[t],part.index[t+1],part.index[t+2]];if(gone[a]||gone[b]||gone[c]||hid[a]&&hid[b]&&hid[c])continue;index.push(a,b,c)}
  const to=new Int32Array(part.count).fill(-1),from=[];for(const v of index)if(to[v]<0){to[v]=from.length;from.push(v)}
  const take=(s,n)=>{const o=new Float64Array(from.length*n);from.forEach((v,i)=>{for(let k=0;k<n;k++)o[i*n+k]=s[v*n+k]});return o}
  return {pos:take(pos,3),nor:take(part.nor,3),tan:take(part.tan,3),group:Uint8Array.from(from,v=>part.group[v]),groups:part.groups,index:Uint32Array.from(index,v=>to[v]),count:from.length}
}

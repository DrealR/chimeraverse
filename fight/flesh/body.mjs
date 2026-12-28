import {KIN} from './kin.mjs'
import {dress} from './doll.mjs'
// Turns the sculpt into triangles that hang on bones: one buffer for each person at each of three levels.
// Rule: every point keeps where it was at rest, so detail stays on the skin while the body moves.
// Mass: the face gets the finest net, then hands, then plates; cloth and hair are laid piece by piece.
import {BONES} from '../pose.mjs'
import {plates} from '../figure.mjs'
import {dice} from '../build.mjs'
import {net,lines,sweep,smooth,slope,volume,plate,meet} from './clay.mjs'
import {joints,build,marks,head,hand,anatomy,clothing,body,boots,shells,hem,parted} from './sculpt.mjs'
const {hypot,abs,min,max,sin,cos,atan2,PI,floor,round,sqrt}=Math
export const MATS=Object.freeze(['skin','body','plate','gold','light','hair','eye','lid','boot','blade','teeth','sheet','grip','brow'])
export const MAT=Object.freeze(Object.fromEntries(MATS.map((m,i)=>[m,i])))
export const RIG=BONES.length
const extra=['eyeA','eyeB','lidUA','lidUB','lidLA','lidLB','knuckleA','tipsA','thumbA','footA','footB','toesA','toesB','blade','hilt']
export const SLOTS=Object.freeze({...Object.fromEntries(BONES.map((b,i)=>[b,i])),...Object.fromEntries(extra.map((b,i)=>[b,RIG+i])),plates:RIG+extra.length,threads:RIG+extra.length+plates.length})
// Loose things hang on threads: the first knot is held by a bone, the rest are left to the air.
const kept=new Map(),once=f=>{const m=new Map();return k=>{if(!m.has(k))m.set(k,f(k));return m.get(k)}}
export function keepBody(b){const key=b.kind+b.level;if(!kept.has(key))kept.set(key,b)}
export const threads=once(kind=>{
  const J=joints(kind),H=J.head,P=J.pelvis,B=build[kind],[hx,,hz]=B.hip,out=[];let slot=SLOTS.threads
  const t=(name,bone,at,n,seg,o={})=>{out.push({name,bone,at,n,seg,slot,hair:false,r:.05,...o});slot+=n}
  if(KIN[kind])KIN[kind].threads({t,J,H,P,B,hx,hz});else
  if(kind==='aster'){t('tail','head',[0,H[1]+.40,H[2]-.315],9,.135,{hair:true,r:.045});for(const s of [-1,1])t('lock'+(s<0?'A':'B'),'head',[s*.172,H[1]+.27,H[2]+.085],5,.085,{hair:true,r:.02})
    for(const x of [-.15,0,.15])t('front'+x,'pelvis',[x,P[1]+.05,hz+.062-abs(x)*.12],6,.200);for(const x of [-.20,0,.20])t('back'+x,'pelvis',[x,P[1]+.06,-hz-.058+abs(x)*.14],7,.215);for(const s of [-1,1])t('scarf'+(s<0?'A':'B'),'chest',[s*.075,J.chest[1]+.90,-.205],8,.185,{r:.04})}
  else{for(const x of [-.17,-.085,0,.085,.17])t('mane'+x,'head',[x,H[1]+.13,H[2]-.245+abs(x)*.28],6,.125,{hair:true,r:.05})
    for(const x of [-.22,0,.22])t('front'+x,'pelvis',[x,P[1]+.05,hz+.075-abs(x)*.14],6,.185);for(const x of [-.40,-.2,0,.2,.40])t('back'+x,'pelvis',[x,P[1]+.06,-hz-.070+abs(x)*.22],8,.200)
    for(const s of [-1,1])for(const z of [.10,-.13])t('side'+s+z,'pelvis',[s*(hx+.085),P[1]+.05,z],6,.170)}
  return out
})
export const PALM=Object.freeze([0,-.17,0]) // from the wrist to the middle of the grip, where the hand closes on it
export const HELD=Object.freeze([SLOTS.blade,SLOTS.hilt]) // all that is in the sword hand. Whoever empties it takes the grip and the guard away too, not the steel alone
export const MOUTH=Object.freeze([0,-.17,.24]) // from the wrist to where the blade leaves the guard
export const slots=kind=>{const l=threads(kind).at(-1);return l.slot+l.n}
// Where every bone stands at rest, in the same numbers as the triangles.
export const stand=once(kind=>{const J=joints(kind),M=marks(kind),h=J.head,g=build[kind].hand,w=J.wristA,o=new Float64Array(slots(kind)*3),put=(i,v)=>o.set(v,i*3);BONES.forEach((b,i)=>put(i,J[b]))
  for(const [s,x] of [['A',-1],['B',1]]){for(const n of ['eye','lidU','lidL'])put(SLOTS[n+s],[h[0]+x*M.eye[0],h[1]+M.eye[1],h[2]+M.eye[2]]);const a=J['ankle'+s];put(SLOTS['foot'+s],a);put(SLOTS['toes'+s],[a[0],a[1]-.13,a[2]+.27])}
  put(SLOTS.knuckleA,[w[0]-.022*g,w[1]-.196*g,0]);put(SLOTS.tipsA,[w[0]-.004*g,w[1]-.296*g,0]);put(SLOTS.thumbA,[w[0]+.004*g,w[1]-.05*g,.058*g]);{const b=J.wristB;put(SLOTS.blade,[b[0]+MOUTH[0],b[1]+MOUTH[1],b[2]+MOUTH[2]]);put(SLOTS.hilt,[b[0]+PALM[0],b[1]+PALM[1],b[2]+PALM[2]])}
  plates.forEach((p,i)=>put(SLOTS.plates+i,J[plateBone(kind,p)]));for(const t of threads(kind))for(let k=0;k<t.n;k++)put(t.slot+k,[t.at[0],t.at[1]-t.seg*k,t.at[2]]);return o})
// The broken sun at Oro's back: its middle, the gold ring, and the thin one of light inside it.
// Reading: what of the light shows from straight ahead, past his shoulders and beside his head, in radians from the top. Measured on this body.
export const RING=Object.freeze({at:joints('oro').chest[1]+.74,z:-.66,R:.70,r:.70-.105,low:1.0385,top:.4276})
export const plateBone=(kind,p)=>p.startsWith('wing')?'back':shells(kind)[p].bone
// ------------------------------------------------------------- who carries which piece of skin
function hold(kind){
  const J=joints(kind),s=J.shoulderB,e=J.elbowB,w=J.wristB,h=J.hipB,k=J.kneeB,a=J.ankleB,c=J.chest,H=J.head,oro=kind==='oro',side=s[0]-(oro?.24:.16),out=oro?.10:.02,below=parted(kind)
  return (x,y,z)=>{const q=abs(x),S=x<0?'A':'B',o=[],put=(b,v)=>{if(v>.004)o.push([SLOTS[b],v])}
    const low=smooth(s[1]-.32,s[1]-.12,y),wide=.022+low*(oro?.15:.10),edge=side+out*below(y)+(w[0]-s[0]+.16-(build[kind].gap??.16))*max(0,min(1,(s[1]-y)/(s[1]-w[1]))),arm=y>w[1]-.2?smooth(edge-wide,edge+wide,q):0
    if(arm>0){const el=smooth(e[1]+.09,e[1]-.09,y);put('shoulder'+S,arm*(1-el));put('elbow'+S,arm*el)}
    const rest_=1-arm;if(rest_>0){const leg=smooth(h[1]+.13,h[1]-.15,y),t=smooth(c[1]-.17,c[1]+.17,y),n=smooth(H[1]-.24,H[1]-.02,y);if(leg>0){const kn=smooth(k[1]+.10,k[1]-.10,y),an=smooth(a[1]+.10,a[1]-.03,y);put('hip'+S,rest_*leg*(1-kn));put('knee'+S,rest_*leg*kn*(1-an));put('foot'+S,rest_*leg*an)}
      put('pelvis',rest_*(1-leg)*(1-t));put('chest',rest_*(1-leg)*t*(1-n));put('head',rest_*(1-leg)*t*n)}
    return o}
}
const foot=kind=>{const a=joints(kind).ankleB,H=hold(kind);return (x,y,z)=>{const t=smooth(a[2]+.20,a[2]+.33,z)*smooth(a[1],a[1]-.05,y);if(!(t>0))return H(x,y,z);const S=x<0?'A':'B';return [[SLOTS['foot'+S],1-t],[SLOTS['toes'+S],t]]}}
// ------------------------------------------------------------- the buffer
export function mould(kind,level){
  const pos=[],nor=[],tan=[],bone=[],weight=[],tag=[],index=[],parts=[],air=clothing(kind)
  const shadeOf=(x,y,z,n)=>{let a=0;for(const [h,w] of [[.035,.34],[.10,.36],[.24,.30]])a+=w*max(0,min(1,(h-air(x+n[0]*h,y+n[1]*h,z+n[2]*h))/h));return 1-min(.92,a)}
  return {pos,index,parts,add(name,g,{mat,plate=255,edge=null,who,seed=0,shell=false,tangent=null,ao=null,sheet=false}){
    const base=pos.length/4,from=index.length
    for(let v=0;v<g.count;v++){const x=g.pos[v*3],y=g.pos[v*3+1],z=g.pos[v*3+2],n=[g.nor[v*3],g.nor[v*3+1],g.nor[v*3+2]],E=edge?edge(x,y,z,v):.3;pos.push(...[x,y,z,E].map(q=>max(-32767,min(32767,round(q*8192)))));nor.push(...n)
      const T=tangent?tangent(v):g.tan?[g.tan[v*3],g.tan[v*3+1],g.tan[v*3+2]]:[0,-1,0];tan.push(...T.map(q=>round(max(-1,min(1,q))*127)),g.uv?round(g.uv[v*2]*127):0)
      const b=(typeof who==='function'?who(x,y,z,v):[[who,1]]).sort((p,q)=>q[1]-p[1]).slice(0,4),all=b.reduce((s,q)=>s+q[1],0),W=b.map(q=>floor(q[1]/all*255));W[0]+=255-W.reduce((s,q)=>s+q,0);for(let k=0;k<4;k++){bone.push(b[k]?.[0]??0);weight.push(W[k]??0)}
      tag.push(mat,plate,round(255*(ao===null?shadeOf(x,y,z,n):typeof ao==='function'?ao(v):ao)),typeof seed==='function'?seed(v):seed)}
    for(const i of g.index)index.push(base+i);parts.push({name,mat,plate,shell,sheet,from,count:index.length-from})},
    done(){const count=pos.length/4,N=new Uint32Array(count);for(let v=0;v<count;v++){const f=q=>round(max(-1,min(1,q))*511)&1023;N[v]=f(nor[v*3])|f(nor[v*3+1])<<10|f(nor[v*3+2])<<20}
      return {kind,level,count,bones:slots(kind),pos:Int16Array.from(pos),nor:N,tan:Int8Array.from(tan),bone:Uint8Array.from(bone),weight:Uint8Array.from(weight),tag:Uint8Array.from(tag),index:Uint32Array.from(index),parts}}}
}
export const STRIDE=28 // bytes for one point: place 8, facing 4, grain 4, bones 4, shares 4, tags 4
const shift=(g,x,y,z)=>{for(let v=0;v<g.count;v++){g.pos[v*3]+=x;g.pos[v*3+1]+=y;g.pos[v*3+2]+=z}return g}
const flip=g=>{const n=g.count,o={...g,pos:Float64Array.from(g.pos),nor:Float64Array.from(g.nor),index:[]};if(g.tan)o.tan=g.tan.map((v,i)=>i%3?v:-v);for(let v=0;v<n;v++){o.pos[v*3]*=-1;o.nor[v*3]*=-1}for(let k=0;k<g.index.length;k+=3)o.index.push(g.index[k],g.index[k+2],g.index[k+1]);return o}
export const onto=(d,p,off=0)=>{const g=[0,0,0];let [x,y,z]=p;for(let k=0;k<14;k++){const h=d(x,y,z)-off;slope(d,x,y,z,.004,g);const l=Math.pow(g[0],2)+Math.pow(g[1],2)+Math.pow(g[2],2)||1;x-=g[0]*h/l*.8;y-=g[1]*h/l*.8;z-=g[2]*h/l*.8}return [x,y,z]}
const oval=(w,t)=>(_,u)=>[w*cos(u*2*PI),t*sin(u*2*PI)]
function globe(r,n,m,from=-PI/2,to=PI/2,wide=PI){const pos=[],nor=[],uv=[],index=[];for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const a=from+(to-from)*i/m,b=-wide+2*wide*j/n,d=[cos(a)*sin(b),sin(a),cos(a)*cos(b)];pos.push(...d.map(v=>v*r));nor.push(...d);uv.push(j/n,i/m)}for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+1,c=a+n+1;index.push(a,b,c+1,a,c+1,c)}return {pos,nor,uv,index,count:pos.length/3}}
// A lid is a slice of a ball a little larger than the eye. It turns about the line through both corners, so it closes the way a lid does.
function lid(r,n,m,up){const g=globe(r,n,m,0,1.75,PI);const pos=[],nor=[],uv=[],index=[];for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){const a=PI*j/n,b=(i/m)*1.9,d=[-cos(a),sin(a)*sin(b),sin(a)*cos(b)],s=up?1:-1;pos.push(d[0]*r,d[1]*r*s,d[2]*r);nor.push(d[0],d[1]*s,d[2]);uv.push(j/n,i/m)}
  for(let i=0;i<m;i++)for(let j=0;j<n;j++){const a=i*(n+1)+j,b=a+1,c=a+n+1;up?index.push(a,b,c+1,a,c+1,c):index.push(a,c+1,b,a,c,c+1)}return {pos,nor,uv,index,count:pos.length/3}}
// ------------------------------------------------------------- hair, lock by lock
const hue=kind=>kind==='aster'
function comb(M,kind,level){
  const J=joints(kind),K=marks(kind),H=head(kind),h=J.head,r=dice(kind==='aster'?6061:6062),T=threads(kind),HEAD=SLOTS.head,sk=K.skull,[a,b,c]=K.scale,n=[1,.36,.13][level],steps=[10,6,3][level],sides=[4,3,3][level],fat=[1,1.6,2.7][level]
  const chest=anatomy(kind),skin=(dir,off)=>{const l=hypot(...dir);return onto(H,dir.map((v,k)=>sk[k]+v/l*.24),off)},lay=(path,w,thin,who,mat=MAT.hair,ends=[.55,1.4],st=steps,sd=sides)=>M.add('hair',sweep({steps:st,sides:sd,at:t=>{const p=path(t);return [p[0]+h[0],p[1]+h[1],p[2]+h[2]]},rim:(t,u)=>{const s=(ends[0]+(1-ends[0])*smooth(0,.18,t))*max(.04,1-Math.pow(t,ends[1])*.97),q=u*2*PI;return [w*s*cos(q),thin*s*(.35+.65*s)*sin(q)]},up:[0,0,-1],cap:false}),{mat,who,seed:floor(r()*255),edge:null,ao:v=>.55+.45*(sin(PI*min(1,v/((sd+1)*(st+1)))))}),root=(q,lift)=>lift*smooth(-.04,.34,q)-.005*(1-smooth(0,.16,q))
  // where a lock is held: by the head until it leaves the head, then by the knots it passes
  const along=(t,x,y)=>{const v=max(0,(t.at[1]-y)/t.seg),k=min(t.n-1,floor(v)),f=min(1,v-k);return k>=t.n-1?[[t.slot+t.n-1,1]]:[[t.slot+k,1-f],[t.slot+k+1,f]]}
  if(KIN[kind])KIN[kind].hair({M,J,K,H,h,r,T,HEAD,sk,level,skin,along,sweep,shift,globe,onto,MAT,SLOTS});else
  if(kind==='aster'){
    const tail=T[0],G=[tail.at[0]-h[0],tail.at[1]-h[1],tail.at[2]-h[2]],many=floor(138*n)
    for(let i=0;i<many;i++){ // from the hairline back over the skull, through the ring, and down
      const u=(i+.5)/many*2-1,row=r(),phi=u*2.15,rise=.50+.62*row*(1-abs(u)*.35)-.20*Math.pow(abs(u),3),d0=[sin(phi)*cos(rise),sin(rise),cos(phi)*cos(rise)],d1=[G[0]-sk[0],G[1]-sk[1],G[2]-sk[2]],lift=.010+.022*r(),len=.62+.38*r(),sway=(r()-.5)*.10,wide=.062*sqrt(r()),ang=r()*2*PI,L=tail.seg*(tail.n-1)
      lay(t=>{const s=.42;if(t<s){const q=t/s,g=q*q*(3-2*q),dir=d0.map((v,k)=>v*(1-g)+d1[k]/.31*g);dir[1]+=.35*sin(PI*q);const p=skin(dir,root(q,lift)+.016*sin(PI*q)*smooth(0,.3,q)),near_=smooth(.75,1,q);return p.map((v,k)=>v+(G[k]+[cos(ang)*.022,sin(ang)*.022,0][k]-v)*near_)}const q=(t-s)/(1-s),bulge=sin(PI*min(1,q*1.15))*.75+.25;return [G[0]+cos(ang)*(.022+wide*bulge)+sway*q*q,G[1]+sin(ang)*.022*(1-q)-L*len*q,G[2]+sin(ang)*(.0+wide*bulge)*.8]},.0128*fat*(.7+.6*r()),.0055*fat,(x,y,z)=>{const back=smooth(h[2]+G[2]+.10,h[2]+G[2]+.01,z)*smooth(h[1]+G[1]+.012,h[1]+G[1]-.05,y);return back<=0?[[HEAD,1]]:[[HEAD,1-back],...along(tail,x,y).map(([s,w])=>[s,w*back])]},MAT.hair,[.15,2.6],steps,3)}
    for(const th of [T[1],T[2]]){const S=th.at[0]<0?-1:1,R=th.at.map((v,k)=>v-h[k]),L=th.seg*(th.n-1);for(let i=0;i<max(2,floor(11*n));i++){const e=(r()-.5)*.05,f=(r()-.5)*.04,len=.55+.45*r(),out=.012+.02*r();lay(t=>[R[0]+S*(out*sin(PI*min(1,t*1.3)))+e*t*.6,R[1]+.035*(1-t)-L*len*t,R[2]+f*(.4+.6*t)],.0105*fat,.0045*fat,(x,y,z)=>{const g=smooth(th.at[1]+.01,th.at[1]-.03,y);return [[HEAD,1-g],...along(th,x,y).map(([s,w])=>[s,w*g])]})}}
    M.add('hair',shift(sweep({steps:[14,8,5][level],sides:[8,5,4][level],at:t=>[cos(t*2*PI)*.046,sin(t*2*PI)*.016,sin(t*2*PI)*.043],rim:oval(.010,.017),up:[0,1,0],cap:false}),tail.at[0],tail.at[1]-.028,tail.at[2]-.012),{mat:MAT.gold,who:tail.slot,ao:.9})
  }else{
    const five=T.filter(t=>t.hair),many=floor(124*n)
    for(let i=0;i<many;i++){const u=(i+.5)/many*2-1,row=r(),phi=u*2.35,rise=.70+.75*row-.42*Math.pow(abs(u),2),d0=[sin(phi)*cos(rise),sin(rise),cos(phi)*cos(rise)],x1=u*.19+(r()-.5)*.05,near_=five.reduce((p,q)=>abs(q.at[0]-x1)<abs(p.at[0]-x1)?q:p),R=near_.at.map((v,k)=>v-h[k]),d1=[x1-sk[0],R[1]-sk[1]+.01,R[2]-sk[2]],lift=.012+.045*r(),len=.55+.45*r(),L=near_.seg*(near_.n-1),curl=(r()-.5)*.07,wave=r()*6,z0=(r()-.35)*.06
      lay(t=>{const s=.40;if(t<s){const q=t/s,g=q*q*(3-2*q),dir=d0.map((v,k)=>v*(1-g)+d1[k]/.30*g);dir[1]+=.45*sin(PI*q);dir[2]-=.12*sin(PI*q);const p=skin(dir,root(q,lift)+.02*sin(PI*q)*smooth(0,.3,q)),e=smooth(.7,1,q),w=[x1,R[1]+.02,R[2]-z0*.0];return p.map((v,k)=>v+(w[k]-v)*e)}const q=(t-s)/(1-s);return [x1*(1+.35*sin(PI*q*.8))+curl*sin(q*5+wave)*q,R[1]+.02-L*len*q,R[2]-z0*sin(PI*min(1,q+.05))-.03*sin(q*6+wave)*q]},.0150*fat*(.7+.6*r()),.0072*fat,(x,y,z)=>{const g=smooth(near_.at[1]+.02,near_.at[1]-.06,y)*smooth(h[2]-.02,h[2]-.13,z);return g<=0?[[HEAD,1]]:[[HEAD,1-g],...along(near_,x,y).map(([s,w])=>[s,w*g])]},MAT.hair,[.18,2.2],steps,3)}
    const beard=floor(80*n);for(let i=0;i<beard;i++){const u=(i+.5)/beard*2-1,row=r(),x=u*.150,low=-.028+.060*row+.09*u*u,z=.175-.55*x*x/.15-.10*u*u,p0=onto(H,[x*a,low,z*c],.002),len=(.085+.13*(1-Math.pow(abs(u),1.5)))*(.65+.5*r()),bend=(r()-.5)*.035,over=.007+.010*r();lay(t=>{const p=[p0[0]*(1-.38*t)+bend*sin(t*4),p0[1]-len*t,p0[2]+.030*sin(PI*t*.7)-.018*t*t],W=p.map((v,k)=>v+h[k]);for(let s=0;s<4;s++){const d=chest(...W);if(d<over*min(1,t*4))W[2]+=(over*min(1,t*4)-d)*1.15}return [p[0],p[1],W[2]-h[2]]},.0082*fat*(.7+.6*r()),.0050*fat,HEAD,MAT.brow,[.22,1.9],steps,3)}
    const lip=floor(22*n);for(let i=0;i<lip;i++){const S=i%2?1:-1,v=r(),p0=onto(H,[S*(.006+.030*v)*a,.101-.006*v,.215*c],.002),out=.045+.03*r();lay(t=>{const q=[p0[0]+S*out*t,p0[1]-.018*t-.030*t*t,p0[2]-.040*t*t+.004];return q},.0072*fat,.0042*fat,HEAD,MAT.brow,[.6,2])}
  }
  // brows: short hairs that stand up by the nose and lie down toward the temple
  const arch=q=>.2735+.019*sin(PI*q*.64)-.013*q,on=(S,q,y)=>onto(H,[S*(.026+.108*q)*a,y,(.190-.055*q*q)*c],.0022),oro=kind==='oro'
  if(level===2)for(const S of [-1,1])lay(t=>on(S,t,arch(t)),oro?.0088:.0060,.0036,HEAD,MAT.brow,[.5,2.4])
  else for(const S of [-1,1])for(let i=0;i<[34,8][level];i++){const N=[34,8][level],v=(i+.5)/N,dq=(.09+.11*v)*(level?1.8:1),dy=.013*Math.pow((1-v),1.6)-.003*v+(r()-.5)*.004,y0=-.0045*(1-v)+(r()-.5)*.005*(1-.5*v);lay(t=>{const q=min(1.05,v+dq*(t-.35));return on(S,q,arch(q)+y0+dy*t)},(oro?.0036:.0027)*(level?2.3:1),(oro?.0024:.0018)*(level?1.4:1),HEAD,MAT.brow,[.35,1.6],[4,3][level],3)}
}
// ------------------------------------------------------------- loose cloth
function drape(M,kind,level){
  const T=threads(kind),rows=[22,11,5][level],cols=[12,5,2][level],by=n=>T.filter(t=>t.name.startsWith(n)),oro=kind==='oro'
  const sheet=(list,{pleat=.018,wide=.05,cut=0,fork=0,seed=0,taper=0})=>{const pos=[],nor=[],uv=[],index=[],where=[],W=list.length>1?list.length-1:1,C=cols*W,one=list.length===1
    for(let i=0;i<=rows;i++)for(let j=0;j<=C;j++){const u=j/C*W,k=min(W-1,floor(u)),f=u-k,A=list[k],B=one?A:list[k+1],L=A.seg*(A.n-1)*(1-f)+B.seg*(B.n-1)*f,v=i/rows,x0=one?A.at[0]+(j/C-.5)*2*wide*(1-taper*v):A.at[0]+(B.at[0]-A.at[0])*f,side=one?0:(j/C-.5)*2*wide*v,z=A.at[2]+(B.at[2]-A.at[2])*f,p=pleat*(.25+v)*sin(j/C*PI*2*(one?1.5:2.2*W)+seed),down=L*v*(1-cut*Math.pow(abs(j/C*2-1),2)*v)-fork*L*v*max(0,1-abs(j/C*2-1)*3),y=A.at[1]+(B.at[1]-A.at[1])*f-down
      const out=abs(z)<.18&&!one?[Math.sign(A.at[0]),0]:[0,Math.sign(z)||1];pos.push(x0+(out[0]?out[0]*p:side),y,z+(out[1]?out[1]*p:0));nor.push(0,0,0);uv.push(j/C,v);const g=min(A.n-1.0001,down/A.seg),q=floor(g),e=g-q;where.push(one?[[A.slot+q,1-e],[A.slot+q+1,e]]:[[A.slot+q,(1-e)*(1-f)],[A.slot+q+1,e*(1-f)],[B.slot+q,(1-e)*f],[B.slot+q+1,e*f]])}
    const n=C+1;for(let i=0;i<rows;i++)for(let j=0;j<C;j++){const a=i*n+j;index.push(a,a+n,a+1,a+1,a+n,a+n+1)}
    for(let k=0;k<index.length;k+=3){const [a,b,c]=[index[k],index[k+1],index[k+2]].map(v=>v*3),u=[0,1,2].map(q=>pos[b+q]-pos[a+q]),v=[0,1,2].map(q=>pos[c+q]-pos[a+q]),w=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const p of [a,b,c])for(let q=0;q<3;q++)nor[p+q]+=w[q]}
    for(let v=0;v<nor.length;v+=3){const l=hypot(nor[v],nor[v+1],nor[v+2])||1;nor[v]/=l;nor[v+1]/=l;nor[v+2]/=l}
    M.add('sheet',{pos,nor,uv,index,count:pos.length/3},{mat:MAT.sheet,sheet:true,who:(x,y,z,v)=>where[v].map(q=>[...q]),edge:(x,y,z,v)=>{const j=v%n,i=floor(v/n);return min(min(j,C-j)/C*(one?wide*2:.2*W),(1-i/rows)*list[0].seg*(list[0].n-1))},ao:v=>.62+.38*(floor(v/n)/rows),seed:floor(40+seed*30)})}
  if(KIN[kind])KIN[kind].cloth({T,by,sheet});else
  if(oro){sheet(by('front'),{pleat:.020,wide:.04,cut:.10,seed:.4});sheet(by('back'),{pleat:.030,wide:.10,cut:.12,seed:1.1});for(const s of [-1,1])sheet(T.filter(t=>t.name.startsWith('side'+s)),{pleat:.020,cut:.08,seed:2+s})}
  else{sheet(by('front'),{pleat:.014,wide:-.03,cut:-.0,fork:.0,seed:.2});sheet(by('back'),{pleat:.020,wide:.05,cut:.34,seed:1.2});for(const t of by('scarf'))sheet([t],{pleat:.014,wide:.075,taper:.45,seed:t.at[0]<0?.3:2.1})}
}
// ------------------------------------------------------------- horns, feathers, rays, blades
function forge(M,kind,level){
  const J=joints(kind),oro=kind==='oro',c=J.chest[1],h=J.head,at=n=>plates.indexOf(n),q=[1,.5,.28][level],S_=(v,least)=>max(least,round(v*q)),piece=(plate,g,mat,ao=null)=>M.add('plate '+plate,g,{mat,plate:at(plate),who:SLOTS.plates+at(plate),shell:true,ao})
  if(KIN[kind])KIN[kind].gear({J,B:build[kind],level,S_,piece,sweep,shift,flip,globe,MAT,front:(x,y)=>{const d=body(kind);let z=.8;while(z>-.2&&d(x,y,z)>0)z-=.006;return z}});else
  if(!oro){
    for(const s of [-1,1]){const horn=sweep({steps:S_(80,9),sides:S_(14,4),at:t=>{const R=.158*Math.pow((1-t),.75)+.040,a=-.55+t*2*PI*1.28,w=smooth(0,.15,t);return [.278*(.30+.70*w)+.150*Math.pow(t,1.2),.300+R*cos(a)-.085*(1-w),-.085-R*sin(a)-.05*(1-w)]},rim:(t,u)=>{const R=(.060*Math.pow((1-t),.72)+.005)*(.7+.3*smooth(0,.12,t))*(1+.032*sin(Math.pow(t,.8)*100)*(level?0:1)),k=u*2*PI;return [R*cos(k)*.92,R*sin(k)*(1+.16*cos(k))]},up:[1,0,0]});piece('head',shift(s<0?flip(horn):horn,...h),MAT.gold)
      const boss=sweep({steps:S_(6,2),sides:S_(18,5),at:t=>[.200+.062*t,.372,-.015],rim:(t,u)=>{const R=max(.006,.070*sqrt(1-Math.pow(t,2.4)));return [R*cos(u*2*PI),R*sin(u*2*PI)]},up:[0,1,0]});piece('head',shift(s<0?flip(boss):boss,...h),MAT.gold)}
    for(const [w,s] of [['wingA',-1],['wingB',1]])for(let j=0;j<4;j++){const L=[1.36,1.22,1.02,.78][j],lean=[1.12,.72,.33,-.08][j],g=sweep({steps:S_(22,5),sides:S_(12,4),at:t=>{const a=lean-.42*t*t,l=L*t;return [.16+.03*j+cos(a)*l*.86,c+.70-.105*j+sin(a)*l,-.335-.055*j*0-.10*sin(PI*t*.6)-.17*t-.018*j]},rim:(t,u)=>{const W=.088*(.45+.55*smooth(0,.22,t))*max(.03,1-Math.pow(smooth(.45,1,t),1.4)),k=u*2*PI;return [.0145*(1-.5*t)*cos(k),W*sin(k)]},up:[-.6,.8,0]});piece(w,s<0?flip(g):g,j%2?MAT.plate:MAT.gold,.9)}
  }else{
    const O=[0,RING.at,RING.z],{R,r}=RING;for(const [w,s] of [['wingA',-1],['wingB',1]]){const ring=sweep({steps:S_(44,8),sides:S_(12,4),at:t=>{const a=PI/2-PI*t;return [O[0]+cos(a)*R+.0005,O[1]+sin(a)*R,O[2]]},rim:oval(.052,.026),up:[0,0,1],cap:false});piece(w,s<0?flip(ring):ring,MAT.gold,.95)
      const inner=sweep({steps:S_(36,7),sides:S_(8,3),at:t=>{const a=PI/2-PI*t;return [O[0]+cos(a)*r,O[1]+sin(a)*r,O[2]+.004]},rim:oval(.013,.012),up:[0,0,1],cap:false});piece(w,s<0?flip(inner):inner,MAT.light,1)
      for(let j=0;j<8;j++){const a=PI/2-PI*(j+.5)/8,L=j%2?.25:.46,ray=sweep({steps:S_(14,4),sides:S_(10,4),at:t=>{const b=a+.11*sin(t*PI*(j%2?1:2))*smooth(0,.45,t),l=R+.012+(L+.023)*t;return [O[0]+cos(b)*l,O[1]+sin(b)*l,O[2]]},rim:(t,u)=>{const W=(.046+.024*sin(PI*min(1,t*1.7)))*Math.pow((1-t),.72)+.002,k=u*2*PI;return [.018*(1-t*.8)*cos(k),W*sin(k)]},up:[-sin(a),cos(a),0]});piece(w,s<0?flip(ray):ray,j%2?MAT.gold:MAT.plate,.95)}
      const arm=sweep({steps:S_(10,2),sides:S_(8,4),at:t=>[.05+t*.53,O[1]-.16+.50*t*t,-.47-.19*sin(t*PI/2)],rim:oval(.026,.020),up:[0,1,0]});piece(w,s<0?flip(arm):arm,MAT.gold,.8)}
    for(let j=-3;j<=3;j++){const a=j*.36,Z=h[2],y=h[1]+.365,z0=cos(a)*.265+Z-.02,x0=sin(a)*.262,L=.20-.030*abs(j),g=sweep({steps:S_(13,3),sides:S_(8,4),at:t=>[x0*(1+.20*t),y-.01+L*t,z0+.030*t-.05*t*t],rim:(t,u)=>{const W=.027*Math.pow((1-t),.75)+.0015,k=u*2*PI;return [W*cos(k),.011*(1-.6*t)*sin(k)]},up:[sin(a),0,cos(a)]});piece('head',g,MAT.gold,.95)}
  }
  // the saber: a handle that fills the fist, and the mouth of it
  if(KIN[kind]?.open)return // her hand is open: she carries light, and no blade
  const w=J.wristB,o=[w[0]+PALM[0],w[1]+PALM[1],w[2]+PALM[2]],who=SLOTS.hilt,put=(g,mat,edge=null)=>M.add('blade',shift(g,...o),{mat,who:mat===MAT.blade?SLOTS.blade:who,ao:1,edge})
  put(sweep({steps:S_(20,3),sides:S_(10,4),at:t=>[0,0,-.24+.47*t],rim:(t,u)=>{const R=(oro?.034:.027)*(1+(level?0:.07)*sin(t*70)),k=u*2*PI;return [R*.9*cos(k),R*1.08*sin(k)]},up:[0,1,0]}),MAT.grip)
  put(sweep({steps:S_(10,3),sides:S_(12,4),at:t=>[0,0,-.32+.10*t],rim:(t,u)=>{const R=(oro?.060:.046)*sin(PI*(.12+.76*t)),k=u*2*PI;return [R*cos(k),R*sin(k)]},up:[0,1,0]}),MAT.gold)
  // No blade is made here: the light is, by whoever draws it (stage.mjs). Three claws stand round the mouth it comes out of, one for each head of a chimera.
  for(let n=0;n<3;n++){const a=PI/2+n*PI*2/3,R=oro?.066:.054;put(sweep({steps:S_(12,3),sides:S_(8,4),at:t=>{const r=R*(.62+.62*sin(PI*min(1,t*.72)))+.012*t;return [cos(a)*r,sin(a)*r,.175+.155*t]},rim:(t,u)=>{const W=(oro?.020:.016)*(1-.72*t),k=u*2*PI;return [W*cos(k),W*1.5*sin(k)]},up:[-sin(a),cos(a),0]}),MAT.gold)}
}
// Law: where a band ends or a ridge has its crest, a row of the mesh runs along it. A row that stood nearer than `room` to one of these makes way.
const NONE={rows:[],ramps:[]}
const through=(ys,{rows,ramps},room)=>rows.length?Float64Array.from([...ys].filter((y,i)=>i===0||i===ys.length-1||rows.every(r=>abs(r-y)>room)&&!ramps.some(([a,b])=>y>a&&y<b)).concat(rows).sort((a,b)=>a-b)):ys
// Law: no layer may cut the one below it: a corner that would is lifted out along the shortest way.
const above=(d,g,room,when=()=>true)=>{for(let v=0;v<g.count;v++){const q=[g.pos[v*3],g.pos[v*3+1],g.pos[v*3+2]];if(d(...q)<room&&when(...q))g.pos.set(onto(d,q,room*1.15),v*3)}return g}
// Law: a leg ends just under its ankle, inside the boot, so no foot can come through a sole.
const shin=kind=>{const d=body(kind),end=joints(kind).ankleB[1]-.02;return (x,y,z)=>{const t=d(x,y,z);return y<end+.1?meet(t,end-y,.015):t}}
// ------------------------------------------------------------- everything, at one level
const FINE=[1,2.05,4.75]
function make(kind,level){
  if(KIN[kind]?.doll){const M=mould(kind,level);forge(M,kind,level);dress(M,kind,level,{J:joints(kind),SLOTS,T:threads(kind)});return M.done()} // a finished doll: nothing is sculpted
  const J=joints(kind),K=marks(kind),B=build[kind],f=FINE[level],M=mould(kind,level),H=J.head,far=J.shoulderB[0],oro=kind==='oro',g=B.hand,edge=hem(kind)
  const side=far+.26*(oro?1.35:1),deep=oro?.66:.44,low=J.ankleB[1]+.02,top=J.shoulderB[1]+(oro?.42:.34),s=.0340*f*(oro?1.26:1)
  {const n=above(anatomy(kind),net(shin(kind),through(lines(-side,side,s),{rows:level===2?[J.wristB[0],J.ankleB[0]].flatMap(v=>[-v,v]):[],ramps:[]},s*.36),lines(J.ankleB[1]-.06,top,s),lines(-deep,max(deep,.56),s),{steep:4}),.0065,(x,y,z)=>edge(x,y,z)>.02);M.add('body',n,{mat:MAT.body,edge:along(edge,body(kind)),who:hold(kind)})}
  // the head's rows sit closest across the lips and the eyes, and one always runs through the slit between the lips, or a coarse net would step over it and close the mouth
  const rows_=(e,E,b)=>{const o=[];let y=-.31;while(y<.56){o.push(y);const q=y/b,lips=q>.040&&q<.094,eyes=q>.180&&q<.246,out=max(0,-.055-q,q-.285);y+=(e+(E-e)*min(1,out/.12))*(lips?.52:eyes?.74:1)}o.push(.56);const slit=.067*b;return Float64Array.from([...o.filter(v=>abs(v-slit)>e*.36),slit].sort((p,q)=>p-q))}
  {const e=.0104*f,E=.029*min(f,2.4),n=shift(net(head(kind),lines(-.27,.27,e,E,-.135*K.scale[0],.135*K.scale[0]),rows_(e,E,K.scale[1]),lines(-.31,.33,e,E,.10,.31)),...H),by=hold(kind);M.add('head',n,{mat:MAT.skin,who:(x,y,z)=>{const t=smooth(H[1]-.20,H[1]-.03,y);return [[SLOTS.head,t],[SLOTS.chest,1-t]]}})}
  for(const s2 of ['A','B']){const e=.0146*f*(oro?1.3:1)*(level===2?.72:1),w=J['wrist'+s2],d=hand(kind+' '+s2),k=s2==='B'?-1:1,G=net(d,lines(-.16*g,.16*g,e),lines((s2==='B'?-.33:-.47)*g,.20*g,e),lines(-.15*g,.19*g,e)),n=shift(k<0?flip(G):G,...w)
    M.add('hand'+s2,n,{mat:MAT.skin,who:s2==='B'?(x,y)=>{const t=smooth(w[1]+.08,w[1]+.0,y);return [[SLOTS.elbowB,1-t],[SLOTS.wristB,t]]}:(x,y,z)=>{const u=(x-w[0])/g,v=(y-w[1])/g,q=z/g,th=smooth(.072,.098,q+max(0,v+.10)*.4)*(v>-.235?1:0)*smooth(-.02,-.07,v),kn=smooth(-.170,-.222,v)*(1-th),ti=smooth(-.272,-.318,v)*(1-th),wr=smooth(.08/g,0,v);return [[SLOTS.elbowA,(1-wr)],[SLOTS.wristA,wr*(1-kn-th>0?1-kn-th:0)],[SLOTS.thumbA,wr*th],[SLOTS.knuckleA,wr*max(0,kn-ti)],[SLOTS.tipsA,wr*ti]]}})}
  {const b=boots(kind),a=J.ankleB,e=.027*f*(level===2?.85:1),R=.19*B.leg,n=net(b,lines(a[0]-R,a[0]+R,e),lines(a[1]-.24,a[1]+.36,e),lines(-R,.52,e));for(const k of [-1,1])M.add('boot',k<0?flip(n):n,{mat:MAT.boot,edge:b.edge,who:foot(kind)})}
  // armour
  for(const [name,p] of Object.entries(shells(kind))){if(KIN[kind]?.bare.includes(name))continue;const i=plates.indexOf(name),mirror=name.endsWith('A'),e=.0258*f*(oro?1.36:1)*(name==='heart'||name==='head'?.62:name==='belly'?.80:1),[x0,y0,z0,x1,y1,z1]=mirror?[-p.box[3],p.box[1],p.box[2],-p.box[0],p.box[4],p.box[5]]:p.box
    const crest=(a,b,k,o=NONE)=>level<2?through(lines(a,b,e),{rows:[...o.rows,...k],ramps:o.ramps},e*.45):lines(a,b,e),air=clothing(kind),n=plate(p.top,p.edge,crest(x0,x1,p.keel.x),crest(y0,y1,p.keel.y,p),crest(z0,z1,p.keel.z),{steep:p.steep,deep:p.deep-.004,ramps:level<2?p.ramps:[],rows:[3,2,1][level],weld:e*.08,lift:(q,room)=>air(...q)<room-.0005?onto(air,q,room):q});M.add('plate '+name,n,{mat:name==='heart'?MAT.light:MAT.plate,plate:i,edge:(x,y,z,v)=>n.hem[v],who:SLOTS.plates+i,shell:true})}
  // eyes, lids, teeth
  const eye=(s,n)=>[H[0]+s*K.eye[0],H[1]+K.eye[1],H[2]+K.eye[2]]
  for(const [S,s] of [['A',-1],['B',1]]){const m=[1,.5,.3][level];M.add('eye',shift(globe(K.ball,max(8,round(28*m)),max(5,round(18*m))),...eye(s)),{mat:MAT.eye,who:SLOTS['eye'+S],ao:.92});if(level<2)for(const [n,up,r] of [['lidU',true,1.085],['lidL',false,1.075]])M.add('lid',shift(lid(K.ball*r,round(20*m),round(10*m),up),...eye(s)),{mat:MAT.lid,who:SLOTS[n+S],ao:.85,edge:(x,y,z,v)=>floor(v/(round(20*m)+1))/round(10*m)*.07})}
  if(level<2)for(const [y,t] of [[.0815,1],[.0525,-1]]){const n=level?14:42,G=sweep({steps:n,sides:level?4:8,at:u=>{const a=(u-.5)*2.1;return [sin(a)*.050*K.scale[0],y*K.scale[1],.110*K.scale[2]+cos(a)*.052]},rim:(u,k)=>{const q=k*2*PI,gap=level?1:.86+.14*min(1,abs(sin(u*n/3.5*PI))*3);return [.0055*gap*cos(q),.0118*gap*sin(q)]},up:[0,1,0]});M.add('teeth',shift(G,...H),{mat:MAT.teeth,who:SLOTS.head,ao:.8})}
  forge(M,kind,level);comb(M,kind,level);drape(M,kind,level);return M.done()
}
// Law: a cord is sewn along the skin, so its width is measured along the skin: the way to the hem over how squarely the hem crosses there.
const along=(edge,d)=>{const e=.002,rise=(f,x,y,z)=>[f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e)].map(q=>q/(2*e))
  return (x,y,z)=>{const w=edge(x,y,z);if(abs(w)>.12)return w;const g=rise(edge,x,y,z),m=rise(d,x,y,z),l=hypot(...m)||1,s=(g[0]*m[0]+g[1]*m[1]+g[2]*m[2])/l;return max(-.3,min(.3,w/max(.2,hypot(...g.map((q,k)=>q-s*m[k]/l)))))}}
export function grow(kind,level=0,{fresh=false}={}){if(typeof kind!=='string'||!Object.hasOwn(build,kind)||![0,1,2].includes(level))throw new RangeError('aster or oro, level 0, 1 or 2');const k=kind+level;if(fresh)return make(kind,level);if(!kept.has(k))kept.set(k,make(kind,level));return kept.get(k)}
// Law: the space a closed skin holds, times how heavy a body is for its size, is what it weighs.
export function space(kind){const b=grow(kind,1),P=new Float64Array(b.count*3);for(let v=0;v<b.count;v++)for(let k=0;k<3;k++)P[v*3+k]=b.pos[v*4+k]/8192;const of=(...names)=>b.parts.filter(p=>names.includes(p.name)).reduce((s,p)=>s+abs(volume(P,b.index.subarray(p.from,p.from+p.count))),0)
  let sheet=0;for(const p of b.parts)if(p.sheet)for(let k=p.from;k<p.from+p.count;k+=3){const [a,c,d]=[b.index[k],b.index[k+1],b.index[k+2]].map(v=>v*3),u=[0,1,2].map(q=>P[c+q]-P[a+q]),w=[0,1,2].map(q=>P[d+q]-P[a+q]);sheet+=hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2}
  return {body:of('body','head','handA','handB'),hair:of('hair'),blade:of('blade'),sheet}}

// The planet with a hole through it, from outside and from its own ground. It is drawn by the game's sky pass, pixel by pixel, from the numbers crack.mjs gives.
//
// Shape: PIECES directions cut the ball into pieces. A place belongs to the direction nearest to it, so every piece is a wedge that reaches to the middle, and all its sides are flat.
//        A ray meets a wedge exactly, so there is nothing to step through: smooth edges at every size, and the back of every piece is real.
// Light: the outside keeps its sea and its land. The inside is rock that glows, more the deeper it is. In the middle burns what is left of the light that went in.
import {crack,gone,pieces,flown,PIECES,BACK} from './crack.mjs'
import {ridden,topOf} from './ride.mjs'
import {welling} from './way-out.mjs'
const {hypot,max,min,exp,sin,floor}=Math,N=PIECES,zero=n=>new Float32Array(n)
// Some pieces are larger than others. The same numbers cut the lines on the ball and the sides of the pieces.
export const BIG=Array.from({length:N},(_,k)=>{const v=sin(k*91.7+2.3)*43758.5453;return .20*(v-floor(v))})
let list=null,tint=()=>[1,.6,.3]
export function feed(broken,hue){list=broken;if(hue)tint=hue} // the page tells it which state to look at
const held=new Map
export const alongWith=(eye,worlds)=>ridden(eye,list,worlds) // where the eye is once the piece it stands on has moved
// What the sky pass needs. order: the worlds as they are drawn, the furthest first. eye: metres in the universe.
export function planetOf(order,worlds,eye){
  const on=list&&order.some(i=>list[i]);if(!on)return NONE
  const o={uKb:zero(16),uKx:zero(16),uKh:zero(12),uKo:zero(12),uKc:zero(12),uKp:zero(4*N*4),uKq:zero(4*N*4)}
  order.forEach((w,i)=>{const q=list[w];if(!q)return;const c=crack(q),W=worlds[w],h=hypot(eye[0]-W.at[0],eye[1]-W.at[1],eye[2]-W.at[2])-W.R,part=gone(q)?1:0,flash=q.mend==null?c.white:.85*exp(-(Math.pow(((q.mend-BACK+.62)/.24),2)))
    o.uKb.set([max(c.web,1e-3),c.light,part,c.sea],i*4);o.uKx.set([c.drift*(1-c.home),min(1,.07+h/(W.R*.4)),c.home,flash],i*4);o.uKh.set(q.hole,i*3);o.uKo.set(q.out,i*3)
    const g=q.by>=0?tint(q.by):[1.5,.7,.3],m=max(...g,1e-3);o.uKc.set(g.map((v,k)=>v/m*.72+[1,.42,.12][k]*.38),i*3)
    let s=held.get(q);if(!s){s=pieces(q.hole,q.out);if(held.size>6)held.clear();held.set(q,s)}
    const top=topOf(q);s.forEach((d,k)=>{const f=flown(c,k,d);if(k===top)f.turn=0;o.uKp.set([...d,part?f.out:0],(i*N+k)*4);o.uKq.set([...f.axis,part?f.turn:0],(i*N+k)*4)})})
  return o
}
export const litSea=(sea,k,y,up)=>{const q=list?.[k];if(!q)return sea;const g=q.by>=0?tint(q.by):[1.5,.7,.3],m=max(...g,1e-3);return welling(sea,crack(q).light,y,g.map((v,j)=>v/m*.6+[1,.5,.2][j]*.4),up)} // the light of the cracks, seen through its sea
const NONE=Object.freeze({uKb:zero(16)})

export const GLSL=`
uniform vec4 uKb[4],uKx[4]; // how far the web has run, light in it, 1 once it is in pieces, how far the sea has sunk · s it has drifted, how wide its lines are drawn (thin for whoever stands on it), how far home, how white all of it is
uniform vec3 uKh[4],uKo[4],uKc[4]; // where the light went in, where it came out, whose it was
const float kBig[${N}]=float[${N}](${BIG.map(v=>v.toFixed(5)).join(',')});
uniform vec4 uKp[${4*N}],uKq[${4*N}]; // each piece: its way and how far out it is in radii · what it turns round and how far
float gOn=0.;vec3 gP,gL;
vec3 kSpin(vec3 v,vec3 a,float t){float c=cos(t),s=sin(t);return v*c+cross(a,v)*s+a*dot(a,v)*(1.-c);}
vec3 kHash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
// The cracks: x how near the edge of a large piece is, y the small web between them. Both in radians.
vec2 kWeb(int i,vec3 n){
 vec3 y_=(vec3(textureLod(uNoise,n.xy*1.9+.2,0.).r,textureLod(uNoise,n.yz*1.9+.5,0.).r,textureLod(uNoise,n.zx*1.9+.8,0.).r)-.5)*.13,w=n+y_*(1.-uKb[i].z);
 float a=-2.,b=-2.;vec3 A=n,B=n;for(int k=0;k<${N};k++){vec3 c=uKp[i*${N}+k].xyz;float q=dot(w,c)+kBig[k];if(q>a){b=a;B=A;a=q;A=c;}else if(q>b){b=q;B=c;}}
 vec3 s=(n+y_)*6.5,id=floor(s),f=s-id;float d1=9.,d2=9.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z),r=g+kHash(id+g+17.)*.9-f;float q=dot(r,r);if(q<d1){d2=d1;d1=q;}else if(q<d2)d2=q;}
 return vec2((a-b)/max(.05,length(A-B)),(sqrt(d2)-sqrt(d1))/6.5);}
vec3 kCrack(int i,vec3 n,float foot,float land,vec3 S,float mu,vec3 col){
 vec4 k=uKb[i];float in_=acos(clamp(dot(n,uKh[i]),-1.,1.)),out_=acos(clamp(dot(n,uKo[i]),-1.,1.)),far=min(in_,out_*1.15+.12),reach=k.x*1.95,px=foot/uW[i].x;
 float rough_=textureLod(uNoise,n.xz*2.3+n.y,0.).g;
 vec3 bed=vec3(.105,.085,.07)*(S*max(mu,0.)*.5+.05)*(.6+rough_);col=mix(col,bed,(1.-land)*k.w*.88); // the sea is gone, and you see what lay under it
 float m=smoothstep(reach,reach-.30,far+rough_*.35);if(m<=0.)return col;
 vec2 e=kWeb(i,n);float z=uKx[i].y,hot=exp(-far*2.2),w=max((.0045+.0075*k.x)*(1.+2.*hot)*z,px*1.1),v=max((.0014+.0022*k.x)*(1.+1.5*hot)*z,px*.9);
 float A=smoothstep(w,w*.35,e.x),H=exp(-e.x/(w*3.4)),a=smoothstep(v,v*.3,e.y)*smoothstep(.0,.30,k.x-.12)*(.35+.65*hot)*(1.-.7*k.z)*smoothstep(.30,.62,rough_+.3*hot),h=exp(-e.y/(v*4.))*(.25+.75*hot)*(1.-.5*k.z);
 col*=1.-.78*m*k.x*(1.-.35*k.z); // everything between them goes dark
 col+=m*k.y*(uKc[i]*(H*1.7+h*.5)+mix(uKc[i],vec3(1.),mix(.62,.22,k.z))*(A*mix(4.6,2.4,k.z)+a*1.9));
 float s=(.030+.028*k.x)*z*z,q=min(in_,out_*.72),rim=exp(-pow((q-s*2.1)/(s*.55),2.)); // the hole, white to its edge, and the wall it threw up
 col+=k.y*(vec3(1.,.97,.9)*6.*smoothstep(s,s*.7,q)+uKc[i]*2.2*exp(-q/(s*1.5))+rim*(.25+.5*rough_)*uKc[i]);
 return mix(col,vec3(9.,8.6,7.8),uKx[i].w*uKx[i].w);}
`
// After surface() exists: the pieces, one by one.
export const APART=`
vec3 kPieces(int i,vec3 d,vec3 bg,inout float dist){
 float R=uW[i].x,W=uKb[i].y,dr=uKx[i].x;vec3 o=-uC[i],col=bg;float b=dot(o,d),m2=dot(o,o)-b*b,best=1e9;if(m2>R*R*20.)return col;
 vec3 bh=vec3(0.),bd=d,bl=uSunAt[i],bn=vec3(0.);float kind=-1.;
 for(int k=0;k<${N};k++){vec4 q=uKp[i*${N}+k],x=uKq[i*${N}+k];vec3 g=q.xyz*R*.72,c=q.xyz*q.w*R+g,w=o-c;float B0=dot(w,d),C0=dot(w,w)-R*R*.56;if(B0*B0<C0||(C0>0.&&B0>0.))continue;
  vec3 P=kSpin(w,x.xyz,-x.w)+g,D=kSpin(d,x.xyz,-x.w);float B=dot(P,D),C=dot(P,P),H=B*B-C+R*R;if(H<0.)continue;
  float s=sqrt(H),t0=-B-s,t1=-B+s,on=0.;vec3 nn=vec3(0.);
  for(int j=0;j<${N};j++){if(j==k)continue;vec3 e=q.xyz-uKp[i*${N}+j].xyz;float dn=dot(D,e),dp=dot(P,e)+(kBig[k]-kBig[j])*R;if(dn>0.){float t=-dp/dn;if(t>t0){t0=t;nn=-e;on=1.;}}else if(dn<0.)t1=min(t1,-dp/dn);if(t1<=t0||t1<0.)break;}
  if(t1<=t0||t1<0.||t0>=best)continue;
  float ri=R*.40,r2=C+2.*B*t0+t0*t0;if(r2<ri*ri){t0=-B+sqrt(max(0.,B*B-C+ri*ri));on=2.;if(t0>=t1)continue;}
  if(t0<=0.||t0>=best)continue;best=t0;kind=on;bh=P+D*t0;bd=D;bl=kSpin(uSunAt[i],x.xyz,-x.w);bn=on>1.5?-normalize(bh):normalize(nn+vec3(1e-6));}
 if(kind>=0.){dist=best;float r=length(bh)/R;
  if(kind<.5){gOn=1.;gP=bh;gL=bl;col=surface(i,bd,best);gOn=0.;}
  else{vec3 n=bn,q=bh/R;float l=lod(best*uPix/R*256.*4.),a=tri(q*2.6,n,l),c=tri(q*9.,n,l+1.),layer=textureLod(uNoise,vec2(r*3.1+a*.22,.37),0.).r;
   n=normalize(n+(vec3(a,c,layer)-.5)*.7);float mu=max(dot(n,bl),0.),heat=smoothstep(.99,.40,r+(a-.5)*.16),vein=smoothstep(.045,.0,abs(c-.5))*smoothstep(.95,.6,r)*smoothstep(.45,.62,a);
   vec3 rock=mix(vec3(.20,.135,.10),vec3(.075,.06,.058),layer)*(.30+.7*c);if(r>.98)rock=mix(uLand[i],vec3(.30,.25,.21),.5)*(.6+.6*a);
   col=rock*(vec3(1.,.93,.82)*3.*mu*.55+.05)+W*(mix(vec3(.62,.05,.008),vec3(1.9,.72,.17),heat*heat)*heat*heat*(.5+2.*c*c)+uKc[i]*vein*(.25+1.3*heat));}
 }
 float open=best>-b?1.:.0,soft=exp(-m2/(R*R*.012)),wide=exp(-sqrt(m2)/(R*.34)); // what is left of the light, in the middle of them
 if(b<0.)col+=W*(open*(vec3(1.,.93,.80)*7.*soft+uKc[i]*.9*wide)+(1.-open)*uKc[i]*.10*wide);
 float dn=dot(d,uKh[i]),tr=dot(uC[i],uKh[i])/(abs(dn)<1e-4?1e-4:dn);if(tr>0.&&tr<best){vec3 q=(d*tr-uC[i])/R;float rr=length(q),rc=1.22+1.5*(1.-exp(-dr*.16)),th=.03+.006*dr,u=(rr-rc)/th,n1=tri(q*7.+dr*.003,uKh[i],0.),n2=textureLod(uNoise,vec2(rr*7.,n1*.3),0.).g,a=exp(-u*u)*(1.-uKx[i].z)*smoothstep(0.,.6,dr);
  col+=a*(mix(uKc[i],vec3(1.,.9,.75),n2)*(.12+.9*W)*pow(n1*1.5,3.)*n2*1.6*exp(-dr*.02));}
 col+=uKx[i].w*(vec3(1.,.95,.85)*9.*smoothstep(R*1.25,R*.2,sqrt(m2))+uKc[i]*2.*exp(-max(0.,sqrt(m2)-R)/(R*.35)))*(b<0.?1.:0.);
 return col;}
`

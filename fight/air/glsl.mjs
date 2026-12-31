import {tideFS} from '../games/harbor/shoreline.mjs'
// The air again, in the shader's words. `../air.mjs` holds the laws and says where each comes from.
// Every name starts with air, every picture is read through airGet or airTex, so the reads can be counted by the shader itself.
//
// A host may say, before this text:  AIR_SKY(d) its own sky.  AIR_FAR(d) the colour haze takes along d.  AIR_LIT(p) its own sun test.  AIR_MIRROR(p,n,rough) the city upside down in the water, rough being the spread of the slopes too small to see (rgb, how much).
const f=(v,n=9)=>{const s=String(Number(v.toPrecision(n)));return /[.e]/.test(s)?s:s+'.'}
export const glslOf=(Q,C)=>`
#ifdef AIR_COUNT
int airReads=0;
#define airGet(s,c) (airReads++,texelFetch(s,c,0))
#define airTex(s,c) (airReads++,textureLod(s,c,0.))
#else
#define airGet(s,c) texelFetch(s,c,0)
#define airTex(s,c) textureLod(s,c,0.)
#endif
${tideFS.replaceAll("textureLod(","airTex(").replaceAll(",0.).r",").r").replaceAll(",0.).g",").g")}uniform vec2 airAim;uniform vec3 airSun,airSunCol,airMean,airDome,airHalo,airAway,airGround,airTint;
uniform float airT,airPix,airPock,airBend,airClear;uniform vec2 airMid;
uniform sampler2D airShade;uniform vec3 airShadeA,airShadeB;uniform vec2 airShadeLo; // the sun map
uniform sampler2D airKnotA${Q.knots>4?',airKnotB':''};uniform vec2 airPx;               // the shafts, small and soft
uniform int airClouds,airRings,airTubes;
uniform vec4 airCloud[${Q.clouds}],airInk[${Q.clouds}];uniform vec2 airTorn[${Q.clouds}];
uniform vec3 airAxis,airU,airV;uniform vec3 airRain;uniform vec4 airTube[${Q.tubes}],airTubeB[${Q.tubes}];uniform int airDry[${Q.tubes}];
uniform vec4 airWave[${Q.waves}],airLean[${Q.waves}],airSwingX,airSwingZ,airSwingP,airSea;uniform int airWetN;uniform vec4 airWet[6];uniform vec4 airRing[${Q.rings}];uniform vec4 airRingT[${Q.rings*C.PLACES/4}];uniform vec2 airEdge;
const float airPI=3.141592653589793;
float airKnow[${Q.knots}];
float airStep(float a,float b,float x){float t=clamp((x-a)/(b-a),0.,1.);return t*t*(3.-2.*t);}
float airBright(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
uint airHash(int x,int y,int z){uint h=uint(x)*374761393u+uint(y)*668265263u+uint(z)*1442695041u;h=(h^(h>>13))*1274126177u;return h^(h>>16);}
float airRnd(uint h){return float(h>>8)/16777216.;}
float airSoft(vec3 p){vec3 q=floor(p),f=p-q;f=f*f*(3.-2.*f);ivec3 i=ivec3(q);
#define airAt(a,b,c) airRnd(airHash(i.x+a,i.y+b,i.z+c))
 return mix(mix(mix(airAt(0,0,0),airAt(1,0,0),f.x),mix(airAt(0,1,0),airAt(1,1,0),f.x),f.y),mix(mix(airAt(0,0,1),airAt(1,0,1),f.x),mix(airAt(0,1,1),airAt(1,1,1),f.x),f.y),f.z);}
float airPhase(float mu,float g){float x=max(1.+g*g-2.*g*mu,1e-6);return (1.-g*g)/(4.*airPI*x*sqrt(x));}
vec3 airLow(vec3 d){return normalize(vec3(d.x,max(d.y,.03),d.z));}
#ifndef AIR_SKY
vec3 airSky(vec3 d,float mu){float u=clamp(d.y,0.,1.),z=u>0.?exp(${f(C.DOME)}*log(u)):0.,g=max(0.,(airPhase(mu,${f(C.FORWARD)})-airAim.x)*airAim.y)/(1.+${f(C.THIN)}*max(0.,u-${f(C.LOW)}));
 return mix(mix(airAway,airDome,z)+airHalo*g,airGround,airStep(0.,.16,-d.y)*.85);}
#define AIR_SKY(d) airSky(d,dot(d,airSun))
#define AIR_FAR(d) airSky(airLow(d),dot(d,airSun))
#endif
#ifndef AIR_FAR
#define AIR_FAR(d) AIR_SKY(airLow(d))
#endif
#ifndef AIR_LIT
float airLit(vec3 p){ivec2 c=ivec2(floor((vec2(dot(p,airShadeA),dot(p,airShadeB))-airShadeLo)/${f(C.TEXEL)})),n=textureSize(airShade,0);if(c.x<0||c.y<0||c.x>=n.x||c.y>=n.y)return 1.;return dot(p,airSun)>airGet(airShade,c).r-.05?1.:0.;}
#define AIR_LIT(p) airLit(p)
#endif
#ifndef AIR_MIRROR
#define AIR_MIRROR(p,n,rough) vec4(0.)
#endif

// haze and shafts
float airOver(float y0,float y1,float D){float u=(y1-y0)/${f(C.HAZE_HIGH)};return ${f(C.HAZE)}*airClear*D*exp(-y0/${f(C.HAZE_HIGH)})*(abs(u)<.01?1.-u*.5+u*u/6.:(1.-exp(-u))/u);}
float airKeeps(vec3 eye,vec3 d,float s){return exp(-airOver(max(0.,eye.y),max(0.,eye.y+d.y*s),s));}
void airShafts(vec3 eye,vec3 d,float jitter){float L=0.,T=0.,was=1.;for(int i=0;i<${Q.march};i++){float u=(float(i)+jitter)/${f(Q.march)},v=float(i+1)/${f(Q.march)},e=${f(C.REACH)}*v*v,now=airKeeps(eye,d,e),w=was-now;was=now;T+=w;L+=AIR_LIT(eye+d*(${f(C.REACH)}*u*u))*w;if((i+1)%${Q.march/Q.knots}==0)airKnow[i/${Q.march/Q.knots}]=T>0.?L/T:1.;}}
float airShare(float t){float u=sqrt(clamp(t/${f(C.REACH)},0.,1.))*${f(Q.knots)}-1.;int i=clamp(int(floor(u)),0,${Q.knots-1});return mix(airKnow[i],airKnow[min(${Q.knots-1},i+1)],clamp(u-float(i),0.,1.));}
void airRemember(vec2 uv){vec4 a=airTex(airKnotA,uv);${Q.knots>4?'vec4 b=airTex(airKnotB,uv);':''}for(int i=0;i<${Q.knots};i++)airKnow[i]=${Q.knots>4?'i<4?a[i]:b[i-4]':'a[i]'};}
vec3 airGlow(vec3 sky,float share,float lit){float k=(1.-share)*airBright(sky)/max(airBright(airMean),1e-6);return sky-(sky-min(sky,airMean*k))*(1.-lit);}

// clouds
float airThrough(vec4 b,float k,vec3 o,vec3 d,float t0,float t1){vec3 v=o-b.xyz;float m=-dot(v,d),h2=b.w*b.w-(dot(v,v)-m*m);if(h2<=0.)return 0.;float h=sqrt(h2),a=clamp(t0-m,-h,h),c=clamp(t1-m,-h,h),r2=b.w*b.w;
 // in shares of the ball, so a phone's floats hold it
 float H=h2/r2,A=a/b.w,B=c/b.w;return max(0.,k*b.w*(B*(H*H-H*B*B*2./3.+B*B*B*B/5.)-A*(H*H-H*A*A*2./3.+A*A*A*A/5.)));}
float airLump(vec4 b,vec2 s,vec3 p){if(s.y<=0.)return 1.;vec3 q=(p-b.xyz)/b.w*2.6+s.x*vec3(3.,7.,3.);float n=airSoft(q);${Q.torn>1?'n=n*.64+airSoft(q*2.7+11.)*.36;':''}return 1.+s.y*(max(0.,1.+${f(C.LUMP)}*(n-.5))*${f(C.EVEN[Q.torn>1?1:0])}-1.);}
float airThick[${Q.clouds}];float airCut[${Q.cuts+1}];
vec2 airWhere(float u,vec3 eye,vec3 d,float t0,float wide,float all){float q=min(all,-log(1.-u*(1.-exp(-${f(C.SHARE)}*all)))/${f(C.SHARE)});int i=0;while(i<${Q.cuts-1}&&airCut[i+1]<q)i++;float a=t0+wide*float(i),b=a+wide,ca=airCut[i],cb=airCut[i+1],c;
 for(int j=0;j<2;j++){c=a+(b-a)*clamp((q-ca)/max(cb-ca,1e-9),0.,1.);float n=ca;for(int k=0;k<airClouds;k++)if(airThick[k]>0.)n+=airThrough(airCloud[k],airThick[k],eye,d,a,c);if(n<q){a=c;ca=n;}else{b=c;cb=n;}}
 return vec2(q,a+(b-a)*clamp((q-ca)/max(cb-ca,1e-9),0.,1.));}
// light it gives, what is left of what was behind, and where it stands
void airSmoke(vec3 eye,vec3 d,float far,float turn,out vec3 light,out float left,out float at){
 light=vec3(0.);left=1.;at=far;float t0=far,t1=0.;
 for(int k=0;k<airClouds;k++){airThick[k]=0.;vec4 b=airCloud[k];vec3 o=eye-b.xyz;float m=-dot(o,d),h2=b.w*b.w-dot(o,o)+m*m;if(h2<=0.)continue;float h=sqrt(h2);if(m+h<=0.||m-h>=far)continue;
  float e=0.;for(int j=0;j<${Q.torn};j++)e+=airLump(b,airTorn[k],eye+d*(m+h*${Q.torn>1?'(float(j)*.66-.33)':'0.'}))/${f(Q.torn)};airThick[k]=airInk[k].w*e;t0=min(t0,max(0.,m-h));t1=max(t1,min(far,m+h));}
 if(t0>=t1)return;float wide=(t1-t0)/${f(Q.cuts)};airCut[0]=0.;
 for(int i=0;i<${Q.cuts};i++){float n=0.;for(int k=0;k<airClouds;k++)if(airThick[k]>0.)n+=airThrough(airCloud[k],airThick[k],eye,d,t0+wide*float(i),t0+wide*float(i+1));airCut[i+1]=airCut[i]+n;}
 float all=airCut[${Q.cuts}];if(all<=1e-6)return;float straight=airPI*airPhase(dot(d,airSun),${f(C.CLOUD_FORWARD)}),slow=1.,was=0.,open=0.,sum=0.,place=0.;
 for(int i=0;i<${Q.looks};i++){
  if(i%${Q.looks/Q.suns}==0)open=AIR_LIT(eye+d*airWhere((float(i/${Q.looks/Q.suns})+.5)/${f(Q.suns)},eye,d,t0,wide,all).y);
  float upto=min(all,-log(1.-float(i+1)/${f(Q.looks)}*(1.-exp(-${f(C.SHARE)}*all)))/${f(C.SHARE)}),s=airWhere((float(i)+turn)/${f(Q.looks)},eye,d,t0,wide,all).y;vec3 p=eye+d*s,color=vec3(0.);float some=0.,toSun=0.,whole=0.;
  for(int k=0;k<airClouds;k++){vec4 b=airCloud[k];toSun+=airThrough(b,airInk[k].w,p,airSun,0.,1e4);if(airThick[k]<=0.)continue;vec3 v=p-b.xyz;float u=max(0.,1.-dot(v,v)/(b.w*b.w)),q=airThick[k]*u*u;some+=q;whole+=q*airInk[k].w*b.w*16./15.;color+=q*airInk[k].rgb;}
  float take=upto-was,gone=1.-exp(-take),ease=1.-exp(-take*${f(C.OUTWARD)});was=upto;if(some<=0.)continue;
  float first=left*gone*exp(-toSun)*straight*open,later=slow*ease/${f(C.OUTWARD)}*exp(-toSun*${f(C.INWARD)})*${f(C.TURNED/4)}*(1.-exp(-${f(C.CROWD)}*whole/some))*open;vec3 w=color/some;
  light+=w*(airSunCol*(first+later*w)+left*gone*airMean*exp((w-1.)*whole/some));place+=left*gone*s;sum+=left*gone;left*=1.-gone;slow*=1.-ease;}
 if(sum>0.)at=place/sum;}

// rain
float airBar(float x,float h,float s){return clamp((h-abs(x))/s+.5,0.,1.);}
float airStreak(int k,vec3 p){vec4 s=airTube[k],q=airTubeB[k];float turn=atan(dot(p,airV),dot(p,airU))/(2.*airPI),round=turn<0.?turn+1.:turn;if(((airDry[k]>>min(15,int(floor(round*16.))))&1)==1)return 0.;
 float across=round*s.y,i=min(s.y-1.,floor(across)),along=dot(p,airAxis)/q.x-q.z,j=floor(along);uint h=airHash(int(i),(int(j)-int(q.w))&4095,977+k*31);
 float cell=2.*airPI*s.x/s.y,room=(s.z+s.w)*.5/cell,a=float(h&65535u)/65536.*(1.-2.*room)+room,b=float(h>>16)/65536.*(1.-1.2/${f(C.GAP)})+.6/${f(C.GAP)};
 return q.y*airBar((across-i-a)*cell,s.z*.5,s.w)*airBar((along-j-b)*${f(C.GAP)},.5,.2);}
float airLens(float mu){float c=sqrt(max(0.,(1.+mu)*.5));if(${f(C.BENDS)}*c<=1.)return 0.;float q=${f(1+C.BENDS*C.BENDS)}-${f(2*C.BENDS)}*c;return ${f(C.BENDS*C.BENDS)}*(${f(C.BENDS)}*c-1.)*(${f(C.BENDS)}-c)/(4.*airPI*c*q*q);}
float airSunlit(float cover,float run,float mu){float a=1.-mu,x=cover*run*a;return exp(-cover*${f(C.VEIL)})*(x>1e-3?(1.-exp(-x))/a:cover*run*(1.-x*.5));}
float airRainAt(vec3 d,float t){float lean=dot(d,airAxis),side=sqrt(max(1.-lean*lean,1e-6)),left=1.;for(int k=0;k<airTubes;k++){float s=airTube[k].x/side;if(s>=t)break;left*=1.-min(.95,airStreak(k,d*s)*min(1./side,3.));}return 1.-left;}

// water
float airUnder(float z){return 1./(1.+exp(.07056*z*z*z+1.5976*z));}
float airSwell(vec2 x,float pix,out vec2 slope,out float foam,out float rough){float h=0.,crowd=0.,held=0.,lost=${f(C.EDGE*C.EDGE)}*airSea.y;slope=vec2(0.);vec4 b=airSwingX*x.x+airSwingZ*x.y+airSwingP,bs=sin(b),bc=cos(b);
 for(int i=0;i<${Q.waves};i++){vec4 w=airWave[i];float k=length(w.xy);if(k<=0.)continue;float ka=k*w.z,part=1.-airStep(.2,.5,pix*k/(2.*airPI)),a=dot(w.xy,x)+w.w+dot(airLean[i],bs),c=cos(a),n=sin(a);vec4 q=airLean[i]*bc;h+=part*w.z*(c+ka*(c*c-.5));slope-=part*w.z*(n+2.*ka*n*c)*(w.xy+vec2(dot(q,airSwingX),dot(q,airSwingZ)));crowd+=part*ka*c;held+=part*part*ka*ka*(.5+ka*ka*.5)*${f(C.BENT)};lost+=(1.-part*part)*ka*ka*.5*${f(C.BENT)};}
 foam=airUnder((airSea.z-crowd)/sqrt(max(lost,1e-9)));rough=max(airSea.x-held,.002);return h;}
float airCell(int k,int i){return airRingT[k*${C.PLACES/4}+(i>>2)][i&3];}
vec3 airRingAt(int k,float r){float u=r/(airRing[k].z*${f(C.APART)});int i=int(floor(u));if(i>=${C.PLACES-2})return vec3(0.);float g=u-float(i),p0=i>0?airCell(k,i-1):airCell(k,1),p1=airCell(k,i),p2=airCell(k,i+1),p3=airCell(k,i+2),a=(p2-p0)*.5,c=p0-2.5*p1+2.*p2-.5*p3,e=(p3-p0)*.5+1.5*(p1-p2),q=u*${f(C.APART/1.5)};
 return vec3(p1+g*(a+g*(c+g*e)),(a+g*(2.*c+3.*g*e))/(airRing[k].z*${f(C.APART)}),airRing[k].w*exp(-q*q*q*q));}
float airLevel(vec2 x,float pix,out vec2 slope,out vec2 calm,out float foam,out float rough){float h=airSwell(x,pix,slope,foam,rough);calm=slope*${f(C.RIPPLES)};for(int k=0;k<airRings;k++){vec2 e=x-airRing[k].xy;float r=length(e);vec3 g=airRingAt(k,r);h+=g.x;if(r>1e-6){slope+=g.y*e/r;calm+=g.y*e/r;}foam=max(foam,g.z*.5);}
 for(int k=0;k<airWetN;k++){vec2 e=x-airWet[k].xz;float r=length(e),a=airWet[k].w;if(r>6.||a<=0.)continue;float s=a*exp(-max(0.,r-.5)*.8)*.34*cos(r*5.2-airT*4.2);slope+=e/max(r,1e-3)*s;calm+=e/max(r,1e-3)*s;foam=max(foam,a*.85*(1.-airStep(.10,.52,abs(r-.74-.09*sin(atan(e.y,e.x)*5.+airT*.8)))));}
 return h-airBend*dot(x-airMid,x-airMid);}
// How near this is to a body in the water: 1 at it, 0 three metres off.
float airWetBy(vec2 x){float n=0.;for(int k=0;k<airWetN;k++)n=max(n,1.-airStep(1.6,3.,distance(x,airWet[k].xz)));return n;}
float airHigh(vec2 x,float pix){float h=0.;vec4 b=sin(airSwingX*x.x+airSwingZ*x.y+airSwingP);for(int i=0;i<${Q.waves};i++){vec4 w=airWave[i];float k=length(w.xy);if(k<=0.)continue;float part=1.-airStep(.2,.5,pix*k/(2.*airPI)),c=cos(dot(w.xy,x)+w.w+dot(airLean[i],b));h+=part*w.z*(c+k*w.z*(c*c-.5));}for(int k=0;k<airRings;k++)h+=airRingAt(k,length(x-airRing[k].xy)).x;return h-airBend*dot(x-airMid,x-airMid);}
float airFace(vec3 eye,vec3 d,float far,float angle){
 float top=airSea.w+airEdge.x,low=-airSea.w+airEdge.y,side=eye.y>=airHigh(eye.xz,0.)?1.:-1.,edge=side>0.?top:low,K=airBend,A=K*dot(d.xz,d.xz),B=d.y+2.*K*dot(eye.xz-airMid,d.xz),off=eye.y+K*dot(eye.xz-airMid,eye.xz-airMid)-edge,t=0.;
 if(off*side>0.){float q=B*B-4.*A*off;if(B*side>=-1e-5||q<0.)return far;t=2.*off/(-B+side*sqrt(q));}
 if(t>=far)return far;float was=0.,wasT=t,fall=B;
 for(int i=0;i<${Q.dips};i++){vec3 p=eye+d*t;float gap=side*(p.y-airHigh(p.xz,angle*t));if(gap<=0.)return i>0?min(far,wasT+(t-wasT)*was/max(was-gap,1e-9)):min(far,t);was=gap;wasT=t;fall=d.y+2.*K*dot(p.xz-airMid,d.xz);
  float flat_=p.y+K*dot(p.xz-airMid,p.xz-airMid);if(side>0.?flat_>top&&fall>0.:flat_<low&&fall<0.)return far;t+=max(gap/(abs(fall)+${f(C.SLOPE)}*sqrt(max(0.,1.-d.y*d.y))),.02);if(t>=far)return far;}
 return fall*side<0.?min(far,wasT+was/-(fall*side)):far;}
// A flat sea the host already drew is not the bottom: the line goes on down.
float airAloft(vec3 p){float q=dot(p.xz-airMid,p.xz-airMid);return p.y+airBend*q*(1.+airBend*airBend*q);}
float airBed(vec3 eye,vec3 d,float far){vec3 p=eye+d*far;return d.y<0.&&abs(airAloft(p))<.06+far*1e-3&&d.y+2.*airBend*dot(p.xz-airMid,d.xz)<0.?1e4:far;}
float airFresnel(float c,float from,float to){float s=from/to*sqrt(max(0.,1.-c*c));if(s>=1.)return 1.;float o=sqrt(1.-s*s),a=(from*c-to*o)/(from*c+to*o),b=(from*o-to*c)/(from*o+to*c);return (a*a+b*b)*.5;}
float airUnhidden(float y,float rough){float a=y/sqrt(rough*max(1.-y*y,1e-9));return a>=1.6?1.:(3.535*a+2.181*a*a)/(1.+2.276*a+2.577*a*a);}
float airGlitter(vec3 v,vec2 slope,float rough){vec3 h=v+airSun;float l=length(h);if(!(h.y>1e-4*l)||airSun.y<=0.)return 0.;vec3 n=h/l;vec2 a=-n.xz/n.y-slope;float c=n.y*n.y;return airFresnel(clamp(dot(v,n),0.,1.),1.,${f(C.BENDS)})*exp(-dot(a,a)/rough)/rough/(4.*max(v.y,.02)*c*c)*airUnhidden(max(v.y,.02),rough)*airUnhidden(airSun.y,rough);}
float airLace(float f,vec3 p,float pix){if(f<=.003)return 0.;float near=1.-airStep(.15,.6,pix);if(near<=0.)return f;float holes=airSoft(vec3(p.x*1.1,airT*.35,p.z*1.1))*.6+airSoft(vec3(p.x*3.7,airT*.6+9.,p.z*3.7))*.4;return f+(airStep(-.16,.16,f-.08-holes*.84)*min(1.,f*3.+.2)-f)*near;}
const vec3 airLoses=vec3(${C.loses.map(v=>f(v)).join()});
vec3 airWithin(vec3 leaves,float depth,float up,float run){float a=max(1.-up,1e-3);return leaves*${f(C.WITHIN*2)}*exp(-airLoses*depth)*(1.-exp(-airLoses*a*run))/a;}
// Down here daylight has come through the water above first, and the waves bend it into moving lines. Some of the light is not the sun's (a blade, an eye), so a third is left alone. (simple: the lines are two crossing sines, not the real focus of these waves)
float airWeb(vec2 q){vec2 w=q*.55+vec2(airT*.35,-airT*.27);w+=.7*vec2(sin(w.y*1.3+airT*.4),sin(w.x*1.1-airT*.5));float a=1.-abs(sin(w.x)),b=1.-abs(sin(w.y*1.07+w.x*.35));return a*a*a+b*b*b;}
vec2 airFrom(vec3 p){vec2 s=airSun.xz/${f(C.BENDS)};return p.xz-s/sqrt(max(.05,1.-dot(s,s)))*p.y;} // where the light at p came in
vec3 airDown(vec3 c,vec3 p){float deep=max(0.,-p.y);return c*mix(vec3(1.),exp(-airLoses*deep)*(.72+.5*airWeb(airFrom(p))*exp(-deep*.09)*max(airSun.y,0.)),.66*airStep(0.,1.5,deep));}
vec3 airBeams(vec3 eye,vec3 d,float run){float all=min(run,42.),n=${f(Q.torn>1?8:4)};vec3 sum=vec3(0.);float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);for(int i=0;i<${Q.torn>1?8:4};i++){float t=all*(float(i)+j)/n;vec3 p=eye+d*t;if(p.y>0.)break;float w=airWeb(airFrom(p)*.42);sum+=exp(-airLoses*(t-p.y))*w*w;}
 return airTint*airSunCol*max(airSun.y,0.)*sum*(all/n)*.010*(.6+1.6*pow(max(0.,dot(d,normalize(vec3(airSun.x,airSun.y*1.4,airSun.z)))),3.));}
// what the sea makes of what is behind it. far comes back as how much of the line is air, mine as 0 where the picture was already whole
vec3 airWade(vec3 eye,vec3 d,inout float far,vec3 behind,out float mine){mine=far<${f(C.SKY)}?1.:0.;
 bool above=eye.y>=airHigh(eye.xz,0.);float t=airFace(eye,d,far,airPix);bool met=t<far;if(above&&!met)return behind;mine=1.;
 vec3 up=AIR_SKY(vec3(0.,1.,0.)),deep=airTint*(airSunCol*max(airSun.y,0.)+up);
 if(!met){float run=min(far,1e4),bed=d.y<0.?(-48.-eye.y)/d.y:1e4;far=0.;if(bed<run){run=bed;behind=deep*vec3(.50,.44,.32);}return airDown(behind,eye+d*run)*exp(-airLoses*run)+airWithin(deep,max(0.,-eye.y),d.y,run)+airBeams(eye,d,run);}
 vec3 p=eye+d*t;float foam,rough;vec2 slope,calm;airLevel(p.xz,airPix*t/sqrt(max(abs(d.y),.05)),slope,calm,foam,rough);vec3 n=normalize(vec3(-slope.x,1.,-slope.y));float c=-dot(d,n);
 if(!above){float F=airFresnel(clamp(-c,0.,1.),${f(C.BENDS)},1.),back=-abs(d.y-2.*dot(d,n)*n.y);far=0.;return (behind*(1.-F)+airWithin(deep,0.,back,1e4)*F)*exp(-airLoses*t)+airWithin(deep,max(0.,-eye.y),d.y,t)+airBeams(eye,d,t);}
 mine=1.-airStep(${C.SHORE.map(v=>f(v)).join()},max(length(p.xz-airMid),t));float past=far-t,part=mine;if(far<${f(C.SKY)})mine=1.;else part=1.;far=t;if(part*mine<=0.)return behind;
 if(airWetN>0&&past<1.)foam=max(foam,airWetBy(p.xz)*1.1*exp(-past*5.));rough+=airPock;float F=airFresnel(min(1.,sqrt(max(c,0.)*max(c,0.)+.25*rough)),1.,${f(C.BENDS)});vec3 R=d+2.*max(c,0.)*n;R.y=abs(R.y)+.5*sqrt(rough)*(1.-min(1.,abs(d.y)*4.));R=normalize(R);
 vec3 sky=AIR_SKY(R);vec4 city=AIR_MIRROR(p,n,rough);float lit=AIR_LIT(p),glint=airGlitter(-d,slope,rough)*lit,spark=glint/(1.+glint/${f(C.LID)}),lace=airLace(foam,p,airPix*t),day=max(0.,dot(normalize(vec3(-calm.x,1.,-calm.y)),airSun))*lit;
 vec3 q=exp(-airLoses*past),inside=behind*q+deep*(1.-q),wet=inside*(1.-F)+(sky*(1.-city.a)+city.rgb)*F+spark*airSunCol;wet=river(wet,p.xz,slope,airPix*t,airT,airSunCol,d,airSun,city.a);wet=atTheBank(wet,p.xz,slope,airPix*t,airT,airSunCol);return mix(behind,mix(wet,${f(C.FROTHY)}*(airSunCol*day+up),lace),part);}

// all of it, on one line. airKnow must hold the shafts of this line: airRemember(uv) reads them.
vec3 airLine(vec3 color,vec3 eye,vec3 d,float far,float turn){
 vec3 was=color;float mine;color=airWade(eye,d,far,color,mine);if(far<=0.)return color;
 vec3 sky=AIR_FAR(d);float a=airBright(airSunCol)*airPI*airPhase(dot(d,airSun),${f(C.FORWARD)}),share=a>0.?a/(a+max(airBright(airMean),1e-6)):0.,T=airKeeps(eye,d,far);
 float lit=airShare(far);color=mix(was*T+airGlow(was,share,lit)*(1.-T),color*T+airGlow(sky,share,lit)*(1.-T),mine); // where the air is in the picture already, only the shade is new
 if(airClouds>0){vec3 light;float left,at;airSmoke(eye,d,far,turn,light,left,at);if(left<1.){float Q=airKeeps(eye,d,at);color=color*left+(1.-left)*airGlow(sky,share,airShare(at))*(1.-Q)+light*Q;}}
 float c=airRain.x,run=max(0.,min(far,${f(C.VEIL)})-airRain.y),near=airRainAt(d,far),wet=1.-(1.-near)*exp(-c*run),mu=dot(d,airSun),shine=airPI*airLens(mu)*airShare(min(far,${f(C.VEIL)}))*(near*exp(-c*${f(C.VEIL)})+(1.-near)*airSunlit(c,run,mu));
 return mix(color,airMean*${f(C.DIMMED)},wet)+airSunCol*${f(C.DIMMED)}*shine;}
// weave's socket: between the eye and what it sees
vec3 air(vec3 color,vec3 eye,vec3 d,float t){airRemember(gl_FragCoord.xy*airPx);return airLine(color,eye,d,t,.5);}
`

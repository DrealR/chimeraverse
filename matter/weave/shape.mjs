// Stand-in for the form law: the shape inside the blocks.
//
// Rule: a building is a few straight decisions (where a wall stands, where a floor
// lies, how a roof falls) repeated by hand. Mass: post, board, mullion, sill, tile,
// course, bolt. Every length here is in metres in the city's own frame.
export const PARTS=Object.freeze({body:0,glass:1,frame:2,spandrel:3,post:4,beam:5,paper:6,lattice:7,tile:8,rafter:9,wall:10,band:11,niche:12,dome:13,column:14,panel:15,ribbon:16,screen:17,mast:18,lamp:19,pier:20,torn:21,floor:22,ridge:23,rail:24,block:25,plate:26,flesh:27,shard:28})
const P=PARTS

// ---- what every law may call
export const helpers=`
uniform highp usampler3D uCity,uState;uniform highp sampler2D uLots;uniform highp sampler3D uGlow;uniform sampler2D uNoise;
uniform float uW[8];uniform float uPx,uT; // how far each rung is turned up, how wide a pixel is one metre away, seconds
#ifdef COUNT
int reads=0;
#define RD(x) (reads++,x)
#else
#define RD(x) (x)
#endif
bool inCity(ivec3 c){return c.x>=0&&c.y>=0&&c.z>=0&&c.x<144&&c.y<80&&c.z<144;}
uint cellAt(ivec3 c){return inCity(c)?RD(texelFetch(uCity,c.xzy,0).r):0u;}
int stateAt(ivec3 c){return inCity(c)?int(RD(texelFetch(uState,c.xzy,0).r)):0;}
bool nb(uint w,ivec3 d){int k=(d.x+1)+3*((d.z+1)+3*(d.y+1));return (w>>uint(6+(k>13?k-1:k))&1u)==1u;}
uint mixh(uint h){h^=h>>16;h*=0x7feb352du;h^=h>>15;h*=0x846ca68bu;return h^h>>16;}
uint hash3(ivec3 c){return mixh(uint(c.x)*73856093u^mixh(uint(c.y)*19349663u^mixh(uint(c.z)*83492791u+0x9e3779b9u)));}
float rnd(uint h){return float(h>>8)/16777216.;}
vec4 noiseAt(vec2 p,float px){return RD(textureLod(uNoise,p,log2(max(px*256.,1.))));}
vec4 noise(vec2 p){return noiseAt(p,0.);}
vec4 glowAt(vec3 p,float lod){return RD(textureLod(uGlow,vec3(p.x/288.+.5,p.z/288.+.5,p.y/160.),lod));}
float occ(vec3 p,float lod){return glowAt(p,lod).a;}
ivec3 cellOf(vec3 p){return ivec3(floor(vec3(p.x*.5+72.,p.y*.5,p.z*.5+72.)));}
vec3 middle(ivec3 c){return (vec3(c)+.5-vec3(72.,0.,72.))*2.;}
`

// ---- one block by itself: joined to its own kind, worn at the edge
export const form=`
float bx(vec3 p,vec3 b){vec3 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.);}
float soft(int id){int m=id&7;return m==1?.05:m==2?.12:m==3?.05:m==4?.16:m==5?.06:m==6?.20:.1;}
vec3 form(ivec3 c,uint w,vec3 p,float px){
 int id=int(w&63u);float r=soft(id)*clamp(uW[1],0.,1.);if(r<px*.25)r=0.;
 vec3 lo=vec3(nb(w,ivec3(-1,0,0))?-3.:-1.,c.y==0||nb(w,ivec3(0,-1,0))?-3.:-1.,nb(w,ivec3(0,0,-1))?-3.:-1.),hi=vec3(nb(w,ivec3(1,0,0))?3.:1.,nb(w,ivec3(0,1,0))?3.:1.,nb(w,ivec3(0,0,1))?3.:1.);
 vec3 m=(lo+hi)*.5,h=(hi-lo)*.5-r;return vec3(bx(p-m,h)-r,float(${P.block}),float(id));}
`

// ---- a whole building from its plan
export const lots=`
struct Lot{vec4 a,b,c;ivec2 i;}; // a: middle x, z, kind, half width in blocks. b: height in blocks, twist, narrowing, extra. c: top, changed, who leans in (one guest, and 128 times another), top of the plan
Lot lotAt(ivec2 i){Lot L;L.i=i;L.a=vec4(0.);L.b=vec4(1.,0.,0.,0.);L.c=vec4(-9.,0.,0.,0.);
 if(i!=clamp(i,0,10)){ // past the last lots there is no plan, only how high the blocks go (maps.mjs)
  if(i==clamp(i,-1,11)){bool p=i.x!=clamp(i.x,0,10),q=i.y!=clamp(i.y,0,10);vec4 r=RD(texelFetch(uLots,ivec2(11,p&&q?1:3*(p?i.y:i.x)),0));L.c.x=p&&q?r[(i.x<0?0:1)+(i.y<0?0:2)]:p?r[i.x<0?0:1]:r[i.y<0?2:3];}
  return L;}
 L.a=RD(texelFetch(uLots,ivec2(i.x,i.y*3),0));L.b=RD(texelFetch(uLots,ivec2(i.x,i.y*3+1),0));L.c=RD(texelFetch(uLots,ivec2(i.x,i.y*3+2),0));return L;}
float PART;int OPEN; // the part under the last question, and whether rooms are open to see into
void put(inout float d,float e,int part){if(e<d){d=e;PART=float(part);}}
float wideAt(Lot L,float tier){return max(1.4,L.a.w*(1.-L.b.z*tier*.25));}
float tierTop(Lot L,float j){return j>=3.?L.b.x:ceil((j+1.)*L.b.x*.25)+1.;}
float ring(vec2 a,float D,float r){vec2 q=a-(D-r);return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float reps(float x,float n){return abs(fract(x/n+.5)-.5)*n;} // how far to the nearest line, n apart
float floors(float y,float step_,float from){return reps(y-from,step_);}
const float S=3.3333;

float pier(vec3 q,float w,float px){ // stone steps down into the water
 vec2 a=abs(q.xz);float d=max(ring(a,(w+1.5)*2.-.05,.25),abs(q.y+.6)-2.55);d=min(d,max(ring(a,(w+.5)*2.+.35,.2),abs(q.y-2.)-1.85));return d;}

float glassTower(Lot L,vec3 q,float px){
 float Y=q.y*.5,h=L.b.x,an=L.b.y*(Y-.5)/h,c=cos(an),s=sin(an);vec3 p=vec3(q.x*c+q.z*s,q.y,q.z*c-q.x*s);vec2 a=abs(p.xz);float d=1e9;
 float j=0.;for(int k=0;k<3;k++)if(Y>=tierTop(L,j))j+=1.;
 for(int k=0;k<2;k++){if(j<0.)break;float D=(wideAt(L,j)+.42)*2.,top=tierTop(L,j)*2.,b=ring(a,D,.9),e;
  if(px>.7||b>1.2){e=max(b+.12,p.y-top);put(d,e,${P.glass});j-=1.;continue;}
  float al=a.x>a.y?p.z:p.x,n=max(2.,floor((D-.7)*2./1.6+.5)),pitch=(D-.7)*2./n,m=reps(al+(D-.7),pitch),lim=abs(al)-(D-.7),f=floors(p.y,S,4.);
  e=max(b+.24,p.y-top+.5);put(d,e,${P.glass});
  e=max(b+.05,p.y-top+.1);if(px<.25){put(d,max(e,min(m-.045,max(-lim,-1.)+.0)),${P.frame});}
  put(d,max(max(b+.09,f-.36),p.y-top+.2),${P.spandrel});if(px<.08)put(d,max(max(b+.13,abs(f-.95)-.025),p.y-top+.2),${P.frame});
  // the coping, and a step back behind it
  put(d,max(max(b,abs(p.y-top+.45)-.45),-(b+.55)),${P.band});put(d,max(b+.3,p.y-top+.6),${P.floor});
  j-=1.;}
 // on the roof: a plant room and its fins
 float R=max(1.2,wideAt(L,3.)*.55)*2.;put(d,max(ring(a,R,.2),max(p.y-h*2.-1.5,h*2.-2.-p.y)),${P.panel});
 return d;}

float steelTower(Lot L,vec3 q,float px){
 float Y=q.y*.5,h=L.b.x;vec2 a=abs(q.xz);float d=1e9,j=0.;for(int k=0;k<3;k++)if(Y>=tierTop(L,j))j+=1.;
 for(int k=0;k<2;k++){if(j<0.)break;float D=(wideAt(L,j)+.45)*2.,top=tierTop(L,j)*2.,b=ring(a,D,.12);
  if(px>.7||b>1.2){put(d,max(b+.1,q.y-top),${P.panel});j-=1.;continue;}
  float al=a.x>a.y?q.z:q.x,y=q.y-4.,band=abs(reps(y-1.,10.))-.95,n=max(2.,floor(D*2./2.4+.5)),m=reps(al+D,D*2./n),mn=min(a.x,a.y);
  put(d,max(max(b+.14,q.y-top+.3),-max(band,-(b+.62))),${P.panel});put(d,max(b+.5,q.y-top+.4),${P.ribbon}); // the ribbon of windows is cut back
  if(px<.3){put(d,max(max(b+.30,abs(band+.0)-.06),q.y-top),${P.frame});put(d,max(max(b+.02,m-.055),q.y-top+.1),${P.frame});}
  put(d,max(max(b-.0,D-1.15-mn),q.y-top),${P.column});
  put(d,max(max(b-.04,abs(q.y-top+.35)-.35),-(b+.5)),${P.band});
  if(L.b.w>.5){float y0=h*.45*2.,y1=h*.8*2.;put(d,max(max(ring(a,D,.02)+.02,abs(q.x)-(D-1.6)),max(max(y0-q.y,q.y-y1),q.z)),${P.screen});}
  j-=1.;}
 // the mast: four legs that lean in, braced
 float y=q.y-h*2.;if(y>-1.&&d>.3){float k=clamp(y/16.,0.,1.),leg=mix(2.35,1.2,k);vec2 e=a-leg;float t=length(e)-.13;
  if(px<.35){float st=2.6,f=reps(y,st),al=min(a.x,a.y),o=max(a.x,a.y)-leg;t=min(t,length(vec2(o,f))-.07);float u=al/leg,z=abs(fract(y/st)*2.-1.);t=min(t,length(vec2(o,(u-z)*leg*.7))-.055);t=max(t,max(a.x,a.y)-leg-.14);}
  put(d,max(max(t,y-16.),-y-1.),${P.mast});put(d,max(length(q.xz)-.16,abs(y-8.)-9.),${P.mast});put(d,length(vec3(q.x,y-17.2,q.z))-.55,${P.lamp});}
 return d;}

float stoneTower(Lot L,vec3 q,float px){
 float Y=q.y*.5,h=L.b.x;vec2 a=abs(q.xz);float d=1e9,j=0.;for(int k=0;k<3;k++)if(Y>=tierTop(L,j))j+=1.;
 for(int k=0;k<2;k++){if(j<0.)break;float D=(wideAt(L,j)+.45)*2.,top=tierTop(L,j)*2.,b=ring(a,D,.15);
  if(px>.7||b>1.4){put(d,max(b+.2,q.y-top),${P.wall});j-=1.;continue;}
  float al=a.x>a.y?q.z:q.x,n=max(1.,floor((D-1.)*2./3.3+.5)),pitch=(D-1.)*2./n,mc=reps(al+(D-1.)+pitch*.5,pitch),y=mod(q.y,12.),mn=min(a.x,a.y);
  // the wall, and an arch cut into every bay
  float ar=y>7.4?length(vec2(mc,y-7.4))-.82:max(mc-.82,3.1-y),deep=-(b+1.05),wall=max(b+.36,q.y-top+.2);
  if(q.y>12.*floor((top-1.)/12.)&&top-12.*floor(q.y/12.)<11.)ar=9.;
  wall=max(wall,-max(ar,deep));put(d,wall,${P.wall});put(d,max(b+1.0,q.y-top+.4),${P.niche});
  if(px<.35){put(d,max(max(b+.25,abs(ar-.11)-.11),q.y-top),${P.frame});put(d,max(b+.12,max(abs(y-2.95)-.13,mc-1.1)),${P.band});} // the ring of stones, the sill
  put(d,max(max(b+.16,abs(al)-1e3),max(max(pitch*.5-.34-mc,abs(al)-(D-.6)),q.y-top)),${P.column});
  put(d,max(max(b+.02,D-1.35-mn),q.y-top),${P.column});
  // the bronze band is a cornice: three steps, each further out
  float v=y-11.;put(d,max(b+.24,abs(v)-1.),${P.band});put(d,max(b+.12,abs(v-.35)-.55),${P.band});put(d,max(b,abs(v-.62)-.2),${P.band});
  put(d,max(max(b-.02,abs(q.y-top+.3)-.3),-(b+.7)),${P.wall});
  j-=1.;}
 // the dome on its drum, ribbed, with a finial like a bell
 float R=(max(2.,floor(L.a.w*.75+.5))+.42)*2.;vec3 e=q-vec3(0.,h*2.+.6,0.);float r=length(e);
 if(e.y>-3.){float n=atan(e.z,e.x)*16./6.2831853,rib=px<.3?abs(fract(n)-.5):.5,l=length(e.xz),dm=r-R+.10-.10*smoothstep(.36,.46,rib)*smoothstep(R*.12,R*.3,l);put(d,max(dm*.92,-e.y-.6),${P.dome});
  put(d,max(length(e.xz)-R-.22+.12*smoothstep(.0,.5,abs(e.y)),abs(e.y)-.5),${P.band});
  float y=e.y-R,sp=length(e.xz)-mix(.62,.07,clamp(y/7.,0.,1.));sp=min(sp,length(vec3(e.x,(y-1.2)*1.1,e.z))-1.05);sp=min(sp,length(vec3(e.x,y-3.4,e.z))-.55);put(d,max(sp*.8,max(y-7.4,-y-1.)),${P.lamp});}
 return d;}

float pagoda(Lot L,vec3 q,float px){
 vec2 a=abs(q.xz);float d=1e9,k=clamp(floor((q.y-4.)/14.),0.,L.b.w-1.),mx=max(a.x,a.y),mn=min(a.x,a.y);
 for(int n=0;n<2;n++){if(k<0.)break;
  float w=max(2.,L.a.w-floor(k*.55)),y0=4.+k*14.,B=(w+.5)*2.,E=(w+2.5)*2.,y=q.y-y0,nx=k>=L.b.w-1.?1.6:(max(2.,L.a.w-floor((k+1.)*.55))+.5)*2.;
  // the roof falls from the next storey's wall to the eave, and its corners lift
  float r=clamp((mx-nx)/(E-nx),0.,1.),lift=pow(clamp(mn/E,0.,1.),6.)*1.15*r*r,fall=k>=L.b.w-1.?3.1:2.3,ye=12.75+lift+fall*(1.-r)*(1.-r*.62),slab=y-ye;
  float over=mx-E+.12,thick=.34,roof=max(max(slab,-slab-thick),over);
  if(px<.12){float al=mn==a.x?q.x:q.z;roof-=.055*(1.-smoothstep(.0,.16,reps(al,.42)))*step(-.1,slab);} // round tiles run down the fall
  float cone=max(slab,max(over,-(y-11.6)));
  put(d,roof*.72,${P.tile});if(mx<nx+1.2)put(d,cone*.72,${P.beam});
  if(px<.3){float hip=length(vec2((mx-mn)*.7071,slab-.12))-.20;put(d,max(hip*.72,over),${P.ridge});
   float al=mn==a.x?q.x:q.z;put(d,max(max(reps(al,.62)-.085,abs(slab+.55)-.17),over+.35)*.72,${P.rafter});
   put(d,max(abs(slab+.42)-.16,abs(over+.12)-.10)*.72,${P.beam});} // rafters, and the board across their ends
  // the body: posts, a sill and a head beam, paper set back between them
  float b=ring(a,B,.04),al=a.x>a.y?q.z:q.x,bays=w<2.5?3.:w<3.5?4.:5.,pitch=(B-.35)*2./bays,m=reps(al+(B-.35),pitch);
  if(px>.7||b>2.6){put(d,max(b+.3,abs(y-6.3)-6.3),${P.paper});}
  else{
   put(d,max(b+.42,abs(y-6.3)-6.3),${P.paper});
   float inn=b+.36;if(px<.09){float g=min(reps(al+(B-.35)+pitch*.5,pitch/4.),reps(y-1.3,.86));put(d,max(max(inn,g-.028),max(abs(y-5.)-3.9,-(b+.6))),${P.lattice});}
   put(d,max(b+.28,max(abs(floors(y,5.2,3.7))-.14,abs(y-6.)-6.)),${P.beam});
   put(d,max(max(b+.02,m-.21),max(y-12.,-y)),${P.post});
   put(d,max(b+.05,abs(y-.55)-.55),${P.beam});put(d,max(b+.0,abs(y-9.35)-.33),${P.beam});put(d,max(b-.10,abs(y-11.4)-.34),${P.beam});
   put(d,max(b+.33,abs(y-10.5)-.8),${P.wall});
   // brackets step out under the eave
   if(px<.3){float br=m-.16;put(d,max(max(br,b-.75),abs(y-11.95)-.16),${P.post});put(d,max(max(br,b-1.25),abs(y-12.28)-.13),${P.post});}
   // a narrow walk round the storey, with a rail
   if(k>.5&&px<.3){float o=ring(a,B+.95,.03);put(d,max(o,abs(y-.1)-.09),${P.floor});float rl=max(abs(o+.09)-.045,min(min(abs(y-1.15)-.05,abs(y-.7)-.03),max(reps(al,1.3)-.05,abs(y-.6)-.55)));put(d,max(rl,o),${P.rail});}}
  // a paper lantern under each corner
  vec3 e=vec3(a.x-(E-1.05),y-10.6,a.y-(E-1.05));if(max(e.x,e.z)>-2.){float R=.62*sqrt(max(.05,1.-e.y*e.y/.9));float ln=max(length(e.xz)-R+(px<.05?.02*(1.-smoothstep(0.,.03,reps(e.y,.13))):0.),abs(e.y)-.66);put(d,ln*.7,${P.lamp});
   put(d,max(length(e.xz)-.36,abs(abs(e.y)-.70)-.07),${P.frame});if(px<.15)put(d,max(length(e.xz)-.025,abs(e.y-1.5)-.9),${P.frame});}
  k-=1.;}
 // the last roof carries a spire with rings
 float y=q.y-(4.+L.b.w*14.);if(y>-2.){float l=length(q.xz);put(d,max(max(a.x,a.y)-1.5+.25*clamp(y,0.,4.),abs(y-1.2)-1.6),${P.ridge});put(d,max(l-.17,abs(y-7.)-7.2),${P.mast});
  if(px<.5){float rg=reps(y-.2,1.3),R=.78-.045*y;put(d,max(max(l-R,rg-.09),abs(y-7.6)-3.4),${P.mast});}put(d,length(vec3(q.x,(y-14.8)*.8,q.z))-.62,${P.lamp});}
 return d;}

// The landing round the open water: eight arcs of wall that lean in a little, a coping that stands proud, one low tread on the water's side.
float quay(vec3 p,float px){
 vec2 c=p.xz-1.;float r=length(p.xz),u=atan(c.y,c.x)*3.8197186+24.,along=(abs(mod(u-.5,3.)-1.5)-1.)*.2617994*r,y=p.y;if(abs(r-28.)>5.||y>5.)return max(abs(r-28.)-3.,y-3.);
 vec2 q=vec2(abs(r-28.25)-1.42-.05*(2.-y),along+.1)+.35;float d=max(length(max(q,0.))+min(max(q.x,q.y),0.)-.35,max(y-1.7,-3.-y));
 q=vec2(abs(r-28.25)-1.6,along)+.4;d=min(d,max(length(max(q,0.))+min(max(q.x,q.y),0.)-.4,abs(y-1.82)-.17));
 q=vec2(abs(r-26.7)-.75,along+.5)+.12;d=min(d,max(length(max(q,0.))+min(max(q.x,q.y),0.)-.12,max(y-.95,-3.-y)));return d*.93;}
// Plans can share a lot: a roof that leans over, the landing at a tower's foot. How far outside this one is a place?
Lot nobody(){Lot L;L.a=vec4(0.);L.b=vec4(1.,0.,0.,0.);L.c=vec4(-9.,0.,0.,0.);L.i=ivec2(-1);return L;}
void guests(inout Lot L,ivec2 l,out Lot M,out Lot N){M=nobody();N=nobody();if(l!=clamp(l,0,10)){M=lotAt(clamp(l,0,10));L.c.y=M.c.y;return;}
 int s=int(L.c.z+.5),k=s%128;if(k>0)M=lotAt(ivec2((k-1)%11,(k-1)/11));k=s/128;if(k>0)N=lotAt(ivec2((k-1)%11,(k-1)/11));}
float beyond(Lot L,vec3 p){if(L.a.z<.5)return 1e5;if(L.a.z>4.5)return p.y>3.?1e4:abs(length(p.xz)-28.2)-2.6;return max(abs(p.x-L.a.x),abs(p.z-L.a.y))-(L.a.w+(L.a.z==2.&&p.y>3.?2.6:1.6))*2.;}
// The host keeps what is inside its own reach. Past that, whoever is nearest.
Lot whose(Lot L,Lot M,Lot N,vec3 p){float a=beyond(L,p);if(a<=0.)return L;float b=beyond(M,p),c=beyond(N,p);if(min(b,c)>=a)return L;if(c<b)return N;return M;}
float building(Lot L,vec3 p,float px){ // p in the city's frame
 PART=0.;if(L.a.z<.5)return 1e5;if(L.a.z>4.5){PART=float(${P.pier});return quay(p,px);}vec3 q=vec3(p.x-L.a.x,p.y,p.z-L.a.y);float side=max(abs(q.x),abs(q.z))-(L.a.w+3.6)*2.,over=q.y-L.c.w-6.;float far=max(side,over);if(far>3.)return far;
 float d=1e9;PART=float(${P.pier});d=pier(q,L.a.w,px);if(q.y>2.){float e=d;int k=int(L.a.z+.5);float o=PART;PART=0.;float f=k==1?glassTower(L,q,px)*.86:k==2?pagoda(L,q,px)*.92:k==3?stoneTower(L,q,px):steelTower(L,q,px);if(f<e)d=f;else{d=e;PART=o;}}
 return d;}
// The block that carries this piece of wall. When that block goes, the piece goes.
vec3 anchor(Lot L,vec3 p){
 vec3 q=vec3(p.x-L.a.x,p.y,p.z-L.a.y);int k=int(L.a.z+.5);if(k==5){float r=length(p.xz);return vec3(p.xz*clamp(r,27.,29.4)/max(r,1.),clamp(p.y,.2,1.8)).xzy;}if(q.y<4.)return vec3(clamp(q.x,-L.a.w*2.-2.5,L.a.w*2.+2.5)+L.a.x,clamp(p.y,.2,3.8),clamp(q.z,-L.a.w*2.-2.5,L.a.w*2.+2.5)+L.a.y);
 float D;vec2 u=q.xz;float c=1.,s=0.;
 if(k==2){float t=clamp(floor((q.y-4.)/14.),0.,L.b.w-1.),y=q.y-4.-t*14.;if(q.y>4.+L.b.w*14.)return vec3(L.a.x,min(p.y,L.c.w-3.),L.a.y);float w=max(2.,L.a.w-floor(t*.55));
  if(y>11.6){float r=max(abs(u.x),abs(u.y));if(y>13.9&&r<w*2.-1.)return p;return vec3(p.x,4.+t*14.+13.,p.z);}D=(w+.5)*2.;}
 else{float Y=q.y*.5,h=L.b.x;if(Y>=h){if(k==3)return p-vec3(q.x,q.y-h*2.-.6,q.z)*(1./max(length(vec3(q.x,q.y-h*2.-.6,q.z)),1.))*.4;return k==4?p:vec3(p.x,h*2.-1.,p.z);}
  float an=k==1?L.b.y*(floor(Y))/h:0.;c=cos(an);s=sin(an);u=vec2(q.x*c+q.z*s,q.z*c-q.x*s);float j=0.;for(int i=0;i<3;i++)if(Y>=tierTop(L,j))j+=1.;D=(wideAt(L,j)+.42)*2.;}
 float m=max(abs(u.x),abs(u.y));if(m>D-2.4)u*=(D-1.)/m;u=vec2(u.x*c-u.y*s,u.y*c+u.x*s);return vec3(u.x+L.a.x,p.y,u.y+L.a.y);}
`

// The skin of a district. Built the way the technique says: a picture of a real street first, then what the wall does with light, then the block.
//
// Rule: the blocks decide. A wall is painted only where a block stands, and where a block is gone the rooms behind it are open.
// Rule: what Mei left open stays open. An arch has jambs, a ceiling and paving, a gap under the eaves has a roof below and rafters above, and only a hole that was knocked in shows rubble.
// Rule: her porches, awnings, balconies and roof pieces stand in front of this skin. It paints no sign and no awning of its own.
// Four towns, four materials: brick, sail copper and sea glass (breakwater), glazed tile, glass and light (spark), warm stone and green domes (bell), lacquer, paper and tiled eaves (lantern).
// Rule: depth is a look that goes in. A window sits a hand's width back, a balcony a step, a room five metres, and the sun reaches exactly as far as it would.
// Rule: a mark thinner than a pixel is mixed into the wall, so nothing far away sparkles.
// Mass: brick, ashlar, plaster, tile, blinds, shelves, flower boxes, setts, worn paint, grass.
// A fighter behind a wall is seen through it, as before. The first pass leaves those dots out, and the second paints only what the first one left.
import {SOFT} from './city-wear.mjs'
const through=(wall,out='discard;')=>`vec3 seen_(){
 vec3 rim=vec3(0.);if(uFlip>0.&&vL.y<-.3)${out}
 if(uFlip==0.&&uProfile>0.&&uSee[0].w+uSee[1].w>.05){
  vec3 q=normalize(vP);
  for(int j=0;j<2;j++){vec3 centre=uSee[j].xyz;float z=dot(q,centre),r=uSee[j].w;if(r<=0.||z<=0.||length(vP)>=length(centre)-${wall}||length(centre-q*z)>min(9.,r+1.5))continue;
   vec2 texel=1./vec2(textureSize(uContour,0)),uv=gl_FragCoord.xy*texel;if(texture(uContour,uv).a<.5)${out}
   float nearBody=min(min(texture(uContour,uv+vec2(texel.x,0.)).a,texture(uContour,uv-vec2(texel.x,0.)).a),min(texture(uContour,uv+vec2(0.,texel.y)).a,texture(uContour,uv-vec2(0.,texel.y)).a));
   rim=max(rim,uSeeC[j]*(1.-smoothstep(.08,.93,nearBody))*.74);}
 }
 return rim;}
`
// First how near every wall is, and nothing else. Then the skin is painted once for each dot, and never on a wall that stands behind another.
export const nearPage=({head,wall})=>head+`
in vec3 vP,vL;layout(location=0)out vec4 oC;uniform sampler2D uContour;uniform vec4 uSee[2];uniform vec3 uSeeC[2];uniform float uFlip,uProfile;
`+through(wall)+`void main(){vec3 rim=seen_();oC=vec4(rim,1.);}
`
// The sun over a district is one picture: how high the first thing stands on every line from the star. It is drawn again only when a block has changed.
// Rule: that picture says light or shadow for every wall and every stone, near and far, so an edge is one soft line and never a row of teeth. Outside it nothing stands in the sun.
// The picture is taken along the light: across it, square to it, and how near the star a thing stands. It is as wide as the town needs at that hour, so it serves a red dawn and a high noon alike.
export const SHADE=2048,ACROSS=1400,MIDDLE=324 // dots across, then metres: how wide the place is that it covers, and the height in its middle
export function seat(p,s){const l=Math.hypot(...s)||1,e=Math.max(s[1]/l,0),f=Math.max(Math.hypot(s[0],s[2])/l,1e-4),h=[s[0]/l/f,s[2]/l/f],a=p[0]*h[0]+p[2]*h[1];return [(p[0]*h[1]-p[2]*h[0])/ACROSS+.5,(p[1]*f-a*e-MIDDLE*f)/(660*f+1300*e+60)+.5,.5-(a*f+(p[1]-MIDDLE)*e)/(1320*f+660*e+80)]} // where a place stands in that picture, each 0 to 1
const seat_=`vec3 seat(vec3 p,vec3 s){float f=max(length(s.xz),1e-4),e=max(s.y,0.);vec2 h=s.xz/f;float a=dot(p.xz,h);return vec3((p.x*h.y-p.z*h.x)*${1/ACROSS}+.5,(p.y*f-a*e-${MIDDLE}.*f)/(660.*f+1300.*e+60.)+.5,.5-(a*f+(p.y-${MIDDLE}.)*e)/(1320.*f+660.*e+80.));}
`
export const shadePage=face=>swap(swap(swap(face,'gl_Position=uVP*vec4(w,1.);','gl_Position=vec4(seat(vL,uDaylightSky[0])*2.-1.,1.);'),'uniform float uDistrictCell;','uniform float uDistrictCell;uniform highp vec3 uDaylightSky[8];'),'void main(){',seat_+'void main(){')
const swap=(text,a,b)=>{if(text.split(a).length!==2)throw new Error('the daylight has changed how it asks for the sun');return text.replace(a,()=>b)}
const brief=day=>swap(swap(swap(swap(day,'k<uDaylightStep.x+uDaylightStep.y','k<6'),'k==uDaylightStep.x&&','k==3&&'),'vec3 light(',`uniform highp sampler2DShadow uShade;
${seat_}float citySun(vec3 at,vec3 n,vec3 o,uint word,uint known){
 if(known==1u)return 1.;if(known>1u)return 0.;
 vec3 k=seat(at+n*1.1,uDaylightSky[0]);if(any(lessThan(k,vec3(.003)))||any(greaterThan(k,vec3(.997))))return 1.;
 float z=k.z-.5/(1320.*length(uDaylightSky[0].xz)+660.*max(uDaylightSky[0].y,0.)+80.);const float e=${.8/SHADE};
 float v=textureLod(uShade,vec3(k.xy+vec2(e,.4*e),z),0.)+textureLod(uShade,vec3(k.xy+vec2(-e,-.4*e),z),0.);
 return v<.001||v>1.999?v*.5:(v+textureLod(uShade,vec3(k.xy+vec2(-.4*e,e),z),0.)+textureLod(uShade,vec3(k.xy+vec2(.4*e,-e),z),0.))*.25;}
vec3 light(`),'daylightSeen(o,word,known,daylightTurn())*shade.x:0.;','citySun(at,n,o,word,known)*shade.x:0.;')
export const cityPage=({head,env,matter,day,field,wall})=>head+env+matter+brief(day)+field+`
flat in vec3 vNo;flat in uint vId;flat in vec4 vAo;flat in float vHash;flat in vec4 vGlow;in vec2 vUv;in vec3 vP,vL;layout(location=0)out vec4 oC;
uniform sampler2D uMat,uNoise,uContour,uPlan;uniform vec4 uLamp[8],uSee[2];uniform vec3 uLampC[8],uSeeC[2];
uniform float uT,uFlip,uDistrictCell,uProfile,uTown;
int TN; // 0 breakwater, 1 spark, 2 bell, 3 lantern
vec3 SUN,C,G,B;float RO,ME,CL,OFF,PT,LO;vec2 gX,gY;
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 nz(vec2 p,vec2 k){return textureLod(uNoise,p*k,LO+log2(max(k.x,k.y)));}
vec4 nz(vec2 p,float k){return textureLod(uNoise,p*k,LO+log2(k));}
float gr(vec2 p,vec2 k){float l=LO+log2(max(k.x,k.y));return l>4.?.5:mix(textureLod(uNoise,p*k,l).b,.5,clamp(l-3.,0.,1.));}
float gr(vec2 p,float k){float l=LO+log2(k);return l>4.?.5:mix(textureLod(uNoise,p*k,l).b,.5,clamp(l-3.,0.,1.));} // grain finer than a dot fades until it is even, and then it is not looked up
vec4 plan(ivec2 c){return any(lessThan(c,ivec2(0)))||any(greaterThan(c,ivec2(143)))?vec4(0.):floor(texelFetch(uPlan,c,0)*255.+.5);}
// Was this block built on the first day? What is open there now and was built then is a hole. What was never built is an arch, a gap under the eaves or the open street.
bool was(ivec3 c){if(any(lessThan(c,ivec3(0)))||any(greaterThan(c,ivec3(143,79,143))))return false;float v=texelFetch(uPlan,ivec2(c.x,c.z+144*(1+(c.y>>5))),0)[(c.y>>3)&3];return (int(v*255.+.5)>>(c.y&7)&1)==1;}
float cov(float d,float half_,float w){return clamp((half_-d)/w+.5,0.,1.)*min(1.,2.*half_/w);} // a stripe, and no more of it than fits in a pixel
float edge(float d,float w){return clamp(d/w+.5,0.,1.);}
float span(float x,float a,float b,float w){return edge(x-a,w)*edge(b-x,w);}
vec3 pal(float h,float s){return mix(vec3(.5),.5+.45*cos(6.2832*(h+vec3(0.,.33,.67))),s);}
float hole(vec2 l,vec2 a,vec2 b,float arch){vec2 m=min(l-a,b-l);float d=min(m.x,m.y);if(arch>0.){float r=(b.x-a.x)*.5,y=b.y-r;if(l.y>y)d=r-length(l-vec2(a.x+r,y));}return d;}
float joints(vec2 m,vec2 s,float w,vec2 fw){vec2 f=abs(fract(m+.5)-.5)*s;return max(cov(f.x,w,fw.x),cov(f.y,w,fw.y));}
// what a wall is laid of. 0 plaster, 1 brick, 2 cut stone, 3 metal sheet, 4 glazed tile, 5 boards
vec3 stuff(int k,vec2 q,vec2 w,vec3 a){
 float fw=max(w.x,w.y);vec4 big=nz(q,.031),mid=nz(q+7.3,.27);
 a*=.80+.40*big.r;a*=.90+.20*mid.b;
 a*=1.-.26*smoothstep(.52,.80,nz(q+3.1,vec2(.21,.017)).r); // what the rain has drawn down it
 if(k==1){float n=1.-smoothstep(.03,.14,fw);vec2 m=vec2(q.x/.32,q.y/.11);m.x+=.5*mod(floor(m.y),2.);a*=mix(1.,.72+.56*h1(floor(m)),n*.8);a=mix(a,vec3(.46,.42,.37),joints(m,vec2(.32,.11),.007,w)*.62);vec2 p=vec2(q.x/2.6,q.y/1.3);a*=.93+.14*h1(floor(p)+floor(q.x/9.));}
 else if(k==2){float n=1.-smoothstep(.25,.8,fw);vec2 m=vec2(q.x/1.6,q.y/.8);m.x+=.5*mod(floor(m.y),2.);a*=mix(1.,.86+.28*h1(floor(m)+31.),n);vec2 f=abs(fract(m+.5)-.5)*vec2(1.6,.8);a*=1.-.42*joints(m,vec2(1.6,.8),.013,w);a*=1.+.10*(1.-smoothstep(.02,.07,f.y))*step(.5,fract(m.y))*n;}
 else if(k==3){a*=1.-.35*joints(vec2(q.x/2.,q.y/4.),vec2(2.,4.),.012,w);}
 else if(k==4){float n=1.-smoothstep(.05,.2,fw);vec2 m=vec2(q.x/.24,q.y/.4);m.x+=.5*mod(floor(m.y),2.);a*=mix(1.,.74+.5*h1(floor(m)),n);a*=1.-.4*joints(m,vec2(.24,.4),.008,w);}
 else if(k==5){float n=1.-smoothstep(.05,.22,fw),b=floor(q.x/.34);a*=mix(1.,.76+.48*h1(vec2(b,3.)),n)*(.86+.28*gr(q,vec2(1.9,.12)));a*=1.-.5*cov(abs(fract(q.x/.34+.5)-.5)*.34,.012,w.x*.8+.004);}
 else a*=1.-.22*smoothstep(.86,.97,mid.g)*(1.-smoothstep(.03,.1,fw));
 return a;}
// a room behind the glass: p on the glass, r the way we look, in metres
vec3 room(vec2 p,vec3 r,vec2 s,float deep,float h,float on,bool shop){
 r=normalize(r);p=clamp(p,vec2(.02),s-.02);vec3 t=vec3((r.x>0.?s.x-p.x:p.x)/max(abs(r.x),1e-3),(r.y>0.?s.y-p.y:p.y)/max(abs(r.y),1e-3),deep/max(r.z,1e-3));
 float m=min(t.x,min(t.y,t.z));vec3 e=vec3(p,0.)+r*m,a=h<.35?vec3(.66,.57,.44):h<.6?vec3(.44,.52,.50):h<.8?vec3(.62,.44,.35):vec3(.55,.56,.48);
 if(m==t.y)a=r.y>0.?vec3(.74,.72,.67):mix(vec3(.36,.21,.11),vec3(.42,.38,.33),step(.5,fract(h*7.)));
 else if(m==t.x)a*=.8;
 else if(shop){vec2 k=e.xy/vec2(.27,.55);a=e.y<2.9?mix(vec3(.16,.10,.06),pal(h1(floor(k)+h*91.),.42)*vec3(.95,.80,.66)*(.4+.6*h1(floor(k)+7.)),step(.1+.25*h1(floor(k)+3.),fract(k.x))*step(.12,fract(k.y))*step(fract(k.y),.45+.5*h1(floor(k)+5.))):a;}
 else{vec2 k=abs(e.xy-vec2(s.x*(.28+.44*fract(h*13.)),1.75))-vec2(.5,.36);if(max(k.x,k.y)<0.)a=max(k.x,k.y)>-.06?vec3(.62,.47,.22):pal(fract(h*29.),.4)*(.5+.5*step(e.y,1.8));else if(e.y<.95&&fract(h*41.)>.4&&abs(e.x-s.x*.5)<1.3)a=mix(vec3(.30,.10,.09),vec3(.12,.24,.26),fract(h*17.));}
 float z=e.z/deep,lamp=on*(.42+1.1*exp(-length(e-vec3(s.x*.5,s.y-.35,deep*.5))*.6));
 vec3 c=a*((uZen*.45+uHorB*.30+.02)*exp(-z*2.3)+lamp*vec3(1.42,.96,.56));
 if(m==t.y&&r.y>0.&&on>0.)c+=vec3(1.9,1.3,.7)*on*step(length((e.xz-vec2(s.x*.5,deep*.5))),.42);
 float who=fract(h*53.);if(who>.72){vec2 k=p+r.xy/max(r.z,.05)*1.5-vec2(s.x*(.3+.4*fract(h*71.)),0.);float body=min(length(k-vec2(0.,1.62))-.13,length(vec2(max(abs(k.x)-.10,0.),k.y-clamp(k.y,.2,1.36)))-.14);if(e.z>1.5&&body<0.)c*=.16;} // somebody is home
 return c;}
struct Hole{vec3 c,g,b;float ro,cl,off;};
// Which quarter of the city a block stands in: brick in the east, limestone in the north, blue green glass in the west, dark bronze in the south.
int quarter(ivec2 b){return b.x>0&&b.y<0?0:b.x<=0&&b.y<-1?1:b.x<0?2:3;}
void coats(int ds,int sh,out vec3 A,out vec3 T,out vec3 K,out int kind){
 #define THREE(a,b,c) (sh==0?a:sh==1?b:c)
 if(TN==1){ // glazed violet, white tile, blue glass, graphite
  if(ds==0){A=THREE(vec3(.17,.090,.36),vec3(.090,.10,.38),vec3(.31,.095,.29));T=vec3(.66,.66,.82);K=vec3(.09,.09,.15);kind=4;}
  else if(ds==1){A=THREE(vec3(.76,.80,.86),vec3(.60,.66,.76),vec3(.84,.77,.82));T=vec3(.86,.88,.92);K=vec3(.13,.15,.20);kind=4;}
  else if(ds==2){A=THREE(vec3(.030,.16,.34),vec3(.050,.10,.40),vec3(.060,.30,.38));T=vec3(.66,.76,.84);K=vec3(.46,.55,.62);kind=3;}
  else{A=THREE(vec3(.060,.066,.088),vec3(.095,.080,.125),vec3(.045,.072,.090));T=vec3(.42,.46,.54);K=vec3(.24,.26,.31);kind=3;}
 }else if(TN==2){ // honey stone, limestone, rose plaster, blue slate
  if(ds==0){A=THREE(vec3(.80,.55,.29),vec3(.71,.45,.24),vec3(.84,.64,.39));T=vec3(.88,.78,.60);kind=2;}
  else if(ds==1){A=THREE(vec3(.90,.79,.60),vec3(.80,.66,.47),vec3(.90,.70,.45));T=vec3(.94,.87,.73);kind=2;}
  else if(ds==2){A=THREE(vec3(.68,.31,.21),vec3(.75,.44,.30),vec3(.58,.24,.17));T=vec3(.87,.76,.62);kind=0;}
  else{A=THREE(vec3(.36,.50,.56),vec3(.76,.36,.23),vec3(.38,.53,.47));T=vec3(.90,.82,.66);kind=2;}
  K=vec3(.30,.145,.060);
 }else if(TN==3){ // red lacquer, white plaster between beams, indigo boards, dark cedar
  if(ds==0){A=THREE(vec3(.43,.060,.034),vec3(.31,.046,.034),vec3(.50,.115,.040));T=vec3(.15,.062,.032);kind=5;}
  else if(ds==1){A=THREE(vec3(.78,.72,.61),vec3(.66,.60,.51),vec3(.80,.67,.50));T=vec3(.13,.068,.040);kind=0;}
  else if(ds==2){A=THREE(vec3(.050,.105,.21),vec3(.065,.16,.22),vec3(.105,.095,.23));T=vec3(.50,.33,.13);kind=5;}
  else{A=THREE(vec3(.19,.090,.042),vec3(.26,.125,.055),vec3(.14,.075,.050));T=vec3(.44,.24,.09);kind=5;}
  K=vec3(.085,.040,.020);
 }
 else if(ds==0){A=THREE(vec3(.56,.115,.060),vec3(.38,.070,.050),vec3(.62,.235,.105));T=vec3(.76,.67,.54);K=vec3(.075,.095,.085);kind=1;}
 else if(ds==1){A=THREE(vec3(.82,.74,.60),vec3(.66,.62,.56),vec3(.84,.70,.49));T=vec3(.88,.83,.73);K=vec3(.13,.11,.08);kind=2;}
 else if(ds==2){A=THREE(vec3(.030,.22,.27),vec3(.040,.135,.33),vec3(.11,.35,.34));T=vec3(.70,.77,.76);K=vec3(.50,.57,.58);kind=3;}
 else{A=THREE(vec3(.120,.066,.036),vec3(.200,.100,.040),vec3(.085,.068,.058));T=vec3(.40,.215,.085);K=vec3(.27,.17,.075);kind=3;}
}
vec3 copper(vec2 q,float fw){float m=nz(q,.05).r;return mix(vec3(.13,.36,.30),vec3(.26,.50,.41),m)*(.74+.5*nz(q+2.,vec2(.31,.03)).r)*mix(1.,.8+.4*gr(q,.7),1.-smoothstep(.3,1.,fw));}
vec3 redcopper(vec2 q,float fw){float m=nz(q,.05).r;return mix(vec3(.52,.23,.10),vec3(.70,.37,.18),m)*(.78+.42*nz(q+2.,vec2(.31,.03)).r)*mix(1.,.85+.3*gr(q,.7),1.-smoothstep(.3,1.,fw));} // Bell Deep keeps its walls of copper polished, and only the domes went green
vec3 gilt(vec2 q){return mix(vec3(.50,.30,.090),vec3(.66,.43,.15),nz(q,.07).r)*(.82+.36*gr(q,.5));}
// The sky in the glass. No walk through the city for it: the sky itself, and less of it low down where the houses across the street stand in the way.
vec3 across(vec3 v,vec3 n,vec3 U,int ds,float fw,float y,float mark){vec3 rv=reflect(v,n);
 vec3 c=mix(daylightSky(vec3(rv.x,max(rv.y,.03),rv.z)),uDaylightSky[2]*1.25,ds==2?.55:.35)*(ds==2?vec3(.62,.94,1.12):ds==3?vec3(.80,.70,.58):vec3(.92,.97,1.))*mix(.22,1.,smoothstep(-.30,.30,rv.y+(vL.y-70.)/170.));
 if(fw<.3){float col=floor(dot(rv,U)*5.+dot(vL,U)*.03),house=.05+.42*h1(vec2(col,mark));c*=1.-.55*(1.-smoothstep(-.012,.012,rv.y-house*(1.-.006*y)))*(1.-smoothstep(.15,.3,fw));} // the roofs across the street stand in it
 return c;}
void facade(vec2 q,vec2 w,vec3 n,vec3 v,ivec3 ci,vec4 pl,int id){
 float cell=uDistrictCell,lvl=float(ci.y);bool ax=abs(n.x)>.5;vec3 U=ax?vec3(0,0,1):vec3(1,0,0);ivec3 u=ax?ivec3(0,0,1):ivec3(1,0,0),up=ivec3(0,1,0),front=ci+ivec3(n);
 float y=vL.y-cell,top=was(ci+up)?999.:lvl*cell,seed=pl.b/255.,fw=max(w.x,w.y),foot=was(front-up)?lvl-1.:-1.;int f=int(pl.g)-1; // top: where this piece of wall really ends. foot: where another roof or the street meets it
 float t1=fract(seed*7.31),t2=fract(seed*13.7),t3=fract(seed*29.3),sn=dot(SUN,n);vec2 st=vec2(dot(SUN,U),max(SUN.y,.05))/max(sn,.17);
 ivec2 bl=ivec2(floor((vec2(ci.xz)-66.)/12.));int ds=quarter(bl),kind=0,gs=TN==0?ds:TN==1?(ds==3?3:2):TN==2?0:3;bool high=pl.r*cell>52.&&f!=9,tall=high&&TN<2;
 vec3 A,T,K,S=vec3(0.);coats(ds,int(mod(float(bl.x+2*bl.y),3.)),A,T,K,kind);int laid=kind;float blank=0.;
 float BW=4.,FH=4.,D=.36,arch=0.,pier=0.,belt=.18,corn=.95,quoin=0.,rail=0.,trim=0.;vec2 a=vec2(1.1,.8),b=vec2(2.9,3.15),M=vec2(2.);
 if(f==0){arch=1.;a=vec2(.95,.7);b=vec2(3.05,3.4);belt=.24;M=vec2(2.,3.);trim=.22;quoin=1.;}
 else if(f==1){kind=TN==3?laid:0;a=vec2(1.3,.7);b=vec2(2.7,3.1);S=TN==3?vec3(.24,.045,.028):ds==0?vec3(.06,.23,.21):vec3(.12,.21,.34);trim=.13;}
 else if(f==2){BW=2.;a=vec2(.07,1.1);b=vec2(1.93,3.86);D=.12;M=vec2(1.);corn=.6;belt=.12;}
 else if(f==3){a=vec2(.55,.95);b=vec2(3.45,3.5);M=vec2(4.,3.);pier=.8;D=.42;}
 else if(f==4){BW=8.;a=vec2(.35,.03);b=vec2(7.65,3.2);D=1.2;M=vec2(6.,1.);rail=1.;belt=.0;}
 else if(f==5){BW=cell/3.;a=vec2(.72,.75);b=vec2(1.95,3.05);belt=.2;trim=.2;quoin=1.;}
 else if(f==6){kind=TN==0&&ds==2?4:kind;a=vec2(.5,1.05);b=vec2(3.5,3.2);M=vec2(3.,1.);belt=.3;trim=.12;}
 else if(f==7){a=vec2(.85,.95);b=vec2(3.15,3.55);M=vec2(2.,2.);pier=1.1;D=.40;belt=.26;corn=1.3;}
 else if(f==8){a=vec2(.34,1.15);b=vec2(3.66,3.76);M=vec2(3.,1.);pier=.56;D=.28;belt=.20;corn=1.4;}
 else if(f==10){BW=8.;a=vec2(-1.,1.22);b=vec2(9.,3.78);M=vec2(5.,1.);D=.24;belt=.16;}
 else if(f==11){a=vec2(.30,.55);b=vec2(3.70,3.30);M=vec2(5.,4.);pier=.5;D=.17;belt=.30;corn=.7;} // paper screens between posts
 else{A=id==10?vec3(.52,.09,.06):vec3(.80,.76,.68);T=vec3(.80,.74,.63);K=vec3(.08,.10,.10);kind=0;a=vec2(1.5,1.2);b=vec2(2.5,2.6);corn=.5;belt=.3;}
 if(id==12&&(TN==0||TN==2)||id==20){ // sheet metal over a roof, with a dormer or a round-headed light in it
  bool g_=id==20;kind=6;A=g_?vec3(.58,.36,.12):TN==2?vec3(.64,.30,.135):vec3(.19,.43,.355);T=g_?vec3(.70,.50,.20):TN==2?vec3(.78,.45,.23):vec3(.30,.52,.43);S=vec3(0.);pier=0.;quoin=0.;rail=0.;belt=.34;trim=.24;
  if(TN==2){BW=8.;FH=8.;a=vec2(3.,2.);b=vec2(5.,5.4);arch=1.;M=vec2(2.,3.);}else{BW=4.;a=vec2(1.25,1.1);b=vec2(2.75,3.);M=vec2(2.);}corn=.9;tall=false;
 }else if(id==30&&TN>0||id==14&&TN==1){blank=1.;kind=2;A=mix(A,T,.55);} // the stone at each side of an arch
 bool low=ci.y==1&&foot==0.&&f!=9&&blank<.5,lobby=low&&high&&TN!=3,shop=low&&!lobby&&y<4.75;float ly;if(pl.r>lvl){corn=min(corn,.7);tall=false;}
 if(lobby){BW=4.;FH=8.;a=vec2(.34,.22);b=vec2(3.66,6.7);M=vec2(2.,2.);D=.6;arch=TN==2||TN==0&&ds==1?1.:0.;pier=.6;rail=0.;trim=0.;belt=0.;quoin=0.;}
 if(shop){BW=ds>1||t3>.5?cell:4.;a=vec2(.5,.38);b=vec2(BW-.5,3.45);M=vec2(BW>5.?4.:2.,1.);D=f==0?1.1:.55;arch=f==0?1.:0.;if(arch>0.){BW=4.;b=vec2(3.5,3.9);}pier=0.;rail=0.;trim=0.;belt=0.;ly=y;}else ly=mod(y,FH);
 vec2 g=vec2(floor(q.x/BW),floor(y/FH)),l=vec2(q.x-g.x*BW,ly);float side_=(ax?n.x*3.:n.z*5.),wh=h1(g+vec2(seed*311.+side_,float(f)*17.)),aa=fw*.8+.004,dt=top-y;
 float nv=clamp(-dot(v,n),0.,1.),f5=1.-nv;f5*=f5*f5*f5*f5;float coat_=f==11||TN==3?.03:gs==2?.40:gs==3?.30:.15,refl=coat_+(1.-coat_)*f5*.8;
 // Who is in: whole floors are dark, one or two are lit from end to end, and the rest is a lamp here and there. Near and far ask the same rooms.
 vec2 rs=vec2(BW<3.5?BW*2.:4.,shop?4.75:max(4.,FH)),rk=vec2(floor(q.x/rs.x),floor(y/rs.y));float rh=h1(rk+vec2(seed*173.+side_,float(f)*5.)),fl=h1(vec2(rk.y+seed*97.,float(f)*3.+7.)),in3_=shop||lobby?.88:TN==3?(fl<.16?.08:fl>.70?.94:.50):fl<.34?.015:fl>.93?.94:fl>.80?.38:.13,on=step(1.-in3_,rh),down_=shop||lobby||TN==3?0.:step(.34,fl)*step(fl,.46);
 vec3 warm=TN==1&&t1>.5?(t1>.75?vec3(1.08,.50,.92):vec3(.46,.84,1.10)):TN==3?(id==25&&fract(fl*31.)>.45?vec3(1.10,.34,.44):vec3(1.24,.55,.155)):vec3(1.05,.66,.31);float home=TN==3?.56:.17,lit=mix(.55+.9*fract(rh*97.),1.,smoothstep(.22,.55,fw/FH*2.)); // no two rooms are equally bright, and far off they are one glow
 float plant=tall&&!lobby?edge(3.6-abs(mod(y+2.,36.)-34.),aa)*step(8.,dt):0.; // every ninth storey is for the machines
 float soon=shop||lobby?.17:.105,cheap=smoothstep(soon,soon*1.4,fw);vec2 look_=vec2(dot(v,U),v.y)/max(-dot(v,n),.05);vec3 c=vec3(0.),gl=vec3(0.),bu=vec3(0.);float off=0.,ro=.86,cl=0.;
 #define LEDGE(yy,at_,e) (edge((at_)-(yy),aa)*edge((yy)-((at_)-(e)*st.y),aa))
 if(cheap>0.){ // far off: floors, piers, sky in the glass, a lamp here and there
  float x0=max(a.x,0.),x1=min(b.x,BW),vx=mix(span(l.x,x0,x1,aa),(x1-x0)/BW,smoothstep(.22,.5,fw/BW));if(f==10)vx=1.;float hy=mix(span(l.y,a.y,b.y,aa),(b.y-a.y)/FH,smoothstep(.28,.6,fw/FH)),head_=edge(corn-dt,aa),gw=vx*hy*(1.-head_)*(1.-plant)*(1.-blank);
  vec3 wall_=A*(.80+.40*nz(q,.031).r)*(.92+.16*gr(q,.23));
  if(pier>0.){float s=min(l.x,BW-l.x);wall_*=mix(1.,mix(.86,1.12,edge(pier*.5-s,aa)),1.-smoothstep(.2,.5,fw/BW));}
  wall_=mix(wall_,T*.92,max(cov(abs(l.y-max(belt,.18)*.5),max(belt,.18)*.5,aa)*(shop||lobby?0.:1.),head_*(tall?.55:1.)));
  if(tall)wall_*=1.-.45*head_*step(.6,dt)*(1.-smoothstep(.25,.7,fw))*step(.5,fract(q.x/2.));
  wall_=mix(wall_,T*.42,plant);
  float fade=1.-smoothstep(.22,.5,fw),up_=(1.-head_)*(1.-plant);
  if(fade>0.&&f!=10){
   float d=hole(l,a,b,arch);if(arch>0.)gw*=mix(1.,edge(d,aa),fade);if(trim>0.)wall_=mix(wall_,T*.95,edge(d+trim,aa)*fade*up_);
   if(S.x>0.&&!shop&&!lobby)wall_=mix(wall_,S*(.7+.4*wh),edge(.33-min(abs(l.x-(a.x-.40)),abs(l.x-(b.x+.40))),aa)*span(l.y,a.y,b.y,aa)*fade*up_);
   float shade=max(LEDGE(y,top-corn,min(corn,1.4)*.8),belt>0.?LEDGE(l.y,FH,.26):0.);off=max(off,shade*(1.-gw)*fade);
   vec2 pz=l+look_*D;float side=gw*(1.-span(pz.x,x0,x1,aa)*span(pz.y,a.y,b.y,aa))*fade;gw-=side;wall_=mix(wall_,A*(look_.y<0.&&pz.y<a.y?.95:.6),side/max(1.-gw,1e-3)); // the side of the opening, as deep as it is
   if(rail>0.){float k=span(l.y,0.,1.08,aa)*(t2>.55?1.:.3)*fade*up_;gw*=1.-k;wall_=mix(wall_,t2>.55?mix(T,A,.3):vec3(.05),k);}
  }
  float some=mix(mix(on,in3_,smoothstep(.7,1.6,fw/rs.x*4.)),shop||lobby?.88:home,smoothstep(.45,1.1,fw/FH*2.));
  c=mix(wall_,vec3(.022,.032,.036),gw);gl=gw*(mix(across(v,n,U,gs,fw,y,seed*41.+side_)*refl*(.80+.40*fract(rh*31.)),mix(vec3(.62,.57,.46),A,.3)*(uZen*.35+uHorB*.25),down_*.55)+some*warm*(shop||lobby?mix(.60,.16,smoothstep(.10,.95,l.y/b.y))*(.55+.8*wh):.85*lit)*(1.-refl*.6)); // a lit ground floor is brightest at the door and goes dark towards its ceiling, and no two shops are equally bright
  if(shop||lobby)c=mix(c,T*.8,span(l.y,b.y+.3,shop?4.7:7.9,aa)*.7);
  c*=1.-.24*(1.-head_)*(1.-smoothstep(corn,corn+1.6,dt));
 }
 if(cheap<1.){ // near: the whole front
 vec3 cN,gN=vec3(0.),bN=vec3(0.);float oN=0.,rN=kind==4?.58:kind==3?.62:.86,kN=0.;
 float fx=mod(q.x,cell),ex=quoin>0.?min(!was(ci-u)?fx:99.,!was(ci+u)?cell-fx:99.):99.;vec3 r=vec3(dot(v,U),v.y,max(-dot(v,n),.05));
 bool shut=S.x>0.&&!shop&&!lobby;
 // the wall
 float d=hole(l,a,b,arch),in_=edge(d,aa);cN=shop&&ds==0?mix(A,T,.6)*.8:lobby?mix(A,T,ds==0?.7:.15):A;if(in_<1.)cN=kind==6?(id==20?gilt(q):TN==2?redcopper(q,fw):copper(q,fw))*(1.-.4*cov(abs(fract(q.x/.8+.5)-.5)*.8,.03,aa)):stuff((shop||lobby)&&(TN==0&&ds<2||TN==2)?2:kind,q,w,cN);
 if(pier>0.){float s=min(l.x,BW-l.x),on=edge(pier*.5-s,aa),to=st.x>0.?BW-pier*.5-l.x:l.x-pier*.5;cN=mix(cN*.94,cN*1.07,on);oN=max(oN,(1.-on)*edge(abs(st.x)*.32-to,aa));cN*=1.-.30*(1.-on)*(1.-smoothstep(0.,.3,s-pier*.5));}
 if(quoin>0.&&ex<1.1){float o=.45+.35*step(.5,fract(y/1.6)),on=edge(o-ex,aa);if(on>0.)cN=mix(cN,stuff(2,q,w,T),on);}
 if(trim>0.){float on=edge(d+trim,aa)*(1.-in_);if(on>0.)cN=mix(cN,T*(.86+.2*gr(q,.3)),on);}
 if(trim>0.||f==3||f==7){float in2=span(l.x,a.x-.2,b.x+.2,aa);float sill=in2*span(l.y,a.y-.16,a.y,aa);cN=mix(cN,T,sill);oN=max(oN,in2*LEDGE(l.y,a.y-.16,.2)*(1.-in_));}
 if(shut&&d<0.){float x=min(abs(l.x-(a.x-.40)),abs(l.x-(b.x+.40))),on=edge(.33-x,aa)*span(l.y,a.y-.04,b.y+.04,aa);vec3 p=S*(1.-.5*cov(abs(fract(l.y/.11+.5)-.5)*.11,.016,aa))*(.8+.4*wh);p*=1.-.4*cov(abs(abs(l.y-(a.y+b.y)*.5)-.02),.03,aa);cN=mix(cN,p,on);rN=mix(rN,.57,on);oN=max(oN,(1.-on)*edge(.33+min(.3,.1*abs(st.x))-x,aa)*.7*span(l.y,a.y-.2,b.y,aa)*(1.-in_));}
 if(belt>0.){float on=edge(belt-l.y,aa);if(on>0.)cN=mix(cN,T*(.80+.34*gr(q,.3))*(1.-.4*cov(l.y,.03,aa)),on);oN=max(oN,LEDGE(l.y,FH,.26)*(1.-in_));}
 if(lobby){float on=span(y,7.05,8.,aa);if(on>0.)cN=mix(cN,T*(.82+.3*gr(q,.3)),on);oN=max(oN,LEDGE(y,7.05,.5));}
 // the board over the shop. What hangs from it is Mei's
 if(shop){
  if(arch<1.&&l.y>3.6-aa&&l.y<4.57+aa){float on=span(l.y,3.62,4.55,aa);vec3 board=gs>1?vec3(.05,.06,.07):mix(T,A,.6)*.6;cN=mix(cN,board*(.85+.3*gr(q,.4)),on);}
  if(l.y<.36+aa)cN=mix(cN,vec3(.13,.12,.12)*(.8+.4*gr(q,.7)),edge(.36-l.y,aa));
  oN=max(oN,LEDGE(l.y,4.75,.3));
 }
 if(plant>0.){float lv=cov(abs(fract(y/.5+.5)-.5)*.5,.12,aa);cN=mix(cN,mix(T*.62,vec3(.03),lv*.8),plant);in_*=1.-plant;}
 // the crown
 {float on=edge(corn-dt,aa);if(on>0.){vec3 p=T*(.82+.32*gr(q,.3));
   if(tall){float fin=edge(.24-abs(fract(q.x/2.+.5)-.5)*2.,aa),in3=span(dt,.55,corn-.35,aa);p=mix(p,mix(A*.62,T*1.05,fin),in3);oN=max(oN,on*(1.-fin)*in3*edge(abs(st.x)*.4-abs(fract(q.x/2.+.5)-.5)*2.+.24,aa)*.8);p*=1.-.35*cov(abs(dt-.55),.05,aa);}
   else p*=(1.-.45*span(dt/corn,.55,.86,aa)*step(.5,fract(q.x/.55))*(1.-smoothstep(.12,.4,fw)))*(1.-.35*cov(abs(dt-corn*.5),.03,aa));
   cN=mix(cN,p,on);}
  in_*=(1.-on)*(1.-blank);float e=min(corn,1.4)*.8;oN=max(oN,(1.-on)*LEDGE(top-dt,top-corn,e));cN*=1.-.28*(1.-on)*(1.-smoothstep(corn,corn+1.2,dt));}
 // the opening: what is really behind that place, seen from here
 if(in_>0.){
  vec2 rd=r.xy/r.z,pz=l+rd*D;float dz=hole(pz,a,b,arch);Hole o;o.c=cN;o.g=vec3(0.);o.b=vec3(0.);o.ro=.85;o.cl=0.;o.off=0.;
  if(dz<=0.){ // its side
   float lo=0.,hi=D;if(arch>0.)for(int i=0;i<5;i++){float m=(lo+hi)*.5;if(hole(l+rd*m,a,b,arch)>0.)lo=m;else hi=m;}
   else{vec2 t=vec2(rd.x>0.?b.x-l.x:l.x-a.x,rd.y>0.?b.y-l.y:l.y-a.y)/(abs(rd)+1e-4);lo=clamp(min(t.x,t.y),0.,D);}
   vec2 e=l+rd*lo,k=min(e-a,b-e);vec3 sN=k.x<k.y&&!(arch>0.&&e.y>b.y-(b.x-a.x)*.5)?U*(e.x<(a.x+b.x)*.5?1.:-1.):vec3(0.,e.y<(a.y+b.y)*.5?1.:-1.,0.);
   o.c=(rail>0.?(sN.y>.5?vec3(.42,.27,.17):A*.95):mix(A,T,trim>0.?.7:.25)*.9)*mix(1.,.62,lo/D);o.b=sN-n;o.off=1.-edge(hole(e+st*lo+.001,a,b,arch)+.02,aa);
  }else{
   vec2 mm=(pz-a)/(b-a)*M,mg=abs(fract(mm+.5)-.5)*(b-a)/M;float bar=max(cov(min(mg.x,mg.y),f==11?.026:gs>1?.045:.032,aa),1.-edge(dz-.07,aa)),shade=1.-edge(hole(pz+st*D,a,b,arch),aa*1.5),hh=max(4.,FH);
   vec2 rp=vec2(q.x-rk.x*rs.x,shop?y:y-rk.y*hh)+rd*D;
   vec3 mid=vL;mid.y=cell+rk.y*hh+2.;if(ax)mid.z=(rk.x+.5)*rs.x;else mid.x=(rk.x+.5)*rs.x;on=max(on,paneOf(gazed(mid),fract(rh*19.)));
   vec3 avg=mix((uZen+uHorB)*.10,warm*.82*(shop||lobby?.6:lit),on);float near=1.-smoothstep(.05,.15,fw);
   vec3 in4=near>0.?mix(avg,room(rp,r,rs,shop?3.4:5.,rh,shop||lobby?on*.6:on*lit,shop),near):avg;
   bool paper=f==11&&!shop;
   if(paper){float who=fract(rh*53.),g_=exp(-length(pz-vec2(2.,2.1))*.5);in4=mix(vec3(.40,.35,.27)*(uZen*.5+uHorB*.4)+.004,warm*(.36+1.05*g_)*lit,on); // a lamp behind paper, and sometimes somebody between the two
    if(who>.66&&near>0.){vec2 k=pz-vec2(1.1+1.8*fract(rh*71.),.55);float body=min(length(k-vec2(0.,1.5))-.17,length(vec2(max(abs(k.x)-.16,0.),k.y-clamp(k.y,0.,1.12)))-.17);in4*=1.-.72*on*near*(1.-smoothstep(-.05,.12,body));}}
   if(!shop&&!lobby&&!paper&&(gs<2||down_>0.)){float bl_=down_>0.?.9:fract(wh*7.),cu=fract(wh*23.);if(bl_>.62){float down=b.y-(b.y-a.y)*(.15+.75*fract(wh*31.)),k=edge(pz.y-down,aa);in4=mix(in4,mix(vec3(.62,.57,.46),A,.25)*(uZen*.35+uHorB*.25+on*vec3(.55,.36,.18))*(1.-.25*cov(abs(fract(pz.y/.09+.5)-.5)*.09,.012,aa)),k);}
    else if(cu>.45){float x=min(pz.x-a.x,b.x-pz.x),k=edge(.12+.24*cu-x,aa);in4=mix(in4,pal(fract(seed*5.+.1*cu),.35)*(uZen*.4+uHorB*.3+on*vec3(.6,.4,.2))*(.8+.35*sin(pz.x*42.)*near),k);}}
   float tilt=1.+.16*(h1(floor(mm)+g*7.3+seed*19.)-.5); // no two panes hang quite the same
   o.c=vec3(.010,.016,.019);o.ro=.58;o.cl=0.;o.off=shade;o.g=in4*(1.-refl)+across(v,n,U,gs,fw,y,seed*41.+side_)*refl*tilt;
   o.c=mix(o.c,K,bar);o.g*=1.-bar;o.ro=mix(o.ro,.6,bar);o.cl*=1.-bar;
  }
  if(rail>0.){float bars=span(l.y,.0,1.02,aa)*(t2>.55?1.:max(cov(abs(fract(l.x/.15+.5)-.5)*.15,.018,aa),0.)),cap=cov(abs(l.y-1.05),.045,aa),k=max(bars,cap);vec3 p=t2>.55?mix(T,A,.3)*(1.-.25*cap):vec3(.045,.05,.05);
   o.c=mix(o.c,p,k);o.g*=1.-k;o.off=mix(o.off,0.,k);o.b=mix(o.b,vec3(0.),k);o.ro=mix(o.ro,.7,k);o.cl*=1.-k;}
  if(!shop&&!lobby&&(rail>0.||S.x>0.||f==5)&&TN!=1&&wh>.42){float y0=rail>0.?1.05:a.y,bush=gr(l+g*3.7,.55)*.55+gr(l+g*1.9,1.6)*.35,hi=y0-.12+bush*.8,k=edge(hi-l.y,aa)*edge(l.y-y0+(rail>0.?.3:.02),aa);vec3 p=mix(vec3(.045,.12,.03),vec3(.13,.24,.06),gr(l+g,1.9));p=mix(p,wh>.75?vec3(.72,.10,.12):vec3(.80,.42,.55),step(.66,gr(l*1.3+g*5.,1.7))*.9);
   o.c=mix(o.c,p,k);o.g*=1.-k;o.off=mix(o.off,0.,k);o.b=mix(o.b,vec3(0.),k);o.ro=mix(o.ro,.9,k);o.cl*=1.-k;}
  float k=in_;cN=mix(cN,o.c,k);gN=mix(gN,o.g,k);oN=mix(oN,o.off,k);rN=mix(rN,o.ro,k);kN=mix(kN,o.cl,k);bN=o.b*step(.5,k);
 }
 c=mix(cN,c,cheap);gl=mix(gN,gl,cheap);bu=bN*(1.-cheap);off=mix(oN,off,cheap);ro=mix(rN,ro,cheap);cl=kN*(1.-cheap);
 }
 c*=ci.y==1?mix(.62,1.,smoothstep(0.,5.,y)):foot>=0.?mix(.68,1.,smoothstep(0.,2.5,y-foot*cell)):1.;
 if(was(front+up)){float k=1.-smoothstep(0.,5.,lvl*cell-y);c*=1.-.5*k;if(TN==3)gl+=A*vec3(.26,.12,.040)*k;} // under the eaves it is darker, and in Lantern Reach a lamp hangs there
 C=c;G=gl;B=bu;RO=ro;CL=cl;OFF=off;
}
// Where a block is gone: floors, party walls and the rooms that were in there.
void torn(vec2 q,vec2 w,vec3 n,vec3 v,ivec3 ci,vec4 pl){
 float fw=max(w.x,w.y),aa=fw*.8+.004,seed=pl.b/255.,rough_=(gr(q,.13)-.5)*.5+(gr(q,.6)-.5)*.2;vec3 dust=vec3(.47,.43,.37)*(.7+.6*gr(q,.5));
 if(abs(n.y)>.5){vec2 f=abs(fract(q/4.+.5)-.5)*4.;float wall_=max(cov(f.x+rough_*.3,.16,aa),cov(f.y+rough_*.3,.16,aa));C=mix(dust*mix(.8,1.1,nz(q,.07).r),vec3(.42,.20,.13),wall_);C*=.72+.5*smoothstep(.35,.7,gr(q,.9));RO=.95;return;}
 vec3 U=abs(n.x)>.5?vec3(0,0,1):vec3(1,0,0);vec3 r=vec3(dot(v,U),v.y,max(-dot(v,n),.05));float y=vL.y-uDistrictCell;vec2 k=vec2(floor(q.x/4.),floor(y/4.)),l=vec2(q.x,y)-k*4.;
 float slab=max(edge(.32+rough_*.35-l.y,aa),edge(l.y-3.9,aa)),post=edge(.16+rough_*.2-min(l.x,4.-l.x),aa),solid=max(slab,post),h=h1(k+seed*71.);
 C=mix(vec3(.02),mix(vec3(.40,.19,.12)*(.75+.5*gr(q,.8)),dust*1.1,slab),solid);C=mix(C,vec3(.30,.12,.05),slab*cov(abs(fract(q.x/.5)-.5)*.5,.03,aa)*.7);
 G=(1.-solid)*mix(vec3(.05),room(l,r,vec2(4.),3.4,h,step(.7,h),false),1.-smoothstep(.1,.4,fw));RO=.95;
}
// Lantern Reach. A roof between two storeys: tiles above, their round ends, red rafters under them, and a lamp at every second post.
void eave(vec2 q,vec2 w,float seed){
 float fw=max(w.x,w.y),aa=fw*.8+.004,y=mod(vL.y,uDistrictCell),fine=1.-smoothstep(.12,.45,fw);
 vec3 tile=mix(vec3(.075,.165,.185),vec3(.125,.115,.185),step(.5,fract(seed*5.7)))*(.78+.44*nz(q,.09).r);
 float rib=abs(fract(q.x/.8)-.5)*2.,row=fract((y-2.2)/.86);
 vec3 c=tile*mix(1.,.45+1.1*sqrt(rib),fine)*mix(1.,.72+.40*row,fine)*mix(1.35,.75,clamp((y-2.2)/5.,0.,1.));
 c=mix(c,tile*1.7,edge(y-7.35,aa));c*=1.-.6*cov(abs(y-7.35),.05,aa);
 float disc=mix(.8,edge(.21-length(vec2((fract(q.x/.8)-.5)*.8,y-1.98)),aa),fine);c=mix(c,mix(vec3(.10,.045,.025),vec3(.60,.38,.13),disc),span(y,1.74,2.22,aa));
 vec3 raft=mix(vec3(.060,.022,.014),vec3(.46,.070,.034),mix(.45,edge(.20-abs(fract(q.x/.9)-.5)*.9,aa),fine));
 c=mix(c,raft,1.-edge(y-1.74,aa));c=mix(c,vec3(.36,.055,.030),1.-edge(y-.55,aa));
 float under=1.-edge(y-1.74,aa);G=c*vec3(.55,.26,.09)*under;
 vec2 m=vec2(mod(q.x,4.)-2.,(y-.92)*.86);float d=length(m);G+=vec3(1.55,.66,.20)*mix(edge(.46-d,aa)*(.62+.38*smoothstep(.5,0.,d)),.085*under,smoothstep(.35,1.,fw))+vec3(.24,.10,.030)*exp(-d*1.5)*under;
 C=c;B=vec3(0.,.8*step(2.22,y),0.);RO=.62;
}
// A house leaves a light for a lost story: a paper lantern as big as a room.
void paperlight(vec2 q,vec2 w,float seed){
 float cell=uDistrictCell,fw=max(w.x,w.y),aa=fw*.8+.004,y=mod(vL.y,cell),x=mod(q.x,cell);vec2 d=vec2(x-cell*.5,y-3.9)/vec2(3.7,3.5);
 float in_=span(x,.42,cell-.42,aa)*span(y,.8,7.05,aa),rib=cov(abs(fract(y/.78+.5)-.5)*.78,.035,aa),post=cov(abs(fract(x/2.4+.33)-.5)*2.4,.045,aa),g=exp(-dot(d,d)*1.15);
 C=mix(vec3(.13,.045,.025)*(.7+.6*gr(q,vec2(1.7,.2))),vec3(.62,.44,.25),in_);C=mix(C,vec3(.40,.24,.085),max(cov(abs(y-.8),.10,aa),cov(abs(y-7.05),.10,aa)));
 G=vec3(1.62,.74,.235)*(.26+1.0*g)*in_*(1.-.55*max(rib,post))*(.86+.28*nz(q+seed*9.,.13).r);RO=.9;
}
// Spark City. A band of light round the house. It stands still: no picture on it moves or blinks.
void lightband(vec2 q,vec2 w,float seed){
 float fw=max(w.x,w.y),aa=fw*.8+.004,y=mod(vL.y,uDistrictCell),t=fract(seed*9.7);
 vec3 a=t<.34?vec3(.060,.50,.74):t<.67?vec3(.70,.12,.52):vec3(.86,.44,.085),b=t<.34?vec3(.17,.20,.80):t<.67?vec3(.30,.14,.80):vec3(.80,.15,.16);
 float in_=span(y,1.7,6.3,aa),wave=.5+.5*sin(q.x*.085+seed*31.+y*.22),fine=1.-smoothstep(.12,.5,fw);
 vec2 k=floor(vec2(q.x/.8,y/.46));float word=step(.42,h1(vec2(floor(q.x/8.),seed*13.)))*span(y,2.9,5.1,aa)*step(.35,h1(k+seed*7.));
 C=mix(stuff(3,q,w,vec3(.085,.095,.12)),vec3(.03),in_);G=mix(a,b,wave)*in_*mix(.62,.40+.85*word,fine*.85+.15)*(1.-.35*cov(abs(fract(q.x/8.+.5)-.5)*8.,.05,aa));
 G+=mix(a,b,wave)*.10*(1.-in_)*exp(-abs(y-4.)*.35);RO=.5;
}
void tubes(vec2 q,vec2 w,float seed){
 float aa=max(w.x,w.y)*.8+.004,y=mod(vL.y,uDistrictCell),d=abs(mod(y,2.6)-1.3);vec3 a=fract(seed*9.7)<.5?vec3(.28,.95,1.25):vec3(1.25,.34,.92);
 C=stuff(3,q,w,vec3(.075,.085,.11));G=a*(cov(d,.15,aa)*1.35+.13*exp(-d*2.4));RO=.45;
}
// Where a tower is one bay wide at its top: a mast of struts, or in Lantern Reach a gilded pole with its rings.
void mast(vec2 q,vec2 w){
 float cell=uDistrictCell,aa=max(w.x,w.y)*.8+.004,y=mod(vL.y,cell),x=mod(q.x,cell);
 if(TN==3){float r=abs(fract(y/1.6)-.5)*2.;C=gilt(q)*mix(.45,1.35,smoothstep(.15,.7,r))*(.55+.6*(1.-abs(x-4.)/4.));B=vec3(0.,.4*sign(fract(y/1.6)-.5),0.);RO=.42;return;}
 vec3 iron=TN==1?vec3(.60,.65,.73):TN==2?vec3(.34,.20,.085):vec3(.52,.50,.47);float leg=edge(.55-min(x,cell-x),aa),tie=max(cov(abs(y-.25),.25,aa),cov(abs(y-4.),.16,aa)),cross_=max(cov(abs(x-y)*.707,.17,aa),cov(abs(cell-x-y)*.707,.17,aa)),k=max(leg,max(tie,cross_));
 C=mix(vec3(.030,.036,.046)+iron*.05,iron*(.75+.4*gr(q,.4)),k);RO=.6;
}
// The lamp room at the top of a tower: a gallery, glass between bars, a cap.
void lamproom(vec2 q,vec2 w,vec3 n){
 float cell=uDistrictCell,aa=max(w.x,w.y)*.8+.004,y=mod(vL.y,cell),x=mod(q.x,cell);if(abs(n.y)>.5){C=copper(q,max(w.x,w.y));RO=.6;return;}
 float in_=span(y,1.15,6.1,aa)*span(x,.28,cell-.28,aa),bar=max(cov(abs(fract(x/2.+.5)-.5)*2.,.07,aa),cov(abs(y-3.6),.05,aa));vec2 d=vec2(x-cell*.5,y-3.5)/vec2(3.4,2.4);
 C=mix(y>6.1?copper(q,max(w.x,w.y)):vec3(.24,.16,.075)*(.7+.5*gr(q,.5)),vec3(.05),in_*(1.-bar));C*=1.-.5*cov(abs(y-1.05),.10,aa);G=vec3(2.7,1.12,.36)*in_*(1.-bar)*(.22+1.05*exp(-dot(d,d)*1.3));RO=.6;
}
// What hangs over an arch or under the eaves.
void soffit(vec2 q,vec2 w,float seed){
 float cell=uDistrictCell,fw=max(w.x,w.y),aa=fw*.8+.004;vec2 l=mod(q,cell)-cell*.5;float d=length(l);
 if(TN==3){float gap=cov(abs(fract(q.x+.5)-.5),.17,aa);C=mix(vec3(.21,.075,.036)*(.7+.6*gr(q,vec2(.2,1.7))),vec3(.42,.066,.034),gap);G=C*vec3(.80,.38,.13)*(.35+.9*exp(-d*.42));RO=.9;return;}
 ivec2 bl=ivec2(floor(q/(cell*12.)+.5));vec3 A,T,K;int k_;coats(quarter(bl),int(mod(float(bl.x+2*bl.y),3.)),A,T,K,k_);
 vec2 m=min(mod(q,4.),4.-mod(q,4.));float beam=edge(.42-min(m.x,m.y),aa);C=mix(mix(T,A,.35)*.72,T,beam)*(.84+.3*gr(q,.4));C*=1.-.35*cov(abs(min(m.x,m.y)-.46),.05,aa);
 vec3 a=TN==1?vec3(.62,.92,1.10):vec3(1.25,.82,.42);float lamp=edge(.5-d,aa);G=a*(1.25*lamp+.17*exp(-d*.55)*C*2.);RO=.8;
}
// What lies flat takes the whole sun, so road and paving stand close together in light and it is their colour that tells them apart. A camera may whirl over them.
vec3 calm(vec3 c,float at,float by){float l=max(dot(c,vec3(.2126,.7152,.0722)),1e-4),t=at*pow(l/at,by);return max(mix(vec3(t),c*(t/l),1.35),0.);}
void roof(vec2 q,vec2 w,ivec3 ci,vec4 pl,int id){
 float cell=uDistrictCell,lvl=float(ci.y),fw=max(w.x,w.y),aa=fw*.8+.004,seed=pl.b/255.,sort=fract(seed*17.3),t1=fract(seed*7.31);int f=int(pl.g)-1;vec2 l=mod(q,cell);
 ivec3 ex=ivec3(1,0,0),ez=ivec3(0,0,1),up=ivec3(0,1,0);
 float out_=min(min(!was(ci-ex)?l.x:99.,!was(ci+ex)?cell-l.x:99.),min(!was(ci-ez)?l.y:99.,!was(ci+ez)?cell-l.y:99.)),by=min(min(was(ci-ex+up)?l.x:99.,was(ci+ex+up)?cell-l.x:99.),min(was(ci-ez+up)?l.y:99.,was(ci+ez+up)?cell-l.y:99.));
 vec4 big=nz(q,.027),mid=nz(q+5.,.19);float fine=gr(q,1.3);vec3 c;float ro=.92;
 float plate=joints(q/1.2,vec2(1.2),.012,w),tone=mix(1.,.86+.26*h1(floor(q/1.2)),1.-smoothstep(.3,1.,fw));
 vec3 flag=mix(vec3(.52,.47,.39),vec3(.46,.44,.41),t1)*tone*(1.-.45*plate);
 float bed=smoothstep(0.,.8,gr(floor(q/4.)*1.7,.13)*2.-1.); // which four metre fields are planted, decked or left bare
 vec2 m4=mod(q,4.),e4=min(m4,4.-m4);float in4=min(e4.x,e4.y),pick=h1(floor(q/4.)+seed*37.);
 bool covered=pl.r>lvl;if(TN==1&&!covered&&sort>.55)sort=sort>.8?.2:.4;
 if(TN==3&&!covered||id==2||id==10&&TN==3){ // tiled, each bay with its own ridge
  vec2 k=l-cell*.5;bool across_=abs(k.x)>abs(k.y);float along=across_?q.y:q.x,down=max(abs(k.x),abs(k.y)),fine_=1.-smoothstep(.12,.45,fw),rib=abs(fract(along/.8)-.5)*2.;
  vec3 tile=mix(vec3(.080,.170,.190),vec3(.130,.120,.190),step(.5,fract(seed*5.7)));c=tile*mix(1.,.5+1.*sqrt(rib),fine_)*mix(1.,.75+.4*fract(down/.62),fine_)*(across_==(k.x+k.y>0.)?1.14:.9);
  c=mix(c,tile*1.8,cov(abs(abs(k.x)-abs(k.y))*.707,.16,aa));ro=.62;
 }else if(id==12&&TN!=1||id==20||id==4&&TN==2){ // sheet metal, laid in strips
  c=id==20?gilt(q):copper(q,fw);c*=1.-.35*cov(abs(fract(q.x/.8+.5)-.5)*.8,.03,aa);ro=.6;
 }else if(covered){c=flag*(TN==2?vec3(1.06,1.,.9):vec3(1.));
 }else if(sort<.30){ // a garden on the roof
  float k=step(.34,pick)*edge(in4-.55,aa);vec3 grass=mix(vec3(.085,.17,.035),vec3(.20,.27,.075),mid.b)*(.62+.75*fine);grass=mix(grass,pick>.8?vec3(.62,.16,.26):vec3(.72,.58,.16),smoothstep(.70,.80,gr(q,.83))*.7);
  c=mix(flag,grass,k);c=mix(c,vec3(.34,.20,.11)*(.8+.4*fine),edge(in4-.38,aa)*(1.-edge(in4-.55,aa))*step(.34,pick));c*=1.-.3*k*(1.-smoothstep(.55,.9,in4));
 }else if(sort<.55){ // boards to sit on, between the flags
  float k=step(.55,h1(floor(q/8.)+seed*11.));vec2 b=vec2(q.x/.16,q.y/3.);b.y+=.37*h1(vec2(floor(b.x),3.));vec3 wood=mix(vec3(.44,.26,.14),vec3(.54,.37,.22),h1(floor(b)))*(.78+.44*gr(q,vec2(1.7,.16)))*(1.-.55*cov(abs(fract(b.x+.5)-.5)*.16,.008,w.x*.8+.004));
  c=mix(flag,mix(wood,vec3(.46,.29,.17),smoothstep(.1,.3,fw)),k);
 }else if(sort<.80){ // gravel, with a path of flags
  vec3 gr=mix(vec3(.50,.46,.39),vec3(.60,.56,.49),mid.b)*(.66+.68*gr(q,2.7))*(.84+.32*gr(q,.8));float path=edge(.75-abs(mod(q.x+4.,16.)-8.),aa);path=max(path,edge(.75-abs(mod(q.y+4.,16.)-8.),aa));c=mix(gr,flag*1.05,path);c*=1.-.25*cov(abs(min(abs(mod(q.x+4.,16.)-8.),abs(mod(q.y+4.,16.)-8.))-.8),.05,aa);
 }else{ // small clay tiles
  vec2 m=q/.4;c=mix(vec3(.55,.27,.17),vec3(.62,.38,.25),mix(.5,h1(floor(m)),1.-smoothstep(.15,.5,fw)))*(1.-.4*joints(m,vec2(.4),.012,w))*(.85+.3*mid.b);float star=step(.5,fract((floor(q.x/2.)+floor(q.y/2.))*.5));c*=mix(.93,1.06,star);
 }
 c*=.74+.52*big.r;c*=1.-.30*smoothstep(.55,.85,nz(q+9.,.061).r); // water stood here
 if(TN==1)c*=vec3(.82,.92,1.08);
 float cope=edge(.55-out_,aa);c=mix(c,vec3(.70,.65,.55)*(.82+.3*mid.b)*(1.-.3*cov(abs(fract(q.x/1.5+q.y/1.5+.5)-.5)*1.5,.014,aa)),cope);c*=1.-.55*edge(.80-out_,aa*2.)*(1.-cope); // the coping stone, and the gutter behind it
 c*=mix(.55,1.,smoothstep(0.,1.8,by));
 C=calm(c,.17,.62);RO=ro;
}
vec3 flags(vec2 q,vec2 w,float mid,float n){vec2 fm=vec2(q.x/1.1,q.y/.74);fm.x+=.5*mod(floor(fm.y),2.);return mix(vec3(.47,.405,.31),vec3(.51,.465,.375),mid)*mix(1.,.84+.3*h1(floor(fm)),n)*(1.-.45*joints(fm,vec2(1.1,.74),.011,w));}
// Every part of a street is worked out only where it lies.
void ground(vec2 q,vec2 w,ivec3 ci,vec4 pl){
 float cell=uDistrictCell,fw=max(w.x,w.y),aa=fw*.8+.004,P=cell*12.,H=P*.5;vec4 big=nz(q,.019),mid=nz(q+5.,.17);float fine=gr(q,1.15);vec2 l=mod(q,cell);vec3 c;float ro=.93,cl=0.;int k=int(pl.a);
 vec2 near_=vec2(min(was(ci+ivec3(-1,1,0))?l.x:99.,was(ci+ivec3(1,1,0))?cell-l.x:99.),min(was(ci+ivec3(0,1,-1))?l.y:99.,was(ci+ivec3(0,1,1))?cell-l.y:99.));
 float by=min(near_.x,near_.y),n=1.-smoothstep(.2,.7,fw),low_=1.;vec4 mark=vec4(0.); // the paint on the road goes on last, so nothing that evens out the ground takes its strength
 if(k==1){
  vec2 at=abs(mod(q,P)-H);bool across=at.x>at.y;float r=min(at.x,at.y),e=max(at.x,at.y),p=across?q.x:q.y,s=(across?mod(q.y,P):mod(q.x,P))-H,go=sign((across?mod(q.x,P):mod(q.y,P))-H);
  float rr=r;if(at.x<14.5&&at.y<14.5)rr=14.5-length(vec2(14.5)-at);
  float wr=across?w.y:w.x,ar=wr*.8+.004,kerb=rr-11.5,walk=edge(kerb,aa);vec3 tar=vec3(0.); // wr: how much of the road one dot covers from side to side. A line that runs away from the eye stays sharp that way
  if(walk<1.){
  tar=vec3(.108,.128,.158)*(.80+.40*gr(q,2.3))*(.88+.24*fine)*(.92+.16*big.r);
  tar*=1.+.12*exp(-pow(abs(abs(abs(s)-3.)-.9)*1.7,2.))*step(17.,e); // where the wheels run. No patches, no puddles: at eye height they read as dirt
  // The lines are the ones the road always had, as wide and as white. Far off they fade, so nothing glitters on the horizon.
  float open_=edge(e-23.6,aa),faint=1.-smoothstep(162.,490.,length(vP)),bars=mix(edge(.53-abs(mod(r,2.2)-1.1),ar),.48,smoothstep(.6,1.5,wr));
  float paint_=max(cov(abs(r-10.9),.13,ar),cov(abs(r-6.2),.12,ar)*edge(2.1-abs(mod(p,7.)-3.5),aa))*open_;
  paint_=max(paint_,edge(10.7-r,ar)*max(span(e,17.7,21.5,aa)*bars,span(e,22.5,23.1,aa)*step(0.,s*go*(across?-1.:1.))));
  float line_=cov(abs(r-.32),.12,ar)*open_,wear=.94+.12*gr(q,.47);
  mark=vec4(mix(vec3(.72,.81,.82),vec3(.89,.54,.15),step(paint_,line_)),max(paint_,line_)*wear*faint*(1.-walk));low_=mix(.50,1.,walk);
  {vec2 o=q-(floor(q/P)*P+H);float a_=length(o);if(a_<7.8+aa){vec2 m=vec2(atan(o.y,o.x)*max(1.,floor(a_/.34))*1.06,a_/.34);float st=h1(vec2(floor(m.x+.5*mod(floor(m.y),2.)),floor(m.y)));vec3 sett=mix(vec3(.25,.23,.21),vec3(.40,.36,.31),mix(.5,st,1.-smoothstep(.1,.35,fw)))*(1.-.5*cov(abs(fract(m.y+.5)-.5)*.34,.016,aa));float in_=edge(7.4-a_,aa);tar=mix(tar,sett,in_);low_=mix(low_,.9,in_);tar=mix(tar,vec3(.56,.51,.43),cov(abs(a_-7.4),.28,aa));tar=mix(tar,(TN==3?vec3(.24,.22,.20):TN==1?vec3(.30,.36,.46):vec3(.52,.24,.15))*(.8+.4*fine),cov(abs(a_-4.3),.34,aa));}} // a round of stone setts in every crossing
  vec2 mh=vec2(mod(p,32.)-16.,abs(s)-3.1);float lid=length(mh);tar=mix(tar,vec3(.17,.155,.14)*(1.-.5*cov(abs(fract((mh.x+mh.y)/.14)-.5)*.14,.03,aa)),edge(.46-lid,aa)*open_);tar*=1.-.6*cov(abs(lid-.48),.03,aa)*open_;
  ro=.80;
  }
  c=tar*(1.-.45*(1.-smoothstep(0.,.5,-kerb)));if(walk>0.)c=mix(c,flags(q,w,mid.b,n),walk);ro=mix(ro,.93,walk);cl*=1.-walk;c=mix(c,vec3(.60,.56,.49)*(.85+.25*fine)*(1.-.4*cov(abs(fract(p/1.4+.5)-.5)*1.4,.015,aa)),span(kerb,0.,.34,aa));
  vec2 pit=abs(vec2(r-13.4,mod(p,12.)-6.));if(e>22.&&max(pit.x,pit.y)<.95+aa){float o=edge(.85-max(pit.x,pit.y),aa);c=mix(c,mix(vec3(.13,.085,.05),mix(vec3(.07,.15,.03),vec3(.15,.25,.06),mid.b),smoothstep(.3,.5,fine))*(.6+.8*fine),o);c=mix(c,vec3(.24,.22,.20),cov(abs(max(pit.x,pit.y)-.85),.06,aa));}
 }else if(k==3){ // the middle square
  float a_=length(q);vec2 m=vec2(atan(q.y,q.x)*max(1.,floor(a_/.5))*1.02,a_/.5);float st=h1(vec2(floor(m.x+.5*mod(floor(m.y),2.)),floor(m.y)));vec3 pale=vec3(.62,.56,.45),clay=vec3(.52,.24,.15),dark=vec3(.17,.18,.19);
  float ring=mod(a_,8.);c=mix(pale,clay,span(ring,2.6,3.4,aa));c=mix(c,dark,span(ring,3.4,3.8,aa));c*=mix(1.,.80+.36*st,1.-smoothstep(.12,.5,fw));c*=1.-.4*cov(abs(fract(m.y+.5)-.5)*.5,.012,aa);
  float th=atan(q.y,q.x),ray=abs(fract(th/6.2832*8.+.5)-.5)/8.*6.2832*a_;c=mix(c,mix(dark,vec3(.72,.50,.20),step(.5,fract(th/6.2832*8.))),edge((1.-a_/20.)*2.6-ray,aa)*edge(20.-a_,aa));
  c*=.8+.4*big.r;float rim_=max(abs(q.x),abs(q.y));c=mix(c,flags(q,w,mid.b,n),edge(rim_-29.,aa));c=mix(c,vec3(.60,.56,.49),cov(abs(rim_-29.),.2,aa));
 }else if(k==4){ // grass, a path across and flowers round the middle
  vec2 o=mod(q+H,P)-H;float a_=length(o),path=min(min(abs(o.x+sin(o.y*.09)*3.),abs(o.y+sin(o.x*.11)*3.)),abs(a_-15.));float edge_=max(abs(o.x),abs(o.y));
  vec3 g=mix(vec3(.075,.155,.030),vec3(.17,.26,.065),mid.b)*(.60+.80*gr(q,2.1))*(.75+.5*gr(q,.6));g*=1.+.10*sign(sin(o.x*1.5708))*n;g=mix(g,vec3(.30,.27,.10),.35*smoothstep(.6,.85,big.r));g=mix(g,vec3(.86,.82,.62),step(.80,gr(q,1.7))*.5*(1.-smoothstep(.05,.15,fw)));
  vec3 sand_=mix(vec3(.56,.47,.34),vec3(.64,.55,.42),mid.b)*(.74+.5*gr(q,2.9));c=mix(g,sand_,edge(1.5-path,aa));c*=1.-.35*cov(abs(path-1.55),.09,aa);
  float bed=span(a_,4.6,8.2,aa)*edge(path-2.,aa);vec3 fl=mix(vec3(.10,.17,.04),pal(floor(fract(atan(o.y,o.x)/6.2832)*8.)*.17+.02,.85)*vec3(1.,.7,.8),smoothstep(.42,.6,gr(q,1.4)));c=mix(c,fl,bed);
  c=mix(c,vec3(.58,.53,.45)*(.85+.3*fine),edge(3.4-a_,aa));c=mix(c,vec3(.02,.05,.06),edge(2.7-a_,aa));ro=mix(ro,.06,edge(2.7-a_,aa));cl=edge(2.7-a_,aa);
  c=mix(c,flags(q,w,mid.b,n),edge(edge_-29.5,aa));c=mix(c,vec3(.60,.56,.49),cov(abs(edge_-29.5),.18,aa));
 }else if(k==5){ // the quay
  vec2 m=vec2(q.x/2.4,q.y/1.2);m.x+=.5*mod(floor(m.y),2.);c=mix(vec3(.42,.39,.34),vec3(.52,.48,.42),mix(.5,h1(floor(m)),n))*(.74+.5*fine)*(1.-.5*joints(m,vec2(2.4,1.2),.018,w));
  vec4 wet=vec4(plan(ci.xz-ivec2(1,0)).a,plan(ci.xz+ivec2(1,0)).a,plan(ci.xz-ivec2(0,1)).a,plan(ci.xz+ivec2(0,1)).a);float s=min(min(wet.x<.5?l.x:99.,wet.y<.5?cell-l.x:99.),min(wet.z<.5?l.y:99.,wet.w<.5?cell-l.y:99.));
  c=mix(c,vec3(.62,.58,.50)*(.8+.35*fine),edge(.9-s,aa));c*=1.-.5*cov(abs(s-.92),.03,aa);c=mix(c,vec3(.80,.54,.10)*(.8+.3*fine),cov(abs(s-1.6),.09,aa)*smoothstep(.2,.5,gr(q,.5)+.15));c*=.78+.44*big.r;
 }else{c=flags(q,w,mid.b,n)*(.80+.40*big.r);float rim_=max(abs(mod(q.x+H,P)-H),abs(mod(q.y+H,P)-H));c=mix(c,vec3(.36,.21,.15)*(.8+.4*fine),span(rim_,29.6,30.4,aa));}
 PT=mark.a;C=mix(calm(c,.17,.55)*low_,mark.rgb,mark.a)*mix(.5,1.,smoothstep(0.,2.4,by));RO=ro;CL=cl;{float s=max(0.,1.-by*.2);G+=vec3(.13,.080,.036)*s*s;if(pl.r>.5)G+=C*vec3(.34,.22,.11);} // the ground floors light the paving at their feet
}
void quay(vec2 q,vec2 w){
 float fw=max(w.x,w.y),aa=fw*.8+.004,y=vL.y;vec2 m=vec2(q.x/2.,y/1.);m.x+=.5*mod(floor(m.y),2.);vec3 c=mix(vec3(.36,.33,.29),vec3(.47,.43,.37),h1(floor(m)))*(.7+.6*gr(q,.6))*(1.-.5*joints(m,vec2(2.,1.),.022,w));
 c=mix(c,vec3(.60,.56,.48)*(.85+.3*gr(q,.8)),edge(y-7.2,aa));float tide=1.2+.9*nz(q,.09).r;c=mix(c,mix(vec3(.06,.09,.04),vec3(.12,.16,.06),gr(q,.9)),1.-smoothstep(tide,tide+1.1,y));c*=mix(.45,1.,smoothstep(-.3,.9,y));
 float post=edge(.22-abs(mod(q.x,8.)-4.),aa)*edge(6.6-y,aa);c=mix(c,vec3(.17,.11,.07)*(.7+.6*gr(q,vec2(2.,.2))),post);C=c;RO=.8;
}
`+through(wall,';')+`void main(){
 vec3 rim=seen_();
 int id=int(vId);vec3 n=normalize(vNo),v=normalize(vP);vec2 q=abs(n.y)>.5?vL.xz:abs(n.x)>.5?vL.zy:vL.xy;gX=dFdx(q);gY=dFdy(q);LO=8.+.5*log2(max(max(dot(gX,gX),dot(gY,gY)),1e-8));vec2 w=max(vec2(length(vec2(gX.x,gY.x)),length(vec2(gX.y,gY.y))),.002);
 SUN=uDaylightSky[0];C=vec3(.4);G=vec3(0.);B=vec3(0.);RO=.9;ME=0.;CL=0.;OFF=0.;PT=0.;
 TN=int(uTown+.5);ivec3 ni=ivec3(n*1.01),ci=ivec3(floor((vL-n*.05)/uDistrictCell))+ivec3(72,0,72);vec4 pl=plan(ci.xz);bool lamp=pl.g>63.;if(lamp)pl.g-=64.;float lvl=float(ci.y),seed=pl.b/255.;id=int(vId&127u);
 if(was(ci+ni))torn(q,w,n,v,ci,pl); // somebody lived behind this
 else if(ci.y==0){if(n.y>.5)ground(q,w,ci,pl);else quay(q,w);}
 else if(lamp&&pl.r<=lvl)lamproom(q,w,n);
 else if(n.y>.5)roof(q,w,ci,pl,id);
 else if(n.y<-.5)soffit(q,w,seed);
 else if(TN==3&&ci.y>1&&(id==2||id==10&&ci.y%6==0))eave(q,w,seed); // on the ground floor there is a shop, never a roof
 else if(id==19)paperlight(q,w,seed);
 else if(TN==1&&id==21)lightband(q,w,seed);
 else if(TN==1&&id==37)tubes(q,w,seed);
 else if(id==5&&ci.y>4&&!was(ci+ni.zyx)&&!was(ci-ni.zyx))mast(q,w);
 else facade(q,w,n,v,ci,pl,id);
 vec3 b=n+B;b=normalize(b-SUN*max(0.,dot(b,SUN))*OFF*.96+1e-5);
 {float l=dot(C,vec3(.2126,.7152,.0722));C=mix(vec3(l),C,1.+.42*smoothstep(90.,520.,length(vP)));} // the haze takes colour away, so what stands far off is painted stronger, and as light as before
 Matter M;M.color=clamp(C,0.,1.);M.rough=clamp(RO,.04,1.);M.metal=ME;M.clear=min(1.,CL);M.bump=b-n;M.glow=vec3(0.);
 vec3 r=reflect(v,b),c=light(vL,n,v,M);
 for(int i=0;i<8;i++){if(uLamp[i].w<=0.)continue;vec3 l=uLamp[i].xyz-vL;float d2=dot(l,l),q2=uLamp[i].w;l*=inversesqrt(max(d2,1e-4));float at=q2/(d2+16.);c+=uLampC[i]*at*(max(dot(b,l),0.)*C+pow(max(dot(r,l),0.),30.)*(1.-RO)*.6+C*.06);}
 c+=G;{float x=max(dot(c,vec3(.2126,.7152,.0722)),1e-6)*uDaylightMore.z;c*=mix(${SOFT.paint}*(x>${SOFT.from}?pow(x/${SOFT.from},${(SOFT.by-1).toFixed(2)}):1.),1.,PT);} // what the sun makes brighter than a middle grey rises half as fast, so a wall in the sun and one in the shade stand closer together
 oC=vec4(c+rim,1.);
}
`

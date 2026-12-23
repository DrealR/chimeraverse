// The paint and a plain evening light to judge the skin by. The game has its own light: the join swaps that half out.
// Paint is a layer of its own. It is drawn at an address on the finished wall (metres along it, metres up it), so a window has a
// crisp frame, a pane, a depth and a lamp inside at any distance, and never knows that there were cells.
const air=/* glsl */`#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
uniform vec3 uEye,uSun;uniform float uTime;
const vec3 SUN=vec3(5.4,3.5,1.9);
vec3 skyAt(vec3 d){float w=dot(normalize(d.xz+1e-5),normalize(uSun.xz+1e-5))*.5+.5,h=pow(clamp(.5*d.y+sqrt(.25*d.y*d.y+.0002),1e-4,1.),.45);vec3 low=mix(vec3(.42,.47,.62),vec3(1.05,.66,.42),w*w),c=mix(low,vec3(.13,.29,.60),h);float e=max(0.,dot(d,uSun));return c+vec3(1.,.6,.3)*(pow(e,8.)*.25+pow(e,64.)*.5);}
vec3 film(vec3 c){c*=.82;c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);return pow(clamp(c,0.,1.),vec3(1./2.2));}
vec3 haze(vec3 c,vec3 p){vec3 d=p-uEye;float l=length(d),a=1.-exp(-l*.0011*exp(-max(0.,min(p.y,uEye.y))*.006));return mix(c,skyAt(normalize(vec3(d.x,d.y+.04*l,d.z))),a);}
`
const shade=/* glsl */`
uniform sampler2DShadow uShade;uniform mat4 uShadeCam;uniform int uFine;
float sunAt(vec3 p,vec3 n){vec4 q=uShadeCam*vec4(p+n*.30,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(1))))return 1.;float t=0.,k=1./float(textureSize(uShade,0).x);
  if(uFine==0){for(int i=0;i<4;i++)t+=texture(uShade,vec3(s.xy+(vec2(i&1,i>>1)-.5)*k*1.5,s.z-.0006));return t*.25;}
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)t+=texture(uShade,vec3(s.xy+vec2(x,y)*k*1.2,s.z-.0005));return t/9.;}
`
export const vs=/* glsl */`#version 300 es
layout(location=0) in vec3 aAt;layout(location=1) in vec3 aWay;layout(location=2) in float aOpen;layout(location=3) in vec3 aPaint;layout(location=4) in uint aKin;layout(location=5) in vec4 aHouse;layout(location=6) in vec4 aWall;
uniform mat4 uCam;out vec3 vAt,vWay,vPaint;out float vOpen;out vec2 vUV;flat out int vKin;flat out vec4 vHouse;flat out vec2 vSize;
void main(){vAt=aAt;vWay=aWay;vOpen=aOpen;vPaint=aPaint;vKin=int(aKin);vHouse=aHouse;vec4 w=aWall*655.35;vUV=w.xz;vSize=w.yw;gl_Position=uCam*vec4(aAt,1.);}`
export const walls=/* glsl */`
float hash(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float fog(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
// a line of half-width a round every whole number, as much of it as a pixel w wide can see
float bar(float x,float a,float w){float f=abs(fract(x+.5)-.5);w=max(w,1e-4);return mix(clamp((a-f)/w+.5,0.,1.),2.*a,smoothstep(.35,.9,w));}
float edge(float d,float w){return clamp(d/max(w,1e-4)+.5,0.,1.);} // 1 where d>0
float box(vec2 p,vec2 h,vec2 w){return edge(h.x-abs(p.x),w.x)*edge(h.y-abs(p.y),w.y);}
struct Stuff{vec3 body;vec3 glow;float mirror;float shine;vec3 n;float dent;};
float over(float a){return abs(a)<1e-4?(a>0.?1e-4:-1e-4):a;}
// The room behind a window, seen from outside: walls, a floor, a lit ceiling, something standing at the back.
vec3 room(vec2 p,vec3 size,vec3 v,float seed){vec3 t=vec3((v.x>0.?size.x-p.x:-p.x)/over(v.x),(v.y>0.?size.y-p.y:-p.y)/over(v.y),size.z/max(v.z,1e-3));float k=min(t.x,min(t.y,t.z));vec3 q=vec3(p,0.)+v*k;
  float deep=q.z/size.z,up=q.y/size.y,x=q.x/size.x;vec3 c;vec3 paint=mix(vec3(.86,.80,.70),mix(vec3(.55,.62,.60),vec3(.80,.56,.42),step(.6,fract(seed*7.))),.6);
  if(k==t.y)c=v.y>0.?vec3(.95)+2.2*(1.-smoothstep(.06,.10,abs(x-.5)))*(1.-smoothstep(.30,.36,abs(deep-.5))):vec3(.34,.24,.17);
  else if(k==t.x)c=paint*.72*(1.-.5*box(vec2(deep-.55,up-.52),vec2(.16,.16),vec2(.01)));
  else{c=paint*.9;float a=x-.2-.5*seed;c*=1.-.72*box(vec2(a,up-.22),vec2(.17,.22),vec2(.01));float s=box(vec2(x-.75+.4*seed,up-.6),vec2(.10,.14),vec2(.01));c=mix(c,vec3(.25,.30,.42)+fract(seed*13.)*vec3(.5,.2,.0),s);}
  return c*mix(1.05,.6,deep)*mix(.7,1.08,up);}
vec3 lampOf(float h){return h<.7?mix(vec3(1.,.60,.28),vec3(1.,.78,.52),h/.7):h<.9?vec3(.86,.90,1.):vec3(1.,.50,.36);}
Stuff stuffAt(vec3 at,vec3 n,vec3 v,vec3 paint,int kin,vec4 house,vec2 uv,vec2 size,float fu,float fv){
  Stuff s;vec3 px=fwidth(at);float far=length(px),near=1.-smoothstep(.04,.16,far);bool wall=size.x>0.;float u=uv.x,h=uv.y,W=max(size.x,.01),H=max(size.y,.01),own=floor(house.w*255.+.5);
  vec3 T=normalize(vec3(-n.z,0.,n.x)+1e-5),I=vec3(dot(v,T),v.y,max(.06,-dot(v,n)));vec2 slant=clamp(I.xy/I.z,-4.,4.);
  float grain=fog(at*.35)*.4+fog(at*1.7)*.35+mix(.125,fog(at*7.)*.25,near);
  s.body=paint*(.80+.4*grain);s.glow=vec3(0);s.mirror=0.;s.shine=0.;s.n=n;s.dent=1.;
  float ends=house.z*step(2.5,W),side=min(u,W-u);
  if(ends>.5&&fu<.12){float b=(1.-smoothstep(.0,.10,side))*(u<W*.5?-1.:1.);s.n=normalize(n+T*b*.8*(1.-smoothstep(.05,.12,fu)));}
  if(!wall&&kin==4&&house.y>.5){ // cast bronze: rubbed bright where it stands proud, brown and a little green where the rain stays
    vec3 q=vec3(at.x*.8-at.z*.6,at.y,at.x*.6+at.z*.8);q=vec3(q.x,q.y*.6-q.z*.8,q.y*.8+q.z*.6);float run=fog(q*1.3)*.6+fog(q.zxy*2.9)*.4,old=smoothstep(.55,.85,run)*.55;s.body=mix(paint*vec3(.80,.62,.48)*(.60+.30*run+.14*fog(q.yzx*6.1)),vec3(.13,.24,.20)*(.8+.4*grain),old);s.shine=.62*(1.-.6*old);return s;}
  if(!wall&&kin==4){s.body=vec3(.36,.37,.385)*(.8+.35*grain);s.shine=.6;return s;}
  if(!wall&&kin!=5&&kin!=8&&kin!=10&&kin!=6&&kin!=9){ // a floor, a roof, a ledge
    float row=floor(at.z/.93),bx=at.x/1.45+hash(vec3(row,1.,own))*7.,w1=px.x/1.45,w2=px.z/.93,joint=max(bar(at.z/.93,.012,w2),bar(bx,.008,w1))*(1.-smoothstep(.10,.35,max(w1,w2)));float t=hash(vec3(floor(bx),row,3.));
    vec3 slab=mix(vec3(.25,.245,.235),paint,kin==3||kin==7?.75:.25);s.shine=.05;
    if(kin==7){float damp=smoothstep(.2,1.9,at.y+.5*fog(at*.7));if(house.y>.5){joint=0.;t=fog(vec3(at.x*1.1,at.y*5.,at.z*1.1));}joint*=.6;slab=mix(mix(vec3(.10,.115,.075),vec3(.13,.13,.12),fog(at*.9)),slab,damp);s.shine=mix(.35,.05,damp);}
    s.body=slab*(.74+.32*grain+.14*t*near)*(1.-.45*joint);
    if(kin==11){float b=bar(at.x/.22,.03,px.x/.22);s.body=mix(vec3(.36,.225,.13),vec3(.30,.27,.24),step(.5,hash(vec3(own,floor(at.y*.5+.3),4.))))*(.75+.45*fog(vec3(at.x*4.5,1.,at.z*.6)))*(1.-.4*b);}
    return s;}
  if(kin==1){ // a curtain of glass: thin floors, thin posts, a pane set back, and a room
    float nb=max(1.,floor(W/1.5+.5)),bw=W/nb,m=u/bw,wm=fu/bw,st=(at.y-5.)*.3,ws=fv*.3;vec2 id=vec2(mod(floor(m),nb),floor(st));float fade=smoothstep(.22,.7,max(wm,ws*1.6));
    vec2 q=vec2((fract(m)-.5)*bw,(fract(st)-.5)*3.333),half_=vec2(bw*.5-.045,1.40);float op=box(q-vec2(0,.03),half_,vec2(fu,fv));vec2 p=q-vec2(0,.03)+slant*.14;float pane=mix(op*box(p,half_,vec2(fu,fv)+.004),.80,fade);
    vec2 pair=vec2(floor(mod(m,nb)*.5),id.y);float r=hash(vec3(pair,own+3.)),r2=hash(vec3(pair.yx,own+9.)),lit=step(r,house.x*.85),blind=r2>.55?(r2-.55)*1.5:0.;
    vec3 lamp=lampOf(r2)*(.55+.7*hash(vec3(pair,own+2.)));vec2 inn=vec2((fract(mod(m,nb)*.5))*2.*bw,q.y+1.667);vec3 in3=room(inn,vec3(2.*bw,3.333,4.5),I,r);
    float bl=edge(q.y-(1.40-2.8*blind),fv);vec3 g=mix(in3*(lit>.5?lamp*1.15:vec3(.020,.028,.036)),(lit>.5?lamp*.50:vec3(.05,.052,.055))*(.85+.15*bar(q.y/.09,.3,fv/.09)),bl*.92);
    g=mix(g,mix(vec3(.020,.026,.032),vec3(.9,.60,.36)*.52,house.x*.85),fade);
    float band=step(.5,house.y)*step(.88,hash(vec3(id.y,own,1.)));g=mix(g,vec3(1.35,.30,.55)*(mix(in3.g*in3.g,.42,fade)*.85+.05),band*(1.-.6*bl));
    // the bays at its four corners are teal from foot to head, as the city paints them
    float cn=W*.25,cb=abs(fract((floor(m)+.5)*bw/cn+.5)-.5)*cn,cu=abs(fract(u/cn+.5)-.5)*cn,teal=mix(step(cb,bw*.76),edge(1.5-cu,fu),fade)*(1.-step(.5,house.z));
    if(teal>.004){ // coloured glass, not a coloured tile: a slim frame with a rail, a narrow winter room behind it, and the town and the sky across the front
      float r3=hash(vec3(id,own+1.)),fr=1.-box(p,half_-vec2(.07),vec2(fu,fv)),rail=box(p-vec2(0,.58),vec2(bw,.035),vec2(fu,fv)),slim=max(fr,rail)*(1.-fade)*teal;vec3 inside=room(vec2(q.x+bw*.5,q.y+1.667),vec3(bw,3.333,2.4),I,r3);
      vec3 R=reflect(v,normalize(n+(T*(r3-.5)+vec3(0,hash(vec3(id.yx,own+13.))-.5,0))*.05*(1.-fade)));float az=atan(R.z,R.x),line=.05+.34*fog(vec3(cos(az)*5.,sin(az)*5.,3.))*fog(vec3(cos(az)*17.,sin(az)*17.,8.)),sky=smoothstep(line-.015,line+.03,R.y)*(.62+.38*(1.-smoothstep(.1,.9,R.y)));
      g=mix(g,vec3(.055,.27,.30)*(mix(inside*inside*(.30+.55*r3)+.10,vec3(.50),fade)+sky*vec3(.80,.72,.74)*(.55+.45*(1.-smoothstep(-1.5,1.5,q.y)))),teal);pane*=1.-slim;}
    vec3 frame=mix(vec3(.20,.205,.215),vec3(.42,.44,.47),1.-smoothstep(-1.6,-1.45,q.y)+step(1.55,q.y))*(.85+.3*grain);float jamb=op*(1.-box(p,half_,vec2(fu,fv)))*(1.-fade);
    vec2 tilt=(vec2(hash(vec3(id,own+5.)),hash(vec3(id,own+6.)))-.5)*.018*(1.-fade);
    s.body=mix(frame*(1.-.45*jamb),vec3(.018,.024,.030),pane);s.glow=g*pane;s.mirror=pane;s.shine=.35*(1.-pane);s.n=normalize(s.n+(T*tilt.x+vec3(0,tilt.y,0))*pane);
    float cap=max(edge(h-H+.9,fv),edge(.7-h,fv));cap=max(cap,ends*edge(.20-side,fu));s.body=mix(s.body,vec3(.33,.345,.37)*(.85+.3*grain),cap);s.glow*=1.-cap;s.mirror*=1.-cap;s.shine=mix(s.shine,.4,cap);
  }else if(kin==2&&house.y>.5){ // timber in the water: long planks between posts, dark and green where it is wet
    float nb=max(1.,floor(W/2.6+.5)),bw=W/nb,m=u/bw,row=floor(at.y/.36),x=(fract(m)-.5)*bw,post=edge(.13-abs(x),fu),j=bar(at.y/.36,.035,fv/.36)*(1.-smoothstep(.2,.6,fv/.36)),r=hash(vec3(row,floor(m),own));
    vec3 b=vec3(.125,.066,.038)*(.72+.5*r)*(.65+.8*fog(vec3(at.x*1.2,at.y*8.,at.z*1.2)));b*=1.-.6*j;b=mix(b,vec3(.085,.044,.026)*(.8+.4*grain),post);b*=1.-.35*edge(.20-abs(x),fu)*(1.-post);
    s.body=mix(b,vec3(.045,.055,.035),.75*(1.-smoothstep(.1,.9,at.y+.35*fog(at*1.1))));s.shine=.12;
  }else if(kin==2){ // cedar and paper: every bay is something else
    float nb=max(1.,floor(W/2.6+.5)),bw=W/nb,m=u/bw,sh=H/max(1.,floor(H/4.+.5)),st=h/sh;vec2 id=vec2(floor(m),floor(st));float wm=fu/bw,fade=smoothstep(.10,.34,max(wm,fv/sh));vec2 q=vec2((fract(m)-.5)*bw,(fract(st))*sh);
    float r=hash(vec3(id,own)),r2=hash(vec3(id.yx,own+4.)),lit=step(r2,.25+house.x*.9);vec3 wood=vec3(.115,.058,.032)*(.65+.8*fog(vec3(at.x*8.,at.y*.8,at.z*8.)));
    vec2 c=vec2(0,sh*.5+.12),half_=vec2(bw*.5-.10,sh*.5-.32);float low=r<.55?.95:0.;vec2 e=q-c,p=e+slant*.16;float op=box(e,half_,vec2(fu,fv)),pane=op*box(p,half_,vec2(fu,fv));
    vec2 z=p+half_;float up=edge(z.y-low,fv),lat;
    if(r<.30)lat=max(bar(z.x/.115,.20,fu/.115),bar(z.y/1.05,.03,fv/1.05));
    else if(r<.62)lat=max(bar(z.x/(half_.x*2./5.),.035,fu*5./(half_.x*2.)),bar((z.y-low)/.46,.045,fv/.46));
    else if(r<.86)lat=max(bar(z.x/half_.x,.045,fu/half_.x),max(bar(z.y/.80,.022,fv/.80),step(.72,r)*edge(1.05-z.y,fv)*bar(z.x/.09,.25,fu/.09)));
    else lat=max(bar(z.y/.16,.28,fv/.16),bar(z.x/half_.x,.05,fu/half_.x));
    lat=max(lat,1.-up);float tone=.55+.75*hash(vec3(id,own+7.)),spot=exp(-dot(p-vec2(half_.x*(r2-.5),.5),p-vec2(half_.x*(r2-.5),.5))*.35);
    vec3 paper=vec3(1.55,.86,.36)*tone*(.35+.75*spot)*lit,off=paint*.42;float person=lit*step(.80,hash(vec3(id,own+8.)))*(1.-smoothstep(.0,.10,min(length((p-vec2(.35,-.02))*vec2(1.,.85))-.17,max(abs(p.x-.35)-.26+.1*(p.y+.9),p.y+.22))));paper*=1.-.6*person;
    vec3 g=paper*(1.-lat)*pane;vec3 b=mix(wood*1.25,mix(off,wood*(1.05-.35*up),lat),pane);b*=1.-.55*op*(1.-pane);float foot=edge(.38-h,fv);b=mix(b,vec3(.20,.19,.18)*(.7+.6*grain),foot);
    vec3 mean=vec3(1.55,.86,.36)*.27*(.25+house.x*.8);s.body=mix(b,mix(wood,off,.42),fade);s.glow=mix(g*(1.-foot),mean*.72*(1.-edge(.38-h,fv)),fade);s.shine=.10;s.dent=mix(1.-.35*edge(H-h-.0,fv)*smoothstep(H-1.6,H,h),1.,0.);
  }else if(kin==3){ // stone: arched windows cut deep, a string course at every storey, bronze at every third
    float nb=max(1.,floor(W/3.+.5)),bw=W/nb,m=u/bw,st=(at.y-3.)/4.;vec2 id=vec2(floor(m),floor(st));float fade=smoothstep(.12,.42,max(fu,fv*.6));vec2 q=vec2((fract(m)-.5)*bw,fract(st)*4.-2.35);float aw=min(.62,bw*.27);vec2 w=vec2(fu,fv);float wl=length(w)*.72;
    #define ARCH(p,a) (p.y>0.?a-length(p):min(a-abs(p.x),p.y+1.55))
    float foot=at.y-h,low=id.y*4.+3.,whole=step(foot+.2,low+.62)*step(low+2.55+aw,foot+H-.35)*step(4.5,W)*(1.-step(.5,house.y));float d=ARCH(q,aw),op=edge(d,wl)*whole,rim=(edge(d+.20,wl)-op)*whole,sill=box(q-vec2(0,-1.64),vec2(aw+.22,.09),w)*whole;vec2 p=q+slant*.42;float pane=op*edge(ARCH(p,(aw-.04)),wl);
    float r=hash(vec3(id,own+11.)),lit=step(r,house.x*1.5+.06);vec2 co=vec2(bw,1.02);float row=floor((at.y)/.51),bx=u/1.02+.5*mod(row,2.),joint=max(bar(at.y/.51,.018,fv/.51),bar(bx,.010,fu/1.02))*(1.-smoothstep(.05,.20,max(fu,fv)));
    vec3 stone=s.body*(.93+.14*hash(vec3(floor(bx),row,own)))*(1.-.38*joint*(1.-rim));stone*=mix(1.,.80+.4*fog(vec3(at.x*1.3,at.y*.10,at.z*1.3)),.8);stone=mix(stone,s.body*1.20,max(rim,sill)*(1.-fade));
    float mull=max(bar(p.x/aw,.05,fu/aw)*step(abs(p.x),aw*.5),bar((p.y+.15)/.72,.035,fv/.72));vec3 in3=room(vec2(p.x+bw*.5,p.y+2.35),vec3(bw,4.,4.),I,r),lamp=vec3(1.45,.80,.36);
    vec3 b=mix(stone,s.body*(.40+.25*step(p.y,-1.5)),op);b=mix(b,mix(vec3(.02),vec3(.09,.06,.04),mull),pane);vec3 g=in3*lit*lamp*(1.-mull)*pane+in3*vec3(.02,.022,.026)*(1.-lit)*pane;
    b=mix(b,s.body*.78,fade);g=mix(g,lamp*.12*house.x*whole,fade);b=mix(b,s.body*1.14,edge(h-H+.42,fv));b*=1.-.35*edge(.05-abs(h-H+.45),fv);
    float cr=abs(fract((at.y-15.)/12.+.5)-.5)*12.,cor=edge(.62-cr,fv),lip=edge(.16-abs(fract((at.y-3.)/4.+.5)-.5)*4.,fv)*(1.-cor);b=mix(b,s.body*1.12,lip*(1.-smoothstep(.3,.8,fv)));float old=.40*smoothstep(.50,.86,fog(vec3(u*2.6,at.y*.25,own))*.6+fog(vec3(u*.5,at.y*.3,own+4.))*.4),leaf=hash(vec3(floor(u/.5+.5),floor(at.y/12.),own+6.));vec3 br=mix(vec3(.345,.195,.088)*(.66+.42*leaf),vec3(.14,.28,.235),old)*(.72+.45*grain);b=mix(b,br*(1.-.45*bar(u/.5,.05,fu/.5)*(1.-fade))*(1.+.25*edge(.06-abs(cr-.55),fv)),cor);g*=1.-cor;
    float cn=ends*edge(.55-side,fu)*(1.-cor);b=mix(b,s.body*(1.06-.30*bar((at.y+.1)/1.02,.03,fv/1.02)),cn);g*=1.-cn;
    s.body=b;s.glow=g;s.mirror=pane*(1.-mull)*(1.-fade)*(1.-cn)*(1.-cor)*.7;s.dent=1.-.45*op*(1.-pane)*(1.-fade);s.shine=.55*cor;s.dent*=1.-.30*(1.-smoothstep(.62,1.7,(fract((at.y-15.)/12.+.5)-.5)*-12.))*step(fract((at.y-15.)/12.+.5),.5)*(1.-cor);
  }else if(kin==4||kin==12){ // brushed steel: bands of window between plates
    float nb=max(1.,floor(W/1.6+.5)),bw=W/nb,m=u/bw,st=(at.y-5.)*.3;vec2 id=vec2(floor(m),floor(st));float fade=smoothstep(.22,.7,max(fu/bw,fv*.5));vec2 q=vec2((fract(m)-.5)*bw,(fract(st)-.5)*3.333-.18),half_=vec2(bw*.5-.04,.86);float foot=at.y-h,mid=(id.y+.5)/.3+5.18,whole=step(foot+.1,mid-.86)*step(mid+.86,foot+H-.45)*step(4.5,W)*(1.-step(.5,house.y));
    float op=box(q,vec2(bw*.5+.01,.86),vec2(fu,fv))*(1.-ends*edge(.42-side,fu))*whole;vec2 p=q+slant*.24;float pane=op*box(p,vec2(9.,.86),vec2(fu,fv))*(1.-bar(m-.0,.028,fu/bw));
    vec2 pair=vec2(floor(m*.5),id.y);float r=hash(vec3(pair,own+17.)),r2=hash(vec3(pair.yx,own+4.)),lit=step(r,.10+house.x*1.2);vec3 cool=r2<.72?vec3(.66,.86,1.08):vec3(1.05,.88,.66);vec3 in3=room(vec2(fract(m*.5)*2.*bw,p.y+1.6),vec3(2.*bw,3.2,4.),I,r);
    vec3 g=in3*(lit>.5?cool*.95:vec3(.020,.026,.034));g=mix(g,cool*.30*(house.x+.08),fade);float brush=mix(.5,fog(vec3(at.x*.6,at.y*24.,at.z*.6)),1.-smoothstep(.02,.08,fv));
    float hue=hash(vec3(own,3.,8.));vec3 metal=(hue<.34?vec3(.40,.405,.41):hue<.62?vec3(.25,.255,.265):hue<.84?vec3(.46,.44,.405):vec3(.34,.27,.205))*(.82+.2*brush+.16*grain);float seam=max(bar(m*.5,.008,fu/bw*.5),bar(st-.02,.006,fv*.3))*(1.-op)*(1.-smoothstep(.05,.2,fu));metal*=1.-.5*seam;
    float top=edge(h-H+.5,fv);pane*=1.-top;op*=1.-top;s.body=mix(metal*(1.-.55*op*(1.-pane)*(1.-fade)),vec3(.022,.027,.033),pane);s.glow=g*pane;s.mirror=pane;s.shine=.62*(1.-pane);
    if(kin==12){vec2 e=vec2(side,min(h,H-h));float in4=edge(e.x-.35,fu)*edge(e.y-.35,fv);vec2 k=vec2(u/W,h/H);float a=fog(vec3(k*vec2(2.,3.),uTime*.07)),b=fog(vec3(k*vec2(5.,2.)+7.,-uTime*.09));vec3 c=mix(vec3(.04,.22,.50),vec3(.30,1.15,1.35),smoothstep(.35,.75,a))+vec3(1.1,.28,.55)*smoothstep(.58,.8,b);c*=.75+.25*bar(h/.12,.32,fv/.12);s.body=mix(vec3(.05),vec3(.01),in4);s.glow=c*.62*in4;s.mirror=.4*in4;s.shine=.4;}
  }else if(kin==5){ // red roof: rounded tiles running down to the eave, a lacquered edge
    bool sx=abs(n.x)>abs(n.z);float a=sx?at.z:at.x,b=sx?at.x:at.z,wa=sx?px.z:px.x,wb=sx?px.x:px.z,f=1.-smoothstep(.05,.22,wa);
    if(n.y>.4){float k=(fract(a/.42)-.5)*2.;vec3 t=sx?vec3(0,0,1):vec3(1,0,0);s.n=normalize(n+t*k*.75*f*step(abs(k),.94));float lap=bar(b/.62,.05,wb/.62)*f;s.body=paint*(.62+.5*grain)*(.80+.35*hash(vec3(floor(a/.42),floor(b/.62),1.))*f+.2*(1.-f))*(1.-.5*lap)*(1.-.45*f*smoothstep(.75,1.,abs(k)));s.shine=.45;}
    else if(n.y<-.3){float r=bar(a/.55,.17,wa/.55);s.body=mix(vec3(.10,.045,.028),vec3(.24,.10,.055),r)*(.8+.4*grain);s.shine=.08;}
    else{s.body=mix(paint*.8,vec3(.50,.32,.10),bar(uv.y/.9,.05,fv/.9)*.6);s.shine=.4;}
  }else if(kin==6){float k=bar(h/.20,.09,fv/.20),e=max(edge(h-1.62,fv),edge(.18-h,fv));s.body=mix(vec3(.5,.22,.08),vec3(.05,.025,.015),max(k,e));s.glow=vec3(2.2,1.02,.32)*(1.-.55*k)*(1.-e)*(.55+.6*max(0.,dot(n,-v)));
  }else if(kin==9){s.body=vec3(.05,.01,.01);s.glow=paint*vec3(2.1,.75,.6)*(.55+.55*max(0.,dot(n,-v)));
  }else if(kin==7){ // the quay: long stones in broken courses, green where the water reaches
    float row=floor(at.y/.62),bx=(abs(n.x)>abs(n.z)?at.z:at.x)/1.9+hash(vec3(row,own,6.))*5.,j=max(bar(at.y/.62,.016,fv/.62),bar(bx,.008,fu/1.9))*(1.-smoothstep(.06,.25,fu))*(1.-step(.5,house.y)),t=hash(vec3(floor(bx),row,8.)),wet=smoothstep(.15,1.5,at.y+.7*fog(at*.8));s.body=mix(mix(vec3(.06,.075,.045),vec3(.11,.115,.10),fog(at*1.3)),s.body*(.9+.2*t),wet)*(1.-.5*j);s.shine=mix(.5,.06,wet);
  }else if(kin==8){ // bronze and copper in long sheets: a standing seam between two, a lap where the next one starts, and green that runs down from the laps
    bool lies=!wall||abs(n.y)>.35,sx=abs(n.x)>abs(n.z);float a=lies?(sx?at.z:at.x):u,b=lies?(sx?at.x:at.z):at.y,wa=lies?(sx?px.z:px.x):fu,wb=lies?(sx?px.x:px.z):fv,k=a/.72,row=floor(k),lap=b/2.6+hash(vec3(row,own,3.)),one=hash(vec3(row,floor(lap),own)),close=1.-smoothstep(.05,.25,wa),mid=1.-smoothstep(.3,1.1,wa);
    vec3 t=lies?(sx?vec3(0,0,1):vec3(1,0,0)):T;float e=(fract(k+.5)-.5)*.72,seam=bar(k,.05,wa/.72),line=bar(lap,.008,wb/2.6)*close;s.n=normalize(n+t*clamp(e*16.,-1.,1.)*exp(-abs(e)*24.)*.8*close);
    float run=lies?fog(vec3(at.x*.8,3.,at.z*.8)):fog(vec3(a*2.7,b*.15,own))*.6+fog(vec3(a*.6,b*.3,own+4.))*.4,old=paint.g>paint.r?0.:.42*smoothstep(.52,.86,run+.15*fract(lap))+.25*seam*close;
    vec3 tone=paint*vec3(.98,.86,.80)*(.46+.24*one*mid+.12*(1.-mid)+.28*grain);tone=mix(tone,tone*vec3(.64,.52,.44),.5*fog(vec3(a*1.1,b*.4,own+8.)));tone=mix(tone,vec3(.15,.31,.26)*(.75+.5*grain),old);s.body=tone*(1.-.5*line)*(1.-.35*seam);s.shine=.60*(1.-old*.7);
    if(!lies){float rim=max(edge(h-H+.42,fv),edge(.34-h,fv));s.body=mix(s.body,paint*(.80+.25*grain),rim);s.body*=1.-.45*edge(.05-abs(h-H+.44),fv)*close;}
  }else if(kin==11){ // inside: plaster, a skirting, a storey every three metres and a third, a door, a lamp that still works
    float st=(at.y-5.)*.3,k=fract(st)*3.333,fl=floor(st),nb=max(1.,floor(W/3.2+.5)),bw=W/nb;vec2 id=vec2(floor(u/bw),fl);float r=hash(vec3(id,own+21.)),dark=0.;vec2 q=vec2((fract(u/bw)-.5)*bw,k);
    vec3 tint=mix(vec3(.60,.54,.45),r<.5?vec3(.42,.47,.45):vec3(.58,.40,.30),.55*step(.3,hash(vec3(fl,own,2.))));s.body=tint*(.78+.34*grain);float slab=edge(.36-k,fv);s.body=mix(s.body,vec3(.33,.32,.305)*(.8+.4*grain),slab);s.body*=1.-.6*edge(.055-abs(k-.36),fv);s.body*=1.-.5*box(q-vec2(0,.52),vec2(bw,.07),vec2(fu,fv));
    if(r>.62&&h<3.){float d=box(q-vec2(0,1.43),vec2(.48,1.05),vec2(fu,fv)),f=box(q-vec2(0,1.46),vec2(.57,1.14),vec2(fu,fv));s.body=mix(s.body,mix(vec3(.50,.46,.40),vec3(.16,.085,.045),d),f);}
    else if(r>.32){float d=box(q-vec2(0,1.9),vec2(.42,.32),vec2(fu,fv)),f=box(q-vec2(0,1.9),vec2(.48,.38),vec2(fu,fv));s.body=mix(s.body,mix(vec3(.12,.09,.06),mix(vec3(.18,.30,.38),vec3(.65,.38,.2),fract(r*17.)),d),f);}
    float on=step(.45,hash(vec3(fl,own,8.)));s.glow=tint*vec3(1.,.66,.36)*on*.85*(1.-smoothstep(.4,3.4,3.333-k))*(1.-slab)*(.86+.14*cos(q.x*6.2832/bw));s.shine=.03;
  }else if(kin==14){ // a ledge round an eight-sided tower: bronze plates square to the edge they run along, mitred where two sides meet, and one straight chamfer all the way round
    vec2 q=uv-100.,a=abs(q),g=sign(q);float flat_=W-max(a.x,a.y),cut=(H-a.x-a.y)*.70711,e=min(flat_,cut),w=max(fu,fv);vec2 nn=cut<flat_?g*.70711:a.x>a.y?vec2(g.x,0.):vec2(0.,g.y);float along=dot(q,vec2(-nn.y,nn.x)),k=along/.72+.5,row=floor(k),side=floor(atan(nn.y,nn.x)*1.2732+4.5),close=1.-smoothstep(.05,.25,w),one=hash(vec3(row,side,own)),mid=1.-smoothstep(.3,1.1,w);
    float cham=edge(.34-e,w),mitre=edge(.022-abs(flat_-cut)*1.3066,w)*close,seam=bar(k,.05,w/.72)*(1.-cham),t=(fract(k+.5)-.5)*.72;vec3 out_=vec3(nn.x,0.,nn.y),across=vec3(-nn.y,0.,nn.x);s.n=normalize(n+out_*.75*cham+across*clamp(t*16.,-1.,1.)*exp(-abs(t)*24.)*.8*close*(1.-cham));
    float run=fog(vec3(at.x*.8,3.,at.z*.8)),old=(.42*smoothstep(.52,.86,run)+.25*seam*close)*(1.-cham);vec3 tone=paint*vec3(.98,.86,.80)*(.46+.24*one*mid+.12*(1.-mid)+.28*grain);tone=mix(tone,tone*vec3(.64,.52,.44),.5*fog(vec3(along*1.1,e*.4,own+8.)));tone=mix(tone,vec3(.15,.31,.26)*(.75+.5*grain),old);
    s.body=mix(tone*(1.-.35*seam),paint*(.80+.25*grain),cham)*(1.-.45*max(mitre,edge(.022-abs(e-.36),w)*close));s.shine=.60*(1.-old*.7);
  }else if(kin==13){ // a crown cut on the slant: one sheet of glass in its own flat plane. Rafters run straight down it, rails lie level across it, and a frame goes all the way round.
    // The sheet stands up to 30 cm off its plane in places, so every ray is carried on to the plane first: that way a bar is straight from wherever it is seen.
    float top=house.y*510.,sill=house.z*510.,off=(u+h+at.y-H)*.57735;vec2 q=uv-v.xz*sign(n.xz)*off/min(-.12,dot(v,n));
    float a=(q.x-q.y)*.70711,b=(q.x+q.y-top)*1.22474,wa=fwidth(a),wb=fwidth(b),fade=smoothstep(.25,.8,max(wa/1.45,wb/2.9));vec2 id=vec2(floor(a/1.45+.5),floor(b/2.9)),p=vec2((fract(a/1.45+.5)-.5)*1.45,(fract(b/2.9)-.5)*2.9);
    float rim=min(min(min(q.x,W-q.x),min(q.y,W-q.y)),min(q.x+q.y-top,sill>0.?sill-q.x-q.y:9e9))*1.22474,wr=max(fwidth(q.x),fwidth(q.y))*1.22474,bars=max(bar(a/1.45+.5,.030,wa/1.45),bar(b/2.9,.010,wb/2.9)),frame=max(edge(.34-rim,wr),bars),r=hash(vec3(id,own+31.)),r2=hash(vec3(id.yx,own+37.));
    // under it a winter garden: a lamp here and there far below the glass, seen through it, never square to it
    vec2 deep=q+v.xz*sign(n.xz)*3.2/max(.15,-dot(v,n));float lamp=fog(vec3(deep*.42,own))*fog(vec3(deep*.23,own+7.)),warm=smoothstep(.20,.52,lamp)*(.35+house.x);
    vec3 across=normalize(vec3(n.x,0.,-n.z)),down=cross(n,across);s.n=normalize(n+(across*(r-.5)+down*(r2-.5))*.035*(1.-fade)*(1.-frame));
    s.body=mix(vec3(.018,.050,.056),vec3(.33,.345,.37)*(.85+.3*grain),frame);s.glow=(vec3(.018,.085,.095)*(.8+.4*mix(r,.5,fade))+vec3(1.,.62,.30)*warm*.34)*(1.-frame);s.mirror=1.-frame;s.shine=.42*frame;
    float bead=(1.-smoothstep(.0,.05,abs(rim-.36)))*(1.-smoothstep(.05,.16,wr));s.body*=1.-.5*bead;
  }else{ // where it broke: what the wall is made of, layer by layer
    if(house.y>.5){s.body=paint*(.7+.6*fog(at*9.));s.shine=house.x>.5?.03:.22;}
    else if(house.x>.5){float g=fog(vec3(at.x*7.,at.y*1.2,at.z*7.));s.body=mix(vec3(.12,.06,.032),vec3(.42,.26,.14),g*g*1.3);}
    else{float k=u+.35*(fog(at*2.3)-.5),coat=1.-smoothstep(.10,.16,k),pl=smoothstep(1.72,1.80,k),lump=fog(at*1.6)*.5+fog(at*6.)*.3+mix(.1,fog(at*19.)*.2,near),peb=smoothstep(.66,.78,fog(at*11.+3.))*near;vec3 con=mix(paint*vec3(1.05,1.,.94)*(.62+.62*lump),vec3(.40,.36,.31)*(.6+.8*fog(at*3.+5.)),peb*.45);s.body=mix(con,vec3(.13,.135,.14),coat*.85);s.body=mix(s.body,vec3(.60,.53,.44),pl);s.n=normalize(n+(vec3(fog(at*6.),fog(at*6.+9.),fog(at*6.+17.))-.5)*.55*near);s.body*=.72+.28*smoothstep(.0,.4,k);}
  }
  return s;}
`
// Which pane is lit and which is teal: the city knows, block by block. Every window asks once, at its own middle, so a colour ends on a frame and
// never on a block. A house outside the grid has no blocks to ask and keeps its own guess.
const asks=/* glsl */`
uniform highp usampler3D uCity;vec3 gAt,gIn,gAlong;
int askAt(vec2 o){ivec3 c=ivec3(floor((gAt-gIn-gAlong*(o.x-.17)-vec3(0.,o.y+.35,0.))*.5)),z=textureSize(uCity,0).xzy;return any(lessThan(c,ivec3(0)))||any(greaterThanEqual(c,z))?-1:int(texelFetch(uCity,c.xzy,0).r);}
float litIs(vec2 o,int on,float guess){int a=askAt(o);return a<0?guess:a==on?1.:0.;}
`
export const asked=(()=>{let s=walls;for(const [a,b] of [
  ['lit=step(r,house.x*.85)','lit=litIs(vec2((fract(mod(m,nb)*.5)-.5)*2.*bw,q.y),17,step(r,house.x*.85))'],
  ['vec3(.9,.60,.36)*.52,house.x*.85),fade)','vec3(.9,.60,.36)*.60,lit),fade)'],
  ['teal=mix(step(cb,bw*.76),edge(1.5-cu,fu),fade)*(1.-step(.5,house.z))','teal=litIs(q,9,mix(step(cb,bw*.76),edge(1.5-cu,fu),fade)*(1.-step(.5,house.z)))'],
  ['lit=step(r2,.25+house.x*.9)','lit=litIs(vec2(q.x,q.y-sh*.5),11,step(r2,.25+house.x*.9))'],
  ['lit=step(r,house.x*1.5+.06)','lit=max(litIs(q+vec2(.9,0.),22,step(r,house.x*1.5+.06)),litIs(q-vec2(.9,0.),22,0.))']]){if(!s.includes(a))throw new Error('no such paint: '+a);s=s.replace(a,()=>b)}
  return asks+s})()
const lights=/* glsl */`
in vec3 vAt,vWay,vPaint;in float vOpen;in vec2 vUV;flat in int vKin;flat in vec4 vHouse;flat in vec2 vSize;out vec4 o;
// What a shiny wall sees: the sky above, the town across the water at eye height, dark water below.
vec3 round_(vec3 r){float a=atan(r.z,r.x),h=.10+.16*fog(vec3(cos(a)*4.,sin(a)*4.,2.))+.08*fog(vec3(cos(a)*13.,sin(a)*13.,5.));vec3 town=mix(vec3(.16,.17,.21),skyAt(normalize(vec3(r.x,.02,r.z))),.42),sky=skyAt(vec3(r.x,max(r.y,0.),r.z)),sea=mix(town*.7,vec3(.05,.10,.12),smoothstep(.0,.5,-r.y));return mix(mix(sea,town,smoothstep(-.12,.02,r.y)),sky,smoothstep(h-.05,h+.05,r.y));}
vec4 lit(vec3 P,vec3 n,vec3 v,Stuff s){
  float sun=sunAt(P,n)*max(0.,dot(s.n,uSun))*smoothstep(-.02,.08,dot(n,uSun)),open=(vOpen*vOpen*.6+vOpen*.4)*s.dent;
  vec3 up=mix(skyAt(vec3(0,1,0)),skyAt(normalize(vec3(n.x,.25,n.z))),.6);up=mix(up,vec3(dot(up,vec3(.3,.5,.2)))*vec3(1.04,1.,.97),.55);vec3 low=vec3(.23,.17,.13),amb=mix(low,up,smoothstep(-.9,.7,s.n.y))*open;
  vec3 c=s.body*(SUN*sun*s.dent+amb*1.2+vec3(.10,.07,.05)*(1.-open));
  vec3 r=reflect(v,s.n);float fr=pow(1.-max(0.,dot(-v,s.n)),5.),gloss=max(s.mirror,s.shine*.6),f0=mix(.03+.33*s.shine,.13,s.mirror);
  c+=round_(r)*mix(min(vec3(1.4),s.body*2.4+.15),vec3(1),s.mirror)*(f0+(1.-f0)*fr*gloss)*gloss*mix(open,1.,.35*s.mirror);
  vec3 h=normalize(uSun-v);c+=SUN*sun*pow(max(0.,dot(s.n,h)),mix(30.,700.,s.mirror))*mix(.22*s.shine,3.,s.mirror);
  return vec4(film(haze(c+s.glow,P)),1.);
}`
export const fs=air+shade+asked+lights+/* glsl */`
void main(){
  vec3 n=normalize(vWay),v=normalize(vAt-uEye);vec2 f=fwidth(vUV);{vec3 t=vec3(-n.z,0.,n.x);t/=max(length(t),1e-4);vec3 ax=dFdx(vAt),ay=dFdy(vAt);gAt=vAt;gIn=vec3(n.x,0.,n.z)/max(length(n.xz),1e-4);gAlong=t*(dot(ax,t)*dFdx(vUV.x)+dot(ay,t)*dFdy(vUV.x)<0.?-1.:1.);}
  o=lit(vAt,n,v,stuffAt(vAt,n,v,vPaint*vPaint,vKin,vHouse,vUV,vSize,f.x,f.y));
}`
// --- The town across the water. Its houses are kept on flat ground, so a storey is a storey and the waterline is a line; only here are they laid
// over the round world. uGlobe: where the middle of the town is (x, z) and how large the world is. uPin, uSpin: what turns, turns about this point,
// with this much of (cos, sin) and along this way across (x, z).
export const bent=/* glsl */`
uniform vec3 uGlobe,uPin;uniform vec4 uSpin;
vec3 upAt(vec3 p){vec2 d=(p.xz-uGlobe.xy)/uGlobe.z;return vec3(d.x,sqrt(max(1e-4,1.-dot(d,d))),d.y);}
vec3 bend(vec3 p){vec3 n=upAt(p);vec2 d=n.xz*uGlobe.z;return vec3(p.x,-dot(d,d)/(uGlobe.z*(1.+n.y)),p.z)+n*p.y;}
mat3 lean(vec3 n){float k=1./(1.+n.y),b=-n.x*n.z*k;return mat3(1.-n.x*n.x*k,-n.x,b,n.x,n.y,n.z,b,-n.z,1.-n.z*n.z*k);}
mat3 spin(){vec3 a=vec3(uSpin.z,0.,uSpin.w),b=vec3(0,1,0),c=cross(a,b);mat3 m=mat3(a,b,c);return m*mat3(uSpin.x,uSpin.y,0.,-uSpin.y,uSpin.x,0.,0.,0.,1.)*transpose(m);}
`
export const farVS=vs.replace('uniform mat4 uCam;',()=>bent+'uniform mat4 uCam;out vec3 vPos;').replace('gl_Position=uCam*vec4(aAt,1.);',()=>'vPos=bend(uPin+spin()*(aAt-uPin));gl_Position=uCam*vec4(vPos,1.);')
// The same paint, asked nothing (it has no blocks), and quieter with distance: what is finer than a pixel is its own middle, or it would shimmer.
export const farWalls=(()=>{let s=walls;for(const [a,b] of [
  ['float fog(vec3 p){vec3 i=floor(p)','float fog(vec3 p){vec3 wide=fwidth(p);float clear=1.-smoothstep(.35,1.1,max(wide.x,max(wide.y,wide.z)));if(clear<=0.)return .5;vec3 i=floor(p)'],
  ['return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x)','return mix(.5,mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x)'],
  ['mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}','mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z),clear);}'],
  ['fade=smoothstep(.12,.42,max(fu,fv*.6))','fade=smoothstep(.45,1.3,max(fu,fv*.6))'],
  ['s.body=paint*(.7+.6*fog(at*9.));s.shine=house.x>.5?.03:.22;','float bare=step(.5,house.z)*step(abs(paint.r-paint.b),.05);s.body=paint*mix(.90+.2*fog(at*.5),.56+.56*fog(at*.17)+.36*fog(at*.9),step(.5,house.z));s.body=mix(s.body,vec3(.115,.15,.07)*(.6+.8*fog(at*.6)),bare*.75*smoothstep(.50,.80,n.y+.5*(fog(at*.09)-.5)));s.shine=house.x>.5?.0:.12;'],
  ['s.body=mix(vec3(.12,.06,.032),vec3(.42,.26,.14),g*g*1.3);','s.body=mix(vec3(.12,.06,.032),vec3(.42,.26,.14),g*g*1.3)*mix(.42,1.,step(.5,house.z));'],
  ['s.body=mix(vec3(.10,.045,.028),vec3(.24,.10,.055),r)','s.body=mix(vec3(.17,.075,.045),vec3(.34,.15,.08),r)'],
  ['s.glow=vec3(2.2,1.02,.32)*(1.-.55*k)*(1.-e)','s.body=vec3(.2,.09,.03);s.glow=vec3(2.2,1.02,.32)']
]){if(!s.includes(a))throw new Error('no such paint: '+a);s=s.replace(a,()=>b)}return s})()
export const farFS=air+shade+bent+farWalls+'in vec3 vPos;'+lights+/* glsl */`
void main(){
  vec3 n=normalize(vWay),v=normalize(vPos-uEye);vec2 f=fwidth(vUV);mat3 L=lean(upAt(uPin+spin()*(vAt-uPin)))*spin();
  Stuff s=stuffAt(vAt,n,v*L,vPaint*vPaint,vKin,vHouse,vUV,vSize,f.x,f.y);s.n=L*s.n;o=lit(vPos,L*n,v,s);
}`
export const deepVS=/* glsl */`#version 300 es
layout(location=0) in vec3 aAt;uniform mat4 uCam;void main(){gl_Position=uCam*vec4(aAt,1.);}`
export const deepFS=/* glsl */`#version 300 es
precision mediump float;void main(){}`
export const skyVS=/* glsl */`#version 300 es
uniform mat4 uBack;out vec3 vTo;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 q=uBack*vec4(p,1.,1.);vTo=q.xyz;gl_Position=vec4(p,1.,1.);}`
export const skyFS=air+/* glsl */`in vec3 vTo;out vec4 o;void main(){vec3 d=normalize(vTo);vec3 c=skyAt(d);c+=vec3(9,6,3.5)*smoothstep(.99985,.99993,dot(d,uSun));o=vec4(film(c),1.);}`
export const SEA=30,TURN=96
export const seaVS=`#version 300 es
#define SEA ${SEA}
#define TURN ${TURN}
`+bent+/* glsl */`uniform mat4 uCam;uniform vec3 uEye;out vec3 vAt,vUp;
// A wheel of water about the middle of the town, SEA steps out and TURN round: level where the city stands, then falling away with the world.
void main(){int i=gl_VertexID/6,k=gl_VertexID%6,a=i%TURN,r=i/TURN;if(k==1||k==4||k==5)a++;if(k==2||k==3||k==5)r++;float t=float(r)/float(SEA),g=float(a%TURN)/float(TURN)*6.2831853,l=uGlobe.z>0.?mix(t*900.,uGlobe.z*.7,t*t*t):t*t*9000.;
  vec3 p=vec3(uGlobe.x+cos(g)*l,0.,uGlobe.y+sin(g)*l);vUp=vec3(0,1,0);if(uGlobe.z>0.){float far=smoothstep(140.,270.,l);vUp=normalize(mix(vUp,upAt(p),far));p=mix(p,bend(p),far);}vAt=p;gl_Position=uCam*vec4(p,1.);}`
export const seaFS=air+shade+/* glsl */`in vec3 vAt,vUp;out vec4 o;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float wave(vec2 p){return n2(p*.21+uTime*.2)*.6+n2(p*.63-uTime*.3)*.28+n2(p*1.7+uTime*.5)*.12;}
void main(){vec3 d=vAt-uEye,v=normalize(d);float l=length(d),k=.22/(1.+l*.012);vec2 e=vec2(.35,0);float a=wave(vAt.xz);vec3 n=normalize(vec3((a-wave(vAt.xz+e.xy))*k/e.x,1.,(a-wave(vAt.xz+e.yx))*k/e.x));
  n=normalize(n+vUp-vec3(0,1,0));vec3 r=reflect(v,n);r+=vUp*max(0.,-2.*dot(r,vUp));r.y=abs(r.y);float f=.03+.97*pow(1.-max(0.,dot(-v,n)),5.);float sun=sunAt(vAt,vec3(0,1,0));vec3 c=mix(vec3(.015,.07,.085)*(.35+.65*sun),skyAt(r)*(.55+.45*sun),f);c+=vec3(5.2,3.5,2.)*sun*pow(max(0.,dot(r,uSun)),260.)*1.5;o=vec4(film(haze(c,vAt)),1.);}`

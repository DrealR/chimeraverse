// The smooth city in the fight's own light.
//
// Rule: sun, sky and the light that walks between the houses are the fight's (../../fight/daylight.glsl.mjs). A wall takes the light kept on the blocks behind it,
//       from all eight round each point at once, so no block can be seen in it. Shadows are thrown by the skin itself, so they are as smooth as it is.
// Mass: rooms behind glass, storeys, stone, paper (../skin/light.mjs), and what is inside a wall where the fight tore it.
import {focus} from '../../fight/smooth-city/district.mjs'
import {height} from '../../fight/smooth-city/height.mjs'
import {glsl as DAY} from '../../fight/daylight.glsl.mjs'
import {WALL,NEAR} from '../../fight/clearing.mjs'
import {FIELD,GLOW} from '../../fight/gaze/law.mjs'
import {walls,bent} from '../skin/light.mjs'
import {COPE,DRUM,IRON,WOOD,LAMP} from './bench.mjs'
const swap=(text,from,to)=>{if(!text.includes(from))throw new Error('the light changed under us: '+from.slice(0,60));return text.replace(from,()=>to)}
const head=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DShadow;precision highp sampler3D;precision highp usampler3D;
struct Matter{vec3 color;float rough;float metal;float clear;vec3 bump;vec3 glow;};
vec3 facing(vec3 v){float l=dot(v,v);return l>1e-6?v*inversesqrt(l):vec3(0.,1.,0.);} // two ways that cancel leave none, and light has to come from somewhere
`
const still=swap(DAY,'gl_FragCoord.xy','vec2(0.)') // the corners of a picture have no pixel to ask
// One read a call, where the skin's own page does its sums eight times over. Same kind of cloud, a tenth of the work.
const grain=`uniform sampler2D uGrain;uniform float uTime;
float fog(vec3 p){float clear=1.;if(uGlobe.z>0.){vec3 w=fwidth(p);clear=1.-smoothstep(.35,1.1,max(w.x,max(w.y,w.z)));if(clear<=0.)return .5;} // far off, what is finer than a dot of the picture is its own middle, or it would crawl
  vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);vec2 r=textureLod(uGrain,(i.xy+vec2(37.,17.)*i.z+f.xy+.5)/256.,0.).yx;return mix(.5,mix(r.x,r.y,f.z),clear);}
`
// A soft step with its edges the wrong way round is undefined, and some cards answer with nothing. The same step, the right way round.
export function forward(s){let o='',i=0;for(const m of s.matchAll(/\bsmoothstep\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,/g)){if(+m[1]<=+m[2])continue;let k=m.index+m[0].length,d=1;for(;d;k++)d+=s[k]==='('?1:s[k]===')'?-1:0;o+=s.slice(i,m.index)+`(1.-smoothstep(${m[2]},${m[1]},${s.slice(m.index+m[0].length,k)})`;i=k}return o+s.slice(i)}
// What the city itself says a window is. The skin guesses which panes are lit and which are teal; the fight knows, block by block, and its people
// put lights on and out. So every window asks once, at its own middle, and a colour always ends on a frame and never on a block.
// uFirst is the city as it was built: a wall that fell keeps its colours. The live city is in the daylight's own map.
// The town across the water has no blocks to ask. There a window keeps the skin's own guess, and its paint is the quieter one the skin keeps for it (../skin/light.mjs farWalls).
const across=(far,here)=>`(uGlobe.z>0.?${far}:${here})`,round=bent.replaceAll('uSpin','uTurn')
const asks=`${FIELD}uniform highp usampler3D uFirst;uniform float uLoose,uBlown;uniform sampler3D uGone;uniform vec4 uPush,uPull;
vec3 gAt,gIn,gAlong;
uint askAt(vec2 off,bool live){ivec3 c=ivec3(floor((gAt-gIn-gAlong*(off.x-.17)-vec3(0.,off.y+.35,0.))*.5));if(any(lessThan(c,ivec3(0)))||c.x>143||c.y>79||c.z>143)return 0u;return live&&uLoose<.5?texelFetch(uDaylightCity,c.xzy,0).r&255u:texelFetch(uFirst,c.xzy,0).r;}
float dying(){return uLoose<.5?1.:.45;} // the lights of a tower that falls
// Two beams press. uPush: where, and how far their push breaks glass. uPull: how strongly it draws the light out of windows, how long ago it let go, and how bright it stands in a pane.
float bowed(){vec3 d=gAt-vec3(144.,0.,144.)-uPush.xyz;return uLoose<.5?clamp(uPush.w*uPush.w/max(1.,dot(d,d)),0.,1.):0.;}
float pulled(vec3 at){float d=length(at-vec3(144.,0.,144.)-uPush.xyz);return 1.-uPull.x/(1.+d*d/900.)*(1.-smoothstep(0.,1.,(uPull.y-2.4*max(0.,1.-d/90.))/.9));}
vec3 clash(vec3 at,vec3 r){vec3 d=uPush.xyz+vec3(144.,0.,144.)-at;float t=max(0.,dot(d,r)),m=length(d-r*t);return vec3(1.,.95,.85)*uPull.z*(3.2*exp(-m*m/9.)+.45/(1.+m*m*.06))*step(.01,t);}
float chip(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);} // the skin's own hash stands further down
// Somebody looks here: the window asks at its own middle, like for its colour, so a whole pane wakes and never half of one.
float awake(vec2 off){if(uLoose>.5)return 0.;vec3 c=floor((gAt-gIn-gAlong*(off.x-.17)-vec3(0.,off.y+.35,0.))*.5);return ${GLOW}*paneOf(gazed(c*2.+1.-vec3(144.,0.,144.)),chip(c+.5));}
float shy(float k,float r){return .7*chip(vec3(mod(k,10.),r*91.,3.))-.35;}
vec2 corner(float k,float r){k=mod(k,10.);float a=(k+shy(k,r))*.62831853,h=chip(vec3(k,r*57.,8.));vec2 d=vec2(cos(a),sin(a));d/=max(abs(d.x),abs(d.y));return d*(mod(k,2.)<.5?(h<.25?1.2:.34+.66*h):1.08+.25*h);}
// A pane that two beams blew out, asked at its own middle, so it goes as one. far: too small to count, there it is how many of them went.
float panesOut(vec2 off,float r,float far){vec3 m=gAt-gAlong*off.x-vec3(0.,off.y,0.)-gIn*1.05;float b=min(1.,textureLod(uGone,m/vec3(288.,160.,288.),0.).b*1.35)*uBlown*.9;return mix(step(r+.02,b),b,far);}
float litGlass(vec2 off){return max(awake(off),askAt(off,true)==17u?dying():0.);}
float tealGlass(vec2 off){return askAt(off,false)==9u?1.:0.;}
float litPaper(vec2 off,float r){uint a=askAt(off,true);return max(awake(off),a==11u?dying():a==3u?0.:step(r,.10)*dying());}
float litSlot(vec2 off,float r){uint a=askAt(off+vec2(.9,0.),true),b=askAt(off-vec2(.9,0.),true);return max(awake(off),a==22u||b==22u?dying():step(r,.05)*dying());}
`
// Bronze, patina and bell metal in sheets: a standing seam every hand's breadth, a lap with nails, and green that runs down from the laps.
const sheets=`{ float a,b,wa,wb;vec3 t;bool flat_=n.y>.35||n.y<-.35;if(wall&&!flat_){a=u;b=at.y;wa=fu;wb=fv;t=T;}else{bool sx=abs(n.x)>abs(n.z);a=sx?at.z:at.x;b=sx?at.x:at.z;wa=sx?px.z:px.x;wb=sx?px.x:px.z;t=sx?vec3(0,0,1):vec3(1,0,0);}
    float k=a/.667,row=floor(k),lapAt=b/2.4+hash(vec3(row,own,3.))*.999,sheet=hash(vec3(row,floor(lapAt),own)),near2=1.-smoothstep(.06,.28,wa),far2=1.-smoothstep(.3,1.1,wa);
    float seam=bar(k,.055,wa/.667),lap=bar(lapAt,.010,wb/2.4)*near2,e=(fract(k+.5)-.5)*.667;s.n=normalize(n+t*clamp(e*16.,-1.,1.)*exp(-abs(e)*26.)*.9*near2);
    vec2 nail=vec2((fract(k*4.)-.5)*.167,(fract(lapAt)-.045)*2.4);float rivet=edge(.022-length(nail),max(wa,wb))*(1.-smoothstep(.01,.035,wa));
    float drop_=fract(lapAt),run=flat_?fog(vec3(at.x*.9,3.,at.z*.9)):fog(vec3(a*3.1,b*.16,own))*.62+fog(vec3(a*.7,b*.35,own+4.))*.38,green=smoothstep(.50,.86,run+.16*drop_-.05)*(paint.g>paint.r?0.:.50);green=max(green,seam*.35*near2*step(paint.g,paint.r));
    vec3 tone=paint*(.66+.30*sheet*far2+.15*(1.-far2)+.30*grain);tone=mix(tone,tone*vec3(.62,.50,.42),.55*fog(vec3(a*1.3,b*.5,own+8.)));tone=mix(tone,vec3(.13,.30,.25)*(.75+.5*grain),green);
    s.body=tone*(1.-.55*lap)*(1.-.42*seam*(1.-near2*.4))+paint*.25*rivet;s.shine=.62*(1.-green*.7);
    if(wall&&!flat_){float top=max(edge(h-H+.45,fv),edge(.35-h,fv));s.body=mix(s.body,paint*(.80+.25*grain),top);s.body*=1.-.5*edge(.05-abs(h-H+.47),fv)*near2;} }`
// The quay: long stones in courses, each a little off its neighbour's plane, their edges rounded by three hundred years of ropes. Green where the water reaches, a line of
// salt over it, and rust and soot that run down from the coping. house.y>.5: a stone that lies loose in the water. uv.x runs along the wall without a break (quay.mjs).
const masonry=`{ float near2=1.-smoothstep(.05,.22,max(fu,fv)),near3=1.-smoothstep(.012,.06,max(fu,fv));bool side_=abs(n.y)<.5;vec3 Q=side_?T:vec3(1,0,0),R=side_?vec3(0,1,0):vec3(0,0,1);
    float a=side_?u:at.x,b=side_?at.y+.10:at.z,row=floor(b/.52),bx=a/1.46+.5*mod(row,2.)+.34*hash(vec3(row,3.,own));vec3 id=vec3(floor(bx),row,own);float dx=(fract(bx)-.5)*1.46,dy=(fract(b/.52)-.5)*.52,ex=.73-abs(dx),ey=.26-abs(dy),e=min(ex,ey),w=ex<ey?fu:fv;
    float chip=.012*fog(at*5.),joint=(1.-edge(e-.010-chip,w))*near2,round_=(1.-smoothstep(.0,.055,e))*near2,h1=hash(id),h2=hash(id.yzx+4.);
    s.n=normalize(n+(ex<ey?Q*sign(dx):R*sign(dy))*round_*.75+(Q*(h1-.5)+R*(h2-.5))*.13*near2+(Q*(fog(at*6.3)-.5)+R*(fog(at*6.3+17.)-.5))*.34*near3+(Q*(fog(at*1.9)-.5)+R*(fog(at*1.9+7.)-.5))*.20*near2);
    float mott=fog(at*2.6),fine_=mix(.5,fog(at*11.),near3);vec3 rock=mix(paint*vec3(.90,.90,.94),paint*vec3(1.12,1.04,.90),h2)*(.70+.36*h1*near2+.18*(1.-near2)+.26*(mott-.5)+.30*(fine_-.5));
    float run=side_?fog(vec3(a*2.3,at.y*.22,own+2.)):.3;rock*=1.-.42*smoothstep(.52,.80,run)*smoothstep(.2,1.7,at.y);rock=mix(rock,rock*vec3(1.05,.66,.42),.6*smoothstep(.66,.86,side_?fog(vec3(a*.9+40.,at.y*.13,own)):0.));
    float line=.46+.34*fog(vec3(at.x*.55,2.,at.z*.55))+.16*fog(vec3(at.x*2.7,5.,at.z*2.7)),wet=1.-smoothstep(line-.10,line+.05,at.y),weed=1.-smoothstep(line-.62,line-.12,at.y+.22*fog(at*3.1));
    rock=mix(rock,rock*1.28+.02,.6*smoothstep(line,line+.05,at.y)*(1.-smoothstep(line+.05,line+.20,at.y)));rock=mix(rock,rock*vec3(.40,.42,.38),wet);rock=mix(rock,mix(vec3(.030,.052,.018),vec3(.085,.120,.030),fog(at*7.))*(.7+.6*mott),weed*.92);
    s.body=rock*(1.-.72*joint*(1.-.6*weed))*(1.-.22*round_);s.shine=mix(.05,.62,wet*(1.-.6*weed));s.dent=1.-.30*joint; }`
// The coping: one stone from bend to bend (mason.mjs). u: along it, W: its length, h: across its face from the pavement's side.
const coping=`{ float near2=1.-smoothstep(.05,.22,max(fu,fv)),near3=1.-smoothstep(.010,.05,max(fu,fv)),end_=min(u,W-u),h1=hash(vec3(own,1.,7.)),h2=hash(vec3(own,5.,2.));bool top_=n.y>.6;
    float mott=fog(at*2.2),fine_=mix(.5,fog(at*12.),near3),tool=(bar((at.x+at.z)*9.,.22,(px.x+px.z)*9.)-.44)*near3;vec3 rock=mix(paint*vec3(.94,.94,.98),paint*vec3(1.08,1.02,.92),h2)*(.86+.16*h1+.26*(mott-.5)+.26*(fine_-.5)+.10*tool);
    s.n=normalize(n+vec3(fog(at*5.1)-.5,0.,fog(at*5.1+31.)-.5)*.30*near3+vec3(fog(at*1.4)-.5,0.,fog(at*1.4+11.)-.5)*.16);
    float worn=top_?smoothstep(.36,.60,h+.10*(mott-.5)):1.,moss=smoothstep(.52,.75,fog(at*3.3+5.)+.25*(1.-smoothstep(.0,.12,end_))-.05)*(top_?1.:.45);rock=mix(rock*.86,rock*1.10,worn);rock=mix(rock,vec3(.10,.115,.045)*(.6+.8*fine_),moss*.55*near2);
    float joint=(1.-edge(end_-.006-.010*fine_,fu))*near2;vec2 c=vec2(end_-.0,h-.34);float iron=top_?edge(.085-c.x,fu)*edge(.017-abs(c.y),fv)*near2:0.,rust=top_?near2*exp(-dot(c*vec2(5.,9.),c*vec2(5.,9.)))*.55:0.;
    rock=mix(rock,rock*vec3(1.,.55,.30),rust);rock=mix(rock,vec3(.060,.045,.038),iron);if(n.y<-.3)rock*=.55;if(!top_&&n.y<.3)rock*=mix(1.,.72,smoothstep(.52,.80,fog(vec3(at.x*2.1,at.y*.4,at.z*2.1))));
    s.body=rock*(1.-.75*joint);s.shine=mix(.06,.10,worn)+.3*iron;s.dent=1.-.25*joint; }`
// What the smith, the carpenter and the lamp maker use (crane.mjs, wares.mjs). u: along the piece, h: across it or up it, W and H: how long and how high, all in metres.
const drum=`{ float near2=1.-smoothstep(.05,.22,max(fu,fv)),near3=1.-smoothstep(.010,.05,max(fu,fv)),h1=hash(vec3(own,3.,1.)),h2=hash(vec3(own,7.,4.)),mott=fog(at*2.3+own),fine_=mix(.5,fog(at*13.),near3),tool=(bar(u*7.+h*2.6,.24,fu*7.+fv*2.6)-.45)*near3*step(abs(n.y),.5);
    vec3 rock=mix(paint*vec3(.93,.94,1.),paint*vec3(1.10,1.02,.88),h2)*(.84+.20*h1+.30*(mott-.5)+.28*(fine_-.5)+.09*tool);s.n=normalize(n+vec3(fog(at*5.7)-.5,fog(at*5.7+13.)-.5,fog(at*5.7+31.)-.5)*.30*near3+vec3(fog(at*1.7)-.5,0.,fog(at*1.7+11.)-.5)*.18);
    float run=fog(vec3(at.x*2.6,at.y*.25,at.z*2.6)),arris=min(h,H-h);rock*=1.-.40*smoothstep(.50,.80,run);rock=mix(rock,rock*vec3(1.05,.70,.45),.55*smoothstep(.62,.84,fog(vec3(at.x*1.6+9.,at.y*.16,at.z*1.6))));if(abs(n.y)<.75&&house.y<.5){rock*=1.+.22*(1.-smoothstep(.0,.05,abs(arris-.05)))*near2;rock*=1.-.72*(1.-smoothstep(.004,.022,arris))*near2;}
    s.body=rock;s.shine=.06; }`
const iron=`{ float near2=1.-smoothstep(.05,.20,max(fu,fv)),near3=1.-smoothstep(.006,.03,max(fu,fv)),e=min(h,H-h),h1=fog(at*2.7+own),h2=fog(at*9.);float worn=(1.-smoothstep(.0,.022,e+.02*(h2-.5)))*near3,rust=smoothstep(.55,.72,h1+.22*(h2-.5));
    vec3 c=paint*(.78+.5*h2)*(.85+.3*h1);c=mix(c,vec3(.19,.080,.030)*(.6+.9*h2),rust*(.45+.4*house.y));c=mix(c,vec3(.42,.40,.37),worn*.55);float bolt=0.;if(house.z>.5&&W>.3&&H>.05){vec2 q=vec2((fract(u/.30)-.5)*.30,e-min(.045,H*.5));float r=length(q);bolt=edge(.020-r,max(fu,fv))*near2;s.n=normalize(s.n+vec3(0.,sign(h-H*.5)*q.y,0.)*18.*bolt);c=mix(c,c*1.35+.015,bolt);c*=1.-.45*edge(.030-r,max(fu,fv))*near2*(1.-bolt);}
    s.body=c;s.shine=mix(.55,.18,rust);s.n=normalize(s.n+(vec3(h2,fog(at*9.+5.),fog(at*9.+17.))-.5)*.22*near3); }`
const timber=`{ float near2=1.-smoothstep(.05,.20,max(fu,fv)),near3=1.-smoothstep(.006,.035,max(fu,fv)),nb=max(1.,floor(H/.20+.5)),bh=H/nb,row=floor(h/bh),y=(fract(h/bh)-.5)*bh,cut_=house.z>.5?1.35:99.,bx=u/cut_+hash(vec3(row,own,2.)),id=hash(vec3(floor(bx),row,own));float gap=max(1.-edge(bh*.5-abs(y)-.007,fv),house.z>.5?1.-edge((.5-abs(fract(bx)-.5))*cut_-.005,fu):0.)*near2;
    float ring_=fog(vec3(u*1.1+id*31.,h*13.+id*9.,own)),fine_=mix(.5,fog(vec3(u*2.4+id*17.,h*46.,own+3.)),near3);vec3 c=paint*(.66+.42*id*near2+.21*(1.-near2)+.40*(ring_-.4)+.30*(fine_-.5));c=mix(c,vec3(.23,.215,.19)*(.7+.6*fine_),.38*smoothstep(.4,.8,fog(at*.9+own)));float nail=edge(.011-length(vec2((.5-abs(fract(bx)-.5))*cut_-.07,abs(y)-bh*.25)),max(fu,fv))*near3*step(.5,house.z);
    s.body=mix(c,vec3(.03,.026,.024),nail)*(1.-.78*gap);s.shine=.07;s.n=normalize(n+(vec3(fine_,ring_,fine_)-.5)*.35*near3); }`
// Paper on a frame with a flame behind it, or glass with a tube: house.x how bright, house.y how many bars across; past a hundred, how many rings of bamboo.
const lamp_=`{ float nb=floor(house.y*255.+.5),q=h/H,f=max(fu,fv),near2=1.-smoothstep(.04,.16,f),bars=0.;if(nb>99.){float k=(abs(fract(q*(nb-100.))-.5))/(nb-100.)*H;bars=edge(.010-k,fv);s.n=normalize(n+vec3(0.,(fract(q*(nb-100.))-.5)*.9,0.)*near2);}else if(nb>.5){vec2 g=vec2(W/nb,H/max(1.,floor(nb*H/W+.5))),k=abs(fract(vec2(u,h)/g+.5)-.5)*g;bars=max(edge(.013-k.x,fu),edge(.011-k.y,fv));}
    float mid=.62+.55*exp(-pow((q-.42)*2.1,2.))+.20*(fog(at*7.)-.5)*near2,face_=.62+.38*max(0.,dot(n,-v));s.body=mix(paint*.42,vec3(.030,.026,.024),bars*near2);s.glow=paint*house.x*2.3*mid*face_*(1.-.86*bars*near2)*(1.-.10*bars*(1.-near2));s.shine=.08; }`
const blown=`
    if(uPush.w>0.&&uGlobe.z<=0.){float bow=smoothstep(.02,.5,bowed())*(1.-fade)*pane;s.n=normalize(s.n+(T*(q.x/half_.x+.35*sin(uTime*5.+r*6.3)*(1.-abs(q.y)/half_.y))+vec3(0.,q.y/half_.y,0.))*.22*bow);}
    if(uBlown>0.&&uGlobe.z<=0.){float r4=hash(vec3(id.yx,own+21.)),out_=panesOut(q,r4,fade);if(out_>0.){// What is left in a frame are splinters: straight sides, a point inward, a foot on the frame. Ten corners go round the pane, every other one out past the frame, and the hole is what lies inside them.
      vec2 z=q/half_;float t_=atan(z.y,z.x+1e-5)*1.5915494,k=floor(t_);if(t_<k+shy(k,r4))k-=1.;else if(t_>=k+1.+shy(k+1.,r4))k+=1.;vec2 A=corner(k,r4)*half_,B=corner(k+1.,r4)*half_,side=normalize(B-A);float inside=dot(q-A,vec2(-side.y,side.x)),soft_=max(fu,fv)*.7+.003;
      float hole=mix(smoothstep(-soft_,soft_,inside),.78,fade)*out_,lip=(1.-smoothstep(0.,.008+soft_,abs(inside)))*(1.-fade)*out_*op;
      s.glow=mix(s.glow,mix(in3*in3*(lit>.5?lamp*.8:vec3(.060,.056,.052)),vec3(.025),fade),hole);s.body=mix(s.body,in3*in3*.16,hole)+lip*vec3(.13,.16,.16);s.mirror*=1.-hole;s.shine*=1.-hole;}}`
export const stuff=(()=>{let s=walls;const a=s.indexOf('float fog(vec3 p)'),b=s.indexOf('\n',a);if(a<0)throw new Error('the skin has no fog');s=s.slice(0,a)+s.slice(b+1)
  // glass
  s=swap(s,'lit=step(r,house.x*.85)','lit='+across('step(r,house.x*.85)','litGlass(vec2((fract(mod(m,nb)*.5)-.5)*2.*bw,q.y))'))
  s=swap(s,'vec3(.9,.60,.36)*.52,house.x*.85),fade)','vec3(1.10,.66,.32)*.72,'+across('house.x*.85','lit')+'),fade)')
  s=swap(s,'teal=mix(step(cb,bw*.76),edge(1.5-cu,fu),fade)*(1.-step(.5,house.z))','teal='+across('mix(step(cb,bw*.76),edge(1.5-cu,fu),fade)*(1.-step(.5,house.z))','tealGlass(q)'))
  s=swap(s,'g=mix(g,vec3(.055,.27,.30)*(','g=mix(g,vec3(.085,.36,.40)*(')
  // A window that a clash blew out: teeth of glass left in the frame, and the room behind it dark and open to the day.
  s=swap(s,'s.n=normalize(s.n+(T*tilt.x+vec3(0,tilt.y,0))*pane);','s.n=normalize(s.n+(T*tilt.x+vec3(0,tilt.y,0))*pane);'+blown)
  // paper and cedar
  s=swap(s,'lit=step(r2,.25+house.x*.9)','lit='+across('step(r2,.25+house.x*.9)','litPaper(vec2(q.x,q.y-sh*.5),r2)'))
  s=swap(s,'*.27*(.25+house.x*.8)','*.27*'+across('.25+house.x*.8','.12+.95*lit'))
  // stone
  s=swap(s,'lit=step(r,house.x*1.5+.06)','lit='+across('step(r,house.x*1.5+.06)','litSlot(q,r)'))
  s=swap(s,'lamp*.12*house.x*whole','lamp*'+across('.12*house.x','.02+.20*lit')+'*whole')
  // across the water
  s=swap(s,'fade=smoothstep(.12,.42,max(fu,fv*.6))','fade='+across('smoothstep(.45,1.3,max(fu,fv*.6))','smoothstep(.12,.42,max(fu,fv*.6))'))
  for(const [here,far] of [
    ['s.body=paint*(.7+.6*fog(at*9.));s.shine=house.x>.5?.03:.22;','float bare=step(.5,house.z)*step(abs(paint.r-paint.b),.05);s.body=paint*mix(.90+.2*fog(at*.5),.56+.56*fog(at*.17)+.36*fog(at*.9),step(.5,house.z));s.body=mix(s.body,vec3(.115,.15,.07)*(.6+.8*fog(at*.6)),bare*.75*smoothstep(.50,.80,n.y+.5*(fog(at*.09)-.5)));s.shine=house.x>.5?.0:.12;']]) s=swap(s,here,`if(uGlobe.z>0.){${far}}else{${here}}`)
  s=swap(s,'wb=sx?px.x:px.z,f=1.-smoothstep(.05,.22,wa);','wb=sx?px.x:px.z,f=1.-smoothstep(.035,.13,wa);') // three dots to a tile, or the ridge of a round roof blinks as the eye goes by
  s=swap(s,'s.glow=vec3(2.2,1.02,.32)*(1.-.55*k)*(1.-e)','if(uGlobe.z>0.){s.body=vec3(.2,.09,.03);k=0.;e=0.;}s.glow=vec3(2.2,1.02,.32)*(1.-.55*k)*(1.-e)')
  // metal
  const c=s.indexOf('}else if(kin==8){'),d=s.indexOf('\n',c);if(c<0)throw new Error('the skin has no bronze');s=s.slice(0,c)+'}else if(kin==8)'+sheets+' else if(kin==99){'+s.slice(d)
  // the quay and its coping
  const e=s.indexOf('}else if(kin==7){'),g=s.indexOf('\n',e);if(e<0)throw new Error('the skin has no quay');s=s.slice(0,e)+'}else if(kin==7)'+masonry+` else if(kin==${COPE})`+coping+` else if(kin==${DRUM})`+drum+` else if(kin==${IRON})`+iron+` else if(kin==${WOOD})`+timber+` else if(kin==${LAMP})`+lamp_+' else if(kin==98){'+s.slice(g)
  return forward(round+grain+asks+s)})()

export const wallVS=head+still+round+`
layout(location=0) in vec3 aAt;layout(location=1) in vec3 aWay;layout(location=2) in float aOpen;layout(location=3) in vec3 aPaint;layout(location=4) in uint aKin;layout(location=5) in vec4 aHouse;layout(location=6) in vec4 aWall;
layout(location=7) in vec4 aP;layout(location=8) in vec4 aQ;layout(location=9) in float aHash; // one of many (wares.mjs): where, how big, how turned
uniform mat4 uVP;uniform mat3 uSpin;uniform vec3 uOff,uMove;uniform float uFlip,uLoose,uWare;
out vec3 vAt,vWay,vP,vL,vKept,vPaint;out vec2 vUV;out float vOpen;flat out int vKin;flat out vec4 vHouse;flat out vec2 vSize;
uniform float uHigh;
vec3 kept(vec3 p,vec3 n,float open){
  if(uHigh>0.)return daylightRound(3,n)*(.25+.75*open);
  if(uGlobe.z>0.)return daylightRound(3,n)*(.25+.75*open);
  daylightLeft=99;vec3 E=vec3(0);float all=0.;ivec3 b=ivec3(floor(p-.5));
  for(int k=0;k<8;k++){ivec3 c=b+ivec3(k&1,k>>1&1,k>>2);if(!daylightIn(c))continue;vec3 e=max(vec3(0.),1.-abs(p-vec3(c)-.5));float w=e.x*e.y*e.z;if(w<.002)continue;uint v=texelFetch(uDaylightCity,c.xzy,0).r;if((v&255u)==0u)continue;
    for(int a=0;a<3;a++){int s=a*2+(n[a]<0.?1:0);float g=n[a]*n[a];if(g<.03||(v>>26>>s&1u)==0u)continue;E+=daylightTexel(daylightTile(v,s),daylightAcross(p-vec3(c),s))*g*w;all+=g*w;}}
  return mix(daylightRound(3,n)*(.25+.75*open),E/max(all,1e-5),smoothstep(0.,.02,all));}
void main(){
  vec3 at=aAt-vec3(144.,0.,144.);if(uLoose<.5&&aAt.y<.2)at.y-=3.2;
  vAt=aAt;vWay=aWay;vP=uSpin*at+uMove;vL=vP-uOff;vOpen=aOpen;vPaint=aPaint*aPaint;vKin=int(aKin);vHouse=aHouse;vec4 wall=aWall*655.35;vUV=wall.xz;vSize=wall.yw;
  if(uWare>.5){
    #define SWING(v) (v+2.*cross(aQ.xyz,cross(aQ.xyz,v)+aQ.w*v))
    vAt=aAt*aP.w+floor(aHash*61.)*3.7;vWay=SWING(aWay);vP=aP.xyz+SWING(aAt*aP.w)+uMove;vL=vP-uOff;vHouse.w=fract(aHouse.w+aHash);vKept=kept(vL*.5+vec3(72.,0.,72.),facing(vWay),aOpen);
  }else if(uGlobe.z>0.){vP=bend(uPin+spin()*(aAt-uPin))-vec3(144.,0.,144.)+uMove;vL=vP-uOff;vKept=kept(vL*.5+vec3(72.,0.,72.),lean(upAt(uPin+spin()*(aAt-uPin)))*spin()*facing(aWay),aOpen); // laid over the round world
  }else vKept=kept(vL*.5+vec3(72.,0.,72.),uSpin*facing(aWay),aOpen);
  vec3 w=vP;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);}`

// What the walls and the broken pieces both ask for.
const share=head+DAY+`
uniform vec3 uOff;uniform float uFlip,uShadeOn;uniform int uFine;uniform sampler2DShadow uShade;uniform mat4 uShadeCam;uniform vec4 uLamp[8];uniform vec3 uLampC[8],uSeeC[2];uniform vec4 uSee[2];
in vec3 vP,vL;layout(location=0) out vec4 oC;
float sunAt(vec3 p,vec3 n){if(uDaylightSun.x<=0.||uShadeOn<=0.)return uDaylightSun.x>0.?1.:0.;vec4 q=uShadeCam*vec4(p+n*.30,1.);vec3 s=q.xyz*.5+.5;if(any(lessThan(s,vec3(0)))||any(greaterThan(s,vec3(1))))return 1.;
  float k=1./float(textureSize(uShade,0).x),z=s.z-.0005;if(uFine==0)return texture(uShade,vec3(s.xy,z));float t=0.;
  if(uFine==1){for(int i=0;i<4;i++)t+=texture(uShade,vec3(s.xy+(vec2(i&1,i>>1)-.5)*1.5*k,z));return t*.25;}
  for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)t+=texture(uShade,vec3(s.xy+vec2(x,y)*1.4*k,z));return t/9.;}
// What stands between the lens and the pair opens like one window. The same window the blocks had (../../fight/light.mjs).
vec3 window(){vec3 rim=vec3(0.);if(uFlip==0.&&uSee[0].w+uSee[1].w>.05){vec3 F=uSee[0].xyz,E=uSee[1].xyz-F,q=normalize(vP);float b=dot(q,E),t=clamp((dot(q,F)*b-dot(E,F))/max(dot(E,E)-b*b,1e-4),0.,1.);
  vec3 O=F+E*t;float s=dot(O,q),r=mix(uSee[0].w,uSee[1].w,t),g=length(O-q*s)/max(r,.02);if(s>0.&&length(vP)<(s=length(O))-${WALL}){if(g<1.)discard;rim=mix(uSeeC[0],uSeeC[1],t)*exp(-(g-1.)*max(3.,r*2.2))*smoothstep(0.,14.,s-length(vP))*min(1.,r*.5);}}return rim;}
vec3 lamps(vec3 n,vec3 r,vec3 body,float gloss){vec3 c=vec3(0);for(int i=0;i<8;i++){if(uLamp[i].w<=0.)continue;vec3 l=uLamp[i].xyz-vL;float d2=dot(l,l),q=uLamp[i].w;l*=inversesqrt(max(d2,1e-4));float at=q/(d2+16.);c+=uLampC[i]*at*(max(dot(n,l),0.)*body+pow(max(dot(r,l),0.),30.)*gloss*.6+body*.06);}return c;}
`
export const wallFS=share+stuff+`
in vec3 vAt,vWay,vKept,vPaint;in vec2 vUV;in float vOpen;flat in int vKin;flat in vec4 vHouse;flat in vec2 vSize;uniform mat3 uSpin;uniform float uShow,uOther;uniform int uWait;uniform vec3 uFrom,uTo;
// What a bright pane sees: the sky, and the town standing dark along the foot of it.
vec3 around(vec3 r,vec3 near_){vec3 sky=daylightSky(vec3(r.x,abs(r.y),r.z));if(uFine==0)return mix(near_*.5,sky,smoothstep(0.,.2,r.y));float a=atan(r.z,r.x),h=.03+.30*fog(vec3(cos(a)*6.,sin(a)*6.,2.))*fog(vec3(cos(a)*2.,sin(a)*2.,7.))+.05*step(.5,fog(vec3(cos(a)*21.,sin(a)*21.,5.)));
  vec3 town=mix(near_*.42,daylightSky(normalize(vec3(r.x,.04,r.z))),.30);return mix(town,sky,smoothstep(h-.012,h+.03,r.y));}
${height}
${focus}
vec3 wallLight(){
  vec2 f=fwidth(vUV);if(uFlip>0.&&vL.y<-.3)discard;vec3 way=facing(vWay)*(gl_FrontFacing?1.:-1.);
  if(vKin==7||vKin==${COPE}){vec3 g=cross(dFdx(vAt),dFdy(vAt));float l=length(g);if(l>1e-9)way=dot(g,way)<0.?-g/l:g/l;} // cut stone is flat to its edge
  float screenHash=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float show=uLoose>.5||uWait==2?uShow*smoothstep(${NEAR.toFixed(1)},${(NEAR*2).toFixed(1)},length(vP)):uShow;
  if(show<1.&&screenHash>=show)discard; // what falls onto the lens gives way before it, as loose blocks do (../../fight/clearing.mjs)
  if(uDistrict.x>0.&&screenHash>=outlineShare(show))discard;
  if(uOther>0.&&screenHash<(uDistrict.x<0.?outlineShare(uOther):uOther))discard;
  // The blocks go the moment they are hit. The skin catches up a few pictures later, and until then it has a hole where they were.
  if(uWait>0){vec3 q=vAt-facing(vWay)*1.05;vec4 bits=textureLod(uGone,q/vec3(288.,160.,288.),0.);float gone=uWait==1?bits.r:uWait==3?bits.a:bits.g;gone+=(fog(vAt*.8)-.5)*.5*step(.04,gone);
    if(uWait!=2?gone>.5:gone<.5||any(lessThan(vAt,uFrom))||any(greaterThan(vAt,uTo)))discard;}
  mat3 turned=uGlobe.z>0.?lean(upAt(uPin+spin()*(vAt-uPin)))*spin():uSpin;vec3 rim=window(),v=normalize(vP),n=turned*way,lv=v*turned;
  if(uGlobe.z==0.||uHigh>=1.||screenHash<uHigh)
    if(uHigh>0.)return above(n,v,rim,f);
  {vec3 t=vec3(-way.z,0.,way.x);t/=max(length(t),1e-4);vec3 ax=dFdx(vAt),ay=dFdy(vAt);vec2 ux=vec2(dFdx(vUV.x),dFdy(vUV.x));gAt=vAt;gIn=vec3(way.x,0.,way.z)/max(length(way.xz),1e-4);gAlong=t*(dot(ax,t)*ux.x+dot(ay,t)*ux.y<0.?-1.:1.);}
  Stuff s=stuffAt(vAt,way,lv,vPaint,vKin,vHouse,vUV,vSize,f.x,f.y);float torn=vKin==10?1.:0.;if(uPull.x>0.&&uLoose<.5)s.glow*=pulled(vAt);
  if(!gl_FrontFacing){s=Stuff(vec3(.085,.075,.068)*(.6+.8*fog(vAt*.9)),vec3(0),0.,0.,way,.4);torn=1.;} // the back of a wall, for the few pictures until the room behind it is there
  s.n=normalize(turned*s.n);
  vec3 S=uDaylightSky[1],L=uDaylightSky[0];vec2 folk=daylightFolk(vL,n);float nl=max(0.,dot(s.n,L))*step(0.,dot(n,L)),sun=nl>0.?sunAt(vL,n)*folk.x:0.;vec3 E=vKept*folk.y*s.dent;
  float nv=clamp(-dot(v,s.n),0.,1.),f5=(1.-nv)*(1.-nv);f5*=f5*(1.-nv);vec3 c=s.body*(S*sun*nl*s.dent+E),r=reflect(v,s.n);
  float gloss=max(s.mirror,s.shine*.55),f0=mix(.03,.10,s.mirror)+.22*s.shine*(1.-s.mirror)*(1.-torn);
  c+=around(r,E)*mix(vec3(1),min(vec3(1.3),s.body*2.4),(1.-s.mirror)*.7)*(f0+(1.-f0)*f5*gloss)*mix(vOpen,1.,.35*s.mirror)*mix(1.,.5,torn);
  if(sun>0.){vec3 h=normalize(L-v+vec3(0,0,1e-5));c+=S*daylightGlint(mix(.62-.3*s.shine,.07,s.mirror),max(0.,dot(s.n,h)),max(.05,dot(L,h)),nl*sun)*mix(.05+.3*s.shine,.10,s.mirror);}
  if(uPull.z>0.&&s.mirror>.01&&uLoose<.5)c+=clash(vAt,r)*(.11+.94*f5)*s.mirror;c+=lamps(s.n,r,s.body,gloss);return c+s.glow*1.15+rim;}
void main(){oC=vec4(daylightReal(wallLight(),6e4),1.);}`

// A block that came loose is a stone: broken along ten planes, no two alike, with one side still the wall it was, and small stones beside it.
// The planes are asked again for every dot of the picture (STONE), so an edge is sharp however few triangles carry it. x, y, z and how far out; how much of that is luck.
export const PLANES=[[1,.16,-.10,.455],[-1,.12,.20,.47],[.10,1,.14,.43],[-.14,-1,.10,.47],[.17,-.12,1,.46],[.08,.18,-1,.45],[1,1,.9,.545],[-1,.8,-1,.53],[.9,-1,-1,.56],[-.8,-1,1,.52]].map(([x,y,z,h])=>{const l=Math.hypot(x,y,z);return [x/l,y/l,z/l,h]})
const LUCK=PLANES.map((_,k)=>+((k*.6180339+.137)%1).toFixed(4)),num=v=>v.toFixed(4)
export const STRETCH=[[1.16,.78,1.0],[.84,1.18,.88],[1.02,.92,1.08]]
// The same rule in JavaScript, for the test: how far the stone reaches along a line.
export function reach(q,seed){let t=0;for(let k=0;k<PLANES.length;k++){const [x,y,z,h]=PLANES[k];t=Math.max(t,(x*q[0]+y*q[1]+z*q[2])/(h*(.80+.32*(seed*LUCK[k]%1))))}return 1/t}
const STONE=`const vec4 CUT[10]=vec4[10](${PLANES.map(p=>`vec4(${p.map(num)})`)});const float LUCK[10]=float[10](${LUCK.map(num)});
vec3 mirrored(float s){return 1.-2.*step(.5,fract(s*vec3(.5,.25,.125)+.01));}
vec3 stretched(float s){float h=fract(s*.3819);return h<.36?vec3(${STRETCH[0].map(num)}):h<.68?vec3(${STRETCH[1].map(num)}):vec3(${STRETCH[2].map(num)});}
float cut(int k,vec3 q,float s){return dot(q,CUT[k].xyz)/(CUT[k].w*(.80+.32*fract(s*LUCK[k])));}
`
export const lumpVS=head+still+STONE+`
layout(location=0) in vec4 aCorner;layout(location=1) in vec4 aP;layout(location=2) in vec4 aQ;layout(location=3) in uvec4 aI;
uniform mat4 uVP;uniform vec3 uOff,uMove,uTint[4];uniform float uFlip,uCrumb;out vec3 vP,vL,vO,vHeat;flat out uint vId;flat out vec4 vTurn;flat out float vSeed,vBit;
float h1(float n){return fract(sin(n*91.345)*4358.5453);}
void main(){float bit=aCorner.w,seed=float(aI.z)+floor(fract(aP.w*7.13)*3.)+bit*37.,t=0.,size=1.;vec3 q=aCorner.xyz*mirrored(seed),off=vec3(0);for(int k=0;k<10;k++)t=max(t,cut(k,q,seed));
  vO=aCorner.xyz/t*stretched(seed);if(bit>0.){float a=h1(seed)*6.2832,z=h1(seed+9.)*2.-1.;off=vec3(cos(a)*sqrt(1.-z*z),z,sin(a)*sqrt(1.-z*z))*(.60+.45*h1(seed+3.));size=(.09+.13*h1(seed+5.))*uCrumb;}
  #define ROT(v) (v+2.*cross(aQ.xyz,cross(aQ.xyz,v)+aQ.w*v))
  vP=aP.xyz+ROT(vO*size+off)*aP.w+uMove;vL=vP-uOff;vId=aI.x;vSeed=seed;vBit=bit;vTurn=aQ;vHeat=uTint[aI.w&3u]*(float(aI.y)/40.);
  vec3 w=vP;if(uFlip>0.)w.y=2.*(uOff.y-.35)-w.y;gl_Position=uVP*vec4(w,1.);}`
export const lumpFS=share+'const vec3 uGlobe=vec3(0.);\n'+grain+STONE+`
in vec3 vO,vHeat;flat in uint vId;flat in vec4 vTurn;flat in float vSeed,vBit;uniform sampler2D uMat;
void main(){if(uFlip>0.&&vL.y<-.3)discard;vec3 v=normalize(vP),m=mirrored(vSeed),st=stretched(vSeed),q=vO/st*m;
  // which side of the stone this dot is on, and which side is next to it
  int a=0,b=0;float ta=-9.,tb=-9.;for(int k=0;k<10;k++){float t=cut(k,q,vSeed);if(t>ta){b=a;tb=ta;a=k;ta=t;}else if(t>tb){b=k;tb=t;}}
  vec3 at=vO*2.+vSeed*3.1;float f=length(fwidth(at)),fine=1.-smoothstep(.12,.5,f),near2=1.-smoothstep(.02,.10,f),rough=fog(at*1.7)-.5,small_=(fog(at*5.7)-.5)*fine,tiny=(fog(at*19.)-.5)*near2;
  vec3 na=normalize(CUT[a].xyz*m/st),nb=normalize(CUT[b].xyz*m/st);float edge_=1.-smoothstep(0.,.07+.05*rough+f*.25,ta-tb+small_*.05);
  bool old=vBit==0.&&(a==int(fract(vSeed*.37)*3.));vec3 n=normalize(mix(na,normalize(na+nb),edge_*.8)+(vec3(fog(at*2.3+3.),fog(at*2.3+41.),fog(at*2.3+83.))-.5)*(old?.10:.62)*fine+(vec3(fog(at*9.+7.),fog(at*9.+29.),fog(at*9.+61.))-.5)*(old?.06:.45)*near2);
  n+=2.*cross(vTurn.xyz,cross(vTurn.xyz,n)+vTurn.w*n);n=normalize(n);
  vec4 A=texelFetch(uMat,ivec2(int(vId),0),0),G=texelFetch(uMat,ivec2(int(vId),1),0);bool glass=G.a==1.;float face=old?1.-smoothstep(.35,.8,edge_+small_*1.2):0.;
  // broken stone is pale and full of small gravel. What was glass is a slab of frosted edge. Everything that has just come down is under dust, and dust is one colour.
  vec3 rock=mix(vec3(.300,.285,.262),vec3(.345,.315,.275),fract(vSeed*.171))*(1.+.35*rough+.5*small_+.5*tiny);rock=mix(rock,vec3(.40,.385,.36),smoothstep(.13,.24,tiny)*.6);
  vec3 body=mix(mix(rock,glass?vec3(.115,.135,.138):A.rgb*(1.+.3*small_),face),vec3(.285,.265,.235),.38+.25*smoothstep(-.1,.3,rough));body*=1.+.22*edge_*(1.-face)*fine;float gloss=face*(glass?.45:A.a*.5);
  // The light that a cloud of dust throws back reaches every side of it. Without it a stone that tumbles goes from white to black and back, and a wall of them blinks.
  vec2 folk=daylightFolk(vL,n);vec3 L=uDaylightSky[0],S=uDaylightSky[1],E=daylightRound(3,n)*folk.y;float nl=max(0.,dot(n,L)),sun=sunAt(vL,L)*folk.x,nv=clamp(-dot(v,n),0.,1.),f5=pow(1.-nv,5.);vec3 r=reflect(v,n),c=body*(S*sun*(.17+.55*nl)+E*1.1);
  c+=daylightSky(vec3(r.x,abs(r.y),r.z))*gloss*(.05+.35*f5);
  c+=lamps(n,r,body,gloss*.3)+vHeat*(.10+.10*rough+.16*edge_)+G.rgb*face*.35*smoothstep(-.1,.3,rough);
  c=mix(c,vec3(.31,.285,.25)*(S*.34*folk.y+daylightRound(3,-v)*1.1),.30); // the dust it flies in is between it and the eye
  oC=vec4(daylightReal(c,6e4),1.);}`
export const shadeVS=`#version 300 es
precision highp float;layout(location=0) in vec3 aAt;uniform mat4 uShadeCam;void main(){vec3 p=aAt-vec3(144.,0.,144.);if(aAt.y<.2)p.y-=3.2;gl_Position=uShadeCam*vec4(p,1.);}`
export const shadeFS=`#version 300 es
precision mediump float;void main(){}`

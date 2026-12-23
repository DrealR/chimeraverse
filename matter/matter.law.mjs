// Made from matter.text.mjs by matter.build.mjs. Change the text, not this file.
import {vec2,vec3,vec4,mix,dot,normalize,clamp,smoothstep,fract,mtRole,mtStep,mtRain,mtSouth,mtPast,mtToss,noiseAt} from './matter.words.mjs'
const {min,max,abs,sqrt,floor,exp,log,log2}=Math,float=x=>x,int=Math.trunc
function mtMul(a,s){return vec3(a.x*s,a.y*s,a.z*s);}
function mtAdd(a,b){return vec3(a.x+b.x,a.y+b.y,a.z+b.z);}
function mtMix(a,b,t){return vec3(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);}
function mtSq(a){return a*a;}

// --- single laws
// Rule (Fresnel): what a smooth face mirrors straight on, from how far it slows light and how fast it swallows it.
function mtMirror(n,k){return (mtSq(n-1.)+k*k)/(mtSq(n+1.)+k*k);}
// Rule (Lekner and Dorf 1988): under water, light that was leaving is turned back inside and gets another chance to be swallowed. .475 is turned back, .02 never got in.
function mtWetten(r){return .98*r*(1.-.475)/(1.-.475*r);}
function mtWet(c,w){return vec3(mix(c.x,mtWetten(c.x),w),mix(c.y,mtWetten(c.y),w),mix(c.z,mtWetten(c.z),w));}
// Rule (Urosevic and others 2012, Granada): dirt builds with the square root of time. .30 fits a hundred years at two ends: church fronts at L* 35 where dry, above 62 where washed.
function mtGrime(years,wash){return 1.-exp(-.30*sqrt(max(years,0.))*(1.-.86*wash));}
// Rule (Blocken and Carmeliet 2004): the top three tenths of a wall catch seven tenths of the driven rain. f is 0 at the top, 1 at the foot.
function mtCaught(f){return exp(-3.85*f);}
// Rule: what a wall caught above runs down over what is below it, in tracks. Chosen: at the foot a third as much water passes as at the top.
function mtRunning(f){return .35+.65*mtCaught(f);}
// Rule: a coat goes where its loss passes what the grain there can hold. No loss, no bare wood. g is the grain, soft how much of the grain a pixel can no longer tell apart.
function mtBare(loss,g,soft){return smoothstep(.125-soft*.5,.125+soft*.5,loss*1.6-.2-.9*g);}
// Rule: people touch what is by their hand, a metre up.
function mtReach(h){return exp(-mtSq((h-1.05)/.42));}
// Rule: the sun at nine, noon and three, on the day that is as long as the night, 35 degrees from the equator. A quarter comes from the open sky.
function mtFacing(n,south){
  let s=n.x*south.x+n.z*south.z,e=n.z*south.x-n.x*south.z;
  let noon=max(0.,.819*n.y+.574*s),nine=max(0.,.579*n.y+.406*s-.707*e),three=max(0.,.579*n.y+.406*s+.707*e);
  return .75*(noon+nine+three)/2.414+.25*(.5+.5*n.y);
}
// Rule: skin of any tone lies on the line between two, in logarithms, because its brown swallows light layer by layer.
function mtSkin(tone){return vec3(exp(mix(log(0.5465),log(0.172),tone)),exp(mix(log(0.2988),log(0.0839),tone)),exp(mix(log(0.2167),log(0.0575),tone)));}

// --- what a wall is made of, piece by piece
// Mass: a thing smaller than a pixel is not drawn. 1 up close, 0 when a piece is no wider than the pixel.
function mtKeep(size,px){return 1.-smoothstep(.15,.7,px/size);}
// How much of the grain a pixel can no longer tell apart: the step that turns a cause into a mark is widened by as much, so a far wall is the mean of the near one.
// spread is how widely that noise swings, measured on the weave's own picture: .17 for one sheet, .12 for two together, .085 for four.
function mtSoft(px,spread){return mix(.25,min(.65,sqrt(.0625+mtSq(spread*4.1))),smoothstep(2.,6.5,log2(max(px*256.,1.))));}
// A joint this many metres away. It keeps its share of the pixel until it is too thin to see.
function mtLine(d,half_,px){return (1.-smoothstep(half_,half_+max(px,.002),d))*min(1.,3.*half_/max(px,.002));}

function matter(id,part,at,n,wear,px){
  const m={};m.metal=0.;m.clear=0.;m.bump=vec3(0.);m.glow=vec3(0.);
  // A person: cloth, plate and skin. They have not stood in the rain for years.
  if(id>=48){let who=id-48;
    m.color=who==1||who==9?vec3(1.,0.729,0.364):who==0||who==2?vec3(0.1,0.42,0.46):who==3?vec3(0.8275,0.7593,0.6681):who==11?vec3(0.075,0.085,0.105):vec3(0.3485,0.0141,0.0394);
    m.metal=who==1||who==9?1.:0.;m.rough=who==1||who==9?0.24:who==11?0.42:0.9;return m;}
  let role=mtRole(part),k=id&7;
  let level=abs(n.y)>.7,east=abs(n.x)>abs(n.z),lies=level||role==1||role==2;
  let u=level?at.x:east?at.z:at.x,v=level?at.z:at.y,q=level?0.:east?at.x:at.z; // across the wall, up it, and which wall
  let a=lies?v:u,b=lies?u:v;                                                      // across the grain and along it

  // --- the past of this place: rain, sun, hands, soot
  let past=mtPast(vec3(at.x+n.x*1.7,at.y+n.y*1.7,at.z+n.z*1.7));
  let rain=past.x,sun=past.y*mtFacing(n,mtSouth())/.86,age=role==3?0.:wear;
  let touch=past.z*(1.-exp(-4.*age))*(role==1?1.:level?.55:mtReach(at.y-2.*floor(at.y*.5)));

  // --- looks at the noise: where the water runs, the middle sizes, and on a stronger machine the grain and the slow drift of a whole wall
  let down=level?.13:.016,wall=floor(q*.5+.25)*.37;
  let run=noiseAt(vec2(u*.13+wall,v*down),px*.13),mid=noiseAt(vec2(u*.41+wall,v*.41),px*.41),fine=mid,big=run;
  let board=floor((a-.1)/.2),row=floor((v-.25)/.5),odd=float(int(row)&1),block=floor(u-.75+.5*odd),tile=float(int(floor(q)));
  let wood=(k==2||role==3&&k==3)&&role!=4,slab=id==30||role==3&&k==1; // behind a broken pane is the floor it hung from
  let fs=px*.41;
  if(mtStep()>0){if(wood)fine=noiseAt(vec2(a*2.3+board*.31,b*.17+board*.73),px*2.3);else fine=noiseAt(vec2(a*1.7+.6,b*1.7),px*1.7);fs=px*(wood?2.3:1.7);}
  if(mtStep()>1)big=noiseAt(vec2(u*.029+.5,v*.029),px*.029);
  let track=(run.w+run.z)*.5,soft=mtSoft(px*.13,.12),grain=(fine.z+mid.z)*.5,softGrain=mtSoft(fs,.12);
  let drift=.90+.20*big.w;                     // no wall is one colour from end to end
  // Rule: a little water runs in tracks, much water covers. The tracks are where the wall lets it run. The first litres wash the most.
  let wash=mtBare((1.-exp(-3.*rain))/.95,track,soft),dirt=mtGrime(age*60.,wash),kb=0.,ku=0.,drinks=0.,tone=1.,far=mtKeep(.05,px);
  m.color=vec3(0.5297,0.4583,0.37);m.rough=0.8;

  if(role==4||k==1&&role==5){
    // Rule: a pane is washed once a year. Between, dust settles and rain leaves the shape of its running. A hand leaves grease.
    let film=mtGrime(age*1.,wash)*(.6+.8*mid.z);
    m.color=mtMix(vec3(0.012,0.016,0.0155),vec3(0.32,0.27,0.21),film*.45);m.rough=0.04+.55*film+.05*touch;m.clear=.1*(1.-film);drinks=film*.5;
  }else if(wood){
    // Rule: sun breaks the paint and the brown of the wood, rain carries it off. Both must reach it before the wood is grey. A roof takes twice what a wall takes.
    let red=id==10&&role!=3;let years=age*18.,fade=1.-exp(-.22*years*sun),gone=age*(.45*sun+.34*rain)*(1.+smoothstep(.2,.8,n.y))*(role==3?0.:1.);
    let bare=mtBare(gone,grain,softGrain),grey=1.-exp(-.55*age*30.*sun*rain);if(role==3){bare=1.;grey=0.;}
    let each=mtToss(int(board),int(tile),7);tone=1.+(.30*each-.15)*mtKeep(.2,px);
    let coat=red?mtMix(vec3(0.4518,0.0604,0.0512),vec3(0.2481,0.0451,0.0345),fade):mtMix(vec3(0.0977,0.0563,0.0401),vec3(0.2202,0.121,0.0716),fade);
    let raw=mtMul(mtMix(vec3(0.37,0.2,0.11),vec3(0.262,0.236,0.209),grey),.70+.60*fine.x);
    m.color=mtMix(mtMul(coat,.92+.16*fine.z),raw,bare);
    m.color=mtMix(m.color,vec3(0.0805,0.0628,0.0461),dirt*.22*(1.-.7*touch));
    m.rough=mix(mix(red?0.36:0.62,red?0.55:0.68,fade),mix(0.68,0.86,grey),bare);
    m.clear=(red?.5:.08)*(1.-fade)*(1.-bare);drinks=mix(red?0.1:0.8,1.,bare);
    ku=mix(.05,.26,bare);kb=.03;m.bump=vec3((each-.5)*.12*mtKeep(.2,px),0.,0.);
  }else if(k==3){
    // Rule: sun turns white paper ivory. Rain that gets to it leaves the edge of its puddle.
    let fade=1.-exp(-.5*age*8.*sun),stain=mtBare(rain*age,track,soft);
    m.color=mtMul(mtMix(mtMix(vec3(0.8275,0.7593,0.6681),vec3(0.7321,0.6624,0.5256),fade),vec3(0.0977,0.0563,0.0401),stain*.22+dirt*.06),.94+.12*fine.z);m.rough=0.92;drinks=0.6;ku=.05;kb=.05;
  }else if(k==4){
    // Rule: bronze goes brown in the open air within a few years, green where rain keeps coming, and stays metal where it is handled. The brown is thin in the tracks where water runs.
    let years=(age+(id==12&&role!=3?2.2:0.))*(id==20?.12:1.)*45.,keep=1.-.94*touch;
    let brown=(1.-exp(-.35*years))*clamp(.22+.55*track+.5*mid.w,0.,1.)*keep,green=mtBare(1.-exp(-.045*years*(id==12?max(rain,.45):rain)),track*.6+mid.z*.4,mtSoft(px*.2,.10))*keep;
    m.color=mtMix(mtMix(id==20?vec3(0.908,0.779,0.422):vec3(0.96,0.714,0.463),vec3(0.11,0.065,0.04),brown*.8),mtMul(vec3(0.0939,0.2277,0.1452),.82+.36*mid.z),green);
    m.metal=(1.-brown*.55)*(1.-green);m.rough=mix(mix(id==20?0.2:0.3,0.55,brown),0.78,green);drinks=mix(brown*.2,0.4,green);ku=.03+.12*green;kb=ku;
  }else if((k==5||k==1)&&!slab){
    // Rule: steel rusts where rain reaches it, orange when young and red when old. Paint holds it off for a while. Rust runs down with the water. A thin rust stains the steel before it dulls it.
    let bareSteel=id==5,framing=k==1;let gone=framing?0.:age*(bareSteel?.62*rain:.16*sun+.40*rain),rust=mtBare(gone,track*.5+grain*.5,mtSoft(px*.6,.085))*(1.-.9*touch);
    let old=1.-exp(-.09*age*24.);
    m.color=mtMix(mtMul(framing?vec3(0.668,0.64,0.597):bareSteel?vec3(0.528,0.514,0.493):vec3(0.075,0.085,0.105),.92+.16*fine.z),mtMul(mtMix(vec3(0.4887,0.1865,0.0346),vec3(0.2801,0.0367,0.022),old),.75+.5*mid.z),smoothstep(0.,.25,rust));
    m.metal=(framing||bareSteel?1.:0.)*(1.-rust);m.rough=mix(framing?0.32:bareSteel?0.42:0.42,0.9,rust);
    m.color=mtMix(m.color,vec3(0.32,0.27,0.21),dirt*.18);m.metal=m.metal*(1.-dirt*.15);drinks=rust*.8;ku=.02+.16*rust;kb=ku;
  }else if(k==7){m.color=vec3(0.72,0.82,0.86);m.rough=0.16;m.clear=.2;ku=.05;kb=.05;
  }else{
    // Rule: soot and gypsum build a black skin on stone where no rain runs, and rain keeps the rest pale. A hand wears the skin off and leaves its oil.
    let each=mtToss(int(block),int(row),int(tile)+11);if(!slab)tone=1.+(.26*each-.13)*mtKeep(.5,px);
    let body=slab?vec3(0.31,0.3,0.285):id==14?vec3(0.52,0.402,0.252):vec3(0.5297,0.4583,0.37);let skin=clamp(dirt*(.84+.16*(mid.x+mid.w)),0.,1.)*(1.-.8*touch);
    m.color=mtMix(mtMul(body,(.90+.20*mid.w)*(.88+.24*fine.z)),vec3(0.0805,0.0628,0.0461),skin);m.rough=mix(slab?0.78:0.8,0.92,skin);drinks=mix(slab?0.9:1.,0.7,skin);
    ku=.20;kb=.20;if(role==3){ku=.5;kb=.5;}
    m.bump=vec3((each-.5)*.07*mtKeep(.5,px),0.,0.);
    // Mass: lime mortar in joints one finger wide, where the form law cuts them. It is duller than the stone and holds the dirt.
    if(!slab&&!level&&role!=3){let j=min(abs(fract((v-.25)*2.+.5)-.5)*.5,abs(fract(u-.75+.5*odd+.5)-.5));j=mtLine(j,.005,px);m.color=mtMul(m.color,1.-.38*j);m.rough=mix(m.rough,.95,j);}
    // Rule: what grows by the water stops a hand over the highest wave.
    if(id==30&&age>0.){let weed=(1.-smoothstep(.5,2.1,at.y+1.6*(track-.5)))*min(1.,age*3.);m.color=mtMix(m.color,vec3(0.03,0.045,0.024),weed*.85);m.rough=mix(m.rough,0.7,weed);}
  }
  m.color=mtMul(m.color,mix(1.,tone*drift,1.-m.metal*.7));

  // --- hands: smooth, clean, a little dark with oil
  m.rough=mix(m.rough,max(.16,m.rough*.45),touch);m.color=mtWet(m.color,touch*drinks*.45);
  // --- fire: how many times over soot has covered this place, thicker in the hollows
  let cover=1.-exp(-past.w*3.984375*(.7+.6*mid.z));
  m.color=mtMix(m.color,vec3(0.015,0.015,0.015),cover);m.rough=mix(m.rough,0.96,cover);m.metal=m.metal*(1.-cover);m.clear=m.clear*(1.-cover);drinks=drinks*(1.-cover);
  // --- rain now: it reaches where rain has always reached. What drinks goes dark, what does not is left with a film. A floor holds pools, a wall sheds its water in threads.
  let wet=mtRain()*smoothstep(.0,.30,rain),pool=level?mix(.45,1.,mtBare(wet*.75,big.z,mtSoft(px*.03,.17))):mix(.30,.95,mtBare(.39,run.w,mtSoft(px*.13,.17))),film=wet*pool;
  m.color=mtWet(m.color,wet*drinks*(1.-m.metal));m.rough=mix(m.rough,.07,film);m.clear=max(m.clear,film*.7);
  // --- how the grain leans the light. It lies flat under water and leaves with distance.
  let still=(1.-.75*film)*(1.-.6*touch),x=((fine.x-.459)*ku*far+m.bump.x)*still,y=(fine.w-.518)*kb*far*still;if(lies){let s=x;x=y;y=s;}
  m.bump=level?vec3(x,0.,y):east?vec3(0.,y,x):vec3(x,y,0.);
  m.rough=clamp(m.rough*(.92+.16*mid.z),.03,1.);
  return m;
}
export {mtMul,mtAdd,mtMix,mtSq,mtMirror,mtWetten,mtWet,mtGrime,mtCaught,mtRunning,mtBare,mtReach,mtFacing,mtSkin,mtKeep,mtSoft,mtLine,matter}

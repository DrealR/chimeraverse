// The law of what a surface is made of and what the years have done to it, written once. The shader runs this text as it stands;
// matter.build.mjs turns the same text into matter.law.mjs, so the picture and the rules can never disagree.
//
// Rule: every mark has a cause at that place. Rain, sun, hands and fire are looked up where the surface stands, the years are counted,
//       and noise only decides where on the board a cause shows first. With no cause there is no mark.
// Mass: grain, fibre, streak, the shade of one board or one stone beside the next. All of it leaves when a pixel is wider than it is.
//
// Vectors are only handed to functions here, never added with +, so the same line reads as JavaScript.
import {MATTER as M} from './matter.table.mjs'
const f=v=>{const s=String(v);return /[.e]/.test(s)?s:s+'.'},v3=a=>`vec3(${a.map(f).join(',')})`
const blend=(a,b,t)=>a.map((v,i)=>+(v*(1-t)+b[i]*t).toFixed(4))
const C=Object.fromEntries(Object.entries(M).map(([k,m])=>[k,v3(m.color)])),R=Object.fromEntries(Object.entries(M).map(([k,m])=>[k,f(m.rough)])),D=Object.fromEntries(Object.entries(M).map(([k,m])=>[k,f(m.drinks)]))
// What a part does, whatever number a law gives it. 0 is anything else.
export const ROLES=Object.freeze({rail:1,along:2,torn:3,pane:4,whole:5}) // whole: a block nobody has carved yet
// How many years pass between two makings good, at wear 1. Chosen: timber is painted again, stone is left to itself.
export const LIFE=Object.freeze({paint:18,timber:30,paper:8,metal:45,steel:24,glass:1,stone:60})
export const FIRE=Object.freeze({fuel:46e6,soot:.05,black:8700}) // the same three numbers as the smoke in air.mjs
export const text=String.raw`
vec3 mtMul(vec3 a,float s){return vec3(a.x*s,a.y*s,a.z*s);}
vec3 mtAdd(vec3 a,vec3 b){return vec3(a.x+b.x,a.y+b.y,a.z+b.z);}
vec3 mtMix(vec3 a,vec3 b,float t){return vec3(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);}
float mtSq(float a){return a*a;}

// --- single laws
// Rule (Fresnel): what a smooth face mirrors straight on, from how far it slows light and how fast it swallows it.
float mtMirror(float n,float k){return (mtSq(n-1.)+k*k)/(mtSq(n+1.)+k*k);}
// Rule (Lekner and Dorf 1988): under water, light that was leaving is turned back inside and gets another chance to be swallowed. .475 is turned back, .02 never got in.
float mtWetten(float r){return .98*r*(1.-.475)/(1.-.475*r);}
vec3 mtWet(vec3 c,float w){return vec3(mix(c.x,mtWetten(c.x),w),mix(c.y,mtWetten(c.y),w),mix(c.z,mtWetten(c.z),w));}
// Rule (Urosevic and others 2012, Granada): dirt builds with the square root of time. .30 fits a hundred years at two ends: church fronts at L* 35 where dry, above 62 where washed.
float mtGrime(float years,float wash){return 1.-exp(-.30*sqrt(max(years,0.))*(1.-.86*wash));}
// Rule (Blocken and Carmeliet 2004): the top three tenths of a wall catch seven tenths of the driven rain. f is 0 at the top, 1 at the foot.
float mtCaught(float f){return exp(-3.85*f);}
// Rule: what a wall caught above runs down over what is below it, in tracks. Chosen: at the foot a third as much water passes as at the top.
float mtRunning(float f){return .35+.65*mtCaught(f);}
// Rule: a coat goes where its loss passes what the grain there can hold. No loss, no bare wood. g is the grain, soft how much of the grain a pixel can no longer tell apart.
float mtBare(float loss,float g,float soft){return smoothstep(.125-soft*.5,.125+soft*.5,loss*1.6-.2-.9*g);}
// Rule: people touch what is by their hand, a metre up.
float mtReach(float h){return exp(-mtSq((h-1.05)/.42));}
// Rule: the sun at nine, noon and three, on the day that is as long as the night, 35 degrees from the equator. A quarter comes from the open sky.
float mtFacing(vec3 n,vec3 south){
  float s=n.x*south.x+n.z*south.z,e=n.z*south.x-n.x*south.z;
  float noon=max(0.,.819*n.y+.574*s),nine=max(0.,.579*n.y+.406*s-.707*e),three=max(0.,.579*n.y+.406*s+.707*e);
  return .75*(noon+nine+three)/2.414+.25*(.5+.5*n.y);
}
// Rule: skin of any tone lies on the line between two, in logarithms, because its brown swallows light layer by layer.
vec3 mtSkin(float tone){return vec3(exp(mix(log(${f(M.skin.color[0])}),log(${f(M.skinDark.color[0])}),tone)),exp(mix(log(${f(M.skin.color[1])}),log(${f(M.skinDark.color[1])}),tone)),exp(mix(log(${f(M.skin.color[2])}),log(${f(M.skinDark.color[2])}),tone)));}

// --- what a wall is made of, piece by piece
// Mass: a thing smaller than a pixel is not drawn. 1 up close, 0 when a piece is no wider than the pixel.
float mtKeep(float size,float px){return 1.-smoothstep(.15,.7,px/size);}
// How much of the grain a pixel can no longer tell apart: the step that turns a cause into a mark is widened by as much, so a far wall is the mean of the near one.
// spread is how widely that noise swings, measured on the weave's own picture: .17 for one sheet, .12 for two together, .085 for four.
float mtSoft(float px,float spread){return mix(.25,min(.65,sqrt(.0625+mtSq(spread*4.1))),smoothstep(2.,6.5,log2(max(px*256.,1.))));}
// A joint this many metres away. It keeps its share of the pixel until it is too thin to see.
float mtLine(float d,float half_,float px){return (1.-smoothstep(half_,half_+max(px,.002),d))*min(1.,3.*half_/max(px,.002));}

Matter matter(int id,int part,vec3 at,vec3 n,float wear,float px){
  Matter m;m.metal=0.;m.clear=0.;m.bump=vec3(0.);m.glow=vec3(0.);
  // A person: cloth, plate and skin. They have not stood in the rain for years.
  if(id>=48){int who=id-48;
    m.color=who==1||who==9?${C.gold}:who==0||who==2?${C.teal}:who==3?${C.paper}:who==11?${C.slate}:${C.madder};
    m.metal=who==1||who==9?1.:0.;m.rough=who==1||who==9?${R.gold}:who==11?${R.slate}:${R.cloth};return m;}
  int role=mtRole(part),k=id&7;
  bool level=abs(n.y)>.7,east=abs(n.x)>abs(n.z),lies=level||role==${ROLES.rail}||role==${ROLES.along};
  float u=level?at.x:east?at.z:at.x,v=level?at.z:at.y,q=level?0.:east?at.x:at.z; // across the wall, up it, and which wall
  float a=lies?v:u,b=lies?u:v;                                                      // across the grain and along it

  // --- the past of this place: rain, sun, hands, soot
  vec4 past=mtPast(vec3(at.x+n.x*1.7,at.y+n.y*1.7,at.z+n.z*1.7));
  float rain=past.x,sun=past.y*mtFacing(n,mtSouth())/.86,age=role==${ROLES.torn}?0.:wear;
  float touch=past.z*(1.-exp(-4.*age))*(role==${ROLES.rail}?1.:level?.55:mtReach(at.y-2.*floor(at.y*.5)));

  // --- looks at the noise: where the water runs, the middle sizes, and on a stronger machine the grain and the slow drift of a whole wall
  float down=level?.13:.016,wall=floor(q*.5+.25)*.37;
  vec4 run=noiseAt(vec2(u*.13+wall,v*down),px*.13),mid=noiseAt(vec2(u*.41+wall,v*.41),px*.41),fine=mid,big=run;
  float board=floor((a-.1)/.2),row=floor((v-.25)/.5),odd=float(int(row)&1),block=floor(u-.75+.5*odd),tile=float(int(floor(q)));
  bool wood=(k==2||role==${ROLES.torn}&&k==3)&&role!=${ROLES.pane},slab=id==30||role==${ROLES.torn}&&k==1; // behind a broken pane is the floor it hung from
  float fs=px*.41;
  if(mtStep()>0){if(wood)fine=noiseAt(vec2(a*2.3+board*.31,b*.17+board*.73),px*2.3);else fine=noiseAt(vec2(a*1.7+.6,b*1.7),px*1.7);fs=px*(wood?2.3:1.7);}
  if(mtStep()>1)big=noiseAt(vec2(u*.029+.5,v*.029),px*.029);
  float track=(run.w+run.z)*.5,soft=mtSoft(px*.13,.12),grain=(fine.z+mid.z)*.5,softGrain=mtSoft(fs,.12);
  float drift=.90+.20*big.w;                     // no wall is one colour from end to end
  // Rule: a little water runs in tracks, much water covers. The tracks are where the wall lets it run. The first litres wash the most.
  float wash=mtBare((1.-exp(-3.*rain))/.95,track,soft),dirt=mtGrime(age*${f(LIFE.stone)},wash),kb=0.,ku=0.,drinks=0.,tone=1.,far=mtKeep(.05,px);
  m.color=${C.stone};m.rough=${R.stone};

  if(role==${ROLES.pane}||k==1&&role==${ROLES.whole}){
    // Rule: a pane is washed once a year. Between, dust settles and rain leaves the shape of its running. A hand leaves grease.
    float film=mtGrime(age*${f(LIFE.glass)},wash)*(.6+.8*mid.z);
    m.color=mtMix(${C.glass},${C.dust},film*.45);m.rough=${R.glass}+.55*film+.05*touch;m.clear=.1*(1.-film);drinks=film*.5;
  }else if(wood){
    // Rule: sun breaks the paint and the brown of the wood, rain carries it off. Both must reach it before the wood is grey. A roof takes twice what a wall takes.
    bool red=id==10&&role!=${ROLES.torn};float years=age*${f(LIFE.paint)},fade=1.-exp(-.22*years*sun),gone=age*(.45*sun+.34*rain)*(1.+smoothstep(.2,.8,n.y))*(role==${ROLES.torn}?0.:1.);
    float bare=mtBare(gone,grain,softGrain),grey=1.-exp(-.55*age*${f(LIFE.timber)}*sun*rain);if(role==${ROLES.torn}){bare=1.;grey=0.;}
    float each=mtToss(int(board),int(tile),7);tone=1.+(.30*each-.15)*mtKeep(.2,px);
    vec3 coat=red?mtMix(${C.red},${C.bengara},fade):mtMix(${C.tea},${v3(blend(M.tea.color,M.cedar.color,.45))},fade);
    vec3 raw=mtMul(mtMix(${C.cedar},${C.silver},grey),.70+.60*fine.x);
    m.color=mtMix(mtMul(coat,.92+.16*fine.z),raw,bare);
    m.color=mtMix(m.color,${C.crust},dirt*.22*(1.-.7*touch));
    m.rough=mix(mix(red?${R.red}:${R.tea},red?${R.bengara}:${R.cedar},fade),mix(${R.cedar},${R.silver},grey),bare);
    m.clear=(red?.5:.08)*(1.-fade)*(1.-bare);drinks=mix(red?${D.red}:${D.tea},1.,bare);
    ku=mix(.05,.26,bare);kb=.03;m.bump=vec3((each-.5)*.12*mtKeep(.2,px),0.,0.);
  }else if(k==3){
    // Rule: sun turns white paper ivory. Rain that gets to it leaves the edge of its puddle.
    float fade=1.-exp(-.5*age*${f(LIFE.paper)}*sun),stain=mtBare(rain*age,track,soft);
    m.color=mtMul(mtMix(mtMix(${C.paper},${C.ivory},fade),${C.tea},stain*.22+dirt*.06),.94+.12*fine.z);m.rough=${R.paper};drinks=${D.paper};ku=.05;kb=.05;
  }else if(k==4){
    // Rule: bronze goes brown in the open air within a few years, green where rain keeps coming, and stays metal where it is handled. The brown is thin in the tracks where water runs.
    float years=(age+(id==12&&role!=${ROLES.torn}?2.2:0.))*(id==20?.12:1.)*${f(LIFE.metal)},keep=1.-.94*touch;
    float brown=(1.-exp(-.35*years))*clamp(.22+.55*track+.5*mid.w,0.,1.)*keep,green=mtBare(1.-exp(-.045*years*(id==12?max(rain,.45):rain)),track*.6+mid.z*.4,mtSoft(px*.2,.10))*keep;
    m.color=mtMix(mtMix(id==20?${C.bell}:${C.bronze},${C.brown},brown*.8),mtMul(${C.verdigris},.82+.36*mid.z),green);
    m.metal=(1.-brown*.55)*(1.-green);m.rough=mix(mix(id==20?${R.bell}:${R.bronze},${R.brown},brown),${R.verdigris},green);drinks=mix(brown*.2,${D.verdigris},green);ku=.03+.12*green;kb=ku;
  }else if((k==5||k==1)&&!slab){
    // Rule: steel rusts where rain reaches it, orange when young and red when old. Paint holds it off for a while. Rust runs down with the water. A thin rust stains the steel before it dulls it.
    bool bareSteel=id==5,framing=k==1;float gone=framing?0.:age*(bareSteel?.62*rain:.16*sun+.40*rain),rust=mtBare(gone,track*.5+grain*.5,mtSoft(px*.6,.085))*(1.-.9*touch);
    float old=1.-exp(-.09*age*${f(LIFE.steel)});
    m.color=mtMix(mtMul(framing?${C.stainless}:bareSteel?${C.steel}:${C.slate},.92+.16*fine.z),mtMul(mtMix(${C.newRust},${C.rust},old),.75+.5*mid.z),smoothstep(0.,.25,rust));
    m.metal=(framing||bareSteel?1.:0.)*(1.-rust);m.rough=mix(framing?${R.stainless}:bareSteel?${R.steel}:${R.slate},${R.rust},rust);
    m.color=mtMix(m.color,${C.dust},dirt*.18);m.metal=m.metal*(1.-dirt*.15);drinks=rust*.8;ku=.02+.16*rust;kb=ku;
  }else if(k==7){m.color=${C.ice};m.rough=${R.ice};m.clear=.2;ku=.05;kb=.05;
  }else{
    // Rule: soot and gypsum build a black skin on stone where no rain runs, and rain keeps the rest pale. A hand wears the skin off and leaves its oil.
    float each=mtToss(int(block),int(row),int(tile)+11);if(!slab)tone=1.+(.26*each-.13)*mtKeep(.5,px);
    vec3 body=slab?${C.concrete}:id==14?${C.sand}:${C.stone};float skin=clamp(dirt*(.84+.16*(mid.x+mid.w)),0.,1.)*(1.-.8*touch);
    m.color=mtMix(mtMul(body,(.90+.20*mid.w)*(.88+.24*fine.z)),${C.crust},skin);m.rough=mix(slab?${R.concrete}:${R.stone},${R.crust},skin);drinks=mix(slab?${D.concrete}:1.,${D.crust},skin);
    ku=.20;kb=.20;if(role==${ROLES.torn}){ku=.5;kb=.5;}
    m.bump=vec3((each-.5)*.07*mtKeep(.5,px),0.,0.);
    // Mass: lime mortar in joints one finger wide, where the form law cuts them. It is duller than the stone and holds the dirt.
    if(!slab&&!level&&role!=${ROLES.torn}){float j=min(abs(fract((v-.25)*2.+.5)-.5)*.5,abs(fract(u-.75+.5*odd+.5)-.5));j=mtLine(j,.005,px);m.color=mtMul(m.color,1.-.38*j);m.rough=mix(m.rough,.95,j);}
    // Rule: what grows by the water stops a hand over the highest wave.
    if(id==30&&age>0.){float weed=(1.-smoothstep(.5,2.1,at.y+1.6*(track-.5)))*min(1.,age*3.);m.color=mtMix(m.color,${C.weed},weed*.85);m.rough=mix(m.rough,${R.weed},weed);}
  }
  m.color=mtMul(m.color,mix(1.,tone*drift,1.-m.metal*.7));

  // --- hands: smooth, clean, a little dark with oil
  m.rough=mix(m.rough,max(.16,m.rough*.45),touch);m.color=mtWet(m.color,touch*drinks*.45);
  // --- fire: how many times over soot has covered this place, thicker in the hollows
  float cover=1.-exp(-past.w*${f(255/64)}*(.7+.6*mid.z));
  m.color=mtMix(m.color,${C.soot},cover);m.rough=mix(m.rough,${R.soot},cover);m.metal=m.metal*(1.-cover);m.clear=m.clear*(1.-cover);drinks=drinks*(1.-cover);
  // --- rain now: it reaches where rain has always reached. What drinks goes dark, what does not is left with a film. A floor holds pools, a wall sheds its water in threads.
  float wet=mtRain()*smoothstep(.0,.30,rain),pool=level?mix(.45,1.,mtBare(wet*.75,big.z,mtSoft(px*.03,.17))):mix(.30,.95,mtBare(.39,run.w,mtSoft(px*.13,.17))),film=wet*pool;
  m.color=mtWet(m.color,wet*drinks*(1.-m.metal));m.rough=mix(m.rough,.07,film);m.clear=max(m.clear,film*.7);
  // --- how the grain leans the light. It lies flat under water and leaves with distance.
  float still=(1.-.75*film)*(1.-.6*touch),x=((fine.x-.459)*ku*far+m.bump.x)*still,y=(fine.w-.518)*kb*far*still;if(lies){float s=x;x=y;y=s;}
  m.bump=level?vec3(x,0.,y):east?vec3(0.,y,x):vec3(x,y,0.);
  m.rough=clamp(m.rough*(.92+.16*mid.z),.03,1.);
  return m;
}
`

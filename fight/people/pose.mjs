// How somebody stands, walks, runs, points and ducks. One person becomes 23 pieces: each has two ends, and each end a place and a thickness.
//
// Rule: the feet lead. A foot is set by how far they have walked, never by the clock, so nobody slides. Hip and foot give the knee (two bones of one length).
// Rule: every act is a small set of numbers (ACTS). Changing from one to another moves the numbers, so nothing ever jumps.
// Pure: numbers in, numbers out. Metres.
const {sin,cos,sqrt,min,max,abs,hypot,PI,exp,atan2}=Math
export const PARTS=23,TINTS=7,WIDE=PARTS*2+3+TINTS // texels in one row: two for each piece, then side, head side, seven colours, and one of facts
// 0 chest 1 coat 2 neck 3 head 4 hair 5 hat 6-7 upper arms 8-9 lower arms 10-11 hands 12-13 thighs 14-15 shins 16-17 shoes 18-20 scarf 21-22 what they carry
//             lean crouch  right arm: forward, out, elbow    left arm          head up  hop  sit  right leg up
const S=(lean,crouch,ra,rb,re,la,lb,le,up=0,hop=0,sit=0,leg=0)=>[lean,crouch,ra,rb,re,la,lb,le,up,hop,sit,leg]
export const ACTS=Object.freeze({
  stand:S(.02,0,.06,.14,.22,.04,.14,.26),walk:S(.05,0,0,.13,.30,0,.13,.30),talk:S(.03,0,.75,.18,1.25,.10,.14,.5),look:S(-.05,0,.1,.16,.3,.1,.16,.3,.2),peek:S(.22,.12,.7,.2,1.3,.2,.2,.7,.1),
  point:S(-.04,0,1.6,.04,.04,.12,.2,.5,.2),flinch:S(-.16,.22,1.15,.42,1.6,1.0,.42,1.7),freeze:S(-.05,.07,.98,-.08,2.15,.95,-.08,2.2,.25),crouch:S(.42,.74,2.1,.25,1.75,2.0,.25,1.8,.35),duck:S(.55,.9,2.5,.2,1.9,2.4,.2,1.9,-.2),
  run:S(.34,.10,.1,.14,1.55,.1,.14,1.55,.12),fetch:S(.36,.08,1.1,.1,.5,.1,.14,1.5,.15),lead:S(.32,.08,-.75,.2,.1,.1,.14,1.5,.1),led:S(.30,.10,1.2,.05,.15,.1,.2,1.5,.05),pulled:S(-.30,.15,1.3,.3,.3,1.2,.4,.4),
  cheer:S(-.08,0,2.75,.28,.25,2.7,.3,.3,.3,1),wave:S(-.04,0,2.75,.28,.4,.06,.15,.3,.25),sweep:S(.24,.05,.95,-.06,.55,.62,-.10,1.05,-.15),
  sit:S(-.10,0,.62,.10,.75,.66,.12,.70,.05,0,1),fish:S(.02,.02,.85,.0,.55,.75,-.16,.75,-.08),carry:S(-.03,0,.35,.10,1.35,.35,.10,1.35),play:S(.18,.05,1.9,.55,.35,1.8,.55,.35,.15,1),hold:S(.10,.05,1.25,.30,.35,1.2,.30,.4,.1),inside:S(.02,0,.06,.14,.22,.04,.14,.26),
  float:S(-.10,.05,2.70,.35,.30,.95,1.05,.35,.35),cling:S(.20,0,1.45,-.20,.45,1.45,-.20,.45,.05,0,.62),
  // at work: winding light, holding the rod, tuning, shaping something small, hanging something up, picking their light up again, and proud of it
  wind:S(.05,0,1.30,.06,.45,.95,.14,.95,.02),rod:S(.10,.03,1.05,-.06,.60,1.10,-.12,.62,-.12),tune:S(.10,.01,1.30,.04,.55,1.15,.06,.70,.02),craft:S(.22,.08,1.10,.00,.70,1.05,.00,.75,-.10),reach:S(-.05,0,2.35,.06,.25,2.20,.10,.35,.30),gather:S(.55,.62,.95,.22,.45,.95,.22,.45,-.25),proud:S(-.07,0,.30,.42,1.75,-.05,.20,.30,.10),
  // a friendly fight: hands up, drawing back, straight, round, a kick, caught, a bow before and after, and a step aside
  guard:S(.10,.16,1.15,.10,1.95,1.00,.12,2.00,.05),windup:S(-.10,.14,.35,.35,2.10,1.05,.10,1.70),jab:S(.26,.10,1.62,.00,.06,.90,.14,2.00),hook:S(.18,.12,1.50,.75,1.15,.95,.12,2.00),kick:S(-.24,.05,.70,.35,1.50,1.05,.20,1.80,.05,0,0,1),
  reel:S(-.30,.12,.90,.50,.60,.80,.55,.70,.30),bow:S(.62,.02,.10,.10,.20,.10,.10,.20,-.20),slip:S(.20,.34,1.10,.12,1.90,1.00,.14,1.95)
  // float: out in the water with one arm up; cling: on somebody's back
})
// How fast their hands go at work, and how far the right and the left one.
const BUSY={wind:[2.1,.42,.06],rod:[1.1,.05,.05],tune:[5.2,.10,-.10],craft:[2.7,.18,-.16],reach:[1.5,.16,-.12],gather:[3,.16,.16]}
export const REST=Object.freeze([...ACTS.stand])
// Toward what they do now. 0.12 s for a fright, a tenth for a blow, a quarter of a second for the rest.
const QUICK={duck:.07,flinch:.07,pulled:.07,jab:.045,hook:.05,kick:.055,reel:.05,windup:.10,slip:.08,guard:.10}
export function ease(q,act,dt){const to=ACTS[act]??ACTS.stand,k=1-exp(-dt/(QUICK[act]??.16));for(let i=0;i<q.length;i++)q[i]+=(to[i]-q[i])*k;return q}

// me: {x,y,z,face,tall,small,gait,speed,q (the twelve numbers),act,seed,style,aim:[up,side],wind:[x,z],drag:[x,z]}  out: a row of WIDE*4 numbers from `at` on
export function pose(me,time,out,at){
  const h=2.28*me.tall,big=me.small?1.38:1.16,fx=sin(me.face),fz=cos(me.face),rx=fz,rz=-fx,[lean0,low,ra,rb,re,la,lb,le,up,hop,sit,leg=0]=me.q,old=me.style.old??0,lean=lean0+old*.16,wide=me.style.wide??1
  const breath=sin(time*1.7+me.seed*9)*.006*h,leap=hop*max(0,sin(time*7+me.seed*20))*.10*h
  const Y=me.y+leap,P=(r,u,f)=>[me.x+rx*r+fx*f,Y+u,me.z+rz*r+fz*f]
  const put=(k,a,ar,b,br)=>{const o=at+k*8;out[o]=a[0];out[o+1]=a[1];out[o+2]=a[2];out[o+3]=ar;out[o+4]=b[0];out[o+5]=b[1];out[o+6]=b[2];out[o+7]=br}
  // --- legs. The stride grows with the speed, and at a run both feet leave the ground.
  const go=min(1,me.speed/1.6),run=max(0,min(1,(me.speed-2.4)/3)),long=(.30+.34*run)*h,step=me.gait/(long*(2+.9*run)),reach=long*.5*go
  const phase=step*2*PI,bob=go*(run*.035+.012)*h*abs(cos(phase)),hip=(.505-.215*low-.40*sit-.02*old)*h-.012*h*go+bob,side=(.052+.012*sit)*h*wide,bone=.2445*h
  const lh=lean*(.10+.35*low)*h,hipAt=-lh*.55
  for(const s of [0,1]){
    const w=s?-1:1,kick=s?0:leg,a=phase+(s?PI:0),fwd=(reach*sin(a)+(1-go)*(s?-.03:.04)*h*(1-sit)+low*(s?-.13:.13)*h+sit*(s?.30:.35)*h)*(1-kick)+kick*.44*h,lift=go*max(0,cos(a))*(.055+.13*run)*h*(1-kick)+kick*.40*h
    const fy=.035*h+lift,dx=fwd-hipAt,dy=fy-hip,d=min(bone*1.995,hypot(dx,dy)),ux=dx/(hypot(dx,dy)||1),uy=dy/(hypot(dx,dy)||1),bend=sqrt(max(0,bone*bone-d*d/4))
    const kf=hipAt+ux*d/2-uy*bend,ky=hip+uy*d/2+ux*bend,ax=hipAt+ux*d,ay=hip+uy*d,out_=w*side*(1+low*.9)
    put(12+s,P(w*side*.9,hip,hipAt),.054*h*wide,P(out_,ky,kf),.040*h);put(14+s,P(out_,ky,kf),.040*h,P(out_*.95,ay+.03*h,ax-.004*h),.027*h)
    const tip=-lift*.55;put(16+s,P(out_*.95,ay-.005*h,ax-.012*h),.031*h,P(out_*1.12,ay-.010*h+tip*.5,ax+.085*h),.026*h)
  }
  // --- the back, and all that hangs on it
  const cl=cos(lean),sl=sin(lean),T=(r,u,f)=>P(r,hip+u*cl-f*sl,hipAt+u*sl+f*cl),turn=go*.10*sin(phase),sway=(1-go)*.008*h*sin(time*.9+me.seed*7)
  const chest=.265*h;put(0,T(0,.015*h,0),.080*h*wide,T(sway,chest-.05*h+breath,.004*h),.094*h*(.45+.55*wide))
  const hem=(me.style.hem-low*.10)*h,flap=.5+.5*sin(time*3.1+me.seed*30),wx=me.wind[0]*(.5+.5*flap)-me.drag[0],wz=me.wind[1]*(.5+.5*flap)-me.drag[1],hA=T(0,.11*h,0),hB=[me.x+fx*(hipAt*.6+.012*h+sit*.10*h)+wx*.030*h,Y+max((.10-.075*sit)*h,hip-.505*h+hem),me.z+fz*(hipAt*.6+.012*h+sit*.10*h)+wz*.030*h]
  put(1,hA,.086*h*wide,hB,(.118+.018*go+.02*low)*h*me.style.flare*wide)
  const nk=T(sway,chest+.045*h,.004*h),hy=min(.75,max(-.55,up*.6+me.aim[0])),hs=min(1.1,max(-1.1,me.aim[1])),face=me.face+hs,hx=sin(face),hz=cos(face),top=T(sway,chest+.100*h*big,.012*h)
  put(2,T(sway,chest-.01*h,0),.036*h,[top[0],top[1]-.03*h,top[2]],.034*h)
  // The head looks where they look: chin and crown turn round its middle.
  const cu=cos(hy),su=sin(hy),R=.062*h*big,H=(u,f)=>[top[0]+hx*(f*cu-u*su)*big,top[1]+(u*cu+f*su)*big,top[2]+hz*(f*cu-u*su)*big]
  put(3,H(-.020*h,.010*h),R*.80,H(.022*h,0),R)
  const m=me.style.head;put(4,H(.004*h,-.018*h),R*.90,H(.034*h,-.008*h),R*1.045)
  if(m===0)put(5,H(.072*h,-.052*h),R*.42,H(.080*h,-.056*h),R*.40);else if(m===1)put(5,H(.055*h,-.004*h),R*1.12,H(.085*h,-.012*h),R*.62);else if(m===2)put(5,H(-.01*h,-.052*h),R*.62,H(-.105*h,-.075*h),R*.30);else if(m===3)put(5,H(.034*h,-.008*h),R*1.13,H(.056*h,-.012*h),R*1.0)
  else if(m===4)put(5,H(.030*h,-.030*h),R*1.30,H(.058*h,-.020*h),R*1.18) // a round head of curls
  else if(m===5)put(5,H(-.056*h,.015*h),R*.72,H(-.084*h,.023*h),R*.40) // a beard, and the mouth stays free
  else put(5,H(.066*h,-.004*h),R*1.62,H(.070*h,-.004*h),R*1.62) // a wide hat
  // --- arms. They swing against the legs.
  const busy=BUSY[me.act],turns=busy?sin(time*busy[0]+me.seed*20):0
  const work=me.act==='sweep'?sin(time*2.3+me.seed*5):0,swing=go*(.55+.35*run)*sin(phase),talk=me.act==='talk'?sin(time*2.1+me.seed*17)*.35:0,wave=me.act==='wave'||me.act==='float'?sin(time*8+me.seed*3)*.42:0
  const hands=[];for(const s of [0,1]){
    const w=s?-1:1,free=me.act==='walk'||me.act==='run'||me.act==='led'||me.act==='lead'||me.act==='fetch',a=(s?la:ra)+(free?w*-swing*(s||me.act==='run'||me.act==='walk'?1:.15):0)+(s?0:talk)+work*.18+(busy?busy[s?2:1]*turns:0)+(me.act==='point'&&!s?me.aim[0]*.95:0),b=(s?lb:rb)+(s?0:wave*.7),e=(s?le:re)+(s?0:talk*.6)+(me.act==='fish'?.05*sin(time*.8+me.seed*9):0)
    const sh=T(w*.092*h,chest-.026*h+breath,.0),d=(ang,o)=>{const u=-cos(ang)*cos(o),f=sin(ang)*cos(o),r=w*sin(o);return [r,u*cl-f*sl*.35,u*sl*.35+f*cl]},v1=d(a,b),v2=d(a+e,b*(1-min(1,abs(e)))*.8+(e>1?-.22:0)),L1=.150*h,L2=.128*h
    const A=(p,v,l)=>[p[0]+(rx*v[0]+fx*v[2])*l,p[1]+v[1]*l,p[2]+(rz*v[0]+fz*v[2])*l],el=A(sh,v1,L1),wr=A(el,v2,L2),ha=A(wr,v2,.040*h);hands.push(ha)
    put(6+s,sh,.036*h,el,.030*h);put(8+s,el,.031*h,wr,.026*h);put(10+s,wr,.020*h,ha,.023*h)
  }
  // --- a scarf in the wind, and a broom
  if(me.style.scarf){
    put(20,[nk[0],nk[1]-.012*h,nk[2]],.052*h,[nk[0],nk[1]+.012*h,nk[2]],.047*h)
    const v=[wx*.9-fx*.25,-.85+min(.8,hypot(wx,wz)*.55),wz*.9-fz*.25],l=hypot(...v)||1,q=sin(time*5+me.seed*11)*.35*min(1,hypot(wx,wz)),s0=[nk[0]-fx*.045*h+rx*.02*h,nk[1]-.01*h,nk[2]-fz*.045*h+rz*.02*h],s1=[s0[0]+(v[0]/l+rx*q)*.13*h,s0[1]+v[1]/l*.13*h,s0[2]+(v[2]/l+rz*q)*.13*h],s2=[s1[0]+(v[0]/l-rx*q*1.4)*.13*h,s1[1]+v[1]/l*.13*h+abs(q)*.03*h,s1[2]+(v[2]/l-rz*q*1.4)*.13*h]
    put(18,s0,.030*h,s1,.027*h);put(19,s1,.027*h,s2,.022*h)
  }else for(const k of [18,19,20])put(k,nk,0,nk,0)
  // What is in their hands. A broom is a stick and a brush; the rest is what they do all day.
  const g=hands[0],k=hands[1],free=me.act==='walk'||me.act==='stand'||me.act==='talk'||me.act==='carry'||me.act==='look',trade=me.style.trade??0,tool=me.act==='sweep'?1:me.act==='fish'?2:trade===3&&free?3:trade===4&&(free||me.act==='carry')?4:trade===5?5:0,go_=(p,q,l)=>{const d=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],n=hypot(...d)||1;return [q[0]+d[0]/n*l,q[1]+d[1]/n*l,q[2]+d[2]/n*l]}
  if(tool===1){const foot=P(.06*h+.13*h*work,.012*h,.40*h),neck=go_(foot,g,0),top_=go_(foot,g,.16*h),low_=[foot[0]+(neck[0]-foot[0])*.17,foot[1]+(neck[1]-foot[1])*.17,foot[2]+(neck[2]-foot[2])*.17];put(21,top_,.0085*h,low_,.0085*h);put(22,low_,.016*h,foot,.046*h)}
  else if(tool===2){const tip=[g[0]+fx*.62*h+rx*.05*h,g[1]+(.44+.02*sin(time*1.3+me.seed*8))*h,g[2]+fz*.62*h+rz*.05*h];put(21,go_(tip,g,.10*h),.0085*h,tip,.0035*h);put(22,nk,0,nk,0)}
  else if(tool===3){const foot=P(.085*h,.008*h,.10*h+reach*.6*sin(phase));put(21,[g[0],g[1]+.012*h,g[2]],.013*h,foot,.0095*h);put(22,nk,0,nk,0)}
  else if(tool===4){const m1=me.act==='carry'?[(g[0]+k[0])/2+fx*.03*h,(g[1]+k[1])/2,(g[2]+k[2])/2+fz*.03*h]:[g[0]+rx*.01*h,g[1]-.075*h,g[2]+rz*.01*h];put(21,nk,0,nk,0);put(22,[m1[0],m1[1]-.012*h,m1[2]],.044*h,[m1[0],m1[1]+.035*h,m1[2]],.056*h)}
  else if(tool===5){const q=T(-.105*h,.045*h,-.02*h);put(21,T(.055*h,chest-.005*h,.035*h),.0095*h,T(-.095*h,.085*h,.05*h),.0095*h);put(22,q,.044*h,[q[0],q[1]+.055*h,q[2]],.040*h)}
  else for(const n of [21,22])put(n,nk,0,nk,0)
  let o=at+PARTS*8;const four=(a,b,c,d)=>{out[o++]=a;out[o++]=b;out[o++]=c;out[o++]=d};four(rx,0,rz,h);four(hz,0,-hx,R)
  me.style.colors.forEach((c,i)=>four(c[0],c[1],c[2],i===0?me.blink??0:i===1?me.style.cut??0:i===2?me.brow??0:i===3?me.warm??0:i===5?me.y:0)) // the fourth number: eyes shut, how the coat is cut, brows, the lamps near them, the ground under them
  four(me.shown,me.sun,me.mouth,me.seed);return top
}

// What they wear. Few colours that belong together: wool, brick, moss, sea and a little gold.
const COATS=[[.300,.085,.040],[.045,.105,.120],[.330,.185,.050],[.075,.045,.105],[.085,.120,.050],[.420,.335,.220],[.030,.050,.120],[.250,.050,.060],[.120,.150,.160],[.360,.120,.045]],SKINS=[[.560,.330,.210],[.420,.225,.130],[.270,.135,.075],[.150,.070,.040],[.640,.420,.300],[.085,.040,.026]],HAIRS=[[.020,.014,.012],[.070,.032,.014],[.190,.080,.026],[.300,.210,.110],[.330,.320,.310],[.012,.012,.018]],WOOLS=[[.620,.060,.035],[.700,.430,.060],[.060,.300,.330],[.560,.520,.440],[.260,.080,.300],[.090,.260,.130]]
// Wood, straw, wicker, leather.
const THINGS=[[.150,.080,.035],[.400,.270,.100],[.120,.062,.034],[.090,.040,.022]]
const LEGS=[[.040,.036,.040],[.060,.075,.110],[.110,.070,.040],[.075,.085,.060],[.150,.130,.110],[.030,.040,.055]]
// r(k): a number from 0 to 1 for question k. trade: 2 fishes, 3 walks with a stick, 4 carries a basket, 5 has a bag (law.mjs). Old people stoop a little and have grey hair.
export function wears(r,{small=false,old=false,trade=0}={}){
  const pick=(l,k)=>l[Math.min(l.length-1,Math.floor(r(k)*l.length))],head=small?[0,1,2,3,4][Math.floor(r(45)*5)]:Math.floor(r(45)*7),coat=pick(COATS,41),wool=pick(WOOLS,42),hair=old?[.42+.1*r(44),.41+.1*r(44),.40+.1*r(44)]:pick(HAIRS,44)
  return {head,old:old?1:0,trade,wide:.90+.24*r(54)*r(55)*1.6,cut:Math.floor(r(56)*5),scarf:r(46)<.42,hem:.16+.28*r(47),flare:.86+.42*r(48),colors:[pick(SKINS,43),coat,pick(LEGS,49).map(v=>v*(.8+.4*r(50))),hair,wool,head===1||head===6||head===3&&r(51)<.5?wool:hair,THINGS[trade===4?1:trade===5?3:trade===2?0:0]]}}

import {BUILDS as KIN_BUILDS} from './kin.mjs'
// Two people, muscle by muscle, hung on the joints of fight/pose.mjs. Nothing here moves a joint.
// Rule: bones first, then the muscles that cross them, then cloth a finger above the skin, then plates a finger above the cloth.
// Mass: the face, the hands and the hems, where an eye goes first.
import {BONES,LINKS,rest,PALM} from '../pose.mjs'
import {muscle as m,ball as o,clay,near,join,meet,smooth} from './clay.mjs'
const {hypot,abs,min,max,sin,cos,atan2,exp,PI,floor}=Math
const add=(a,x=0,y=0,z=0)=>[a[0]+x,a[1]+y,a[2]+z],lerp=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t),once=f=>{const kept=new Map();return k=>{if(!kept.has(k))kept.set(k,f(k));return kept.get(k)}}
export const joints=once(kind=>{const r=rest(kind),J={};for(const b of BONES){const p=LINKS[b]?J[LINKS[b]]:[0,0,0];J[b]=r[b].at.map((v,k)=>v+p[k])}return J})
// Measured on the drawn figure: Aster is lean, Oro is a barrel. `limb` thickens every limb muscle.
export const build=Object.freeze({
  aster:{ribs:[.385,.47,.235],waist:[.245,.32,.165],hip:[.315,.24,.205],neck:.112,limb:1,leg:1,pec:.082,trap:.075,hand:1,cloth:.020,head:[1,1,1],heart:.50},
  oro:{ribs:[.60,.54,.385],waist:[.49,.42,.36],hip:[.47,.29,.32],neck:.175,limb:1.52,leg:1.42,pec:.135,trap:.13,hand:1.42,cloth:.026,head:[1.13,1,1.06],heart:.46},
  ...KIN_BUILDS})
// ------------------------------------------------------------- under the cloth
const trunk=once(kind=>{
  const J=joints(kind),B=build[kind],c=J.chest,s=J.shoulderB,e=J.elbowB,w=J.wristB,h=J.hipB,k=J.kneeB,a=J.ankleB,g=B.limb,q=B.leg,C=(x,y,z)=>[x,c[1]+y,z],[rx,,rz]=B.ribs,[wx,,wz]=B.waist,[hx,,hz]=B.hip,far=s[0],up=s[1]-c[1]-.84 // the muscles were laid for a shoulder .84 m over the chest; they go with it
  const list=[
    o(C(0,.42,-.02),B.ribs,.06),o(C(0,.02,0),B.waist,.09),o([0,J.pelvis[1]-.05,-.01],B.hip,.09),
    m(C(0,.74,-.04),C(0,.97,-.02),B.neck*1.12,B.neck,0,.07),
    m(C(.05,.50,rz*.80),C(far*.80,.72+up,.05),B.pec,B.pec*.62,.03*g,.05,[1,1,1.15]),              // the chest muscle, breastbone to arm
    m(C(wx*.62,.02,-wz*.65),C(far*.80,.66+up,-.07),B.pec*.9,B.pec*.75,.04*g,.07,[1,1,1.2]),          // the wide one under the arm
    m(C(.03,.96,-.06),C(far*.88,.90+up,-.02),B.trap,B.trap*.78,.02*g,.08),                            // neck to shoulder
    ...(B.bust?[o(C(B.ribs[0]*.43,.40,rz*.72),[B.bust*1.18,B.bust*1.12,B.bust],.10)]:[]),
    ...(kind!=='oro'?[m(C(.16,.70+up,-.02),add(s,-.05,-.06,-.01),.115,.080,0,.07,[1,1,.80])]:[]),     // the upper ribs and what lies deep in a shoulder: a lean chest is hollow there without it, and an arm that lifts would open it
    m(C(.04,.79,rz*.62),C(far*.86,.90+up,.06),.030,.034,0,.035),                                     // collarbone
    ...(kind==='oro'?[m(C(.05,.70,rz*.72),C(far*.80,.80+up,.08),.085,.075,.01,.09)]:[]),                 // where the chest meets the collarbone, on a heavy man
    m(C(.06,.30,-rz*.88),C(far*.52,.72,-.16*g),.07*g,.06*g,.02,.07),                               // shoulder blade
    m(C(.055,-.12,-wz*.86),C(.065,.55,-rz*.84),.045*g,.04*g,.012,.05),                             // the two cords beside the spine
    ...[.27,.15,.03,-.10].map(y=>o(C(.070*(kind==='oro'?1.5:1),y,wz*.93+(y>.2?.03:0)),[.062*g,.052,.035*g],.035)), // the front wall, in pairs
    m(C(wx*.80,.20,wz*.30),C(hx*.62,-.18,hz*.50),.075*g,.06*g,.015,.07),
    m([.13*q,h[1]+.10,-hz*.62],[h[0]*.95,h[1]-.16,-hz*.52],.135*q,.12*q,.015,.07),                 // seat
    // arm: bone, cap, the two in front, the three behind
    m(add(s,0,.01,0),e,.076*g,.060*g,0,.04),m(add(s,-.05,.075,0),add(s,.012,-.33,.012),.100*g,.045*g,.026*g,.05),
    m(add(s,-.03,-.13,.045*g),add(e,0,.05,.034*g),.050*g,.032*g,.034*g,.03),m(add(s,-.02,-.12,-.050*g),add(e,0,.07,-.034*g),.054*g,.030*g,.036*g,.03),m(add(s,.035*g,-.20,-.03*g),add(e,.02,.16,-.03*g),.042*g,.03*g,.022*g,.03),
    m(add(e,0,.03,0),w,.060*g,.047*g,.004,.035),m(add(e,.032*g,.07,.020*g),add(w,.012,.22,.012),.040*g,.024*g,.032*g,.03),m(add(e,-.030*g,-.01,.022*g),add(w,-.01,.17,.012),.040*g,.024*g,.030*g,.03),m(add(e,.01,-.02,-.036*g),add(w,.006,.13,-.014),.034*g,.022*g,.020*g,.03),o(add(e,0,.01,-.050*g),[.030*g,.04*g,.024*g],.03),
    // leg: bone, the four in front, the two behind, the one inside
    m(h,k,.120*q,.082*q,0,.05),m(add(h,.055*q,-.02,.055*q),add(k,.045*q,.12,.040*q),.085*q,.045*q,.034*q,.04),m(add(h,.005,-.08,.085*q),add(k,.004,.13,.055*q),.070*q,.038*q,.034*q,.04),m(add(h,-.04*q,-.34,.05*q),add(k,-.046*q,.05,.045*q),.055*q,.050*q,.026*q,.035),
    m(add(h,.03*q,-.13,-.075*q),add(k,.052*q,.02,-.05*q),.070*q,.026*q,.034*q,.04),m(add(h,-.02*q,-.13,-.075*q),add(k,-.05*q,.02,-.05*q),.066*q,.026*q,.030*q,.04),m(add(h,-.095*q,.0,.0),add(k,-.05*q,.32,0),.085*q,.040*q,.02*q,.05),
    o(add(k,0,-.005,.076*q),[.046*q,.056*q,.032*q],.03),m(add(k,0,-.06,.05*q),add(k,0,-.17,.055*q),.026*q,.026*q,0,.03),
    m(k,add(a,0,.02,0),.074*q,.047*q,0,.04),m(add(k,-.036*q,-.05,-.045*q),add(a,-.012,.40,-.040*q),.054*q,.028*q,.044*q,.035),m(add(k,.040*q,-.06,-.045*q),add(a,.012,.45,-.040*q),.052*q,.026*q,.038*q,.035),m(add(k,.020*q,-.13,.040*q),add(a,.006,.18,.030*q),.036*q,.022*q,.020*q,.03),
    m(add(a,0,.36,-.052*q),add(a,0,-.05,-.064*q),.022*q,.022*q,0,.03),o(add(a,.05*q,-.01,0),[.02*q,.03,.03],.02),
    o(add(a,0,-.095,-.065),[.062*q,.068,.085],.04),m(add(a,0,-.045,.03),add(a,.0,-.112,.27),.066*q,.044*q,.008,.05,[.9,1.05,1]),o(add(a,.006,-.122,.345),[.076*q,.040,.095],.04),
    m(C(0,.02,-wz*1.12),C(0,.66,-rz*1.12),.024,.028,0,.05,null,true)]                               // the groove of the spine
  if(kind==='oro')for(const p of list)p.k*=1.7 // more of him between the muscles
  const d=clay(list);return (x,y,z)=>d(abs(x),y,z)
})
// ------------------------------------------------------------- the head. Its own joint is the origin, and the numbers are shared with the face that moves.
export const marks=once(kind=>{const [a,b,c]=build[kind].head,p=(x,y,z)=>[x*a,y*b,z*c];return {scale:[a,b,c],eye:p(.079,.214,.150),ball:.0365*(kind==='oro'?.98:1),brow:p(.078,.268,.172),mouth:p(0,.068,.205),corner:p(.057,.070,.170),chin:p(0,-.035,.155),hinge:p(.13,.11,-.02),nose:p(0,.138,.250),cheek:p(.108,.158,.142),skull:p(0,.315,-.035)}})
export const head=once(kind=>{
  const [a,b,c]=marks(kind).scale,p=(x,y,z)=>[x*a,y*b,z*c],r=(x,y,z)=>[x*a,y*b,z*c],heavy=kind==='oro'?1:0,soft=build[kind].soft??0,n=build[kind].neck,E=marks(kind).eye
  const list=[
    o(p(0,.315,-.035),r(.196,.222,.238),.05),o(p(0,.300,.060),r(.160,.160,.140),.05),o(p(0,.140,.070),r(.128,.180,.128),.05),
    m(p(.070,.152,.158),p(.158,.176,.050),.032+.006*heavy,.028,.004,.035),...(soft?[o(p(.080,.086,.108),r(.054,.066,.066*soft+.030),.05)]:[]),m(p(.142-.016*soft,.055+.006*soft,-.015),p(.036-.006*soft,-.030+.004*soft,.128),.034+.012*heavy,.032+.008*heavy,.004,.05),o(p(0,-.036,.148),r(.046+.012*heavy,.036,.038),.035),
    m(p(.024,.264+.0*heavy,.180),p(.132,.266,.126),.021+.007*heavy-.0065*soft,.018+.004*heavy-.004*soft,.004,.03),
    m(p(0,.250,.176),p(0,.156,.236),.0150+.004*heavy,.0215+.004*heavy,0,.022),o(p(0,.140,.243),r(.027+.006*heavy,.022,.026),.018),o(p(.029+.005*heavy,.130,.216),r(.0185+.004*heavy,.0165,.022),.014),
    o(p(0,.078,.128),r(.088,.068,.076),.04),m(p(.012,.0835,.2065),p(.054,.0715,.1700),.0125+.0022*soft,.0065+.001*soft,0,.012),m(p(0,.0505,.2010),p(.048,.0635,.1690),.0165+.002*heavy+.0022*soft,.0065+.001*soft,0,.012),
    o(p(.2005,.190,-.030),r(.017,.066,.043),.012),m(p(.190,.150,.0),p(.198,.135,-.012),.013,.015,0,.012),
    m([0,-.30,-.05],p(0,.05,-.03),n,n*.96,0,.05),m(p(.104,.050,-.035),[.026,-.25,n*.66],.019+.006*heavy,.017,.004,.055),o([0,-.085,n*.93],[.022,.030,.022],.03),
    o([E[0],E[1]+.001,E[2]+.045],r(.047-.004*soft,.0265-.0045*soft,.052),.020,true),o([E[0],E[1],E[2]],marks(kind).ball*(1.13-.08*soft),.004,true),
    o(p(.216,.196,-.020),r(.013,.043,.024),.010,true),o(p(.0145,.1235,.232),r(.0085,.007,.013),.006,true),
    m(p(0,.104,.225),p(0,.092,.222),.004,.005,0,.012,null,true),o(p(0,.067,.140),r(.054,.0062,.090),.005,true),o(p(0,.066,.110),r(.050,.026,.055),.006,true)]
  const d=clay(list);return (x,y,z)=>meet(d(abs(x),y,z),-.225-y,.012)
})
// ------------------------------------------------------------- hands. `i` runs from the back of the hand to the palm side, towards the body.
const FINGERS=[.072,.0245,-.0235,-.069],LONG=[.96,1.05,1,.84],THICK=[1,1.04,1,.86]
export const hand=once(which=>{
  const [kind,grip]=which.split(' '),g=build[kind].hand,p=(i,y,z)=>[i*g,y*g,z*g],list=[m(p(0,.09,0),p(-.006,-.05,0),.046,.044,0,.04,[1.12,1,.95])];for(const v of list){v.r0*=g;v.r1*=g;v.R*=g}
  const y0=-PALM/g
  FINGERS.forEach((z,f)=>{const l=LONG[f],t=THICK[f],add2=(a,b,r0,r1,k=.012)=>list.push(m(a,b,r0*g*t,r1*g*t,0,k*g))
    if(grip==='B'){const a=[-.072,y0-.028],b=[.004,y0-.072*l],c=[.066,y0-.018],d=[.040,y0+.040];add2(p(-.012,-.03,z*.55),p(...a,z),.036,.032,.03);add2(p(...a,z),p(...b,z),.0275,.0265);add2(p(...b,z),p(...c,z),.0262,.0245);add2(p(...c,z),p(...d,z),.0242,.0205)}
    else{add2(p(-.010,-.03,z*.55),p(-.022,-.196,z),.036,.030,.03);add2(p(-.022,-.196,z),p(-.004,-.196-.100*l,z*1.06),.0265,.0245);add2(p(-.004,-.196-.100*l,z*1.06),p(.022,-.196-.170*l,z*1.05),.0242,.0222);add2(p(.022,-.196-.170*l,z*1.05),p(.050,-.196-.222*l,z*1.02),.0218,.0180)}})
  const thumb=grip==='B'?[[.006,-.045,.060],[.050,-.100,.104],[.088,-.150,.086]]:[[.004,-.050,.058],[.036,-.115,.112],[.052,-.190,.128]]
  list.push(m(p(...thumb[0]),p(...thumb[1]),.036*g,.030*g,.004,.03*g),m(p(...thumb[1]),p(...thumb[2]),.027*g,.021*g,0,.012*g))
  if(grip!=='B')list.push(o(p(-.004,-.12,0),[.040*g,.090*g,.080*g],.03*g));return clay(list)
})
// ------------------------------------------------------------- cloth
export const anatomy=once(kind=>{const J=joints(kind),t=trunk(kind),h=head(kind),[x0,y0,z0]=J.head;return (x,y,z)=>{const d=t(x,y,z);return y<y0-.35?d:min(d,h(x-x0,y-y0,z-z0))}})
// Law: beside a broad back the ribs and the arm part further out than the shoulder's own line. 0 above the pit, 1 just below it, 0 again at the elbow, where the back is narrow.
export const parted=once(kind=>{const {shoulderB:[,s],elbowB:[,e]}=joints(kind);return y=>(1-smooth(s-.36,s-.16,y))*smooth(e,e+.2,y)})
// How far inside a hem a point is: above zero there is cloth, below it there is skin.
// Law: cut cloth turns a corner round, and an armhole runs over the shoulder and down through the pit, so below the pit its line moves out into the gap.
export const hem=once(kind=>{const J=joints(kind),s=J.shoulderB,e=J.elbowB,c=J.chest,oro=kind==='oro',side=oro?.22:.12,out=oro?.02:0,round=oro?.12:.06,below=parted(kind),sleeve=build[kind].sleeve
  return (x,y,z)=>{const a=abs(x),hole=s[0]-side+out*below(y)-a,fore=e[1]-(oro?.16:.10)-y+.10*z,arm=a>s[0]-(oro?.30:.2)?sleeve==='long'?.3:sleeve==='none'?hole:max(hole,fore):.3
    const neck=(J.head[1]-(oro?.17:.085))-y-.25*z,open=oro&&z>0?a*1.05-(y-(c[1]+.16))*.42:.3;return max(-.3,min(.3,join(join(neck,open,round),arm,round)))}
})
// Law: at its hem cloth is only as thick as it is, a few millimetres; its folds and its air come in over the next hand's width.
const laid=(T,w,g)=>{const full=smooth(0,.09,w);return .0065+full*(T-.0065+max(-T*.55,g))+.004*exp(-(Math.pow((w-.012),2))/1.4e-4)}
// Law: cloth hangs where it is held and gathers where it is bent. Rings behind the elbow, the knee and the waist, and long pulls from the shoulder.
function gather(kind,creased=true){const J=joints(kind),oro=kind==='oro',k=J.kneeB,h=J.hipB,a=J.ankleB,c=J.chest,e=J.elbowB,bell=(v,w)=>exp(-v*v/(w*w))
  return (x,y,z)=>{const q=abs(x),leg=y<h[1]+.02,u=atan2(q-(leg?h[0]:0),z);let f=0
    if(creased){f+=.0060*bell(y-c[1]+.02,.16)*sin(y*64+2.2*sin(u*2+.6)+q*9);f+=.0050*bell(y-k[1]-.02,.17)*sin(y*58+1.8*sin(u*2)+1.3);f+=.0045*bell(y-h[1]+.10,.12)*sin(y*46-u*2.4);f+=.0040*bell(y-a[1]-.34,.12)*sin(y*70+1.2*sin(u*3));f+=.0040*bell(y-e[1]+.16,.10)*smooth(e[0]-.36,e[0]-.24,q)*sin(y*66+sin(u*2)*2)}
    if(creased&&!leg&&y>c[1]+.1)f+=.0035*sin(q*30-y*26+z*8)*smooth(c[1]+.1,c[1]+.3,y)
    if((oro||build[kind].bag)&&leg){const full=(build[kind].bag??1)*smooth(h[1]+.02,h[1]-.2,y)*smooth(a[1]+.36,a[1]+.56,y);f+=full*(.060+.018*sin(u*8+.8*sin(y*7)))}
    return f}}
export const clothing=once(kind=>{const t=trunk(kind),h=head(kind),J=joints(kind),H=hem(kind),G=gather(kind),T=build[kind].cloth,[x0,y0,z0]=J.head
  return (x,y,z)=>{let d=t(x,y,z);if(d<.25){const w=H(x,y,z),on=smooth(-.004,.008,w);if(on>0)d-=on*laid(T,w,G(x,y,z))}return y<y0-.35?d:min(d,h(x-x0,y-y0,z-z0))}
})
// What armour is hammered to: the cloth as if it had no neck, no armholes and no hems, and a skull with no ears. A plate bridges an opening.
const padding=once(kind=>{const t=trunk(kind),G=gather(kind,false),T=build[kind].cloth;return (x,y,z)=>{const d=t(x,y,z);return d<.25?d-T-CREASE-G(x,y,z):d}})
const CREASE=.003 // metal has no creases: it rides over those of the cloth by this much
const skull=once(kind=>{const [a,b,c]=marks(kind).scale;return clay([o([0,.315*b,-.035*c],[.196*a,.222*b,.238*c],.05),o([0,.300*b,.060*c],[.160*a,.160*b,.140*c],.05)])})
export const body=once(kind=>{const t=trunk(kind),H=hem(kind),G=gather(kind),T=build[kind].cloth;return (x,y,z)=>{let d=t(x,y,z);if(d<.25){const w=H(x,y,z),on=smooth(-.004,.008,w);if(on>0)d-=on*laid(T,w,G(x,y,z))}return d}})
export const boots=once(kind=>{const t=body(kind),a=joints(kind).ankleB,top=a[1]+.30,q=build[kind].leg;return Object.assign((x,y,z)=>{const cuff=exp(-(Math.pow((y-top+.03),2))/4e-4);let d=t(x,y,z)-.016-.012*cuff-.004*max(0,sin((y-a[1])*48))*smooth(a[1]+.02,a[1]+.1,y);d=join(d,near(m([a[0],a[1]-.130,-.09],[a[0]+.008,a[1]-.130,.36],.080*q,.086*q,0,.02,[1,2.2,1]),abs(x),y,z),.02);return meet(meet(d,y-top-.05*z,.012),a[1]-.166-y,.012)},{edge:(x,y,z)=>top+.05*z-y})})
// ------------------------------------------------------------- armour: seventeen plates, each a shell above the cloth, cut to a shape and rolled at the rim
export const shells=once(kind=>{
  const J=joints(kind),B=build[kind],C=padding(kind),c=J.chest[1],s=J.shoulderB,e=J.elbowB,w=J.wristB,h=J.hipB,k=J.kneeB,a=J.ankleB,oro=kind==='oro',P=J.pelvis[1],[rx]=B.ribs,[wx]=B.waist,g=B.limb,q=B.leg,far=s[0],yh=c+B.heart
  const all=(...v)=>v.reduce((p,x)=>meet(p,x,.03)),out={}
  const plate=(name,mask,{bone,off=.014,thick=.020,step=null,base=C,both=false,box,lips=null,ramp=0,keel={}})=>{const make=S=>{const M=S?(x,y,z)=>max(mask(S*x,y,z),-S*x+.004):mask,top=(x,y,z)=>{const e=M(x,y,z),b=base===C?C(x,y,z):base(S?S*x:x,y,z);return b-off-(step?step(S?S*x:x,y,z):0)-thick-.010*smooth(-.036,-.012,e)};
    return {bone:typeof bone==='function'?bone(S):bone,box,lips,keel:{x:(keel.x??[]).map(v=>S<0?-v:v),y:keel.y??[],z:keel.z??[]},ramps:lips?lips.map(v=>[v+min(0,ramp),v+max(0,ramp)]):[],rows:lips?lips.flatMap(v=>[-.0025,.0025,ramp-.0025,ramp+.0025].map(o=>v+o)).sort((p,q)=>p-q):[],edge:(x,y,z)=>-M(x,y,z),steep:3,deep:thick+.010,top,d:(x,y,z)=>{const t=top(x,y,z);return max(t,-t-thick-.010,M(x,y,z))}}};if(both){out[name+'A']=make(-1);out[name+'B']=make(1)}else out[name]=make(0)}
  const medal=(x,y)=>hypot(x,y-yh)
  plate('chest',(x,y,z)=>all(.010-x,y-(c+.735+.05*x),(c+(oro?.24:.27)+.22*x*x/rx)-y,x-(far-(oro?.27:.19))-.30*max(0,c+.55-y),.02-z,(oro?.150:.108)-medal(x,y)),{bone:'chest',thick:.022,both:true,box:[0,c+.15,-.02,far,c+.95,.62]})
  plate('heart',(x,y,z)=>max(medal(x,y)-(oro?.132:.092),-z),{bone:'chest',off:.008,thick:.030,step:(x,y)=>.030*exp(-(Math.pow(medal(x,y),2))/(oro?.006:.003)),box:[-.17,yh-.17,.05,.17,yh+.17,.62]})
  {const top=c+(oro?.235:.265),low=P+(oro?.10:.115),n=oro?3:4,H=(top-low)/n;plate('belly',(x,y,z)=>all(y-top-.10*x*x/(wx*wx),low-y-.02,abs(x)-wx*(oro?.72:.80),.02-z),{bone:'chest',thick:.014,base:(x,y,z)=>C(hypot(x,.045),y,z),step:(x,y)=>{const t=(top-y)/H,f=t-floor(t);return .016*(1-f)*smooth(0,.28,f)},lips:Array.from({length:n-1},(_,i)=>top-(i+1)*H),ramp:-.28*H,box:[-wx-.1,low-.1,0,wx+.1,top+.15,.6]})}
  plate('hips',(x,y,z)=>{const q2=abs(x),belt=max(y-(P+.120),(P+.02)-y,q2-(far-(oro?.24:.17))),tas=all(y-(P+.03),q2-(far-(oro?.24:.17)),(h[1]-(oro?.34:.25)+.9*abs(z-.02)*.35)-y,(oro?.36:.20)-q2,abs(z-.02)-(oro?.23:.155)+.25*max(0,(P-.05)-y)*.4),buckle=max(hypot(x,y-(P+.065))-(oro?.12:.085),-z);return min(belt,tas,buckle)},{bone:'pelvis',thick:.018,step:(x,y,z)=>z>0?.020*exp(-(x*x+Math.pow((y-P-.065),2))/.004):0,box:[-(far-(oro?.22:.15)),h[1]-.48,-.6,far-(oro?.22:.15),P+.25,.6]})
  plate('back',(x,y,z)=>all(y-(c+.80),(c+.12+.30*abs(x))-y,abs(x)-(far-(oro?.29:.21))-.2*max(0,c+.5-y),z+.02),{bone:'chest',thick:.022,step:x=>.014*exp(-x*x/.0012),keel:{x:[0]},box:[-far,c,-.65,far,c+.95,.05]})
  // a cap over the joint, then three bands that follow the arm down
  {const cap_=B.cap??1,r=(oro?[.310,.235,.290]:[.212,.176,.196]).map(v=>v*cap_),mid=[far+(oro?.022:.004),s[1]+(oro?.025:.020),0],dome=clay([o(mid,r,.06),m([far+.004,s[1]-.06,0],[far+.016,s[1]-.46,0],(oro?.278:.176)*cap_,(oro?.236:.152)*cap_,0,.09)]),ends=oro?.33:.262,H=oro?.115:.095,lips=[1,2,3].map(i=>s[1]+.075-i*H);plate('shoulder',(x,y,z)=>all((s[1]-ends+.45*abs(z)*.5)-y,(far-(oro?.205:.165))-x+.35*(s[1]+.12-y)),{bone:S=>S<0?'shoulderA':'shoulderB',base:dome,off:0,thick:.022,step:(x,y,z)=>{const t=(s[1]+.075-y)/H;if(t<0)return .018*exp(-(Math.pow((x-far),2)+z*z)/.004);const f=t-floor(t),r=smooth(.80,1,f);return -.011*(floor(t)+r)+.016*f*(1-r)},lips,ramp:.20*H,both:true,box:[far-.36,s[1]-.40,-.42,far+.42,s[1]+.40,.42]})}
  plate('fore',(x,y,z)=>all(y-(e[1]-(oro?.14:.115)-.35*max(0,z)*.6),(w[1]+.055)-y,min(e[0],w[0])-(oro?.235:.160)-x),{bone:S=>S<0?'elbowA':'elbowB',thick:.016,step:(x,y,z)=>.020*exp(-(z*z)/.0009)*smooth(far-.02,far+.04,x)+.012*exp(-(Math.pow((y-w[1]-.12),2))/2e-4),keel:{y:[w[1]+.12],z:[0]},both:true,box:[far-.28,w[1]-.05,-.3,far+.32,e[1]+.05,.3]})
  plate('thigh',(x,y,z)=>all(x-(far-(oro?.24:.17)),(h[0]-(oro?.30:.22))-x,y-(h[1]-(oro?.13:.15)),(k[1]+(oro?.13:.145)+.30*abs(x-h[0]))-y,-(z*.86+(x-h[0])*.5)-.015),{bone:S=>S<0?'hipA':'hipB',thick:.018,step:(x,y,z)=>.016*exp(-(Math.pow((x-h[0]-.03),2))/.0008),keel:{x:[h[0]+.03]},both:true,box:[.0,k[1],-.34,far-(oro?.22:.15),h[1]+.05,.46]})
  {const cap=[h[0],k[1]+.005,.085*q+(oro?.045:0)],kneecap=(x,y,z)=>hypot((x-cap[0])/1.0,(y-cap[1])/1.25,(z-cap[2])*.8);plate('shin',(x,y,z)=>min(all(y-(k[1]-.075-.4*max(0,-z)),(a[1]+.13)-y,-z-.030),max(kneecap(x,y,z)-.105*q,-(z-.03))),{bone:S=>S<0?'kneeA':'kneeB',off:.030,thick:.018,step:(x,y,z)=>.018*exp(-(Math.pow((x-h[0]),2))/.0007)*(z>0?1:0)+.026*exp(-(Math.pow(kneecap(x,y,z),2))/.004),keel:{x:[h[0]]},both:true,box:[.0,a[1]+.05,-.3,h[0]+.42,k[1]+.22,.46]})}
  {const [,hy,hz]=J.head,H=skull(kind),M=marks(kind),bh=hy+(oro?.330:.338)*M.scale[1];plate('head',(x,y,z)=>{const Z=z-hz,tilt=bh+.10*(Z)*(oro?.25:.35),peak=(oro?.085:.060)*exp(-(x*x)/.0011)*(Z>0?1:0),wide=oro?.040:.024;return max(y-(tilt+wide+peak),(tilt-wide-(oro?.020:.034)*exp(-(x*x)/.0016)*(Z>0?1:0))-y)},{bone:'head',off:.022,thick:.013,step:(x,y,z)=>z>0?.010*exp(-(x*x)/.0009):0,base:(x,y,z)=>H(x,y-hy,z-hz),box:[-.32,bh-.14,-.38,.32,bh+.22,.38]})}
  return out
})

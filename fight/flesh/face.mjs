// A face that can feel. It reads what the fight did to a fighter and answers in muscles. It gives nothing back.
// Rule: a feeling is a chord of action units (Ekman and Friesen's Facial Action Coding System, 1978); each unit pulls the skin near one muscle.
// Pain follows the Prkachin and Solomon index (2008): brow lowered, cheeks up, eyes tight, nose and lip raised, eyes shut.
// Mass: where each muscle pulls, and how far, was set by looking.
import {marks,joints} from './sculpt.mjs'
import {hash} from '../build.mjs'
const {exp,min,max,abs,hypot,sin,cos,atan2,PI,sqrt,floor}=Math
export const UNITS=Object.freeze([1,2,4,6,7,9,10,12,15,20,23,26,27,43])
const names={1:'inner brow up',2:'outer brow up',4:'brow down',6:'cheek up',7:'lids tight',9:'nose wrinkled',10:'upper lip up',12:'corner pulled up',15:'corner pulled down',20:'corner pulled out',23:'lips pressed',26:'jaw dropped',27:'mouth wide',43:'eyes shut'}
const at=Object.fromEntries(UNITS.map((u,i)=>[u,i])),chord=o=>{const w=new Float64Array(UNITS.length);for(const [u,v] of Object.entries(o)){if(at[u]===undefined)throw new RangeError('no such unit '+u);w[at[u]]=v}return Object.freeze([...w])}
export const says=names
export const FEEL=Object.freeze({
  rest:chord({}),
  focus:chord({4:.85,7:.75,23:.70,2:.15}),
  effort:chord({4:1,6:.45,7:.60,9:.75,10:.80,20:.35,26:.18}),
  strike:chord({4:.90,2:.30,9:.60,10:.75,20:.55,26:.95,27:.60}),
  out:chord({43:1,26:.3,15:.15}),
  pain:chord({1:.55,4:.95,6:1,7:.8,9:1,10:.85,20:.85,26:.32,43:1}),
  tired:chord({1:.75,15:.75,26:.30,43:.28})})
// ------------------------------------------------------------- the muscles. [unit, side (0 middle), place, how wide, which way], metres from the head's joint, for a head of scale one
const PULL=[
  [1,1,[.034,.272,.185],[.034,.030,.06],[-.002,.0135,.002]],[1,0,[0,.335,.180],[.060,.050,.07],[0,.0045,.002]],
  [2,1,[.108,.274,.140],[.036,.032,.07],[.001,.0125,.0]],
  [4,1,[.034,.268,.185],[.036,.030,.06],[-.0085,-.0115,.0035]],[4,1,[.092,.274,.155],[.036,.030,.06],[-.004,-.0055,.002]],[4,0,[0,.262,.190],[.020,.026,.05],[0,-.004,.0045]],
  [6,1,[.098,.158,.145],[.042,.034,.06],[-.001,.0115,.0055]],[7,1,[.080,.180,.170],[.040,.014,.05],[0,.0035,.002]],
  [9,1,[.026,.150,.215],[.020,.030,.05],[.0015,.0085,.0035]],[9,0,[0,.215,.200],[.022,.030,.05],[0,-.0045,.003]],
  [10,1,[.030,.0905,.200],[.024,.017,.05],[.0015,.0105,.003]],[10,0,[0,.0905,.215],[.020,.015,.05],[0,.0065,.002]],[10,1,[.055,.115,.180],[.026,.030,.05],[.002,.0065,.004]],
  [12,1,[.060,.072,.165],[.028,.026,.06],[.0115,.0105,-.004]],[15,1,[.058,.068,.165],[.026,.024,.06],[.003,-.0115,.0]],[20,1,[.060,.066,.165],[.030,.026,.06],[.0135,-.0025,-.006]],
  [23,0,[0,.0905,.210],[.050,.0145,.05],[0,-.0034,-.0025]],[23,0,[0,.047,.205],[.050,.0145,.05],[0,.0034,-.0025]],[27,1,[.060,.070,.165],[.026,.028,.06],[-.0065,.0,.002]],[27,0,[0,.0925,.212],[.040,.0145,.05],[0,.0055,.0]]]
export const JAW=.34 // radians, a full drop
const g=(p,c,r)=>exp(-(Math.pow(((p[0]-c[0])/r[0]),2)+Math.pow(((p[1]-c[1])/r[1]),2)+Math.pow(((p[2]-c[2])/r[2]),2))),soft=(a,b,x)=>{const t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
// How much of a point belongs to the jaw: below the line of the lips, in front of the ear, and not the throat.
export const jawOf=(x,y,z)=>{const lip=.0675+.35*max(0,abs(x)-.052),w=.006+1.25*max(0,abs(x)-.044)+.35*max(0,.13-z),low=soft(w,-w,y-lip-max(0,.13-z)*.25),front=soft(-.030,.055,z),throat=soft(-.135,-.055,y+max(0,.10-z)*.35);return low*front*throat}
const still=(y,z)=>soft(-.115,-.045,y+max(0,z)*.12)*soft(-.045,.055,z)
// Rule: a beard has no muscle of its own. Below the chin every hair falls as far as the chin does, and swings out over the chest by HANG metres for each metre it hangs. The chin's own pull back is let go within LET metres.
export const CHIN=.012,HANG=.62,LET=.05
// Where a point of the skin goes. Metres from the head's joint. The shader reads the same table.
export function push(kind,p,w,hair=false){
  const K=marks(kind).scale,low=CHIN*K[1];if(hair&&p[1]<low&&p[2]>0){const c=[p[0],low,p[2]],m=push(kind,c,w),d=low-p[1],f=max(0,1-d/LET);return [m[0],m[1]-d,p[2]+(m[2]-p[2])*f+d*HANG*w[at[26]]]}
  const [a,b,c]=marks(kind).scale,q=[p[0]/a,p[1]/b,p[2]/c],o=[0,0,0],k=still(q[1],q[2])
  for(const [u,side,at_,r,d] of PULL){const v=w[at[u]];if(!v)continue;for(const s of side?[-1,1]:[0]){const e=g(q,side?[at_[0]*s,at_[1],at_[2]]:at_,r)*v*k;o[0]+=d[0]*(side?s:1)*e;o[1]+=d[1]*e;o[2]+=d[2]*e}}
  const drop=w[at[26]]*JAW*jawOf(...q),hy=.115,hz=-.015,y=q[1]-hy,z=q[2]-hz,C=cos(drop),S=sin(drop)
  return [p[0]+o[0]*a,(hy+y*C-z*S+o[1])*b,(hz+z*C+y*S+o[2])*c]
}
const n=v=>{const s=String(+v.toFixed(5));return /[.e]/.test(s)?s:s+'.'},v3=v=>`vec3(${v.map(n)})`
// The same law for the card: it bends the skin and turns its facing with it (the slope of a small push).
export const faceGLSL=`
uniform float uFeel[${UNITS.length}];uniform vec3 uHead;
float jawOf(vec3 q){float lip=.0675+.35*max(0.,abs(q.x)-.052),w=.006+1.25*max(0.,abs(q.x)-.044)+.35*max(0.,.13-q.z),low=1.-smoothstep(-w,w,q.y-lip-max(0.,.13-q.z)*.25);return low*smoothstep(-.030,.055,q.z)*smoothstep(-.135,-.055,q.y+max(0.,.10-q.z)*.35);}
void tug(inout vec3 o,inout vec3 m,vec3 q,vec3 n,float v,vec3 c,vec3 r,vec3 d){vec3 e=(q-c)/r;float g=exp(-dot(e,e))*v;o+=d*g;m+=2.*e/r*g*dot(d,n);}
void feelSkin(inout vec3 p,inout vec3 n,bool hair){
 float low=${n(CHIN)}*uHead.y,hang=hair&&p.z>0.?max(0.,low-p.y):0.;p.y+=hang;vec3 q=p/uHead,o=vec3(0.),m=vec3(0.);float k=smoothstep(-.115,-.045,q.y+max(0.,q.z)*.12)*smoothstep(-.045,.055,q.z),jaw=jawOf(q);if(k<=0.&&jaw<=0.){p.y-=hang;return;}
 ${PULL.map(([u,side,c,r,d])=>`{float v=uFeel[${at[u]}]*k;if(v>.002){${side?`tug(o,m,q,n,v,${v3(c)},${v3(r)},${v3(d)});tug(o,m,q,n,v,${v3([-c[0],c[1],c[2]])},${v3(r)},${v3([-d[0],d[1],d[2]])});`:`tug(o,m,q,n,v,${v3(c)},${v3(r)},${v3(d)});`}}}`).join('\n ')}
 float a=uFeel[${at[26]}]*${n(JAW)}*jaw,C=cos(a),S=sin(a);vec2 h=q.yz-vec2(.115,-.015);h=vec2(h.x*C-h.y*S,h.y*C+h.x*S)+vec2(.115,-.015);n.yz=vec2(n.y*C-n.z*S,n.z*C+n.y*S);
 float z=p.z;p=vec3(q.x+o.x,h.x+o.y,h.y+o.z)*uHead;if(hang>0.)p=vec3(p.x,p.y-hang,mix(p.z,z,min(1.,hang/${n(LET)}))+hang*${n(HANG)}*uFeel[${at[26]}]);n=normalize(n+m);}
`
// ------------------------------------------------------------- what a fighter feels
const fin=(v,or,lo=-1e9,hi=1e9)=>typeof v==='number'&&Number.isFinite(v)?max(lo,min(hi,v)):or
const own=(o,k)=>o!==null&&typeof o==='object'?o[k]:undefined
export function feel(f){
  const down=fin(own(f,'down'),0),act=own(f,'act'),guard=fin(own(f,'guard'),-1),charge=fin(own(f,'charge'),8e6)
  const name=asleep(f)?'out':down>.12?'pain':act&&typeof act==='object'?(act.live===true?'strike':'effort'):guard>=0?'focus':charge<1.6e6?'tired':'rest'
  return {name,units:FEEL[name],quick:name==='pain'||name==='strike'?30:name==='rest'||name==='tired'?5:16}
}
const mul=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]]
const spin=(q,v)=>{const x=q[1]*v[2]-q[2]*v[1]+q[3]*v[0],y=q[2]*v[0]-q[0]*v[2]+q[3]*v[1],z=q[0]*v[1]-q[1]*v[0]+q[3]*v[2];return [v[0]+2*(q[1]*z-q[2]*y),v[1]+2*(q[2]*x-q[0]*z),v[2]+2*(q[0]*y-q[1]*x)]}
import {asleep} from '../down-pose.mjs'
export const WIDE=.60,TALL=.38 // radians an eye turns to the side, and up or down
export const LID=Object.freeze({open:.30,shut:-.16,low:-.35,lowShut:-.13}) // where the edges of the lids stand, radians up from the middle of the eye
const EVERY=4.1,LASTS=.17 // seconds between blinks, about, and how long one takes
export function makeFace(kind,seed=1){
  const K=marks(kind),J=joints(kind).head,units=new Float64Array(UNITS.length),lids=[0,0],eyes=[[0,0,0,1],[0,0,0,1]],aim=[[0,0],[0,0]];let clock=0,name='rest'
  // Law: the time of each blink comes from a hash of whole numbers, so every machine blinks together.
  const shut=t=>{const k=floor(t/EVERY);let m=0;for(const j of [k-1,k]){const s=t-(j*EVERY+.2+hash(j,seed,71)*(EVERY-.6));if(s>=0&&s<LASTS)m=max(m,s<.055?s/.055:1-(s-.055)/(LASTS-.055))}return soft(0,.8,m)}
  return {units,lids,eyes,get name(){return name},step(f,o={}){
    const dt=fin(own(o,'dt'),0,0,.1),time=fin(own(o,'time'),clock,0,1e7),F=feel(f);clock=time;name=F.name;const k=1-exp(-dt*F.quick);for(let i=0;i<units.length;i++)units[i]+=(F.units[i]-units[i])*k
    const h=own(o,'head'),at_=own(o,'at'),foe=own(own(o,'foe'),'x'),good=v=>Array.isArray(v)&&v.length>=3&&v.every(Number.isFinite),head=Array.isArray(h)&&h.length===4&&h.every(Number.isFinite)?h:[0,0,0,1],base=good(at_)?at_:null,joint=good(own(o,'joint'))?o.joint:J
    const back=[-head[0],-head[1],-head[2],head[3]],e=1-exp(-dt*26),limp=F.name==='pain'||F.name==='out'
    for(const s of [0,1]){let yaw=0,rise=0
      if(good(foe)&&base&&!limp){const x=(s?1:-1)*K.eye[0],to=spin(back,[foe[0]-base[0]-joint[0],foe[1]-base[1]-joint[1],foe[2]-base[2]-joint[2]]),u=[to[0]-x,to[1]-K.eye[1],to[2]-K.eye[2]];yaw=atan2(u[0],u[2]);rise=atan2(u[1],hypot(u[0],u[2]))}
      // Law: an eye turns inside an oval, so it never leaves its lids.
      const m=hypot(yaw/WIDE,rise/TALL);if(m>1){yaw/=m;rise/=m}
      aim[s][0]+=(yaw-aim[s][0])*e;aim[s][1]+=(rise-aim[s][1])*e;const [a,b]=aim[s],q=mul([0,sin(a/2),0,cos(a/2)],[-sin(b/2),0,0,cos(b/2)]);const w=mul(head,q);for(let j=0;j<4;j++)eyes[s][j]=w[j]}
    const tight=units[at[7]]*.24+units[at[6]]*.10-units[at[1]]*.03,blink=shut(time);const v=max(blink,min(1,.06+tight+units[at[43]]*.94));lids[0]=lids[1]=max(0,min(1,v))
  },
  // Where the four lids stand: how far the edge of each has turned about the line through the corners, with the look of the eye a little in it.
  edges(){const c=lids[0],up=(aim[0][1]+aim[1][1])/2;return {up:LID.open+(LID.shut-LID.open)*c+up*.55*(1-c),low:LID.low+(LID.lowShut-LID.low)*c+up*.25*(1-c)}}}
}
export {mul,spin}

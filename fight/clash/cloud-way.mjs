// The cloud a clash leaves behind steps aside for the two you came to see. Keeper: whoever keeps meeting.light.mjs.
//
// Rule: the same way that bricks, dust and steam already take (clearview.law.mjs). In front of a fighter, on the line from the lens to them, it is thin.
//       Right at the lens it is thin as well. Behind them it stays whole, so they stand before its light and never inside it.
//       A brick close before somebody is part of the blow and stays. A cloud is not, so its way goes on through them and it grows again behind their back.
// Only the picture knows. The fight, the blast and what it breaks are what they were.
import {NEAR_LENS,SOFT_LENS,CONE_BODY,CONE_EDGE,CONE_FADE} from '../clearview.law.mjs'
const {hypot,max,min,sqrt}=Math,soft=(a,b,x)=>{const k=min(1,max(0,(x-a)/(b-a)));return k*k*(3-2*k)},f=v=>Number.isInteger(v)?v+'.':String(v)
export const TWO=2,BACK=1.2,GROWS=2.4 // m behind their middle where the cloud begins again, and over how far
// Who gets a way: the two, measured from the lens (`put` does that), and how wide each is. Nobody: a width of nothing.
export function seesOf(folk,put=p=>p){
  const out=new Float32Array(TWO*4);let n=0
  for(const who of Array.isArray(folk)?folk:[]){const x=Array.isArray(who)?who:who?.x;if(n>=TWO||!x||x.length<3||!x.every(Number.isFinite))continue;out.set([...put(x),CONE_BODY*(who.size??1)],4*n++)}
  return out
}
// How much of the cloud is left at p, in metres from the lens. The card does the same sum (WAY).
export function clearAt(p,see){
  const far=hypot(...p);let k=soft(NEAR_LENS,SOFT_LENS,far)
  for(let i=0;i<see.length;i+=4){const b=see[i+3];if(!(b>0))continue
    const l=hypot(see[i],see[i+1],see[i+2]),s=(p[0]*see[i]+p[1]*see[i+1]+p[2]*see[i+2])/max(l,.001);if(s<=0||l<.9)continue
    k=min(k,max(soft(0,CONE_FADE,sqrt(max(0,far*far-s*s))-b*min(1,s/l)-CONE_EDGE),soft(BACK,BACK+GROWS,s-l)))}
  return k*k
}
// The card's own sum. Along one line of sight only the distance changes, so everything else is worked out once for that line (`aim`)
// and a step costs no square root. `t` counts lengths of d. Ask it before the cloud's own shape: where the way is clear there is nothing to work out.
export const WAY=`uniform vec4 uSee[${TWO}];
vec3 seen_[${TWO}];float far_;
void aim(vec3 d){far_=length(d);for(int i=0;i<${TWO};i++){vec3 q=uSee[i].xyz;float l=length(q),s=dot(d,q)/max(l,.001);seen_[i]=vec3(s,sqrt(max(0.,far_*far_-s*s)),uSee[i].w<=0.||s<=0.||l<.9?-1.:l);}}
float clearOf(float t){float k=smoothstep(${f(NEAR_LENS)},${f(SOFT_LENS)},far_*t);
 for(int i=0;i<${TWO};i++){vec3 v=seen_[i];if(v.z<0.)continue;float s=v.x*t;
  k=min(k,max(smoothstep(0.,${f(CONE_FADE)},v.y*t-uSee[i].w*min(1.,s/v.z)-${f(CONE_EDGE)}),smoothstep(${f(BACK)},${f(BACK+GROWS)},s-v.z)));}
 return k*k;}
`
// The white instant is as wide as the cloud, and its shine five times as wide. From far off that is a light in the picture. From close by it was the whole picture.
// Rule: on the field's cameras the light belongs to the clash. Seen from `far` metres it takes no more of the glass than CORE and SHINE of that.
export const CORE=.22,SHINE=.4
export const whiteOf=(cloud,far,field)=>{const q=cloud*.75+.5;return field?[min(q,CORE*max(far,1)),min(q*5,SHINE*max(far,1))]:[q,q*5]}

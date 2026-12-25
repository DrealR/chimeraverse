// How a body lies, props itself on a hand, and comes up over one knee. Read by pose.mjs; it decides nothing.
//
// Rule: `lie` comes from the fight (downed.mjs): 1 flat on the back, .72 a hand under, .3 one knee down, 0 up.
// Mass: the three stances, chosen for the eye. Metres and radians, as pose.mjs has them: limbs hang down at zero, forward is -x.
const {min,max,sin,cos,hypot}=Math
const clamp=(x,a=0,b=1)=>x!==x?a:max(a,min(b,x))
export const FLAT=1,PROP=.72,KNEE=.3
export const lieOf=f=>{const v=f?.downed?.lie;return typeof v==='number'?clamp(v):0}
export const asleep=f=>f?.downed?.part===1||f?.downed?.part===2&&f.downed.lie>.86 // the eyes are shut until a hand goes under
const POSES={
  flat:{chest:[-.05,.08,0],neck:[.1,.35,0],armA:[-.15,0,-1.15],foldA:.35,handA:[0,0,0],armB:[.1,0,1.2],foldB:.3,handB:[.2,0,0],legA:[-.5,0,-.16],bendA:.85,footA:[.5,0,0],legB:[.02,0,.2],bendB:.08,footB:[.7,0,0],twist:.12},
  prop:{chest:[.38,0,0],neck:[.35,0,0],armA:[-.6,.2,-.1],foldA:1.2,handA:[0,0,0],armB:[.75,0,.35],foldB:.15,handB:[-.8,0,0],legA:[-.95,0,-.1],bendA:1.5,footA:[.3,0,0],legB:[-.35,0,.12],bendB:.35,footB:[.6,0,0],twist:.2},
  knee:{chest:[.35,0,0],neck:[-.2,0,0],armA:[-.7,0,-.1],foldA:.9,handA:[0,0,0],armB:[-.25,0,.25],foldB:.35,handB:[.3,0,0],legA:[-1.35,0,-.08],bendA:1.45,footA:[.1,0,0],legB:[.15,0,.1],bendB:1.75,footB:[1.2,0,0],twist:.1}
}
const BACK={flat:1.54,prop:.92,knee:-.12},DOWN={flat:1.16,prop:.98,knee:.16} // how far the back tips over, and how far the hips sink
// Which two stances it is between, and how far along.
const between=lie=>lie>=PROP?['prop','flat',(lie-PROP)/(FLAT-PROP)]:lie>=KNEE?['knee','prop',(lie-KNEE)/(PROP-KNEE)]:[null,'knee',lie/KNEE]
const soft=k=>k*k*(3-2*k)
const read=(table,lie)=>{const [a,b,k]=between(clamp(lie)),q=soft(k);return (a?table[a]:0)*(1-q)+table[b]*q}
export const tipOf=lie=>read(BACK,lie),dropOf=lie=>read(DOWN,lie)
// Puts the lying stance into the one a body was going to have.
export function lay(aim,SLOT,lie){
  const [a,b,k]=between(clamp(lie)),q=soft(k),from=a&&POSES[a],to=POSES[b]
  for(const n in to){const j=SLOT[n],v=to[n];if(typeof v==='number')aim[j]=(from?from[n]:aim[j])*(1-q)+v*q;else for(let i=0;i<3;i++)aim[j+i]=(from?from[n][i]:aim[j+i])*(1-q)+v[i]*q}
  return aim
}
// Which way the feet point: the head goes the way the blow sent it. Then the back tips over that way.
export const headingOf=(v,face)=>{const s=hypot(v[0],v[2]);if(s>4)return [-v[0]/s,0,-v[2]/s];const l=hypot(face[0],face[2]);return l>1e-6?[face[0]/l,0,face[2]/l]:[0,0,1]}
export const tipped=(way,lie)=>{const a=tipOf(lie),c=cos(a),s=sin(a);return {up:[-way[0]*s,c,-way[2]*s],ahead:[way[0]*c,s,way[2]*c]}}
